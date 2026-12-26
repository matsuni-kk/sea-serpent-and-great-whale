// ボス「土竜」。中央の柱の中を掘り進み、穴から顔を出して撃つ。穴の近くの結晶を割ると、光の槍が刺さって口が開いたまま止まる
// 動き: in=自機の前の床を割って立ち、身を縮めてから吠え、柱へ飛び込む  dig=掘り進む(爪でかくたびに進む。砂ぼこり・先端の熱・音で場所を示す)
//  peek=穴から突き出し、横へ深く引いては自機の前まで噛みつく  ram=穴の中まで縮んで溜め、目の前へ飛び出して止まり、頭の上を越えて外の壁へ潜る  back=床下を戻る
//  beam=爪を張って3段で縮み、撃つ瞬間に突き出して光を吐く  die=のたうち、錐が一度だけ回ろうとして止まり、力が抜けて柱へ倒れ、穴から抜け落ちる
// 体の作り方と遅れは mole_body.js、時間の形は ../../motion.js の blow。ここは「いつ・どこで・どの形」と当たりだけを決める
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,mix3,rng}from'../../math.js';import{RY,AR,RC,coreR}from'./cave.js';import{blow,mixP}from'../../motion.js';import{MoleBody,form,route}from'./mole_body.js';
export const N=15,SEG=8.6,RAD=11.5; // 胴の節の数・間隔・太さ
export const TPR=u=>(.80+.42*Math.sin(Math.PI*Math.min(1,u*1.25+.12)))*(1-.62*smooth(.55,1,u)); // 肩で太く、尾へ細い
const sp=(X,a,v,k=0)=>{const r=coreR(v)+k;return[X.C[0]+Math.cos(a)*r,RY+v,X.C[2]+Math.sin(a)*r]};
const PEEL={n:60,t:.5,k:2}; // はがれるまでの量・急ぐ秒・急ぐ倍率
// 形。穴から見て[自機の方へ,右へ,上へ]m。d=穴から自機までの水平の距離 y=自機の高さ s=どちらへ引くか
const REST=(d,y,s)=>form({h:[60,s*24,y*.45+22],face:[5,-s*8],a:36,b:36,arm:.15,jaw:.18}),
 BURST=(d,y,s)=>form({h:[78,-s*12,y*.5+36],face:[10,0],a:44,b:30,arm:.7,jaw:0,fat:-1}),
 COIL=(d,y,s)=>form({h:[14,s*40,y*.25+46],face:[30,s*26],a:58,b:50,g:[16,s*26,14],arm:-1,jaw:.05,tilt:-s*30,fat:1}), // 逆へ深く引く。胴が横へ丸くたわむ
 LUNGE=(d,y,s)=>form({h:[d-46,-s*8,y+3],face:[-8,-s*5],a:30,b:46,g:[0,-s*6,5],arm:1.1,jaw:1,tilt:s*16,fat:-1}), // 自機の46m前まで一気に突き出す
 PRESS=(d,y,s)=>form({h:[12,s*4,34],face:[10,0],a:92,b:78,g:[26,s*58,44],arm:-1,jaw:0,tilt:-s*24,fat:1.5}), // 穴の中まで縮む
 REAR=(d,y,s)=>form({h:[50,s*8,y*.6+38],face:[4,0],a:84,b:34,g:[-2,s*12,-14],arm:-.7,jaw:.5,fat:1.2}),
 SPEW=(d,y,s)=>form({h:[d-68,0,y+2],face:[0,0],a:34,b:50,g:[0,0,8],arm:1,jaw:1.2,fat:-.8}),
 FLING=(d,y,s)=>form({h:[24,s*18,y*.3+62],face:[62,s*30],a:50,b:34,g:[-6,s*20,10],arm:1.2,jaw:1.2,tilt:s*40,fat:-.6}), // 槍が刺さって跳ね上がる
 SAG=(d,y,s)=>form({h:[82,s*20,y*.6-14],face:[-28,s*12],a:36,b:26,g:[0,0,20],arm:-.3,jaw:1.1,tilt:s*26,fat:.2}), // 首が落ちる
 HIDE=form({h:[0,0,0],a:8,b:12,arm:-1,jaw:0,fat:.6}),
 // 床から立つ時の形。上へ伸びる
 RISE=form({h:[8,0,140],face:[48,0],a:60,b:30,arm:.5,jaw:0,fat:-1}),TOWER=form({h:[22,0,128],face:[2,0],a:66,b:40,g:[-8,0,6],arm:.2,jaw:.35}),
 DUCK=s=>form({h:[-4,s*20,84],face:[-36,s*10],a:74,b:58,g:[-22,s*26,0],arm:-1,jaw:0,tilt:-s*18,fat:1.4}),ROAR=form({h:[50,0,117],face:[9,0],a:72,b:44,g:[-14,0,12],arm:1.25,jaw:1.25,fat:-.8});
const sum=(L,t,d=.085)=>{let A=0,K=0,a=0,k=0;L.forEach((o,i)=>{const[x,y]=blow(t+d,o);if(x>A){A=x;a=i}if(y>K){K=y;k=i}});return[A,K,a,k]}; // 根元から始めた力が頭へ届くのに0.09秒かかるので、その分だけ先に振り始める
const TL=1.46,TI=.30,TH=.34; // 突進: 飛び出す時刻、自機の前へ届くまで、止まる長さ
export function enter(f){const X={k:'mole',name:'土竜',en:'DRILL MOLE',act:'in',t:0,T:0,C:f.C.AC,p:[0,0,0],nd:[],n:0,rr:rng((f.play*60|0)+9),jaw:0,spin:8,sh:0,arm:0,tilt:0,fat:0,sd:1,hot:0,dust:0,rep:1,draw:1,stn:0,mt:0,m:'',wk:0};
 X.maw=f.unit('maw',{own:X,m:'x',on:false});X.cl=[-1,1].map(e=>f.unit('claw',{own:X,m:'x',on:false,sd:e}));X.mouth=X.maw;X.lump=f.unit('lump',{own:X,m:'x',on:false});
 X.bars=()=>[[X.maw.hp/X.maw.max,4,!X.maw.on],...X.cl.map(e=>[e.hp/e.max,.8,!e.on])];X.label=()=>[String(Math.ceil(X.maw.hp/X.maw.max*100)),'%'];
 X.bait=(f,q)=>(X.act==='peek'||X.act==='beam')&&X.out>18&&X.t>.3&&X.stn<9&&dist(q.p,X.ex)<104?X.p:null;X.speared=(f,q)=>spear(f,X,q);
 // 登場: 自機と柱の間の床を割って立つ
 X.B=new MoleBody(N,SEG);const a=f.th-(f.w||0)*2.4;X.ha=a;X.ex=[X.C[0]+Math.cos(a)*150,RY-112,X.C[2]+Math.sin(a)*150];X.nr=[0,1,0];X.B.hole(X.ex,X.nr);X.a=a+.42;X.v=34;X.dc=X.C;f.boss_(X);return X}
function spear(f,X,q){const m=X.maw;X.stn++;X.wk=X.cl.every(c=>c.hp<=0)?3.4:2.9;if(X.act==='beam'){f.beam=null;X.charge=0}X.act='peek';X.pt=1;X.wk0=X.wk;X.m='';X.B.hit(1.6);X.op=true;f.B=[];f.stop(0,0,'spear');f.emit('stun',{p:X.p.slice()});f.damage(m,m.max*.045,null,X.p,1);if(X.stn%3===0&&f.shield<=3&&(X.aid=(X.aid||0)+1)<=2)f.drop(m,'S')}
// 次に顔を出す場所。自機から見える面で、残っている結晶の近くを選びやすい
function pick(f,X,wide=.55){const G=f.g_,L=G.L.filter(q=>q.ring&&G.c[q.i].st<2),lead=f.th-f.w*(X.act==='dig'?2.6:1.6);let b=null,m=-1e9;for(let i=0;i<7;i++){const a=lead+(X.rr()-.5)*2*wide,v=lerp(-34,58,X.rr()),p=sp(X,a,v);let d=1e9;for(const q of L)d=Math.min(d,dist(q.p,p));const k=(d>26&&d<78?1.2:0)-Math.abs(a-lead)*.5+X.rr()*1.1;if(k>m){m=k;b=[a,v,d]}}return b}
// 次の穴。向きは柱の外へ。自機がどちら側へ流れていくかで、引く側を決める
const hole=(f,X,a,v)=>{const c=[Math.cos(a),0,Math.sin(a)];X.a=a;X.v=v;X.nr=norm(add(c,[0,v<0?.42:-.10,0]));X.ex=sp(X,a,v,-6);X.sd=X.rr()<.5?-1:1};
const eyeOf=f=>mad(f.p,f.f,6);
export function tick(f,dt){const X=f.X,B=X.B;X.bo=Math.max(0,(X.bo||0)-dt);X.t+=dt*(X.bo>0&&(X.act==='back'||X.act==='dig'&&X.t<X.dT-1.05)?PEEL.k:1);X.T+=dt;const m=X.maw,hp=m.hp/m.max,W=X.T,G=f.g_,rg=sat((X.T-118)/50),go=a=>{X.act=a;X.t=0;X.pt=0;X.sh=0;X.sp=0},cn=X.cl.filter(c=>c.hp>0).length;let spin=7,op=false,M=null;
 const d=Math.hypot(f.p[0]-X.ex[0],f.p[2]-X.ex[2]),y=f.p[1]-X.ex[1],s=X.sd,t=X.t,eye=eyeOf(f),sh=(a,w,k=1)=>a*Math.sin(X.T*w*6.2832)*k;X.drl=false;
 X.dust=damp(X.dust,0,5,dt);X.hot=damp(X.hot,0,3,dt);X.rk=damp(X.rk||0,0,4,dt);
 // 0〜0.6 床が鳴る / 0.6 錐を回して立ち上がり、伸び切る / 1.7〜2.4 身を縮める / 2.5 伸び上がって吠え、頭を振る / 3.9 引いてから柱へ飛び込む
 if(X.act==='in'){const TD=4.1;if(t<TD){const[A,K]=sum([{at:2.62,w:.62,s:.20,h:.95,r:.4}],t),up=smooth(1.0,1.5,t),q=Math.max(0,t-2.6),e=Math.exp(-q*1.1)*(q>0),C=smooth(3.72,3.98,t);let P=mixP(mixP(RISE,[up,TOWER]),[A,DUCK(s)],[K,ROAR],[C,form({h:[2,-s*16,112],face:[44,-s*40],a:76,b:54,g:[-10,s*20,8],arm:-1,jaw:0,fat:1})]);P[4]+=sh(26,1.35,e);P[1]+=sh(9,1.35,e);P[3]+=sh(3,9,e);P[12]+=sh(9,1.35,e);P[11]*=1-.16*e*(.5+.5*Math.sin(X.T*52));
    if(t>.55&&X.sh<1){X.sh=1;f.emit('burst2',{p:X.ex.slice(),n:[0,1,0]})}if(t>2.6&&X.sh<2){X.sh=2;f.emit('roar',{p:X.p.slice()});f.stop(.09,.12)}
    if(t<.55)P=HIDE;M={P,w:t<1.1?15:A>.5||K>0?19:12,z:t<1.1||K>0?.5:.62,eye,in:t<.55?-60:0,win:14,wob:K>0||t<1.1?.2:1};X.hot=t<1.2?Math.max(X.hot,smooth(0,.5,t)):X.hot;X.drl=t<1.35;spin=t<1.25?48:t<2.4?lerp(30,5,sat((t-1.25)/.8)):K>0?26:14}
   else{// 自機の頭上へ跳ね、柱の中ほどへ頭から潜る
    const u=t-TD;if(X.sh<3){X.sh=3;X.q0=X.p.slice();const h=X.q0,E=sp(X,X.a,X.v,2),c=norm(sub(E,[X.C[0],E[1],X.C[2]]));X.rq=[h,add(mix3(h,E,.36),[0,46,0]),add(mad(E,c,34),[0,26,0]),E,mad(add(E,[0,-40,0]),c,-52),add(mad(E,c,-60),[0,-230,0])];X.pv=h}const p=route(X.rq,[0,.42,.76,.94,1.12,1.75],u,[0,60,0]),v=sub(p,X.p);B.lead(X,p,len(v)>.3?norm(mix3(X.f,norm(v),.4)):X.f,form({arm:-1,jaw:0,fat:-1}),16,dt);X.drl=true;spin=50;X.out=200;if(u>.9&&X.sh<4){X.sh=4;f.emit('burst2',{p:X.rq[3].slice(),n:norm(sub(X.rq[2],X.rq[3]))});X.ex=X.rq[3];X.nr=norm(sub(X.rq[2],X.rq[3]))}if(u>1.62){go('dig');next(f,X,hp)}}}
 else if(X.act==='dig'){// 柱の表面のすぐ裏を掘る。mk=いま頭がある所。爪でひとかきするたびに進み、間で少し止まる
  const T=X.dT,u=sat(X.t/(T-1.05)),n=Math.max(2,Math.round((T-1.05)/.42)),c=u*n%1,k0=smooth(0,1,u),k=sat((Math.floor(u*n)+smooth(.12,.72,c))/n*.6+k0*.4);X.stk=c;X.mk=sp(X,lerp(X.a1,X.a,k),lerp(X.v1,X.v,k)+16*Math.sin(3.14*k)*X.bw,1+3.5*Math.sin(3.14*c)*(u<1));X.p=mad(X.mk,norm(sub(X.C,[X.mk[0],X.C[1],X.mk[2]])),14);X.dust=u<1?.45+.5*Math.sin(3.14*c):1;X.rk=.5;spin=u<1?20+26*Math.sin(3.14*c):40;if((X.sp||0)<3&&X.t>.35+.55*(X.sp||0)&&X.t<T-.9){const k=(X.n+X.sp)%2?1:-1,w=15-X.sp*1.5;X.sp++;f.shoot(X.lump.p,1.75,w,4*k);f.shoot(X.lump.p,1.95,-w,-4*k)}if(X.t>T-1.05){if(!X.sh){X.sh=1;f.emit('hot',{p:X.ex.slice()})}X.hot=Math.max(X.hot,sat((X.t-T+1.05)/.9))}
  if(X.t>T){const g=X.nxt;B.hole(X.ex,X.nr);X.p=X.ex.slice();if(g==='ram')go('ram');else if(g==='beam'){go('beam');X.m='';X.mt=0;X.took=0;X.st=X.st||0}else go('peek');X.n++;f.emit('burst2',{p:X.ex.slice(),n:X.nr})}}
 else if(X.act==='peek'){X.pt??=0;if(X.wk>0){// 槍が刺さった: 0.12秒で跳ね上がり、左右へのたうち、首が落ちる。2度だけ抜こうともがく
   X.wk-=dt;op=true;spin=1.5;const w=(X.wk0||2.9)-X.wk,F=1-smooth(.30,.85,w),z=smooth(.55,1.15,w),q=smooth(.12,.3,w)*Math.exp(-Math.max(0,w-.3)*2.1),j=Math.exp(-(((w-1.62)/.13)**2))+.8*Math.exp(-(((w-2.28)/.12)**2)),r=1-smooth(0,.35,X.wk),P=mixP(REST(d,y,s),[F,FLING(d,y,s)],[z*(1-r),SAG(d,y,s)]);P[1]+=s*34*q*Math.sin(w*19);P[4]+=52*q*Math.sin(w*19-.9);P[12]+=40*q*Math.sin(w*19-1.6);P[2]+=26*j;P[3]+=44*j;P[4]-=s*26*j;P[10]+=1.1*j;P[3]+=sh(2.2,11,1-r);P[11]=1.05+.12*Math.sin(X.T*23);M={P,w:w<.3?24:j>.3?20:9,z:w<1?.42:.55,eye,wob:.4,in:0};if(X.wk<=0){X.t=X.L_-.2;f.emit('open',{})}}
  else{const L=X.L_=2.95+(cn?0:.7)+(X.dry?.9:0);/* 結晶を使い切った後は、口を長く開ける */const Z=[{at:1.02,w:.50,s:.17,h:.40,r:.46},{at:2.10,w:.50,s:.17,h:.36,r:.42}];if(rg>.05)Z.push({at:3.05,w:.42,s:.17,h:.3,r:.4});const[A,K,i,k]=sum(Z,t),e=smooth(.24,.60,t),o=sat((t-L)/.2),b=smooth(0,.14,t-L)*(t>L),z=i%2?-s:s,zk=k%2?-s:s,J=A>.72?(A-.72)*3:0;let P=mixP(mixP(BURST(d,y,s),[e,REST(d,y,z)]),[A,COIL(d,y,z)],[K,LUNGE(d,y,zk)]);P[3]+=sh(3.2,14,J);P[1]+=sh(1.2,17,J);
   if(K>0&&t<Z[k].at)P[10]=lerp(-1,1.1,K);/* 爪は頭が出てから開く */if(K>.9){const g=t-Z[k].at;P[11]=g<.1?1.15:lerp(1.15,.45,smooth(.1,.2,g)*(1-smooth(.26,.4,g)))}/* 突き切って開き、噛み合わせ、また開く */
   if(b)P=mixP(P,[b*(1-smooth(.16,.3,t-L)),REAR(d,y,s)],[smooth(.16,.34,t-L),HIDE]);op=t>.55&&t<L;M={P,w:t<.3?20:K>0&&A<.45?44:A>0?18:t>L?22:11,z:K>0?.56:.62,eye,in:t<L+.2?0:-44,win:t<.4?26:20,wob:t<.4||K>.2?.2:1};X.drl=t<.32||t>L;spin=t<.45?44:t>L?40:A>0?16+18*A:K>0?30:9;
   if(X.sh<1&&t>1.02){X.sh=1;f.fan(X.p,1.95,hp<.25?5:4,24,X.n%2?9:0)}if(X.sh<2&&t>2.10){X.sh=2;if(hp<.8)for(let i=0;i<(hp<.25?2:1);i++)f.Q.push({t:i*.24,f:()=>f.X===X&&m.hp>0&&f.shoot(X.p,1.7,(f.r()-.5)*9,(f.r()-.5)*7)})}
   if(X.sh<3&&t>3.05&&rg>.05){X.sh=3;f.fan(X.p,1.7,5+Math.round(rg*6),34,-8)}
   if(t>L+.52){go('dig');next(f,X,hp)}}}
 else if(X.act==='ram'){// 0〜0.4 錐を回して突き出す / 0.4〜1.1 穴の中まで縮み、胴が外へ丸くたわむ(通り道が見える) / そのまま震えて止まり、1.46 飛び出し、0.30秒で自機の前 / 爪を開いて0.34秒止まる / 頭の上を越えて外の壁へ
  X.m='ram';X.mt=X.t;spin=44;X.drl=true;if(t<TL){const e=smooth(.26,.5,t),A=.8*smooth(.34,.68,t)+.2*smooth(.68,1.06,t),j=smooth(.6,1.05,t)*(t<TL-.1);X.hot=1;let P=mixP(BURST(d,y,s),[e*(1-A),REST(d,y,s)],[A,PRESS(d,y,s)]);P[3]+=sh(3,15,j);P[0]+=sh(1.3,19,j);P[8]+=sh(2,13,j);P[10]=lerp(P[10],1.1,smooth(TL-.17,TL-.05,t));/* 飛び出す直前だけ、縮んだまま爪を張る */M={P,w:t<.3?20:16,z:.62,eye:X.lane?mad(X.lane[1],f.f,0):eye,in:t<.34?0:-10*A,win:26,wob:.2};spin=lerp(30,64,A);if(t<.66||!X.lane)aimRam(f,X)}
  else{if(X.sh<1){X.sh=1;X.rh=0;X.q0=X.p.slice();const L=X.lane;X.q1=mad(L[1],norm(sub(L[1],X.q0)),-15);X.vs=Math.abs(X.l1-f.l)>4?Math.sign(X.l1-f.l):f.l>0?-1:1;f.emit('ram',{p:X.p.slice()})}const u=t-TL,n=norm(sub(X.q1,X.q0)),D=dist(X.q0,X.q1);let p,F=n,arm=-1,jw=0;
   if(u<TI)p=mad(X.q0,n,D*(u/TI)**1.7);else if(u<TI+TH){const c=u-TI;p=add(mad(X.q1,n,5*Math.exp(-c*9)*Math.sin(c*20)-7*smooth(.14,TH,c)),[0,9*smooth(.16,TH,c),0]);arm=1.3;jw=c<.07?1.2:c<.17?.2:.8;F=norm(add(mix3(n,norm(sub(f.p,p)),.7*smooth(0,.1,c)),[0,.22*Math.exp(-c*7)*Math.sin(c*26)+.8*smooth(.18,TH,c),0]));spin=c<.2?8:40}
   else{const[o,ff]=f.orb(f.th),rt=norm(cross(ff,[0,1,0])),g=(x,h,z)=>add(o,add(mul(rt,x),add([0,h,0],mul(ff,z)))),v=X.vs,w=X.lane[2],Q=[add(mad(X.q1,n,-7),[0,9,0]),g(v*20+f.l*.5,f.h+48,8),g(v*58,f.h+64,-62),g(v*96,34,-128),w,add(mad(w,n,40),[0,-60,0]),add(mad(w,n,46),[0,-260,0])],T=[0,.26,.58,.88,1.10,1.34,1.95];p=route(Q,T,u-TI-TH,add(mul(n,55),[0,70,0]));const V=sub(p,X.p);F=len(V)>.3?norm(mix3(X.f,norm(V),.35)):X.f;arm=u<TI+TH+.3?.6:-1;if(X.sh<2&&u-TI-TH>1.08){X.sh=2;f.emit('burst2',{p:w.slice(),n:mul(n,-1)})}spin=50}
   B.lead(X,p,F,form({arm,jaw:jw,fat:u<TI?-1.3:u<TI+.2?1:0,tilt:u>TI&&u<TI+TH?X.vs*26:0}),30,dt);X.out=200;if(u-TI-TH>1.14)X.p=mad(X.lane[2],n,14);/* 頭は壁へ入った所に置く。奥まで追うと、視点が床下へ引かれる */X.drl=u<TI||u>TI+TH+.2;
   // 届く前後だけ当たる。口の先から肩まで。頭の上を越える胴には当たらない
   if(!X.rh&&f.phase==='play'&&u>TI-.14&&u<TI+.20){const a=X.p,b=mad(X.p,X.f,21),k=sub(b,a),h=sat(dot(sub(f.p,a),k)/dot(k,k));let z=dist(f.p,mad(a,k,h))<13;for(let i=0;i<4&&!z;i++)z=dist(X.nd[i].p,f.p)<RAD*TPR(i/(N-1))+2.2;if(z){X.rh=1;f.why='突進';f.hurt(1,X.p);f.why=null}}
   if(u>TI+TH+1.75){X.m='';go('back');X.lane=null}}}
 else if(X.act==='back'){const u=sat(X.t/1.5),a=X.a+.0;X.mk=[lerp(X.wl[0],X.C[0]+Math.cos(a)*92,u),RY-108+4*Math.sin(u*18.8),lerp(X.wl[2],X.C[2]+Math.sin(a)*92,u)];X.stk=u*3%1;X.p=X.mk;X.dust=1;X.rk=.4;if(X.t>1.5){X.a1=X.a;X.v1=-60;go('dig');next(f,X,hp)}}
 else if(X.act==='beam'){// 突き出して撒く → 爪を張り、右・左・真ん中と3段で縮む → 止まる → 光が出る瞬間に突き出し、反動で押し戻されながら吐き続ける。溜めの間に撃ち込むか、槍を刺すと止まる
  const w0=X.wk;if(X.m!=='out'){if(X.t>.5)f.maw(X,m,dt,{tf:1.2,tc:3.3,need:70+20*(cn>0),next:()=>'out',fan:()=>f.fan(X.p,2,5,26,6)});if(X.m==='out')X.t=0}else X.charge=0;op=!!X.op&&X.m!=='out';if(X.wk>0&&!(w0>0)){X.wk0=X.wk;B.hit(2)}
  const c=X.charge||0,b=f.beam&&f.beam.el===m?f.beam:null,W_=b?b.W:.75,on=b?b.t-W_:X.m==='beam'?9:-9,chg=X.m==='chg',s1=smooth(.05,.17,c)*(1-smooth(.36,.46,c)),s2=smooth(.38,.50,c)*(1-smooth(.68,.78,c)),A=chg?.34*smooth(.04,.17,c)+.28*smooth(.38,.50,c)+.38*smooth(.70,.84,c):X.m==='beam'&&on<0?1-smooth(-.13,-.02,on):0,K=X.m==='beam'?smooth(-.13,.03,on):0;let P=mixP(mixP(mixP(BURST(d,y,s),[smooth(.2,.5,t),LUNGE(d,y,s)]),[smooth(.95,1.4,t),REST(d,y,s)]),[A,REAR(d,y,s)],[K,SPEW(d,y,s)]);
  if(chg){P[1]+=s*38*(s1-1.15*s2);P[8]+=s*24*(s1-1.15*s2);P[4]+=s*20*(s1-s2);P[12]-=s*30*(s1-s2);P[3]+=sh(3.6,13,c*c);P[2]+=sh(1.6,16,c*c);P[11]=lerp(.15,1.0,c*c);P[10]=lerp(-.6,1.15,smooth(.70,.84,c));P[0]-=30*smooth(.80,.97,c);P[8]+=s*18*smooth(.80,.97,c)}/* 最後に爪を張り切り、深く引いて止まる */
  if(K>0){const r=Math.max(0,on);P[0]-=24*Math.exp(-r*2.2)*(r>.05);P[2]+=sh(1.8,15)+8*Math.exp(-r*3);P[3]+=sh(1.6,12)+14*Math.exp(-r*5);P[8]+=sh(3,2.1)}
  if(X.wk>0){const w=(X.wk0||2.2)-X.wk,F=1-smooth(.3,.8,w),z=smooth(.5,1.1,w)*(1-smooth(1.8,2.2,w)),q=Math.exp(-w*2)*Math.sin(w*19);P=mixP(REST(d,y,s),[F,FLING(d,y,s)],[z,SAG(d,y,s)]);P[1]+=30*q;P[4]+=46*q}
  if(X.m==='out')P=mixP(REST(d,y,s),[smooth(0,.25,t)*(1-smooth(.5,.65,t)),SAG(d,y,s)],[smooth(.62,.8,t),HIDE]);
  M={P,w:t<.3?20:X.wk>0?((X.wk0||2.2)-X.wk<.3?24:10):K>0?26:chg?13:15,z:K>0?.5:.6,eye,in:X.m==='out'&&t>.62?-44:0,win:20,wob:chg||K>0?.3:1};X.drl=t<.3&&X.m!=='out';spin=X.wk>0?2:t<.4?44:chg?lerp(6,46,c*c):K>0?50:12;if(X.m==='out'&&t>1.0){X.m='';go('dig');next(f,X,hp)}}
 else if(X.act==='die'){// 0〜1.4 反り返ってのたうつ / 1.45 錐が一度だけ唸って止まる / 1.9 力が抜けて柱へ倒れかかる / 3.0 重さで穴から抜け、床へ落ちる
  if(t<1.92&&B.mode!=='lead'&&B.mode!=='free'){const F=1-smooth(.25,.6,t),q=smooth(.12,.35,t)*(1-smooth(1.05,1.4,t)),z=smooth(1.2,1.5,t),P=mixP(REST(d,y,s),[Math.max(F,.55*q),FLING(d,y,s)],[z,form({h:[40,s*8,y*.3+70],face:[34,0],a:58,b:44,arm:1.3,jaw:1.3,fat:-1})]);P[1]+=40*q*Math.sin(t*15);P[4]+=62*q*Math.sin(t*15-.9);P[3]+=30*q*Math.sin(t*11);P[8]+=26*q*Math.sin(t*15+.7);P[12]+=60*q*Math.sin(t*15-1.7);P[10]+=.6*q*Math.sin(t*23);P[3]+=sh(4,16,z);M={P,w:t<.3?24:16,z:.45,eye,wob:0};spin=t<1.4?18*Math.abs(Math.sin(t*9)):70*(1-smooth(1.6,1.9,t))}
  else{spin=0;const lp=form({arm:-.2,jaw:.9+.2*Math.sin(X.T*5),fat:.2}),k=B.free(X,lp,dt,{rel:t>2.95?lerp(8,55,sat((t-2.95)/.7)):0,g:105,stiff:.07,drag:.25,push:62,col:(p,i)=>{const x=p[0]-X.C[0],z=p[2]-X.C[2],r=Math.hypot(x,z),v=p[1]-RY,R=v>-118?coreR(v)+RAD*.8:0,l=RY-124+RAD*.6;if(r<R&&r>1&&i*SEG<X.out-8||p[1]<l)return[r<R&&r>1?X.C[0]+x/r*R:p[0],Math.max(p[1],l),r<R&&r>1?X.C[2]+z/r*R:p[2]]}});X.out=t>2.95?200:B.ro;if(k&&(X.sl=(X.sl||0)-dt)<=0&&(X.th_=(X.th_||0)+1)<=3){X.sl=.5;f.emit('blow',{p:X.p.slice(),k:1.3})}}
  X.sl=(X.sl||0)-dt;X.fall=Math.max(0,X.t-1.9);if((X.bt=(X.bt||0)-dt)<=0&&X.t<4.2){X.bt=t<1.3?.26:t<2?2-t:.36;const q=X.nd[4+Math.floor(X.rr()*(N-4))];if(q)f.emit('blow',{p:q.p,k:.5+X.rr()*.5})}/* 頭とあごは煙で隠さない */if(X.t>5.4){f.X=null;f.win_();return}}
 if(M){B.pose(X,M,dt);X.out=B.out}X.spn=damp(X.spn??spin,spin,X.act==='die'?9:5,dt);X.sa=(X.sa||0)+X.spn*dt;
 if(X.act==='dig'||X.act==='back')under(f,X);const vis=X.out>16&&X.act!=='in'&&X.act!=='die';m.on=(vis&&op||X.act==='in'&&X.t>1.3&&X.t<3.5)&&m.hp>0;/* 登場で立っている間も、口を撃てる */m.p=X.p;for(const c of X.cl){c.on=vis&&c.hp>0&&X.act!=='ram';const q=X.nd[2],r=norm(cross(q.f,[0,1,0]));c.p=mad(q.p,r,c.sd*(16+6*Math.max(0,X.arm)))}
 // 撃たれた揺れ
 {const F=m.flash||0;X.hc=(X.hc||0)-dt;if(F>.92&&X.hc<=0&&M){X.hc=.17;B.hit(X.wk>0?.5:.26)}}
 // 岩の盛り上がり。撃つと岩がはがれて掘る先を急ぎ、早く顔を出す。狙う点は、柱(床)の表面から少し手前
 {const L=X.lump,d=norm(sub(X.mk||X.C,[X.C[0],(X.mk||X.C)[1],X.C[2]]));L.gd=0;L.on=!!X.mk&&m.hp>0&&(X.act==='dig'&&X.t<X.dT-1.05||X.act==='back'&&X.t>.25);if(L.on){L.p=mad(X.mk,X.act==='back'?[0,1,0]:d,5);if(L.max-L.hp>=PEEL.n){L.hp=L.max;X.bo=PEEL.t;X.pl=(X.pl||0)+1;f.emit('peel',{p:L.p.slice(),n:X.act==='back'?[0,1,0]:d})}}}
 // 118秒を過ぎると天井が落ち始め、弾が増える。狙わずに粘るだけでは勝てない
 if(X.T>118&&X.act!=='die'&&f.phase==='play'){if(!X.rage){X.rage=X.dry=1;f.emit('rage',{p:X.p.slice()})}if((X.rg=(X.rg??1.5)-dt)<=0){const lt=X.T>150;X.rg=lt?Math.max(.55,1.4-(X.T-150)*.02):Math.max(1.5,2.7-(X.T-118)*.02);const s=add(mad(f.p,f.f,120),[0,80,0]);f.fan(s,1.8,lt?6:3,lt?11:15,lt?(X.rr()-.5)*16:0)}}
 if((X.gn=(X.gn??2.2)-dt)<=0&&X.act!=='die'){X.gn=f.E.filter(e=>e.k==='gnat').length>3?4:15;if(X.gn>4)f.squad('gnat',5,'gnat',X.rr()<.5?1:-1,f.shield<=3&&(X.sup=(X.sup||0)+1)<=1?'S':'B')}
 if(m.hp<=0&&X.act!=='die'&&f.phase==='play'){X.m='';f.kill_(X.p.slice(),20000);X.lane=null;f.E=f.E.filter(e=>e.own)}}
// 掘っている間に、次の場所と次の動きを決める
function next(f,X,hp){X.a1=X.a;X.v1=X.v;const c=pick(f,X),left=f.g_.L.filter(q=>q.ring&&f.g_.c[q.i].st<2).length;hole(f,X,c[0],c[1]);X.dry=X.rage||!left;X.bw=X.rr()<.5?-1:1;X.dT=X.n<1?1.7:hp<.4?2.1:hp<.7?2.45:2.8;const k=X.n%6;X.nxt=X.n<1?'peek':hp<.66&&k===3?'beam':k===2?'ram':'peek';X.rk=1;f.emit('digs',{p:X.ex.slice()});if(X.nxt==='ram'){X.lane=null}}
function aimRam(f,X){const T=Math.max(.1,TL-X.t)+TI,th=f.th-f.w*T,c=[Math.cos(th),0,Math.sin(th)],rt=norm(cross(mul(c,-1),[0,1,0])),P=add(add(X.C,mul(c,AR)),add(mul(rt,f.l),[0,f.h+(RY-X.C[1]),0])),e=X.ex,d=norm(sub(P,e)),W=add(mad(P,d,RC-AR-12),[0,-14,0]);X.l1=f.l;X.wl=[W[0],RY-60,W[2]];X.lane=[e,P,W]}
// 掘っている間の胴。岩の中へまっすぐ入れておく(絵は通った跡をたどる)
function under(f,X){const o=X.nd,q=X.act==='back'?[0,1,0]:X.nr||[1,0,0];X.f=norm(add(q,[0,-1e-3,0]));X.out=0;X.nd=Array.from({length:N},(_,i)=>({p:mad(X.p,q,-20-i*SEG),f:q,pp:o[i]?.p}));X.jaw=0;X.arm=X.tilt=X.fat=0}
// 自機の弾が胴に当たったか。柱と床の外に出ている節だけ
export function hitBody(f,b){const X=f.X;if(!X||X.act==='dig'||X.act==='back')return false;for(let i=1;i<X.nd.length;i++){const p=X.nd[i].p;if(p[1]>RY-112&&Math.hypot(p[0]-X.C[0],p[2]-X.C[2])>coreR(p[1]-RY)-4&&dist(p,b.p)<RAD*TPR(i/(N-1))*.8)return true}return false}
