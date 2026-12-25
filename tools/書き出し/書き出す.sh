#!/bin/sh
# ボス・敵・自機を、骨と動きの入った GLB にして 書き出し/<面>/<名前>.glb へ置く。画面もGPUも使わない(画面の席は要らない)
#  書き出す.sh <面> [名前,名前…]     その面の登録(look.js の big)を全部、または名前で選んだ物だけ
#  書き出す.sh 自機                    自機(絵は計算で焼く)
#  書き出す.sh 検査                    書き出した全部を読み直して確かめる
# 環境変数: SEEDS=1,2 乱数  PART=ボス|道中  REC=記録の置き場(残っていれば写し直さない。写し直す時は消す)
# 要る物: deno・python3(numpy, Pillow)。ボスの動きの切り分けは クリップ.json(無いボスは 組む.py --流れ で状態を見て書き足す)
set -e
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../.." && pwd); id=$1; [ -n "$id" ] || { sed -n '2,8p' "$0"; exit 2; }
if [ "$id" = 検査 ]; then exec python3 "$H/検査.py" "$R/書き出し"; fi
W=${REC:-${TMPDIR:-/tmp}/glb_rec}; export IMG_CACHE="$W/絵"
if [ "$id" = 自機 ]; then [ -f "$W/jet/自機.json" ] || JET=1 SEEDS=${SEEDS:-1} "$H/写す.sh" desert "$W/jet"; exec python3 "$H/自機.py" "$W/jet" "$R/書き出し/自機"; fi
N=$(echo "$2" | tr ',' ' '); need=0; for n in $N; do [ -f "$W/$id/$n.json" ] || need=1; done; [ -n "$N" ] || ls "$W/$id"/[!m]*.json "$W/$id"/m[!a]*.json >/dev/null 2>&1 || need=1
[ $need = 0 ] || ONLY=$2 "$H/写す.sh" "$id" "$W/$id"
exec python3 "$H/組む.py" "$W/$id" "$R/書き出し/$id" $N
