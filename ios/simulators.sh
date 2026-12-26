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
udid=
cleanup_device() {
  if [[ -n "$udid" ]]; then
    xcrun simctl shutdown "$udid" || true
    xcrun simctl delete "$udid"
    udid=
  fi
}
trap cleanup_device EXIT
app="$out/build/Build/Products/Debug-iphonesimulator/CarTown.app"
prepared=0
for kind in "$@"; do
  profile=$(python3 - "$out/devices.json" "$kind" <<'PY'
import json,sys
devices=json.load(open(sys.argv[1]))["devices"]
for key in sorted(devices,reverse=True):
    if ".iOS-" not in key: continue
    choices=[d for d in devices[key] if d["name"].startswith(sys.argv[2]) and d.get("deviceTypeIdentifier")]
    if choices:
        print(choices[0]["deviceTypeIdentifier"],key)
        break
PY
)
  read -r model runtime <<< "$profile"
  test -n "$model" && test -n "$runtime" || exit 2
  # Never install into an existing simulator or its save data. Only the
  # simulator created here is eligible for shutdown/deletion by the trap.
  udid=$(xcrun simctl create "CarTown-UI-$kind-$$" "$model" "$runtime")
  build=(-scheme CarTown -project CarTown.xcodeproj -configuration Debug
    -destination "platform=iOS Simulator,id=$udid" -derivedDataPath "$out/build"
    -parallel-testing-enabled NO)
  if [[ "$prepared" == 0 ]]; then
    xcodebuild "${build[@]}" build-for-testing
    prepared=1
  fi
  xcrun simctl bootstatus "$udid" -b
  # Separate first install and process creation from XCTest's launch timeout.
  # A cold start must succeed before any of the UI scenarios can run.
  xcrun simctl install "$udid" "$app"
  bundle=$(plutil -extract CFBundleIdentifier raw "$app/Info.plist")
  xcrun simctl launch "$udid" "$bundle"
  if ! xcodebuild "${build[@]}" -resultBundlePath "$out/$kind.xcresult" test-without-building; then failed=1; fi
  xcrun xcresulttool export attachments --path "$out/$kind.xcresult" --output-path "$out/shots/$kind"
  cleanup_device
done
exit ${failed:-0}
