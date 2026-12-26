// ボス「塔登り」。Tripoで1体丸ごと作って部品に分けた立体(assets/boss/climber)を、boss.js の動きに合わせて骨ごとに置く
// 立体の座標は 前=-z、上=+y、1単位=1m。体の中心(X.o, X.y)へ合わせるずらしが OF
import{add,sub,mul,mad,norm,cross,dot,len,lerp,clamp,qaxis,qmul,qlook,qrot,qnorm}from'../../math.js';import{BS,LW}from'./boss.js';import{OF,LS,root,w3 as W3}from'./climber_move.js';import{key,spr}from'./mobs_look.js';
const HD=1.35;
const inv=q=>[-q[0],-q[1],-q[2],q[3]],bas=(d,u)=>{const z=norm(d),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return qnorm(q)};
// 元の姿勢の向き d0(と目印 u0)を、世界の向き d(と目印 u)へ重ねる回転
const aim=(d0,u0,d,u)=>qmul(bas(d,u),inv(bas(d0,u0)));
const elb=(a,b,L1,L2,h)=>{const d=sub(b,a),D=clamp(len(d),Math.abs(L1-L2)+1,L1+L2-.3),n=norm(d),c=(L1*L1-L2*L2+D*D)/(2*D),k=Math.sqrt(Math.max(0,L1*L1-c*c)),u=norm(sub(h,mul(n,dot(h,n))));return add(mad(a,n,c),mul(u,k))};
// 撃つ部位の動き: 溜めで後ろへ引いて止まる → 0.07秒で突き出す → 反動で下がる → 0.8秒かけて戻る。1=引き切った位置
const DRAW=[[0,0],[.55,1,-2.4],[1,1]],KICK=[[0,1],[.07,-.45,2.2],[.16,1.45,-1.8],[.22,1.45],[1.0,0]];
const recoil=(e,dt)=>{if(e.gn>(e.g1??e.gn)+1)e.fs_=0;e.g1=e.gn;e.fs_=(e.fs_??9)+dt;return spr(e,'pl_',e.hp<=0?0:e.fs_<1?key(e.fs_,KICK):key(e.ch||0,DRAW),50,.95,dt)};
const mixv=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)],Q0=[0,0,0,1];
export function draw(X,cx,put0){const{f,fx,dt,time,R}=cx,B=R.big,S=B.S.climber,ix=S.ix,o=n=>S.h.bones[ix[n]].o,b=X.bd;if(!b)return;const q=b.q,out=b.out,P=W3(b,OF),die=X.act==='die',pw=X.el,w3=v=>add(P,qrot(q,v)),lat=qrot(q,[1,0,0]),fwd=qrot(q,[0,0,-1]),up=qrot(q,[0,1,0]);
 const fl=A=>Math.max(0,...A.map(e=>e.flash||0)),hot=die?Math.min(.9,X.t*.25):0,loc={},st={};
 // 体・腰・頭の傾きは climber_move.js が決める(弱点も同じ値で動く)。ここで足すのは撃った反動だけ
 const eyes=X.g[0].map(e=>recoil(e,dt)),ek=eyes.reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a,0);loc.waist={q:b.wq};loc.hip={q:Q0};
 {const e=X.g[0].some(e=>e.hp>0);loc.head={q:qmul(b.hq,qaxis([1,0,0],.05*fl(X.g[0])+.05*ek)),s:HD,o:add(b.ho,[0,0,2.4*ek])};const ch=Math.max(0,...X.g[0].map(e=>e.ch||0));st.head=[fl(X.g[0]),e?0:.8,e&&!die?pw[0]*(1+1.8*ch):0,0]}
 // 放電塔と砲。壊れた物は黒く焦げて垂れる。q[1]>0 は体の左
 X.g[1].forEach((e,i)=>{const n=e.q[1]>0?'coilL':'coilR',d=e.hp<=0;e.dr=lerp(e.dr||0,d?1:0,1-Math.exp(-2*dt));loc[n]={q:qmul(qaxis([0,0,1],(n==='coilR'?-1:1)*e.dr*.5),qaxis([1,0,0],-.7*e.dr+(1-e.dr)*(b.co+.10*(e.flash||0))))};st[n]=[e.flash||0,d?.92:0,d?0:pw[1]*(.8+.6*Math.random()),0]});
 X.g[2].forEach((e,i)=>{const n=e.q[1]>0?'gunL':'gunR',d=e.hp<=0,h=w3(o(n));e.dr=lerp(e.dr||0,d?1:0,1-Math.exp(-2*dt));if(d)loc[n]={q:qaxis([1,0,0],-1.0*e.dr)};else{const l=qrot(inv(q),norm(sub(f.p,h)));loc[n]={q:qmul(qaxis([0,1,0],clamp(Math.atan2(-l[0],-l[2]),-.9,.9)),qaxis([1,0,0],clamp(Math.atan2(l[1],Math.hypot(l[0],l[2])),-.9,.9))),o:[0,0,1.6*(e.flash||0)+5.4*recoil(e,dt)]}}st[n]=[e.flash||0,d?.92:0,d?0:pw[2]*(.4+2.4*(e.ch||0)),0]});
 // 手足: 肩と股から爪までを2つの関節で結ぶ。刺さった爪は壁の1点に固定、離した手足は climber_move.js の形へ
 const chunk=(w,n,k,d)=>{fx.sparks(w,Math.round(24*k),d,54+14*k,[1,.62,.3],44+10*k);if(X.lj===undefined)fx.dust?.(w,Math.round(3*k),[.30,.32,.36],7*k);for(let i=0;i<n;i++)fx.p(2,add(w,[(Math.random()-.5)*18,(Math.random()-.5)*18,(Math.random()-.5)*18]),add(mul(d,18+34*Math.random()),[(Math.random()-.5)*30,14-52*Math.random(),(Math.random()-.5)*30]),.8+Math.random()*.7,.7+1.5*Math.random()*k,.2,[.34,.35,.38],.8)};
 for(const L of X.L||[]){const{e,u,i}=L;if(!L.T)continue;const k=e>0?'R':'L',[a,c,h]=(u>0?['ua','fa','ha']:['ul','fl','fo']).map(n=>n+k),wall=mul(L.o,-1),A=root(b,L),r1=sub(o(c),o(a)),r2=sub(o(h),o(c)),L1=len(r1)*LS,L2=len(r2)*LS,hint=add(mul(lat,e),add(mul(out,.62-.5*L.k),[0,u>0?-.35-.3*L.k:.15,0])),E=elb(A,L.T,L1,L2,hint),d1=sub(E,A),e1=mad(A,norm(d1),L1),d2=sub(L.T,e1);
  loc[a]={p:A,w:aim(r1,[0,0,-1],d1,fwd),s:LS};loc[c]={w:aim(r2,[0,0,-1],d2,fwd)};
  // 手首: 壁では指を壁へ突き立て、放すと腕の先へ伸ばして開く。力の抜けた手は垂れる
  const lim=X.lm!==undefined||X.wk>0||die?.7:0,hd=norm(mixv(add(wall,[0,u>0?-.25:-.35,0]),add(mul(norm(d2),1-lim*.6),[0,-lim,0]),L.k)),hu=norm(mixv([0,1,0],add(mul(fwd,-.6),mul(up,.8)),L.k*.9));loc[h]={w:aim([0,-1,0],[0,0,-1],hd,hu)};const am=die?0:.55+.45*Math.sin(time*2.2+i*1.57);for(const n of[a,c,h])st[n]=[fl(X.parts)*.12,hot*.8,am,0];
  if(dt>0){const w=mad(L.p,wall,12);if(L.hit){L.hit=0;chunk(w,12,X.it!==undefined?2.6:X.lj>1.9||X.sf>.8?2.2:1.4,L.o);if(X.it!==undefined||X.lj!==undefined||X.sf!==undefined)fx.shock?.(w,X.it!==undefined?90:60,.4,.8)}if(L.off){L.off=0;chunk(w,6,.9,L.o)}if((X.slip>0||X.scr<-3||X.hv<-3&&i===X.hk)&&L.k<.1&&Math.random()<.85){fx.sparks(w,8,[0,1,0],74,[1,.66,.34],52);if(Math.random()<.4)chunk(w,2,.7,L.o)}}}
 // 炉: 絞りの羽根の奥が光り、開く時は芯がせり出す
 const op=X.go=lerp(X.go||0,X.act==='core'||die?1:0,Math.min(1,dt*2.2)),ch=X.m==='chg'?X.charge||0:0;st.body=[Math.max(fl(X.parts)*.12,(X.core.flash||0)*.4),hot,die?1.5*Math.random():.35+op*(1.6+2.2*ch),0];
 const W=B.pose('climber',P,q,1,loc);B.put('climber',W,1,[fl(X.parts)*.12,hot,die?0:.5,0],st);
 if(op>.03){const cp=X.core.p;put0('c_core',add(cp,qrot(q,[0,0,(1-op)*14])),q,(1.45+.05*Math.sin(time*7))*BS*(.4+.6*op),[1+(X.core.flash||0)*1.2,.5,die?1.4*Math.random():op*(.8+1.6*ch),1],'co')}}
