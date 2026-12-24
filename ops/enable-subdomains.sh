#!/usr/bin/env bash
# 为每场比赛启用独立子域名（<slug>.boosbiz.com）：
# 1) 在 Caddy 全局配置中开启按需 TLS（向 editor-api 校验域名是否为本平台已发布赛事）
# 2) 增加 *.boosbiz.com 站点块，统一反向代理给 editor-api，由它按 Host 提供对应赛事子站
# 用法（服务器终端）：sudo bash /opt/boosbiz-com/ops/enable-subdomains.sh
set -u
CT=boosbiz-caddy-caddy-1
CFG=$(sudo docker inspect "$CT" --format '{{range .Mounts}}{{if eq .Destination "/etc/caddy/Caddyfile"}}{{.Source}}{{end}}{{end}}' 2>/dev/null)
[ -z "$CFG" ] && CFG=/opt/boosbiz-caddy/Caddyfile
if [ ! -f "$CFG" ]; then echo "找不到 Caddyfile: $CFG"; exit 1; fi
echo "Caddyfile: $CFG"
BAK="$CFG.bak-$(date +%Y%m%d-%H%M%S)"
sudo cp -a "$CFG" "$BAK"
TMP=$(mktemp)
if ! grep -q 'on_demand_tls' "$CFG"; then
  printf '{\n\ton_demand_tls {\n\t\task http://editor-api:8791/api/tls-ask\n\t}\n}\n\n' > "$TMP"
fi
cat "$CFG" >> "$TMP"
if ! grep -q '^\*\.boosbiz\.com' "$CFG"; then
  printf '\n# ---- 比赛子站：<slug>.boosbiz.com（按需签发证书，由 editor-api 按域名提供对应赛事子站）----\n*.boosbiz.com {\n\ttls {\n\t\ton_demand\n\t}\n\treverse_proxy editor-api:8791\n}\n' >> "$TMP"
fi
sudo cat "$TMP" > "$CFG"
rm -f "$TMP"
echo "--- 写入后的配置校验 ---"
if sudo docker exec "$CT" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; then
  if sudo docker exec "$CT" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile; then
    echo "SUBDOMAINS_OK: Caddy 已热加载子域名配置"
  else
    echo "热加载失败，重启 caddy 容器"
    cd /opt/boosbiz-caddy && sudo docker compose restart caddy
  fi
else
  echo "!! 配置校验失败，已还原原 Caddyfile"
  sudo cat "$BAK" > "$CFG"
  exit 1
fi
