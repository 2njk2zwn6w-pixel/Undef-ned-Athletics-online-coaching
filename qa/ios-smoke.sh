#!/usr/bin/env bash
set -euo pipefail
mkdir -p smoke-output extracted
tar -xzf artifact/undefined-coaching-staging-simulator.tar.gz -C extracted
APP=$(find extracted -maxdepth 1 -name '*.app' | head -1)
test -n "$APP"
BUNDLE=com.undefinedathletics.coaching.staging
/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$APP/Info.plist" | grep -Fx "$BUNDLE"
UDID=$(xcrun simctl list devices available -j | python3 -c 'import json,sys; d=json.load(sys.stdin)["devices"]; print(next(x["udid"] for k in sorted(d,reverse=True) for x in d[k] if x["name"].startswith("iPhone") and x.get("isAvailable")))')
test -n "$UDID"
trap 'xcrun simctl shutdown "$UDID" || true' EXIT
xcrun simctl boot "$UDID"
xcrun simctl bootstatus "$UDID" -b
xcrun simctl status_bar "$UDID" override --time "9:41" --batteryState charged --batteryLevel 100 || true
xcrun simctl install "$UDID" "$APP"
xcrun simctl launch "$UDID" "$BUNDLE" | tee smoke-output/launch.txt
sleep 12
xcrun simctl io "$UDID" screenshot smoke-output/01-launch.png
xcrun simctl spawn "$UDID" launchctl list > smoke-output/processes.txt
grep -F "$BUNDLE" smoke-output/processes.txt
echo "PASS: simulator app installed, launched and remained running; no account login"
