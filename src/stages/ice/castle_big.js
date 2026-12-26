// 鏡の城の体。Tripoで1つ丸ごと作って部品に分けた立体(assets/boss/ice_castle と ice_mirror)を骨で動かす。遊びの判定は castle.js のまま、ここは絵だけ
// 立体の座標は 前(門)=-z、上=+y、1単位=1m、原点は城の中心軸と土台の底。閉じた城が湖からせり上がり、上半分が冠になって浮き、間に心臓が見える
import{add,sub,mul,mad,dot,cross,norm,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook,qslerp}from'../../math.js';import{LAKE}from'./plan.js';import{petal,spr,tip}from'./castle_move.js';
const UP=[0,1,0],Z=[0,0,0],TAU=6.2831853,ry=a=>qaxis(UP,a),rx=a=>qaxis([1,0,0],a),rz=a=>qaxis([0,0,1],a),wrap=d=>d-Math.round(d/TAU)*TAU,R_=Math.random,S=()=>R_()*2-1;
// GATE=心臓から門まで
const GATE=31,KA=[90,32,-28,-93,-152,155].map(a=>a*Math.PI/180),SP=['s0','s1','s2','s3','s4','s5'];
const snow=(fx,c,r,n,k=1)=>{for(let i=0;i<n;i++){const a=R_()*TAU,d=[Math.cos(a),0,Math.sin(a)];fx.p(2,add(mad(c,d,r+S()*5),[0,R_()*4,0]),add(mul(d,(10+R_()*26)*k),[0,(5+R_()*16)*k,0]),.9+R_()*.9,(5+R_()*7)*k,1.8,[1.5,1.7,2.0],.15)}};
export const body=(X,R)=>!!R.big?.has('ice_castle');
// 砕けた氷を1か所から飛ばす
const chips=(fx,p,d,n,v=1)=>{for(let i=0;i<n;i++)fx.p(0,add(p,[S()*5,S()*5,S()*5]),add(mul(d,(20+R_()*60)*v),[S()*34*v,(6+R_()*30)*v,S()*34*v]),.5+R_()*.8,.12+R_()*.2,0,i%4?[.62,.82,1]:[1,.62,.28],i%4?7:14)};
// 動きの出来事(castle_move の note)を、雪煙と氷の粒にする
const burst=(M,p,d,v,k=1,c=0)=>{(M.db||=[]).push({p:p.slice(),d,v,k,c,t:0,id:M.di=(M.di||0)+1});if(M.db.length>8)M.db.shift()};
// 割れて飛ぶ氷。c=1 は尖塔と同じ結晶の塊8本、c=0 は鏡の板11枚を1組にして放る。湖へ落ちた所で雪を上げる。カメラの目の前では縮めて、画面をふさがない
const h1=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return(x-Math.floor(x))*2-1},ROCK=[...SP,'peak','peaks'],HIDE=['base','bed','furn','crown','und','gate','k0','k1','k2','k3','k4','k5','heart','belt'];
const slabs=(B,fx,M,dt,cam)=>{if(!M.db)return;M.db=M.db.filter(b=>(b.t+=dt)<4.2);for(const b of M.db){const u=b.t,far=(1-Math.exp(-.55*u))/.55,N=b.c?ROCK:null,loc=b.c?{}:{frame:{s:.001}},one=b.c?1:1000;if(b.c)for(const n of HIDE)loc[n]={p:[b.p[0],-3000,b.p[2]],s:n==='base'||n==='crown'?1:.001};
 for(let j=0,n=N?8:11;j<n;j++){const a=h1(b.id,j),e=h1(b.id+7,j),h=h1(b.id+13,j),v=b.v*(.65+.45*Math.abs(e)),d=add(b.d,[a*.75,.42+.42*Math.abs(h),e*.75]),p=add(b.p,[d[0]*v*far+a*9,d[1]*v*far-21*u*u+h*6,d[2]*v*far+e*9]),wet=p[1]<LAKE+1;if(wet&&dt>0&&!(b.w||={})[j]){b.w[j]=1;if(b.c||j%2)snow(fx,[p[0],LAKE,p[2]],3,b.c?5:3,.6)}
  const nr=cam?smooth(22,70,Math.hypot(...sub(p,cam.p))):1,sz=b.k*(.7+.6*Math.abs(h))*(N?(j>5?.55:1):1);loc[N?N[j]:'g'+j]={p,w:qmul(qaxis(norm([a,e*.6+.2,h]),u*(1.6+2.4*Math.abs(a))+a*3),ry(e*3)),s:Math.max(1e-6,wet?0:one*sz*sat(u*12)*nr)}}
 const k=b.c?'ice_castle':'ice_mirror';B.put(k,B.pose(k,b.p,[0,0,0,1],1,loc),1,b.c?[.05,0,.25,.10]:[.06,0,.08,0],{},'d'+b.id)}};
const spray=(fx,M,c)=>{for(const e of M.q){const k=e.k,p=e.p;if(k==='grind')snow(fx,c,86,16,.9);else if(k==='seat')snow(fx,c,86,26,1.3);else if(k==='lock')for(let i=0;i<24;i++){const a=R_()*TAU,d=[Math.cos(a),0,Math.sin(a)];fx.p(0,add(mad(p,d,60),[0,-4,0]),add(mul(d,14+R_()*24),[0,-8*R_(),0]),.4+R_()*.5,.12+R_()*.12,0,[.70,.88,1],9)}
  else if(k==='shot'){const d=norm(add(mul(M.F,1),[0,.05,0]));chips(fx,p,d,26,1.3);fx.p(8,p,mul(d,8),.12,20,2,[1,.30,.50],7);snow(fx,c,86,10,.8)}else if(k==='blast'){snow(fx,c,88,44,1.9);chips(fx,add(c,[0,60,0]),M.F,30,1.6)}
  else if(k==='crack'){if(M.d0)for(const s of[-1,1])burst(M,add(add(p,[0,64,0]),add(mul(M.S,s*40),mul(M.F,34))),add(mul(M.S,s*.8),mul(M.F,.5)),62,s>0?.26:1.1,s>0?1:0);for(let i=0;i<6;i++)chips(fx,add(c,[M.S[0]*(i-2.5)*22,64+R_()*30,M.S[2]*(i-2.5)*22]),UP,9,1)}else if(k==='hinge'||k==='snap'){chips(fx,p,UP,k==='snap'?26:10,1.1);if(k==='snap'){const d=norm([p[0]-c[0],0,p[2]-c[2]]);snow(fx,p,3,9,.8);burst(M,p,mul(d,.5),46,e.n===2?.30:1,e.n===2?1:0)}}else if(k==='splash')snow(fx,p,6+4*e.n,16*e.n,1.1+.25*e.n);
  else if(k==='impact'){for(let i=0;i<90;i++){const a=R_()*TAU,d=[Math.cos(a),0,Math.sin(a)];fx.p(0,add(mad(p,d,62),[0,S()*4,0]),add(mul(d,40+R_()*90),[0,10+R_()*40,0]),.6+R_()*.9,.16+R_()*.24,0,i%4?[.70,.88,1]:[1,.6,.25],10)}snow(fx,c,90,64,2.3);for(const s of[-1,1]){burst(M,add(add(p,mul(M.S,s*52)),mul(M.F,46)),add(mul(M.S,s*.55),mul(M.F,.8)),88,.42,1);burst(M,add(p,mul(M.S,s*74)),mul(M.S,s),70,1.2)}}}M.q.length=0};
export function castle(cx,X,beat){const{f,fx,time}=cx,dt=cx.dt||0,B=cx.R.big,H=X.heart,M=X.M;if(!M?.cp)return;const hp=H.hp/H.max,t=X.t,IN=X.act==='in',die=X.act==='die',T=IN?t:99,D=die?t:0,c=[X.p[0],LAKE,X.p[2]],fl=H.flash||0,loc={},st={},ch=X.m==='chg'&&!die?X.charge||0:0,bp=M.bp,bw=M.bq,F=M.F;
 if(dt>0){spray(fx,M,c);if(T<2.2)snow(fx,c,86*smooth(0,.5,T),T<.5?2:5,T<.5?.7:1.2);if(M.rel>0&&M.rel<1.28)snow(fx,c,88,3,.7);if(die&&M.hit&&D<6.2)snow(fx,c,88,4,1.3)}
 loc.crown={p:M.cp,w:M.cq};
 for(let i=0;i<6;i++){const n=SP[i],x=M['x'+i];if(x){loc[n]={p:x.p,w:x.q,s:x.p[1]<-60?.001:1};continue}const g=IN&&T<2.5?0:1,e=petal(i,M['t'+i]||0,M['s'+i]||0);loc[n]={o:e.o,q:e.q,s:g?(M['z'+i]||1):.97}}
 // てっぺん: 登場の最後に突き出る。倒すと、城壁へ当たった時に折れて倒れる
 const z=X.z_||(X.z_={}),pk=spr(z,'pk',T>2.95?1:0,12,.36,dt),pj=spr(z,'pj',T>3.1?1:0,12,.32,dt);loc.peaks={o:[0,-26*(1-pk)-3*ch,0]};loc.peak={o:[0,-44*(1-pj)-5*ch,0]};
 if(M.pk){const l=[0,70,0],p=add(M.cp,qrot(M.cq,l)),s=mul(M.S,-(M.dir||1)),ax=[s[2],0,-s[0]],u=M.pf||0;loc.peak={p:add(add(p,mul(s,26*u)),[0,-24*u*u,0]),w:qmul(qaxis(norm(ax),M.pk),M.cq)}}
 // 心臓と、それを囲む輪
 const op=M.op||0,ho=IN?smooth(2.6,3.2,T):1,hs=(1+.05*beat+fl*.08+.14*sat(op)+.10*ch)*(1+.26*smooth(0,3.4,D)+(die?.05*Math.sin(D*38)*sat(D/2):0))*ho*(1-smooth(3.55,3.78,D));
 loc.heart={p:H.p,w:qmul(ry(X.T*.35),rx(.3)),s:Math.max(.001,hs)};M.bt=(M.bt||0)+dt*(.9+7*ch*ch+(X.m==='beam'?6:0)-(X.wk>0?.8:0));loc.belt={p:add(H.p,[0,-15*sat(op*(X.wk>0||die?1:.2)),0]),w:qmul(qmul(ry(X.T*.5),rz(.32+.08*Math.sin(X.T*.9)+(X.wk>0?.5:0))),ry(M.bt)),s:Math.max(.001,(1.06+.16*sat(op)-.12*ch)*ho*(die?1-smooth(1.2,2.2,D):1))};
 // 門: 城壁の正面から外れて、心臓の前へ移り、いつも自機を向く。心臓が開く時は格子が外へ倒れる
 const fw=H.f||[0,0,1],mv=IN?smooth(2.55,3.45,T):1,gw=add(bp,qrot(bw,[-.6,22.8,-69])),gd=X.gd||0,wk=X.wk>0?1:0,lm=spr(z,'lm',wk,4.2,.2,dt),g1=add(mad(H.p,fw,GATE+3*op-6*gd+4*ch),[0,-9*lm,0]),gq=qmul(qaxis(M.S,.42*lm),qlook(fw,.05*Math.sin(X.T*.6)+.30*lm+(M.bt||0)*.0));let gp=add([0,1,2].map(i=>lerp(gw[i],g1[i],mv)),mul(fw,30*Math.sin(mv*Math.PI))),gr=qslerp(bw,gq,mv);
 if(die){const u=Math.max(0,D-.60),v=sat(D/.60);gp=D<.60?add(gp,[S()*v,S()*v,S()*v]):add(gp,add(mul(F,46*u),[0,16*u-20*u*u,0]));gr=qmul(qaxis([F[2],0,-F[0]],Math.min(6,1.1*u+1.2*u*u)),gr);if(gp[1]<LAKE+6&&!z.gs){z.gs=1;if(dt>0)snow(fx,[gp[0],LAKE,gp[2]],14,12,1.1)}}
 loc.gate={p:gp,w:gr,s:die&&gp[1]<-20?.001:1};for(let i=0;i<6;i++){const a=KA[i],o=spr(z,'k'+i,op>.6?1:op*.9,op>.6?8.5-i%3:12,.34,dt);loc['k'+i]={q:qaxis([Math.sin(a),-Math.cos(a),0],1.78*o-.16*gd)};st['k'+i]=[gd*.8,0,1,0]}
 st.gate=[gd*.8,0,1,0];
 // 灯: 心臓の鼓動と、傷が増えるほど赤む割れ目。撃つ塔は付け根から先へ灯る
 const sk=die&&M.hit?sat((D-M.hit)/1.6):0,hot=(die?.75*(1-sat((D-3.3)/.6)):.30*(1-hp))*beat*(1-sk),all=[fl*.10,0,.9*beat*(1-.7*sat(D/4)),hot];st.heart=[fl*.7,0,.50+.55*beat+.4*ch+.30*sat(op)+1.1*sat(D/3),0];st.furn=[0,0,(IN?1.6-1.0*mv:.6+.8*ch)*beat*(die?1-sat(D/3):1),0];
 const aim=X.act==='fight'&&X.m==='fan'&&X.g<1.1&&!M.adv;for(let i=0;i<6;i++){const a=X.act==='fight'&&X.m==='fan'&&i===M.front&&!M.adv?smooth(.9,.1,X.g):0,b=i===M.last?Math.exp(-M.shot*5):0;if(a>.02&&dt>0){const q=tip(M,i),v=f.vs?mul(f.f,f.vs*0):Z;fx.p(8,q,v,.03,5+15*a*a,.4,[1,.34,.46],3+7*a);if(R_()<.7*a){const d=norm([S(),S(),S()]);fx.p(0,mad(q,d,16),mul(d,-52),.28,.14,0,[1,.55,.45],16)}}st[SP[i]]=[fl*.10+b*.5,0,(.9*beat*(aim?.35:1)+4.2*a+2.2*b+.7*ch)*(M['x'+i]?0:1)*(1-.7*sat(D/4)),hot+1.3*a]}
 slabs(B,fx,M,dt,cx.cam);
 B.put('ice_castle',B.pose('ice_castle',bp,bw,1,loc),1,all,st,'castle')}
// 鏡1枚。弱るほど破片がずれてひびが開き、割れると破片が飛んで、空の枠が倒れながら湖へ落ちる。作り直しでは破片が集まる
const OUT=[9,.30,.62,9,9,.18,.44,.74,.52,.36,.24];let G=null;export function plate(cx,X,e){const B=cx.R.big,fx=cx.fx,dt=cx.dt||0,z=e.z_||(e.z_={b:0}),s=B.S.ice_mirror,fl=e.flash||0,lit=e.lit||0,cr=1-Math.max(0,e.hp)/e.max;G||=Array.from({length:11},(_,j)=>s.h.bones[s.ix['g'+j]].o);
 const n=e.n||[0,0,1],w0=qlook(n,.12*Math.sin(X.T*.5+e.i)),loc={},st={};let p=add(e.p,cr>.6&&e.hp>0?[S()*.2,S()*.2,S()*.2]:Z),w=qmul(qaxis([-n[2],0,n[0]],(e.pi||0)),qmul(w0,qaxis([0,0,1],e.ro||0))),sc=1;
 if(e.hp<=0){if(!z.b){z.p=p;z.w=w;z.n=n;z.d=null}z.b+=dt;if(z.b>3.2)return;const u=z.b;p=add(z.p,[0,-10*u*u,0]);w=qmul(qaxis(norm(cross(UP,z.n)),-.16*u*u),z.w);
  if(p[1]<LAKE+18&&!z.s){z.s=1;snow(fx,[p[0],LAKE,p[2]],14,30,1.2)}}
 else if(z.b){z.b=0;z.s=0;z.r=1;z.d=null}
 if(z.r){z.r=Math.max(0,z.r-dt/.9);sc=1-smooth(.35,1,z.r)*.999}
 for(let j=0;j<11;j++){const o=G[j],h=((j*.618+e.i*.37)%1)-.5,d=norm([o[0],o[1]*.8,0]),k=z.r?z.r*z.r*24:cr*cr*2.2+cr*.35;
  if(e.hp<=0){const u=z.b,v=add(add(qrot(z.w,mul(d,26+34*Math.abs(h))),mul(z.n,44*h)),[0,20+16*h,0]);loc['g'+j]={p:add(add(z.p,qrot(z.w,o)),[v[0]*u,v[1]*u-17*u*u,v[2]*u]),w:qmul(z.w,qaxis(norm([h,.6,d[0]]),u*(3+9*h))),s:Math.max(.001,1-smooth(1.7,2.6,u))}}
  else if(!z.r&&cr>OUT[j]){// 薄い外側の板から割れて、枠を抜けて落ちる
    z.d||=[];if(z.d[j]===undefined){z.d[j]=0;if(dt>0)chips(fx,add(p,qrot(w,o)),n,7,.7)}const u=z.d[j]+=dt;loc['g'+j]={o:[d[0]*3*u,-26*u*u,(h>0?1:-1)*(5*u)],q:qaxis(norm([1,h,d[0]*.4]),(h>0?1:-1)*(2.2*u+2*u*u)),s:Math.max(.001,1-smooth(1.0,1.5,u))}}
   else loc['g'+j]={o:mul(add(d,[0,0,h*1.4]),k),q:qaxis(norm([d[1],-d[0],h]),h*(cr*.30+z.r*2||0))};
  st['g'+j]=[(lit>.5?0:fl*.7)+.55*(e.gl||0),0,(1+fl)*lit*(1.3+.2*Math.sin(cx.time*9)),0]}
 B.put('ice_mirror',B.pose('ice_mirror',p,w,sc,loc),sc,[fl*.6+.35*(e.gl||0),0,.9*lit,0],st,'m'+e.i)}
