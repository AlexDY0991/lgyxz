#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
export GAME_HOST=0.0.0.0
export GAME_PORT="${GAME_PORT:-43972}"
if ! command -v node >/dev/null;then
  echo "请先安装 Node.js 22.13 或更新版本。"
  read -r "ans?按回车退出"
  exit 1
fi
if curl -fsS --max-time 2 http://127.0.0.1:43971/health 2>/dev/null | grep -q thirteenth-chime;then
  echo "请先关闭 43971 本机游戏服务，避免两套服务同时写入账号。"
  read -r "ans?按回车退出"
  exit 1
fi
echo "此窗口允许局域网其他设备连接，请限可信局域网使用。关闭可按 Ctrl+C。"
(sleep 1; if curl -fsS --max-time 2 "http://127.0.0.1:$GAME_PORT/health" 2>/dev/null | grep -q thirteenth-chime;then open "http://127.0.0.1:$GAME_PORT/";fi)&
exec node build/room.mjs
