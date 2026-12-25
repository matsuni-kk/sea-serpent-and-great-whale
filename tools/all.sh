#!/bin/zsh
# 全種類の自動試行を3つに分けて同時に回す。tools/all.sh [回数] [装備] [種類の組…]
cd "$(dirname $0)/.."; ND=node; R=${1:-4}; L=${2:-0}; O=$(mktemp -d)
$ND tools/try.mjs 無操作,撃つだけ,溜めだけ,ミサイルだけ,ビームだけ,回避だけ,宙返りだけ,全部連打,振り回す $R 0 $L > $O/1 & $ND tools/try.mjs 初めて,下手 $((R*2)) 0 $L > $O/2 & $ND tools/try.mjs 普通,上手 $((R*2)) 0 $L > $O/3 & wait; cat $O/1 $O/2 $O/3; rm -r $O
