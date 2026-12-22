#!/bin/sh
set -eu
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
swiftc -frontend -parse Sources/*.swift
swiftc Sources/Library.swift Sources/PlayState.swift Sources/Picnic.swift Tests/main.swift -o "$work/check"
"$work/check" "$PWD/TownContent"
plutil -lint -- CarTown.xcodeproj/project.pbxproj PrivacyInfo.xcprivacy
if [ "$(uname)" = Darwin ]; then
    xcodebuild -project CarTown.xcodeproj -scheme CarTown -sdk iphonesimulator \
      -destination 'generic/platform=iOS Simulator' -derivedDataPath "$work/build" \
      CODE_SIGNING_ALLOWED=NO build
fi
