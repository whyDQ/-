#!/usr/bin/env bash
# 修复 boosbiz.com 的 Caddy 路由：让 /s/<slug>/ 目录请求正确返回子站 index.html，
# 而不是被 try_files 回退到门户首页 /index.html。
# 用法：在服务器终端执行 sudo bash /opt/boosbiz-com/ops/enable-subsite-routing.sh
set -e
CFG=/opt/boosbiz-caddy/Caddyfile
CT=boosbiz-caddy-caddy-1
if [ ! -f "$CFG" ]; then
  echo "找不到 $CFG"
  exit 1
fi
if grep -q 'try_files {path} {path}/index.html' "$CFG"; then
  echo "Caddyfile 已包含子站目录规则，跳过修改"
else
  sudo cp -a "$CFG" "$CFG.bak-$(date +%Y%m%d-%H%M%S)"
  sudo sed -i 's#try_files {path} /index.html#try_files {path} {path}/index.html {path}.html /index.html#g' "$CFG"
  echo "已更新 try_files 规则（已备份原 Caddyfile）"
fi
sudo docker exec "$CT" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
if sudo docker exec "$CT" caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile; then
  echo "Caddy 已热加载，子站目录入口生效"
else
  echo "热加载失败，改为重启 caddy 容器"
  cd /opt/boosbiz-caddy && sudo docker compose restart caddy
fi
echo "完成：https://boosbiz.com/s/orange/ 应显示橙赛主站"
