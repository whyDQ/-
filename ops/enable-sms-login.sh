#!/usr/bin/env bash
# 把内容编辑器登录改为「绑定手机号 + 腾讯云短信验证码」，原密码保留为隐藏兜底（页面不再显示）。
# 用法（服务器终端）：
#   sudo bash /opt/boosbiz-com/ops/enable-sms-login.sh 手机号 SecretId SecretKey SdkAppId 签名 模板ID
# 例：
#   sudo bash /opt/boosbiz-com/ops/enable-sms-login.sh 13800138000 AKIDxxxx SecretKeyxxxx 1400123456 帛盛商赛 1234567
set -euo pipefail

PHONE="${1:-}"; SID="${2:-}"; SKEY="${3:-}"; APPID="${4:-}"; SIGN="${5:-}"; TPL="${6:-}"
if [ -z "$PHONE" ] || [ -z "$SID" ] || [ -z "$SKEY" ] || [ -z "$APPID" ] || [ -z "$SIGN" ] || [ -z "$TPL" ]; then
  echo "用法: sudo bash ops/enable-sms-login.sh 手机号 SecretId SecretKey SdkAppId 签名 模板ID"
  exit 1
fi
if ! printf '%s' "$PHONE" | grep -Eq '^1[0-9]{10}$'; then
  echo "!! 手机号格式不对：$PHONE"; exit 1
fi

DIR=/opt/boosbiz-caddy
REPO=/opt/boosbiz-com
STAMP=$(date +%Y%m%d-%H%M%S)

echo "== 1/5 更新后台代码 =="
sudo cp "$REPO/ops/editor-api-server.py" "$DIR/api/server.py"
echo "已复制到 $DIR/api/server.py"

echo "== 2/5 写入短信配置（仅 root 可读）=="
TMP=$(mktemp)
cat > "$TMP" <<EOF
EDITOR_PHONE=$PHONE
TENCENT_SMS_SECRET_ID=$SID
TENCENT_SMS_SECRET_KEY=$SKEY
TENCENT_SMS_SDK_APP_ID=$APPID
TENCENT_SMS_SIGN=$SIGN
TENCENT_SMS_TEMPLATE_ID=$TPL
TENCENT_SMS_REGION=ap-guangzhou
EOF
sudo install -m 600 -o root -g root "$TMP" "$DIR/sms.env"
rm -f "$TMP"
echo "已写入 $DIR/sms.env"

echo "== 3/5 让 editor-api 读取 sms.env =="
sudo cp -a "$DIR/docker-compose.yml" "$DIR/docker-compose.yml.bak-$STAMP"
sudo python3 - "$DIR/docker-compose.yml" <<'PY'
import re, sys
p = sys.argv[1]
txt = open(p, encoding='utf-8').read()
lines = txt.splitlines()
start = None
for i, ln in enumerate(lines):
    if re.match(r'^  editor-api:\s*$', ln):
        start = i
        break
if start is None:
    print('!! docker-compose.yml 里找不到 editor-api 服务'); sys.exit(1)
end = len(lines)
for j in range(start + 1, len(lines)):
    if re.match(r'^  \S', lines[j]) or re.match(r'^\S', lines[j]):
        end = j
        break
block = lines[start:end]
if any(re.match(r'^    env_file:\s*$', x) for x in block):
    print('env_file 已存在，跳过')
else:
    lines[end:end] = ['    env_file:', '      - ./sms.env']
    open(p, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    print('已为 editor-api 增加 env_file: ./sms.env')
PY

echo "== 4/5 重建 editor-api 容器 =="
cd "$DIR"
sudo docker compose up -d --force-recreate editor-api

echo "== 5/5 验证 =="
sleep 2
sudo docker compose logs --tail 6 editor-api 2>&1 | tail -6 || true
PAGE=$(curl -s --max-time 10 https://yijnsim.com/ || true)
if printf '%s' "$PAGE" | grep -q '获取验证码'; then
  echo "OK: yijnsim.com 已切换为手机号验证码登录页"
else
  echo "!! 未看到验证码登录页，仍为原页面。请检查：sudo docker compose logs --tail 30 editor-api"
  echo "   回滚：sudo cp $DIR/docker-compose.yml.bak-$STAMP $DIR/docker-compose.yml && cd $DIR && sudo docker compose up -d --force-recreate editor-api"
  exit 1
fi
echo "完成。请用绑定的手机号 $PHONE 获取验证码登录。"
