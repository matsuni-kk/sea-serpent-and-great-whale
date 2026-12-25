// 道中だけの敵3種類の動き(描画なし)。glider=看板の裏から飛び立つ群れ / warden=探照灯の警備機 / crawler=ビルの壁を走るクモ
// nw=まだ姿を見せていない(hid は game.js が「ビルの陰」の印に使うので触らない)。共通の約束: 近くの弾が6発以上ある時と、谷の間は撃たない。撃つ前は0.6秒以上光る
import{PROTO,VIA,city,outAt,pos}from'./plan.js';import{tower}from'../../citytower.js';import{sub,norm,dot,len,dist,clamp,lerp,sat,smooth,damp}from'../../math.js';
const dark=(f,p)=>f.g_.bo.some(b=>outAt(b,p)),bye=(f,e)=>{if(!e.gone){e.gone=1;f.lost(e)}},calm=f=>f.tp!=='谷'&&f.B.length<6;
const go=(f,e,ds,l,v,dt)=>{f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt)};
// 硬い間は体力をk倍にして、開いたら戻す。硬い所に当たった時は火花だけ返す
const hard=(f,e,h,k)=>{h=h?1:0;if(e.hd_&&e.hl_-e.hp>.01)f.emit('tink',{p:e.p.slice()});if((e.hd_||0)!==h){const m=h?k:1/k;e.hp*=m;e.max*=m;e.hd_=h}e.hl_=e.hp};
// 道のりs・高さyで、道の中心からビルの壁までの距離。無ければ null
const WL=new WeakMap(),CW=90;
export function wallAt(C,s,sd,y){let W=WL.get(C);if(!W){W=new Map();WL.set(C,W);for(const T of C.nt||(C.nt=city(C))){if(T.row>1||T.ex)continue;const B=[],P=PROTO[T.k],e=T.l>0?1:0,R=Math.hypot(P.w,P.d);tower({...P,x:T.x,z:T.z,yaw:T.yaw},null,null,B);for(let k=Math.floor((T.s-R-40)/CW);k<=Math.floor((T.s+R+40)/CW);k++){const q=k*2+e;(W.get(q)||W.set(q,[]).get(q)).push(...B)}}}
 const L=W.get(Math.floor(s/CW)*2+(sd>0?1:0));if(!L)return null;const o=pos(C,s),a=pos(C,s,sd),nx=a[0]-o[0],nz=a[2]-o[2];let m=1e9;
 for(const b of L){if(Math.abs(y-b.y)>b.hv)continue;const c=Math.cos(b.yaw),d=Math.sin(b.yaw),x=o[0]-b.x,z=o[2]-b.z;let t0=8,t1=120;for(const[p,v,h]of[[x*c-z*d,nx*c-nz*d,b.hu],[x*d+z*c,nx*d+nz*c,b.hl]]){if(Math.abs(v)<1e-5){if(Math.abs(p)>h)t0=1e9;continue}const q=(-h-p)/v,r=(h-p)/v;t0=Math.max(t0,Math.min(q,r));t1=Math.min(t1,Math.max(q,r))}if(t0<t1&&t0<m)m=t0}
 return m<100?m:null}
export const UNITS={glider:{hp:2,rad:8,pt:100},warden:{hp:13,rad:8.5,pt:400},crawler:{hp:8,rad:8.5,pt:350}};
export const think={
 // 群れ: 壁の1点から0.13秒おきに飛び出し、同じ道をたどって1本の帯になる。撃たない
 flock(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,sd}=e,u=e.t-.15-i*.13;
  if(e.s0===undefined){const G=f.G.get(e.g)||{};if(!G.at){for(const d of[410,430,450,470,390,370]){const s=f.s+d,w=wallAt(f.C,s,sd,f.P(s)[1]+16);if(w&&w<80){G.at=[s,sd*(w-1),14,1];break}}G.at||=[f.s+410,sd*40,-56,0]}[e.s0,e.l0,e.v0,e.w0]=G.at;e.v0+=(i%3)*3;e.nw=1;e.on=false;e.op=0}
  if(u<0){go(f,e,e.s0-f.s,e.l0,e.v0,0);return}
  if(e.nw){e.nw=0;e.on=true;f.emit('gl_in',{p:e.p.slice(),i,wall:e.w0})}
  const A=f.lim()[1]*.98,k=smooth(0,1.5,u),x=Math.max(0,u-5.5),w=u*1.7;
  go(f,e,lerp(e.s0-f.s,142+i*9,k)+x*x*70,lerp(e.l0,sd*A*Math.cos(w),k),lerp(e.v0,8+11*Math.sin(w*2),k)+x*x*48,dt);
  e.op=damp(e.op,smooth(.22,.7,u),16,dt);if(x>1.7||f.tp==='谷'&&u>2&&x>1)bye(f,e)},
 // 警備機: 光の筋で探す → 0.35秒照らされると板を全開にして追う → 0.95秒追い続けたら3発。外れれば閉じて探し直す
 guard(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n}=e,sd=n>1?(i%2?-1:1)*e.sd:e.sd,u=e.t-i*1.1;
  if(u<0){e.nw=1;e.on=false;go(f,e,560,sd*20,80,0);e.d=[0,-1,0];e.op=0;return}
  if(e.nw!==0){e.nw=0;e.on=true;e.w=f.l>0?-1.5:1.5;e.a=[0,0];e.op=.25;e.in=e.lt=e.cl=e.ch=0;f.emit('wd_in',{p:e.p.slice()})}
  if(f.tp==='谷'||u>12.5)e.lv=(e.lv||0)+dt;const x=e.lv||0;if(x>1.9)return bye(f,e);
  const ds=lerp(560,165+i*22,smooth(0,2,u))+x*x*110,hs=f.s+ds,/* 高架の下では、桁より低く飛ぶ */top=hs>VIA.s0-40&&hs<VIA.s1+30?37-f.P(hs)[1]:99;go(f,e,ds,sd*(n>1?21:12)+8*Math.sin(u*.7+e.ph),Math.min(top,lerp(80,15+i*6,smooth(.2,2,u))+3*Math.sin(u*1.1+e.ph)+x*x*45),dt);
  e.dk=dark(f,e.p);const on=u>1.7&&!x&&!e.dk,L=f.lim();e.cl-=dt;
  if(e.lk){const dx=f.l-e.a[0],dy=f.h-e.a[1],m=Math.hypot(dx,dy),q=Math.min(m,24*dt);if(m>1e-3){e.a[0]+=dx/m*q;e.a[1]+=dy/m*q}}
  else{if(on)e.w+=dt*1.02;const k=1-Math.exp(-4*dt);e.a[0]+=(L[1]*.95*Math.sin(e.w)-e.a[0])*k;e.a[1]+=(2+10*Math.sin(e.w*1.37+e.ph)-e.a[1])*k}
  e.d=norm(sub(f.P(f.s,e.a[0],e.a[1]),e.p));const d=sub(f.p,e.p),see=on&&!e.hid&&dot(d,e.d)/len(d)>.9972;
  if(!on){e.lk=0;e.lt=e.in=0}else if(e.lk){e.lt+=dt;e.ms=see?0:(e.ms||0)+dt;if(e.ms>.35){e.lk=0;e.lt=0;e.cl=1.1;f.emit('wd_miss',{p:e.p.slice()})}else if(e.lt>.95&&calm(f)){f.fan(e.p,1.4,3,12,4);f.emit('wd_shot',{p:e.p.slice()});e.lk=0;e.lt=0;e.cl=2.4;e.ex=.7}}
  else if((e.in=see&&e.cl<=0?e.in+dt:Math.max(0,e.in-dt*2))>.35){e.lk=1;e.lt=e.ms=e.in=0;f.emit('wd_lock',{p:e.p.slice()})}
  e.ex=(e.ex||0)-dt;e.ch=e.lk?sat((e.lt-.15)/.75):0;e.op=damp(e.op,e.lk||e.dk||e.ex>0?1:.25,9,dt);e.lm=damp(e.lm??0,e.dk?0:sat(u*.8),8,dt);hard(f,e,e.op<.55,3.4)},
 // クモ: 壁を走って自機に並び、滑りながら止まって向き直り、体を起こして腹を光らせ、0.85秒後に1発。停電で落ちる
 crawl(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i}=e,sd=(i%2?-1:1)*e.sd,row=i>>1,u=e.t-i*.2,V=f.vs||150;
  if(e.s===undefined){const s=f.s+440+row*44;/* 停電の間は出ない。灯りが戻ってから壁に付く */if(dark(f,f.P(s,sd*50,0))||dark(f,f.P(s-150,0,0))){e.nw=1;e.on=false;e.t=0;go(f,e,s-f.s,sd*50,0,0);if((e.wa=(e.wa||0)+dt)>8)bye(f,e);return}e.s=s;e.y0=[8,15,-3,10][i%4];e.yo=0;e.wl=wallAt(f.C,e.s,sd,f.P(e.s)[1]+e.y0)??45;e.ws=e.wl;e.sv=V*.45;e.tt=1.5+i*.5;e.air=e.wt=e.op=e.tn=e.ch=e.gait=e.fl=0;e.side=sd;e.nw=1;e.on=false}
  if(u<0){e.s+=e.sv*dt;go(f,e,e.s-f.s,sd*(e.ws-4),e.y0,0);return}
  if(e.nw){e.nw=0;e.on=true;f.emit('cr_in',{p:e.p.slice(),i})}
  const ds=e.s-f.s;e.dk=dark(f,e.p);if(ds<36)return bye(f,e);
  if(e.dk&&!e.fl){e.fl=1e-3;e.vy=5;e.up=0;f.emit('cr_fall',{p:e.p.slice()})}
  if(e.fl){e.fl+=dt;e.vy-=62*dt;e.sv=damp(e.sv,V*.35,2,dt);e.s+=e.sv*dt;e.yo+=e.vy*dt;e.ws-=9*dt;e.op=damp(e.op,0,8,dt);e.ch=0;hard(f,e,0,2.6);go(f,e,e.s-f.s,sd*(e.ws-4),e.y0+e.yo,dt);if(e.fl>.8+i*.13||e.p[1]<9)f.damage(e,999,null,e.p.slice());return}
  const out=f.tp==='谷'||u>11.5||e.air>1.5;if(out)e.lv=(e.lv||0)+dt;
  if(e.up){e.ut+=dt;e.sv=damp(e.sv,V*.32,9,dt);e.ch=sat((e.ut-.2)/.6);if(e.ut>.85&&!e.sh_){e.sh_=1;if(calm(f)&&!e.hid){f.shoot(e.p,1.35,(f.r()-.5)*6,(f.r()-.5)*5);f.emit('cr_shot',{p:e.p.slice()})}}if(e.ut>1.2){e.up=0;e.ch=0;e.tt=1.9+f.r()*.6}}
  else{e.sv=damp(e.sv,V*clamp(1+(205+row*26-ds)*.014,.42,1.46),5,dt);if((e.tt-=dt)<=0&&!out&&!e.air&&ds>160&&ds<310){e.up=1;e.ut=0;e.sh_=0;f.emit('cr_rear',{p:e.p.slice()})}}
  e.s+=e.sv*dt;e.gait+=e.sv*dt;if((e.wt-=dt)<=0){e.wt=.06;const w=wallAt(f.C,e.s+3,sd,f.P(e.s)[1]+e.y0+e.yo);if(w&&w<e.wl+24){e.wl=w;e.air=0}else e.air+=.06}
  if(e.air>.4)e.yo-=26*dt;else e.yo=damp(e.yo,0,.9,dt);if(e.lv)e.yo+=e.lv*95*dt;
  e.ws=damp(e.ws,e.wl-(e.air?4.5:0),11,dt);e.op=damp(e.op,e.up&&e.ut>.1?1:0,10,dt);e.tn=damp(e.tn,e.up?1:0,12,dt);hard(f,e,e.op<.5,2.6);
  go(f,e,e.s-f.s,sd*(e.ws-4),e.y0+e.yo,dt);if(e.lv>1.5)bye(f,e)}};
// 倒れた時: 群れは、帯の後ろの1機へ爆発がうつる
export function killed(f,e,V){if(e.k==='glider'){let o=null;for(const q of f.E)if(q.k==='glider'&&q.g===e.g&&q.i>e.i&&q.hp>0&&!q.gone&&!q.nw&&(!o||q.i<o.i))o=q;const c=e.cc||0;if(o&&dist(o.p,e.p)<42)f.Q.push({t:.11,f:()=>{if(o.hp>0&&!o.gone){o.cc=c+1;f.damage(o,9,V,o.p)}}});f.emit('gl_down',{u:e,p:e.p.slice(),v:e.v,f:e.f,c})}
 else if(e.k==='warden')f.emit('wd_down',{u:e,p:e.p.slice(),d:e.d});else if(e.k==='crawler')f.emit('cr_down',{u:e,p:e.p.slice(),side:e.side,fall:e.fl>0})}
