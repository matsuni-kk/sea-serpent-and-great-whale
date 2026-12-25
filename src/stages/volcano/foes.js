// 火山の敵の動き。採掘機=割れ目の筋に縦一列で並ぶ(1本の柱で列ごと焼ける) / 溶岩魚=溶岩から跳ねて道を横切る / 輸送機=耐熱の装甲。赤く焼かないと弾が通りにくい
import{add,sub,mul,mad,norm,dist,lerp,clamp,sat,smooth,damp}from'../../math.js';import{lane}from'./vent.js';import{at}from'./land.js';
// 装甲: 冷えている間は与える量を k 倍に減らす
export function armor(e,k){let h=e.hp;e.armor=1;e.hot=0;Object.defineProperty(e,'hp',{get:()=>h,set:v=>{h=v<h?h-(h-v)*(e.hot>0?1:k):v},enumerable:true,configurable:true})}
const cor=f=>f.co(f.s);
const leave=(f,e)=>{e.gone=1;f.lost(e)};
export const think={
 file(f,e,dt){const{i,n}=e,G=f.g_,u=e.t-i*.12,g=e.g;let K=G.ln[g];if(!K||K.t!==f.t){if(!K)K=G.ln[g]={l:null};K.t=f.t;const q=lane(f,230)||lane(f,120);K.q=q;const L=q?q.l-f.co(q.s)[0]:e.sd*14;K.l=K.l===null?L:damp(K.l,L,1.9,dt)}
  const D0=128,T=9.2,ds=lerp(680,D0+i*17,smooth(0,1.7,u)),sw=Math.sin(e.t*1.7-i*.55),l=K.l+(1-smooth(0,1.7,u))*(e.sd||1)*60+5*sw,v=5+6*Math.sin(e.t*1.15-i*.5)+(1-smooth(.2,1.9,u))*52;f.rc=[ds,l,v];
  if(e.dv)return f.dive(e,dt);f.gun(e,u,[2.7+i*.13,4.9+i*.13,7.2]);f.put(e,f.P(f.s+ds,l,v),dt);if(u>T)e.dv={t:-(n-1-i)*.2,rc:[ds,l,v],to:null}},
 leap(f,e,dt){const{i,n,sd}=e,J=2.15,t=e.t-i*.2;if(t<0){e.on=false;f.put(e,f.P(f.s+260,sd*50,-60),dt);return}const k=Math.floor(t/J),u=t/J-k,c=at(f.C.main,clamp(f.s+190,0,f.end)).c;
  if(k>=3){leave(f,e);return}const x=sat((u-.10)/.80),a=(k%2?-1:1)*sd,ds=lerp(230,150,sat(k/2))+(i-(n-1)/2)*15,top=[34,22,14][k]-(i%3)*5,l=a*lerp(-52,52,x)+(i%2)*6,v=-c-7+(c+7+top)*4*x*(1-x);e.on=v>-c+3;if(e.on!==e.w0){if(e.w0!==undefined||e.on)f.emit('splash',{p:f.P(f.s+ds,l,-c+1),e,up:e.on});e.w0=e.on}
  f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt);if(e.on&&x>.42&&e.shot<=k&&i%2===k%2){e.shot=k+1;if(f.r()<f.st.heat(f)+.2)f.shoot(e.p,1.6,(f.r()-.5)*5,(f.r()-.5)*4)}},
 haul(f,e,dt){if(!e.armor)armor(e,.25);if(e.hot>0&&(e.hot-=dt)<=0){e.hot=0;f.emit('chill',{p:e.p.slice(),e})}const u=e.t,T=27,q=lane(f,215)||lane(f,90),L=q?q.l-f.co(q.s)[0]:0;e.ll=damp(e.ll??(e.sd||1)*60,clamp(L,-34,34),1.35,dt);const ds=lerp(760,196,smooth(0,3,u))+(u>T-3?(u-T+3)**2*110:0),v=lerp(48,7,smooth(.4,3,u))+3*Math.sin(u*.9);f.rc=[ds,e.ll,v];f.put(e,f.P(f.s+ds,e.ll,v),dt);
  if((e.gn=(e.gn??3.8)-dt)<=0&&u<T-3&&!e.hid&&f.tp!=='谷'){e.c=(e.c||0)+1;e.gn=e.hot>0?3.4:e.c%3?2.1:3.1;f.fan(e.p,2.0,e.c%3?3:6,e.c%3?14:32,e.c%3===2?10:0)}if(u>T)leave(f,e)},
 // 見せる場面: 被弾した採掘機が煙を引いて割れ目へ墜ちる
 crash(f,e,dt){const q=e.q0,u=sat(e.t/2.4),s0=f.s+lerp(420,q.s-f.s,smooth(0,1,u)),l=lerp(30,q.l-f.co(q.s)[0],u),c=at(f.C.main,q.s).c;f.rc=[s0-f.s,l,lerp(34,-c,u*u)];f.put(e,f.P(s0,l,f.rc[2]),dt);e.on=false;if(u>=1)e.gone=1}};
