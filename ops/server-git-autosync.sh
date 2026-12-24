#!/usr/bin/env bash
# 服务器端兜底自动同步脚本（当 editor-api 容器内没有 git 时使用）：
# 作用：发现 /opt/boosbiz-com 有未提交改动时，自动 git add/commit/push 到 GitHub main。
# 用法：chmod +x /opt/boosbiz-caddy/server-git-autosync.sh
#       crontab -e 添加：*/2 * * * * /opt/boosbiz-caddy/server-git-autosync.sh >> /opt/boosbiz-caddy/autosync.log 2>&1
# 前提：服务器已配置可写该仓库的 SSH 部署密钥（~/.ssh/id_ed25519 对应的公钥添加到 GitHub 仓库 Deploy keys 并勾选 Allow write）。
set -u
REPO="${BOOSBIZ_REPO:-/opt/boosbiz-com}"
BRANCH="${BOOSBIZ_BRANCH:-main}"
LOG_TAG="[autosync $(date '+%Y-%m-%d %H:%M:%S')]"

cd "$REPO" || { echo "$LOG_TAG 无法进入 $REPO"; exit 0; }
git config --global --add safe.directory "$REPO" >/dev/null 2>&1 || true

if [ -z "$(git status --porcelain)" ]; then
  exit 0
fi

git add -A
if git -c user.name="boosbiz-autosync" -c user.email="autosync@boosbiz.local" commit -m "自动同步：后台发布更新 $(date '+%Y-%m-%d %H:%M:%S')" >/dev/null 2>&1; then
  echo "$LOG_TAG 已提交本地变更"
else
  echo "$LOG_TAG 提交失败或无可提交内容"
  exit 0
fi

if GIT_TERMINAL_PROMPT=0 timeout 45 git push origin "HEAD:$BRANCH" >/dev/null 2>&1; then
  echo "$LOG_TAG 已推送到 GitHub $BRANCH"
else
  echo "$LOG_TAG 推送失败（请检查部署密钥与网络）；变更已在服务器本地提交，恢复后可手动 git push"
fi
