#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
app="$tmp/Payload/Longge.app"
echo '请用数据线连接 iPhone，解锁并开启开发者模式。'
unzip -q '龙哥英雄传.ipa' -d "$tmp"
codesign --verify --deep --strict "$app"
security cms -D -i "$app/embedded.mobileprovision" -o "$tmp/profile.plist"
xcrun devicectl list devices --json-output "$tmp/devices.json" >/dev/null
python3 - "$tmp" <<'PY'
import json, plistlib, sys, datetime, pathlib
root = pathlib.Path(sys.argv[1])
profile = plistlib.loads((root / 'profile.plist').read_bytes())
if profile['ExpirationDate'] <= datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None):
    sys.exit('签名已过期，请重新打包。')
devices = json.loads((root / 'devices.json').read_text())['result']['devices']
matches = [d for d in devices if d['hardwareProperties'].get('udid') in profile.get('ProvisionedDevices', [])
           and d['connectionProperties'].get('pairingState') == 'paired']
matches.sort(key=lambda d: d['connectionProperties'].get('tunnelState') != 'connected')
if not matches:
    sys.exit('没有找到已配对且已签名的 iPhone。请在 Xcode 中检查配对与设备注册。')
for i,d in enumerate(matches,1):
    print(i, d['deviceProperties']['name'], d['hardwareProperties'].get('marketingName',''))
    (root / str(i)).write_text(d['identifier'])
PY
read -r -p '输入设备序号并回车安装，直接回车取消：' n
if ! [[ "$n" =~ ^[1-9][0-9]*$ ]] || [ ! -f "$tmp/$n" ]; then echo '已取消。'; exit 0; fi
xcrun devicectl device install app --device "$(cat "$tmp/$n")" "$app"
echo '安装完成，请在 iPhone 上打开《龙哥英雄传》。'
