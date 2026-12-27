#!/bin/bash
# Source checkouts can outlive their ignored Site directory across git pulls.
set -eo pipefail
cd "$(dirname "$0")/.."
if python3 ios/site-version.py ios/Site; then exit 0; fi
echo '汽车小镇离线资源需要更新，正在从当前源码构建。'
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if [[ -s "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]]; then
  . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" --no-use
  nvm use --silent || nvm use --silent default
fi
if ! command -v node >/dev/null || [[ ! -x node_modules/.bin/tsx ]]; then
  echo 'error: 请先运行项目根目录的 Open-CarTown.command，再回到 Xcode。' >&2
  exit 1
fi
node_modules/.bin/tsx ios/prepare.mts
python3 ios/site-version.py ios/Site
