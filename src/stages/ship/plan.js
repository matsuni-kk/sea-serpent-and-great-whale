// 艦内の見取り図。航路・断面・割れる物・隔壁の置き場所だけを決める。遊び(world.js)と絵(look.js)が同じ表と同じ式を読む
import{makeCourse}from'../track.js';
// 断面の種類
export const T={trench:0,hex:1,hangar:2,tube:3,shaft:4,ring:5,hall:6,burst:7};
export const BASE=100; // 飛行線の高さ
// [長さm, 曲がり角度(右+), 終わりの高さ, 半幅w, 床までの余裕c, 壁の傾き, 断面]
export const SEG=[
 [880,0,96,74,34,0,T.trench],[640,0,92,46,29,0,T.hex],                                             // 突入口
 [1100,24,96,54,33,0,T.hex],[1300,-34,104,54,33,0,T.hex],[1200,26,100,54,33,0,T.hex],              // 主通路
 [2640,10,108,132,44,0,T.hangar],                                                                   // 格納庫
 [480,0,108,40,27,0,T.hex],                                                                         // 気密室(谷)
 [900,38,100,58,36,0,T.tube],[1100,-46,92,58,36,0,T.tube],[900,22,96,58,36,0,T.tube],              // 弾薬の搬送路
 [560,0,100,46,30,0,T.hex],                                                                         // 展望廊(谷)
 [1100,-30,112,46,64,0,T.shaft],[1200,42,96,46,64,0,T.shaft],[1000,-24,100,46,64,0,T.shaft],       // 中央坑
 [900,18,100,62,42,0,T.ring],[1000,0,100,62,42,0,T.ring],                                           // 炉前
 [720,0,100,350,120,0,T.hall],                                                                      // 炉心の間
 [800,-22,108,56,34,0,T.burst],[900,30,118,56,34,0,T.burst],[900,0,124,56,34,0,T.burst],[640,0,126,200,120,0,T.trench]]; // 脱出
export const course=()=>makeCourse(SEG,BASE);
const B=[0];for(const s of SEG)B.push(B.at(-1)+s[0]);
export const S_={in:0,main:B[2],hangar:B[5],lock:B[6],belt:B[7],view:B[10],shaft:B[11],pre:B[14],hall:B[16],out:B[17],hole:B[20],end:B.at(-1)};
export const HALL=(B[16]+B[17])/2,HR=350,HY0=-118,HY1=170; // 炉心の間: 中心の道のり・半径・床・天井(飛行線から)
export const AREAS=[['突入口',0],['主通路',S_.main],['格納庫',S_.hangar],['気密室',S_.lock],['搬送路',S_.belt],['展望廊',S_.view],['中央坑',S_.shaft],['炉前',S_.pre],['炉心',S_.hall],['脱出路',S_.out]];
// 断面。l=右 v=上(飛行線から) w=半幅 c=床までの余裕。正=空いている(おおよそm) 負=固い
export function sect(t,l,v,w,c){const a=Math.abs(l);switch(t){
 case T.trench:return Math.min(w-a+Math.max(0,v)*.30,v+c);
 case T.hex:case T.burst:{const U=c*1.15,h=c*.62;return Math.min(w-a,v+c,U-v,(w-a+v+c-h)*.7071,(w-a+U-v-h*1.25)*.7071)}
 case T.hangar:return Math.min(w-a,v+c,c*1.72-(a/w)**2*c*.5-v);
 case T.tube:return Math.min(w-Math.hypot(l,v-3),v+c);
 case T.shaft:return Math.min(w-a,v+c,104-v);
 case T.ring:return Math.min(w-Math.hypot(l,v-4),v+c);
 case T.hall:return Math.min(w-a,v-HY0,HY1-v)}return 1}
// 高さvでの壁までの距離
export function wallL(t,v,w,c){let a=0,b=w+40;for(let i=0;i<22;i++){const m=(a+b)/2;sect(t,m,v,w,c)>0?a=m:b=m}return a}
// ---- 割れる物(黄と黒の縞の枠)。s=道のり sd=右1/左-1 v=高さ L=長さの半分 H=高さの半分 k=窓/外板 d=つながる隔壁の番号 auto=ひとりでに割れる(見せる場面)
export const PANES=[
 {s:1296,sd:1,v:1,L:15,H:9,k:'win',d:0,auto:1},
 {s:2416,sd:1,v:1,L:15,H:9,k:'win',d:1},
 {s:3184,sd:-1,v:1,L:15,H:9,k:'win',d:2},
 {s:4032,sd:1,v:1,L:15,H:9,k:'win',d:3},{s:4304,sd:-1,v:1,L:15,H:9,k:'win',d:4},
 {s:6900,sd:-1,v:12,L:24,H:16,k:'plate',d:5,far:1},
 {s:9150,sd:1,v:6,L:13,H:9,k:'plate',d:6},{s:10320,sd:-1,v:6,L:13,H:9,k:'plate',d:7},
 {s:12250,sd:1,v:9,L:15,H:11,k:'win',d:8},{s:13030,sd:-1,v:9,L:15,H:11,k:'win',d:9},{s:13280,sd:1,v:9,L:15,H:11,k:'win',d:10},{s:14050,sd:-1,v:9,L:15,H:11,k:'win',d:11},
 {s:15480,sd:1,v:7,L:13,H:9,k:'plate',d:12},{s:16160,sd:-1,v:7,L:13,H:9,k:'plate',d:13}];
// ---- 非常隔壁。ty: lr=左右から ud=上下から  c=すき間の中心(-1..1、動ける幅に対する割合)
export const DOORS=[
 {s:1616,ty:'lr',c:0},{s:2752,ty:'lr',c:0},{s:3536,ty:'lr',c:.15},{s:4128,ty:'ud',c:.1},{s:4656,ty:'lr',c:.2},
 {s:7500,ty:'lr',c:0},{s:9500,ty:'ud',c:0},{s:10680,ty:'lr',c:.2},
 {s:12590,ty:'lr',c:-.15},{s:13190,ty:'ud',c:.1},{s:13640,ty:'lr',c:-.2},{s:14400,ty:'lr',c:.2},
 {s:15830,ty:'ud',c:0},{s:16510,ty:'lr',c:.2}];
// 脱出路の隔壁。近づくと閉まり始める。すき間は左右に寄る
export const ESC=[.10,.27,.44,.61,.78].map((u,i)=>({s:S_.out+u*2600,ty:i===2?'ud':'lr',c:[-.45,.45,.35,-.4,.4][i],esc:1}));
// ---- 格納庫に並ぶ敵機: 左右の棚に2段ずつ
export const PARK=[];for(let i=0;i<13;i++)for(const sd of[-1,1])for(const r of[0,1])if(!(i%5===4&&r))PARK.push({s:5400+i*66+(r?14:0),sd,l:sd*(58+r*26),v:-16+r*24,r});
// 荷の谷では、床の両端で待つ機体が飛び立つ
for(let i=0;i<10;i++)PARK.push({s:6600+i*74,sd:i%2?1:-1,l:(i%2?1:-1)*31,v:-38,r:0});
// ---- 整備用のカニが走る天井のレール(左右に1本ずつ)。a〜b の間、高さ v、左右 ±l
export const RAIL=[{a:1640,b:3900,v:31,l:20},{a:15700,b:16880,v:42,l:20}];
// ---- 溶接機が潜む配管の継ぎ手(黄の縞)。sd=壁の側 v=高さ
export const PIPES=[{s:8560,sd:1,v:3},{s:8630,sd:-1,v:-7},{s:10420,sd:-1,v:6},{s:10490,sd:1,v:-4},{s:13500,sd:1,v:14},{s:13570,sd:-1,v:0},{s:16370,sd:-1,v:10},{s:16440,sd:1,v:-2}];
// ---- 脱出路の燃料タンク(黄の縞=撃てば爆ぜる)。D=隔壁の番号: 閉まる側の脇にあり、壊すとその隔壁が途中で止まる
export const FUEL=ESC.flatMap((d,i)=>[...[-1,1].map((e,k)=>({s:d.s-176+k*44,l:e*(i%2?-40:40),v:k?10:-8})),d.ty==='ud'?{s:d.s-38,l:38,v:-12,D:i}:{s:d.s-38,l:-Math.sign(d.c)*40,v:3,D:i}]).filter(o=>o.s>S_.out+60);
// ---- 弾薬の搬送路: 天井と両脇の帯。from〜to の間を、手前へ向かって流れる
export const BELT=[{a:8420,b:9080,l:-20,v:27},{a:9560,b:10260,l:22,v:25},{a:10480,b:11050,l:-6,v:31}];
export const GUNS=[{s:5620,l:27,v:-41},{s:5800,l:-27,v:-41},{s:6010,l:27,v:-41},{s:6230,l:-27,v:-41},{s:6420,l:27,v:-41},{s:8760,l:34,v:18},{s:8960,l:-30,v:26},{s:9120,l:30,v:20},{s:9800,l:-36,v:14},{s:9960,l:30,v:27},{s:10130,l:34,v:16},{s:10240,l:12,v:33},{s:10700,l:-20,v:30},{s:10860,l:8,v:33},{s:11000,l:-32,v:20},
 {s:15300,l:40,v:22},{s:15360,l:-40,v:22},{s:15980,l:-42,v:14},{s:16040,l:42,v:14},{s:16100,l:0,v:44}];
