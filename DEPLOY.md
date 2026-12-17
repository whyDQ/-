# 橙赛首页 · 云服务器上线指南（先用 IP 访问）

适用：已有一台带 SSH 权限的 Linux 云服务器，域名还没买，先用「服务器 IP」访问。
全站是纯静态文件（约 2.5MB），**不需要数据库、不需要后端程序**，装个 Nginx 把文件夹放进去就行。

> ⚠️ 如果你服务器上**已经有别的网站**（例如已有 Nginx 配置、已有域名在跑），
> **不要用本文档第 109 行的 `default_server`**，也不要执行删除 `/etc/nginx/sites-enabled/default`。
> 请改用 `START-HERE-新手部署.md` 的“先检查再动手”流程，只新增一个按新域名区分的 `server` 块，不动原有站点。

---

## 一、先搞清楚要传什么

上传到服务器的只有这 5 个「站点文件」：

```
index.html
content.js
script.js
styles.css
assets/          （整个文件夹：图片 + favicon + 字体）
```

**不用上传**：`content.template.js`、`CONTENT-GUIDE.md`、`DEPLOY.md`、`.workbuddy-ai/`。
（`content.js` 是唯一需要经常改的文件，以后更新内容只换它。）

---

## 二、本地先打包

在项目文件夹里，把这个目录打包成 `orange-campus-site.zip`：

```bash
cd "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55"
zip -r orange-campus-site.zip index.html content.js script.js styles.css assets
```

得到 `orange-campus-site.zip`（约 1~2MB）。

---

## 三、登录服务器并安装 Nginx

1. 打开终端，输入（把 IP 换成你的服务器公网 IP）：

```bash
ssh root@服务器公网IP
```

2. 登录后，根据系统安装 Nginx：

**Ubuntu / Debian：**
```bash
apt update && apt install -y nginx
```

**CentOS / Alma / Rocky：**
```bash
yum install -y nginx
```

3. 启动并设为开机自启：

```bash
systemctl enable nginx
systemctl start nginx
systemctl status nginx
```
看到 `active (running)` 就算成功。

---

## 四、上传文件到服务器

**方法 A（推荐）：在服务器上直接下载压缩包**

1. 先把 `orange-campus-site.zip` 传到服务器某个可访问的位置，再解压。
   最简单是先用本机 `scp` 传上去：

```bash
# 在你这台 Mac 的终端执行，把 IP 换成服务器公网 IP
scp "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55/orange-campus-site.zip" root@服务器公网IP:/tmp/
```

2. 回到服务器终端，建目录并解压：

```bash
mkdir -p /var/www/orange-campus
cd /var/www/orange-campus
unzip -o /tmp/orange-campus-site.zip
ls
```

看到 `index.html`、`content.js`、`assets/` 等文件即可。

> 如果服务器提示 `unzip: command not found`：
> Ubuntu 执行 `apt install -y unzip`，CentOS 执行 `yum install -y unzip`。

---

## 五、配置 Nginx 指向站点

新建配置文件：

```bash
nano /etc/nginx/conf.d/orange-campus.conf
```

粘贴下面内容（只改 `server_name` 为你的 IP）：

```nginx
server {
    listen 80 default_server;
    listen [::]:80 default_server;
    server_name 你的服务器公网IP;

    root /var/www/orange-campus;
    index index.html;

    # 中文路径、UTF-8 正常显示
    charset utf-8;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # 静态资源缓存（图片/字体/样式，30 天）
    location ~* \.(jpg|jpeg|png|gif|webp|svg|ico|woff2|woff|css|js)$ {
        expires 30d;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    # 允许 gzip 压缩，访问更快
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
}
```

保存：`Ctrl+O` 回车 → `Ctrl+X` 退出。

检查配置并生效：

```bash
nginx -t
systemctl reload nginx
```

> 如果 `nginx -t` 失败，通常是 `default_server` 冲突（系统自带站点也占用了 80 端口）。
> 解决办法：找到 `/etc/nginx/sites-enabled/default`，删掉它或改成 `listen 80;` 不带 `default_server`。

---

## 六、放行云服务器安全组

到云厂商控制台的**安全组 / 防火墙**里，放行：

- 入方向 TCP **80** 端口（网站访问）
- 如果以后要 HTTPS，再放行 **443**

本机防火墙（如启用了 ufw）：`ufw allow 80`

---

## 七、验证

在浏览器输入：

```
http://服务器公网IP/
```

能看到橙赛首页即成功。

手机和电脑都可以访问（同一公网地址）。

---

## 八、以后怎么更新内容

你日常只改本机的 `content.js`，然后：

```bash
scp "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55/content.js" root@服务器公网IP:/var/www/orange-campus/content.js
```

刷新网页即可看到新内容。

如果新增了图片：把图片放进本机 `assets/img/` 后，把整个 `assets/` 传一次：

```bash
scp -r "/Users/qq/WorkBuddy AI/2026-12-17-12-51-55/assets" root@服务器公网IP:/var/www/orange-campus/
```

---

## 九、以后买了域名要做什么

1. 在域名服务商后台，把域名解析到服务器 IP：
   - 记录类型：`A`
   - 主机记录：`@`（主域名）和 `www`（子域名各加一条）
   - 记录值：填服务器公网 IP
   - 等待几分钟到几小时生效
2. Nginx 配置里把 `server_name` 从 IP 换成你的域名，然后 `nginx -t && systemctl reload nginx`。
3. 想上 HTTPS（浏览器显示小锁）：
   - 安装证书工具：Ubuntu `apt install -y certbot python3-certbot-nginx`
   - 执行：`certbot --nginx -d 你的域名 -d www.你的域名`
   - 自动生成免费 HTTPS 证书并自动修改 Nginx。

---

## 十、排错速查

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 浏览器打不开 / 超时 | 安全组没放行 80 | 云控制台安全组放行 TCP 80 |
| 打开是 Nginx 欢迎页 | 配置没生效或站点没指向 | 检查 `root /var/www/orange-campus;` 与 `nginx -t` |
| 页面样式乱 / 图片不显示 | 只传了 index.html，没传 assets | 确认 `/var/www/orange-campus/assets/` 存在 |
| `nginx -t` 报 duplicate default server | 默认站点冲突 | 处理 `/etc/nginx/sites-enabled/default` |
| 404 找不到页面 | 目录路径写错 | 看 `ls /var/www/orange-campus` 是否有 `index.html` |

---

## 十一、一句话总结

> 把 `index.html`、`content.js`、`script.js`、`styles.css`、`assets/` 这 5 样放到服务器 `/var/www/orange-campus/`，Nginx 指向它，放行 80 端口，用 IP 就能访问。以后只换 `content.js`。
