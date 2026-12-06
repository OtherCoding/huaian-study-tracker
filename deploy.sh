#!/usr/bin/env bash
# 一键重新部署到 GitHub Pages
# 用法：./deploy.sh "这次改了什么"   （说明可省略）
# 学习进度存在浏览器 localStorage 里，部署只替换网站文件，进度不会丢。
set -euo pipefail
cd "$(dirname "$0")"

SITE_URL="$(sed -n 's/.*pagesUrl: *"\(.*\)".*/\1/p' site-config.js)"
MSG="${1:-update $(date '+%Y-%m-%d %H:%M')}"

if git diff --quiet && git diff --cached --quiet && [ -z "$(git ls-files --others --exclude-standard)" ]; then
  echo "没有需要部署的改动：$SITE_URL"
  exit 0
fi

# GitHub Pages 有 10 分钟缓存：给 js / css 换版本号，保证部署后浏览器马上用到新文件
STAMP="$(date '+%Y%m%d%H%M%S')"
sed -i '' -E "s/\?v=[0-9]+\"/?v=${STAMP}\"/g" index.html

git add -A
git commit -m "$MSG"
git push

if ! command -v gh >/dev/null 2>&1; then
  echo "已推送。约 1~2 分钟后生效：$SITE_URL"
  exit 0
fi

echo "已推送，等待 GitHub Pages 构建（通常 30 秒 ~ 2 分钟）…"
HEAD_SHA="$(git rev-parse HEAD)"
for _ in $(seq 1 40); do
  STATE="$(gh api repos/:owner/:repo/pages/builds/latest --jq '.status + " " + (.commit // "")' 2>/dev/null || true)"
  case "$STATE" in
    "built $HEAD_SHA") echo "✅ 部署完成：$SITE_URL"; exit 0 ;;
    errored*) echo "❌ Pages 构建失败，请到仓库 Settings → Pages 查看原因"; exit 1 ;;
  esac
  sleep 5
done
echo "⏳ 仍在构建，稍后刷新即可：$SITE_URL"
