// ボス「塔登り」: 高さ400mの塔を抱えて登る機械。動きと戦い方だけ。絵は climber.js
// 塔へ電気を送る鉄塔が3本。どれかの変圧器を壊すと、その街区が消え、つながる弱点の守りが8.5秒切れる。どの弱点から消すかは遊ぶ人が選ぶ
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,dist,len,qlook,qrot}from'../../math.js';import{K}from'../../fight.js';import{blackout,dark}from'./world.js';import{strug,TEARS,TEARE,layer,body,w3,root,shift,headPt,push,LEN,LS,HANDS,RIP,REL,THR,BLT,CATCH,SLP,JMP,GRB,BACK,LND,LPE,IN1,IN2,ROR,SCR,OFF}from'./climber_move.js';
export const TH=400,TW=23,MR=172,LV=[96,150,204,258,312,366],DT=8.5,WAIT=9,SH=.17,TOPT=22; // TOPT=登り切ってから塔が折れるまでの秒
export const MAST=[.62,2.72,4.80]; // 入ってきた向きからの角度
export const LW=1.45; // 縦の雷の前触れの長さ(秒)
export const BS=1.4; // 体の大きさ。形は1.0で作り、置く時に掛ける
export const GRP=[{k:'eye',n:'探照灯',q0:[[63.6,-12.9,34.3],[65.0,0.0,34.3],[63.6,12.9,34.3]]},{k:'coil',n:'放電塔',q0:[[25.0,-57.1,2.9],[25.0,57.1,2.9]]},{k:'arm',n:'腕の砲',q0:[[35.7,-24.3,-25.7],[35.7,24.3,-25.7]]}];for(const G of GRP)G.q=G.q0.map(q=>q.map(v=>v*BS));
export const CORE=[93,0,4];
const wrap=d=>d-Math.round(d/6.28318531)*6.28318531;
export const mastPos=(f,i,y=0)=>{const a=f.a0+MAST[i];return[f.AC[0]+Math.cos(a)*MR,y,f.AC[2]+Math.sin(a)*MR]};
// 体の座標 [塔から外へ, 自分の左, 上] → 世界。絵と同じ体の傾き・頭の向き・放電塔の開きに付いて動く
const EYES=new Set(GRP[0].q),COILS=new Set(GRP[1].q);
export const onBody=(X,q)=>{const P=X.bd||body(X,new Float64Array(HANDS+16)),v=[-q[1],q[2],-q[0]];if(EYES.has(q))return headPt(P,v);if(COILS.has(q)){const b=[Math.sign(v[0])*60,-26,-35],c=Math.cos(P.co),s=Math.sin(P.co),y=v[1]-b[1],z=v[2]-b[2];return w3(P,[v[0],b[1]+y*c-z*s,b[2]+y*s+z*c])}return w3(P,v)};
// ---- 手足。爪は塔の壁の1点をつかみ、体が動いても離れない。ずれが大きくなった手から、反対側の組が掛かっている間に掛け直す
export const LIMB=[[-1,1],[1,-1],[1,1],[-1,-1]],REACH=[[.66,127],[.90,-132]]; // [左右,上下] / [正面からの角度, 体の芯からの高さ]
export const INY=-2.5; // 登場の前に、塔のどちら側の裏にいるか(正面からの角度)
const wallR=(X,a)=>X.srf?5:Math.min(TW/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),28.4),holdY=(X,u,d=0)=>clamp((X.yd??X.y)+(X.srf?u>0?68:-112:REACH[u>0?0:1][1])+d,13+(u>0?26:0),X.srf?384:354),palm=(X,th,y,o=0)=>{const R=wallR(X,th)+13+o,A=X.sx||X.o;return[A[0]+Math.cos(th)*R,y,A[2]+Math.sin(th)*R]};
const foot=(X,q)=>X.srf?X.yaw+Math.PI-q.e*(q.u>0?1.25:.85):X.yaw+q.e*REACH[q.u>0?0:1][0]; // 鉄塔は、体の前から抱く
// つかむ爪は壁の1点に刺さったまま動かない。体を引き上げるのは、上へ掛けた爪が刺さった後だけ
export function limbs(X,dt,w=0,hit,f){const die=X.act==='die',ghost=X.T===undefined;X.TT=(X.TT||0)+dt;X.yd??=X.y;
 if(ghost){X.yw0??=X.yaw;X.yaw=X.yw0+INY*(1-smooth(90,236,X.y));X.yd=X.y} // 戦う前の遠い姿: 塔を回りながら裏へ下りる
 const L=X.L||=LIMB.map(([e,u],i)=>({e,u,i,th:X.yaw+e*REACH[u>0?0:1][0],y:holdY(X,u,i%2?7:-7),t:-1,f0:0}));
 // 登りの拍子
 const free=!die&&X.sf===undefined&&X.lj===undefined&&X.it===undefined&&X.rr===undefined&&X.rs===undefined&&X.tw===undefined&&X.lm===undefined&&X.wk_===undefined&&!(X.act==='core'&&(X.m!=='fan'||X.wk>0)),gap=X.yd-X.y,sp=X.sp_||(ghost?Math.abs(X.vy||0):4.4);
 if(X.gt===undefined){X.gt=1;X.gs=1}
 if(X.gt<1){X.gt+=dt/X.gP;const a=L[X.gs>0?2:0],b=L[X.gs>0?3:1],go=q=>{if(q.t<0&&!q.fr){q.t=0;q.th0=q.th;q.y0=q.y;q.dur=clamp(.36*X.gP,.34,.98)}};if(X.gt>.03&&!X.ga){X.ga=1;go(a)}if(X.gt>.17&&!X.gb){X.gb=1;go(b)}
  if(X.gt>.38&&X.gy0===undefined){X.gy0=X.y;X.gy1=clamp(X.yd+sp*X.gP*.3,72,304)}if(X.gy0!==undefined&&!ghost&&X.sf===undefined&&X.lj===undefined&&!die){const u=sat((X.gt-.38)/.42);X.y=lerp(X.gy0,X.gy1,u*u*(3-2*u))}}
 else if(free){X.gt=0;X.gs=-X.gs;X.ga=X.gb=0;X.gy0=undefined;X.gP=clamp(14/Math.max(sp,1)*clamp(17/(gap+5),.42,1.1),.95,3.3)}
 const x=layer(X,dt),P=body(X,x,f),v=(j)=>add(P.C,qrot(P.q,[x[HANDS+j*4],x[HANDS+j*4+1],-x[HANDS+j*4+2]]));
 for(const q of L){const j=q.i,fr=x[HANDS+j*4+3],plant=()=>{q.t=-1;q.fr=q.re=0;q.hit=1;q.out=0;push(X,[0,-26*q.u],[5,-q.e*.35],[1,-14]);hit?.(palm(X,q.th,q.y,-9),q.i)};
  if(fr>.01){if(!q.fr){q.fr=1;q.t=-1;q.off=1}if(fr<q.f0-1e-5&&!q.re){q.re=1;const T=X.pl?.[j];q.th=T?T[0]:foot(X,q);q.y=T?T[1]:holdY(X,q.u);q.out=0;if(T)delete X.pl[j]}else if(fr>q.f0+1e-5)q.re=0}else if(q.fr)plant();q.f0=fr;
  if(!q.fr&&q.t<0&&!die&&X.it===undefined){const n=Math.abs(wrap(foot(X,q)-q.th))/.62+Math.max(0,q.ex||0)/14,mv=L.some(o=>o.t>=0);if(n>1&&!mv){q.t=0;q.th0=q.th;q.y0=q.y;q.dur=.62}}
  if(q.t>=0){q.t+=dt/q.dur;const u=sat(q.t),m=u<.60?-.06*smooth(.05,.36,u)+.62*smooth(.22,.60,u):.56+.44*Math.pow((u-.60)/.40,1.7),th1=foot(X,q)+clamp(-w*1.5,-.2,.2),y1=holdY(X,q.u,q.u>0?4:0);q.th=q.th0+wrap(th1-q.th0)*m;q.y=lerp(q.y0,y1,m);q.out=24*smooth(0,.34,u)*(1-Math.pow(sat((u-.60)/.40),2.4));if(u>=1)plant()}
  {const v=X.scr||(X.hv&&j===X.hk?X.hv:0);if(!q.fr&&q.t<0&&v)q.y=Math.max(10,q.y+v*dt)} // 爪が壁を裂きながら下がる
  q.p=palm(X,q.th,q.y,q.out||0);const o=norm([q.p[0]-(X.sx||X.o)[0],0,q.p[2]-(X.sx||X.o)[2]]);q.o=o;q.W=add(mad(q.p,o,(q.u>0?21:27)*LS),[0,q.u>0?-5:9,0]);q.F=v(j);q.k=fr}
 // 右手(か左手)を自機へ伸ばし切る
 if(P.ai>.01&&f){const q=L[X.ts>0?2:0],s=root(P,q);q.F=lerpV(q.F,mad(s,norm(sub(add(f.p,[P.rt[0]*q.e*26,34,P.rt[2]*q.e*26]),s)),(LEN[0][0]+LEN[0][1])*.97),P.ai)}
 // 届かない手足があれば体を引き戻す
 {const c0=P.C;for(let n=0;n<5;n++)for(const q of L){q.ex=0;if(q.k>.25||q.t>=0&&q.t<.9)continue;const s=root(P,q),d=sub(q.W,s),l=len(d),m=(LEN[q.u>0?0:1][0]+LEN[q.u>0?0:1][1])*.985;q.ex=l-m;if(l>m)shift(P,mul(d,(l-m)/l*.62))}
  const k=sub(P.C,c0),o=X.kk||[0,0,0],u=len(k)>=len(o)?k:lerpV(k,o,Math.exp(-9*dt));shift(P,sub(u,k));X.kk=u}
 for(const q of L)q.T=q.k>.001?lerpV(q.W,q.F,q.k):q.W;X.rol=x[5]}
const lerpV=(a,b,k)=>[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];
export function bossIn(f){const g=f.g_,X={k:'climber',name:'塔登り',en:'TOWER CLIMBER',act:'in',t:0,T:0,o:f.AC,y:74,vy:0,yaw:f.a0+INY,rol:0,it:0,pl:{2:[f.a0-.72,168],0:[f.a0-1.45,176]},yd:74,ts:-1,ls:-1,ss:-1,rq:-1,lc:2.7,p:[f.AC[0],60,f.AC[2]],parts:[],g:[],step:0,lt:[],el:[1,1,1],bt:[0,0,0],rest:[0,0,0],sl:4,rep:1};
 GRP.forEach((G,i)=>{const L=G.q.map((q,j)=>f.unit(G.k,{own:X,m:'x',q,j,gi:i,on:false,gn:1.8+i*.8+j*.9}));L.forEach(e=>e.h0=e.hp);X.g.push(L);X.parts.push(...L)});X.core=f.unit('core',{own:X,m:'x',q:CORE,on:false});X.parts.push(X.core);X.mouth=X.g[0][1];
 X.mu=[0,1,2].map(i=>null);X.cut=e=>{const i=e.mi;X.bt[i]=DT;X.rest[i]=DT+WAIT;X.mu[i]=null;/* 消えるのは鉄塔の後ろの街区だけ。戦う場所の光は残す */const a=f.a0+MAST[i];blackout(f,[f.AC[0]+Math.cos(a)*430,0,f.AC[2]+Math.sin(a)*430],{R:335,T:DT,mi:i});if(X.m==='chg'&&X.act==='core'){X.wk=2.6;X.op=true;X.charge=0;f.emit('stun',{p:X.core.p.slice()})}};
 const r=A=>A.reduce((s,e)=>s+e.hp,0)/A.reduce((s,e)=>s+e.max,0);X.bars=()=>[...X.g.map((A,i)=>[r(A),.8,X.act==='core'||X.bt[i]<=0]),[X.core.hp/X.core.max,1.6,X.act!=='core']];X.label=()=>X.top?[String(Math.max(0,Math.ceil(TOPT-X.tp))),'秒で塔が折れる']:X.act==='core'?[Math.ceil(X.core.hp/X.core.max*100)+'%','炉']:[Math.max(0,Math.round(298-X.y))+'m','頂まで'];g.bs=X;f.boss_(X)}
export function bossStep(f,dt){const X=f.X,g=f.g_;X.t+=dt;X.T+=dt;const ring=f.mode==='ring';
 // 登る: 手足を1本ずつ送るので、進みは波打つ。電気が切れると止まりかける
 const cut=X.bt.some(b=>b>0),on=X.act==='on'||X.act==='core',/* 長引くほど登りが速くなる。停電をつないで時間だけ稼ぐ手を閉じる */hs=1+Math.max(0,X.T-72)/14,sp=X.act==='die'?0:!ring?1.2:X.y>298?0:(cut?.95:X.act==='core'?3.0:4.4)*hs;X.sp_=sp;X.slip=(X.slip||0)-dt;act(f,X,dt,ring,cut);if(X.act!=='die'&&X.lj===undefined)X.yd=clamp(X.yd+sp*dt,72,304);
 if(X.it!==undefined)X.yaw=f.a0+INY*(1-smooth(.86,2.06,X.it));else X.yaw+=clamp(wrap(f.th-X.yaw),-1,1)*Math.min(1,dt*(cut?.35:.9));X.rk=damp(X.rk||0,0,1.6,dt);limbs(X,dt,ring?f.w:0,(p,i)=>f.emit('step',{p,i}),f);X.p=[X.o[0],X.y,X.o[2]];hold(f,X);
 for(const e of X.parts)e.p=onBody(X,e.q);if(ring){const w=clamp(X.y+4,58,326);f.ry=damp(f.ry,w,1.3,dt)}
 if(X.act==='die')return die(f,X,dt);if(!ring)return;const tl=X.lj!==undefined||X.sf<2.2||X.rr<1.4?0:dt;/* 跳んでいる間と、落ちて片手でぶら下がる間は狙えない */if(X.act==='in'){if(X.t>2)X.t=2;X.act='on';X.t=0;X.it=undefined;X.pl=null;X.rr=0;f.emit('open',{});}
 // 変圧器: いまの高さに近い段の1つが光る。壊すと、休んでからまた使える
 for(let i=0;i<3;i++){X.bt[i]=Math.max(0,X.bt[i]-dt);X.rest[i]=Math.max(0,X.rest[i]-dt);X.el[i]=damp(X.el[i],X.bt[i]>0?0:1,X.bt[i]>0?6:3,dt);let e=X.mu[i];const y=LV.reduce((a,b)=>Math.abs(b-f.ry-8)<Math.abs(a-f.ry-8)?b:a);
  if(!e&&X.rest[i]<=0)e=X.mu[i]=f.unit('sub',{m:'mast',mi:i,on:globalThis.process?.env?.GIM!=='0',p:mastPos(f,i,y)});if(e){e.p=[e.p[0],damp(e.p[1],y,2.5,dt),e.p[2]]}}
 // 守り: 電気が来ている組は、受けた分のほとんどを打ち消す
 X.g.forEach((A,i)=>{for(const e of A){e.on=e.hp>0;e.sh=damp(e.sh||0,0,5,dt);if(X.bt[i]<=0&&e.hp>0&&e.hp<e.h0){e.hp=e.h0-(e.h0-e.hp)*SH;if(!(e.sq>0)){e.sq=.5;f.emit('shield',{p:e.p.slice()})}e.sh=1}e.sq=(e.sq||0)-dt;e.h0=e.hp;if(e.hp<=0&&!e.bk){e.bk=1;X.rk=1;f.emit('part',{p:e.p.slice(),k:e.k});if(A.every(o=>o.hp<=0)){X.slip=1.15;fall(f,X,e);f.stop(.12,.1,'smash_');f.emit('slip',{p:X.p.slice()});f.aid(X,e)}}}});
 const live=X.g.map((A,i)=>X.bt[i]<=0&&A.some(e=>e.hp>0)),n=X.g.filter(A=>A.some(e=>e.hp>0)).length,hot=3-n;
 // 探照灯: 狙い撃ち
 if(live[0])for(const e of X.g[0])if(e.hp>0){e.gn-=tl*(1+.22*hot);e.ch=sat(1-e.gn/.65);if(e.gn<=0){e.gn=4.5+f.r();if((e.sn=(e.sn||0)+1)%3)f.shoot(e.p,1.28,(f.r()-.5)*5,(f.r()-.5)*4);else f.fan(e.p,1.6,3,12,0);f.emit('gunfire',{p:e.p.slice()})}}
 // 腕の砲: 扇
 if(live[2])for(const e of X.g[2])if(e.hp>0){e.gn-=tl*(1+.22*hot);e.ch=sat(1-e.gn/.75);if(e.gn<=0){e.gn=6.2;f.fan(e.p,1.75,5,25,e.j?8:-8);f.emit('gunfire',{p:e.p.slice(),k:2})}}
 // 放電塔: 縦の雷。1秒前から筋が光る
 if(live[1]||X.y>297){X.bz=(X.bz??7)-tl*(1+.2*hot);if(X.bz<=0&&!busy(X)){X.bz=(X.y>297?3.6:hot?6.2:8);X.rs=0;X.rq=-X.rq;/* 最初の部位を壊すまでは間を空けて、避け方を覚えてもらう */const c=clamp(f.l+f.vl*.4,-24,24),k=X.y>297?3:hot?2:1;for(let i=0;i<k;i++)X.lt.push({l:i?clamp(c+(i%2?1:-1)*(16+f.r()*8),-30,30):c,t:0,d:i*.12});f.emit('charge',{p:X.g[1][0].p.slice()})}}
 for(const b of X.lt){b.t+=dt;if(b.t>LW+b.d&&!b.on){b.on=1;b.p=add(add(f.o,mul(f.rt,b.l)),[0,0,0]);f.emit('bolt',{p:b.p,l:b.l});if(Math.abs(f.l-b.l)<5.2&&f.phase==='play'){f.why='落雷';f.hurt(1,f.p);f.why=null}}}X.lt=X.lt.filter(b=>b.t<LW+.4+b.d);
 // 剥がれた外壁が落ちてくる
 if((X.sl-=tl)<=RIP&&X.tw===undefined&&!busy(X)&&near(f,X)<0&&!(X.act==='core'&&X.m!=='fan')&&X.act!=='die'){X.tw=0;X.ts=X.lm!==undefined?X.ls:-X.ts}
 if(X.tw>=RIP&&!X.sb&&!X.sd){X.sl=Math.max(-2,X.sl)+6.5-1.1*hot;const q=X.L[X.ts>0?2:0],p=palm(X,q.th,q.y,-10);X.sb=f.unit('slab',{m:'mast',p,j:f.r()*6.28});f.emit('tear',{p:p.slice()})}
 if(X.sb&&X.tw>=REL){const e=X.sb,T=2.2,[c]=f.orb(f.th-f.w*T),q=e.p,to=add(mad(c,f.rt,clamp(f.l+(f.r()-.5)*36,-26,26)),[0,(f.r()-.5)*20,0]);e.m='slab';e.t=0;e.vx=(to[0]-q[0])/T;e.vz=(to[2]-q[2])/T;e.vy=(to[1]-q[1])/T+13*T;X.sb=null;X.sd=1}
 if(X.act==='on'&&!n){X.act='core';X.t=0;X.m='fan';X.mt=0;X.wk=0;X.mouth=X.core;f.emit('bare',{p:X.core.p.slice()})}
 if(X.act==='core'){const e=X.core;e.on=e.hp>0;f.maw(X,e,dt,{tf:2.8,tc:3.6,need:95,next:()=>'fan',fan:hp=>{const n=hp<.5?3:2;for(let i=0;i<n;i++)f.Q.push({t:.4+i*.7,f:()=>{if(X.act==='core'&&!(X.wk>0)){f.fan(e.p,1.75,i%2?3:5,i%2?12:26,i%2?0:8);f.emit('gunfire',{p:e.p.slice(),k:2})}}})}});if(e.hp<=0&&f.phase==='play'){X.dy=0;f.kill_(e.p.slice(),30000)}}
 // 登り切られると、塔が折れて負ける。停電の間は進みが遅い
 if(X.y>297&&!X.top){X.top=1;X.tp=0;if(!busy(X)){X.rs=0;X.rq=-X.rq}f.emit('top',{p:X.p.slice()})}if(X.top&&f.phase==='play'){X.tp+=dt*(cut?Math.min(1,.45*hs):1);if(X.tp>TOPT){f.why='塔が折れた';f.inv=f.lp=f.rl=0;f.emit('snap',{p:[X.o[0],X.y+20,X.o[2]]});f.hurt(99,f.p);f.why=null}}}
// ---- 体を大きく使う行動の進み。1つが終わるまで次を始めない
const busy=X=>X.sf!==undefined||X.lj!==undefined||X.rr!==undefined||X.it!==undefined||X.wk_!==undefined||X.tw<2.7||X.rs<2.5;
// 跳べる鉄塔の番号。自機がこれから横切る物だけ。電気が戻る直前からよい
const near=(f,X)=>{if(X.lc>0||X.act!=='on'||f.phase!=='play'||X.bt.some(b=>b>.3)||busy(X)&&X.wk_===undefined||X.tw!==undefined||X.rs!==undefined||X.y<84||X.y>286)return-1;const g=Math.sign(f.w||1);return MAST.findIndex(a=>{const d=wrap(f.a0+a-f.th)*g;return d>-.02&&d<.66})};
const drop=(X)=>{if(X.sb){X.sb.m='slab';X.sb.vx=X.sb.vz=X.sb.vy=0;X.sb=null}};
function fall(f,X,e){if(X.lj!==undefined)return;drop(X);X.tw=X.rs=X.lm=X.wk_=X.rr=undefined;X.sd=0;X.sf=0;X.ss=e.q[1]>0?-1:1;X.sy=X.y;X.yd-=22;push(X,[4,-1.6],[1,60])}
function act(f,X,dt,ring,cut){const up=(k,d,g)=>{if(X[k]!==undefined&&(X[k]+=dt)>=d){X[k]=undefined;g?.()}};X.scr=0;
 if(X.act==='die'){if(X.t<dt*1.5){drop(X);X.tw=X.rs=X.lm=X.wk_=X.rr=X.sf=X.lj=X.it=undefined;X.srf=0;X.ax=X.sx=null}if(X.t>SCR&&X.t<OFF){X.scr=-34*Math.sin(Math.PI*sat((X.t-SCR)/(OFF-SCR)))-6;X.y=Math.max(62,X.y+X.scr*dt)}X.slip=X.t>SCR&&!X.br?.1:0;return}
 up('tw',THR+.1,()=>{X.sd=0});up('rs',BLT);up('rr',ROR);up('sf',SLP);up('wk_',1.05);if(X.it!==undefined)X.it=Math.min(X.it+dt,3.1);
 if(X.sf!==undefined){const u=sat((X.sf-.12)/(CATCH-.12)),y=X.sy-22*u**1.7;if(u<1){X.scr=(y-X.y)/Math.max(dt,1e-4);X.y=y;X.gt=1}}
 if(X.act==='on'&&ring){if(cut&&X.lm===undefined&&!busy(X)){X.lm=0;X.ls=-X.ls;push(X,[5,.5*X.ls])}else if(X.lm!==undefined){X.lm+=dt;if(!cut){X.lm=undefined;X.wk_=0}}}else X.lm=undefined;
 // 停電の間: 空いた手で壁をつかみ、体重を支え切れずに爪が壁を裂く
 {const u=X.tw===undefined&&X.rs===undefined?strug(X.lm):-1,j=X.ls>0?2:0;X.hk=j;X.hv=u>TEARS&&u<TEARE?-96*smooth(TEARS,TEARE,u)-8:0;if(u>=0&&u<.1)(X.pl||={})[j]=[X.yaw+LIMB[j][0]*.60,Math.min(350,X.y+96)]}
 // 隣の鉄塔へ跳ぶ: 自機がこれから横切る鉄塔があり、停電していない時だけ
 X.lc-=dt;if(X.lj===undefined&&ring){const i=near(f,X);if(i>=0){X.lj=0;X.li=i;X.lh=Math.sign(f.w||1);X.ly=X.y;X.gt=1;X.lm=X.wk_=undefined}}
 if(X.lj!==undefined){X.lj+=dt;const t=X.lj,m=mastPos(f,X.li),A=X.o,go=sat((t-JMP)/(GRB-JMP)),bk=sat((t-BACK-.06)/(LND-BACK-.06)),k=t<BACK?go:1-bk,a=X.li,o=norm([m[0]-A[0],0,m[2]-A[2]]),r=[-o[2],0,o[0]],T=X.ml?.i===a?X.ml.a*X.y:0;
  X.srf=t>=JMP&&t<BACK+.12?1:0;const e=smooth(0,1,k)*.35+k*.65,D=len([m[0]-A[0],0,m[2]-A[2]]),s=Math.sin(Math.PI*k)*(t<BACK?-14*X.lh:0);X.sx=X.srf?[m[0]+o[0]*T,0,m[2]+o[2]*T]:null;const u=(D-80)*e+T*k;X.ax=[A[0]+o[0]*u+r[0]*s,0,A[2]+o[2]*u+r[2]*s];
  if(t<JMP){X.y=X.ly;X.lt_=clamp(f.ry-26,82,290)}else if(t<BACK)X.y=lerp(X.ly,X.lt_,go)+18*Math.sin(Math.PI*go);else X.y=lerp(X.lt_,clamp(X.ly+12,84,296),bk)+24*Math.sin(Math.PI*bk);if(t>LND&&t<LND+.36){X.scr=-34*(1-sat((t-LND)/.36));X.y+=X.scr*dt;X.yd=X.y}
  X.yd=X.y;if(t-dt<GRB&&t>=GRB)X.ml={i:a,a:0,v:.085};if(t-dt<BACK&&t>=BACK)X.ml.v-=.10;if(t>=LPE){X.lj=undefined;X.ax=X.sx=null;X.srf=0;X.lc=16;X.yd=X.y}}
 if(X.ml){X.ml.v+=(-30*X.ml.a-2.4*X.ml.v)*dt;X.ml.a+=X.ml.v*dt}}
// 剥がした外壁は、投げるまで手の中にある
const hold=(f,X)=>{if(X.sb){const q=X.L[X.ts>0?2:0],a=root(X.bd,q),d=norm(sub(q.T,a));X.sb.p=mad(q.T,d,X.tw<RIP+.1?14:27);if(X.sb.gone||X.sb.hp<=0){X.sb=null;X.sd=1}}};
// 手が離れ、塔の壁を削りながら滑り落ち、根元で爆ぜる
function die(f,X,dt){for(const e of X.parts)e.on=false;for(const e of X.mu)if(e)e.gone=1;X.lt=[];X.rk=Math.min(1.6,(X.rk||0)+dt*2.2);X.bn=(X.bn||0)-dt;
 if(X.t>OFF){if(X.fg===undefined){X.fg=clamp(2*(X.y-58)/.72,20,64);X.dy=24}X.dy=Math.min(150,X.dy+X.fg*dt);X.y=Math.max(58,X.y-X.dy*dt)}
 // 爆ぜるのは、外れる手足の先と体の縁だけ。小さく刻み、離れていく手と落ちる体を煙で隠さない
 {const Q=[[.14,2],[.60,1],[.90,3],[1.84,0]],b=Q[X.bi||0],s=()=>f.r()<.5?-1:1;if(b&&X.t>=b[0]){X.bi=(X.bi||0)+1;f.emit('blow',{p:X.L[b[1]].p.slice(),k:.5})}
  if(X.bn<=0&&!(X.cr>.7)){const w=X.t<OFF;X.bn=w?.42+.2*f.r():.26+.14*f.r();f.emit('blow',{p:onBody(X,[w?20:0,s()*(66+10*f.r()),(f.r()-.5)*(w?90:110)]),k:w?.22+.16*f.r():.30+.22*f.r()})}}
 if(X.br)X.cr+=dt;if(X.y<=58.5&&X.t>OFF+.5&&!X.br){X.br=1;X.cr=0;f.boost=1;f.emit('break',{p:[X.bd.C[0],20,X.bd.C[2]]});blackout(f,[X.o[0],0,X.o[2]],{R:1400,T:2.6,fin:1})}if(X.t>10||X.br&&(X.bw=(X.bw||0)+dt)>2.6)if(!X.dn){X.dn=1;f.win_()}}
// 円の戦いのカメラ: 登る機械を、下から見上げ気味に追う
export function bossView(f,asp){const X=f.X||f.g_.bs,lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/K.loopT)):0,kl=1-Math.min(.42,.225*asp),p=add(add(mad(f.o,f.f,-25-9*lk),mul(f.rt,f.l*kl)),[0,7+f.h*.66,0]),y=X?lerp(f.ry+10,X.y+16,.62):f.ry+14,t=[f.AC[0],y,f.AC[2]];return{p,q:qlook(norm(sub(add(mad(t,f.rt,f.cx*14),[0,lk*f.lR*3,0]),p)),f.roll*.10),fov:1.0}}
// 自動の手: 腕前に応じて変圧器を狙い、消えた組へ火力を集める。縦の雷は横へ避ける
export function bossBot(b,f,dt,O){const X=f.X,k=b.k,L=f.lim();if(X.act==='die')return O;
 const r=X.lt.find(q=>!q.on&&q.t>k.rt*.8&&Math.abs(q.l-f.l)<9);if(r&&b.lt!==r){b.lt=r;b.lg=b.r()<.45+.55*k.av}if(r&&b.lg){b.av=.15;b.ax=f.l>r.l?(f.l>14?-.8:.75):(f.l<-14?.8:-.75);b.ay=b.y}
 if(globalThis.process?.env?.GIM!=='0'){const A=X.bt.findIndex((t,i)=>t>0&&X.g[i].some(e=>e.hp>0));if(A>=0){b.mw=undefined;const e=X.g[A].find(e=>e.hp>0&&f.proj(e.p));if(e&&b.r()<.4+.6*k.av&&!f.beam){b.g=e;b.th=.2}}
  else{const e=X.mu.find((e,i)=>e&&e.hp>0&&(X.act==='core'?X.m==='chg':X.g[i].some(o=>o.hp>0))&&(s=>s&&Math.abs(s[0])<.92&&Math.abs(s[1])<.9)(f.proj(e.p)));if(e){b.mw??=k.rt*(1+2*b.r())+(b.r()<.3+.7*k.av?0:5);if((b.mw-=dt)<0&&!f.beam){b.g=e;b.th=.15}}}}
 return O}
