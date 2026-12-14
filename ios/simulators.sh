#!/bin/bash
# The CI runner uses only fresh simulators. All source materials are local.
set -euo pipefail
cd "$(dirname "$0")"
out=${RUNNER_TEMP:?}/town-test
mkdir -p "$out/shots"
xcrun simctl list devices available -j >"$out/devices.json"
case "${1:-}" in
  iPhone|iPad) ;;
  "") set -- iPad iPhone ;;
  *) exit 2 ;;
esac
for kind in "$@"; do
  udid=$(python3 - "$out/devices.json" "$kind" <<'PY'
import json,sys
devices=json.load(open(sys.argv[1]))["devices"]
for key in sorted(devices,reverse=True):
    if ".iOS-" not in key: continue
    choices=[d for d in devices[key] if d["name"].startswith(sys.argv[2])]
    if choices:
        print(choices[0]["udid"])
        break
PY
)
  test -n "$udid"
  xcrun simctl boot "$udid"
  xcrun simctl bootstatus "$udid" -b
  if ! xcodebuild -scheme CarTown -project CarTown.xcodeproj -destination "platform=iOS Simulator,id=$udid" \
        -derivedDataPath "$out/build" -parallel-testing-enabled NO \
        -resultBundlePath "$out/$kind.xcresult" test; then failed=1; fi
  xcrun xcresulttool export attachments --path "$out/$kind.xcresult" --output-path "$out/shots/$kind"
  xcrun simctl shutdown "$udid"
done
exit ${failed:-0}
