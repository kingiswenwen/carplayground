#!/bin/bash
# Prebuilt, loopback-only web preview. The original web workspace is not changed.
set -eo pipefail
cd "$(dirname "$0")"
port=${CARTOWN_WEB_PORT:-4180}
[[ "$port" =~ ^[0-9]{4,5}$ ]] && ((port>1023 && port<=65535)) || exit 2
url="http://127.0.0.1:$port"
if [[ ! -s dist/index.html ]];then echo '请把启动器和 dist 目录放在一起。';exit 1;fi
match_game(){
  curl --noproxy '*' --max-time 2 -fsS "$url/" 2>/dev/null |cmp -s - dist/index.html
}
server=''
if ! match_game; then
  python3 play.py "$port" &
  server=$!
  for ((i=0;i<70;i++)); do
    if ! kill -0 "$server" 2>/dev/null;then wait "$server";exit 1;fi
    if match_game; then break;fi
    sleep .1
  done
  if ! match_game; then kill "$server" 2>/dev/null || true;echo "未能启动";exit 1;fi
fi
echo "进入小镇  $url/#/explore"
echo "体验开合桥  $url/#/explore/creek"
echo "绘本与故事接龙  $url/#/stories"
if [[ "${1:-}" == --check ]]; then
  if [[ -n "$server" ]]; then kill "$server";wait "$server"||true;fi
  exit 0
fi
if [[ -d '/Applications/ego lite.app' ]];then
  open -a "ego lite" "$url/#/explore" || true
fi
if [[ -n "$server" ]];then
  echo '试玩期间请保留这个窗口，结束时可按 Control+C。'
  trap 'kill "$server" 2>/dev/null || true' EXIT HUP INT TERM
  wait "$server"
fi
