// 巨砲ティコを動かして描く。Tripoで1体丸ごと作り部品に分けた立体(assets/boss/moon_cannon、組み方は tripo/moon/組み方.json)を、boss.js の動きに合わせて骨ごとに置く
// 立体: 前=-z 上=+y 1単位=1m。骨 base=脚の付く輪 tur=砲塔 el=砲架 brl=前後に滑る砲身 rU/rD=上下に開く砲身 pt0〜5=装甲 RM〜RB の t=もも s=すね
import{GUN,fwd}from'./boss.js';import{rel}from'./debris.js';
import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook,qnorm}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],AX=[1,0,0],UP=[0,1,0],HOT=[1,.52,.18];
const N='moon_cannon',SEG=178,HI=57; // HI=砲塔の輪の、X.p からの高さ
const PET=[[3],[0],[4,5],[1,2]],LG=['RM','RF','LF','LM','LB','RB'],ORD=[0,3,1,4,2,5]; // 装甲4つと花びら6枚の組・脚の名前・踏み替える順
const FT={RM:[-80.6,-57.2,11.1],RF:[-39.5,-57.2,-64.9],LF:[54.3,-57.2,-55.1],LM:[79.8,-57.2,44.8],LB:[27.3,-57.2,110.2],RB:[-49.3,-57.2,90.1]}; // 足の裏の中心
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
// 向きの作り方: z が d を向き、y がなるべく u を向く回転
export const bas=(d,u)=>{const z=norm(d),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return qnorm(q)};
const aim=(d0,d,u)=>qmul(bas(d,u),inv(bas(d0,UP))); // 元の向き d0 を d へ。目印は上
const knee=(a,b,A,B)=>{const d=sub(b,a),D=clamp(len(d),Math.abs(A-B)+1,A+B-.4),n=norm(d),c=(A*A-B*B+D*D)/(2*D),k=Math.sqrt(Math.max(0,A*A-c*c));return add(mad(a,n,c),mul(norm(sub(UP,mul(n,n[1]))),k))};
let V=null,ID=null;
// ばね: 遅れて付いて来て、行き過ぎてから戻る
const spr=(k,x,w,z,dt)=>{const q=V.s[k]??=[x,0],n=Math.min(8,Math.ceil(dt/.012));for(let i=0;i<n;i++){const h=dt/n;q[1]+=((x-q[0])*w*w-2*z*w*q[1])*h;q[0]+=q[1]*h}return q[0]},hit=(k,v)=>{const q=V?.s[k];if(q)q[1]+=v};
export const cannonFx=e=>{if(!V)return;if(e.t==='cannon'||e.t==='loft'){V.fire=0;V.jt=0;hit('bk',46);hit('pt',.40);hit('y',-24);hit('rc',150);hit('op',7)}
 if(e.t==='seg'||e.t==='jam'){hit('bk',52);hit('pt',-.55);hit('y',-30);hit('op',-6);V.jt=0}if(e.t==='rage')hit('y',16)};
// 道中の終わりから、火口の底で待っている姿を見せる。砲身は高く掲げ、近づくと下ろし、撃ち終えると脚を折って身を沈める(ボス戦の始まりで立ち上がる)
export function idleCannon(cx,put,ring){const f=cx.f,A=f.AC,y=f.a0+1.9;if(!ID||ID.f!==f)ID={f,p:[A[0],6,A[2]],yb:y,yv:0,rc:0,act:'idle',t:0,charge:0,core:{hp:1,max:1,on:false},arm:GUN.plate.map(()=>({hp:1,max:1,on:false,f:Z,p:Z}))};const L=cx.C.L;ID.el=lerp(.55,-.06,smooth(L-900,L-60,f.s));ID.yaw=y-1.1*(1-smooth(L-1300,L-250,f.s));ID.low=smooth(L-290,L-80,f.s);drawCannon(ID,cx,put,ring)}
// 倒した後も、焼けた残骸はその場に残る
export const wreck=(cx,put,ring)=>{if(V?.X.act==='die')drawCannon(V.X,cx,put,ring)};
export function drawCannon(X,cx,put,ring){const{f,fx,time,dt}=cx,B=cx.R.big,M=B.S[N];if(!M)return;const o=n=>M.h.bones[M.ix[n]].o,RG=o('tur'),gy=(x,z)=>cx.F.height(x,z)+3.5;
 if(!V||V.X!==X){const keep=V&&V.X===ID&&X!==ID;if(!keep){const q=qlook(fwd(X.yb,0),0);V={s:{},fire:9,jt:9,gt:1.2,gi:0,fly:{},ft:LG.map(n=>{const r=qrot(q,sub(FT[n],RG)),p=[X.p[0]+r[0],0,X.p[2]+r[2]];p[1]=gy(p[0],p[2]);return{r:p,p,a:1}})}}V.X=X}
 const die=X.act==='die',t=X.t,st=X.wk>0,cr=X.act==='core',ch=X.charge||0,F=fwd(X.yaw,0),rt=norm(cross(F,UP)),open=cr&&(X.op||X.m==='chg'||X.m==='beam'||st),live=X.arm.filter(e=>e.hp>0).length,lost=X===ID?0:clamp(5-Math.ceil(X.core.hp/SEG-.001),0,5);V.fire+=dt;V.jt+=dt;
 // 胴: 沈んで溜め、立ち上がって行き過ぎる。撃つと後ろへ押されて前が浮き、脚が受け止める
 const low=die?34*smooth(1.0,3.3,t)*(t>3.4?1.08:1):X===ID?15*X.low:X.act==='in'?(t<.45?19:0):st?4:cr&&X.m==='chg'?1+3*ch:0,y=spr('y',-low,die?3.4:X.act==='in'?4.0:5,die?.6:.34,dt),bk=spr('bk',0,3.6,.42,dt),wv=d=>Math.sin(time*3.6-d);
 let sl=null;if(dt>0){if((V.gt-=dt)<=0&&(X.act==='arm'||cr)&&!st&&X.m!=='chg'&&X.m!=='beam'&&!X.aim){V.gt=1.5;const g=V.ft[ORD[V.gi++%6]];g.a=0;g.o=g.p;const p=add(g.r,[S()*7,0,S()*7]);p[1]=gy(p[0],p[2]);g.e=p}
  for(const g of V.ft)if(g.a<1){g.a=Math.min(1,g.a+dt/.95);const u=g.a,k=smooth(.12,.86,u);g.p=add(add(mul(g.o,1-k),mul(g.e,k)),[0,13*(u<.72?Math.sin(1.5708*u/.72):Math.cos(1.5708*(u-.72)/.28)),0]);if(u>=1){g.p=g.e;fx.sand(sub(g.p,[0,3,0]),.7);hit('y',-7)}else sl=norm(sub(g.r,X.p))}}
 const shk=die&&t<3.5?.010*sat(t)*Math.sin(time*47):0,pit=spr('pt',(die?-.10*smooth(1.2,3.2,t):st?-.045:cr&&X.m==='chg'?-.03*ch:0)+.004*wv(0),3.9,.30,dt)+shk,rol=spr('rl',(die?.15*smooth(1.6,3.3,t):0)-X.yv*.10,3.2,.36,dt),lx=spr('lx',sl?-.02*sl[0]:0,4,.6,dt),lz=spr('lz',sl?-.02*sl[2]:0,4,.6,dt);
 const qt=qmul(qmul(qaxis(rt,pit),qaxis(F,rol)),qnorm([lz,0,-lx,1])),qb=qmul(qt,qlook(fwd(X.yb,0),0)),qf=qmul(qt,qlook(F,0)),C=[X.p[0]-F[0]*bk,X.p[1]+HI+y+.6*wv(0),X.p[2]-F[2]*bk],lift=X.lift||0;
 const op=spr('op',die?1.3:open?1:X.aim?.22:X.act==='open'?.5*smooth(.8,2.4,t):0,st?7:open?8:5,.38,dt),rc=spr('rc',0,8.5,.62,dt),loc={},ss={};
 loc.base={p:add(C,qrot(qb,sub(o('base'),RG))),w:qb};loc.tur={p:add(C,[0,lift,0]),w:lift||die&&t>3.4?qmul(qaxis(F,.12*smooth(3.4,4.6,t)),qf):qf};
 loc.el={q:qaxis(AX,X.el+.05*Math.exp(-V.fire*3)*Math.sin(V.fire*9)+.004*wv(.6))};loc.brl={o:[0,0,clamp(rc,-3,15)]};loc.rU={q:qaxis(AX,.105*op+.010*lost*Math.sin(time*11)*(st?1:0))};loc.rD={q:qaxis(AX,-.105*op-.014*lost)};
 // 脚: 輪に付いたももと、地面をつかんだ足を、膝でつなぐ
 LG.forEach((n,i)=>{const a=add(C,qrot(qb,sub(o(n+'t'),RG))),r1=sub(o(n+'s'),o(n+'t')),r2=sub(FT[n],o(n+'s')),L1=len(r1),L2=len(r2),g=V.ft[i].p,k=knee(a,g,L1,L2);loc[n+'t']={p:a,w:aim(r1,sub(k,a),UP)};loc[n+'s']={p:k,w:aim(r2,sub(g,k),UP)}});
 // 装甲: 狙える側は外へ開いて中身を見せる。撃たれるとばたつき、撃つと遅れて鳴る。壊れると外れて低い重力で飛び、砂に刺さる
 const heat=die?(t<3.4?.5*sat(t/3):.4*Math.exp(-(t-3.4)*.3)):0,burn=die&&t>=3.4?.985:0,rb=die&&t>1.5?.985:0; // 焦げは .98 以下だと暗い面が全部橙に光る(溶岩に見える)ので、途中の値は使わず、爆発に合わせて一気に焦がす

 PET.forEach((A,i)=>{const e=X.arm[i];for(const k of A){const n='pt'+k,v=sub(o(n),RG),d=norm([v[0],0,v[2]]);if(V.jt>=.05+k*.03&&V.jt-dt<.05+k*.03)hit(n,1.5);if(e.flash>.9&&V['f'+i]<=.9)hit(n,1.1);
   if(e.hp>0){loc[n]={q:qaxis(cross(UP,d),Math.max(-.02,spr(n,(e.on?.34:X.act==='in'?.10:.015)+.012*wv(.5+k*.5),6.5,.26,dt)))};ss[n]=[(e.flash||0)*.8,0,1,(1-e.hp/e.max)*.16]}
   else{let q=V.fly[k];if(!q){const w=add(C,qrot(qf,v)),D=qrot(qf,d);q=V.fly[k]={c:add(w,qrot(qf,[0,19,0])),v:add(mul(D,26+R_()*14),[S()*6,20+R_()*12,S()*6]),q:qf,ax:norm(sph()),w:1.3+R_()*1.4}}if(dt>0&&!q.z){q.v[1]-=11*dt;q.c=mad(q.c,q.v,dt);q.q=qnorm(qmul(qaxis(q.ax,q.w*dt),q.q));const h=cx.F.height(q.c[0],q.c[2])+5;if(q.c[1]<h){q.c[1]=h;fx.sand([q.c[0],h-4,q.c[2]],.9);if(q.v[1]>-9)q.z=1;q.v=[q.v[0]*.45,-q.v[1]*.28,q.v[2]*.45];q.w*=.45}if(R_()<.4)fx.p(0,q.c,mul(sph(),9),.8,.14,0,HOT,14)}
    loc[n]={p:sub(q.c,qrot(q.q,[0,19,0])),w:q.q};ss[n]=[0,.99,0,q.z?0:.3]}}V['f'+i]=e.flash||0;
  if(e.hp<=0&&!(die&&t>3.4)){if(dt>0&&R_()<.3)fx.sparks(add(e.p,mul(sph(),9)),4,e.f,46,HOT,30);const w=.7+.3*Math.sin(time*23+i*2);fx.p(8,mad(e.p,e.f,-6),Z,.03,9,0,[1,.36,.10],1.6*w);fx.beamLight(mad(e.p,e.f,8),mul([1700,620,160],w),60)}});
 const hr=Math.max(heat,X.core.on?.10+.55*ch:0,st?.24+.14*Math.sin(time*9):0,.6*Math.exp(-V.fire*1.6),.03*lost);ss.rU=ss.rD=[(X.core.flash||0)*.6,Math.max(rb,burn),1,hr];ss.el=[(X.core.flash||0)*.3,burn,1,hr*.5];
 const W=B.pose(N,X.p,qb,1,loc);B.put(N,W,1,[0,burn,1,heat*.8],ss);
 // 砲身の間の光: 開いている間、根元から砲口へ向けて順に光が走る。溜めるほど強い
 const wb=W[M.ix.brl],G=p=>add(wb.p,qrot(wb.q,sub(p,o('brl')))),wt=W[M.ix.tur];
 if(!die&&op>.12&&(open||X.aim)){const g=X.aim&&!open?.4:.35+1.2*ch;for(let i=0;i<6;i++){const u=.5+.5*Math.sin(time*(9+8*ch)-i*1.1);fx.p(8,G([2.1,24.2,-58-i*13]),Z,.03,(3+4*ch+i*.5)*(.6+op*.5),0,[1,.42,.12],g*(.8+3*u*u))}fx.beamLight(G([2,40,-90]),mul([3600,1300,340],g),120)}
 if(!die){fx.p(8,add(wt.p,qrot(wt.q,sub([-2.4,63,27.1],RG))),Z,.03,X===ID?16:7,0,[1,.22,.14],2.2*(Math.sin(time*5)>0?1:.15));for(const e of[-1,1])fx.p(8,add(wt.p,qrot(wt.q,sub([1+e*17,15,-43],RG))),Z,.03,4.5,0,[1,.86,.62],2.4)}
 if(lost&&!die&&dt>0&&R_()<.10*lost)fx.sparks(G([2+S()*9,24+S()*10,-50-R_()*75]),5,sph(),40,HOT,28);
 const m=X.core.p;if(cr&&X.core.on){fx.p(8,m,Z,.03,10+20*ch,0,[1,.42,.12],2+6*ch);fx.beamLight(mad(m,X.core.f,10),[6000*(.3+ch),2300*(.3+ch),600],140);const u=norm(cross(X.core.f,UP)),v=cross(u,X.core.f);ring(fx,m,u,v,20-3*ch,.6,[1,.62,.25],3);if(dt>0)for(let i=0;i<4*ch;i++){const d=norm(sph());fx.p(0,add(m,mul(d,60)),mul(d,-110),.5,.16,0,HOT,30)}}
 if(X.act==='in'&&t>.4&&t<1.3&&dt>0&&R_()<.5){const g=V.ft[R_()*6|0].p;fx.sand(sub(g,[0,3,0]),.5)}
 if(die&&dt>0&&t<3.4&&R_()<.5)fx.sparks(add(C,[S()*50,S()*30,S()*50]),6,sph(),60,HOT,34);
 if(X.aim){const a=f.g_.Z.find(z=>z.shot);if(a){const p=rel(f,[0,a.l,a.v]);fx.strip([m,p],()=>.25,[1,.12,.2],()=>1.5+2*sat(a.t/a.T),20,.3)}}}
