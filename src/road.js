// 道中の台本。どこで何が起きるかと、壊せる障害物の選び方だけを置く。描画から独立し、Nodeでも読む
import{PM}from'./layout.js';
// 敵の編隊。[進んだ距離m, 種類, 数, 動き, 左右, 全滅で落とす物] A=追われている味方を助ける
// 動き: pass=後ろから両脇を抜いて前へ head=正面から突っ込みすれ違う hunt=味方を追う rock=崖から落ちる岩 ほかは fight.js の think
export const WAVES=[
[40,'ray',7,'pass',1],[560,'fighter',4,'head',1],[840,'ray',7,'cross',-1],[1130,'ray',8,'chain',1,'P'],[1480,'fighter',3,'hunt',1,'A'],[1980,'ray',8,'ring',1],[2300,'fighter',4,'pass',-1],[2560,'oya',1,'breach',1,'B'],[3230,'ray',7,'rise',1,'S'],
[3680,'yago',5,'wall',1],[4060,'ray',8,'chain',-1,'P'],[4420,'fighter',4,'head',-1],[4860,'ray',8,'pass',1,'S'],[5250,'fighter',4,'dive',-1],[5640,'yago',4,'wall',-1],[6080,'fighter',3,'hunt',-1,'A'],[6650,'oya',1,'heavy',1,'S'],[7000,'ray',7,'rise',1],[7680,'fighter',4,'over',1],[8080,'ray',9,'cross',-1,'S'],[8480,'yago',6,'wall',1],[8880,'fighter',5,'pass',1],[9240,'ray',8,'ring',-1,'B'],[9560,'rock',7,'rock',1],[9900,'fighter',4,'tail',-1],[10330,'ray',9,'chain',1],[10680,'fighter',5,'head',1],
[11130,'kurage',7,'drift',1],[11620,'ray',8,'ring',1],[11990,'kurage',8,'drift',-1,'P'],[12420,'fighter',4,'head',-1],[12800,'kurage',7,'drift',1],[13220,'ray',8,'pass',-1],[13660,'fighter',4,'over',1],
[17000,'ray',8,'ring',1],[17400,'fighter',5,'pass',-1],[17900,'ray',9,'chain',1],[18350,'yago',4,'wall',1],[18800,'fighter',4,'tail',1],[19300,'ray',9,'cross',-1],[19800,'fighter',5,'over',1],[20250,'ray',8,'chain',-1],
[20820,'fighter',3,'hunt',1,'A'],[21350,'ray',10,'chain',1,'P'],[21650,'rock',8,'rock',-1],[21950,'yago',6,'wall',-1],[22300,'fighter',5,'pass',1],[22680,'oya',1,'heavy',-1,'S'],[23000,'ray',7,'rise',-1],
[23560,'fighter',6,'head',1],[23880,'ray',10,'ring',-1],[24280,'fighter',6,'over',-1,'B'],[24660,'ray',12,'chain',-1],[25050,'fighter',5,'tail',1],[25420,'ray',11,'pass',-1,'S'],[25800,'fighter',6,'head',-1]];
// 機雷の群れ。[中心の距離, 数, 前後の広がり]。撃つと爆発が隣へうつる
export const MINES=[[980,13,190],[2180,14,200],[3420,9,120],[5420,13,170],[6420,9,120],[7520,9,110],[9330,15,190],[10560,10,120],[17300,12,170],[18600,12,170],[20600,12,150],[22150,11,130],[23700,12,150],[25250,17,230]];
// 次の編隊まで間があり、画面に敵がいない時に入れる編隊。連続撃破が伸びるほど数が増える
export const DECK={外洋:[['ray',6,'pass'],['fighter',3,'head'],['ray',6,'cross']],赤岩峡谷:[['fighter',3,'head'],['ray',7,'pass'],['ray',6,'chain'],['fighter',3,'dive']],山体坑道:[['kurage',6,'drift'],['ray',6,'pass'],['fighter',3,'head']],雪嶺谷:[['ray',7,'pass'],['fighter',4,'head'],['ray',7,'cross']],断裂峡:[['fighter',4,'pass'],['ray',7,'chain'],['fighter',4,'head']],海上都市:[['fighter',4,'head'],['ray',8,'pass'],['fighter',4,'dive']]};
// 緩急。[山の始まりm, 山の終わりm, 谷の秒]。山=敵の補充が早く、撃ち返しも濃い。終わりまで来たら残りを片付けさせ、輪だけが流れる谷を置く。谷は景色が変わる所に合わせる(峡谷の口・坑道の口・断裂峡の口・街の口)
export const TEMPO=[[1900,2950,4.5],[5600,6900,5],[9500,10750,5],[12800,13700,0],[18700,19950,4.5],[22250,23050,5],[24600,25500,0]];
// 海蛇と戦う区間には壁を置かない。先に倒した時も壁なしで進む
export const roadObs=L=>L.obs.filter(o=>!o.line&&o.kind!=='mine'&&(o.s<14000||o.s>20700));
export{PM};
