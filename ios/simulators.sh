#!/bin/bash
# One isolated device per invocation. Never install over a developer's saved game.
set -euo pipefail
cd "$(dirname "$0")"
if [[ $# != 1 || ( $1 != iPhone && $1 != iPad ) ]]; then
  echo "Usage: ios/simulators.sh iPhone|iPad" >&2
  exit 2
fi
kind=$1
out=${RUNNER_TEMP:?}/town-test
mkdir -p "$out/shots"
# Serialize independent test runs too, including the gap between selection and boot.
lock="${TMPDIR:-/tmp}/cartown-simulator-$UID.lock"
mkdir "$lock" || { echo "已有汽车小镇模拟器测试，本次停止。" >&2; exit 1; }
udid=
cleanup_device() {
  if [[ -n "$udid" ]]; then
    xcrun simctl shutdown "$udid" || true
    xcrun simctl delete "$udid" || { rmdir "$lock"; exit 1; }
  fi
  rmdir "$lock"
}
trap cleanup_device EXIT
trap 'exit 130' INT TERM HUP
profile=$(xcrun simctl list -j | python3 simulator_profile.py "$kind")
read -r model runtime <<< "$profile"
test -n "$model" && test -n "$runtime" || exit 2
udid=$(xcrun simctl create "CarTown-UI-$kind-$$" "$model" "$runtime")
build=(-scheme CarTown -project CarTown.xcodeproj -configuration Debug
  -destination "platform=iOS Simulator,id=$udid" -derivedDataPath "$out/build"
  -parallel-testing-enabled NO)
xcodebuild "${build[@]}" build-for-testing
xcrun simctl bootstatus "$udid" -b
# XCTest owns the first launch. A separate prelaunch would create a second
# WebContent process immediately before XCUIApplication.launch replaces it.
xcrun simctl install "$udid" "$out/build/Build/Products/Debug-iphonesimulator/CarTown.app"
failed=0
xcodebuild "${build[@]}" -resultBundlePath "$out/$kind.xcresult" test-without-building || failed=1
xcrun xcresulttool export attachments --path "$out/$kind.xcresult" --output-path "$out/shots/$kind"
exit "$failed"
