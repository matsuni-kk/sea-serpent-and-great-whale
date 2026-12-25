// ボス「根の機械」。根で地面をつかんで立つ古代の機械。8本の根は、枯れた蔓でところどころつながっている
// 風上の根に火をつけると、つながった根が風下へ順に燃える。1つの火が3本以上へ続くと立っていられず倒れ、胸の炉が開く。10秒で水を吸い上げて消し、根を生やし直す
// 3本続かなかった火は、すぐ水で消される。その根はしばらく湿って燃えない。手当たり次第に点けても倒せない
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,rng}from'../../math.js';import{AR,RY}from'./plan.js';
export const NR=8,BODY=104,DRY=10,NEED=3,WET=8,EYES=[[62,13,-3],[-62,13,-3],[0,36,-45]]; // 根の数・胴の高さ・消えるまでの秒・倒れるのに要る本数・湿る秒・脇の的(左右の水の玉と額)の位置[右,上,後ろ]
const ang=i=>i/NR*6.2832+.2;
// 根の形。u=0 胴 → 1 先。k=しおれ具合 0..1  sl=振り上げ・叩きつけ {a,y}
// 根の曲がり。叩きつけは、この曲がりを差し引いて先を自機へ合わせる
const bend=(i,u)=>.10*Math.sin(i*2.4)*u+.05*Math.sin(u*7+i);
// 脚の曲線 [胴の中心からの水平距離, 高さ]。胴の腹の中から出て、肩の高さまで持ち上がり、外側へ下りて地面をつかむ。u は長さで等分
const CV=(()=>{const P=[[24,64],[54,72],[86,87],[116,80],[137,50],[147,24],[151,5]],c=(a,b,d,e,t)=>.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t),Q=[];for(let i=0;i<P.length-1;i++)for(let k=0;k<24;k++){const g=j=>P[Math.max(0,Math.min(P.length-1,i+j))];Q.push([0,1].map(n=>c(g(-1)[n],g(0)[n],g(1)[n],g(2)[n],k/24)))}Q.push(P.at(-1));const L=[0];for(let i=1;i<Q.length;i++)L.push(L[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));const o=[];for(let k=0,i=1;k<=48;k++){const l=L.at(-1)*k/48;while(i<L.length-1&&L[i]<l)i++;const t=(l-L[i-1])/(L[i]-L[i-1]||1);o.push([0,1].map(n=>Q[i-1][n]+(Q[i][n]-Q[i-1][n])*t))}return o})();
export function rootP(C,i,u,lift=0,sw=0,o=[0,0,0]){const a=ang(i)+bend(i,u)+sw*u*u,k=u*(CV.length-1),j=Math.min(CV.length-2,k|0),c=k-j,A=CV[j],D=CV[j+1],r=lerp(A[0],D[0],c)+9*Math.sin(i*3.1)*u,y=lerp(A[1],D[1],c)+3*Math.sin(i*2.1)*Math.sin(3.14*u)+lift*u*u*(1.1-.1*u);o[0]=C[0]+Math.cos(a)*r;o[1]=y;o[2]=C[2]+Math.sin(a)*r;return o}
export const RRAD=u=>lerp(9,6.4,u);
// 根と、根をつなぐ房(2つずつ)。g=-1 根 g=-2 つなぎ
export function rootNodes(C,b){const N=[];for(let i=0;i<NR;i++){const a=rootP(C,i,.42,0,0,[]),e=rootP(C,i,.97,0,0,[]);N.push({i:b+i,g:-1,k:2,j:i,s:1e9,l:0,v:0,a,b:e,p:rootP(C,i,.72,0,0,[]),h:0,r:8,nx:[],sd:i*.37%1})}
 for(let i=0;i<NR;i++)for(let q=0;q<2;q++){const t=lerp(ang(i),ang(i)+6.2832/NR,(q+1)/3),r=150,p=[C[0]+Math.cos(t)*r,66-9*(q?1:1)+4*Math.sin(i*2+q),C[2]+Math.sin(t)*r];N.push({i:b+NR+i*2+q,g:-2,k:1,j:i,q,s:1e9,l:0,v:0,a:p,b:p,p,h:0,r:7,nx:[],sd:(i*.53+q*.21)%1})}return N}
const link=(n,o)=>{const p=n.k===2?n.p:n.a,q=o.k===2?o.p:o.a;return[o.i,dist(p,q)*.86,norm(sub(q,p))]};
// つなぎ直す。cut=切れている所(根iとi+1の間)
export function relink(L,cut){const R=L.R,at=(i,k)=>k<0?R[(i+NR)%NR]:R[NR+((i+NR)%NR)*2+k];for(const n of R){n.nx=[];n.off=n.k===1&&cut.has(n.j);n.wet=n.off||n.wet_}
 for(let i=0;i<NR;i++){if(cut.has(i))continue;const C=[at(i,-1),at(i,0),at(i,1),at(i+1,-1)];for(let k=0;k<3;k++){C[k].nx.push(link(C[k],C[k+1]));C[k+1].nx.push(link(C[k+1],C[k]))}}}
export function enter(f){const G=f.g_,W=G.F,X={k:'root',name:'根の機械',en:'ROOT ENGINE',act:'in',t:0,T:0,C:f.C.AC,p:[f.C.AC[0],BODY,f.C.AC[2]],rr:rng((f.play*60|0)+5),n:0,tilt:0,op:0,rs:Array.from({length:NR},(_,i)=>({st:0,t:0,dry:1,lift:0,sw:0})),draw:1,wk:0,m:'',mt:0,falls:0,wT:15,drink:0,cut:new Set()};
 W.ring=1;W.rt=1;W.rs=1;W.nr=null;W.puff=[];W.q=[];for(const n of W.L.R){W.t0[n.i]=-1;n.wet_=0}cuts(X);relink(W.L,X.cut);
 X.core=f.unit('core',{own:X,m:'x',on:false});X.mouth=X.core;X.eye=[0,1,2].map(i=>f.unit('eye',{own:X,m:'x',on:false,i}));X.bars=()=>[[X.core.hp/X.core.max,4,!X.core.on],...X.eye.map(e=>[e.hp/e.max,.6,!e.on])];X.label=()=>[String(Math.ceil(X.core.hp/X.core.max*100)),'%'];f.boss_(X);return X}
// 切れ目を2か所。間に3本以上の根が残るようにする
const cuts=X=>{const a=X.rr()*NR|0,b=(a+(X.rr()<.5?4:5))%NR;X.cut=new Set([a,b])};
export const count=X=>X.rs.reduce((s,r)=>s+(r.st===1||r.st===2?1:0),0);
// 弾を吐く所: 額の目のあいだ
const brow=X=>add(mad(X.p,X.f||[0,0,1],50),[0,34,0]);
const yaw=(X,p)=>Math.atan2(p[2]-X.C[2],p[0]-X.C[0]);
export function tick(f,dt){const X=f.X,G=f.g_,W=G.F,c=X.core;/* 立っている間は炉の口が狭く、4割しか通らない。倒せば全部通る */if(X.act==='stand'&&c.h_>c.hp&&c.hp>0)c.hp+=(c.h_-c.hp)*.6;const hp=c.hp/c.max,go=a=>{X.act=a;X.t=0;X.sh=0};X.t+=dt;X.T+=dt;const rage=sat((X.T-95)/30);
 // 根の様子: 燃える → 炭 → 水を吸って生え直す
 let nb=0,nc=0;const cn=new Map();for(let i=0;i<NR;i++){const r=X.rs[i],n=W.L.R[i],t0=W.t0[n.i];if(r.wet>0&&(r.wet-=dt)<=0){n.wet_=0;n.wet=n.off}if(t0>=0&&r.st===0){r.st=1;r.t=0;r.c=W.ci[n.i];f.emit('rootf',{p:n.p,i});if(X.act!=='die')f.damage(c,c.max*.006,null,n.p,1)}if(r.st){r.t+=dt;if(r.st===1&&r.t>1.6)r.st=2;if(r.t<DRY){nb++;const q=cn.get(r.c)||cn.set(r.c,[0,9]).get(r.c);q[0]++;q[1]=Math.min(q[1],r.t);nc=Math.max(nc,q[0])}else if(X.act!=='down'&&X.act!=='fall'){r.st=0;r.t=0;W.t0[n.i]=-1;f.emit('drink',{p:n.b,i})}}
  r.hot=r.st===1?1:r.st===2?Math.max(0,1-r.t/6):0}
 if(X.act!=='down'&&X.act!=='fall')for(const n of W.L.R)if(n.k===1&&W.t0[n.i]>=0&&f.t-W.t0[n.i]>DRY)W.t0[n.i]=-1;
 // 続かなかった火: 水を吸って消し、湿らせ、弾で返す
 if(X.act==='stand'&&!X.fell)for(const[c,q]of cn)if(q[0]<NEED&&q[1]>2.2&&!W.q.some(o=>o.c===c)){for(let i=0;i<NR;i++){const r=X.rs[i],n=W.L.R[i];if(r.st&&r.c===c){r.st=0;r.t=0;r.wet=WET;W.t0[n.i]=-1;n.wet_=1;n.wet=true;nb--;f.emit('drink',{p:n.b,i,wet:1})}}f.fan(brow(X),1.9,5,15,0);X.bad=(X.bad||0)+1;/* でたらめに焼き続けると、吸った水で炉の傷がふさがる */if(X.bad>12&&c.hp>0)c.hp=c.h_=Math.min(c.max,c.hp+c.max*.025)}
 // かわす物が無いのに宙返りを続けると、目を離したすきに水を吸って炉の傷を4%ふさぎ、撃ち返す(倒れている間の分は、起きてから)。1回目は見逃す。叩きつけと光線をかわす宙返りは数えない
 X.ln=Math.max(0,(X.ln||0)-dt/30);X.pw=(X.pw||0)-dt;if(f.lp>.3){if(!X.lq){X.lq=1;if(X.act!=='in'&&X.act!=='die'&&!(X.do==='slam'&&X.dt>.3&&X.dt<1.35)&&X.do!=='beam'&&++X.ln>1.6)X.pay=(X.pay||0)+1}}else{X.lq=0;if(X.pay>0&&X.pw<=0&&X.act==='stand'&&c.hp>0){X.pay--;X.pw=.8;f.fan(brow(X),2.1,5,11,0);c.hp=c.h_=Math.min(c.max,c.hp+c.max*.04);for(let i=0;i<NR;i+=2)f.emit('drink',{p:W.L.R[i].b,i,wet:1})}}
 X.nb=nb;X.want=0;let open=0,til=0;
 if(X.act==='in'){open=0;X.rise=smooth(.2,3.2,X.t);if(X.t>1&&!X.r1){X.r1=1;f.emit('quake',{p:X.p})}if(X.t>3.6)go('stand')}
 else if(X.act==='stand'){X.rise=1;if(nc>=NEED&&!X.fell){X.fell=1;go('fall');X.m='';f.beam=null;X.charge=0;f.B=[];f.stop(0,0,'topple');f.emit('topple',{p:X.p.slice()})}else{if(nb<1)X.fell=0;
   X.cd=(X.cd??1.2)-dt;
   if(!X.do){if(X.cd<=0){/* 1度倒した後は、叩きつけが2本続けて来る */const tw=X.tw===1,k=tw?0:X.n++;X.tw=tw?2:0;X.do=tw?'slam':['spit','slam','spit','beam','seed','slam','spit','beam'][k%8];if(X.do==='beam'&&hp>.86)X.do='spit';X.dt=0;X.sh=0;X.ds=X.rr()<.5?-1:1;if(X.do==='slam')aimSlam(f,X)}}
   else act(f,X,dt,hp,rage);open=X.do==='spit'?smooth(.25,.7,X.dt)*smooth(2.5,2.2,X.dt):X.do==='beam'?smooth(.1,.5,X.dt):0}}
 else if(X.act==='fall'){til=1;open=smooth(.5,1.1,X.t);clearSlam(X);if(X.t>1.1){go('down');X.wk=5.6;X.falls++;f.damage(c,c.max*.03,null,c.p,1);if(f.shield<=3&&!X.aid){X.aid=1;f.drop(c,'S')}}}
 else if(X.act==='down'){til=1;open=1;X.wk-=dt;if(X.wk<=0){X.wk=0;go('drink');f.emit('drinkall',{p:X.p.slice()})}}
 else if(X.act==='drink'){til=1-smooth(.4,1.8,X.t);open=0;if(X.t>1.9){for(const r of X.rs){r.st=0;r.t=0;r.wet=0}for(const n of W.L.R){W.t0[n.i]=-1;n.wet_=0}cuts(X);relink(W.L,X.cut);X.fell=0;X.do=null;X.cd=.9;go('stand');/* 起き上がりに、吸った水を返す。倒すほど幅が広い */f.fan(brow(X),1.9,Math.min(9,3+2*X.falls),14,0)}}
 else if(X.act==='die'){til=1;open=1;if((X.bt=(X.bt||0)-dt)<=0&&X.t<4){X.bt=.14;const i=X.rr()*NR|0;f.emit('blow',{p:rootP(X.C,i,X.rr()*.8,0,0,[]),k:.6+X.rr()*.8})}if(X.t>5.2){f.X=null;f.win_();return}}
 X.tilt=damp(X.tilt,til,til>X.tilt?3.4:2.2,dt);X.op=damp(X.op,open,open>X.op?11:8,dt);
 // 胴: 自機の方へゆっくり向く。倒れると沈む
 const ty=yaw(X,f.p);X.yaw??=ty;X.yaw+=Math.atan2(Math.sin(ty-X.yaw),Math.cos(ty-X.yaw))*Math.min(1,dt*(X.act==='stand'?1.9:X.act==='down'?1.3:.5));const F=[Math.cos(X.yaw),0,Math.sin(X.yaw)];X.f=F;X.p=[X.C[0],BODY*(X.rise??1)-(1-(X.rise??1))*78-30*X.tilt+1.5*Math.sin(X.T*1.3),X.C[2]];
 c.p=add(mad(X.p,F,38+4*X.op),[0,6*X.tilt,0]);c.on=X.op>.45&&c.hp>0&&X.act!=='in';const rt=norm(cross(F,[0,1,0]));X.eye.forEach((e,i)=>{const g=EYES[i];e.p=add(add(mad(X.p,F,-g[2]),mul(rt,g[0])),[0,g[1],0]);e.on=e.hp>0&&X.act!=='in'&&X.act!=='die'});
 // 風は約15秒ごとに逆へ。変わる前に葉が裏返る
 if(X.act==='stand'&&(X.wT-=dt)<=0&&W.wt<=0){X.wT=15;W.wt=1.5;f.emit('windw',{w:mul(W.w,-1),k:-1})}
 for(const r of X.rs){if(!r.sl){r.lift=damp(r.lift,0,3,dt);r.sw=damp(r.sw,0,3,dt)}}
 // 95秒を過ぎると弾が増える。待つだけでは勝てない
 if(X.T>95&&X.act!=='die'&&f.phase==='play'){if(!X.rage){X.rage=1;f.emit('rage',{p:X.p.slice()})}if((X.rg=(X.rg??1.5)-dt)<=0){X.rg=Math.max(.6,2.0-1.4*rage);f.fan(brow(X),1.8,5,15,0)}}
 if((X.gn=(X.gn??5)-dt)<=0&&X.act!=='die'){X.gn=f.E.filter(e=>!e.own).length>3?4:13;if(X.gn>4)f.squad('seed',6,'sky',X.rr()<.5?1:-1,'B')/* 盾が戻るのは、根を倒した時だけ。待っていても戻らない */}
 if(c.hp<=0&&X.act!=='die'&&f.phase==='play'){X.m='';f.kill_(X.p.slice(),20000);X.act='die';X.t=0;clearSlam(X);f.E=f.E.filter(e=>e.own)}c.h_=c.hp}
const clearSlam=X=>{for(const r of X.rs)r.sl=0;X.do=null;X.cd=1;X.lane=null};
// 叩きつけ: 自機の行く先にいちばん近い、焼けていない根
function aimSlam(f,X){const th=f.th-f.w*1.5,g=i=>Math.abs(Math.atan2(Math.sin(ang(i)-th),Math.cos(ang(i)-th)));let b=-1,m=9;for(let i=0;i<NR;i++)if(X.rs[i].st===0&&g(i)<m){m=g(i);b=i}if(b<0||m>.75){X.do='spit';return}X.sl=b;X.rs[b].sl=1;X.lane={i:b,th,t:0}}
function act(f,X,dt,hp,rage){X.dt+=dt;const t=X.dt,c=X.core,easy=!X.falls&&X.T<65/* 1度倒すまでは手を覚える時間。65秒で終わる */,end=k=>{X.do=null;X.cd=k*(1-.35*rage)*(hp<.45?.75:1)*(easy?1.45:Math.max(.55,1-.15*X.falls))}/* 倒すたびに、次の手までが短くなる */;
 if(X.do==='spit'){if(X.sh<1&&t>.62){X.sh=1;f.emit('mouth',{p:c.p});f.fan(c.p,1.9,easy?3:5,20,X.n%2?8:0)}if(X.sh<2&&t>1.35){X.sh=2;f.fan(c.p,1.9,hp<.35||X.falls>1?5:3,30,X.n%2?-6:6)}if(X.sh<3&&t>2.0&&(hp<.55||X.falls)){X.sh=3;f.shoot(c.p,1.6,0,0)}if(t>2.5)end(.9)}
 else if(X.do==='slam'){// 0.95秒、根の先が持ち上がって光る。その間に離れる
  const r=X.rs[X.sl],L=X.lane;if(!r||r.st){clearSlam(X);return}L.t=t;const up=smooth(0,.8,t),dn=smooth(1.0,1.26,t);if(t<.72){const w=f.th-f.w*(1.20-t);L.th+=(Math.atan2(Math.sin(w-L.th),Math.cos(w-L.th)))*Math.min(1,dt*12);L.h=f.h;L.l=f.l}r.sw=(Math.atan2(Math.sin(L.th-ang(X.sl)),Math.cos(L.th-ang(X.sl)))-bend(X.sl,.96))/.92*smooth(.1,.9,t)*(1-smooth(1.9,2.5,t));r.lift=(150*up-(150-76-L.h)*dn)*(1-smooth(1.7,2.4,t));r.ex=smooth(.1,.9,t)*(1-smooth(1.7,2.4,t));
  if(X.sh<1&&t>1.0){X.sh=1;f.emit('slam',{p:tip(X,X.sl)})}if(t>1.02&&t<1.34&&!X.hit&&f.phase==='play'){for(let u=.6;u<=1;u+=.08){const q=rootQ(X,X.sl,u);if(dist(q,f.p)<RRAD(u)+5){X.hit=1;f.why='根';f.hurt(easy?1:2,q);/* 先に大きく見える手は、光線と同じだけ痛い */f.why=null;break}}}if(t>2.4){r.sl=0;X.hit=0;X.lane=null;end(.8);if(X.falls&&X.tw!==2){X.tw=1;X.cd=.2}}}
 else if(X.do==='seed'){// 綿毛を風上から流す。火をつければ味方の火、放っておけば邪魔
  if(X.sh<1&&t>.6){X.sh=1;f.squad('seed',7,'cross',X.ds,'');f.emit('puffs',{p:X.p.slice()})}if(t>1.5)end(1.2)}
 else if(X.do==='beam'){X.op=Math.max(X.op,.5);if(t>.5&&X.m!=='out')f.maw(X,c,dt,{tf:1.2,tc:3.2,need:80,next:()=>'out',fan:()=>f.fan(c.p,2,5,26,6)});if(X.m==='out'||t>14){X.m='';X.charge=0;end(1.6)}}}
// 今の姿勢での根の点。振り下ろす根は輪まで伸びる
export function rootQ(X,i,u,o=[0,0,0]){const r=X.rs[i],q=rootP(X.C,i,u,r.lift||0,r.sw||0,o),e=(r.ex||0)*Math.pow(u,2.2)*(AR+3-150)/150;q[0]+=(q[0]-X.C[0])*e;q[2]+=(q[2]-X.C[2])*e;const w=X.tilt*(1-Math.pow(u,1.8));q[1]-=30*w;const re=1-(X.rise??1);if(re>0)q[1]-=re*(60+60*(1-u));return q}
export const tip=(X,i)=>rootQ(X,i,1,[0,0,0]);
// 自機の弾が胴に当たったか
export function hitBody(f,b){const X=f.X;if(!X||X.act==='in')return false;const d=sub(b.p,X.p);return(d[0]*d[0]+d[2]*d[2])/(43*43)+(d[1]-4)*(d[1]-4)/(58*58)<1}
