#!/bin/sh
# 光・噴射・自機の動きの撮り比べ。 STAGE=space COL=3 tools/絵/実験.sh <出力.jpg> 640x360 場面…   場面の書き方は 実験.mjs の先頭
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); export STAGE=${STAGE:-space} SHOT_DIR="${TMPDIR:-/tmp}/stage_shots/${STAGE:-space}"
if [ -z "$SHOT_SEAT" ]; then export SHOT_SEAT=1; exec node "$R/tools/turn.mjs" 画面 "lab_$STAGE" -- "$H/実験.sh" "$@"; fi
o=$1; z=$2; shift 2; mkdir -p "$SHOT_DIR/cache" "$SHOT_DIR/out" "$SHOT_DIR/../img"; cd "$R"
url() { python3 -c 'import sys,urllib.parse as u;print("file://"+u.quote(sys.argv[1]))' "$1"; }
printf '{"imports":{"%s":"%s"}}' "$(url "$R/src/loader.js")" "$(url "$H/loader.mjs")" > "$SHOT_DIR/map.json"
deno run -A --unstable-webgpu --no-check --location "http://localhost:9061/?dev=1&stage=$STAGE" --import-map "$SHOT_DIR/map.json" "$H/実験.mjs" "$z" "$o" "$@"
