#!/usr/bin/env python3
"""boosbiz 在线内容编辑器后端
登录 + 会话 Cookie + 多子站管理（草稿 / 发布 / 归档 / 备份 / git 提交推送）
"""
import datetime
import hashlib
import hmac
import html
import json
import mimetypes
import os
import re
import secrets
import shutil
import subprocess
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse, parse_qs

DATA_DIR = os.environ.get('EDITOR_DATA_DIR', '/data')
CONTENT = os.path.join(DATA_DIR, 'content.js')          # 兼容旧路径（橙赛主站已迁到 s/orange/content.js）
EDITOR_HTML = os.path.join(DATA_DIR, 'editor.html')
ASSETS_DIR = os.path.join(DATA_DIR, 'assets')
SITES_JSON = os.path.join(DATA_DIR, 'sites.json')
SITES_DIR = os.path.join(DATA_DIR, 's')
TEMPLATE_DIR = os.path.join(DATA_DIR, 'shared', 'template')
BACKUP_DIR = os.environ.get('EDITOR_BACKUP_DIR', '/backups')
DRAFTS_DIR = os.path.join(BACKUP_DIR, 'drafts')
SITE_BACKUPS_DIR = os.path.join(BACKUP_DIR, 'sites')
ARCHIVE_DIR = os.path.join(BACKUP_DIR, 'archive')
PASS_FILE = os.environ.get('EDITOR_PASS_FILE', '/run/editor-password')
HOST = os.environ.get('EDITOR_HOST', '0.0.0.0')
PORT = int(os.environ.get('EDITOR_PORT', '8791'))
GIT_BRANCH = os.environ.get('EDITOR_GIT_BRANCH', 'main')
GIT_ENABLED = os.environ.get('EDITOR_GIT_SYNC', '1') != '0'

MAX_BYTES = 2 * 1024 * 1024
KEEP_BACKUPS = 40
SESSION_SECONDS = 7 * 24 * 3600
MAX_FAILS = 5
LOCK_SECONDS = 300
BUILTIN_SLUGS = {'orange'}
SLUG_RE = re.compile(r'^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$')
RESERVED_SLUGS = {
    'api', 'assets', 'shared', 's', 'ops', 'editor', 'editor.html', 'index.html',
    'sites.json', 'favicon.ico', 'portal.css', 'portal.js', 'content.js',
}
HEX_RE = re.compile(r'^#[0-9a-fA-F]{3,8}$')
CST = datetime.timezone(datetime.timedelta(hours=8))

MIME = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
    '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
    '.woff': 'font/woff', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
}

_sessions = {}   # token -> (expiry_ts, password_fingerprint)
_fails = {}      # ip -> [fail_count, locked_until_ts]
_lock = threading.Lock()
_git_lock = threading.Lock()


def read_password():
    try:
        with open(PASS_FILE, 'r', encoding='utf-8') as f:
            return f.read().strip()
    except OSError:
        return ''


def pw_fingerprint():
    return hashlib.sha256(read_password().encode('utf-8')).hexdigest()


def new_session():
    tok = secrets.token_urlsafe(32)
    with _lock:
        _sessions[tok] = (time.time() + SESSION_SECONDS, pw_fingerprint())
    return tok


def valid_session(tok):
    if not tok:
        return False
    with _lock:
        rec = _sessions.get(tok)
        if not rec:
            return False
        exp, fp = rec
        if exp < time.time() or fp != pw_fingerprint():
            _sessions.pop(tok, None)
            return False
        return True


def destroy_session(tok):
    with _lock:
        _sessions.pop(tok, None)


def now_iso():
    return datetime.datetime.now(CST).isoformat(timespec='seconds')


def stamp_ms():
    return datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')[:-3]


def atomic_write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + '.tmp-' + secrets.token_hex(4)
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    os.replace(tmp, path)


def read_text(path):
    try:
        with open(path, 'r', encoding='utf-8') as f:
            return f.read()
    except OSError:
        return ''


# ---------------- 子站清单与文件 ----------------

def load_sites():
    try:
        with open(SITES_JSON, 'r', encoding='utf-8') as f:
            data = json.load(f)
        return data if isinstance(data, list) else []
    except Exception:
        return []


def save_sites(sites):
    atomic_write(SITES_JSON, json.dumps(sites, ensure_ascii=False, indent=2) + '\n')


def find_site(sites, slug):
    for s in sites:
        if isinstance(s, dict) and s.get('slug') == slug:
            return s
    return None


def site_dir(slug):
    return os.path.join(SITES_DIR, slug)


def published_file(slug):
    return os.path.join(SITES_DIR, slug, 'content.js')


def draft_file(slug):
    return os.path.join(DRAFTS_DIR, slug + '.js')


def backup_rotate(src, dest_dir, prefix, keep=KEEP_BACKUPS):
    try:
        os.makedirs(dest_dir, exist_ok=True)
        if os.path.exists(src):
            shutil.copy2(src, os.path.join(dest_dir, prefix + stamp_ms() + '.js'))
        files = sorted(f for f in os.listdir(dest_dir) if f.startswith(prefix) and f.endswith('.js'))
        for old in files[:-keep]:
            try:
                os.remove(os.path.join(dest_dir, old))
            except OSError:
                pass
    except OSError as exc:
        print('[api] backup failed: %s' % exc, flush=True)


def validate_content(slug, content, site=None):
    if not isinstance(content, str) or len(content.strip()) < 50:
        return '内容太短，未保存'
    if len(content.encode('utf-8')) > MAX_BYTES:
        return '内容超过 2MB 上限，未保存'
    if 'window.SITE_CONTENT' not in content:
        return '内容看起来不像 content.js，未保存'
    builtin = bool(site and site.get('builtin')) or slug in BUILTIN_SLUGS
    if not builtin:
        try:
            raw_json = extract_site_json(content)
            if raw_json is None:
                return '格式应为 window.SITE_CONTENT = { ... };'
            obj = json.loads(raw_json)
            if not isinstance(obj, dict):
                return '内容结构不正确'
            if not isinstance(obj.get('sections', []), list):
                return 'sections 必须是数组'
        except Exception as exc:
            return '内容 JSON 格式不正确：' + str(exc)[:100]
    return ''


def extract_site_json(content):
    """从最后一个 window.SITE_CONTENT = { ... }; 赋值中提取 JSON 文本（忽略文件开头注释里出现的同名字样）。"""
    idx = content.rfind('window.SITE_CONTENT')
    if idx < 0:
        return None
    rest = content[idx + len('window.SITE_CONTENT'):].lstrip()
    if not rest.startswith('='):
        return None
    rest = rest[1:].strip()
    if rest.endswith(';'):
        rest = rest[:-1].strip()
    if not rest.startswith('{') or not rest.endswith('}'):
        return None
    return rest


def parse_standard_content(content):
    try:
        raw_json = extract_site_json(content)
        obj = json.loads(raw_json) if raw_json else None
        return obj if isinstance(obj, dict) else None
    except Exception:
        return None


# ---------------- git 自动提交与推送 ----------------

def _run_git(args, timeout=30):
    env = dict(os.environ)
    env['GIT_TERMINAL_PROMPT'] = '0'
    env.setdefault('GIT_SSH_COMMAND', 'ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new')
    try:
        p = subprocess.run(
            ['git', '-c', 'safe.directory=' + os.path.realpath(DATA_DIR), '-C', DATA_DIR] + args,
            capture_output=True, text=True, timeout=timeout, env=env,
        )
        return p.returncode, (p.stdout or '').strip(), (p.stderr or '').strip()
    except FileNotFoundError:
        return 127, '', 'git 未安装（容器内缺少 git）'
    except subprocess.TimeoutExpired:
        return 124, '', 'git 执行超时'
    except Exception as exc:
        return 1, '', str(exc)


def git_publish(message):
    """发布后尝试 git add/commit/push，返回结构化结果；失败不影响发布本身。"""
    result = {'enabled': GIT_ENABLED, 'committed': False, 'pushed': False, 'error': ''}
    if not GIT_ENABLED:
        result['error'] = '已关闭 git 自动同步（EDITOR_GIT_SYNC=0）'
        return result
    if not os.path.isdir(os.path.join(DATA_DIR, '.git')):
        result['error'] = '站点目录不是 git 仓库'
        return result
    with _git_lock:
        code, _, err = _run_git(['rev-parse', '--is-inside-work-tree'])
        if code != 0:
            result['error'] = err or 'git 仓库不可用'
            return result
        _run_git(['add', '-A'])
        code, out, err = _run_git(['status', '--porcelain'])
        if code != 0:
            result['error'] = err or 'git status 失败'
            return result
        if not out:
            result['committed'] = False
            result['note'] = '没有需要提交的变化'
        else:
            code, _, err = _run_git([
                '-c', 'user.name=boosbiz-editor', '-c', 'user.email=editor@boosbiz.local',
                'commit', '-m', message,
            ])
            if code != 0:
                result['error'] = err[-300:] or 'git commit 失败'
                return result
            result['committed'] = True
        code, out, err = _run_git(['push', 'origin', 'HEAD:' + GIT_BRANCH], timeout=45)
        if code == 0:
            result['pushed'] = True
        else:
            result['error'] = (err or out or 'git push 失败')[-300:]
    return result


def git_sync_best_effort(message):
    try:
        return git_publish(message)
    except Exception as exc:
        return {'enabled': GIT_ENABLED, 'committed': False, 'pushed': False, 'error': str(exc)}


# ---------------- 模板脚手架 ----------------

FALLBACK_INDEX = '''<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>__TITLE__ · 橙赛 ORANGE CAMPUS</title>
<meta name="description" content="__DESCRIPTION__">
<link rel="stylesheet" href="/shared/base.css"><link rel="stylesheet" href="/s/__SLUG__/theme.css?v=__VERSION__">
</head><body><div id="subsite-app"></div>
<script src="/s/__SLUG__/content.js?v=__VERSION__"></script><script src="/shared/subsite.js"></script></body></html>
'''
FALLBACK_THEME = '/* 子站 __SLUG__ 的专属样式覆盖文件 */\n'
FALLBACK_CONTENT = 'window.SITE_CONTENT = __CONTENT_JSON__;\n'


def template_text(name, fallback):
    text = read_text(os.path.join(TEMPLATE_DIR, name))
    return text if text.strip() else fallback


def scaffold_site(slug, title, summary, cover, theme_color):
    safe_title = html.escape(title)
    safe_desc = html.escape(summary or title)
    version = str(int(time.time()))
    index_html = template_text('site-index.html', FALLBACK_INDEX)
    for k, v in {
        '__SLUG__': slug, '__TITLE__': safe_title, '__DESCRIPTION__': safe_desc,
        '__THEME_COLOR__': theme_color, '__VERSION__': version,
    }.items():
        index_html = index_html.replace(k, v)
    base_css = read_text(os.path.join(DATA_DIR, 'shared', 'base.css'))
    if base_css.strip():
        index_html = index_html.replace('__BASE_CSS__', base_css)
    else:
        index_html = index_html.replace('<style>__BASE_CSS__</style>', '<link rel="stylesheet" href="/shared/base.css">')
    theme_css = template_text('site-theme.css', FALLBACK_THEME).replace('__SLUG__', slug)
    content = {
        'schemaVersion': 1,
        'meta': {
            'slug': slug, 'title': title, 'description': summary or title,
            'eyebrow': 'ORANGE CAMPUS · SUB-SITE',
        },
        'theme': {
            'primary': theme_color, 'accent': '#FFB25E', 'bg': '#FBF8F4',
            'ink': '#14161A', 'radius': 18, 'font': 'sans',
        },
        'hero': {
            'title': title,
            'subtitle': summary or '这里将展示本专题的最新内容。',
            'image': cover or '',
        },
        'sections': [
            {
                'id': 'intro', 'type': 'text', 'title': '专题介绍',
                'body': '请在编辑器里把这段文字改成本专题的介绍。保存草稿不会影响线上，点击「发布上线」后访客即可看到最新内容。',
            },
            {
                'id': 'highlights', 'type': 'cards', 'title': '重点内容',
                'items': [{
                    'title': '内容卡片一',
                    'desc': '可以修改标题、说明、图片和跳转链接；也可以添加多张卡片、列表或图片区块。',
                    'image': '', 'link': '',
                }],
            },
        ],
        'footer': {'text': title + ' · 橙赛 ORANGE CAMPUS'},
    }
    content_js = template_text('site-content.js', FALLBACK_CONTENT).replace(
        '__CONTENT_JSON__', json.dumps(content, ensure_ascii=False, indent=2)
    )
    d = site_dir(slug)
    os.makedirs(d, exist_ok=True)
    atomic_write(os.path.join(d, 'index.html'), index_html)
    atomic_write(os.path.join(d, 'theme.css'), theme_css)
    atomic_write(os.path.join(d, 'content.js'), content_js)
    return content


LOGIN_HTML = r'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>橙赛 · 内容编辑器登录</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#F5F7FA;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;color:#14161A}
  .box{width:min(92vw,360px);background:#fff;border:1px solid #E6E9EF;border-radius:18px;padding:30px 26px 22px;box-shadow:0 18px 50px -30px rgba(16,24,40,.35);text-align:center}
  .mark{width:46px;height:46px;border-radius:13px;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#FF8A2B,#F25A00);color:#fff;font-size:22px;font-weight:800}
  h1{margin:0 0 4px;font-size:19px;letter-spacing:.3px}
  .sub{margin:0 0 18px;font-size:13px;color:#667085}
  form{display:flex;flex-direction:column;gap:10px}
  input{width:100%;height:42px;border:1px solid #E6E9EF;border-radius:10px;padding:0 12px;font-size:14px;outline:none;background:#fff}
  input:focus{border-color:#FF6B00;box-shadow:0 0 0 3px rgba(255,107,0,.15)}
  button{height:42px;border:0;border-radius:10px;background:#FF6B00;color:#fff;font-size:14px;font-weight:700;cursor:pointer}
  button:hover{background:#E85F00}
  button:disabled{opacity:.6;cursor:default}
  .err{min-height:18px;margin:10px 0 0;font-size:12.5px;color:#D92D20}
  .foot{margin:12px 0 0;font-size:11.5px;color:#98A1AE}
</style>
</head>
<body>
  <main class="box">
    <div class="mark">橙</div>
    <h1>橙赛 · 内容编辑器</h1>
    <p class="sub">请输入访问密码后进入</p>
    <form id="f" autocomplete="on">
      <input id="pw" type="password" name="password" autocomplete="current-password" placeholder="访问密码" autofocus>
      <button id="btn" type="submit">进入编辑器</button>
    </form>
    <p class="err" id="err"></p>
    <p class="foot">密码只保存在服务器；输错 5 次会锁定 5 分钟</p>
  </main>
<script>
(function () {
  var f = document.getElementById('f'), pw = document.getElementById('pw'), err = document.getElementById('err'), btn = document.getElementById('btn');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    err.textContent = '';
    if (!pw.value) { err.textContent = '请输入密码'; return; }
    btn.disabled = true; btn.textContent = '验证中…';
    fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw.value }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok && res.j && res.j.ok) { location.reload(); return; }
        err.textContent = (res.j && res.j.error) || '密码不正确';
        btn.disabled = false; btn.textContent = '进入编辑器'; pw.select();
      })
      .catch(function () {
        err.textContent = '网络错误，请重试';
        btn.disabled = false; btn.textContent = '进入编辑器';
      });
  });
})();
</script>
</body>
</html>
'''


class Handler(BaseHTTPRequestHandler):
    server_version = 'boosbiz-editor/3.0'

    def log_message(self, fmt, *args):
        print('[api] ' + (fmt % args), flush=True)

    # ---------- helpers ----------
    def _cookie_token(self):
        raw = self.headers.get('Cookie') or ''
        for part in raw.split(';'):
            k, _, v = part.strip().partition('=')
            if k == 'yb_session':
                return v.strip()
        return ''

    def _authed(self):
        return valid_session(self._cookie_token())

    def _send(self, code, body, ctype, extra=None):
        if isinstance(body, str):
            body = body.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        for k, v in (extra or []):
            self.send_header(k, v)
        self.end_headers()
        if body:
            self.wfile.write(body)

    def _json(self, code, obj, extra=None):
        self._send(code, json.dumps(obj, ensure_ascii=False), 'application/json; charset=utf-8', extra)

    def _client_ip(self):
        xff = self.headers.get('X-Forwarded-For') or ''
        ip = xff.split(',')[0].strip() if xff else ''
        return ip or self.client_address[0]

    def _unauth(self):
        return self._json(401, {'ok': False, 'error': '未登录或登录已过期，请刷新页面重新登录'})

    # ---------- GET ----------
    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)
        query = parse_qs(parsed.query)
        if path == '/api/ping':
            return self._json(200, {'ok': True, 'service': 'boosbiz-editor', 'time': int(time.time())})
        if path == '/api/session':
            return self._json(200, {'ok': True, 'authed': self._authed()})
        if path == '/favicon.ico':
            self.send_response(204)
            self.end_headers()
            return

        if not self._authed():
            if path in ('/', '/index.html', '/editor.html'):
                return self._send(200, LOGIN_HTML, 'text/html; charset=utf-8')
            return self._json(401, {'ok': False, 'error': '未登录'})

        if path in ('/', '/index.html', '/editor.html'):
            try:
                with open(EDITOR_HTML, 'rb') as f:
                    data = f.read()
            except OSError:
                return self._send(404, 'editor.html not found', 'text/plain; charset=utf-8')
            return self._send(200, data, 'text/html; charset=utf-8')

        if path == '/api/sites':
            return self._list_sites()

        m = re.match(r'^/api/sites/([a-z0-9-]+)/content$', path)
        if m:
            return self._get_site_content(m.group(1), query)

        if path == '/content.js':
            target = published_file('orange') if os.path.exists(published_file('orange')) else CONTENT
            try:
                with open(target, 'rb') as f:
                    data = f.read()
            except OSError:
                return self._send(404, 'content.js not found', 'text/plain; charset=utf-8')
            return self._send(200, data, 'application/javascript; charset=utf-8')

        if path.startswith('/assets/'):
            rel = path[len('/assets/'):]
            root = os.path.realpath(ASSETS_DIR)
            target = os.path.realpath(os.path.join(root, rel))
            if not target.startswith(root + os.sep) or not os.path.isfile(target):
                return self._send(404, 'not found', 'text/plain; charset=utf-8')
            ext = os.path.splitext(target)[1].lower()
            ctype = MIME.get(ext) or mimetypes.guess_type(target)[0] or 'application/octet-stream'
            with open(target, 'rb') as f:
                data = f.read()
            self.send_response(200)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'private, max-age=3600')
            self.end_headers()
            self.wfile.write(data)
            return

        return self._send(302, '', 'text/plain; charset=utf-8', [('Location', '/')])

    # ---------- POST ----------
    def do_POST(self):
        path = self.path.split('?', 1)[0].rstrip('/')
        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            length = 0
        if length > MAX_BYTES * 2:
            return self._json(413, {'ok': False, 'error': '太大'})
        raw = self.rfile.read(length) if length > 0 else b''

        if path == '/api/login':
            return self._login(raw)
        if path == '/api/logout':
            destroy_session(self._cookie_token())
            return self._json(200, {'ok': True}, [
                ('Set-Cookie', 'yb_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict'),
            ])
        if path == '/api/save':
            if not self._authed():
                return self._unauth()
            return self._save(raw)
        if path == '/api/sites':
            if not self._authed():
                return self._unauth()
            return self._create_site(raw)
        m = re.match(r'^/api/sites/([a-z0-9-]+)/(draft|publish|discard|archive)$', path)
        if m:
            if not self._authed():
                return self._unauth()
            slug, action = m.group(1), m.group(2)
            return {
                'draft': self._save_draft_api,
                'publish': self._publish_site,
                'discard': self._discard_draft,
                'archive': self._archive_site,
            }[action](slug, raw)
        return self._json(404, {'ok': False, 'error': 'not found'})

    # ---------- 认证 ----------
    def _login(self, raw):
        ip = self._client_ip()
        with _lock:
            rec = _fails.get(ip)
            if rec and rec[1] > time.time():
                wait = int(rec[1] - time.time()) + 1
                return self._json(429, {'ok': False, 'error': '尝试次数太多，请 %d 秒后再试' % wait})
        try:
            data = json.loads(raw.decode('utf-8')) if raw else {}
        except Exception:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        pw = str(data.get('password') or '')
        real = read_password()
        ok = bool(real) and hmac.compare_digest(pw.encode('utf-8'), real.encode('utf-8'))
        if not ok:
            with _lock:
                rec = _fails.get(ip) or [0, 0]
                rec[0] += 1
                if rec[0] >= MAX_FAILS:
                    rec = [0, time.time() + LOCK_SECONDS]
                _fails[ip] = rec
            time.sleep(0.8)
            return self._json(401, {'ok': False, 'error': '密码不正确'})
        with _lock:
            _fails.pop(ip, None)
        tok = new_session()
        return self._json(200, {'ok': True}, [
            ('Set-Cookie', 'yb_session=%s; Path=/; Max-Age=%d; HttpOnly; Secure; SameSite=Strict' % (tok, SESSION_SECONDS)),
        ])

    # ---------- 子站接口 ----------
    def _list_sites(self):
        sites = load_sites()
        out = []
        for s in sorted(sites, key=lambda x: (x.get('order') if isinstance(x.get('order'), (int, float)) else 999)):
            if not isinstance(s, dict) or not s.get('slug'):
                continue
            slug = s['slug']
            item = dict(s)
            item.setdefault('path', '/s/%s/' % slug)
            item['hasDraft'] = os.path.exists(draft_file(slug))
            item['hasPublished'] = os.path.exists(published_file(slug))
            out.append(item)
        return self._json(200, {'ok': True, 'sites': out})

    def _get_site_content(self, slug, query):
        sites = load_sites()
        site = find_site(sites, slug)
        if not site:
            return self._json(404, {'ok': False, 'error': '子站不存在'})
        mode = (query.get('mode') or ['draft'])[0]
        dpath, ppath = draft_file(slug), published_file(slug)
        source = None
        content = ''
        if mode != 'published' and os.path.exists(dpath):
            content, source = read_text(dpath), 'draft'
        elif os.path.exists(ppath):
            content, source = read_text(ppath), 'published'
        elif os.path.exists(dpath):
            content, source = read_text(dpath), 'draft'
        if source is None:
            return self._json(404, {'ok': False, 'error': '该子站还没有内容文件'})
        return self._json(200, {
            'ok': True, 'slug': slug, 'source': source, 'content': content,
            'hasDraft': os.path.exists(dpath), 'updatedAt': site.get('updatedAt', ''),
            'builtin': bool(site.get('builtin')), 'title': site.get('title', ''),
        })

    def _body_json(self, raw):
        try:
            return json.loads(raw.decode('utf-8')) if raw else {}
        except Exception:
            return None

    def _save_draft_core(self, slug, content, site):
        err = validate_content(slug, content, site)
        if err:
            return None, err
        dpath = draft_file(slug)
        try:
            os.makedirs(DRAFTS_DIR, exist_ok=True)
            # 草稿也留最近 5 份历史，防止误操作
            if os.path.exists(dpath):
                hist_dir = os.path.join(DRAFTS_DIR, 'history-' + slug)
                backup_rotate(dpath, hist_dir, 'draft-', keep=5)
            atomic_write(dpath, content)
        except Exception as exc:
            return None, '写入失败：' + str(exc)
        return {'savedAt': datetime.datetime.now(CST).strftime('%Y-%m-%d %H:%M:%S'), 'bytes': len(content.encode('utf-8'))}, ''

    def _save_draft_api(self, slug, raw):
        sites = load_sites()
        site = find_site(sites, slug)
        if not site:
            return self._json(404, {'ok': False, 'error': '子站不存在'})
        data = self._body_json(raw)
        if data is None:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        content = data.get('content', '')
        info, err = self._save_draft_core(slug, content, site)
        if err:
            return self._json(400, {'ok': False, 'error': err})
        return self._json(200, {'ok': True, 'draft': True, 'slug': slug, 'savedAt': info['savedAt'], 'bytes': info['bytes']})

    def _save(self, raw):
        """旧接口向后兼容：写入橙赛主站草稿（不直接改线上）。"""
        data = self._body_json(raw)
        if data is None:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        sites = load_sites()
        site = find_site(sites, 'orange') or {'slug': 'orange', 'builtin': True}
        content = data.get('content', '')
        info, err = self._save_draft_core('orange', content, site)
        if err:
            return self._json(400, {'ok': False, 'error': err})
        return self._json(200, {
            'ok': True, 'draft': True, 'savedAt': info['savedAt'], 'bytes': info['bytes'],
            'message': '草稿已保存，点击「发布上线」后访客可见',
        })

    def _create_site(self, raw):
        data = self._body_json(raw)
        if data is None:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        slug = str(data.get('slug') or '').strip().lower()
        title = str(data.get('title') or '').strip()
        summary = str(data.get('summary') or '').strip()
        cover = str(data.get('cover') or '').strip()
        theme_color = str(data.get('themeColor') or '#FF6B00').strip()
        if not SLUG_RE.match(slug) or slug in RESERVED_SLUGS:
            return self._json(400, {'ok': False, 'error': '子站标识只能用小写字母、数字和连字符（1-30 位），且不能使用保留词'})
        if not title or len(title) > 60:
            return self._json(400, {'ok': False, 'error': '标题必填，且不超过 60 个字'})
        if len(summary) > 200:
            return self._json(400, {'ok': False, 'error': '简介不超过 200 个字'})
        if not HEX_RE.match(theme_color):
            theme_color = '#FF6B00'
        if cover and not re.match(r'^(https?://|/)', cover):
            cover = '/' + cover
        if len(cover) > 500:
            return self._json(400, {'ok': False, 'error': '封面图地址过长'})
        sites = load_sites()
        if find_site(sites, slug) or os.path.exists(site_dir(slug)):
            return self._json(409, {'ok': False, 'error': '该子站标识已被使用'})
        try:
            order = int(data.get('order')) if data.get('order') not in (None, '') else (max([int(s.get('order') or 999) for s in sites if isinstance(s, dict)] or [0]) + 1)
        except (TypeError, ValueError):
            order = max([int(s.get('order') or 999) for s in sites if isinstance(s, dict)] or [0]) + 1
        try:
            scaffold_site(slug, title, summary, cover, theme_color)
        except Exception as exc:
            return self._json(500, {'ok': False, 'error': '创建子站失败：' + str(exc)})
        entry = {
            'slug': slug, 'title': title, 'summary': summary, 'cover': cover,
            'themeColor': theme_color, 'path': '/s/%s/' % slug, 'order': order,
            'status': 'draft', 'builtin': False, 'updatedAt': now_iso(), 'createdAt': now_iso(),
        }
        sites.append(entry)
        save_sites(sites)
        return self._json(200, {'ok': True, 'site': entry})

    def _publish_site(self, slug, raw):
        sites = load_sites()
        site = find_site(sites, slug)
        if not site:
            return self._json(404, {'ok': False, 'error': '子站不存在'})
        dpath, ppath = draft_file(slug), published_file(slug)
        data = self._body_json(raw) or {}
        content = ''
        if isinstance(data.get('content'), str) and data.get('content'):
            content = data['content']
        elif os.path.exists(dpath):
            content = read_text(dpath)
        elif os.path.exists(ppath):
            content = read_text(ppath)
        err = validate_content(slug, content, site)
        if err:
            return self._json(400, {'ok': False, 'error': err})
        try:
            # 备份旧版本
            backup_rotate(ppath, os.path.join(SITE_BACKUPS_DIR, slug), 'content-')
            atomic_write(ppath, content)
            # 标准子站：把内容里的标题/简介/主题色同步回清单，保证首页卡片一致
            if not site.get('builtin'):
                obj = parse_standard_content(content)
                if obj:
                    meta, theme, hero = obj.get('meta') or {}, obj.get('theme') or {}, obj.get('hero') or {}
                    if meta.get('title'):
                        site['title'] = str(meta.get('title'))[:60]
                    if meta.get('description'):
                        site['summary'] = str(meta.get('description'))[:200]
                    if HEX_RE.match(str(theme.get('primary') or '')):
                        site['themeColor'] = str(theme.get('primary'))
                    if hero.get('image'):
                        site['cover'] = str(hero.get('image'))
            site['status'] = 'published'
            site['updatedAt'] = now_iso()
            save_sites(sites)
            try:
                if os.path.exists(dpath):
                    os.remove(dpath)
            except OSError:
                pass
        except Exception as exc:
            return self._json(500, {'ok': False, 'error': '发布失败：' + str(exc)})
        git_info = git_sync_best_effort('发布子站：%s（%s）' % (site.get('title') or slug, slug))
        return self._json(200, {
            'ok': True, 'slug': slug, 'url': '/s/%s/index.html' % slug,
            'publishedAt': site['updatedAt'], 'bytes': len(content.encode('utf-8')), 'git': git_info,
        })

    def _discard_draft(self, slug, raw):
        sites = load_sites()
        if not find_site(sites, slug):
            return self._json(404, {'ok': False, 'error': '子站不存在'})
        dpath = draft_file(slug)
        if os.path.exists(dpath):
            try:
                os.remove(dpath)
            except OSError as exc:
                return self._json(500, {'ok': False, 'error': '删除草稿失败：' + str(exc)})
        return self._json(200, {'ok': True, 'slug': slug, 'discarded': True})

    def _archive_site(self, slug, raw):
        sites = load_sites()
        site = find_site(sites, slug)
        if not site:
            return self._json(404, {'ok': False, 'error': '子站不存在'})
        if site.get('builtin') or slug in BUILTIN_SLUGS:
            return self._json(400, {'ok': False, 'error': '内置主站不可归档'})
        try:
            d = site_dir(slug)
            if os.path.isdir(d):
                os.makedirs(ARCHIVE_DIR, exist_ok=True)
                dest = os.path.join(ARCHIVE_DIR, '%s-%s' % (slug, stamp_ms()))
                shutil.move(d, dest)
            dpath = draft_file(slug)
            if os.path.exists(dpath):
                os.remove(dpath)
            sites = [s for s in sites if not (isinstance(s, dict) and s.get('slug') == slug)]
            save_sites(sites)
        except Exception as exc:
            return self._json(500, {'ok': False, 'error': '归档失败：' + str(exc)})
        git_info = git_sync_best_effort('归档子站：%s（%s）' % (site.get('title') or slug, slug))
        return self._json(200, {'ok': True, 'slug': slug, 'archived': True, 'git': git_info})


if __name__ == '__main__':
    print('boosbiz editor api listening on %s:%d' % (HOST, PORT), flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
