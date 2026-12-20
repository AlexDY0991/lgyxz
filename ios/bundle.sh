#!/bin/sh
set -eu
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$SRCROOT/.."
node build.mjs --web-only
dest="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH"
mkdir -p "$dest"
/usr/bin/install -m 644 "build/龙哥英雄传-直接游玩.html" "$dest/World.html"
