#!/bin/sh
# ブラウザを開かずに、本物の game.js の絵を撮る。画面の席を自分で取り、終わった瞬間に返す(空くまで最長40分待つので、裏で動かす)。HUDと音は出ない
#   tools/絵/撮る.sh <面> 全区間                      画面/<面>_全区間.jpg と、手本の海と上下に並べた 画面/<面>_並べ.jpg
#   tools/絵/撮る.sh <面> 全区間 3,8,9                その番号だけ撮り直す(ほかは前の絵のまま)
#   tools/絵/撮る.sh <面> <名前> 命令…                画面/<面>_<名前>.jpg に2列で並べる。命令は shots.mjs の先頭
#     例: tools/絵/撮る.sh ice ボス boss:6:出現 boss:20:攻撃 more:15:弱点 go:5200:1.2:谷
# 地形は1度作ると取り置く。world.js が読む物が変わると作り直す。GROUND=plan.js,terrain.js を付けると、その2つが変わった時だけにできる
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); id=$1; nm=$2; [ -n "$nm" ] && [ -d "$R/src/stages/$id" ] || { echo "使い方は $0 の先頭"; exit 2; }; shift 2
if [ -z "$SHOT_SEAT" ]; then export SHOT_SEAT=1; cd "$R"; exec node tools/turn.mjs 画面 "$id" -- "$H/撮る.sh" "$id" "$nm" "$@"; fi
export STAGE=$id SHOT_DIR="${TMPDIR:-/tmp}/stage_shots/$id"; mkdir -p "$SHOT_DIR/cache" "$SHOT_DIR/out" "$SHOT_DIR/../img"; ls -t "$SHOT_DIR"/cache/*.bin 2>/dev/null | tail -n +3 | while read f; do rm -f "$f"; done
url() { python3 -c 'import sys,urllib.parse as u;print("file://"+u.quote(sys.argv[1]))' "$1"; }
printf '{"imports":{"%s":"%s"}}' "$(url "$R/src/loader.js")" "$(url "$H/loader.mjs")" > "$SHOT_DIR/map.json"
run() { deno run -A --unstable-webgpu --no-check --location "http://localhost:${PORT:-9061}/?dev=1&stage=$id" --import-map "$SHOT_DIR/map.json" "$@"; }
if [ "$nm" = 全区間 ]; then run "$H/strip.mjs" 1280x720 "$@" && python3 "$H/strip.py" "$R/画面/${id}_全区間.jpg" "$R/画面/${id}_並べ.jpg"
else run "$H/shots.mjs" 1280x720 "$@" && python3 "$H/sheet.py" "$R/画面/${id}_${nm}.jpg" 2 960 $(for c in "$@"; do case "$c" in (gr:*) ;; (*) echo "${c##*:}";; esac; done); fi
