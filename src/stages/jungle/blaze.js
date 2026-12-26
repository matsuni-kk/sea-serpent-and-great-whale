// 火・煙・火の粉・綿毛。風は fire.js の風だけを使う
import{near,at_,BURN,st}from'./fire.js';import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth}from'../../math.js';import{Z0,HOL,FALL,at,course}from'./plan.js';import{rootP,rootQ,tip}from'./roots.js';
const R=Math.random,S=()=>R()*2-1,Z=[0,0,0],FC=[1,.42,.10],HOT=[1,.62,.24],SMK=[.115,.095,.080],[,B1,B2,B3,B4,B5,B6]=Z0;
export function blaze(cx){const{f,fx,dt,cam}=cx,W=f.g_.F;if(!(dt>0))return;let nf=0;
 /* 自機と狙う相手(ボスか、行く手)の間に入った炎は、小さく少なくする。敵弾と炉が読めなくなるため */const X=f.X,rg=f.mode==='ring',dr=X?norm(sub(X.p,cam.p)):f.f,Dx=X?dist(X.p,cam.p)+20:190,gate=(p,D,m=.42)=>Math.max(m,(D<Dx?1-.45*smooth(.80,.97,dot(sub(p,cam.p),dr)/Math.max(D,1)):1)*lerp(.34,1,rg?smooth(40,230,D):smooth(26,120,D)));/* 触ると痛いので、下限より小さくはしない */
 for(const n of near(f)){const t0=W.t0[n.i];if(t0<0)continue;const a=f.t-t0;if(a>5.5)continue;const w=at_(f,n.p),D=dist(n.p,cam.p),far=D>420?.5:1;let p;
  const pt=()=>{if(n.k===2){const u=.40+.58*R(),q=f.X?rootQ(f.X,n.j,u,[0,0,0]):n.p.slice();return add(q,[S()*8,4+R()*6,S()*8])}if(n.k===1)return add(n.p,[S()*n.r*.7,S()*n.r*.6,S()*n.r*.7]);const k=R();return[lerp(n.a[0],n.b[0],k)+S()*1.8,lerp(n.a[1],n.b[1],k),lerp(n.a[2],n.b[2],k)+S()*1.8]};
  const gt=gate(n.p,D),big=(n.k===2?1.4:n.k===1?(rg?1.05:1.25):1)*gt;if(D<18)continue;
  if(a<BURN+.35){const rate=(n.k===2?46:n.k===1?26:16+n.h*.40)*far*dt*(rg?.45+.55*gt:1)*(1-smooth(BURN-.2,BURN+.35,a));let c=rate|0;if(R()<rate-c)c++;for(let i=0;i<c;i++){p=pt();const v=add(mul(w,16+16*R()),[S()*4,15+15*R(),S()*4]);fx.p(1,p,v,.30+.30*R(),(2.0+2.8*R())*big,1.5,R()<.35?HOT:FC,1.15);nf++}if(R()<.55*far)fx.p(8,pt(),mul(w,10),.05,(5+4*R())*big,0,FC,1.5)}
  // 煙: 炎の後ろから出て、風下へ伸びる
  if(a>.15&&a<3.4){/* 近い煙は画面の中央を隠すので、数も濃さも落とす */const nr2=smooth(70,230,D),rate=(n.k===2?2.0:n.k===1?3.4:2.2)*far*dt*(1-smooth(1.2,3.4,a)*.7)*lerp(.35,1,nr2);if(R()<rate){p=pt();fx.p(2,add(p,[0,3,0]),add(mul(w,20+10*R()),[S()*2,(n.k===2?17:7)+6*R(),S()*2]),2.2+1.4*R(),(5+5*R())*(n.k===2?1.15:big),3.4,SMK,(n.k===2?.26:.34)*lerp(.14,1,nr2))}}
  if(a<4&&R()<(a<BURN?.42:.10)*far*dt*60*.25){p=pt();fx.p(20,p,add(mul(w,24+26*R()),[S()*12,12+24*R(),S()*12]),1+1.3*R(),.10,0,[1,1,1],34)}
  // 燃え尽きた葉が黒く縮れて落ちる
  if(a>.8&&a<2.6&&n.k===0&&R()<.05*far)fx.p(23,pt(),add(mul(w,9),[S()*4,-6-6*R(),S()*4]),1.6,.5,0,[.02,.018,.016],1)}
 // 飛ぶ綿毛の火の玉: 白い芯・後ろと上へ流れる炎・残り火の透ける煙。同じ熱さの粒を詰めると、塗りつぶした玉に見える
 for(const u of W.puff){const D=dist(u.p,cam.p),g=gate(u.p,D,.5);if(D<14)continue;/* 房は固まって生えるので、火の玉も5つまで重なる。重なった数で粒を割る */let ov=0;for(const o of W.puff)if(o!==u&&dist(o.p,u.p)<18)ov++;const n=dt*60*(rg?.6:1)/(1+.85*ov),b=norm(u.v),nr2=smooth(60,220,D),cnt=q=>(q*n|0)+(R()<q*n%1?1:0),sp=5+u.t*5;
  for(let i=cnt(.55);i--;)fx.p(1,add(u.p,[S()*2.6,S()*2.6,S()*2.6]),add(mul(u.v,.9),[S()*4,4+4*R(),S()*4]),.20+.14*R(),(3+2.4*R())*g,1.5,HOT,1.1);
  for(let i=cnt(1.35);i--;)fx.p(1,add(mad(u.p,b,-R()*9),mul([S(),S()*.8,S()],sp*(.4+.5*g))),add(mul(u.v,.15+.4*R()),[S()*6,16+20*R(),S()*6]),.42+.42*R(),(1.8+3.2*R()*R())*g,2.1,FC,1);
  for(let i=cnt(.62);i--;)fx.p(5,add(mad(u.p,b,-5-R()*10),[S()*sp*.7,3+4*R(),S()*sp*.7]),add(mul(u.v,.25),[S()*4,14+9*R(),S()*4]),1.0+.8*R(),(3.4+3.6*R())*g,2.3,SMK,.62*lerp(.25,1,nr2));
  for(let i=cnt(.9);i--;)fx.p(20,u.p,add(mul(u.v,.6),mul([S(),.2+S(),S()],26)),.8+.9*R(),.10,0,[1,1,1],36);
  fx.p(8,u.p,u.v,.05,13*g,0,FC,1.1/(1+.85*ov))}}
// 空気に浮く物: 光の筋に舞う花粉・風下へ流れる綿毛・枯れ葉。すべて同じ風
export function motes(cx,z){const{f,fx,dt,cam}=cx;if(!(dt>0)||f.phase==='over')return;const W=f.g_.F,w=W.w||[1,0,0],s=f.s,V=f.mode==='rail'&&s>B1-200&&s<B2-100,H=s>HOL[0]&&s<HOL[1]&&f.mode==='rail',n=dt*60;const spot=(z0,z1,r)=>{const d=lerp(z0,z1,Math.pow(R(),.7)),a=R()*6.283,q=r*Math.sqrt(R())*(.35+.65*d/z1);return add(mad(cam.p,f.f,d),add(mul(f.rt,Math.cos(a)*q*1.5),mul(f.up,Math.sin(a)*q)))};
 for(let i=0;i<(V?.9:.5)*n;i++)fx.p(6,spot(30,240,120),add(mul(w,6+6*R()),[S()*2,S()*2,S()*2]),1.6,.10+.10*R(),0,[1,.86,.55],.9);
 if(V||f.mode==='ring')for(let i=0;i<(V?1.5:.5)*n;i++)fx.p(23,spot(40,330,150),add(mul(w,17+12*R()),[S()*3,1.5+S()*3,S()*3]),2.4,.34+.4*R(),0,[.86,.80,.68],.9);
 if(!H&&R()<.35*n)fx.p(23,spot(40,260,120),add(mul(w,13+10*R()),[S()*3,-7-4*R(),S()*3]),2.6,.5+.4*R(),0,R()<.5?[.16,.10,.03]:[.07,.11,.02],1);
 // 滝: 幕からはじける水玉と、流れ込む細かい霧
 if(f.mode==='rail'&&s>FALL[0]-900&&s<FALL[1]+60){const m=course().main,q=s>FALL[0]-120?1:.35,z0=Math.max(FALL[0]+10,s+20),z1=Math.max(z0+40,Math.min(FALL[1]-10,z0+440)),/* 幕のある範囲に散らす。1か所に固めると煙の柱に見える */wp=(l,y)=>{const a=at(m,lerp(z0,z1,R()));return[a.x-a.hz*l,a.y+y,a.z+a.hx*l]};
  for(let i=0;i<.7*n*q;i++)fx.p(4,wp(-60-R()*10,10-R()*130),[S()*5,-26-20*R(),S()*5],1.6+.6*R(),7+12*R(),1.7,[.74,.88,.98],.04);
  for(let i=0;i<4*n*q;i++)fx.p(0,wp(-58+R()*20,50-R()*80),[S()*7,-46-24*R(),S()*7],.8,.05+.06*R(),0,[.72,.86,1],1.3);
  if(R()<.34*n)fx.p(4,wp(-74+R()*52,-128-R()*44),[S()*16,7+7*R(),S()*16],3.4,20+34*R(),1.9,[.70,.84,.95],.045)}
 // 風が変わる前触れ: 葉がまとめて舞う
 if(W.wt>0)for(let i=0;i<4*n;i++)fx.p(23,spot(40,300,130),add(mul(w,40*Math.sin(W.wt*9)),[S()*14,6+S()*10,S()*14]),1.1,.45+.5*R(),0,R()<.6?[.20,.24,.14]:[.18,.12,.04],1)}
export function fireLights(Ls,cx){const f=cx.f,W=f.g_?.F;if(!W)return;const A=[];for(const n of near(f)){const t=W.t0[n.i];if(t<0)continue;const a=f.t-t;if(a>3.2)continue;A.push([dist(n.p,cx.cam.p),n,a])}A.sort((a,b)=>a[0]-b[0]);let m=0;for(const u of W.puff){if(m>=5||Ls.length>=60)break;m++;const k=sat(u.t*12)*sat((1.15-u.t)*3)*(.85+.15*Math.sin(cx.time*37+u.p[0]));Ls.push({p:u.p,r:120,c:mul([1,.40,.10],9000*k*(.3+.7*sat((dist(u.p,cx.cam.p)-30)/110)))})}const T=[];for(const[d,n,a]of A){if(m>=20||Ls.length>=60)break;if(T.some(p=>dist(p,n.p)<(n.k===2?40:17)))continue;T.push(n.p);m++;const k=(a<BURN?smooth(0,.2,a):Math.max(0,.42-.14*(a-BURN)))*(.82+.18*Math.sin(cx.time*31+n.i*2.1)),nr=.25+.75*sat((d-30)/120);Ls.push({p:n.p,r:n.k===2?170:95,c:mul([1,.40,.10],(n.k===2?15000:4600)*k*nr)})}
 const X=f.X;if(X&&X.op>.05&&Ls.length<62)Ls.push({p:mad(X.core.p,X.f||[0,0,1],9),r:190,c:mul([1,.42,.12],9000*X.op+12000*(X.charge||0))});if(X?.lane&&Ls.length<62){const q=tip(X,X.lane.i);Ls.push({p:q,r:120,c:mul([1,.35,.08],9000*sat(X.lane.t))})}}
export function evFx(e,cx){const{f,fx,gd,cam}=cx,sc=gd?.sc,sh=v=>{if(sc)cam.sh=Math.max(cam.sh||0,sc.shake(v))};switch(e.t){
 case'ember':fx.trail('emb',add(e.p,[0,60,0]),0,2,{w:1,g:0,c:FC,k:21,al:1,L:.1});for(let i=0;i<14;i++)fx.X.at(i*.05,()=>{const q=add(e.p,[S()*1.5,66*(1-i/14)+4,S()*1.5]);fx.p(1,q,[0,-60,0],.4,4,1.5,FC,1.2);fx.p(20,q,[S()*20,-30,S()*20],1,.1,0,[1,1,1],40);fx.p(8,q,Z,.06,9,0,FC,3)});break;
 case'ign':{const n=e.n;fx.p(8,e.p,Z,.10,e.first?15:9,0,HOT,e.first?5:2.2);if(e.first){fx.sparks(e.p,14,[0,1,0],50,FC,34);f.g_.ig=(f.g_.ig||0)+1}break}
 case'windw':case'windc':break;
 case'lit':fx.X.boom(e.p,1.1,Z,{air:1,few:1});sh(.4);break;
 case'rootf':for(let i=0;i<8;i++)fx.p(1,add(e.p,[S()*16,S()*10,S()*16]),[S()*10,24+20*R(),S()*10],.5,3.4+3*R(),1.5,FC,1.1);sh(.35);break;
 case'drink':for(let i=0;i<16;i++)fx.p(4,add(e.p,[S()*8,4,S()*8]),[S()*14,18+24*R(),S()*14],1.1,3+3*R(),2.2,[.72,.84,.9],.4);break;
 case'drinkall':for(let i=0;i<8;i++)if(f.X)for(let j=0;j<6;j++){const q=rootP(f.X.C,i,.98,0,0,[0,0,0]);fx.p(4,add(q,[S()*12,3,S()*12]),[S()*18,26+34*R(),S()*18],1.5,5+5*R(),2.4,[.72,.84,.9],.42)}sh(.6);break;
 case'quake':fx.dust(add(e.p,[0,-98,0]),4,[.17,.14,.11],18);sh(.9);break;
 case'topple':/* 土煙は根の先の外まわりだけ。真ん中の炉は隠さない */for(let i=0;i<10;i++)fx.X.at(.35+i*.05,()=>{const a=i*.628+R()*.3,q=128+R()*34;fx.dust(add(e.p,[Math.cos(a)*q,-100,Math.sin(a)*q]),1.9,[.17,.14,.11],10)});fx.X.at(.75,()=>{fx.shock(add(e.p,[0,-72,0]),190,.6,1.2);sh(1)});break;
 case'slam':/* 自機のすぐ脇なので、煙ではなく、はじけた樹皮と枯れ葉で見せる */fx.dust(add(e.p,[0,-14,0]),1.1,[.17,.14,.11],5);for(let i=0;i<26;i++)fx.p(23,add(e.p,[S()*9,S()*5,S()*9]),[S()*44,14+30*R(),S()*44],1.3,.6+.7*R(),0,R()<.5?[.20,.12,.05]:[.09,.06,.035],1);fx.shock(e.p,60,.35,1);sh(.7);break;
 case'mouth':fx.p(8,e.p,Z,.10,26,0,FC,4);break;
 case'puffs':for(let i=0;i<20;i++)fx.p(23,add(e.p,[S()*30,20*S(),S()*30]),[S()*30,S()*16,S()*30],1.6,.7,0,[.86,.8,.68],1);break;
 case'blow':fx.X.boom(e.p,e.k||.8,Z,{air:1,L:.5,den:.8});sh(.35);break;
 case'wake':fx.p(8,e.p,Z,.12,12,0,FC,5);break;
 case'leap':for(let i=0;i<10;i++)fx.p(23,add(e.p,[S()*5,S()*5,S()*5]),[S()*20,S()*14,S()*20],1.2,.6,0,[.22,.14,.05],1);break;
 case'kill':{const z={seed:.6,beetle:1,weave:1,stag:4,eye:1.6}[e.k];if(!z||e.bo)break;const v=mul(e.v||Z,.5);for(let i=0;i<8*z;i++)fx.p(23,add(e.p,mul([S(),S(),S()],3*z)),add(v,mul([S(),S(),S()],34)),1.2+R(),.35+.5*R(),0,R()<.4?[.60,.36,.12]:[.16,.09,.03],1);if(e.k==='stag'){for(let i=0;i<8;i++)fx.X.at(.05+i*.08,()=>fx.X.boom(add(mad(e.p,v,.05+i*.08),[S()*14,S()*8,S()*22]),.7+R()*.6,v,{air:1,few:1}));fx.X.boom(e.p,1.7,v,{air:1});sh(.9)}break}}}
