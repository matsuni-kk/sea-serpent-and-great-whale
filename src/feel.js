// 手応えの配分。何が起きた時に、時間・画面・音をどれだけ使ってよいかをここだけで決める(全部の面で共通)
// 考え方: ①当たった相手だけを止める(自機・爆発・音・カメラは動き続ける) ②全体を止めるのは、上手くいった時・壊した時・撃たれた時だけ
//         ③使える量に上限を置き、同じ事が続けば縮める。大きい出来事のために残しておく
import{clamp,sat,add,mul,mad,sub,len,norm}from'./math.js';
// 全体を止める出来事: [秒, 遅さ, 格, 続いた時の縮み, 縮みが戻る秒]  格1=余りがある時だけ 2=残りの範囲で 3=必ず
export const STOP={
 wall:[.045,.25,1,.7,2],     // 壁を横転で割った
 mass4:[.050,.12,1,.8,2.5],  // 1回の攻撃で4体
 mass8:[.075,.10,2,.8,3],    // 8体
 mass12:[.100,.08,2,.8,4],   // 12体
 part:[.105,.08,2,.75,3],    // 大型機・ボスの部位を壊した
 hurt:[.085,.10,2,.8,4],     // 撃たれた
 beam:[.050,.20,2,1,1],      // 大出力ビームを放った
 clash:[.120,.15,3,1,1],     // 光の押し合いが始まる
 clutch:[.340,.28,3,.72,8],  // 紙一重でかわした
 clwin:[.380,.18,3,1,1]};    // 光の押し合いに勝った
const CAP=.16,FILL=.055,KEEP=.06,MIN=.026; // 止めてよい時間の貯まり(秒)・1秒に戻る量・大きい出来事に残す量・これより短い止めは出さない
export class Budget{
 constructor(){this.k=1;this.reset()}
 // 面が足す出来事は st.stops={名前:[秒,遅さ,格,縮み,戻る秒]}
 more(m){this.x=m||{}}
 reset(){this.b=CAP;this.n={};this.t=0;this.log=null}
 step(dt){this.t+=dt;this.b=Math.min(CAP,this.b+FILL*dt)}
 // 使ってよい止め [秒, 遅さ] か null
 ask(kind){const q=this.x?.[kind]||STOP[kind];if(!q)return null;const[s0,sl,rk,dec,rec]=q,h=this.n[kind]||(this.n[kind]={c:0,t:-99});h.c=Math.max(0,h.c-(this.t-h.t)/rec);h.t=this.t;let s=s0*this.k*Math.pow(dec,h.c);h.c+=1;const cost=1-sl;
  if(rk<3){const have=this.b-(rk===1?KEEP:0);s=Math.min(s,have/cost);if(s<MIN)return null}this.b=Math.max(-.08,this.b-s*cost);return[s,sl]}}
// 当たった相手だけを止める長さ。k: 0通常弾 1溜め撃ち 2弾き返し 3ビーム 4ミサイル
export const HOLD=[.028,.075,.05,0,.055],HOLDGAP=.22;
// 倒した相手が、白く焼けて固まってから爆発するまでの間。小物は待たせない
export const HUSK={fighter:.045,yago:.045,kurage:.035,oya:.13,core:.07,sac:.08,plate:.08,throat:.13,brow:.13};
// 画面側の配分: 揺れ・押し・白
export class Screen{
 constructor(){this.reset()}
 reset(){this.u=0;this.ft=9;this.p=[0,0,0];this.v=[0,0,0]}
 step(dt){this.u=Math.max(0,this.u-dt*1.1);this.ft+=dt;const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;for(let i=0;i<n;i++)for(let a=0;a<3;a++){this.v[a]+=(-1500*this.p[a]-42*this.v[a])*h;this.p[a]+=this.v[a]*h}}
 // 揺れの許可: 短い間に重なるほど小さくする。must=撃たれた・ボスの決着
 shake(v,must){const a=must?v:v*clamp(1.5-this.u,.22,1);this.u=Math.min(2,this.u+a*.55);return a}
 // カメラを押す(回さない)。d=向き m=およその動く距離m
 push(d,m){this.v=add(this.v,mul(d,m*78));const l=len(this.v);if(l>170)this.v=mul(this.v,170/l)}
 from(p,o,m,far=500){const d=sub(o,p),l=len(d);if(l>1)this.push(mul(d,1/l),m*sat(1.15-l/far))}
 // 画面を白くするのは1秒に3回まで(光の点滅で気分を悪くさせない)
 white(cur,v){if(v<=cur)return cur;if(this.ft<.34)return cur;this.ft=0;return v}}
