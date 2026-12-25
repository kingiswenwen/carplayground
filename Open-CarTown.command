#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
launch=1
for arg in "$@"; do
  case "$arg" in
    --source) ;; # The mobile app always builds from this checkout.
    --check) launch=0 ;;
    *) echo '用法  ./Open-CarTown.command [--source] [--check]' >&2; exit 2 ;;
  esac
done

if [[ "$(uname -s)" == Darwin ]]; then
  if ! xcodebuild -version >/dev/null 2>&1 && [[ -d /Applications/Xcode.app/Contents/Developer ]]; then
    export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
  fi
  if ! xcodebuild -version || ! xcrun --sdk iphonesimulator --show-sdk-path >/dev/null; then
    echo '请先在 Xcode 安装 iOS 平台支持。' >&2
    exit 1
  fi
elif [[ $launch == 1 ]]; then
  echo '请在 Mac 上打开 Xcode，其他系统可用 --check 核对离线资源。' >&2
  exit 1
fi

supported_node() {
  command -v node >/dev/null && node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)'
}
if ! supported_node && [[ -r "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]]; then
  . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" --no-use
  nvm use --silent default || nvm use --silent node
fi
if ! supported_node || ! command -v npm >/dev/null; then
  echo "请安装 Node.js $(cat .nvmrc) 或其他兼容版本。" >&2
  exit 1
fi
if [[ ! -x node_modules/.bin/tsx || ! -x node_modules/.bin/vite ]]; then npm ci; fi
./node_modules/.bin/tsx ios/prepare.mts
ios/check.sh
if [[ $launch == 1 ]]; then open ios/CarTown.xcodeproj; fi
