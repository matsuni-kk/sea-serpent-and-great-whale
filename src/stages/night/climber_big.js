// ボス「塔登り」。Tripoで1体丸ごと作って部品に分けた立体(assets/boss/climber)を、boss.js の動きに合わせて骨ごとに置く
// 立体の座標は 前=-z、上=+y、1単位=1m。体の中心(X.o, X.y)へ合わせるずらしが OF
import{add,sub,mul,mad,norm,cross,dot,len,lerp,clamp,qaxis,qmul,qlook,qrot,qnorm}from'../../math.js';import{BS,LW}from'./boss.js';import{key,spr}from'./mobs_look.js';
export const OF=[0,-32,-26],HD=1.35;const LS=1.22;
const inv=q=>[-q[0],-q[1],-q[2],q[3]],bas=(d,u)=>{const z=norm(d),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return qnorm(q)};
// 元の姿勢の向き d0(と目印 u0)を、世界の向き d(と目印 u)へ重ねる回転
const aim=(d0,u0,d,u)=>qmul(bas(d,u),inv(bas(d0,u0)));
const elb=(a,b,L1,L2,h)=>{const d=sub(b,a),D=clamp(len(d),Math.abs(L1-L2)+1,L1+L2-.3),n=norm(d),c=(L1*L1-L2*L2+D*D)/(2*D),k=Math.sqrt(Math.max(0,L1*L1-c*c)),u=norm(sub(h,mul(n,dot(h,n))));return add(mad(a,n,c),mul(u,k))};
// 撃つ部位の動き: 溜めで後ろへ引いて止まる → 0.07秒で突き出す → 反動で下がる → 0.8秒かけて戻る。1=引き切った位置
const DRAW=[[0,0],[.55,1,-2.4],[1,1]],KICK=[[0,1],[.07,-.45,2.2],[.16,1.45,-1.8],[.22,1.45],[1.0,0]];
const recoil=(e,dt)=>{if(e.gn>(e.g1??e.gn)+1)e.fs_=0;e.g1=e.gn;e.fs_=(e.fs_??9)+dt;return spr(e,'pl_',e.hp<=0?0:e.fs_<1?key(e.fs_,KICK):key(e.ch||0,DRAW),50,.95,dt)};
export function draw(X,cx,put0){const{f,fx,dt,time,R}=cx,B=R.big,S=B.S.climber,ix=S.ix,o=n=>S.h.bones[ix[n]].o,c=Math.cos(X.yaw),s=Math.sin(X.yaw),out=[c,0,s],q=qmul(qlook(out,0),qaxis([0,0,1],-(X.rol||0))),P=add([X.o[0],X.y+(X.gy||0),X.o[2]],qrot(q,OF)),die=X.act==='die',pw=X.el,w3=v=>add(P,qrot(q,v)),lat=qrot(q,[1,0,0]);
 const fl=A=>Math.max(0,...A.map(e=>e.flash||0)),hot=die?Math.min(.9,X.t*.25):0,loc={},st={},brk=clamp(1-X.parts.filter(e=>e.hp>0).length/X.parts.length,0,1);
 // 息と、傷んだ時のがたつき。胸に対して腰が遅れてひねれる
 const wv=d=>{const a=time*1.3-d;return Math.sin(a+.45*Math.sin(a))},br=wv(0),tw=.05*Math.sin((X.step||0)*3.14159-.5)+.02*Math.sin(time*.9),eyes=X.g[0].map(e=>recoil(e,dt)),ek=eyes.reduce((a,b)=>Math.abs(b)>Math.abs(a)?b:a,0),cg=X.m==='chg'&&X.act==='core'?X.charge||0:0,pre=X.lt.find(b=>!b.on&&b.t>=b.d),lean=spr(X,'ln',die?0:.11*key(cg,DRAW)+.035*ek,13,.36,dt);loc.waist={q:qmul(qaxis([0,1,0],tw),qaxis([1,0,0],.03*br+lean))};loc.hip={q:qaxis([0,0,1],tw*1.4+(X.gr||0)*1.5)};
 // 頭は自機を追う(首の届く範囲まで)。溜めの間は前へ突き出す
 {const h=w3(o('head')),l=qrot(inv(q),norm(sub(f.p,h))),yw=clamp(Math.atan2(-l[0],-l[2]),-.5,.5),pt=clamp(Math.atan2(l[1],Math.hypot(l[0],l[2])),-.35,.4),e=X.g[0].some(e=>e.hp>0),k=1-Math.exp(-3*dt);X.hy=lerp(X.hy||0,e?yw:.15*Math.sin(time*.7),k);X.hp_=lerp(X.hp_||0,e?pt:-.28,k);loc.head={q:qmul(qaxis([0,1,0],X.hy),qaxis([1,0,0],X.hp_+.07*ek+.02*wv(.45)+.05*fl(X.g[0]))),s:HD,o:[0,.6*wv(.35),3.4*ek-3*cg]};
  const ch=Math.max(0,...X.g[0].map(e=>e.ch||0));st.head=[fl(X.g[0]),e?0:.8,e&&!die?pw[0]*(1+1.8*ch):0,0]}
 // 放電塔と砲。壊れた物は黒く焦げて垂れる
 X.g[1].forEach((e,i)=>{const n=e.q[1]>0?'coilR':'coilL',d=e.hp<=0;e.dr=lerp(e.dr||0,d?1:0,1-Math.exp(-2*dt));loc[n]={q:qmul(qaxis([0,0,1],(n==='coilR'?-1:1)*e.dr*.5),qaxis([1,0,0],-.7*e.dr+(1-e.dr)*(.03*wv(.75+i*.25)+spr(e,'cl_',pre?.24*key((pre.t-pre.d)/LW,[[0,0],[.45,1,-2.4],[1,1]]):0,15,.34,dt)+.10*(e.flash||0))))};st[n]=[e.flash||0,d?.92:0,d?0:pw[1]*(.8+.6*Math.random()),0]});
 X.g[2].forEach((e,i)=>{const n=e.q[1]>0?'gunR':'gunL',d=e.hp<=0,h=w3(o(n));e.dr=lerp(e.dr||0,d?1:0,1-Math.exp(-2*dt));if(d)loc[n]={q:qaxis([1,0,0],-1.0*e.dr)};else{const l=qrot(inv(q),norm(sub(f.p,h)));loc[n]={q:qmul(qaxis([0,1,0],clamp(Math.atan2(-l[0],-l[2]),-.9,.9)),qaxis([1,0,0],clamp(Math.atan2(l[1],Math.hypot(l[0],l[2])),-.9,.9))),o:[0,0,1.6*(e.flash||0)+4.6*recoil(e,dt)]}}st[n]=[e.flash||0,d?.92:0,d?0:pw[2]*(.4+2.4*(e.ch||0)),0]});
 // 手足: 肩と股から、塔をつかむ爪までを2つの関節で結ぶ
 for(const L of X.L||[]){const{e,u,i}=L,k=e>0?'R':'L',[a,b,h]=(u>0?['ua','fa','ha']:['ul','fl','fo']).map(n=>n+k),d0=[X.o[0]-L.p[0],0,X.o[2]-L.p[2]],dir=norm(d0),hl=(u>0?21:27)*LS,A=u>0?w3(o(a)):add(w3(o('hip')),qrot(qmul(q,qmul(loc.waist.q,loc.hip.q)),sub(o(a),o('hip')))),T=add(mad(L.p,dir,-hl),[0,u>0?-5:9,0]),r1=sub(o(b),o(a)),r2=sub(o(h),o(b)),L1=len(r1)*LS,L2=len(r2)*LS,E=elb(A,T,L1,L2,add(mul(lat,e*1.0),add(mul(out,.75),[0,u*.12,0]))),fwd=[0,0,-1],d1=sub(E,A),e1=mad(A,norm(d1),L1),d2=sub(T,e1);
  loc[a]={p:A,w:aim(r1,fwd,d1,out),s:LS};loc[b]={w:aim(r2,fwd,d2,out)};const H=mad(e1,norm(d2),L2);loc[h]={w:aim([0,-1,0],[0,0,-1],add(mul(dir,1),[0,u>0?-.25:-.35,0]),[0,1,0])};const am=die?0:.55+.45*Math.sin(time*2.2+i*1.57);for(const n of[a,b,h])st[n]=[fl(X.parts)*.12,hot*.8,am,0];
  if(L.hit){L.hit=0;if(dt>0){const w=mad(L.p,dir,12);fx.sparks(w,26,mul(dir,-1),52,[1,.62,.3],44);fx.dust?.(w,4,[.16,.15,.14],12)}}if(X.slip>0&&dt>0&&Math.random()<.8)fx.sparks(mad(L.p,dir,12),7,[0,1,0],70,[1,.66,.34],50)}
 // 炉: 絞りの羽根の奥が光り、開く時は芯がせり出す
 const op=X.go=lerp(X.go||0,X.act==='core'||die?1:0,Math.min(1,dt*2.2)),ch=X.m==='chg'?X.charge||0:0;st.body=[Math.max(fl(X.parts)*.12,(X.core.flash||0)*.4),hot,die?1.5*Math.random():.35+op*(1.6+2.2*ch),0];
 const W=B.pose('climber',P,q,1,loc);B.put('climber',W,1,[fl(X.parts)*.12,hot,die?0:.5,0],st);
 if(op>.03){const cp=X.core.p;put0('c_core',add(cp,qrot(q,[0,0,(1-op)*14])),q,(1.45+.05*Math.sin(time*7))*BS*(.4+.6*op),[1+(X.core.flash||0)*1.2,.5,die?1.4*Math.random():op*(.8+1.6*ch),1],'co')}}
