# boosbiz.com 上线 · 方案 B（独立端口，不动旧站）

> 服务器：腾讯云轻量 · Ubuntu · 43.156.132.67 · 新加坡
> 旧站 yijnsim.com：Docker compose 项目 `/opt/inbox-sandbox`，Caddy 占着 80/443 → **全程不动**
> 新站 boosbiz.com：独立放一个目录，用一个**独立端口 8080** 提供，互不影响。
>
> 以后想让 `https://boosbiz.com` 直接打开（不带端口），等旧站开发完再单独接 Caddy，不影响现在上线。

---

## 最快方式：一键脚本（推荐）

1. 本机上传压缩包：
```bash
scp "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55/orange-campus-site.zip" root@43.156.132.67:/tmp/
```
   首次会问 `Are you sure...` 输 `yes` 回车，再输服务器密码。

2. 服务器黑窗口运行：
```bash
cat > /tmp/deploy.sh <<'EOF'
...（把 deploy-boosbiz.sh 的内容整段粘贴）...
EOF
bash /tmp/deploy.sh
```
   结束后会打印 `http://127.0.0.1:8080/ -> 200`。

3. 浏览器打开 `http://43.156.132.67:8080/`，如打不开就去防火墙放行 TCP 8080。

---

## 手动步骤（脚本不用时）

---

## 第 1 步：上传站点文件

本机 Mac 终端：

```bash
cd "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55"
zip -r orange-campus-site.zip index.html content.js script.js styles.css assets
scp orange-campus-site.zip root@43.156.132.67:/tmp/
```

服务器黑窗口：

```bash
sudo mkdir -p /opt/boosbiz-com
cd /opt/boosbiz-com
sudo unzip -o /tmp/orange-campus-site.zip
ls
```

看到 `index.html`、`content.js`、`assets` 即可。

---

## 第 2 步：装 nginx，只监听 8080

```bash
sudo apt update && sudo apt install -y nginx unzip
```

安装后 nginx 的默认站点可能占 80，会跟 Caddy 冲突，立即删掉默认站点并写只走 8080 的配置：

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

> 我们只动 `/etc/nginx` 下自己新建的文件，旧站 `/opt/inbox-sandbox` 和它的 Caddy 一个字节都不碰。

---

## 第 3 步：放行 8080

腾讯云轻量控制台 → 这台服务器 → 防火墙 → 添加规则：
- 应用类型：自定义
- 协议：TCP
- 端口：`8080`
- 来源：`0.0.0.0/0`

---

## 第 4 步：验证

浏览器打开：

```
http://43.156.132.67:8080/
```

看到橙赛首页 → 成功。

---

## 第 5 步：域名解析 boosbiz.com

域名控制台 → `boosbiz.com` → 解析 → 添加：

| 记录类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| A | `@` | `43.156.132.67` |
| A | `www` | `43.156.132.67` |

等几分钟后访问：

```
http://boosbiz.com:8080/
```

---

## 第 6 步（以后可选）：去掉端口

等旧站开发完成，把 `boosbiz.com` 加进 Caddy 按域名分流，即可用 `https://boosbiz.com` 直接访问，无需端口。现在不做不影响上线。

---

## 以后改内容

```bash
scp "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55/content.js" root@43.156.132.67:/opt/boosbiz-com/content.js
```

刷新网页即可。

---

## 排错

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `:8080` 打不开 | 防火墙没放行 8080 | 第 3 步加规则 |
| 打开是 Nginx 欢迎页 | 默认站点没删 | `sudo rm -f /etc/nginx/sites-enabled/default && sudo systemctl reload nginx` |
| `nginx -t` 报 80 被占 | 默认站点抢了 80 | 同上 |
| 旧站 yijnsim.com 打不开 | 若出现，立即 `sudo systemctl stop nginx` | 联系我再排查 |
