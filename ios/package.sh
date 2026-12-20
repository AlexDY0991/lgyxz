#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DEVELOPMENT_TEAM:?请设置本机 Apple 开发团队 ID}"
out="${OUT_DIR:-$PWD/../output/iOS/最新版}"
dd="${DERIVED_DATA:-$PWD/build/ios}"
mkdir -p "$out"
out="$(cd "$out" && pwd)"
stage="$(mktemp -d "$out/.package.XXXXXXXX")"
trap 'rm -rf "$stage"' EXIT
xcodebuild -quiet -project ios/Longge.xcodeproj -scheme Longge -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath "$dd" \
  DEVELOPMENT_TEAM="$DEVELOPMENT_TEAM" CODE_SIGN_STYLE=Automatic build
mkdir -p "$stage/Payload"
ditto "$dd/Build/Products/Release-iphoneos/Longge.app" "$stage/Payload/Longge.app"
ipa='龙哥英雄传.ipa'
(cd "$stage" && /usr/bin/zip -qry "$ipa" Payload)
unzip -tq "$stage/$ipa"
unzip -q "$stage/$ipa" -d "$stage/verify"
app="$stage/verify/Payload/Longge.app"
codesign --verify --deep --strict "$app"
cmp "$app/World.html" "build/龙哥英雄传-直接游玩.html"
test -s "$app/embedded.mobileprovision"
install -m 755 ios/install.command "$out/安装到iPhone.command"
mv -f "$stage/$ipa" "$out/$ipa"
echo "已验证并保存至 $out"
