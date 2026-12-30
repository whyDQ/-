#!/usr/bin/env python3
"""boosbiz 在线内容编辑器后端
登录 + 会话 Cookie + 多子站管理（草稿 / 发布 / 归档 / 备份 / git 提交推送）
"""
import base64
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
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse, parse_qs, quote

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
HOME_CONTENT = os.path.join(DATA_DIR, 'boosbiz-content.json')
HOME_BACKUP_DIR = os.path.join(BACKUP_DIR, 'home-content')
GUIDE_ASSETS = os.path.join(DATA_DIR, 'guide-assets')
PASS_FILE = os.environ.get('EDITOR_PASS_FILE', '/run/editor-password')
PHONE = os.environ.get('EDITOR_PHONE', '').strip()          # 绑定的登录手机号（11 位）
SMS_SECRET_ID = os.environ.get('TENCENT_SMS_SECRET_ID', '').strip()
SMS_SECRET_KEY = os.environ.get('TENCENT_SMS_SECRET_KEY', '').strip()
SMS_SDK_APP_ID = os.environ.get('TENCENT_SMS_SDK_APP_ID', '').strip()
SMS_SIGN = os.environ.get('TENCENT_SMS_SIGN', '').strip()
SMS_TEMPLATE_ID = os.environ.get('TENCENT_SMS_TEMPLATE_ID', '').strip()
SMS_REGION = os.environ.get('TENCENT_SMS_REGION', 'ap-guangzhou').strip() or 'ap-guangzhou'
SMS_CODE_TTL = 300
SMS_COOLDOWN = 60
SMS_MAX_PER_HOUR = 6
HOST = os.environ.get('EDITOR_HOST', '0.0.0.0')
PORT = int(os.environ.get('EDITOR_PORT', '8791'))
GIT_BRANCH = os.environ.get('EDITOR_GIT_BRANCH', 'main')
GIT_ENABLED = os.environ.get('EDITOR_GIT_SYNC', '1') != '0'

MAX_BYTES = 2 * 1024 * 1024
MAX_READ = 12 * 1024 * 1024
UPLOAD_MAX = 8 * 1024 * 1024
ALLOWED_DOC_EXT = {'.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.zip', '.rar', '.txt', '.csv', '.jpg', '.jpeg', '.png', '.webp'}
KEEP_BACKUPS = 40
SESSION_SECONDS = 7 * 24 * 3600
MAX_FAILS = 5
LOCK_SECONDS = 300
BUILTIN_SLUGS = set()
SLUG_RE = re.compile(r'^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$')
RESERVED_SLUGS = {
    'api', 'assets', 'shared', 's', 'ops', 'editor', 'editor.html', 'index.html',
    'sites.json', 'favicon.ico', 'portal.css', 'portal.js', 'content.js', 'www',
}
HEX_RE = re.compile(r'^#[0-9a-fA-F]{3,8}$')
CST = datetime.timezone(datetime.timedelta(hours=8))

MIME = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
    '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
    '.woff': 'font/woff', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
    '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8',
    '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.csv': 'text/csv; charset=utf-8',
    '.zip': 'application/zip', '.rar': 'application/vnd.rar',
    '.doc': 'application/msword', '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xls': 'application/vnd.ms-excel', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    '.ppt': 'application/vnd.ms-powerpoint', '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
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


# ---------------- 手机号 + 短信验证码登录 ----------------

_guide_submits = {}   # ip -> [timestamps]
_sms_codes = {}   # phone -> {hash, exp, attempts, last, times[]}
_sms_ip = {}      # ip -> [send timestamps]


def norm_phone(v):
    s = re.sub(r'[^0-9]', '', str(v or ''))
    if len(s) == 13 and s.startswith('86'):
        s = s[2:]
    return s


def sms_enabled():
    return bool(PHONE and SMS_SECRET_ID and SMS_SECRET_KEY and SMS_SDK_APP_ID and SMS_SIGN and SMS_TEMPLATE_ID)


def code_digest(code):
    return hashlib.sha256((code + '|' + SMS_SECRET_KEY).encode('utf-8')).hexdigest()


def _hmac_sha256(key, msg):
    return hmac.new(key, msg.encode('utf-8'), hashlib.sha256).digest()


def tencent_sms_send(phone, code):
    """腾讯云短信 SendSms（TC3-HMAC-SHA256 签名，只用标准库）。返回 (ok, 错误说明)。"""
    host = 'sms.tencentcloudapi.com'
    service = 'sms'
    ts = int(time.time())
    date = datetime.datetime.utcfromtimestamp(ts).strftime('%Y-%m-%d')
    payload = json.dumps({
        'PhoneNumberSet': ['+86' + phone],
        'SmsSdkAppId': SMS_SDK_APP_ID,
        'SignName': SMS_SIGN,
        'TemplateId': SMS_TEMPLATE_ID,
        'TemplateParamSet': [code],
    }, separators=(',', ':'), ensure_ascii=False)
    ctype = 'application/json; charset=utf-8'
    canonical = 'POST\n/\n\ncontent-type:%s\nhost:%s\n\ncontent-type;host\n%s' % (
        ctype, host, hashlib.sha256(payload.encode('utf-8')).hexdigest())
    to_sign = 'TC3-HMAC-SHA256\n%d\n%s/%s/tc3_request\n%s' % (
        ts, date, service, hashlib.sha256(canonical.encode('utf-8')).hexdigest())
    k_date = _hmac_sha256(('TC3' + SMS_SECRET_KEY).encode('utf-8'), date)
    k_service = _hmac_sha256(k_date, service)
    k_signing = _hmac_sha256(k_service, 'tc3_request')
    signature = hmac.new(k_signing, to_sign.encode('utf-8'), hashlib.sha256).hexdigest()
    auth = ('TC3-HMAC-SHA256 Credential=%s/%s/%s/tc3_request, SignedHeaders=content-type;host, Signature=%s'
            % (SMS_SECRET_ID, date, service, signature))
    req = urllib.request.Request('https://' + host, data=payload.encode('utf-8'), method='POST', headers={
        'Authorization': auth,
        'Content-Type': ctype,
        'Host': host,
        'X-TC-Action': 'SendSms',
        'X-TC-Timestamp': str(ts),
        'X-TC-Version': '2021-01-11',
        'X-TC-Region': SMS_REGION,
    })
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            body = json.loads(r.read().decode('utf-8'))
    except Exception as exc:
        return False, str(exc)[:120]
    resp = body.get('Response') or {}
    if resp.get('Error'):
        return False, str(resp['Error'].get('Message') or resp['Error'].get('Code') or 'unknown')[:120]
    st = (resp.get('SendStatusSet') or [{}])[0]
    if st.get('Code') != 'Ok':
        return False, str(st.get('Message') or st.get('Code') or 'send failed')[:120]
    return True, ''


def verify_sms_code(phone, code):
    if not phone or phone != PHONE or not re.fullmatch(r'\d{6}', code or ''):
        return False
    now = time.time()
    with _lock:
        rec = _sms_codes.get(phone)
        if not rec:
            return False
        if now > rec['exp'] or rec['attempts'] >= 5:
            _sms_codes.pop(phone, None)
            return False
        if not hmac.compare_digest(code_digest(code), rec['hash']):
            rec['attempts'] += 1
            return False
        _sms_codes.pop(phone, None)
        return True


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


def scaffold_site(slug, title, summary, cover, theme_color, organizer='', category='', mode='', deadline='', team_size='', tags=None):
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
    tags = [str(t) for t in (tags or []) if str(t).strip()][:8]
    content = {
        'schemaVersion': 2,
        'meta': {
            'slug': slug, 'title': title, 'description': summary or title,
            'eyebrow': 'ORANGE CAMPUS · 赛事专题',
            'organizer': organizer or '', 'category': category or '', 'mode': mode or '',
            'deadline': deadline or '', 'teamSize': team_size or '', 'fee': 0, 'tags': tags,
        },
        'theme': {
            'primary': theme_color, 'accent': '#FFB25E', 'bg': '#FAF9F6',
            'ink': '#0E0F12', 'radius': 22, 'font': 'sans',
        },
        'hero': {
            'title': title,
            'subtitle': summary or '这里将展示本场赛事的详细介绍、赛程、规则与官方文件。',
            'image': cover or '',
        },
        'sections': [
            {
                'id': 'intro', 'type': 'text', 'title': '赛事介绍',
                'body': '请在编辑器里把这段文字改成本场赛事的介绍。保存草稿不会影响线上，点击「发布上线」后访客即可看到最新内容。',
            },
        ],
        'schedule': [
            {'date': '', 'title': '报名启动', 'desc': '请填写报名开始时间与说明'},
            {'date': deadline or '', 'title': '报名截止', 'desc': '请填写截止时间说明'},
            {'date': '', 'title': '比赛阶段', 'desc': '请填写后续赛程安排'},
        ],
        'rules': [
            {'title': '参赛对象', 'desc': '请填写参赛对象与组队要求'},
            {'title': '参赛形式', 'desc': '请填写线上/线下及赛制说明'},
            {'title': '参赛费用', 'desc': '请填写费用说明（如免费请注明）'},
        ],
        'awards': [
            {'title': '一等奖', 'desc': '请填写奖项名额与奖励内容'},
        ],
        'documents': [],
        'notices': [
            {'id': 'launch', 'title': title + ' 赛事信息发布', 'date': datetime.datetime.now(CST).strftime('%Y-%m-%d'),
             'pinned': True, 'summary': '本页面为赛事信息发布专题，最新赛程、规则与官方文件将在此持续更新。',
             'body': '本站仅提供赛事信息发布与官方文件下载，不设在线报名通道。报名时间与方式请以主办方官方通知为准。'},
        ],
        'registration': {
            'note': '本站仅发布赛事信息，不开放在线报名通道。',
            'method': '报名时间与报名方式请以主办方官方通知为准，本站不收集报名信息。',
            'officialUrl': '',
        },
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

SMS_LOGIN_HTML = r'''<!DOCTYPE html>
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
  .row{display:flex;gap:8px}
  input{width:100%;height:42px;border:1px solid #E6E9EF;border-radius:10px;padding:0 12px;font-size:14px;outline:none;background:#fff}
  input:focus{border-color:#FF6B00;box-shadow:0 0 0 3px rgba(255,107,0,.15)}
  button{height:42px;border:0;border-radius:10px;background:#FF6B00;color:#fff;font-size:14px;font-weight:700;cursor:pointer}
  button:hover{background:#E85F00}
  button:disabled{opacity:.55;cursor:default}
  #send{flex:0 0 112px;font-size:13px;font-weight:600;background:#fff;color:#14161A;border:1px solid #E6E9EF}
  #send:hover{background:#F5F7FA}
  .err{min-height:18px;margin:10px 0 0;font-size:12.5px;color:#D92D20}
  .ok{color:#067647}
  .foot{margin:12px 0 0;font-size:11.5px;color:#98A1AE;line-height:1.7}
</style>
</head>
<body>
  <main class="box">
    <div class="mark">橙</div>
    <h1>橙赛 · 内容编辑器</h1>
    <p class="sub">已绑定手机号登录，输入验证码进入</p>
    <form id="f" autocomplete="on" novalidate>
      <input id="ph" type="tel" name="phone" inputmode="numeric" maxlength="11" autocomplete="tel" placeholder="已绑定的手机号" autofocus>
      <div class="row">
        <input id="code" type="text" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="6 位验证码">
        <button id="send" type="button">获取验证码</button>
      </div>
      <button id="btn" type="submit">进入编辑器</button>
    </form>
    <p class="err" id="err"></p>
    <p class="foot">验证码 5 分钟内有效，60 秒后可重发；<br>仅限已绑定手机号登录</p>
  </main>
<script>
(function () {
  var f = document.getElementById('f'), ph = document.getElementById('ph'), code = document.getElementById('code'),
      err = document.getElementById('err'), btn = document.getElementById('btn'), send = document.getElementById('send');
  var timer = null;
  function say(msg, good) { err.textContent = msg || ''; err.className = 'err' + (good ? ' ok' : ''); }
  function post(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); });
  }
  function countdown(sec) {
    send.disabled = true;
    send.textContent = sec + ' 秒后重发';
    timer = setInterval(function () {
      sec -= 1;
      if (sec <= 0) { clearInterval(timer); timer = null; send.disabled = false; send.textContent = '获取验证码'; return; }
      send.textContent = sec + ' 秒后重发';
    }, 1000);
  }
  send.addEventListener('click', function () {
    say('');
    var p = (ph.value || '').replace(/[^0-9]/g, '');
    if (!/^1[0-9]{10}$/.test(p)) { say('请输入 11 位手机号'); ph.focus(); return; }
    send.disabled = true; send.textContent = '发送中…';
    post('/api/sms/send', { phone: p }).then(function (res) {
      if (res.ok && res.j && res.j.ok) { say('验证码已发送，请查收短信', true); countdown(60); code.focus(); return; }
      say((res.j && res.j.error) || '发送失败，请稍后重试');
      send.disabled = false; send.textContent = '获取验证码';
    }).catch(function () { say('网络错误，请重试'); send.disabled = false; send.textContent = '获取验证码'; });
  });
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    say('');
    var p = (ph.value || '').replace(/[^0-9]/g, '');
    if (!/^1[0-9]{10}$/.test(p)) { say('请输入 11 位手机号'); ph.focus(); return; }
    if (!/^[0-9]{6}$/.test(code.value || '')) { say('请输入 6 位验证码'); code.focus(); return; }
    btn.disabled = true; btn.textContent = '验证中…';
    post('/api/login', { phone: p, code: code.value }).then(function (res) {
      if (res.ok && res.j && res.j.ok) { location.reload(); return; }
      say((res.j && res.j.error) || '验证码不正确');
      btn.disabled = false; btn.textContent = '进入编辑器'; code.select();
    }).catch(function () { say('网络错误，请重试'); btn.disabled = false; btn.textContent = '进入编辑器'; });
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
        host = (self.headers.get('Host') or '').split(':')[0].strip().lower()
        if path == '/api/tls-ask':
            return self._tls_ask(query)
        msub = re.match(r'^([a-z0-9-]+)\.boosbiz\.com$', host)
        if msub and msub.group(1) != 'www':
            return self._serve_subdomain(msub.group(1), path)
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
                return self._send(200, SMS_LOGIN_HTML if sms_enabled() else LOGIN_HTML, 'text/html; charset=utf-8')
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

        if path == '/api/home-content':
            return self._get_home_content()

        m = re.match(r'^/api/sites/([a-z0-9-]+)/preview$', path)
        if m:
            return self._preview_site(m.group(1))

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

    # ---------- CORS 预检 ----------
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Max-Age', '86400')
        self.end_headers()

    # ---------- POST ----------
    def do_POST(self):
        path = self.path.split('?', 1)[0].rstrip('/')
        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            length = 0
        if length > MAX_READ:
            return self._json(413, {'ok': False, 'error': '太大'})
        raw = self.rfile.read(length) if length > 0 else b''

        if path == '/api/sms/send':
            return self._send_code(raw)
        if path == '/api/login':
            return self._login(raw)
        if path == '/api/logout':
            destroy_session(self._cookie_token())
            return self._json(200, {'ok': True}, [
                ('Set-Cookie', 'yb_session=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict'),
            ])
        if path == '/api/guide/submit':
            return self._submit_guide(raw)
        if path == '/api/home-content':
            if not self._authed():
                return self._unauth()
            return self._save_home_content(raw)
        if path == '/api/save':
            if not self._authed():
                return self._unauth()
            return self._save(raw)
        if path == '/api/sites':
            if not self._authed():
                return self._unauth()
            return self._create_site(raw)
        m = re.match(r'^/api/sites/([a-z0-9-]+)/(draft|publish|discard|archive|upload)$', path)
        if m:
            if not self._authed():
                return self._unauth()
            slug, action = m.group(1), m.group(2)
            return {
                'draft': self._save_draft_api,
                'publish': self._publish_site,
                'discard': self._discard_draft,
                'archive': self._archive_site,
                'upload': self._upload_file,
            }[action](slug, raw)
        return self._json(404, {'ok': False, 'error': 'not found'})

    # ---------- 认证 ----------
    def _send_code(self, raw):
        if not sms_enabled():
            return self._json(400, {'ok': False, 'error': '短信登录尚未配置'})
        try:
            data = json.loads(raw.decode('utf-8')) if raw else {}
        except Exception:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        phone = norm_phone(data.get('phone'))
        if phone != PHONE:
            time.sleep(0.6)
            return self._json(400, {'ok': False, 'error': '该手机号未绑定'})
        ip = self._client_ip()
        now = time.time()
        with _lock:
            rec = _sms_codes.get(phone)
            if rec and now - rec['last'] < SMS_COOLDOWN:
                return self._json(429, {'ok': False, 'error': '请 %d 秒后再获取' % int(SMS_COOLDOWN - (now - rec['last']))})
            times = [t for t in (rec['times'] if rec else []) if now - t < 3600]
            if len(times) >= SMS_MAX_PER_HOUR:
                return self._json(429, {'ok': False, 'error': '获取次数过多，请稍后再试'})
            ip_times = [t for t in _sms_ip.get(ip, []) if now - t < 3600]
            if len(ip_times) >= 20:
                return self._json(429, {'ok': False, 'error': '获取次数过多，请稍后再试'})
        code = '%06d' % secrets.randbelow(1000000)
        ok, err = tencent_sms_send(phone, code)
        if not ok:
            print('[api] sms send failed: %s' % err, flush=True)
            return self._json(502, {'ok': False, 'error': '短信发送失败，请稍后再试'})
        with _lock:
            _sms_codes[phone] = {
                'hash': code_digest(code),
                'exp': now + SMS_CODE_TTL,
                'attempts': 0,
                'last': now,
                'times': times + [now],
            }
            _sms_ip[ip] = ip_times + [now]
        return self._json(200, {'ok': True, 'expiresIn': SMS_CODE_TTL})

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
        if sms_enabled() and str(data.get('code') or '').strip():
            ok = verify_sms_code(norm_phone(data.get('phone')), str(data.get('code') or '').strip())
            bad = '手机号或验证码不正确'
        else:
            pw = str(data.get('password') or '')
            real = read_password()
            ok = bool(real) and hmac.compare_digest(pw.encode('utf-8'), real.encode('utf-8'))
            bad = '密码不正确'
        if not ok:
            with _lock:
                rec = _fails.get(ip) or [0, 0]
                rec[0] += 1
                if rec[0] >= MAX_FAILS:
                    rec = [0, time.time() + LOCK_SECONDS]
                _fails[ip] = rec
            time.sleep(0.8)
            return self._json(401, {'ok': False, 'error': bad})
        with _lock:
            _fails.pop(ip, None)
        tok = new_session()
        return self._json(200, {'ok': True}, [
            ('Set-Cookie', 'yb_session=%s; Path=/; Max-Age=%d; HttpOnly; Secure; SameSite=Strict' % (tok, SESSION_SECONDS)),
        ])

    # ---------- 子域名站点 / TLS 校验 / 文件上传 ----------
    def _tls_ask(self, query):
        domain = (query.get('domain') or [''])[0].strip().lower()
        m = re.match(r'^([a-z0-9-]+)\.boosbiz\.com$', domain)
        if not m or m.group(1) == 'www':
            return self._json(403, {'ok': False, 'error': 'domain not allowed'})
        site = find_site(load_sites(), m.group(1))
        if site and site.get('status') == 'published':
            return self._json(200, {'ok': True})
        return self._json(403, {'ok': False, 'error': 'unknown subdomain'})

    def _serve_subdomain(self, slug, path):
        site = find_site(load_sites(), slug)
        if not site or site.get('status') != 'published':
            body = '<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><title>赛事不存在</title><body style="font-family:system-ui,sans-serif;padding:48px;text-align:center"><h2>赛事不存在或尚未发布</h2><p><a href="https://boosbiz.com/">返回橙赛主站</a></p></body></html>'
            return self._send(404, body, 'text/html; charset=utf-8')
        rel = None
        if path in ('', '/', '/index.html'):
            rel = os.path.join('s', slug, 'index.html')
        elif path.startswith('/s/%s/' % slug):
            rel = os.path.join('s', slug, path[len('/s/%s/' % slug):])
        elif path.startswith('/assets/'):
            rel = path.lstrip('/')
        elif path.startswith('/shared/'):
            rel = path.lstrip('/')
        elif path == '/favicon.ico':
            rel = os.path.join('assets', 'favicon.svg')
        if not rel:
            return self._send(404, 'not found', 'text/plain; charset=utf-8')
        root = os.path.realpath(DATA_DIR)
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
        self.send_header('Cache-Control', 'no-store' if ext in ('.html', '.js', '.css') else 'public, max-age=3600')
        self.end_headers()
        self.wfile.write(data)

    def _preview_site(self, slug):
        """返回自包含的预览页：草稿内容 + 内联样式与脚本，仅登录后可看。"""
        site = find_site(load_sites(), slug)
        if not site:
            return self._send(404, '赛事不存在', 'text/plain; charset=utf-8')
        d = site_dir(slug)
        html = read_text(os.path.join(d, 'index.html'))
        if not html:
            return self._send(404, '子站页面不存在', 'text/plain; charset=utf-8')
        theme = read_text(os.path.join(d, 'theme.css'))
        content = read_text(draft_file(slug)).strip() or read_text(published_file(slug))
        subsite = read_text(os.path.join(DATA_DIR, 'shared', 'subsite.js'))
        backdrop = read_text(os.path.join(DATA_DIR, 'shared', 'backdrop.js'))

        def inline_script(code):
            return '<script>' + code.replace('</script', '<\\/script') + '</script>'

        html = re.sub(r'<link[^>]+theme\.css[^>]*>', lambda m: '<style>' + theme.replace('</style', '<\\/style') + '</style>', html, count=1)
        html = re.sub(r'<script[^>]+content\.js[^>]*>\s*</script>', lambda m: inline_script(content), html, count=1)
        html = re.sub(r'<script[^>]+backdrop\.js[^>]*>\s*</script>', lambda m: inline_script(backdrop), html, count=1)
        html = re.sub(r'<script[^>]+subsite\.js[^>]*>\s*</script>', lambda m: inline_script(subsite), html, count=1)
        for a, b in (('"/s/', '"https://boosbiz.com/s/'), ("'/s/", "'https://boosbiz.com/s/"),
                     ('"/assets/', '"https://boosbiz.com/assets/'), ("'/assets/", "'https://boosbiz.com/assets/")):
            html = html.replace(a, b)
        banner = ('<div style="background:#14161A;color:#fff;font:500 12px/34px -apple-system,BlinkMacSystemFont,PingFang SC,Microsoft YaHei,sans-serif;'
                  'text-align:center;letter-spacing:.04em">预览模式 · 草稿内容，尚未发布（访客看不到）</div>')
        html = html.replace('<body>', '<body>' + banner, 1)
        return self._send(200, html, 'text/html; charset=utf-8')

    def _upload_file(self, slug, raw):
        sites = load_sites()
        site = find_site(sites, slug)
        if not site:
            return self._json(404, {'ok': False, 'error': '赛事不存在'})
        data = self._body_json(raw)
        if data is None:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        name = str(data.get('name') or '').strip()
        b64 = str(data.get('data') or '')
        if b64.startswith('data:') and ',' in b64:
            b64 = b64.split(',', 1)[1]
        try:
            blob = base64.b64decode(b64, validate=True)
        except Exception:
            return self._json(400, {'ok': False, 'error': '文件数据不正确'})
        if not blob:
            return self._json(400, {'ok': False, 'error': '文件为空'})
        if len(blob) > UPLOAD_MAX:
            return self._json(413, {'ok': False, 'error': '文件不能超过 8MB'})
        ext = os.path.splitext(name)[1].lower()
        if ext not in ALLOWED_DOC_EXT:
            return self._json(400, {'ok': False, 'error': '不支持的文件类型（支持 PDF、Office、压缩包、图片等）'})
        base = os.path.splitext(os.path.basename(name))[0]
        base = re.sub(r'[^A-Za-z0-9._\-\u4e00-\u9fff]+', '-', base).strip('-.')[:80] or 'file'
        docs_dir = os.path.join(site_dir(slug), 'assets', 'docs')
        os.makedirs(docs_dir, exist_ok=True)
        fname = base + ext
        idx = 1
        while os.path.exists(os.path.join(docs_dir, fname)):
            fname = '%s-%d%s' % (base, idx, ext)
            idx += 1
        try:
            with open(os.path.join(docs_dir, fname), 'wb') as f:
                f.write(blob)
        except OSError as exc:
            return self._json(500, {'ok': False, 'error': '保存文件失败：' + str(exc)})
        size_label = ('%.1f MB' % (len(blob) / 1048576.0)) if len(blob) >= 1048576 else ('%d KB' % max(1, int(round(len(blob) / 1024.0))))
        return self._json(200, {
            'ok': True, 'url': '/s/%s/assets/docs/%s' % (slug, quote(fname)),
            'name': fname, 'size': len(blob), 'sizeLabel': size_label, 'type': ext.lstrip('.').upper(),
        })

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
            item.setdefault('subdomain', slug + '.boosbiz.com')
            item['hasDraft'] = os.path.exists(draft_file(slug))
            item['hasPublished'] = os.path.exists(published_file(slug))
            out.append(item)
        return self._json(200, {'ok': True, 'sites': out})

    def _submit_guide(self, raw):
        """公开投稿：任何人可发布一篇备赛攻略（无需登录），限流 + 校验。"""
        cors = [('Access-Control-Allow-Origin', '*')]
        ip = self._client_ip()
        now = time.time()
        with _lock:
            times = [t for t in _guide_submits.get(ip, []) if now - t < 3600]
            if len(times) >= 3:
                return self._json(429, {'ok': False, 'error': '发布太频繁了，请一小时后再试'}, cors)
        data = self._body_json(raw)
        if data is None:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'}, cors)
        title = str(data.get('title') or '').strip()[:60]
        body = str(data.get('body') or '').strip()
        category = str(data.get('category') or '').strip()[:20]
        raw_tags = data.get('tags') or []
        raw_events = data.get('events') or []
        image = str(data.get('image') or '')
        if len(title) < 2:
            return self._json(400, {'ok': False, 'error': '请填写标题（至少 2 个字）'}, cors)
        if len(body) < 30:
            return self._json(400, {'ok': False, 'error': '正文至少写 30 个字'}, cors)
        if len(body) > 8000:
            return self._json(400, {'ok': False, 'error': '正文最多 8000 字'}, cors)
        tags = []
        if isinstance(raw_tags, list):
            for t in raw_tags:
                t = str(t).strip()[:20]
                if t and t not in tags:
                    tags.append(t)
        tags = tags[:8]
        events = []
        if isinstance(raw_events, list):
            for ev in raw_events:
                ev = str(ev).strip()
                if re.match(r'^[a-z0-9][a-z0-9-]{0,60}$', ev) and ev not in events:
                    events.append(ev)
        events = events[:5]
        try:
            with open(HOME_CONTENT, 'r', encoding='utf-8') as f:
                items = json.load(f)
        except Exception:
            items = []
        if not isinstance(items, list):
            items = []
        stamp = base64.b32encode(os.urandom(5)).decode('ascii').lower().rstrip('=')
        gid = 'guide-' + stamp
        existing = {str(it.get('id')) for it in items if isinstance(it, dict)}
        while gid in existing:
            stamp = base64.b32encode(os.urandom(5)).decode('ascii').lower().rstrip('=')
            gid = 'guide-' + stamp
        cover = 'guide'
        if image.startswith('data:') and ',' in image:
            head, b64 = image.split(',', 1)
            ext = '.png'
            if 'image/jpeg' in head or 'image/jpg' in head:
                ext = '.jpg'
            elif 'image/webp' in head:
                ext = '.webp'
            try:
                blob = base64.b64decode(b64, validate=True)
            except Exception:
                return self._json(400, {'ok': False, 'error': '图片数据不正确'}, cors)
            if len(blob) > 5 * 1024 * 1024:
                return self._json(413, {'ok': False, 'error': '封面图片不能超过 5MB'}, cors)
            if blob:
                try:
                    os.makedirs(GUIDE_ASSETS, exist_ok=True)
                    fname = gid + ext
                    with open(os.path.join(GUIDE_ASSETS, fname), 'wb') as f:
                        f.write(blob)
                    cover = '/guide-assets/' + fname
                except OSError as exc:
                    return self._json(500, {'ok': False, 'error': '保存图片失败：' + str(exc)}, cors)
        summary = re.sub(r'[#>\s]+', ' ', body).strip()[:70]
        today = datetime.datetime.now(CST).strftime('%Y-%m-%d')
        item = {
            'id': gid, 'type': 'guide', 'title': title, 'status': 'draft', 'featured': False,
            'summary': summary, 'body': body, 'short': '', 'headline': title, 'category': category,
            'teamSize': '', 'mode': '', 'related': events[0] if events else '', 'events': events,
            'organizer': '', 'audience': '', 'unit': '',
            'sourceName': '', 'year': '', 'tags': tags, 'categories': [], 'cover': cover,
            'heroImage': '', 'source': '', 'date': today,
        }
        items.insert(0, item)
        try:
            os.makedirs(HOME_BACKUP_DIR, exist_ok=True)
            if os.path.exists(HOME_CONTENT):
                shutil.copy2(HOME_CONTENT, os.path.join(HOME_BACKUP_DIR, 'boosbiz-content-' + stamp_ms() + '.json'))
            files = sorted(f for f in os.listdir(HOME_BACKUP_DIR) if f.endswith('.json'))
            for old in files[:-40]:
                try:
                    os.remove(os.path.join(HOME_BACKUP_DIR, old))
                except OSError:
                    pass
        except OSError:
            pass
        try:
            atomic_write(HOME_CONTENT, json.dumps(items, ensure_ascii=False, indent=2) + '\n')
        except OSError as exc:
            return self._json(500, {'ok': False, 'error': '保存失败：' + str(exc)}, cors)
        with _lock:
            _guide_submits[ip] = times + [now]
        git_sync_best_effort('公开投稿：' + title[:20])
        return self._json(200, {'ok': True, 'id': gid, 'pending': True, 'message': '提交成功，等待管理员审核'}, cors)

    def _get_home_content(self):
        try:
            with open(HOME_CONTENT, 'r', encoding='utf-8') as f:
                items = json.load(f)
        except Exception:
            items = []
        if not isinstance(items, list):
            items = []
        return self._json(200, {'ok': True, 'items': items})

    def _save_home_content(self, raw):
        data = self._body_json(raw)
        if data is None or not isinstance(data.get('items'), list):
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        items = data['items']
        if len(items) > 500:
            return self._json(400, {'ok': False, 'error': '内容条数过多'})
        seen = set()
        for it in items:
            if not isinstance(it, dict):
                return self._json(400, {'ok': False, 'error': '内容格式不正确'})
            iid = str(it.get('id') or '').strip()
            if not re.match(r'^[a-z0-9][a-z0-9_-]{0,72}$', iid):
                return self._json(400, {'ok': False, 'error': '编号不合法（只能小写字母、数字、- 和 _）：' + iid[:24]})
            if iid in seen:
                return self._json(400, {'ok': False, 'error': '编号重复：' + iid})
            seen.add(iid)
            if it.get('type') not in ('guide', 'data', 'event'):
                return self._json(400, {'ok': False, 'error': '类型不正确：' + iid})
            if not str(it.get('title') or '').strip():
                return self._json(400, {'ok': False, 'error': '标题不能为空：' + iid})
            if it.get('type') == 'data':
                pts = it.get('points')
                if not isinstance(pts, list) or not pts:
                    return self._json(400, {'ok': False, 'error': '数据指标至少需要一期数据：' + iid})
                for p in pts:
                    if not isinstance(p, dict) or not str(p.get('label') or '').strip():
                        return self._json(400, {'ok': False, 'error': '数据期次缺少名称：' + iid})
                    if not isinstance(p.get('value'), (int, float)):
                        return self._json(400, {'ok': False, 'error': '数据数值必须是数字：' + iid})
        try:
            os.makedirs(HOME_BACKUP_DIR, exist_ok=True)
            if os.path.exists(HOME_CONTENT):
                shutil.copy2(HOME_CONTENT, os.path.join(HOME_BACKUP_DIR, 'boosbiz-content-' + stamp_ms() + '.json'))
            files = sorted(f for f in os.listdir(HOME_BACKUP_DIR) if f.endswith('.json'))
            for old in files[:-40]:
                try:
                    os.remove(os.path.join(HOME_BACKUP_DIR, old))
                except OSError:
                    pass
        except OSError:
            pass
        try:
            atomic_write(HOME_CONTENT, json.dumps(items, ensure_ascii=False, indent=2) + '\n')
        except OSError as exc:
            return self._json(500, {'ok': False, 'error': '保存失败：' + str(exc)})
        git_info = git_sync_best_effort('更新主站内容（备赛攻略/行业数据）')
        return self._json(200, {'ok': True, 'count': len(items), 'savedAt': now_iso(), 'git': git_info})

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
        theme_color = str(data.get('themeColor') or '#E85D04').strip()
        organizer = str(data.get('organizer') or '').strip()[:80]
        category = str(data.get('category') or '').strip()[:30]
        mode = str(data.get('mode') or '').strip()[:20]
        deadline = str(data.get('deadline') or '').strip()[:20]
        team_size = str(data.get('teamSize') or '').strip()[:30]
        tags = data.get('tags') if isinstance(data.get('tags'), list) else []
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
            scaffold_site(slug, title, summary, cover, theme_color, organizer, category, mode, deadline, team_size, tags)
        except Exception as exc:
            return self._json(500, {'ok': False, 'error': '创建子站失败：' + str(exc)})
        entry = {
            'slug': slug, 'title': title, 'summary': summary, 'cover': cover,
            'themeColor': theme_color, 'path': '/s/%s/' % slug, 'subdomain': slug + '.boosbiz.com',
            'organizer': organizer, 'category': category, 'mode': mode, 'deadline': deadline,
            'teamSize': team_size, 'tags': [str(t)[:30] for t in tags][:8], 'order': order,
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
                    for k in ('organizer', 'category', 'mode', 'deadline', 'teamSize'):
                        if meta.get(k):
                            site[k] = str(meta.get(k))[:120]
                    if isinstance(meta.get('tags'), list):
                        site['tags'] = [str(t)[:30] for t in meta.get('tags', []) if str(t).strip()][:8]
                    if isinstance(meta.get('categories'), list) and meta.get('categories'):
                        site['categories'] = [str(c)[:20] for c in meta.get('categories', []) if str(c).strip()][:8]
                    prov = obj.get('provincial')
                    prov_out = []
                    if isinstance(prov, list):
                        for pv_item in prov:
                            if not isinstance(pv_item, dict):
                                continue
                            pv_name = str(pv_item.get('province') or '').strip()[:20]
                            reg_name = str(pv_item.get('region') or '').strip()[:20]
                            if not pv_name and not reg_name:
                                continue
                            prov_out.append({'province': pv_name, 'region': reg_name, 'name': str(pv_item.get('name') or '').strip()[:60]})
                    site['provincial'] = prov_out[:40]
                    site['subdomain'] = slug + '.boosbiz.com'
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
        git_info = git_sync_best_effort('发布赛事：%s（%s）' % (site.get('title') or slug, slug))
        return self._json(200, {
            'ok': True, 'slug': slug, 'url': '/s/%s/index.html' % slug,
            'subdomainUrl': 'https://%s.boosbiz.com/' % slug,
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
        git_info = git_sync_best_effort('归档赛事：%s（%s）' % (site.get('title') or slug, slug))
        return self._json(200, {'ok': True, 'slug': slug, 'archived': True, 'git': git_info})


if __name__ == '__main__':
    print('boosbiz editor api listening on %s:%d' % (HOST, PORT), flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
