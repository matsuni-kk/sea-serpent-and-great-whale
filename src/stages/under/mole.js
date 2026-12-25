// ボス「土竜」。中央の柱の中を掘り進み、穴から顔を出して撃つ。穴の近くの結晶を割ると、光の槍が刺さって口が開いたまま止まる
// 動き: in=床から跳び出して柱へ潜る dig=掘り進む(砂ぼこり・先端の熱・音で場所を示す) peek=顔を出す ram=輪を横切って体当たり back=床下を戻る beam=溶けた光を吐く
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,mix3,rng}from'../../math.js';import{RY,AR,RC,coreR}from'./cave.js';
export const N=15,SEG=8.6,RAD=11.5; // 胴の節の数・間隔・太さ
export const TPR=u=>(.80+.42*Math.sin(Math.PI*Math.min(1,u*1.25+.12)))*(1-.62*smooth(.55,1,u)); // 肩で太く、尾へ細い
// 通る点を結ぶ曲線を、頭からの長さで引けるようにする
export function curve(P){const p=[],L=[0],n=P.length,g=k=>P[clamp(k,0,n-1)];for(let i=0;i<n-1;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);for(let j=0;j<16;j++){const t=j/16,t2=t*t,t3=t2*t;p.push([0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3)))}}p.push(P[n-1]);for(let i=1;i<p.length;i++)L.push(L[i-1]+dist(p[i],p[i-1]));
 return{L:L.at(-1),at(d){const m=p.length-1;if(d<=0){const f=norm(sub(p[1],p[0]));return[mad(p[0],f,d),f]}if(d>=L[m]){const f=norm(sub(p[m],p[m-1]));return[mad(p[m],f,d-L[m]),f]}let a=0,b=m;while(b-a>1){const k=a+b>>1;L[k]<=d?a=k:b=k}const t=(d-L[a])/(L[b]-L[a]||1),f0=norm(sub(p[b],p[a])),f1=norm(sub(p[Math.min(m,b+1)],p[Math.max(0,a-1)]));return[mix3(p[a],p[b],t),norm(mix3(f0,f1,.5))]}}}
const sp=(X,a,v,k=0)=>{const r=coreR(v)+k;return[X.C[0]+Math.cos(a)*r,RY+v,X.C[2]+Math.sin(a)*r]};
const PEEL={n:60,t:.5,k:2}; // はがれるまでの量・急ぐ秒・急ぐ倍率
export function enter(f){const X={k:'mole',name:'土竜',en:'DRILL MOLE',act:'in',t:0,T:0,C:f.C.AC,p:[0,0,0],nd:[],n:0,rr:rng((f.play*60|0)+9),jaw:0,spin:8,hot:0,dust:0,rep:1,draw:1,stn:0,mt:0,m:'',wk:0};
 X.maw=f.unit('maw',{own:X,m:'x',on:false});X.cl=[-1,1].map(e=>f.unit('claw',{own:X,m:'x',on:false,sd:e}));X.mouth=X.maw;X.lump=f.unit('lump',{own:X,m:'x',on:false});
 X.bars=()=>[[X.maw.hp/X.maw.max,4,!X.maw.on],...X.cl.map(e=>[e.hp/e.max,.8,!e.on])];X.label=()=>[String(Math.ceil(X.maw.hp/X.maw.max*100)),'%'];
 X.bait=(f,q)=>(X.act==='peek'||X.act==='beam')&&X.out>18&&X.stn<9&&dist(q.p,X.ex)<104?X.p:null;X.speared=(f,q)=>spear(f,X,q);
 // 登場: 柱の手前の床を破って跳び、柱の上へ頭から潜る
 const a=f.a0,A=a-.62,B=a+.30;X.cv=curve([sp(X,A,-150,60),sp(X,A,-96,74),sp(X,a-.40,-10,86),sp(X,a-.10,62,78),sp(X,a+.14,66,34),sp(X,B,34,-6),sp(X,B+.1,-10,-50)]);X.u=-20;X.hole=sp(X,A,-108,70);X.a=B;X.v=34;f.boss_(X);return X}
function spear(f,X,q){const m=X.maw;X.stn++;X.wk=X.cl.every(c=>c.hp<=0)?3.4:2.9;if(X.act==='beam'){f.beam=null;X.charge=0}X.act='peek';X.pt=1;X.op=true;f.B=[];f.stop(0,0,'spear');f.emit('stun',{p:X.p.slice()});f.damage(m,m.max*.045,null,X.p,1);if(X.stn%3===0&&f.shield<=3&&(X.aid=(X.aid||0)+1)<=2)f.drop(m,'S')}
// 次に顔を出す場所。自機から見える面で、残っている結晶の近くを選びやすい
function pick(f,X,wide=.55){const G=f.g_,L=G.L.filter(q=>q.ring&&G.c[q.i].st<2),lead=f.th-f.w*(X.act==='dig'?2.6:1.6);let b=null,m=-1e9;for(let i=0;i<7;i++){const a=lead+(X.rr()-.5)*2*wide,v=lerp(-34,58,X.rr()),p=sp(X,a,v);let d=1e9;for(const q of L)d=Math.min(d,dist(q.p,p));const k=(d>26&&d<78?1.2:0)-Math.abs(a-lead)*.5+X.rr()*1.1;if(k>m){m=k;b=[a,v,d]}}return b}
const hole=(f,X,a,v)=>{const c=[Math.cos(a),0,Math.sin(a)],to=norm(add(mul(c,1),[0,v<0?.35:-.12,0])),e=sp(X,a,v,-3),sd=X.rr()<.5?-1:1,s=[-c[2]*sd,0,c[0]*sd];X.ex=e;X.a=a;X.v=v;X.nr=to;/* 出てからは横へ曲がり、自機に胴の横顔を見せる */X.cv=curve([mad(mad(e,c,-60),s,34),mad(mad(e,c,-34),s,12),e,add(mad(e,to,25),mul(s,-3)),add(mad(e,to,45),add(mul(s,-17),[0,3,0])),add(mad(e,to,58),add(mul(s,-42),[0,-3,0]))]);X.e0=dist(mad(mad(e,c,-60),s,34),mad(mad(e,c,-34),s,12))+dist(mad(mad(e,c,-34),s,12),e)};
export function tick(f,dt){const X=f.X;X.bo=Math.max(0,(X.bo||0)-dt);X.t+=dt*(X.bo>0&&(X.act==='back'||X.act==='dig'&&X.t<X.dT-1.05)?PEEL.k:1);X.T+=dt;const m=X.maw,hp=m.hp/m.max,W=X.T,G=f.g_,rg=sat((X.T-118)/50),go=a=>{X.act=a;X.t=0;X.pt=0;X.sh=0;X.sp=0},cn=X.cl.filter(c=>c.hp>0).length;let jaw=.04,spin=7,op=false;
 X.dust=damp(X.dust,0,5,dt);X.hot=damp(X.hot,0,3,dt);X.rk=damp(X.rk||0,0,4,dt);
 if(X.act==='in'){X.u=lerp(-20,X.cv.L+N*SEG+16,smooth(.35,3.9,X.t)*.55+.45*sat((X.t-.35)/3.55));jaw=smooth(1.1,1.5,X.t)*smooth(2.5,2.1,X.t)*.9;spin=26;X.dust=X.t<1.2?1:.2;if(X.t>4.2){go('dig');next(f,X,hp)}}
 else if(X.act==='dig'){// 柱の表面のすぐ裏を掘る。mk=いま頭がある所
  const T=X.dT,u=sat(X.t/(T-1.05)),k=smooth(0,1,u);X.mk=sp(X,lerp(X.a1,X.a,k),lerp(X.v1,X.v,k)+16*Math.sin(3.14*k)*X.bw,1);X.p=mad(X.mk,norm(sub(X.C,[X.mk[0],X.C[1],X.mk[2]])),14);X.dust=u<1?.75:1;X.rk=.5;spin=30;if((X.sp||0)<3&&X.t>.35+.55*(X.sp||0)&&X.t<T-.9){const k=(X.n+X.sp)%2?1:-1,w=15-X.sp*1.5;X.sp++;f.shoot(X.lump.p,1.75,w,4*k);f.shoot(X.lump.p,1.95,-w,-4*k)}if(X.t>T-1.05){if(!X.sh){X.sh=1;f.emit('hot',{p:X.ex.slice()})}X.hot=Math.max(X.hot,sat((X.t-T+1.05)/.9))}X.u=-60;
  if(X.t>T){const g=X.nxt;if(g==='ram')go('ram');else if(g==='beam'){go('beam');X.m='';X.took=0;X.st=X.st||0}else go('peek');X.n++;f.emit('burst2',{p:X.ex.slice(),n:X.nr})}}
 else if(X.act==='peek'){X.pt??=0;const out=X.e0+58;if(X.wk>0){X.wk-=dt;op=true;jaw=.95+.05*Math.sin(X.T*9);spin=1.5;X.u=damp(X.u,out+6,3,dt);X.sag=damp(X.sag||0,1,3,dt);if(X.wk<=0){X.t=2.5;f.emit('open',{})}}
  else{X.sag=damp(X.sag||0,0,4,dt);const t=X.t,L=2.75+(cn?0:.7)+(X.dry?.9:0);/* 結晶を使い切った後は、口を長く開ける */X.u=t<L?lerp(X.u,out+4*Math.sin(X.T*3),1-Math.exp(-(t<.3?11:7)*dt)):X.u-190*dt;op=t>.62&&t<L;jaw=op?.72+.08*Math.sin(X.T*7):t<.62?.05:.1;spin=t<.5?34:10;
   if(X.sh<1&&t>.80){X.sh=1;f.fan(X.p,1.95,hp<.25?5:4,24,X.n%2?9:0)}if(X.sh<2&&t>1.55&&hp<.8){X.sh=2;for(let i=0;i<(hp<.25?2:1);i++)f.Q.push({t:i*.24,f:()=>f.X===X&&m.hp>0&&f.shoot(X.p,1.7,(f.r()-.5)*9,(f.r()-.5)*7)})}
   if(X.sh<3&&t>2.1&&rg>.05){X.sh=3;f.fan(X.p,1.7,5+Math.round(rg*6),34,-8)}
   if(t>L&&X.u<X.e0-26){go('dig');next(f,X,hp)}}}
 else if(X.act==='ram'){// 1.15秒、穴の縁が焼けて通り道が見える。そのあと輪を横切り、外の壁へ潜る
  X.m='ram';X.mt=X.t;if(X.t<1.15){X.u=lerp(0,X.e0+14,smooth(0,.5,X.t));spin=40;X.hot=1;jaw=.05;if(X.t<.68||!X.lane)aimRam(f,X)}else{if(X.sh<1){X.sh=1;X.rh=0;f.emit('ram',{p:X.p.slice()})}X.u+=lerp(150,330,sat((X.t-1.15)/.3))*dt;spin=44;jaw=.0;
   if(!X.rh&&f.phase==='play')for(const[i,q]of X.nd.entries())if(dist(q.p,f.p)<RAD*TPR(i/(N-1))+2.2){X.rh=1;f.why='突進';f.hurt(1,q.p);f.why=null;break}
   if(X.u>X.cv.L+N*SEG+20){X.m='';go('back');X.lane=null}}}
 else if(X.act==='back'){const u=sat(X.t/1.7),a=X.a+.0;X.mk=[lerp(X.wl[0],X.C[0]+Math.cos(a)*92,u),RY-108,lerp(X.wl[2],X.C[2]+Math.sin(a)*92,u)];X.p=X.mk;X.dust=1;X.rk=.4;X.u=-60;if(X.t>1.7){X.a1=X.a;X.v1=-60;go('dig');next(f,X,hp)}}
 else if(X.act==='beam'){// 上半身を出したまま、撒く → 溜める → 光を吐く。溜めの間に撃ち込むか、槍を刺すと止まる
  const out=X.e0+62;X.u=damp(X.u<0?0:X.u,X.m==='out'?-50:out,X.m==='out'?3.2:6,dt);op=!!X.op;const wk0=X.wk;if(X.m!=='out'){if(X.t>.5)f.maw(X,m,dt,{tf:1.2,tc:3.3,need:70+20*(cn>0),next:()=>'out',fan:()=>f.fan(X.p,2,5,26,6)});op=!!X.op}else{X.charge=0;if(X.u<X.e0-20){X.m='';go('dig');next(f,X,hp)}}
  jaw=X.m==='chg'?.45+.4*(X.charge||0):X.m==='beam'?1:X.wk>0?.95:.12;X.sag=damp(X.sag||0,X.wk>0?1:0,3,dt);spin=X.wk>0?2:16;void wk0}
 else if(X.act==='die'){jaw=.6+.4*Math.sin(X.t*13)*smooth(3,0,X.t);spin=lerp(60,0,sat(X.t/2.6));X.u=X.t<1.7?damp(X.u,X.e0+70,3,dt):X.u+60*(X.t-1.7)*dt;X.fall=Math.max(0,X.t-1.9);X.sag=damp(X.sag||0,1,2,dt);if((X.bt=(X.bt||0)-dt)<=0&&X.t<4.2){X.bt=.13;const q=X.nd[Math.floor(X.rr()*N)];if(q)f.emit('blow',{p:q.p,k:.6+X.rr()*.7})}if(X.t>5.4){f.X=null;f.win_();return}}
 X.out=X.u-(X.e0||0);X.jaw=damp(X.jaw,jaw,op||X.act==='die'?9:14,dt);X.spn=damp(X.spn??spin,spin,3,dt);X.sa=(X.sa||0)+X.spn*dt;
 body(f,X,dt);const vis=X.out>16&&X.act!=='in'&&X.act!=='die';m.on=(vis&&op||X.act==='in'&&X.t>.9&&X.t<2.7)&&m.hp>0;/* 登場の跳びの間も、開いた口を撃てる */m.p=X.p;for(const c of X.cl){c.on=vis&&c.hp>0&&X.act!=='ram';const q=X.nd[2],r=norm(cross(q.f,[0,1,0]));c.p=mad(q.p,r,c.sd*16)}
 // 岩の盛り上がり。撃つと岩がはがれて掘る先を急ぎ、早く顔を出す。狙う点は、柱(床)の表面から少し手前
 {const L=X.lump,d=norm(sub(X.mk||X.C,[X.C[0],(X.mk||X.C)[1],X.C[2]]));L.gd=0;L.on=!!X.mk&&m.hp>0&&(X.act==='dig'&&X.t<X.dT-1.05||X.act==='back'&&X.t>.25);if(L.on){L.p=mad(X.mk,X.act==='back'?[0,1,0]:d,5);if(L.max-L.hp>=PEEL.n){L.hp=L.max;X.bo=PEEL.t;X.pl=(X.pl||0)+1;f.emit('peel',{p:L.p.slice(),n:X.act==='back'?[0,1,0]:d})}}}
 // 118秒を過ぎると天井が落ち始め、弾が増える。狙わずに粘るだけでは勝てない
 if(X.T>118&&X.act!=='die'&&f.phase==='play'){if(!X.rage){X.rage=X.dry=1;f.emit('rage',{p:X.p.slice()})}if((X.rg=(X.rg??1.5)-dt)<=0){const lt=X.T>150;X.rg=lt?Math.max(.55,1.4-(X.T-150)*.02):Math.max(1.5,2.7-(X.T-118)*.02);const s=add(mad(f.p,f.f,120),[0,80,0]);f.fan(s,1.8,lt?6:3,lt?11:15,lt?(X.rr()-.5)*16:0)}}
 if((X.gn=(X.gn??2.2)-dt)<=0&&X.act!=='die'){X.gn=f.E.filter(e=>e.k==='gnat').length>3?4:15;if(X.gn>4)f.squad('gnat',5,'gnat',X.rr()<.5?1:-1,f.shield<=3&&(X.sup=(X.sup||0)+1)<=1?'S':'B')}
 if(m.hp<=0&&X.act!=='die'&&f.phase==='play'){X.m='';f.kill_(X.p.slice(),20000);X.lane=null;f.E=f.E.filter(e=>e.own)}}
// 掘っている間に、次の場所と次の動きを決める
function next(f,X,hp){X.a1=X.a;X.v1=X.v;const c=pick(f,X),left=f.g_.L.filter(q=>q.ring&&f.g_.c[q.i].st<2).length;hole(f,X,c[0],c[1]);X.dry=X.rage||!left;X.bw=X.rr()<.5?-1:1;X.dT=X.n<1?1.7:hp<.4?2.1:hp<.7?2.45:2.8;const k=X.n%6;X.nxt=X.n<1?'peek':hp<.66&&k===3?'beam':k===2?'ram':'peek';X.rk=1;f.emit('digs',{p:X.ex.slice()});if(X.nxt==='ram'){X.lane=null}}
function aimRam(f,X){const T=Math.max(.1,1.15-X.t)+.62,th=f.th-f.w*T,c=[Math.cos(th),0,Math.sin(th)],rt=norm(cross(mul(c,-1),[0,1,0])),P=add(add(X.C,mul(c,AR)),add(mul(rt,f.l),[0,f.h+(RY-X.C[1]),0])),e=X.ex,d=norm(sub(P,e)),W=mad(P,d,RC-AR-12);X.wl=[W[0],RY-60,W[2]];X.cv=curve([mad(e,d,-60),mad(e,d,-30),e,mix3(e,P,.5),P,mad(P,d,90),add(W,[0,-14,0]),mad(add(W,[0,-24,0]),d,40)]);X.e0=60;X.lane=[e,P,W]}
function body(f,X,dt){const o=X.nd,sg=X.sag||0,fl=X.fall?X.fall*X.fall*34:0,nd=[];const[h,hf]=X.act==='dig'||X.act==='back'?[X.p,X.nr||[1,0,0]]:X.cv.at(X.u);
 for(let i=0;i<N;i++){const[p,q]=X.act==='dig'||X.act==='back'?[mad(h,hf,-20-i*SEG),hf]:X.cv.at(X.u-(i+.9)*SEG),k=Math.max(0,1-(i/4)),y=-13*sg*k*k-fl*(1-.03*i)+Math.sin(X.T*5-i*.8)*.7;nd.push({p:[p[0],p[1]+y,p[2]],f:q,pp:o[i]?.p})}
 X.nd=nd;if(X.act!=='dig'&&X.act!=='back')X.p=[h[0],h[1]-15*sg-fl,h[2]];X.f=norm(add(hf,[0,-.5*sg,0]))}
// 自機の弾が胴に当たったか
export function hitBody(f,b){const X=f.X;if(!X||X.act==='dig'||X.act==='back')return false;for(let i=1;i<X.nd.length;i++)if(X.cv&&X.u-(i+.9)*SEG>X.e0-6&&dist(X.nd[i].p,b.p)<RAD*TPR(i/(N-1))*.8)return true;return false}
