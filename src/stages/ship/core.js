// 炉心の間。中央の炉を回る円形戦と、撃破後に炉の火の中を突き抜けて脱出するまで
import{at}from'../track.js';import{sat,clamp,lerp,smooth,damp,add,sub,mul,mad,norm,len,dist,dot,qaxis,qmul,qrot}from'../../math.js';import{HALL,S_}from'./plan.js';import{newMove,moveCore,turn,ringPose,END}from'./core_move.js';
export const AR=250;
const wrap=d=>d-Math.round(d/6.28318531)*6.28318531;
// 防壁の輪: 半径・回る速さ・切れ目(輪の向きからの角度, 切れ目の半分の角度)。届いた立体(ship_core)の弧を測った値
export const RING=[{r:63,n:2,w:.62,g:[[0,.63],[3.14159,1.22]]},{r:87,n:2,w:-.38,g:[[0,.54],[3.14159,.52]]},{r:105,n:2,w:.21,g:[[0,.52],[3.14159,.50]]}];
const BH=[19,26,35]; // 弾を止める高さ。閉じた時に上下の輪が合わさって覆う範囲
// 上下の輪の形: 傾き・立体のままの高さ・閉じた時の高さ
const RG={1:[[.170,41.9,11.2],[.262,56.7,14.4],[.342,79.1,19.6]],'-1':[[-.205,-41,-11.2],[-.267,-55.9,-14.4],[-.365,-78.3,-19.6]]}; // 閉じても上下の間に3〜4mの隙間を残し、炉の光を漏らす
export const yaw=a=>qaxis([0,1,0],-a-1.57079633);
// いまの輪の高さと向き。閉じると平らにそろって球の前で噛み合い、開くと届いた時の傾きへ戻る。傾きの軸はゆっくり首を振る
export const ringAt=(X,i,u)=>{const[k,y,c]=RG[u][i],o=X.ro[i],t=Math.atan(k),h=X.T*.16+i*.5,a=.10+.90*o;const m=ringPose(X,i,u),b=qmul(qmul(qmul(yaw(h),qaxis([1,0,0],t*a)),qaxis([0,1,0],h+1.57079633)),qmul(yaw(X.ra[i]),qaxis([1,0,0],-t)));const y0=lerp(c,y+u*7,o);if(m){const v=qrot(m.pq,[0,y0+m.sy,0]);return{y:v[1],o:[m.o[0]+v[0],m.o[1],m.o[2]+v[2]],t:m.q,q:qmul(m.q,b)}}return{y:y0,o:[0,0,0],t:[0,0,0,1],q:b}};
const gapIn=(R,a,ra)=>R.g.some(([c,h])=>Math.abs(wrap(a-ra-c))<h);
export const VENT=[.95,-1.75,2.35,-.55]; // 排気弁の向き(入ってきた向きから)
const VR=340,OPEN=5,CY=4.2; // 弁の向こうの壁・むき出しの秒・弾をまく時間
// その向きから炉が見えるか。1つでもふさいでいれば何番目の輪か
export const shutBy=(X,a)=>{for(let i=RING.length-1;i>=0;i--)if(!gapIn(RING[i],a,X.ra[i]))return i;return-1};
export function coreIn(f){const a=at(f.C.main,HALL),g=f.g_;f.AC=[a.x,0,a.z];f.ry=a.y;f.a0=Math.atan2(-a.hz,-a.hx);f.mode='ring';f.th=f.a0;f.w=0;f.dir_=1;f.hold=true;f.E=f.E.filter(e=>e.own);f.B=[];
 const X=g.X={k:'core',name:'炉心',en:'REACTOR',act:'in',t:0,T:0,p:[a.x,a.y+4,a.z],parts:[],ra:[0,1,2].map(i=>f.a0+i*1.1),rw:RING.map(r=>r.w),ro:[1,1,1],rv:[0,0,0],ex:0,n:0,vn:0,gun:1.2,label:()=>['炉','']};X.mv=newMove(f);
 X.core=f.unit('core',{own:X,m:'x',on:false,p:X.p.slice()});X.mouth=X.core;X.vent=VENT.map((q,i)=>{const h=f.a0+q,c=Math.cos(h),s=Math.sin(h);return f.unit('vent',{own:X,m:'x',i,a:h,on:false,p:[a.x+c*VR,a.y+(i%2?122:134),a.z+s*VR]})});X.parts=[X.core,...X.vent];X.bars=()=>[[X.core.hp/X.core.max,1,!X.core.on]];f.boss_(X)}
// 外側の防壁に付いた冷却筒。壊すと炉が少し削れ、6本とも壊すと輪が止まって切れ目がそろう
const CAN=[-.55,0,.55].flatMap(a=>[a+1.5708,a-1.5708]);
function cans(f,X,dt){const L=f.E.filter(e=>e.k==='can'&&e.hp>0&&!e.gone);if(L.length){X.cr=5;return}if(X.act!=='on'||X.ex>0||(X.cr=(X.cr??.6)-dt)>0)return;CAN.forEach((o,i)=>f.unit('can',{m:'can',i,o,p:X.p.slice()}));f.emit('cans',{p:X.p.slice()})}
export function canAt(f,e){const X=f.X;if(!X||X.act==='die'){e.gone=1;return}const a=X.ra[2]+e.o,u=e.i%2?1:-1,g=ringAt(X,2,u),h=X.T*.16+1,q=qmul(qmul(yaw(h),qaxis([1,0,0],Math.atan(u>0?.342:-.365)*(.10+.90*X.ro[2]))),qaxis([0,1,0],h+1.57079633));e.a=a;e.up=u;e.p=add(X.p,add(add([0,g.y,0],g.o),qrot(qmul(g.t,q),[Math.cos(a)*117,0,Math.sin(a)*117])));e.f=[Math.cos(a),0,Math.sin(a)]}
export function canOut(f,e){const X=f.X;if(!X)return;X.core.hp=Math.max(1,X.core.hp-2);X.core.h0=X.core.hp;X.core.flash=.6;f.emit('blow',{p:e.p.slice(),k:.6});if(!f.E.some(q=>q.k==='can'&&q!==e&&q.hp>0&&!q.gone)){X.slip=3.6;f.emit('slip',{p:X.p.slice()})}}
// 縁に削られる損。逆へ舵を切っていれば1つ。引かれるままなら、続けるほど深くなる(道中は1→2→3。炉の弁は数が限られるので1のまま)。一度逆らえば元に戻る
export const rimHit=(f,ok,p,cap=3)=>{const g=f.g_;g.nr=ok?0:(g.nr||0)+1;if(!ok)f.emit('rimn',{p,n:Math.min(cap,g.nr)});f.why='縁';f.hurt(ok?1:Math.min(cap,g.nr),p);f.why=null};
// 炉を守る小型機。弾をさえぎりに出てくる。弁を割ると、敵弾といっしょに吸い出される
function guardsUp(f,X,dt){if(X.act!=='on'||X.ex>0||X.wk>0||X.m==='chg'||X.m==='beam'){X.dq=Math.max(X.dq??0,1.2);return}if(f.E.some(e=>e.k==='drone'&&e.hp>0&&!e.gone)){X.dq=2.2;return}if((X.dq=(X.dq??2.4)-dt)>0)return;X.dn=(X.dn||0)+1;X.dq=2.2;f.squad('drone',6,'orbit',X.dn%2?1:-1)}
export function hitVent(f,e){const X=f.X,g=f.g_;e.used=1;e.on=false;X.ex=OPEN;for(const q of f.E)if(q.k==='drone'&&q.hp>0&&!q.gone&&!q.own){q.m='sucv';q.w0=q.p.slice();q.to=e.p;q.d={p:e.p};q.u=-(.1+f.r()*.28);q.w=(f.r()-.5)*9;q.turn=1;q.rad=.1;f.emit('grab',{p:q.p.slice(),e:q})}X.exv=e;X.vn++;X.fl=0;g.brks++;f.stop(0,0,'vent_');f.emit('vent',{p:e.p.slice(),e});
 f.B=f.B.filter(b=>{g.sk.push({p:b.p.slice(),v:b.v||[0,0,0],t:0,to:e.p});return false})}
const TRY=[2.35,3.55]; // むき出しの間に2度、閉じようとして弾き返される
// 輪の開き具合。開く時は内から順に跳ね上がって行き過ぎ、閉じる時は噛み合って小さく跳ね返る
function rings(X,dt){for(let i=0;i<3;i++){const go=X.act==='in'?X.t<.82+.27*(2-i):X.act!=='die'&&X.ex>0&&OPEN-X.ex>i*.13&&!TRY.some(q=>OPEN-X.ex>q+(2-i)*.07&&OPEN-X.ex<q+.27+(2-i)*.07),w=go?7.5:5.6,z=go?.42:.5;X.rv[i]+=(((go?1:0)-X.ro[i])*w*w-2*z*w*X.rv[i])*dt;X.ro[i]+=X.rv[i]*dt;if(!go&&X.ro[i]<0){X.ro[i]=0;X.rv[i]*=-.28}}}
export function core(f,dt,I){const g=f.g_;
 if(!g.X&&!g.esc&&f.mode==='rail'&&f.s>=HALL-AR&&f.s<HALL&&f.phase==='play')coreIn(f);
 const X=g.X;if(!X)return;X.t+=dt;X.T+=dt;const C=X.core;rings(X,dt);cans(f,X,dt);guardsUp(f,X,dt);X.slip=Math.max(0,(X.slip||0)-dt);
 if(X.act==='die'){moveCore(f,X,dt);// 炉が膨らみ、落ち、爆ぜる。自機は入ってきた側へ回り込み、火の中を突き抜ける
  if(!X.dk&&X.t>.35){X.dk=1;const V=f.vol();for(const q of f.E)if(q.k==='drone'&&q.hp>0&&!q.gone)f.damage(q,99,V,q.p)}
  const d=wrap(f.a0-f.th);f.w=0;f.th+=clamp(d,-1,1)*Math.min(Math.abs(d),(.25+1.5*smooth(0,1.4,X.t))*dt);f.place_();f.ex=[0,0];X.ex=Math.max(X.ex,.5);
  if((X.bt=(X.bt||0)-dt)<=0&&X.t<END-.3){X.bt=.17;const a=f.th+3.14159+(f.r()-.5)*2.9,b=(f.r()-.5)*2;f.emit('blow',{p:add(X.p,[Math.cos(a)*88,b*70,Math.sin(a)*88]),k:.6+f.r()*.7})}
  if(X.t>END&&Math.abs(d)<.03){for(const e of X.parts)e.gone=1;f.X=null;g.X=null;g.esc=1;f.mode='rail';f.s=HALL-AR;f.v=150;f.vk=1;f.inv=2.5;g.ps=f.s;f.hold=true;f.boost=1;f.emit('escape',{p:X.p.slice()});f.place_()}return}
 if(X.act==='in'){if(X.t>2.5){X.act='on';X.t=0}}
 // 輪: ふだんは違う速さで回る。太い光を撃つ前は、切れ目を自機の方へそろえる(撃つためには開けるしかない)
 const lined=X.m==='chg'||X.m==='beam'||X.m==='cool'||X.wk>0||X.slip>0;RING.forEach((R,i)=>{let w=Math.abs(R.w)*turn(X,i,dt)*(X.ex>0?.12:1)*(1+.35*(1-C.hp/C.max));if(lined&&X.ex<=0){const e=wrap((f.th-X.ra[i])*R.n)/R.n;w=(X.m==='chg'?clamp(e*4.5,-2.8,2.8):clamp(e*2.6,-1.5,1.5))-f.w}X.rw[i]=damp(X.rw[i],w,lined?3:14,dt);X.ra[i]+=X.rw[i]*dt});
 X.shut=shutBy(X,f.th);X.fl=damp(X.fl??1,X.ex>0?0:1,X.ex>0?5:1.6,dt);
 if(X.ex>0){X.ex-=dt;const e=X.exv,sd=dot(sub(e.p,f.o),f.rt)>0?1:-1,on=OPEN-X.ex,k=smooth(0,.4,on)*smooth(0,.6,X.ex)*lerp(.25,1,smooth(2.2,3.9,on));f.ex=[sd*DECP*k,6*k];g.pull=k;
  // 道中と同じ代償: 逆へ舵を切らず、弁の側の壁まで引かれると1つ削られる(弁1つにつき1回)
  if(I&&I.x*sd<-.25)e.rs=(e.rs||0)+dt;if(!e.rim&&OPEN-X.ex>.8&&f.phase==='play'){const L=f.lim();e.rm=sd*f.l>(sd>0?L[1]:L[0])-8?(e.rm||0)+dt:0;if(e.rm>.35){e.rim=1;rimHit(f,e.rs>.4,add(f.p,mul(f.rt,sd*8)),1)}}
  if(X.ex<=0){if(e.rs>.4)g.nr=0;f.emit('vshut',{p:e.p.slice()});X.m='fan';X.mt=0;X.fd=0;if(f.shield<=4&&(X.aid=(X.aid||0)+1)<=3)f.drop({p:e.p,rc:null},'S')}}
 C.on=C.hp>0&&X.act==='on'&&(X.ex>0||X.wk>0||X.shut<0&&X.m!=='chg');C.p=X.p.slice();
 for(const v of X.vent)v.on=!v.used&&X.act==='on'&&X.ex<=0&&dot(norm(sub(v.p,f.p)),f.f)>.6;
 if(X.act==='on'&&C.hp>0){const hp=C.hp/C.max,go=m=>{X.m=m;X.mt=0;X.fd=0};X.m||='fan';X.mt=(X.mt||0)+dt;X.pw=hp<.45?.50:.42;
  if(X.wk>0){X.charge=0;if((X.wk-=dt)<=0)go('fan')}
  else if(X.ex>0)X.charge=0;
  else if(X.m==='fan'){X.charge=0;X.gun=(X.gun??1)-dt;if(X.gun<=0&&X.mt<CY-.8){X.fn=(X.fn||0)+1;X.gun=hp<.5?1.35:1.7;const i=X.fn%3;f.fan(X.p,2.0,[5,7,3][i]+(hp<.5?2:0)-(f.shield<=3?2:0),[22,34,10][i],[10,-8,0][i]);f.emit('cfan',{p:X.p.slice()})}if(X.mt>CY){X.cy=(X.cy||0)+1;X.cy%3===1?go('chg'):go('wave')}}
  // 炎の輪: 予兆のあと、床か天井を残して横一面に来る
  else if(X.m==='wave'){if(!X.fd){X.fd=1;X.up=f.r()<.5?1:-1;f.emit('cwave',{p:X.p.slice(),up:X.up})}if(X.mt>.9&&X.fd===1){X.fd=2;for(let j=0;j<2;j++)for(let i=0;i<7;i++)f.shoot(add(X.p,[0,X.up*(10+j*9),0]),1.7+j*.22,(i-3)*9,X.up*(7+j*9)-f.h*.6)}if(X.mt>1.9)go('fan')}
  else if(X.m==='chg'){X.charge=sat(X.mt/2.6);if(!X.fd){X.fd=1;f.emit('open',{})}if(X.mt>2.6){go('beam');f.blast(()=>X.p,{el:C,own:X,md:hp<.5&&X.cy%6===4?'sweep':'aim'})}}
  else if(X.m==='beam'){X.charge=1;if(!f.beam)go('cool')}
  else if(X.m==='cool'){X.charge=0;if(X.mt>1.5)go('fan')}
  // 100秒を過ぎると炉が暴れ、弾が増え続ける
  if(X.T>100){if(!X.rage){X.rage=1;X.rg=1.4;f.emit('rage',{p:X.p.slice()})}if((X.rg-=dt)<=0){X.rg=Math.max(.7,2-(X.T-100)*.03);f.fan(X.p,1.9,3,12,4)}}}
 moveCore(f,X,dt);
 if(C.hp<=0&&X.act!=='die'){for(const v of X.vent)v.on=false;X.ex=0;f.kill_(X.p,20000)}}
const DECP=95; // 弁が裂け広がるほど強くなる: 初めの3秒は撃ち込める、粘ると壁まで引かれる
// 防壁にさえぎられた自機の弾
export function coreBlock(f,b){const X=f.X;if(!X||X.k!=='core'||X.act==='die'||X.ex>0)return false;const x=b.p[0]-X.p[0],z=b.p[2]-X.p[2],r=Math.hypot(x,z);const y=Math.abs(b.p[1]-X.p[1]);if(r>RING[2].r+12||r<40||y>BH[2])return false;const a=Math.atan2(z,x);for(const[i,R]of RING.entries())if(y<BH[i]&&Math.abs(r-R.r)<10&&!gapIn(R,a,X.ra[i])){X.rf=X.rf||[0,0,0];X.rf[i]=1;return true}return false}
// 弁の開け方・炉の撃ち方(自動の手)
core.bot=(b,f,dt,O,ENV,go)=>{const X=f.X,k=b.k,only=ENV==='only';if(!X.core||X.act!=='on')return;let v=null;if(ENV!=='ignore'&&X.ex<=0&&!(X.wk>0)&&X.m!=='beam'){const ready=ENV==='spam'||only||f.bg>=.6&&f.tb>=f.tubes*.7||X.T>70;if(ready)for(const e of X.vent)if(e.on&&!e.used){const s=f.proj(e.p);if(s&&Math.abs(s[0])<.95&&Math.abs(s[1])<.9){b.vw??=b.r()<.2+.8*k.av?0:3.5;if((b.vw-=dt)<=0){v=e;break}}}}
 if(X.ex>0)b.vw=undefined;if(v){const s=f.proj(v.p);b.g=v;go(b,k,dt,s[0]+(b.ex||0)*.4,s[1]+(b.ey||0)*.4);O.fire=!(f.over===v&&f.ch>=1)&&b.sh<=0;if(!O.fire)b.sh=.1}else if(b.g?.k==='vent')b.g=null;if(only){if(b.g?.k!=='vent')b.g=null;return}O.x=b.x;O.y=b.y;
 if(X.ex>0&&f.bg>.3&&b.r()<k.bm*dt*3)b.bt=.8,O.sp=true;
 if(X.ex>0&&X.ex<OPEN-k.rt*.6){const e=X.exv;if(b.cv!==e){b.cv=e;b.cs=b.r()<.25+.74*k.av}const sd=dot(sub(e.p,f.o),f.rt)>0?1:-1,L=f.lim();if(b.cs&&sd*f.l>(sd>0?L[1]:L[0])*.45){go(b,k,dt,-sd*.42,b.y);O.x=b.x;O.y=b.y}}};
