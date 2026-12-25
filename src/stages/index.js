// 面の一覧と読み込み。world=計算だけ(描画なし。Node・ワーカーでも読む) look=絵・音・文言(ブラウザだけで読む)
// on:true の面だけ出撃画面に出る(開発中は ?dev=1 で全部出る)。
// 面を足す時は LIST に1行足し、stages/<id>/world.js と look.js を置く。受け口の一覧は 面の作り方.md
export const LIST=[
 {id:'sea',n:'海',en:'OPEN SEA',boss:'海蛇と大鯨',on:true},
 {id:'space',n:'宇宙',en:'DEEP SPACE',boss:'旗艦',on:true},
 {id:'ship',n:'戦艦',en:'BATTLESHIP',boss:'炉心',on:true},
 {id:'moon',n:'月面',en:'LUNAR BASE',boss:'巨砲ティコ',on:true},
 {id:'under',n:'地下',en:'UNDERGROUND',boss:'土竜',on:true},
 {id:'volcano',n:'火山',en:'VOLCANO',boss:'火竜',on:true},
 {id:'storm',n:'嵐の海',en:'STORM',boss:'巨大空母',on:true},
 {id:'deep',n:'海の中',en:'DEEP SEA',boss:'門番',on:true},
 {id:'sky',n:'雲の上',en:'ABOVE CLOUDS',boss:'天空艦',on:true},
 {id:'ice',n:'氷',en:'GLACIER',boss:'鏡の城',on:true},
 {id:'desert',n:'砂漠',en:'DESERT',boss:'巨像メムノス',on:true},
 {id:'night',n:'夜の都市',en:'NIGHT CITY',boss:'塔登り',on:true},
 {id:'jungle',n:'密林',en:'JUNGLE',boss:'根の機械',on:true},
 {id:'lab',n:'見本',en:'LAB',boss:''}];
const get=(id,f)=>import(`./${id}/${f}.js`).then(m=>m.default);
export const world=id=>get(id,'world'),look=id=>get(id,'look');
