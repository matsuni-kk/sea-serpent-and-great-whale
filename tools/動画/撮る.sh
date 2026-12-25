#!/bin/sh
# 使い方は 撮る.mjs の先頭。画面の席を取って動かす
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); id=$1; [ -n "$2" ] && { [ -d "$R/src/stages/$id" ] || [ "$id" = sea ]; } || { echo "使い方は 撮る.mjs の先頭"; exit 2; }; shift
if [ -z "$SHOT_SEAT" ]; then export SHOT_SEAT=1; cd "$R"; exec node tools/turn.mjs 画面 "動画_$id" -- "$H/撮る.sh" "$id" "$@"; fi
export STAGE=$id SHOT_DIR="${TMPDIR:-/tmp}/stage_shots/$id"; mkdir -p "$SHOT_DIR/cache" "$SHOT_DIR/out" "$SHOT_DIR/../img" "$R/動画/作業"
url() { python3 -c 'import sys,urllib.parse as u;print("file://"+u.quote(sys.argv[1]))' "$1"; }
printf '{"imports":{"%s":"%s"}}' "$(url "$R/src/loader.js")" "$(url "$R/tools/絵/loader.mjs")" > "$SHOT_DIR/map.json"
exec deno run -A --unstable-webgpu --no-check --location "http://localhost:${PORT:-9061}/?dev=1&stage=$id" --import-map "$SHOT_DIR/map.json" "$H/撮る.mjs" "$@"
