# 用 GitHub 私有仓库部署（令牌自己保管）

仓库：`https://github.com/whyDQ/-.git`　分支：`main`
服务器：`43.156.132.67`　站点目录：`/opt/boosbiz-com`

> 令牌（PAT）只在本机/服务器本地使用，不要发给任何人。
> 下面步骤里遇到 `TOKEN` 就替换成你自己的令牌。

> **当前线上状态（2026-12-17 已生效）**
> - `https://boosbiz.com/` 与 `https://www.boosbiz.com/` 已通过旧站同一个 Caddy 提供（按域名分流，目录 `/opt/boosbiz-com` 以只读挂载进 caddy 容器 `/srv/boosbiz-com`）
> - 旧站 `https://yijnsim.com/` 不受影响
> - 临时用的 nginx(8080) 已停用；腾讯云防火墙里的 8080 规则可以删除
> - 以后更新：本机 `git push` → 服务器 `cd /opt/boosbiz-com && sudo git pull` 即生效（Caddy 直接读该目录）

---

## 一、先在 GitHub 准备

1. 打开仓库：https://github.com/whyDQ/-
   确认已创建好（名字是单个 `-` 符号）。
2. 生成令牌（只需一次）：
   https://github.com/settings/tokens → **Generate new token (classic)**
   - Note: `deploy-boosbiz`
   - Expiration: 90 days
   - 勾选 **repo**
   - Generate → 复制那串字符（只显示一次），自己保存好。

---

## 二、本机把代码推上去（Mac 终端）

**不要在命令里写令牌**（容易在截图、终端历史里泄露）。让 Git 自己弹提示输入：

```bash
cd "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55"
git push -u origin main
```

- `Username for 'https://github.com':` → 输入 `whyDQ`
- `Password for 'https://whyDQ@github.com':` → **粘贴令牌后回车**（输入时屏幕不显示字符，正常）

首次推送成功后，以后直接 `git push` 即可。
> 若提示输入密码，输入令牌（不是 GitHub 登录密码）。

> 如果仓库里已有别人建的初始提交（README 等），需要先拉一次：
> `git pull --rebase origin main` 再 `git push`。

验证：刷新 https://github.com/whyDQ/- 能看到 `index.html`、`content.js`、`assets/` 等文件。

---

## 三、服务器拉代码并发布（黑窗口）

服务器首次拉（先确保目录为空）：
```bash
sudo rm -rf /opt/boosbiz-com
sudo mkdir -p /opt
sudo git clone https://github.com/whyDQ/-.git /opt/boosbiz-com
```

- `Username for 'https://github.com':` → 输入 `whyDQ`
- `Password for 'https://whyDQ@github.com':` → **粘贴令牌后回车**（不显示字符，正常）

Nginx 的 `root` 直接用仓库目录 `/opt/boosbiz-com`（里面就有 `index.html`、`content.js`、`script.js`、`styles.css`、`assets/`）。

配 Nginx（只监听 8080，不碰旧站 Caddy）：
```bash
sudo rm -f /etc/nginx/sites-enabled/default
sudo tee /etc/nginx/conf.d/boosbiz.conf > /dev/null <<'EOF'
server {
    listen 8080;
    listen [::]:8080;
    server_name boosbiz.com www.boosbiz.com 43.156.132.67;
    root /opt/boosbiz-com;
    index index.html;
    charset utf-8;
    location / { try_files $uri $uri/ /index.html; }
    location ~* \.(jpg|jpeg|png|gif|webp|svg|ico|woff2|css|js)$ { expires 30d; }
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
}
EOF
sudo nginx -t && sudo systemctl reload nginx
```

> 如果 nginx 还没装：`sudo apt update && sudo apt install -y nginx`
> 如果 8080 没放行：腾讯云轻量控制台 → 防火墙 → 添加 TCP 8080，来源 0.0.0.0/0。

验证：
```bash
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8080/
```
返回 `200` 即成功；浏览器打开 `http://43.156.132.67:8080/`。

---

## 四、以后更新内容（两步）

1. 本机改 `content.js`，然后：

```bash
cd "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55"
git add content.js && git commit -m "更新内容" && git push
```

2. 服务器黑窗口：

```bash
cd /opt/boosbiz-com && sudo git pull
```

刷新网页即可。**不用再传 zip、不用重装。**

> 令牌会过期；过期后 `git push` / `git pull` 报鉴权失败，重新生成一个令牌替换即可。

---

## 五、安全提醒

- 不要把带令牌的地址写进公开文档、截图、群聊。
- 建议令牌只勾 `repo`，90 天后过期自动失效。
- 若怀疑泄露：立即到 https://github.com/settings/tokens 撤销该令牌。
- 本机 Git 已把远程地址存成不带令牌的形式（`https://github.com/whyDQ/-.git`），只有你执行推送/拉取时才会用到令牌。
