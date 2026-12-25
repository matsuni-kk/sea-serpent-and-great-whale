#!/bin/sh
# ゲームの動きを写し取る(書き出す.sh から呼ばれる)。写す.sh <面> <出力先>   環境変数 ONLY=名前,名前 PART=ボス|道中 SEEDS=1,2
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); id=$1; export STAGE=$id OUT=$2 SHOT_DIR="${TMPDIR:-/tmp}/stage_shots/$id"; mkdir -p "$OUT" "$SHOT_DIR/cache" "$SHOT_DIR/out"
url() { python3 -c 'import sys,urllib.parse as u;print("file://"+u.quote(sys.argv[1]))' "$1"; }
M="$OUT/map_$id.json"; printf '{"imports":{"%s":"%s"}}' "$(url "$R/src/loader.js")" "$(url "$R/tools/絵/loader.mjs")" > "$M"
exec deno run -A --no-check --location "http://localhost/?dev=1&stage=$id" --import-map "$M" "$H/写す.mjs"
