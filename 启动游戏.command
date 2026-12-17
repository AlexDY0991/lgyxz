#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
if ! command -v node >/dev/null || ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);if(a<22||a===22&&b<13)process.exit(1)'; then
  echo "请先安装 Node.js 22.13 或更新版本。单机游玩可直接打开 build 中的 HTML 文件。"
  read -r "ans?按回车退出"
  exit 1
fi
export GAME_HOST=127.0.0.1
port="${GAME_PORT:-43971}"
if curl -fsS --max-time 2 "http://127.0.0.1:$port/health" 2>/dev/null | grep -q thirteenth-chime; then
  open "http://127.0.0.1:$port/"
  echo "游戏已在本机运行。"
  exit 0
fi
(sleep 1; if curl -fsS --max-time 2 "http://127.0.0.1:$port/health" 2>/dev/null | grep -q thirteenth-chime;then open "http://127.0.0.1:$port/";fi)&
exec node build/room.mjs
