#!/bin/bash
# Local, loopback-only preview of the same production files used in the web build.
set -eo pipefail
cd "$(dirname "$0")"
port=${CARTOWN_WEB_PORT:-4173}
[[ "$port" =~ ^[0-9]{4,5}$ ]] && ((port>1023 && port<=65535)) || { echo '请使用 1024 到 65535 之间的端口';exit 2; }
url="http://127.0.0.1:$port"
supported_node() {
  command -v node >/dev/null && node -e 'const [a,b] = process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)'
}
if ! supported_node; then
  if [[ -r "${NVM_DIR:-$HOME/.nvm}/nvm.sh" ]]; then
    . "${NVM_DIR:-$HOME/.nvm}/nvm.sh" --no-use
    nvm use --silent default || nvm use --silent node
  fi
fi
if ! command -v npm >/dev/null || ! supported_node; then
  echo '需要 Node.js 22.12 或更高版本。'
  exit 1
fi
if [[ ! -x node_modules/.bin/vite ]]; then npm ci; fi
if [[ ! -s dist/index.html || ! -s dist/media/models/street.glb ]] ||
    ! grep -q 'src="./assets/' dist/index.html ||
    [[ -n "$(find src content public scripts index.html vite.config.ts -type f -newer dist/index.html -print -quit)" ]]; then
  npm run build
fi
matches() {
  curl --noproxy '*' --max-time 2 -fsS "$url/" 2>/dev/null | cmp -s - dist/index.html
}
server=""
if ! matches; then
  ./node_modules/.bin/vite preview --host 127.0.0.1 --port "$port" --strictPort &
  server=$!
  for ((i=0;i<100;i++)); do
    if ! kill -0 "$server" 2>/dev/null; then wait "$server";exit 1;fi
    if matches; then break; fi
    sleep .1
  done
  matches || { kill "$server" 2>/dev/null || true;echo '预览未能启动';exit 1; }
fi
echo "汽车小镇已就绪   $url/#/explore"
echo "绘本与故事接龙   $url/#/stories"
echo "泡泡洗车房       $url/#/play/H03"
echo "溪谷开合桥       $url/#/explore/creek"
if [[ "${1:-}" == --check ]]; then
  if [[ -n "$server" ]]; then kill "$server";wait "$server" || true;fi
  exit 0
fi
if [[ -d '/Applications/ego lite.app' ]]; then
  open -a 'ego lite' "$url/#/explore" || true
fi
if [[ -n "$server" ]]; then
  echo '试玩期间请保留本窗口。按 Control+C 结束。'
  trap 'kill "$server" 2>/dev/null || true' INT TERM HUP EXIT
  wait "$server"
fi
