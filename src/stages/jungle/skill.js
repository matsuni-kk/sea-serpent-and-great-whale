// 検査と題名画面の自動の手に、密林だけの判断を足す: 風上の端を選ぶ → 溜め撃ちで点ける → 焼け跡を抜ける。飛びかかり・炎・根をよける
// JUNGLE_BOT=nofire で「火を狙って使わない」手にする(約束2を測るため)
import{dist,dot,sub,clamp}from'../../math.js';import{near,at_}from'./fire.js';import{rootQ,tip}from'./roots.js';
const IG=globalThis.process?.env?.JUNGLE_BOT==='nofire';
export function hand(b,f,dt,O){const G=f.g_,W=G.F,k=b.k,r=b.r;if(!W?.w)return O;/* 始まった直後は、まだ風が決まっていない */const use=IG||b.ig?0:k.sp<1.1?.25:k.sp<1.5?.55:k.sp<2.2?.88:1,wise=k.sp<1.1?.35:k.sp<1.5?.6:k.sp<2.2?.88:1;b.fw=(b.fw??1)-dt;b.jn||=new Set();
 const see=p=>{const s=f.proj(p);return s&&s[2]>45&&Math.abs(s[0])<.95&&Math.abs(s[1])<.93?s:null},dodge=(T,av,ay)=>{b.av=T;b.ax=av;b.ay=ay};
 // 飛びかかり
 if(b.av<=0)for(const e of f.E){if(e.a!=='leap'&&e.a!=='wake'||b.jn.has(e.id))continue;const T=e.a==='leap'?.95-e.at:1.65-e.at;if(T>1.0-k.rt*.4)continue;b.jn.add(e.id);if(r()>k.av)continue;if(r()<k.ro&&f.rcd<=0){b.rw=Math.max(0,T-.12);break}const g=f.lim(),c=(f.l+g[0])/(g[0]+g[1])*2-1;dodge(Math.max(.3,T),c>.3?-.9:c<-.3?.9:r()<.5?-.9:.9,(r()-.5)*1.3);break}
 // 炎: 通り道の炎に気づいたら、風上(もう焼け落ちた側)へ
 if(b.av<=0&&f.mode==='rail'&&(b.fz=(b.fz||0)-dt)<=0){b.fz=.12+k.rt*.3;for(const n of near(f)){const t=W.t0[n.i];if(t<0)continue;const ds=n.s-f.s,T=ds/Math.max(60,f.vs);if(T<0||T>1.1-k.rt*.5)continue;const a=f.t+T-t;if(a>1.25)continue;if(Math.hypot(n.l-f.l,n.v-f.h)<12+n.h*.3){if(r()<k.av)dodge(Math.min(.7,T+.15),(W.wl||0)>0?-.85:.85,f.h>6?-.5:.4);break}}}
 // 根の叩きつけ・火の玉
 const X=f.X;if(X?.lane&&b.av<=0&&X.lane.t>.35+k.rt*.6&&!b.sl_){b.sl_=1;if(r()<k.av)dodge(.95,f.l>0?-1:1,f.h>8?-.9:.9)}if(X&&!X.lane)b.sl_=0;
 if(f.mode==='ring'&&b.av<=0)for(const u of W.puff){if(b.jn.has(u))continue;if(dist(u.p,f.p)<60){b.jn.add(u);if(r()<k.av)dodge(.5,f.l>0?-.8:.8,f.h>4?-.8:.8)}}
 // 火をつける所を選ぶ
 if(!b.fq&&b.fw<=0&&f.phase==='play'&&b.av<=0&&!f.beam&&use>0){b.fw=.18+k.th*.7;let q=null;
  if(f.mode==='rail'){const S=new Map();for(const n of near(f)){if(W.t0[n.i]>=0)continue;const ds=n.s-f.s;if(ds<170||ds>560)continue;(S.get(n.g)||S.set(n.g,[]).get(n.g)).push(n)}
   for(const[g,A]of S){const L=W.L.G[g];if(b.jn.has('g'+g)||L.A.some(n=>W.t0[n.i]>=0))continue;const worth=f.E.some(e=>e.m==='weave'&&e.n0.g===g&&e.a==='hide')||L.k==='pods'&&b.near>=3;if(!worth)continue;if(r()>use){b.jn.add('g'+g);continue}
    // 風上の端。読めない腕前は、適当な所へ点ける
    let m=1e9;if(r()<wise){for(const n of A){const s=see(n.p);if(!s)continue;const x=dot(sub(n.p,A[0].p),W.w)+(n.k?-8:0);if(x<m){m=x;q=n}}}else{const V=A.filter(n=>see(n.p));q=V[r()*V.length|0]}if(q)break}}
  else if(X&&X.act==='stand'&&!X.fell&&X.nb<1&&r()<use){const R=W.L.R,wd=Math.sign(W.rt),dry=i=>X.rs[(i+8)%8].st===0&&!(X.rs[(i+8)%8].wet>0),cut=i=>X.cut.has((i+8)%8);let m=-1;for(let i=0;i<8;i++){if(!dry(i))continue;const n=R[i],s=see(n.p);if(!s||s[2]>430)continue;/* 風下へ何本つながっているか */let c=1,j=i;while(c<8){const l=wd>0?j:j-1;if(cut(l)||!dry(j+wd))break;j+=wd;c++}const v=(r()<wise?c:r()*3)-s[2]*.0012;if(v>m){m=v;q=n}}}
  if(q){b.fq=q;b.ft=0;b.fe=k.er*(r()-.5)}}
 if(b.fq){const q=b.fq,s=see(q.p);b.ft+=dt;if(!s||W.t0[q.i]>=0||b.ft>1.9||b.av>0||f.beam){if(q.g>=0)b.jn.add('g'+q.g);b.fq=null}else{const ox=b.ox??b.x,oy=b.oy??b.y,dx=(s[0]+b.fe-ox)*1.78,dy=s[1]+b.fe*.6-oy,d=Math.hypot(dx,dy),m=Math.min(d,k.sp*dt*2);b.x=ox+(d>1e-4?dx/d*m/1.78:0);b.y=oy+(d>1e-4?dy/d*m:0);O.x=b.x;O.y=b.y;O.fire=true;O.ms=false;O.sp=false;if(f.ch>=1&&d<.10+k.er*.4){O.fire=false;if(q.g>=0)b.jn.add('g'+q.g);b.fq=null;b.fw=q.g<0?1.6:.5}}}
 // 火を使わない手は、蔓や根を狙わない。溜め撃ちは敵がいる時だけ
 b.ox=b.x;b.oy=b.y;return O}
