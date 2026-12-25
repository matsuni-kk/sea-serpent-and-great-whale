// 月面の道中だけの敵3種の動き(描画なし)。skip=低い重力で跳ねながら並んで来る多脚の群れ / mirror=地面を走りながら鏡で日光を束ねて焼く台車 / mole=砂の下を走り、弧を描いて飛び出す掘削機
// 約束: 近くの弾が6発以上ある時と、谷の間は撃たない。痛い手の前は1秒以上見せる
import{lerp,sat,smooth,add,dist}from'../../math.js';import{strike}from'./gimmick.js';import{rel}from'./debris.js';
export const UNITS={skip:{hp:2,rad:11,pt:120},mirror:{hp:44,rad:16,pt:500},mole:{hp:24,rad:16,pt:500}};
export const SC={skip:1.5,mirror:1.8,mole:1.75},GR=-34; // 立体の倍率・道から見た地面の高さ
export const HOP=3.0,GRIP=.17,FOCUS=1.55,DIG=1.7,FLY=2.5; // 1跳びの秒・着地で縮んでいる割合・光を束ねる秒・砂の下の秒・飛び出している秒
const calm=f=>f.tp!=='谷'&&f.B.length<6,bye=(f,e)=>{e.gone=1;f.lost(e)};
export const think={
 // 跳ね玉: 脇の低い所から跳ね込んで来る。一斉ではなく波のように跳ね、頂点の近くで横一列に並ぶ。頂点で撃つ。着地の間は縮んで止まる
 hop(f,e,dt){const{i,n,sd}=e,k=i-(n-1)/2,u=Math.max(0,e.t-Math.abs(k)*.13),w=u/HOP+.42,c=w%1,j=Math.floor(w),x=Math.max(0,u-10.2);e.air=c<GRIP?0:(c-GRIP)/(1-GRIP);e.sq=c<GRIP?Math.sin(Math.PI*c/GRIP):0;
  if(j!==e.hj){if(e.hj!==undefined&&e.on)f.emit('sk_land',{p:e.p.slice(),n:i});e.hj=j;e.ap=0}
  if(e.air>.42&&!e.ap){e.ap=1;if((i+j)%4===0&&u>1.6&&calm(f)&&!e.hid&&f.r()<.7*f.st.heat(f))f.shoot(e.p,1.8+f.r()*.3,(f.r()-.5)*5,(f.r()-.5)*4)}
  return[lerp(205,100+Math.abs(k)*8+10*Math.sin(j*2.4+i),smooth(0,2.0,u))+x*x*170,k*18+sd*(150*(1-smooth(-.5,1.9,u))+9*Math.sin(u*.55)),GR+3.4*SC.skip+(36+(i%3)*4)*4*e.air*(1-e.air)+x*x*30,11.6]},
 // 反射鏡: 地面を走って前を守る。鏡を空から自機へ向け、光の輪を1.5秒かけて縮めて焼く。束ねている間は鏡が無防備(2倍)で、体力の3割を削ると光が散る
 glint(f,e,dt){const{i,n,sd}=e,u=e.t-i*.7,k=i-(n-1)/2,G=f.g_,x=Math.max(0,u-14.5);if(e.m1===undefined){e.st='idle';e.at=-.4;e.m1=e.hp;e.bd=0;e.op=0}e.at+=dt;const go=s=>{e.st=s;e.at=0},off=()=>{G.Z=G.Z.filter(z=>z!==e.z);e.z=null};
  const d=e.m1-e.hp;if(d>0&&e.op){e.bd+=d;if(e.hp>0)f.damage(e,d,null,e.p.slice(),2);if(e.gone)return}e.m1=e.hp;
  if(e.st==='idle'&&e.at>1.5+(i%2)*.8&&u<12.5&&calm(f)&&f.phase==='play'&&G.Z.length<2){go('aim');e.bd=0;f.emit('mr_aim',{p:e.p.slice()})}
  else if(e.st==='aim'&&e.at>.5){go('burn');strike(f,{l:f.l+f.vl*.35,v:f.h+f.vh*.35,T:FOCUS,r:10,why:'集光',shot:1,sun:1,end:(f,z,p)=>{e.z=null;f.emit('mr_burn',{p,q:e.p.slice()})}});e.z=G.Z.at(-1)}
  else if(e.st==='burn'&&!e.z)go('idle');
  if((e.st==='aim'||e.st==='burn')&&(e.bd>e.max*.3||e.hid)){off();go('stun');f.emit('mr_break',{p:e.p.slice()})}else if(e.st==='stun'&&e.at>1.7)go('idle');e.op=e.st==='aim'||e.st==='burn'?1:0;
  return[lerp(350,122+Math.abs(k)*16,smooth(0,2.1,u))+x*x*150,k*62+(n===1?sd*33:0)+8*Math.sin(u*.6+i*2),GR+9*SC.mirror,17]},
 // もぐら: 砂の盛り上がりが横へ走り、砂が沸き立ってから飛び出す。飛び出している間だけ撃てる。頂点で3発。3回で去る
 burrow(f,e,dt){const{i,n,sd}=e,u=e.t-i*1.5,C=DIG+FLY,j=Math.max(0,Math.floor(u/C)),c=u<0?0:u%C,q=c>DIG?(c-DIG)/FLY:0,s=(j+i)%2?-sd:sd,W=lerp(24,38,((i*3+j*2)%4)/3);if(j>2){e.on=false;return bye(f,e)}
  e.fq=q;e.sw=s;/* e.q は共通の側が位置に使う */e.boil=q?0:smooth(DIG-.75,DIG,c);e.on=q>.05&&q<.95;const gp=()=>add(e.p,[0,14,0]);
  if(e.boil>0&&e.bj!==j){e.bj=j;f.emit('ml_boil',{p:gp()})}if(q>0&&e.uj!==j){e.uj=j;f.emit('ml_up',{p:gp()})}if(q>.93&&e.dj!==j){e.dj=j;f.emit('ml_down',{p:gp()})}
  if(q>.44&&e.sj!==j){e.sj=j;if(calm(f)&&!e.hid&&f.r()<.3+.6*f.st.heat(f))f.fan(e.p,2.0,3,15,0)}
  return[lerp(300,112+i*24,smooth(0,1.6,u)),lerp(-s*W,s*W,q?q:0)*-1,GR-12+(58+i*5)*4*q*(1-q),99]}};
export function killed(f,e){if(!UNITS[e.k])return;if(e.z)f.g_.Z=f.g_.Z.filter(z=>z!==e.z);f.emit('mob_down',{u:e,k_:e.k,p:e.p.slice(),v:(e.v||[0,0,0]).slice(),f:(e.f||[0,0,1]).slice()})}
