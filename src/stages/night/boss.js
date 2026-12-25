// ボス「塔登り」: 高さ400mの塔を抱えて登る機械。動きと戦い方だけ。絵は climber.js
// 塔へ電気を送る鉄塔が3本。どれかの変圧器を壊すと、その街区が消え、つながる弱点の守りが8.5秒切れる。どの弱点から消すかは遊ぶ人が選ぶ
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,dist,qlook}from'../../math.js';import{K}from'../../fight.js';import{blackout,dark}from'./world.js';
export const TH=400,TW=23,MR=172,LV=[96,150,204,258,312,366],DT=8.5,WAIT=9,SH=.17,TOPT=22; // TOPT=登り切ってから塔が折れるまでの秒
export const MAST=[.62,2.72,4.80]; // 入ってきた向きからの角度
export const LW=1.45; // 縦の雷の前触れの長さ(秒)
export const BS=1.4; // 体の大きさ。形は1.0で作り、置く時に掛ける
export const GRP=[{k:'eye',n:'探照灯',q0:[[63.6,-12.9,34.3],[65.0,0.0,34.3],[63.6,12.9,34.3]]},{k:'coil',n:'放電塔',q0:[[25.0,-57.1,2.9],[25.0,57.1,2.9]]},{k:'arm',n:'腕の砲',q0:[[35.7,-24.3,-25.7],[35.7,24.3,-25.7]]}];for(const G of GRP)G.q=G.q0.map(q=>q.map(v=>v*BS));
export const CORE=[93,0,4];
const wrap=d=>d-Math.round(d/6.28318531)*6.28318531;
export const mastPos=(f,i,y=0)=>{const a=f.a0+MAST[i];return[f.AC[0]+Math.cos(a)*MR,y,f.AC[2]+Math.sin(a)*MR]};
// 体の座標 [塔から外へ, 右, 上] → 世界
export const onBody=(X,q)=>{const c=Math.cos(X.yaw),s=Math.sin(X.yaw),r=X.rol||0,x=q[1]*Math.cos(r)-q[2]*Math.sin(r),y=q[1]*Math.sin(r)+q[2]*Math.cos(r);return[X.o[0]+c*q[0]+s*x,X.y+(X.gy||0)+y,X.o[2]+s*q[0]-c*x]};
// ---- 手足。爪は塔の壁の1点をつかみ、体が動いても離れない。ずれが大きくなった手から、反対側の組が掛かっている間に掛け直す
export const LIMB=[[-1,1],[1,-1],[1,1],[-1,-1]],REACH=[[.46,103],[.62,-97]]; // [左右,上下] / [正面からの角度, 体の芯からの高さ]
const wallR=a=>Math.min(TW/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),28.4),holdY=(X,u,d=0)=>clamp(X.y+REACH[u>0?0:1][1]+d,13+(u>0?26:0),354),palm=(X,th,y,o=0)=>{const R=wallR(th)+13+o;return[X.o[0]+Math.cos(th)*R,y,X.o[2]+Math.sin(th)*R]};
export function limbs(X,dt,w=0,hit){const die=X.act==='die',L=X.L||=LIMB.map(([e,u],i)=>({e,u,i,th:X.yaw+e*REACH[u>0?0:1][0],y:holdY(X,u,i%2?7:-7),t:-1,go:0}));/* 爪が掛かった衝撃で胴が沈み、行き過ぎてから戻る */{const n=Math.max(1,Math.ceil(dt*60)),h=dt/n;for(let i=0;i<n;i++){X.gv=(X.gv||0)+(-70*(X.gy||0)-9*(X.gv||0))*h;X.gy=(X.gy||0)+X.gv*h;X.gw=(X.gw||0)+(-40*(X.gr||0)-6*(X.gw||0))*h;X.gr=(X.gr||0)+X.gw*h}}
 for(const q of L){q.et=wrap(X.yaw+q.e*REACH[q.u>0?0:1][0]-q.th);q.ey=holdY(X,q.u)-q.y;q.need=Math.abs(q.et)/.30+Math.abs(q.ey)/9.5}
 if(!die){const mv=L.filter(q=>q.t>=0),c=L.filter(q=>q.t<0).sort((a,b)=>b.need-a.need)[0];if(c&&(c.need>1&&(!mv.length||mv.length<2&&mv[0].i>>1===c.i>>1&&mv[0].t>.3)||c.need>3.2)){c.t=0;c.th0=c.th;c.y0=c.y}}
 for(const q of L){if(die){q.go=damp(q.go,1,2.2,dt);q.y=lerp(q.y,X.y+(q.u>0?74:-70),q.go);q.th+=wrap(X.yaw+q.e*1.15-q.th)*q.go;q.out=q.go*(22+9*Math.sin(X.t*9+q.i*2.1));q.p=palm(X,q.th,q.y,q.out);q.t=-1;continue}
  if(X.slip>0&&q.t<0)q.y+=X.vy*dt*.92; // 滑り落ちる間は、爪が壁を引っかきながら下がる
  if(q.t>=0){q.t+=dt/.68;const u=sat(q.t),m=u<.60?-.10*smooth(.05,.42,u):-.10+1.10*Math.pow((u-.60)/.40,2.1),th1=X.yaw+q.e*REACH[q.u>0?0:1][0]+clamp(-w*1.5,-.26,.26),y1=holdY(X,q.u,X.vy>.4?7.5:0);q.th=q.th0+wrap(th1-q.th0)*m;q.y=lerp(q.y0,y1,m);q.out=16*smooth(0,.40,u)*(1-Math.pow(sat((u-.62)/.38),2.4));if(u>=1){q.t=-1;q.out=0;q.hit=1;X.gv=(X.gv||0)-34;X.gw=(X.gw||0)+q.e*.22;hit?.(palm(X,q.th,q.y,-9),q.i)}}else q.out=damp(q.out||0,0,9,dt);
  q.p=palm(X,q.th,q.y,q.out)}}
export function bossIn(f){const g=f.g_,X={k:'climber',name:'塔登り',en:'TOWER CLIMBER',act:'in',t:0,T:0,o:f.AC,y:74,vy:0,yaw:f.a0,rol:0,p:[f.AC[0],60,f.AC[2]],parts:[],g:[],step:0,lt:[],el:[1,1,1],bt:[0,0,0],rest:[0,0,0],sl:4,rep:1};
 GRP.forEach((G,i)=>{const L=G.q.map((q,j)=>f.unit(G.k,{own:X,m:'x',q,j,gi:i,on:false,gn:1.8+i*.8+j*.9}));L.forEach(e=>e.h0=e.hp);X.g.push(L);X.parts.push(...L)});X.core=f.unit('core',{own:X,m:'x',q:CORE,on:false});X.parts.push(X.core);X.mouth=X.g[0][1];
 X.mu=[0,1,2].map(i=>null);X.cut=e=>{const i=e.mi;X.bt[i]=DT;X.rest[i]=DT+WAIT;X.mu[i]=null;/* 消えるのは鉄塔の後ろの街区だけ。戦う場所の光は残す */const a=f.a0+MAST[i];blackout(f,[f.AC[0]+Math.cos(a)*430,0,f.AC[2]+Math.sin(a)*430],{R:335,T:DT,mi:i});if(X.m==='chg'&&X.act==='core'){X.wk=2.6;X.op=true;X.charge=0;f.emit('stun',{p:X.core.p.slice()})}};
 const r=A=>A.reduce((s,e)=>s+e.hp,0)/A.reduce((s,e)=>s+e.max,0);X.bars=()=>[...X.g.map((A,i)=>[r(A),.8,X.act==='core'||X.bt[i]<=0]),[X.core.hp/X.core.max,1.6,X.act!=='core']];X.label=()=>X.top?[String(Math.max(0,Math.ceil(TOPT-X.tp))),'秒で塔が折れる']:X.act==='core'?[Math.ceil(X.core.hp/X.core.max*100)+'%','炉']:[Math.max(0,Math.round(298-X.y))+'m','頂まで'];g.bs=X;f.boss_(X)}
export function bossStep(f,dt){const X=f.X,g=f.g_;X.t+=dt;X.T+=dt;const ring=f.mode==='ring';
 // 登る: 手足を1本ずつ送るので、進みは波打つ。電気が切れると止まりかける
 const cut=X.bt.some(b=>b>0),on=X.act==='on'||X.act==='core',/* 長引くほど登りが速くなる。停電をつないで時間だけ稼ぐ手を閉じる */hs=1+Math.max(0,X.T-72)/14,sp=X.act==='die'?0:!ring?1.2:X.y>298?0:(cut?.95:X.act==='core'?3.0:4.4)*hs;X.step+=dt*(sp>.9?1.05:.3);const ph=X.step%1;
 const tv=X.slip>0?-24*sat(X.slip*2):sp*2*Math.pow(Math.sin(ph*Math.PI),2);X.slip=(X.slip||0)-dt;X.vy=damp(X.vy,tv,X.slip>0?9:6,dt);if(X.act!=='die')X.y=clamp(X.y+X.vy*dt,72,304);
 X.yaw+=clamp(wrap(f.th-X.yaw),-1,1)*Math.min(1,dt*(cut?.35:.9));X.rk=damp(X.rk||0,0,1.6,dt);X.rol=.05*Math.sin(X.step*3.14159)+(X.gr||0)+X.rk*Math.sin(X.T*9)*.12;X.p=[X.o[0],X.y,X.o[2]];limbs(X,dt,ring?f.w:0,(p,i)=>f.emit('step',{p,i}));
 for(const e of X.parts)e.p=onBody(X,e.q);if(ring){const w=clamp(X.y+4,58,326);f.ry=damp(f.ry,w,1.3,dt)}
 if(X.act==='die')return die(f,X,dt);if(!ring)return;if(X.act==='in'){if(X.t>2)X.t=2;X.act='on';X.t=0;f.emit('open',{});}
 // 変圧器: いまの高さに近い段の1つが光る。壊すと、休んでからまた使える
 for(let i=0;i<3;i++){X.bt[i]=Math.max(0,X.bt[i]-dt);X.rest[i]=Math.max(0,X.rest[i]-dt);X.el[i]=damp(X.el[i],X.bt[i]>0?0:1,X.bt[i]>0?6:3,dt);let e=X.mu[i];const y=LV.reduce((a,b)=>Math.abs(b-f.ry-8)<Math.abs(a-f.ry-8)?b:a);
  if(!e&&X.rest[i]<=0)e=X.mu[i]=f.unit('sub',{m:'mast',mi:i,on:globalThis.process?.env?.GIM!=='0',p:mastPos(f,i,y)});if(e){e.p=[e.p[0],damp(e.p[1],y,2.5,dt),e.p[2]]}}
 // 守り: 電気が来ている組は、受けた分のほとんどを打ち消す
 X.g.forEach((A,i)=>{for(const e of A){e.on=e.hp>0;e.sh=damp(e.sh||0,0,5,dt);if(X.bt[i]<=0&&e.hp>0&&e.hp<e.h0){e.hp=e.h0-(e.h0-e.hp)*SH;if(!(e.sq>0)){e.sq=.5;f.emit('shield',{p:e.p.slice()})}e.sh=1}e.sq=(e.sq||0)-dt;e.h0=e.hp;if(e.hp<=0&&!e.bk){e.bk=1;X.rk=1;f.emit('part',{p:e.p.slice(),k:e.k});if(A.every(o=>o.hp<=0)){X.slip=1.15;f.stop(.12,.1,'smash_');f.emit('slip',{p:X.p.slice()});f.aid(X,e)}}}});
 const live=X.g.map((A,i)=>X.bt[i]<=0&&A.some(e=>e.hp>0)),n=X.g.filter(A=>A.some(e=>e.hp>0)).length,hot=3-n;
 // 探照灯: 狙い撃ち
 if(live[0])for(const e of X.g[0])if(e.hp>0){e.gn-=dt*(1+.22*hot);e.ch=sat(1-e.gn/.65);if(e.gn<=0){e.gn=4.5+f.r();if((e.sn=(e.sn||0)+1)%3)f.shoot(e.p,1.28,(f.r()-.5)*5,(f.r()-.5)*4);else f.fan(e.p,1.6,3,12,0);f.emit('gunfire',{p:e.p.slice()})}}
 // 腕の砲: 扇
 if(live[2])for(const e of X.g[2])if(e.hp>0){e.gn-=dt*(1+.22*hot);e.ch=sat(1-e.gn/.75);if(e.gn<=0){e.gn=6.2;f.fan(e.p,1.75,5,25,e.j?8:-8);f.emit('gunfire',{p:e.p.slice(),k:2})}}
 // 放電塔: 縦の雷。1秒前から筋が光る
 if(live[1]||X.y>297){X.bz=(X.bz??7)-dt*(1+.2*hot);if(X.bz<=0){X.bz=X.y>297?3.6:hot?6.2:8;/* 最初の部位を壊すまでは間を空けて、避け方を覚えてもらう */const c=clamp(f.l+f.vl*.4,-24,24),k=X.y>297?3:hot?2:1;for(let i=0;i<k;i++)X.lt.push({l:i?clamp(c+(i%2?1:-1)*(16+f.r()*8),-30,30):c,t:0,d:i*.12});f.emit('charge',{p:X.g[1][0].p.slice()})}}
 for(const b of X.lt){b.t+=dt;if(b.t>LW+b.d&&!b.on){b.on=1;b.p=add(add(f.o,mul(f.rt,b.l)),[0,0,0]);f.emit('bolt',{p:b.p,l:b.l});if(Math.abs(f.l-b.l)<5.2&&f.phase==='play'){f.why='落雷';f.hurt(1,f.p);f.why=null}}}X.lt=X.lt.filter(b=>b.t<LW+.4+b.d);
 // 剥がれた外壁が落ちてくる
 if((X.sl-=dt)<=0&&X.act!=='die'){X.sl=6.5-1.1*hot;const T=2.6,[c]=f.orb(f.th-f.w*T),q=onBody(X,[36,(f.r()-.5)*60,96]),to=add(mad(c,f.rt,clamp(f.l+(f.r()-.5)*36,-26,26)),[0,(f.r()-.5)*20,0]);f.unit('slab',{m:'slab',p:q,vx:(to[0]-q[0])/T,vz:(to[2]-q[2])/T,vy:(to[1]-q[1])/T+13*T,j:f.r()*6.28});f.emit('tear',{p:q})}
 if(X.act==='on'&&!n){X.act='core';X.t=0;X.m='fan';X.mt=0;X.wk=0;X.mouth=X.core;f.emit('bare',{p:X.core.p.slice()})}
 if(X.act==='core'){const e=X.core;e.on=e.hp>0;f.maw(X,e,dt,{tf:2.8,tc:3.6,need:95,next:()=>'fan',fan:hp=>{const n=hp<.5?3:2;for(let i=0;i<n;i++)f.Q.push({t:.4+i*.7,f:()=>{if(X.act==='core'&&!(X.wk>0)){f.fan(e.p,1.75,i%2?3:5,i%2?12:26,i%2?0:8);f.emit('gunfire',{p:e.p.slice(),k:2})}}})}});if(e.hp<=0&&f.phase==='play'){X.dy=0;f.kill_(e.p.slice(),30000)}}
 // 登り切られると、塔が折れて負ける。停電の間は進みが遅い
 if(X.y>297&&!X.top){X.top=1;X.tp=0;f.emit('top',{p:X.p.slice()})}if(X.top&&f.phase==='play'){X.tp+=dt*(cut?Math.min(1,.45*hs):1);if(X.tp>TOPT){f.why='塔が折れた';f.inv=f.lp=f.rl=0;f.emit('snap',{p:[X.o[0],X.y+20,X.o[2]]});f.hurt(99,f.p);f.why=null}}}
// 手が離れ、塔の壁を削りながら滑り落ち、根元で爆ぜる
function die(f,X,dt){for(const e of X.parts)e.on=false;for(const e of X.mu)if(e)e.gone=1;X.lt=[];X.dy=Math.min(120,(X.dy||0)+(X.t<1.1?6:46)*dt);X.y=Math.max(58,X.y-X.dy*dt);X.rk=Math.min(1.6,(X.rk||0)+dt*2.2);X.bn=(X.bn||0)-dt;if(X.bn<=0&&X.t<5.6){X.bn=.14+.1*f.r();f.emit('blow',{p:onBody(X,[35+40*f.r(),(f.r()-.5)*125,(f.r()-.5)*110]),k:.7+f.r()*.9})}
 if(X.y<=58.5&&!X.br){X.br=1;f.boost=1;f.emit('break',{p:[X.o[0],20,X.o[2]]});blackout(f,[X.o[0],0,X.o[2]],{R:1400,T:2.6,fin:1})}if(X.t>7||X.br&&(X.bw=(X.bw||0)+dt)>2.6)if(!X.dn){X.dn=1;f.win_()}}
// 円の戦いのカメラ: 登る機械を、下から見上げ気味に追う
export function bossView(f,asp){const X=f.X||f.g_.bs,lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/K.loopT)):0,kl=1-Math.min(.42,.225*asp),p=add(add(mad(f.o,f.f,-25-9*lk),mul(f.rt,f.l*kl)),[0,7+f.h*.66,0]),y=X?lerp(f.ry+10,X.y+16,.62):f.ry+14,t=[f.AC[0],y,f.AC[2]];return{p,q:qlook(norm(sub(add(mad(t,f.rt,f.cx*14),[0,lk*f.lR*3,0]),p)),f.roll*.10),fov:1.0}}
// 自動の手: 腕前に応じて変圧器を狙い、消えた組へ火力を集める。縦の雷は横へ避ける
export function bossBot(b,f,dt,O){const X=f.X,k=b.k,L=f.lim();if(X.act==='die')return O;
 const r=X.lt.find(q=>!q.on&&q.t>k.rt*.8&&Math.abs(q.l-f.l)<9);if(r&&b.lt!==r){b.lt=r;b.lg=b.r()<.45+.55*k.av}if(r&&b.lg){b.av=.15;b.ax=f.l>r.l?(f.l>14?-.8:.75):(f.l<-14?.8:-.75);b.ay=b.y}
 if(globalThis.process?.env?.GIM!=='0'){const A=X.bt.findIndex((t,i)=>t>0&&X.g[i].some(e=>e.hp>0));if(A>=0){b.mw=undefined;const e=X.g[A].find(e=>e.hp>0&&f.proj(e.p));if(e&&b.r()<.4+.6*k.av&&!f.beam){b.g=e;b.th=.2}}
  else{const e=X.mu.find((e,i)=>e&&e.hp>0&&(X.act==='core'?X.m==='chg':X.g[i].some(o=>o.hp>0))&&(s=>s&&Math.abs(s[0])<.92&&Math.abs(s[1])<.9)(f.proj(e.p)));if(e){b.mw??=k.rt*(1+2*b.r())+(b.r()<.3+.7*k.av?0:5);if((b.mw-=dt)<0&&!f.beam){b.g=e;b.th=.15}}}}
 return O}
