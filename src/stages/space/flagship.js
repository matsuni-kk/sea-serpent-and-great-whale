// 旗艦(全長600m)。動きと戦い方だけ。絵は ships.js
// 位置は自機に対する [前後, 左右, 上下]、向きは [首振り, 上げ下げ, 傾き]。狙いへ重く寄るばねで動かし、節目で外から押す
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,qrot,qmul,qaxis}from'../../math.js';import{SUN,BOSS}from'./plan.js';
const foll=(o,k,g,w,dt,z=1,f=0,L=10)=>{o[k]??=0;const a=w*w*(g-o[k])-2*z*w*(o.v_[k]||0)+f;o.a_[k]=damp(o.a_[k]||0,a,L,dt);o.v_[k]=(o.v_[k]||0)+o.a_[k]*dt;return o[k]+=o.v_[k]*dt};
// 体の座標 [前, 上, 右]。砲塔6(背中3つと右舷の下3つ。後ろの3つ→前の3つの順に壊す)・格納庫の砲3(右舷の後ろ)・主砲(艦首の2連装)。立体の実際の場所
export const TURP=[[-58,27,1],[-52,-43,32],[36,-43,31],[36,27,1],[122,27,1],[120,-45,38]],HATP=[[-108,-36,42],[-130,-36,42],[-152,-36,42]],GUNP=[274,-18,0];
export const ship0=f=>({x:-620,l:-150,v:170,yaw:0,pit:0,rol:.25,v_:{x:180,l:0,v:0},a_:{},sep:0,t:0,m:'pass',kx:0,kl:0,kv:0,kr:0});
// 自機の影になる位置: 恒星の線上で距離D先。cl,cv=影の真ん中(画面の右・上)
const eclipse=(f,D,cl,cv)=>{const r=norm(cross(f.f,[0,1,0]));return[D*dot(SUN,f.f),D*dot(SUN,r)+cl,D*SUN[1]+cv]};
// 登場の前触れ: 恒星の前を横向きに横切って光を奪い、左をすれ違って後ろへ回り、頭の上を追い越しながら船底で恒星を覆う。[道のり, 恒星の線上の距離, 影の真ん中(右+), 上]
export const PASS0=17860,PASS1=20330;const PA=[[17860,1450,640,14],[18090,1150,380,8],[18460,900,70,0],[18880,760,-130,0],[19120,680,-250,0]],PB=[[18880,740,-190,150],[19150,590,-330,110],[19430,40,-350,70],[19630,-420,-170,124],[19700,-380,-90,130],[19840,-150,-46,130],[19990,90,-34,126],[20330,260,-60,112]];
const key=(A,s,j)=>{if(s<=A[0][0])return A[0][j];for(let i=0;i+1<A.length;i++)if(s<A[i+1][0]){const p=A[Math.max(0,i-1)],a=A[i],b=A[i+1],q=A[Math.min(A.length-1,i+2)],h=b[0]-a[0],t=(s-a[0])/h,m0=(b[j]-p[j])/(b[0]-p[0])*h,m1=(q[j]-a[j])/(q[0]-a[0])*h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[j]+(t3-t2)*m1}return A[A.length-1][j]};
function passBy(f,S,dt){const s=f.s,e=eclipse(f,key(PA,s,1),key(PA,s,2),key(PA,s,3)),k=smooth(18880,19120,s),p=[1,2,3].map((j,i)=>lerp(e[i],key(PB,s,j),k));['x','l','v'].forEach((n,i)=>{S.v_[n]=S.ps?clamp((p[i]-S[n])/Math.max(dt,1e-3),-600,600):0;S[n]=p[i]});S.ps=1;const y=-Math.PI/2*(1+smooth(18700,19260,s));S.yaw=s>19630?0:y;S.pit=0;S.rol=.10*Math.sin(S.t*.5)+.16*smooth(18740,19230,s)*(1-smooth(19400,19590,s))}
export function shipStep(f,dt){const S=f.g_.sh,X=f.X,F=f.g_.fl;S.t+=dt;if(!X&&f.s<PASS1&&(!S.ps||F.st==='idle'||F.st==='after')){passBy(f,S,dt);return}const T=S.t;let g=[260,-118,-4],a=[0,0,0],w=[.9,1.1,1.1],wa=1.3;
 // 揺れは周期の合わない波を重ね、左右の動きに傾きが遅れてついてくる
 const sw=Math.sin(T*.53)+.5*Math.sin(T*.91+1.3),hv=Math.sin(T*.41+.7)+.4*Math.sin(T*.83);
 if(!X){// お披露目: 後ろの頭上から追い越し、恒星を隠す
  if(F.st==='warn'||F.st==='burn'){g=eclipse(f,clamp(S.x+90,120,440),-112,0);g[0]=440;g[2]=Math.max(S.x<60?120:88,g[2]);w=[1.15,1.5,1.5]}else if(F.st==='idle'&&F.i<5){g=[-330,-70,125];w=[.8,.8,.8]}else{g=[520,-150,30];w=[.7,.7,.7]}a=[0,0,clamp(-S.v_.l*.004,-.4,.4)]}
 else if(X.act==='flank'){const c=X.gx??-55;g=[165-c+26*sw,-122+10*hv,6+15*sw*.6];a=[.035*hv,.03*sw,-.10+.10*hv+(X.heel||0)*.32];w=[.95,1.0,1.1]}
 else if(X.act==='shade'){const q=T*.42;g=eclipse(f,600,(F.n%2?-1:1)*40+22*Math.sin(q*.8),(F.n%2?-1:1)*46*Math.cos(q*.9));a=[.95+.05*Math.sin(q),.02*hv,clamp(-S.v_.l*.006,-.5,.5)];w=[1.0,1.15,1.1]}
 else if(X.act==='turn'||X.act==='duel'){const hide=F.st==='warn'||F.st==='burn';g=hide?eclipse(f,500,(F.n%2?-1:1)*(94+12*Math.sin(T*.5)),0):/* 真正面を向くと砲口が目の顔に見える。艦首を少し外して伏せ、甲板と側面を見せる。主砲は画面の真ん中に残る */[X.m==='chg'?418:458,56+26*sw,36+13*hv];a=[Math.PI+(hide?0:.21)+.07*sw-(hide?0:.05*clamp(f.l/60,-1,1)),(hide?0:-.08)+.05*hv,.10+.16*sw];w=[.8,.9,.9];wa=X.act==='turn'?.85:1.2;if(X.wk>0){g[0]+=40;a[2]+=.35;a[1]-=.14}}
 else if(X.act==='die'){g=[470+30*X.t,20,20-9*X.t];a=[Math.PI+.10*X.t,-.03*X.t,.12*X.t];w=[.5,.5,.5];S.sep=damp(S.sep,1,.55,dt)}
 for(const k of['kx','kl','kv','kr'])S[k]=damp(S[k],0,5,dt);
 foll(S,'x',g[0],w[0],dt,.92,S.kx);foll(S,'l',g[1],w[1],dt,.85,S.kl);foll(S,'v',g[2],w[2],dt,.85,S.kv);foll(S,'yaw',a[0],wa,dt,.9,0,6);foll(S,'pit',a[1],1.2,dt,.8,0,6);foll(S,'rol',a[2]+(X?.act==='turn'?.5*Math.sin(sat(X.t/4)*Math.PI):0),1.1,dt,.7,S.kr,6)}
// 世界での姿勢。前後の半分ずつ [位置,前,上]。折れた後は離れていく
export function shipPose(f){const S=f.g_.sh,B=f.f,R=norm(cross(B,[0,1,0])),o=add(add(mad(f.o,B,S.x),mul(R,S.l)),[0,S.v,0]),cy=Math.cos(S.yaw),sy=Math.sin(S.yaw);let F=add(mul(B,cy),mul(R,sy));F=norm(add(mul(F,Math.cos(S.pit)),[0,Math.sin(S.pit),0]));let r=norm(cross(F,[0,1,0])),U=cross(r,F);const q=qaxis(F,S.rol);U=qrot(q,U);r=cross(F,U);S.r=r;const mk=(k)=>{if(!S.sep)return[o,F,U];const e=S.sep*k,qa=qmul(qaxis(r,.42*e),qaxis(U,.16*e)),F2=qrot(qa,F),U2=qrot(qa,U);return[add(add(mad(o,F,70*e),mul(U,-34*Math.abs(e))),mul(r,18*e)),F2,U2]};return[mk(-1),mk(1)]}
export const onShip=(T,q)=>{const r=cross(T[1],T[2]);return add(add(mad(T[0],T[1],q[0]),mul(T[2],q[1])),mul(r,q[2]))};
export function bossStep(f,dt,start){const g=f.g_,S=g.sh,F=g.fl;let X=f.X;
 if(start){X={k:'flag',name:'旗艦',en:'FLAGSHIP',act:'flank',t:0,T:0,p:[0,0,0],parts:[],tur:[],hat:[],rep:1};const u=(k,A,q,i)=>{const e=f.unit(k,{own:X,m:'x',i,q0:q,on:false,gn:1.4+i%3*.7,ds:300});A.push(e);X.parts.push(e)};TURP.forEach((q,i)=>u('turret',X.tur,q,i));HATP.forEach((q,i)=>u('hatch',X.hat,q,i));u('cannon',X.gun=[],GUNP,0);X.gun=X.gun[0];
  X.bars=()=>{const r=A=>A.reduce((s,e)=>s+e.hp,0)/A.reduce((s,e)=>s+e.max,0);return[[r(X.tur),1,X.act!=='flank'],[r(X.hat),.7,X.act!=='shade'],[X.gun.hp/X.gun.max,1.8,X.act!=='duel']]};X.label=()=>X.act==='flank'?[String(X.tur.filter(e=>e.hp>0).length),'砲塔']:X.act==='shade'?[String(X.hat.filter(e=>e.hp>0).length),'格納庫']:[String(Math.ceil(X.gun.hp/X.gun.max*100)),'主砲'];X.next=22;X.add=.4;X.sw=6.5;f.boss_(X);return}
 X.t+=dt;X.T+=dt;const T=g.T;for(const e of X.parts){e.p=onShip(T[e.q0[0]>-10?1:0],e.q0);e.f=T[0][1]}X.p=T[0][0];if(X.act==='die'){die(f,X,S,dt);return}
 // フレアの間は撃たない・押し合いも始めない
 const calm=F.st==='burn'||F.st==='warn'&&F.t>1.4;for(const e of X.parts)if(e.hp<=0&&!e.bk){e.bk=1;S.kx+=26;S.kr+=(e.i%2?1:-1)*.9;S.kv+=e.k==='cannon'?0:-26;X.heel=1;f.emit('part',{p:e.p.slice(),k:e.k})}X.heel=damp(X.heel||0,0,.8,dt);
 // 艦載機: 山が続かないよう、残っている間は足さない。盾が4以下の時は、5回まで補給を持つ(苦しい人だけに効く)
 if(X.act!=='turn'&&(X.add-=dt)<=0){if(f.E.filter(e=>!e.own&&e.hp>0).length>3)X.add=2.5;else{X.add=X.act==='duel'?12:X.act==='flank'?10.5:12.5;const s=f.shield<=4&&(X.sup=(X.sup||0)+1)<=5;X.sq=(X.sq||0)+1;f.squad('drone',X.act==='duel'?5:7,['cross','ring','sky'][X.sq%3],X.sq%2?1:-1,s?'S':'');f.emit('launch',{p:onShip(T[0],[-130,-36,46])})}}
 if(X.act==='flank'&&!calm&&!(X.rk>0)&&(X.sw-=dt)<=0&&X.tur.filter(e=>e.hp>0).length>1){X.rk=.8;X.sw=10.5;X.rd=f.l>0?1:-1;f.emit('rake',{k:'warn'})}
 // 両脇をかすめる2発: 動かなければ当たらない。どの段でも、狙い撃ちの合間を埋めて、大きく振る逃げ方をためらわせる
 if(!calm&&!(X.rk>0)&&!f.beam&&X.T>4&&X.t>(X.act==='turn'?2.8:1.5)&&!(X.act==='duel'&&(X.m==='beam'||X.m==='chg'||X.wk>0))&&(X.sd=(X.sd??1)-dt)<=0){X.sd=X.act==='flank'?2.4:X.act==='shade'?2.4:2.5;const four=!('flank,shade'.includes(X.act));const L=X.act==='flank'?X.tur.filter(e=>e.hp>0):X.act==='shade'?X.hat.filter(e=>e.hp>0):null,n=X.sn=(X.sn||0)+1,up=n%2;for(const e of[-1,1]){const t=L?L[(n+(e>0?1:0))%Math.max(1,L.length)]:null,p=t?t.p:onShip(T[1],[236,-14,e*24]);if(!L||t)f.shoot(p,1.7,up?e*14:e*5,up?0:e*12);if(four&&n%4===0)f.shoot(p,1.95,up?e*6:e*17,up?-e*13:e*3);if(t)f.emit('gunfire',{p:t.p.slice(),i:t.i})}}
 // 薙ぎ払いの斉射: 予兆0.8秒 → 艦首から艦尾へ、弾の列が片側から寄せてくる。列の来る側と逆の高さへ逃げれば抜けられる
 if(X.rk>0&&(X.rk-=dt)<=0){const L=X.tur.filter(e=>e.hp>0),d=X.rd,hv=f.h>0?1:-1;for(let i=0;i<8;i++)f.Q.push({t:i*.13,f:()=>{const e=L[i%L.length];if(X.act!=='flank'||e.hp<=0||F.st==='burn')return;f.shoot(e.p,1.75,d*lerp(30,-22,i/7),hv*3*Math.sin(i));f.emit('gunfire',{p:e.p.slice(),i:e.i})}})}
 if(X.act==='flank'){const w=f.grp(X,X.tur,3);X.tur.forEach(e=>e.on=e.w===w&&e.hp>0);if(w>=0&&w<9){X.gx=w?62:-55;/* 狙う3つの砲塔が、画面の左寄り(中心から25〜33度)に収まる前後 */if(w&&!X.md){X.md=1;f.aid(X,X.tur[2])}}const A=X.tur.filter(e=>e.on);X.mouth=A[0]||X.tur.find(e=>e.hp>0);
  for(const e of A){if(X.rk>0){e.ch=1;continue}e.gn-=dt;e.ch=sat(1-e.gn/.65);if(e.gn<=0&&!calm){e.sn=(e.sn||0)+1;e.gn=A.length<2?3:4.8+.9*f.r();if(e.sn%3)f.shoot(e.p,1.5,(f.r()-.5)*6,(f.r()-.5)*5);else f.fan(e.p,1.75,3,15,0);f.emit('gunfire',{p:e.p.slice(),i:e.i})}}
  if(X.tur.every(e=>e.hp<=0)){X.act='shade';X.t=0;X.aid=0;F.ask=1;f.emit('hangar',{});f.aid(X,X.tur[5])}}
 else if(X.act==='shade'){const op=X.t>1.6;X.open=damp(X.open||0,op?1:0,2.5,dt);X.hat.forEach(e=>e.on=op&&e.hp>0);X.mouth=X.hat.find(e=>e.hp>0);for(const e of X.hat)if(e.on){e.gn-=dt;e.ch=sat(1-e.gn/.7);if(e.gn<=0){e.gn=(calm?5.0:4.0)+f.r()*1.1;f.shoot(e.p,calm?2.0:1.6,(f.r()-.5)*8,(f.r()-.5)*6);f.emit('gunfire',{p:e.p.slice(),i:e.i})}}
  if(F.st==='idle'&&F.t>9&&X.t>12)F.ask=1;if(X.hat.every(e=>e.hp<=0)){X.act='turn';X.t=0;X.aid=0;f.emit('turn',{});f.aid(X,X.hat[1])}}
 else if(X.act==='turn'){X.mouth=X.gun;if(X.t>1.2&&!X.td){X.td=1;X.add=9;f.squad('drone',6,'sky',f.l>0?-1:1,f.shield<=4?'S':'');f.emit('launch',{p:onShip(T[0],[-130,-36,46])})}if(X.t>5.4){X.act='duel';X.t=0;X.m='fan';X.mt=0;X.fl=F.t}}
 else if(X.act==='duel'){const e=X.gun;X.mouth=e;e.on=!!(X.op||X.m==='beam'||X.wk>0||F.st!=='idle'||X.m==='fan')&&e.hp>0;
  if(F.st==='idle'&&X.t>20&&F.t>15&&X.m==='fan'&&!f.beam)F.ask=1;
  if(!calm)f.maw(X,e,dt,{tf:2.6,tc:3.8,need:86,next:()=>'fan',fan:hp=>{const n=hp<.5?3:2;for(let i=0;i<n;i++)f.Q.push({t:.35+i*.62,f:()=>{if(X.act==='duel'&&F.st!=='burn'){f.fan(e.p,1.8,i%2?3:5,i%2?12:27,i%2?0:8);f.emit('gunfire',{p:e.p.slice(),i:9})}}})}});
  if(e.hp<=0&&f.phase==='play'){S.kx+=90;f.kill_(e.p.slice(),30000)}}}
function die(f,X,S,dt){X.t+=0;X.bn=(X.bn||0)-dt;if(X.bn<=0&&X.t<5.2){X.bn=.16+.12*f.r();const h=f.g_.T[f.r()<.5?0:1],q=[lerp(-250,250,f.r()),(f.r()-.5)*50,(f.r()-.5)*60];f.emit('blow',{p:onShip(h,q),k:.7+f.r()*.9})}if(X.t>1.5&&!X.br){X.br=1;f.boost=1;f.emit('break',{p:onShip(f.g_.T[0],[-10,0,0])})}if(X.t>6.4){f.win_()}}
