// 旗艦(全長600m)。動きと戦い方だけ。絵は ships.js
// 位置は自機に対する [前後, 左右, 上下]、向きは [首振り, 上げ下げ, 傾き]。噴射が先に光り、船体は遅れて動き出し、行き過ぎてから戻る。撃つと砲の側から押し戻される
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,qrot,qmul,qaxis}from'../../math.js';import{SUN,BOSS}from'./plan.js';
// 噴射は命令にすぐ応え(S.j。絵の噴射はこれを見る)、船体は0.3秒ほど遅れて動き出し(S.a_)、行き過ぎて戻る。lag=大きいほど早く付いてくる
const TOP={x:300,l:170,v:130,yaw:1.5,pit:.9,rol:2.2},foll=(o,k,g,w,dt,z=.72,lag=3.6)=>{const v=o.v_[k]||0;o.j[k]=damp(o.j[k]||0,clamp(w*w*(g-o[k])-2*z*w*v,-TOP[k],TOP[k]),18,dt);o.a_[k]=damp(o.a_[k]||0,o.j[k],lag,dt);o.v_[k]=v+o.a_[k]*dt;return o[k]+=o.v_[k]*dt};
// 時間で並べた形をつなぐ。[秒, つなぎ方, [前後,左右,上下,首振り,上げ下げ,傾き]]  s=なめらか o=すっと動いてじりじり深くなる(溜め) i=だんだん速く(振り)
const EZ={s:u=>u*u*(3-2*u),o:u=>.84*(1-(1-sat(u/.55))**2.6)+.16*u,i:u=>u**2.1,l:u=>u},O6=[0,0,0,0,0,0],plan=(K,t)=>{if(t<=K[0][0])return K[0][2];for(let i=1;i<K.length;i++)if(t<K[i][0]){const a=K[i-1],b=K[i],u=EZ[b[1]]((t-a[0])/(b[0]-a[0]));return a[2].map((x,j)=>lerp(x,b[2][j],u))}return K[K.length-1][2]};
// 待機: 流されては噴射で戻す。3.1秒ごとに置き直す場所。同じ強さで揺れ続けない
const KEEP=[[0,0,0,0,0,0],[30,15,-9,.055,-.022,.11],[-18,-9,11,-.035,.03,-.10],[12,9,4,.05,.012,.06],[-30,3,-10,-.01,-.03,-.05]],keep=(T,per=3.1)=>KEEP[(T/per|0)%5],mixA=(a,b,k)=>a.map((x,i)=>x*(1-k)+b[i]*k),sumA=(a,b)=>a.map((x,i)=>x+b[i]);
// 片舷の斉射(0=1発目): 外へ引いて腹を見せ、噴かして前へ出ながら甲板を自機へかぶせ、止まってから順に撃つ。撃つたびに押し戻され、最後に起き上がる
const RAKE=[[-3.3,'s',O6],[-2.1,'o',[-52,-40,22,-.09,.035,-.36]],[-1.75,'l',[-54,-41,23,-.09,.04,-.38]],[-1.0,'i',[34,38,-20,.17,-.06,.50]],[1.25,'l',[42,40,-22,.18,-.06,.52]],[3.0,'s',O6]];
// 向き直り(0=始まり): 逆へ少し溜め、艦首の横の噴射で回り始め、横腹を見せながら迫り、行き過ぎてから艦首を据える。値は自機に対するそのままの場所と向き
const TURN=[[0,'s',[540,20,20,.80,.03,.16]],[.55,'o',[530,10,14,.62,.06,.34]],[2.5,'i',[372,-30,30,2.35,-.02,-.46]],[3.5,'s',[372,20,40,3.40,.02,-.16]],[4.4,'s',[395,54,36,3.32,-.04,.14]]];
// 主砲の段。扇を撃つ間・溜め・撃つ間・息切れ。値は base からのずれ
const FAN=[[0,'s',[26,0,8,0,.05,-.10]],[.30,'o',[30,0,10,.02,.06,-.12]],[1.75,'l',[10,0,6,.05,.02,.05]],[2.5,'i',[-46,-8,-6,.12,-.08,.30]]],CHG=[[0,'s',[-46,-8,-6,.12,-.08,.30]],[.75,'o',[36,0,12,-.21,.09,-.14]],[1.1,'l',[36,0,12,-.21,.09,-.14]],[3.1,'s',[-64,-16,-10,-.23,.03,.03]],[4.6,'l',[-70,-16,-10,-.23,.03,.03]]],BEAM=[[0,'l',[-70,-16,-10,-.23,.03,.03]],[.7,'l',[-70,-16,-10,-.23,.03,.03]],[1.8,'o',[-24,-10,2,-.20,.05,.10]],[2.6,'s',[-40,-12,-4,-.18,.02,-.06]]],STUN=[[0,'s',[30,20,8,.36,.16,.52]],[1.3,'s',[52,32,-12,.46,.06,.70]],[2.2,'s',[10,6,0,.10,.04,.12]]];
// 体の座標 [前, 上, 右]。砲塔6(背中3つと右舷の下3つ。後ろの3つ→前の3つの順に壊す)・格納庫の砲3(右舷の後ろ)・主砲(艦首の2連装)。立体の実際の場所
export const TURP=[[-58,27,1],[-52,-43,32],[36,-43,31],[36,27,1],[122,27,1],[120,-45,38]],HATP=[[-108,-36,42],[-130,-36,42],[-152,-36,42]],GUNP=[274,-18,0];
export const ship0=f=>({x:-620,l:-150,v:170,yaw:0,pit:0,rol:.25,v_:{x:180,l:0,v:0},a_:{},j:{},t:0,m:'pass',kx:0,kl:0,kv:0,kr:0});
// 撃った反動。砲のある側から船体が押し戻される。砲の前後の位置ぶんだけ首も振られる。主砲(9)は艦首が跳ね上がる
const fire=(f,S,e,i=e.i)=>{const q=e.q0,v=S.v_,A=f.X.act;f.emit('gunfire',{p:e.p.slice(),i});if(i===9){v.x+=30;v.pit=(v.pit||0)+.055;v.rol=(v.rol||0)+(e.n9=-(e.n9||1))*.10;return}if(A==='flank'){v.l-=5.5;v.rol=(v.rol||0)-.085;v.yaw=(v.yaw||0)-q[0]*.00016}else{v.x+=5;v.rol=(v.rol||0)+.05;v.yaw=(v.yaw||0)-.012}};
// 部位が吹き飛んだ時。壊れた所から離れる向きへ、船体がまとめて投げ出される
const blown=(S,X,e)=>{const q=e.q0,v=S.v_,up=q[1]>0?1:-1,b=e.k==='cannon'?1.6:1;X.heel=1;v.l-=(X.act==='flank'?16:4)*b;v.x+=X.act==='flank'?6:18*b;v.v-=up*13*b;v.rol=(v.rol||0)-(q[2]>5||up>0?.42:-.42)*b;v.yaw=(v.yaw||0)-q[0]*.0011*b;v.pit=(v.pit||0)-up*q[0]*.0007*b;S.kr-=.35};
// 自機の影になる位置: 恒星の線上で距離D先。cl,cv=影の真ん中(画面の右・上)
const eclipse=(f,D,cl,cv)=>{const r=norm(cross(f.f,[0,1,0]));return[D*dot(SUN,f.f),D*dot(SUN,r)+cl,D*SUN[1]+cv]};
// 登場の前触れ: 恒星の前を横向きに横切って光を奪い、左をすれ違って後ろへ回り、頭の上を追い越しながら船底で恒星を覆う。[道のり, 恒星の線上の距離, 影の真ん中(右+), 上]
export const PASS0=17860,PASS1=20330;const PA=[[17860,1450,640,14],[18090,1150,380,8],[18460,900,70,0],[18880,760,-130,0],[19120,680,-250,0]],PB=[[18880,740,-190,150],[19150,590,-330,110],[19430,40,-350,70],[19630,-420,-170,124],[19700,-380,-90,130],[19840,-150,-46,130],[19990,90,-34,126],[20330,260,-60,112]];
const key=(A,s,j)=>{if(s<=A[0][0])return A[0][j];for(let i=0;i+1<A.length;i++)if(s<A[i+1][0]){const p=A[Math.max(0,i-1)],a=A[i],b=A[i+1],q=A[Math.min(A.length-1,i+2)],h=b[0]-a[0],t=(s-a[0])/h,m0=(b[j]-p[j])/(b[0]-p[0])*h,m1=(q[j]-a[j])/(q[0]-a[0])*h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[j]+(t3-t2)*m1}return A[A.length-1][j]};
function passBy(f,S,dt){const s=f.s,e=eclipse(f,key(PA,s,1),key(PA,s,2),key(PA,s,3)),k=smooth(18880,19120,s),p=[1,2,3].map((j,i)=>lerp(e[i],key(PB,s,j),k));['x','l','v'].forEach((n,i)=>{S.v_[n]=S.ps?clamp((p[i]-S[n])/Math.max(dt,1e-3),-600,600):0;S[n]=p[i]});S.ps=1;const y=-Math.PI/2*(1+smooth(18700,19260,s));S.yaw=s>19630?0:y;S.pit=0;S.rol=.10*Math.sin(S.t*.5)+.16*smooth(18740,19230,s)*(1-smooth(19400,19590,s))}
export function shipStep(f,dt){const S=f.g_.sh,X=f.X,F=f.g_.fl;S.t+=dt;if(!X&&f.s<PASS1&&(!S.ps||F.st==='idle'||F.st==='after')){passBy(f,S,dt);return}const T=S.t;let g=[260,-118,-4],a=[0,0,0],w=[.9,1.1,1.1],wa=1.3,z=.72,lag=3.6;const hide=F.st==='warn'||F.st==='burn';
 if(!X){// お披露目: 後ろの頭上から追い越し、恒星を隠す
  if(hide){g=eclipse(f,clamp(S.x+90,120,440),-112,0);g[0]=440;g[2]=Math.max(S.x<60?120:88,g[2]);w=[1.15,1.5,1.5]}else if(F.st==='idle'&&F.i<5){g=[-330,-70,125];w=[.8,.8,.8]}else{g=[520,-150,30];w=[.7,.7,.7]}a=[0,0,clamp(-S.v_.l*.004,-.4,.4)];z=.95;lag=8}
 else if(X.act==='flank'){const c=X.gx??-55,n=X.tur.filter(e=>e.hp>0).length,in_=1-smooth(1.0,2.6,X.T),tau=X.ra!==undefined&&X.ra<3.4?X.ra:n>1&&!(X.sw<=0)?-(X.sw+.8):-9,k=smooth(-3.2,-2.2,tau)*(1-smooth(2.4,3.3,tau));
  // 登場: 頭の上から横滑りで降りてきて、噴射で止まり、行き過ぎてから砲を構える
  const p=sumA(mixA(keep(X.T),O6,Math.max(k,in_)),plan(RAKE,tau+.55));
  g=[165-c+p[0]+40*in_,-120+p[1]+62*in_,6+p[2]+58*in_];a=[.015+p[3]+.12*in_,p[4]-.05*in_,-.05+p[5]+.46*in_+(X.heel||0)*-.10];w=[1.25+.3*k,1.25+.45*k,1.35+.3*k];wa=1.6+.5*k}
 else if(X.act==='shade'){const n=F.n%2?-1:1,u=((X.t-2.6)/6.8%1+1)%1,k=hide||X.t<2.6?0:smooth(.10,.42,u)*(1-smooth(.60,.92,u)),p=hide?O6:keep(X.t,3.4);S.nk=k;
  // 影の線の上で、遠ざかっては恒星を背に迫る。線の上なら、どこに居ても自機は影に隠れられる
  g=eclipse(f,590-170*k+.4*p[0],n*40+.7*p[1],n*(34-60*k)+p[2]);a=[.98-.20*k+p[3],p[4],-.06+.26*k+p[5]];w=[1.05,1.2,1.2];wa=1.25}
 else if(X.act==='turn'||X.act==='duel'){
  if(hide){g=eclipse(f,500,(F.n%2?-1:1)*(94+12*Math.sin(T*.5)),0);a=[Math.PI,.03*Math.sin(T*.7),.10*Math.sin(T*.45)];w=[1.0,1.1,1.1];wa=1.3}
  else if(X.act==='turn'){const p=plan(TURN,X.t+.35);g=p.slice(0,3);a=p.slice(3);w=[1.35,1.2,1.2];wa=1.9;lag=5}
  // 真正面を向くと砲口が目の顔に見える。艦首を少し外して伏せ、甲板と側面を見せる。撃つ時だけ正面へ据える
  else{const sd=X.n%2?-1:1,m=X.wk>0?plan(STUN,2.2-X.wk):X.m==='chg'?plan(CHG,X.mt+.25):X.m==='beam'?plan(BEAM,X.mt):plan(FAN,X.mt+.25),st=X.wk>0||X.m==='beam'||X.m==='chg'?0:1,p=keep(X.t,2.9),fl=X.m==='fan'?sd:X.fs??1;if(X.m==='fan')X.fs=sd;
   g=[388+m[0]+.4*p[0]*st,52*fl*.9+m[1]*fl+.6*p[1]*st,34+m[2]+.6*p[2]*st];a=[Math.PI+.21*fl+m[3]*fl-(X.m==='beam'||X.m==='chg'?.10*clamp(f.l/60,-1,1):0),-.06+m[4],(.08+m[5])*fl];w=X.m==='beam'?[1.1,1.1,1.1]:[1.4,1.3,1.35];wa=X.wk>0?1.4:1.65;lag=5}}
 else if(X.act==='die'){dying(f,X,S,dt);return}
 for(const k of['kx','kl','kv','kr'])S[k]=damp(S[k],0,5,dt);S.v_.rol=(S.v_.rol||0)+S.kr*dt;
 foll(S,'x',g[0],w[0],dt,z,lag);foll(S,'l',g[1],w[1],dt,z,lag);foll(S,'v',g[2],w[2],dt,z,lag);foll(S,'yaw',a[0],wa,dt,z-.06,lag);foll(S,'pit',a[1],wa*.9,dt,z-.1,lag);foll(S,'rol',a[2],wa*.95,dt,z-.14,lag)}
// 撃破: 主砲の爆発で艦首が跳ね、爆発が艦首から腰へ走る → 腰が折れて一度こらえる → ちぎれて、前は回りながら自機の頭上へ、後ろは噴かしたまま首を振って沈む
export const WAIST=-14,SNAP=2.35;const CM=[-150,130],SAG=[[1.35,'s',[0]],[1.55,'i',[.13]],[2.0,'o',[.17]],[SNAP,'i',[.36]]];
const qv=(w,dt)=>{const l=Math.hypot(...w);return l<1e-6?[0,0,0,1]:qaxis(mul(w,1/l),l*dt)};
function dying(f,X,S,dt){const u=X.t;
 if(!S.B){// まだつながっている間。力が抜け、流されながら重く傾く
  if(!S.dy){S.dy=1;S.v_.pit=clamp(S.v_.pit||0,-.2,.24);S.v_.rol=(S.v_.rol||0)+.16;S.v_.x+=30;S.j={}}
  foll(S,'x',400,.7,dt,.6,3);foll(S,'l',24,.6,dt,.6,3);foll(S,'v',22-6*u,.7,dt,.6,3);foll(S,'yaw',Math.PI+.34,.8,dt,.5,3);foll(S,'pit',.04,1.0,dt,.55,3);foll(S,'rol',.34,.8,dt,.4,3);S.j={};S.bend=plan(SAG,u)[0];
  if(u>=SNAP){const P=halves(S),F=P[1][1],r=norm(cross(F,P[1][2])),V=[S.v_.l,S.v_.v,-S.v_.x];// 仮の座標: 右, 上, 後ろ
   S.B=P.map((h,i)=>({c:add(h[0],mul(h[1],CM[i])),F:h[1],U:h[2],v:add(V,i?[-12,13,66]:[12,-10,-14]),w:i?add(mul(r,.34),add(mul(F,.42),[0,-.10,0])):add(mul(r,-.20),add(mul(F,-.26),[0,.20,0]))}))}return}
 for(const[i,h]of S.B.entries()){if(!i&&u<4.5){h.v=mad(h.v,h.F,17*dt);h.w=mad(h.w,[0,1,0],.10*dt)}if(!i&&u>=4.5&&!h.x){h.x=1;h.v=add(h.v,[10,-16,-30]);h.w=add(h.w,mul(h.F,.7))}h.c=mad(h.c,h.v,dt);const q=qv(h.w,dt);h.F=norm(qrot(q,h.F));h.U=norm(sub(qrot(q,h.U),mul(h.F,dot(qrot(q,h.U),h.F))))}}
// 仮の座標(右, 上, 後ろ)での前後の半分。折れている間は腰を軸に、艦首が上がり艦尾が下がる
const halves=S=>{const cy=Math.cos(S.yaw),sy=Math.sin(S.yaw),cp=Math.cos(S.pit),F=[sy*cp,Math.sin(S.pit),-cy*cp],o=[S.l,S.v,-S.x],r0=norm(cross(F,[0,1,0])),U=qrot(qaxis(F,S.rol),cross(r0,F)),r=cross(F,U),H=mad(o,F,WAIST);return[-.75,1].map(k=>{const q=qaxis(r,(S.bend||0)*k),F2=qrot(q,F);return[mad(H,F2,-WAIST),F2,qrot(q,U)]})};
// 世界での姿勢。前後の半分ずつ [位置,前,上]
export function shipPose(f){const S=f.g_.sh,B=f.f,R=norm(cross(B,[0,1,0])),w=v=>add(add(mul(R,v[0]),mul(B,-v[2])),[0,v[1],0]),P=S.B?S.B.map((h,i)=>[mad(h.c,h.F,-CM[i]),h.F,h.U]):halves(S),T=P.map(h=>{const F=norm(w(h[1])),u=w(h[2]),U=norm(sub(u,mul(F,dot(u,F))));return[add(f.o,w(h[0])),F,U]});S.r=cross(T[0][1],T[0][2]);return T}
export const onShip=(T,q)=>{const r=cross(T[1],T[2]);return add(add(mad(T[0],T[1],q[0]),mul(T[2],q[1])),mul(r,q[2]))};
export function bossStep(f,dt,start){const g=f.g_,S=g.sh,F=g.fl;let X=f.X;
 if(start){X={k:'flag',name:'旗艦',en:'FLAGSHIP',act:'flank',t:0,T:0,p:[0,0,0],parts:[],tur:[],hat:[],rep:1};const u=(k,A,q,i)=>{const e=f.unit(k,{own:X,m:'x',i,q0:q,on:false,gn:3.3+i%3*.75,ds:300});A.push(e);X.parts.push(e)};TURP.forEach((q,i)=>u('turret',X.tur,q,i));HATP.forEach((q,i)=>u('hatch',X.hat,q,i));u('cannon',X.gun=[],GUNP,0);X.gun=X.gun[0];
  X.bars=()=>{const r=A=>A.reduce((s,e)=>s+e.hp,0)/A.reduce((s,e)=>s+e.max,0);return[[r(X.tur),1,X.act!=='flank'],[r(X.hat),.7,X.act!=='shade'],[X.gun.hp/X.gun.max,1.8,X.act!=='duel']]};X.label=()=>X.act==='flank'?[String(X.tur.filter(e=>e.hp>0).length),'砲塔']:X.act==='shade'?[String(X.hat.filter(e=>e.hp>0).length),'格納庫']:[String(Math.ceil(X.gun.hp/X.gun.max*100)),'主砲'];X.next=22;X.add=.4;X.sw=6.5;f.boss_(X);return}
 X.t+=dt;X.T+=dt;if(X.ra!==undefined)X.ra+=dt;const T=g.T;for(const e of X.parts){e.p=onShip(T[e.q0[0]>-10?1:0],e.q0);e.f=T[0][1]}X.p=T[0][0];if(X.act==='die'){die(f,X,S,dt);return}
 // フレアの間は撃たない・押し合いも始めない
 const calm=F.st==='burn'||F.st==='warn'&&F.t>1.4;for(const e of X.parts)if(e.hp<=0&&!e.bk){e.bk=1;blown(S,X,e);f.emit('part',{p:e.p.slice(),k:e.k})}X.heel=damp(X.heel||0,0,.8,dt);
 // 艦載機: 山が続かないよう、残っている間は足さない。盾が4以下の時は、5回まで補給を持つ(苦しい人だけに効く)
 if(X.act!=='turn'&&(X.add-=dt)<=0){if(f.E.filter(e=>!e.own&&e.hp>0).length>3)X.add=2.5;else{X.add=X.act==='duel'?12:X.act==='flank'?10.5:12.5;const s=f.shield<=4&&(X.sup=(X.sup||0)+1)<=5;X.sq=(X.sq||0)+1;f.squad('drone',X.act==='duel'?5:7,['cross','ring','sky'][X.sq%3],X.sq%2?1:-1,s?'S':'');f.emit('launch',{p:onShip(T[0],[-130,-36,46])})}}
 if(X.act==='flank'&&!calm&&!(X.rk>0)&&(X.sw-=dt)<=0&&X.tur.filter(e=>e.hp>0).length>1){X.rk=.8;X.sw=10.5;X.ra=-.8;X.rd=f.l>0?1:-1;f.emit('rake',{k:'warn'})}
 // 両脇をかすめる2発: 動かなければ当たらない。どの段でも、狙い撃ちの合間を埋めて、大きく振る逃げ方をためらわせる
 if(!calm&&!(X.rk>0)&&!f.beam&&X.T>4&&X.t>(X.act==='turn'?2.8:1.5)&&!(X.act==='duel'&&(X.m==='beam'||X.m==='chg'||X.wk>0))&&(X.sd=(X.sd??1)-dt)<=0){X.sd=X.act==='flank'?2.4:X.act==='shade'?2.4:2.5;const four=!('flank,shade'.includes(X.act));const L=X.act==='flank'?X.tur.filter(e=>e.hp>0):X.act==='shade'?X.hat.filter(e=>e.hp>0):null,n=X.sn=(X.sn||0)+1,up=n%2;for(const e of[-1,1]){const t=L?L[(n+(e>0?1:0))%Math.max(1,L.length)]:null,p=t?t.p:onShip(T[1],[236,-14,e*24]);if(!L||t)f.shoot(p,1.7,up?e*14:e*5,up?0:e*12);if(four&&n%4===0)f.shoot(p,1.95,up?e*6:e*17,up?-e*13:e*3);if(t)fire(f,S,t)}}
 // 薙ぎ払いの斉射: 予兆0.8秒 → 艦首から艦尾へ、弾の列が片側から寄せてくる。列の来る側と逆の高さへ逃げれば抜けられる
 if(X.rk>0&&(X.rk-=dt)<=0){const L=X.tur.filter(e=>e.hp>0),d=X.rd,hv=f.h>0?1:-1;for(let i=0;i<8;i++)f.Q.push({t:i*.13,f:()=>{const e=L[i%L.length];if(X.act!=='flank'||e.hp<=0||F.st==='burn')return;f.shoot(e.p,1.75,d*lerp(30,-22,i/7),hv*3*Math.sin(i));fire(f,S,e)}})}
 if(X.act==='flank'){const w=f.grp(X,X.tur,3);X.tur.forEach(e=>e.on=e.w===w&&e.hp>0);if(w>=0&&w<9){X.gx=w?62:-55;/* 狙う3つの砲塔が、画面の左寄り(中心から25〜33度)に収まる前後 */if(w&&!X.md){X.md=1;f.aid(X,X.tur[2])}}const A=X.tur.filter(e=>e.on);X.mouth=A[0]||X.tur.find(e=>e.hp>0);
  for(const e of A){if(X.rk>0){e.ch=1;continue}e.gn-=dt;e.ch=sat(1-e.gn/.65);if(e.gn<=0&&!calm){e.sn=(e.sn||0)+1;e.gn=A.length<2?3:4.8+.9*f.r();if(e.sn%3)f.shoot(e.p,1.5,(f.r()-.5)*6,(f.r()-.5)*5);else f.fan(e.p,1.75,3,15,0);fire(f,S,e)}}
  if(X.tur.every(e=>e.hp<=0)){X.act='shade';X.t=0;X.aid=0;F.ask=1;f.emit('hangar',{});f.aid(X,X.tur[5])}}
 else if(X.act==='shade'){const op=X.t>1.6;X.open=damp(X.open||0,op?1:0,2.5,dt);X.hat.forEach(e=>e.on=op&&e.hp>0);X.mouth=X.hat.find(e=>e.hp>0);for(const e of X.hat)if(e.on){e.gn-=dt;e.ch=sat(1-e.gn/.7);if(e.gn<=0){e.gn=(calm?5.0:4.0)+f.r()*1.1;f.shoot(e.p,calm?2.0:1.6,(f.r()-.5)*8,(f.r()-.5)*6);fire(f,S,e)}}
  if(F.st==='idle'&&F.t>9&&X.t>12)F.ask=1;if(X.hat.every(e=>e.hp<=0)){X.act='turn';X.t=0;X.aid=0;f.emit('turn',{});f.aid(X,X.hat[1])}}
 else if(X.act==='turn'){X.mouth=X.gun;if(X.t>1.2&&!X.td){X.td=1;X.add=9;f.squad('drone',6,'sky',f.l>0?-1:1,f.shield<=4?'S':'');f.emit('launch',{p:onShip(T[0],[-130,-36,46])})}if(X.t>5.4){X.act='duel';X.t=0;X.m='fan';X.mt=0;X.fl=F.t}}
 else if(X.act==='duel'){const e=X.gun;X.mouth=e;e.on=!!(X.op||X.m==='beam'||X.wk>0||F.st!=='idle'||X.m==='fan')&&e.hp>0;
  if(F.st==='idle'&&X.t>20&&F.t>15&&X.m==='fan'&&!f.beam)F.ask=1;
  if(!calm)f.maw(X,e,dt,{tf:2.6,tc:3.8,need:86,next:()=>'fan',fan:hp=>{const n=hp<.5?3:2;for(let i=0;i<n;i++)f.Q.push({t:.35+i*.62,f:()=>{if(X.act==='duel'&&F.st!=='burn'){f.fan(e.p,1.8,i%2?3:5,i%2?12:27,i%2?0:8);fire(f,S,e,9)}}})}});
  if(e.hp<=0&&f.phase==='play'){f.kill_(e.p.slice(),30000)}}}
// 爆発は艦首から腰へ順に走り、ちぎれた後は折れ口と機関が燃える
const RUN=[[.12,250,1,1.1],[.30,205,1,.9],[.46,170,1,1.0],[.62,122,1,1.3],[.80,84,1,1.0],[.95,36,1,1.3],[1.08,10,1,1.2],[1.22,-14,1,1.7],[1.42,-52,0,1.3],[1.66,-108,0,1.2],[1.92,-14,0,1.6],[2.12,6,1,1.5]];
function die(f,X,S,dt){while((X.bi??=0)<RUN.length&&X.t>=RUN[X.bi][0]){const[,a,h,k]=RUN[X.bi++],q=[a,(f.r()-.5)*44,(f.r()-.5)*56];f.emit('blow',{p:onShip(f.g_.T[h],q),k});if(!S.B){S.v_.pit=(S.v_.pit||0)+(f.r()-.5)*.05*k;S.v_.rol=(S.v_.rol||0)+(f.r()-.5)*.16*k;S.v_.l+=(f.r()-.5)*7*k}}
 if(X.t>SNAP&&!X.br){X.br=1;f.boost=1;f.emit('break',{p:onShip(f.g_.T[0],[WAIST,0,0])})}
 if(X.t>4.5&&!X.b2){X.b2=1;for(let i=0;i<4;i++)f.emit('blow',{p:onShip(f.g_.T[0],[-292+i*16,(f.r()-.5)*50,(f.r()-.5)*60]),k:1.2})}
 if(X.br&&X.t<5.6&&(X.bn=(X.bn??.35)-dt)<=0){X.bn=.36+.3*f.r();const h=f.r()<.55?0:1;f.emit('blow',{p:onShip(f.g_.T[h],[h?lerp(-6,150,f.r()**2):lerp(-30,-220,f.r()**2),(f.r()-.5)*46,(f.r()-.5)*54]),k:.3+f.r()*.4})}
 if(X.t>6.4){f.win_()}}
