#!/usr/bin/env python3
"""boosbiz 在线内容编辑器后端（登录 + 会话 Cookie + 保存 content.js + 登录后才提供编辑器和资源）"""
import datetime
import hashlib
import hmac
import json
import mimetypes
import os
import secrets
import shutil
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote

DATA_DIR = os.environ.get('EDITOR_DATA_DIR', '/data')
CONTENT = os.path.join(DATA_DIR, 'content.js')
EDITOR_HTML = os.path.join(DATA_DIR, 'editor.html')
ASSETS_DIR = os.path.join(DATA_DIR, 'assets')
BACKUP_DIR = os.environ.get('EDITOR_BACKUP_DIR', '/backups')
PASS_FILE = os.environ.get('EDITOR_PASS_FILE', '/run/editor-password')
HOST = os.environ.get('EDITOR_HOST', '0.0.0.0')
PORT = int(os.environ.get('EDITOR_PORT', '8791'))

MAX_BYTES = 2 * 1024 * 1024
KEEP_BACKUPS = 40
SESSION_SECONDS = 7 * 24 * 3600
MAX_FAILS = 5
LOCK_SECONDS = 300

MIME = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
    '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
    '.woff': 'font/woff', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
}

_sessions = {}   # token -> (expiry_ts, password_fingerprint)
_fails = {}      # ip -> [fail_count, locked_until_ts]
_lock = threading.Lock()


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
    server_version = 'boosbiz-editor/2.0'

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

    # ---------- GET ----------
    def do_GET(self):
        path = unquote(self.path.split('?', 1)[0])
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

        if path == '/content.js':
            try:
                with open(CONTENT, 'rb') as f:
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
                return self._json(401, {'ok': False, 'error': '未登录或登录已过期，请刷新页面重新登录'})
            return self._save(raw)
        return self._json(404, {'ok': False, 'error': 'not found'})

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

    def _save(self, raw):
        try:
            data = json.loads(raw.decode('utf-8'))
            content = data.get('content', '')
        except Exception:
            return self._json(400, {'ok': False, 'error': '请求格式不正确'})
        if not isinstance(content, str) or len(content) < 50 or 'window.SITE_CONTENT' not in content:
            return self._json(400, {'ok': False, 'error': '内容看起来不像 content.js，未保存'})
        try:
            os.makedirs(BACKUP_DIR, exist_ok=True)
            stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
            if os.path.exists(CONTENT):
                shutil.copy2(CONTENT, os.path.join(BACKUP_DIR, 'content-' + stamp + '.js'))
            tmp = CONTENT + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f:
                f.write(content)
            os.replace(tmp, CONTENT)
            backups = sorted(f for f in os.listdir(BACKUP_DIR) if f.startswith('content-'))
            for old in backups[:-KEEP_BACKUPS]:
                try:
                    os.remove(os.path.join(BACKUP_DIR, old))
                except OSError:
                    pass
        except Exception as exc:
            return self._json(500, {'ok': False, 'error': '写入失败：' + str(exc)})
        return self._json(200, {
            'ok': True,
            'savedAt': datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'bytes': len(content.encode('utf-8')),
        })


if __name__ == '__main__':
    print('boosbiz editor api listening on %s:%d' % (HOST, PORT), flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
