// 瓦礫の出どころと、瓦礫で解く相手。壊せる物(コンテナ・塔・岩)、岩を投げる作業機、射出レールの貨物、探照灯と砲撃
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,norm,len,dist}from'../../math.js';import{burstOut,rel,back,shade,shatter,seg}from'./debris.js';import{SRC,PODS,LANE}from'./road.js';
// 壊せる物: 体力・大きさ・出る瓦礫の数・形
export const KIND={crate:{hp:3,rad:9,n:3,c:'crate'},tower:{hp:6,rad:11,n:4,c:'beam'},boul:{hp:5,rad:12,n:3,c:'rock'},silo:{hp:8,rad:14,n:3,c:'plate'}};
export function place(f){const G=f.g_;while(G.i<SRC.length&&SRC[G.i][0]<f.s+950){const[s,k,l,v,o]=SRC[G.i++];if(s<f.s+60)continue;const q=KIND[k];f.unit(k,{m:'src',src:1,s,l,v0:v,on:false,t:3,n:q.n,auto:o?.auto||0,cr:q.c,yaw:f.r()*6.28,sz:1})}}
export const think={
 sil(){return null}, // 動かない物: 位置はボスの側で決める(共通の編隊の動きに渡すと、位置が壊れる)
 src(f,e,dt){const ds=e.s-f.s;e.p=f.P(e.s,e.l,e.v0);e.f=f.dir(e.s);e.on=ds<430&&ds>6;if(e.auto&&ds<e.auto){// 見せる場面: 流れ弾が当たって勝手に崩れる
   f.emit('stray',{p:e.p.slice()});e.auto=0;f.damage(e,99,null,e.p,2)}if(ds<-70||f.mode!=='rail')e.gone=1},
 // 作業機: 岩を掲げて来る。掲げた岩が身代わりになり、撃ち砕けば瓦礫になる。放っておくと投げて来て、投げた直後は無防備
 mule(f,e,dt){const u=e.t-e.i*.25,n=e.n,k=e.i-(n-1)/2;const hold=n=>{e.ro=n;e.hp+=n};if(e.ro===undefined)hold(20);const ds=lerp(420,118+Math.abs(k)*10,smooth(0,1.9,u))+(u>12.5?(u-12.5)**2*160:0),l=k*30+(n===1?e.sd*16:0)+7*Math.sin(u*.7+e.i*2),v=lerp(-34,-3+(e.i%2)*9,smooth(.2,1.9,u))+2.5*Math.sin(u*1.1+e.i);
  e.wt=(e.wt??1.75+e.i*.9)-dt;if(!e.ro&&e.wt<2.3&&e.wt>1&&!e.no)hold(12);if(e.ro&&e.hp<=e.max){const p=add(e.p,[0,9,0]);e.ro=0;e.no=1;e.hp=e.max;e.wt=3.4;f.emit('cbreak',{p,r:5,why:'held',k:'rock'});burstOut(f,p,1,{kind:'rock'})}e.wu=e.ro&&e.wt<.95?sat(1-e.wt/.95):0;if(e.wu>0&&!e.hv){e.hv=1;f.emit('heave',{p:e.p.slice()})}
  if(e.wt<=0){const th=e.ro>0;e.wt=3.4;e.hv=0;e.no=0;if(th){e.ro=0;e.hp=Math.min(e.hp,e.max)}if(th&&f.tp!=='谷'&&u<12&&f.phase==='play'){f.unit('stone',{m:'stone',a0:back(f,add(e.p,[0,9,0])),by:e,tl:f.l,th:f.h,T:2.0,t:0,ax:norm([f.r()-.5,f.r()-.5,f.r()-.5]),w:2+f.r()*2,rk:4.4});f.emit('throw',{p:e.p.slice()})}}
  return[ds,l,v,14]},
 // 投げられた岩: ゆるい弧でまっすぐ来る。撃つと勢いが死に、押し返すと投げた相手へ戻る
 stone(f,e,dt){if(f.mode!=='rail'){e.gone=1;return}e.u=(e.u||0)+dt/e.T*(e.hs>0?0:1);if(e.u<.5){e.tl=damp(e.tl,f.l,2.2,dt);e.th=damp(e.th,f.h,2.2,dt)}const u=e.u,a=e.a0,q=[a[0]*(1-u),lerp(a[1],e.tl,u),lerp(a[2],e.th,u)+22*4*u*(1-u)*.5];if(q[0]<-26||u>1.3){e.gone=1;return}e.q3=q;e.p=f.P(f.s+q[0],q[1],q[2]);e.f=mul(f.f,-1);
  if(f.phase==='play'&&Math.abs(q[0])<8&&Math.hypot(q[1]-f.l,q[2]-f.h)<e.rk+2.8){if(f.rl>.08||f.lp>0){f.hurt(1,e.p);return}f.why='投石';f.hurt(1,e.p);f.why=null;e.gone=1;f.emit('cbreak',{p:e.p.slice(),r:e.rk,why:'self',k:'rock'});return}
  for(const c of f.g_.K)if(c.st==='fly'&&c.t>.35&&c.q[0]>4&&dist(c.p,e.p)<c.r+e.rk+1.5){c.hp-=4;c.fl=1;if(c.hp<=0)shatter(f,c,'guard');e.gone=1;f.g_.sv++;f.emit('cbreak',{p:e.p.slice(),r:e.rk,why:'guard',k:'rock'});return}},
 // 盾持ち: 正面を厚い板でふさぎ、後ろの群れを守る。通常弾では時間がかかり、砲弾なら一撃
 guard(f,e,dt){const u=e.t-e.i*.3,k=e.i-(e.n-1)/2,ds=lerp(430,92+Math.abs(k)*6,smooth(0,2,u))+(u>12?(u-12)**2*170:0);e.gu=(e.gu??2.6+e.i*.5)-dt;if(e.gu<=0&&u<11.5&&u>1.5&&f.tp!=='谷'){e.gu=2.7;f.fan(e.p,1.9,3,11,0)}return[ds,k*30+f.l*.35*(1-Math.min(1,Math.abs(k)))+9*Math.sin(u*.8+e.i),lerp(-26,4,smooth(.2,2,u))+4*Math.sin(u*1.1+e.i*2),13.5]},
 // 射出レールの貨物: 後ろから来て前へ抜ける。通り道の敵も巻き込む
 pod(f,e,dt){e.u=(e.u||0)+dt;const ds=e.u*PODS.v-PODS.v*PODS.lead,L=LANE[e.ln];e.p=f.P(f.s+ds,L[0],L[1]);e.f=f.dir(f.s+ds);e.ds=ds;e.on=ds>22;if(ds>540||f.mode!=='rail'){e.gone=1;return}
  if(!e.pass&&ds>-9&&ds<9&&f.phase==='play'&&Math.hypot(f.l-L[0],f.h-L[1])<PODS.r+2.2){f.why='貨物';f.hurt(1,f.p);f.why=null;if(!(f.rl>.08||f.lp>0))e.pass=1}
  if(ds>20){e.V||=f.vol();e.V.w=.5;for(const o of f.E)if(o!==e&&o.on&&!o.src&&o.k!=='pod'&&o.k!=='stone'&&o.hp>0&&!o.gone&&!(e.hs2||=[]).includes(o)&&dist(o.p,e.p)<o.rad+PODS.r+1){e.hs2.push(o);f.emit('chit',{p:o.p.slice(),r:5,hard:1});f.damage(o,o.heavy?45:60,e.V,e.p.slice(),1)}}
  for(const c of f.g_.K)if(c.st==='fly'&&dist(c.p,e.p)<c.r+PODS.r)shatter(f,c,'pod')},
 // 探照灯: 前で首を振り、光が自機に当たり続けると砲撃を呼ぶ。瓦礫が間に入ると見失う
 lamp(f,e,dt){const u=e.t-e.i*.35,n=e.n,k=e.i-(n-1)/2,ds=lerp(520,150+(e.i%2)*24,smooth(0,2,u))+(u>13?(u-13)**2*150:0),l=k*38+6*Math.sin(u*.5+e.i),v=lerp(-30,17+(e.i%2)*8,smooth(.2,2,u));
  const S=e.sp||=[k*30,14];const w=u*.95+e.i*2.1,G=e.see>0?[f.l,f.h]:[26*Math.sin(w)+f.l*.35,3+13*Math.sin(w*1.63+e.i)],d=[G[0]-S[0],G[1]-S[1]],q=Math.hypot(d[0],d[1])||1,m=Math.min(q,(e.see>0?15:24)*dt);S[0]+=d[0]/q*m;S[1]+=d[1]/q*m;
  e.act=u>1.3&&u<12.6&&f.tp!=='谷';e.sd_=0;const a=e.act&&f.phase==='play'&&Math.hypot(f.l-S[0],f.h-S[1])<9.5,b=a&&shade(f,e.p,f.p);e.sd_=b?1:0;if(b&&!e.sb)f.emit('hide',{p:f.p.slice()});e.sb=b;
  if(a&&!b){if(!(e.see>0))f.emit('spot',{p:e.p.slice()});e.see=.5;e.lt=(e.lt||0)+dt}else{e.see=Math.max(0,(e.see||0)-dt*(b?4:1));e.lt=Math.max(0,(e.lt||0)-dt)}
  if(e.lt>.45&&(f.g_.sc||0)<=0){f.g_.sc=1.25;e.lt=.1;strike(f,{l:f.l+f.vl*.35,v:f.h+f.vh*.35,T:1.05,r:9.5,why:'砲撃'})}return[ds,l,v,14.5]}};
// 砲撃の予告: 輪が縮みきった時に着弾。l,v は並走の座標。col=1 は上から落ちる柱(高さに関係なく当たる)
export function strike(f,o){f.g_.Z.push({id:f.id++,t:0,r:9,...o});f.emit('mark',{p:rel(f,[0,o.l,o.v||0]),col:o.col,shot:o.shot,T:o.T})}
export function zones(f,dt){const G=f.g_;G.sc=(G.sc||0)-dt;for(const z of G.Z){z.t+=dt;if(z.t<z.T)continue;z.gone=1;const p=rel(f,[4,z.l,z.v||0]),d=z.col?Math.abs(f.l-z.l):Math.hypot(f.l-z.l,f.h-(z.v||0));f.emit('strike',{p,r:z.r,col:z.col});
   // 正面から来る砲弾は、前に浮く瓦礫が1つ、身代わりになって受ける
   const g=z.shot&&d<z.r&&f.phase==='play'?G.K.filter(c=>c.st==='fly'&&c.t>.35&&Math.hypot(c.q[1]-f.l,c.q[2]-f.h)<c.r+7).sort((a,b)=>a.q[0]-b.q[0])[0]:null;if(g){G.sv++;f.stop(.070,.12,'guard');f.emit('bigguard',{p:g.p.slice()});shatter(f,g,'guard')}
   else if(d<z.r&&f.phase==='play'){f.why=z.why||'砲撃';f.hurt(z.n||1,f.p);f.why=null}
   for(const c of G.K)if(c.st==='fly'&&dist(c.p,p)<z.r*.7+c.r&&!z.keep)shatter(f,c,'strike');z.end?.(f,z,p)}G.Z=G.Z.filter(z=>!z.gone)}
// レールの順番: 決まった並びを一定の拍で流す
export function rails(f,dt){const G=f.g_,on=f.mode==='rail'&&f.s>PODS.s0&&f.s<PODS.s1&&!f.X;for(let i=0;i<3;i++)G.ln[i]=Math.max(0,G.ln[i]-dt);if(!on)return;G.rt-=dt;if(G.rt>0)return;const A=PODS.seq,q=A[G.ri++%A.length];G.rt+=lerp(PODS.iv[0],PODS.iv[1],sat((f.s-PODS.s0)/(PODS.s1-PODS.s0)));for(const ln of q){G.ln[ln]=PODS.lead;f.unit('pod',{m:'pod',ln,t:3,on:false,n:2,cr:'crate',ds:-400});f.emit('rail',{ln,p:f.P(f.s+20,LANE[ln][0],LANE[ln][1])})}}
export function killed(f,e,V,k){if(e.src||e.k==='pod'){burstOut(f,e.p,k===4?Math.max(1,e.n>>1):e.n,{kind:e.cr,v:30});return}
 if(e.k==='stone'){if(k===3||k===4||!e.q3){f.emit('cbreak',{p:e.p.slice(),r:e.rk,why:'mis',k:'rock'});return}
  // 押し返す: 投げた相手へまっすぐ戻る
  const G=f.g_,b=e.by,U=V||f.vol();U.w=3;f.stop(.050,.15,'back');f.emit('cback',{p:e.p.slice(),r:e.rk});G.K.push({id:f.id++,st:'push',back:1,k:'rock',q:e.q3.slice(),v:[190,0,0],p:e.p.slice(),pp:e.p.slice(),r:e.rk,hp:CHP,t:0,ax:e.ax,an:0,w:e.w*3,fl:1,tg:b?.hp>0&&!b.gone?b:null,V:U,hs:[],sd:.5,T:9,c:[0,0]});return}
 if(e.k==='mule')burstOut(f,e.p,1,{kind:'rock'});if(e.k==='dozer'||e.k==='mirror')burstOut(f,e.p,2,{kind:'plate'});if(e.k==='mole')burstOut(f,e.p,2,{kind:'rock'});if(e.k==='crawler')burstOut(f,e.p,4,{kind:'plate',v:36})}
const CHP=6;
