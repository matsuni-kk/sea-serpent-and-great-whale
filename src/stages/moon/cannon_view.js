// 巨砲ティコを動かして描く。Tripoで1体丸ごと作り部品に分けた立体(assets/boss/moon_cannon、組み方は tripo/moon/組み方.json)を、boss.js の動きに合わせて骨ごとに置く
// 立体: 前=-z 上=+y 1単位=1m。骨 base=脚の付く輪 tur=砲塔 el=砲架 brl=前後に滑る砲身 rU/rD=上下に開く砲身 pt0〜5=装甲 RM〜RB の t=もも s=すね
import{GUN,fwd}from'./boss.js';import{newMove,move,pose,HI}from'./cannon_move.js';import{rel}from'./debris.js';
import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook,qnorm}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],AX=[1,0,0],UP=[0,1,0],HOT=[1,.52,.18];
const N='moon_cannon',SEG=178;
const PET=[[3],[0],[4,5],[1,2]],LG=['RM','RF','LF','LM','LB','RB']; // 装甲4つと花びら6枚の組・脚の名前
const FT={RM:[-80.6,-57.2,11.1],RF:[-39.5,-57.2,-64.9],LF:[54.3,-57.2,-55.1],LM:[79.8,-57.2,44.8],LB:[27.3,-57.2,110.2],RB:[-49.3,-57.2,90.1]}; // 足の裏の中心
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
// 向きの作り方: z が d を向き、y がなるべく u を向く回転
export const bas=(d,u)=>{const z=norm(d),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return qnorm(q)};
const aim=(d0,d,u)=>qmul(bas(d,u),inv(bas(d0,UP))); // 元の向き d0 を d へ。目印は上
const knee=(a,b,A,B)=>{const d=sub(b,a),D=clamp(len(d),Math.abs(A-B)+1,A+B-.4),n=norm(d),c=(A*A-B*B+D*D)/(2*D),k=Math.sqrt(Math.max(0,A*A-c*c));return add(mad(a,n,c),mul(norm(sub(UP,mul(n,n[1]))),k))};
let V=null,ID=null;const m0=X=>X.core.p;
// ばね: 遅れて付いて来て、行き過ぎてから戻る
const spr=(k,x,w,z,dt)=>{const q=V.s[k]??=[x,0],n=Math.min(8,Math.ceil(dt/.012));for(let i=0;i<n;i++){const h=dt/n;q[1]+=((x-q[0])*w*w-2*z*w*q[1])*h;q[0]+=q[1]*h}return q[0]},hit=(k,v)=>{const q=V?.s[k];if(q)q[1]+=v};
export const cannonFx=e=>{if(!V)return;if(e.t==='cannon'||e.t==='loft'){V.jt=0;V.gas=e.t==='loft'?1.3:1}if(e.t==='seg'||e.t==='jam'||e.t==='bossdie')V.jt=0;if(e.t==='seg'||e.t==='jam'){V.brk={p:e.p.slice(),k:e.t==='seg'?1:.55};V.fire=e.t==='seg'?1.5:.8}};
// 道中の終わりから、火口の底で待っている姿を見せる。砲身は高く掲げ、近づくと下ろし、撃ち終えると脚を折って身を沈める(ボス戦の始まりで立ち上がる)
export function idleCannon(cx,put,ring){const f=cx.f,A=f.AC,y=f.a0+1.9;if(!ID||ID.f!==f)ID={f,p:[A[0],6,A[2]],yb:y,yv:0,ev:0,wk:0,lf:null,M:newMove(y,26),act:'idle',t:0,charge:0,core:{hp:1,max:1,on:false},arm:GUN.plate.map(()=>({hp:1,max:1,on:false,f:Z,p:Z}))};const L=cx.C.L;ID.el=lerp(.55,-.06,smooth(L-900,L-60,f.s));ID.yaw=y-1.1*(1-smooth(L-1300,L-250,f.s));ID.low=smooth(L-420,L-120,f.s);move(ID,Math.min(.05,cx.dt||0));drawCannon(ID,cx,put,ring)}
// 倒した後も、焼けた残骸はその場に残る
export const wreck=(cx,put,ring)=>{if(V?.X.act==='die'){/* 倒した後も、砲塔が落ち着くまで動き続ける */const X=V.X,d=Math.min(.05,cx.dt||0);if(d&&X.t<12){X.t+=d;move(X,d)}drawCannon(X,cx,put,ring)}};
// 砲塔に固定した点(砲塔の輪から)の、いまの場所
const wT=(W,v,M)=>{const w=W[M.ix.tur];return add(w.p,qrot(w.q,v))};
// 砂粒1つ。弱い重力でゆっくり弧を描く
const grit=(fx,p,v,s=1)=>fx.p(0,p,v,3.2+R_()*2.6,(.22+R_()*.42)*s,0,[.50,.495,.48],1.25);
// 打ち込みの砂柱: 外へ開く輪と、真ん中から高く上がる柱と、岩のかけら
function plume(cx,p,k){const fx=cx.fx;for(let i=0,n=Math.round(150*k);i<n;i++){const a=R_()*6.2832,o=R_()<.62,h=o?10+R_()*16:26+R_()*38,r=o?22+R_()*26:3+R_()*12,q=Math.sqrt(k);grit(fx,add(p,[Math.cos(a)*13,1,Math.sin(a)*13]),[Math.cos(a)*r*q,h*q,Math.sin(a)*r*q],.8+.4*k)}
 if(k>.6&&fx.deb.length<400)for(let i=0;i<7*k;i++){const a=R_()*6.2832,q=qnorm([S(),S(),S(),S()]),b=add(p,[Math.cos(a)*14,2,Math.sin(a)*14]);fx.deb.push({p:b,pp:b,q,pq:q,v:[Math.cos(a)*(12+R_()*16),24+R_()*26,Math.sin(a)*(12+R_()*16)],w:mul(sph(),2.2),s:1.0+R_()*1.9,mesh:R_()<.5?'dRock':'dRock2',t:0,L:5+R_()*2,tint:.55,hot:0})}}
export function drawCannon(X,cx,put,ring){const{f,fx,time,dt}=cx,B=cx.R.big,M=B.S[N];if(!M)return;const o=n=>M.h.bones[M.ix[n]].o,RG=o('tur'),gy=(x,z)=>cx.F.height(x,z)+3.5;
 const M_=X.M;if(!V||V.X!==X){const o=V?.X===ID&&X!==ID?V:null;V={s:o?.s||{},jt:9,gas:0,fly:{},n:M_.leg.map(g=>g.n),bn:0,X}}
 const die=X.act==='die',t=X.t,st=X.wk>0,cr=X.act==='core',ch=X.charge||0,F=fwd(X.yaw,0),rt=norm(cross(F,UP)),open=cr&&(X.op||X.m==='chg'||X.m==='beam'||st),live=X.arm.filter(e=>e.hp>0).length,lost=X===ID?0:clamp(5-Math.ceil(X.core.hp/SEG-.001),0,5),sh=v=>{if(dt>0&&!f.over)cx.cam&&(cx.cam.sh=Math.max(cx.cam.sh||0,v))};V.jt+=dt;pose(X);
 const D=die?M_.D:null,{qt,qb,qf,C}=M_,op=M_.op,rc=M_.rc,loc={},ss={},up=M_.up||0,wv=d=>Math.sin(time*3.6-d);
 // 足もと: 打ち込むと、砂と岩がゆっくり高く上がって長く落ちる。押されて滑ると、溝を掘って砂を飛ばす
 const foot=M_.leg.map((g,i)=>[g.x,gy(g.x,g.z)+g.h,g.z]);
 M_.leg.forEach((g,i)=>{if(g.n!==V.n[i]){V.n[i]=g.n;if(dt>0){plume(cx,sub(foot[i],[0,3,0]),.35+.75*g.k);if(g.k>.9)sh(.30)}}else if(g.sl>14&&dt>0&&R_()<.7)for(let k=0;k<5;k++)grit(fx,sub(foot[i],[S()*9,2,S()*9]),add(mul(F,-(12+R_()*26)*Math.sign(M_.fwv||1)*-1),[S()*14,14+R_()*26,S()*14]),.8)});
 loc.base={p:add(C,qrot(qb,sub(o('base'),RG))),w:qb};
 // 砲塔: 最後は輪から外れて浮き、傾いて落ちる
 const qT=D&&D.tx?qmul(qmul(qaxis(F,-D.tx*1.05),qaxis(rt,-D.tx*.55)),qf):qf,Ct=add(C,[0,up-(D?D.tx*8:0),0]);loc.tur={p:Ct,w:qT};
 loc.el={q:qaxis(AX,M_.el)};loc.brl={o:[0,0,rc]};
 if(D&&D.ba>0){// 砲身の付け根が折れて垂れる。付け根の片側だけがつながって、ねじれる
  loc.el={q:qmul(qaxis([0,1,0],-.22*sat(D.ba*2)),qmul(qaxis(AX,M_.el-D.ba),qaxis([0,0,1],.35*sat(D.ba*1.7)))),o:[0,-7*sat(D.ba*2),-9*sat(D.ba*2)]};if(D.bn!==V.bn){V.bn=D.bn;if(dt>0){sh(D.bn<2?.75:.3);V.dig=1}}}
 loc.rU={q:qaxis(AX,.115*op+.010*lost*Math.sin(time*11)*(st?1:0))};loc.rD={q:qaxis(AX,-.115*op-.014*lost-(D?.10*sat(D.ba):0))};
 // 脚: 輪に付いたももと、地面をつかんだ足を、膝でつなぐ。折れた脚は膝が外へ落ちる
 LG.forEach((n,i)=>{const a=add(C,qrot(qb,sub(o(n+'t'),RG))),r1=sub(o(n+'s'),o(n+'t')),r2=sub(FT[n],o(n+'s')),L1=len(r1),L2=len(r2);let g=foot[i];const b=D?.leg[i]||0;if(b){const h=norm([g[0]-a[0],0,g[2]-a[2]]);g=add(g,mul(h,26*b))}const u=sub(g,a),mx=L1+L2-1;if(len(u)>mx)g=add(a,mul(u,mx/len(u)));let k=knee(a,g,L1,L2);if(b)k=add(k,[0,-9*b,0]);loc[n+'t']={p:a,w:aim(r1,sub(k,a),UP)};loc[n+'s']={p:k,w:aim(r2,sub(g,k),UP)}});
 // 装甲: 狙える側は外へ開いて中身を見せる。撃たれるとばたつき、撃つと遅れて鳴る。壊れると外れて低い重力で飛び、砂に刺さる
 // 熱: 割れ目の奥だけが赤く残る強さまで。これより上げると、面のまだらが全部橙に光って溶岩に見える
 // 焦げ: 途中の値も同じ理由で使わない。弾薬庫が破裂した瞬間に、砲塔と砲架だけを一気に焦がす。砲身と脚は地の金属のまま残し、倒れた形を読ませる
 const heat=die?.055*sat(t/2)*(t<2.7?1:.45+.55*Math.exp(-(t-2.7)*.5)):0,burn=die&&t>2.72?.99:0;

 PET.forEach((A,i)=>{const e=X.arm[i];for(const k of A){const n='pt'+k,v=sub(o(n),RG),d=norm([v[0],0,v[2]]);if(V.jt>=.05+k*.03&&V.jt-dt<.05+k*.03)hit(n,1.5);if(e.flash>.9&&V['f'+i]<=.9)hit(n,1.1);
   if(e.hp>0){loc[n]={q:qaxis(cross(UP,d),Math.max(-.02,spr(n,(e.on?.30:X.act==='in'?.10*smooth(1.2,1.8,t):.015)+.26*M_.vt+.012*wv(.5+k*.5),7.5,.26,dt)))};ss[n]=[(e.flash||0)*.8,0,1,(1-e.hp/e.max)*.16]}
   else{let q=V.fly[k];if(!q){const w=add(C,qrot(qf,v)),D=qrot(qf,d);q=V.fly[k]={c:add(w,qrot(qf,[0,19,0])),v:add(mul(D,26+R_()*14),[S()*6,20+R_()*12,S()*6]),q:qf,ax:norm(sph()),w:1.3+R_()*1.4}}if(dt>0&&!q.z){q.v[1]-=11*dt;q.c=mad(q.c,q.v,dt);q.q=qnorm(qmul(qaxis(q.ax,q.w*dt),q.q));const h=cx.F.height(q.c[0],q.c[2])+5;if(q.c[1]<h){q.c[1]=h;fx.sand([q.c[0],h-4,q.c[2]],.9);if(q.v[1]>-9)q.z=1;q.v=[q.v[0]*.45,-q.v[1]*.28,q.v[2]*.45];q.w*=.45}if(R_()<.4)fx.p(0,q.c,mul(sph(),9),.8,.14,0,HOT,14)}
    loc[n]={p:sub(q.c,qrot(q.q,[0,19,0])),w:q.q};ss[n]=[0,.99,0,q.z?0:.05]}}V['f'+i]=e.flash||0;
  if(e.hp<=0&&!(die&&t>2.7)){if(dt>0&&R_()<.3)fx.sparks(add(e.p,mul(sph(),9)),4,e.f,46,HOT,30);const w=.7+.3*Math.sin(time*23+i*2);fx.p(8,mad(e.p,e.f,-6),Z,.03,9,0,[1,.36,.10],1.6*w);fx.beamLight(mad(e.p,e.f,8),mul([1700,620,160],w),60)}});
 const hr=Math.max(heat,X.core.on?.03+.12*ch:0,st?.07+.04*Math.sin(time*9):0,.17*Math.exp(-M_.fire*1.8)*(M_.fire<8?1:0),.008*lost);ss.rU=ss.rD=[(X.core.flash||0)*.6,0,1,hr];ss.el=[(X.core.flash||0)*.3,burn,1,hr*.5];if(die)ss.tur=[0,burn,1,heat*1.5];
 const W=B.pose(N,X.p,qb,1,loc);B.put(N,W,1,[0,0,1,heat*.6],ss);
 // 薬室が開くと、溜まった熱い気体が左右へまっすぐ噴き出す
 if(V.gas>0&&M_.vt>.35&&dt>0&&!die){V.gas-=dt*1.6;for(const e of[-1,1])for(let k=0;k<3;k++){const q=wT(W,[1+e*36,38+S()*10,2+S()*18],M),d=norm(add(mul(rt,e),[S()*.22,.12+S()*.2,S()*.22]));fx.p(8,q,mul(d,150+R_()*110),.22+R_()*.16,5+R_()*4,1.6,[1,.62,.34],1.5*V.gas+.3);if(k===0)fx.p(0,q,mul(d,60+R_()*90),1.0+R_(),.22,0,[.9,.8,.7],5)}}
 // 砲身の間の光: 開いている間、根元から砲口へ向けて順に光が走る。溜めるほど強い
 const wb=W[M.ix.brl],G=p=>add(wb.p,qrot(wb.q,sub(p,o('brl')))),wt=W[M.ix.tur];
 if(!die&&op>.12&&(open||X.aim)){const g=X.aim&&!open?.4:.35+1.2*ch;for(let i=0;i<6;i++){const u=.5+.5*Math.sin(time*(9+8*ch)-i*1.1);fx.p(8,G([2.1,24.2,-58-i*13]),Z,.03,(3+4*ch+i*.5)*(.6+op*.5),0,[1,.42,.12],g*(.8+3*u*u))}fx.beamLight(G([2,40,-90]),mul([3600,1300,340],g),120)}
 if(!die){fx.p(8,add(wt.p,qrot(wt.q,sub([-2.4,63,27.1],RG))),Z,.03,X===ID?16:7,0,[1,.22,.14],2.2*(Math.sin(time*5)>0?1:.15));for(const e of[-1,1])fx.p(8,add(wt.p,qrot(wt.q,sub([1+e*17,15,-43],RG))),Z,.03,4.5,0,[1,.86,.62],2.4)}
 // 砲口の節が吹き飛んだ時: 割れた環の破片が前と横へ散り、低い重力で長く飛ぶ。根元に火が残り、だんだん消える
 if(V.brk&&dt>0){const{p,k}=V.brk,u=X.core.f;V.brk=null;for(let i=0;i<Math.round(22*k)&&fx.deb.length<500;i++){const d=sph(),q=qnorm([S(),S(),S(),S()]),b=mad(p,d,8);fx.deb.push({p:b,pp:b,q,pq:q,v:add(mul(u,14+R_()*46),add(mul(d,44),[0,10+R_()*22,0])),w:mul(sph(),5),s:1.6+R_()*R_()*4.6,mesh:R_()<.6?'dPlate':'dBar',t:0,L:3.4+R_()*2,tint:.8,hot:i<9*k?.7+R_()*.6:0})}
  for(let i=0;i<5;i++)fx.sparks(p,Math.round(26*k),add(mul(u,.5),sph()),120,HOT,60);fx.p(8,p,Z,.16,70*k,0,[1,.72,.40],5);fx.beamLight(p,mul([30000,14000,5200],k),220)}
 if(V.fire>0&&!die){if(dt>0){V.fire-=dt;for(let i=0;i<3;i++)fx.p(1,add(m0(X),mul(sph(),7)),add(mul(X.core.f,18),[S()*7,9+R_()*12,S()*7]),.35+R_()*.35,5+R_()*4,1.4,[1,.55,.22],2.6*sat(V.fire))}fx.p(8,m0(X),Z,.03,16,0,[1,.42,.12],2.4*sat(V.fire));fx.beamLight(m0(X),mul([5200,2000,560],sat(V.fire)),120)}
 if(lost&&!die&&dt>0&&R_()<.10*lost)fx.sparks(G([2+S()*9,24+S()*10,-50-R_()*75]),5,sph(),40,HOT,28);
 const m=X.core.p;if(cr&&X.core.on){fx.p(8,m,Z,.03,10+20*ch,0,[1,.42,.12],2+6*ch);fx.beamLight(mad(m,X.core.f,10),[6000*(.3+ch),2300*(.3+ch),600],140);const u=norm(cross(X.core.f,UP)),v=cross(u,X.core.f);ring(fx,m,u,v,20-3*ch,.6,[1,.62,.25],3);if(dt>0)for(let i=0;i<4*ch;i++){const d=norm(sph());fx.p(0,add(m,mul(d,60)),mul(d,-110),.5,.16,0,HOT,30)}}
 if(die&&dt>0){const j=wT(W,[S()*14,34+S()*10,-30],M);if(t>.4&&t<4.5&&R_()<.55)fx.sparks(j,6,add(F,[S()*.6,.5,S()*.6]),60,HOT,34);if(t>.4){fx.p(8,j,Z,.03,13,0,[1,.34,.08],1.5*Math.exp(-(t-.4)*.45)*(.7+.3*Math.sin(time*31)));fx.beamLight(j,mul([5200,1900,480],Math.exp(-(t-.4)*.5)),110)}
  if(V.dig){V.dig=0;const p=G([0,20,-150]);p[1]=gy(p[0],p[2])-3;plume(cx,p,1.5)}if(D.th&&D.th!==V.th){V.th=D.th;sh(.7);for(const a of[0,2.1,4.2])plume(cx,[C[0]+Math.cos(a)*44,gy(C[0]+Math.cos(a)*44,C[2]+Math.sin(a)*44)-3,C[2]+Math.sin(a)*44],1)}
  D.leg.forEach((b,i)=>{if(b>.55&&!(V.lg??={})[i]){V.lg[i]=1;sh(.45);plume(cx,sub(foot[i],[0,3,0]),1)}})}
 if(X.aim){const a=f.g_.Z.find(z=>z.shot);if(a){const p=rel(f,[0,a.l,a.v]);fx.strip([m,p],()=>.25,[1,.12,.2],()=>1.5+2*sat(a.t/a.T),20,.3)}}}
