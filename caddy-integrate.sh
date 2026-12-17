#!/bin/bash
# 把静态站 /opt/boosbiz-com 接入现有 Caddy（Docker 项目 /opt/inbox-sandbox）
# 不碰旧站 yijnsim.com 的 reverse_proxy 配置；仅追加一个 boosbiz.com 站点块 + 挂载目录
set -e
cd /opt/inbox-sandbox

CT=inbox-sandbox-caddy-1
SVC=$(sudo docker inspect "$CT" --format '{{index .Config.Labels "com.docker.compose.service"}}')
echo "caddy service: $SVC"

# 1) 备份现有配置
STAMP=$(date +%Y%m%d-%H%M%S)
sudo cp -a infra/caddyfile "infra/caddyfile.bak-$STAMP"
[ -f docker-compose.override.yml ] && sudo cp -a docker-compose.override.yml "docker-compose.override.yml.bak-$STAMP"
echo "已备份 infra/caddyfile.bak-$STAMP"

# 2) 追加 boosbiz.com 站点块（幂等）
if ! grep -q "boosbiz.com" infra/caddyfile; then
sudo tee -a infra/caddyfile >/dev/null <<'EOF'

# ---- 新站 boosbiz.com（静态站）----
boosbiz.com, www.boosbiz.com {
	root * /srv/boosbiz-com
	encode gzip
	try_files {path} /index.html
	file_server {
		hide .*
	}
}
EOF
  echo "已追加 boosbiz.com 站点块"
else
  echo "Caddyfile 已有 boosbiz.com，跳过追加"
fi

# 3) 先校验语法；不通过就还原，绝不影响旧站
if ! sudo docker exec "$CT" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; then
  echo "!! 配置校验失败，已还原 Caddyfile"
  sudo cp -a "infra/caddyfile.bak-$STAMP" infra/caddyfile
  exit 1
fi
echo "配置校验通过"

# 4) 给 caddy 容器挂载静态站目录
sudo tee docker-compose.override.yml >/dev/null <<EOF
services:
  $SVC:
    volumes:
      - /opt/boosbiz-com:/srv/boosbiz-com:ro
EOF

# 5) 仅重建 caddy 容器
sudo docker compose up -d "$SVC"

# 6) 等待 HTTPS 证书生效并验证
OK=0
for i in 1 2 3 4 5 6; do
  sleep 3
  CODE=$(curl -s -o /dev/null -w "%{http_code}" --resolve boosbiz.com:443:127.0.0.1 https://boosbiz.com/ || true)
  echo "尝试 $i: https://boosbiz.com -> $CODE"
  [ "$CODE" = "200" ] && OK=1 && break
done

echo "== caddy 日志（末尾 10 行）=="
sudo docker logs --tail 10 "$CT" 2>&1 || true

if [ "$OK" = "1" ]; then
  echo "✅ boosbiz.com 已通过 Caddy 生效，现在关闭 8080 的 nginx"
  sudo systemctl disable --now nginx 2>/dev/null || true
else
  echo "⚠️ 暂时没拿到 200（证书可能还在签发），nginx 先保留；稍后重试或把日志发我"
fi
