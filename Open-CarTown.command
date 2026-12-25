#!/bin/bash
# From a clean clone, hydrate the two generated resources only. Swift source,
# project settings and the user's selected signing team stay in the checkout.
set -euo pipefail
cd "$(dirname "$0")"

mode=auto
launch=1
for arg in "$@"; do
  case "$arg" in
    --source) mode=source ;;
    --check) launch=0 ;;
    *) echo "用法  ./Open-CarTown.command [--source] [--check]" >&2; exit 2 ;;
  esac
done
if [[ "$(uname -s)" == Darwin ]]; then
  if ! xcodebuild -version >/dev/null 2>&1 && [[ -d /Applications/Xcode.app/Contents/Developer ]]; then
    export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
  fi
  if ! xcodebuild -version || ! xcrun --sdk iphonesimulator --show-sdk-path >/dev/null; then
    echo '请安装完整 Xcode，先打开一次并安装 iOS 平台支持。' >&2
    exit 1
  fi
elif [[ $launch == 1 ]]; then
  echo '请在 Mac 上运行，Linux 可用 --check 校验素材和玩法逻辑。' >&2
  exit 1
fi

version=ios-v1.0.1
sha=f1d22df382afc49c2997260d62bf6d887880bc304692ee8b5b544a14bba56805
url="https://github.com/kingiswenwen/carplayground/releases/download/$version/CarTown-Xcode.zip"
inputs=(content public/media src/assets src/game/playroom/shelf.ts src/domain/voice-lines.ts
  src/three/model.ts src/three/contact-shadow.ts src/three/vehicle-surface.ts src/three/texture-budget.ts ios/prepare.mts ios/scene.mts ios/street.mts
  package.json package-lock.json .nvmrc)
# Use the pinned release only for the same input tree, including shallow clones.
matches_release() {
  local fingerprint
  fingerprint=$(git ls-files -s -- "${inputs[@]}" | shasum -a 256 | awk '{print $1}') || return 1
  [[ $fingerprint == 093e545efe92e627d0f5c0f4657c3fd7a233b97c1c3cfb222394d52d221a6fdc ]] &&
    [[ -z $(git status --porcelain --untracked-files=all -- "${inputs[@]}") ]]
}

cache="${XDG_CACHE_HOME:-$HOME/Library/Caches}/CarTown"
mkdir -p "$cache"
work=$(mktemp -d "$cache/prepare.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
verified() {
  [[ -f "$1" ]] && [[ $(shasum -a 256 <"$1" | awk '{print $1}') == "$sha" ]]
}
fetch_bundle() {
  local zip="$cache/$version.zip"
  if ! verified "$zip"; then
    if verified "$HOME/Downloads/CarTown-Xcode.zip"; then
      zip="$HOME/Downloads/CarTown-Xcode.zip"
    else
      echo '正在从 GitHub 下载已校验的离线素材…'
      curl -fL --proto '=https' --proto-redir '=https' --retry 2 --connect-timeout 20 \
        --max-time 900 -o "$work/app.zip" "$url" || return 1
      verified "$work/app.zip" || { echo '下载内容校验失败，不使用此包。' >&2; return 1; }
      mv "$work/app.zip" "$zip" || return 1
    fi
  fi
  unzip -q "$zip" 'CarTown/TownContent/*' 'CarTown/Assets.xcassets/AppIcon.appiconset/AppIcon.png' -d "$work" || return 1
  test -s "$work/CarTown/TownContent/library.json" || return 1
}
icon=Assets.xcassets/AppIcon.appiconset/AppIcon.png
if [[ $mode == auto ]] && matches_release && fetch_bundle; then
  # These are the same generated outputs as ios/prepare.mts.
  mkdir -p ios/TownContent
  if [[ -L ios/TownContent || -L ios/$icon ]]; then
    echo '素材输出位置不能是符号链接。' >&2
    exit 1
  fi
  mv ios/TownContent "$work/previous"
  mv "$work/CarTown/TownContent" ios/TownContent || { mv "$work/previous" ios/TownContent; exit 1; }
  cp "$work/CarTown/$icon" "ios/$icon"
else
  echo "从当前源码生成素材。项目使用 Node.js $(cat .nvmrc)。"
  if ! command -v npm >/dev/null || ! node -e 'const [a,b] = process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)'; then
    echo '请安装 .nvmrc 对应的 Node.js 后重试，或下载 GitHub Release 的完整工程。' >&2
    exit 1
  fi
  npm ci
  ./node_modules/.bin/tsx ios/prepare.mts
fi
ios/check.sh
if [[ $launch == 1 ]]; then
  open ios/CarTown.xcodeproj
fi
