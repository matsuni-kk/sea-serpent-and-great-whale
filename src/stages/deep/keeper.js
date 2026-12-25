// 門番: 海溝の口に鎖で留められた耐圧要塞。触手は広い爆発で外し、炉は狭く強い爆発で潰す。体力ぶん外殻がへこみ、最後は水圧で内側へ潰れる
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dist,norm,cross}from'../../math.js';import{torp,pos}from'./foes.js';
export const HULL={rx:62,ry:72,core:72,cy:-4,elb:126};
// 触手: [組, 左右の角度, 肘の横m, 肘の高さm]
export const ARMS=[[0,-.62,-40,50],[0,0,4,60],[0,.62,42,48],[1,-.62,-42,-46],[1,0,-4,-56],[1,.62,40,-47],[2,-.7,-48,34],[2,.7,48,-34],[2,0,-10,-58]];
const wrap=d=>d-Math.round(d/6.2831853)*6.2831853;
export function enter(f){const A=f.AC,X=f.boss_({k:'gate',name:'門番',en:'GATEKEEPER',act:'in',t:0,T:0,p:[A[0],f.ry,A[2]],yaw:f.a0,yv:0,wk:0,op:false,pw:.44,n:0,gun:2.4,tor:5,sl:4.6,bm:4,add:9,dent:0,open:0,dv:-90});
 X.arm=ARMS.map((q,i)=>f.unit('armj',{own:X,m:'x',on:false,soft:.32,i,set:q[0],ph:i*1.7}));X.core=f.unit('core',{own:X,m:'x',on:false,arm:1});X.parts=[...X.arm,X.core];X.mouth=X.core;
 const grp=s=>X.arm.filter(e=>e.set===s);X.grp=grp;X.bars=()=>X.act==='core'||X.act==='mix'||X.act==='die'?[[X.core.hp/X.core.max,1.7],...(X.act==='mix'?grp(2).map(e=>[e.hp/e.max,.42]):[])]:X.arm.filter(e=>e.set<2).map(e=>[e.hp/e.max,.42,e.set!==X.set]);
 X.label=()=>X.act==='core'||X.act==='mix'||X.act==='die'?['炉','']:[String(X.arm.filter(e=>e.hp>0&&e.set<2).length),'触手'];X.set=0;
 // 手加減: ここまでに多く撃たれた人ほど、攻めの間が空き、殻がもろく、回復が多い。あまり撃たれていない人には効かない
 const mr=X.mr=sat((f.took-7)/2.5);X.gap=1;for(const e of X.parts)e.hp=e.max=e.max*(1-(e===X.core?.40:.30)*mr);
 for(let i=0;i<(f.shield<=2?1+(mr>.3)+(mr>.6):f.shield<=4&&mr>.3?1:0);i++)f.drop({p:add(X.p,[i*30,60,0])},'S');return X}
export const frame=X=>{const c=Math.cos(X.yaw),s=Math.sin(X.yaw);return[[c,0,s],[-s,0,c]]};
export const elbow=(X,e)=>{const q=ARMS[e.i],[d,r]=frame(X),t=X.T,k=smooth(0,1.6,e.w_||0),R=lerp(58,HULL.elb,k)+7*Math.sin(t*.9+e.ph),L=q[2]*lerp(.6,1,k)+9*Math.sin(t*.62+e.ph*2),y=q[3]*lerp(.7,1,k)+7*Math.sin(t*.8+e.ph*3);return add(X.p,add(add(mul(d,R),mul(r,L)),[0,y+X.dv,0]))};
// 段が変わるたび、盾が残り1(手加減の人は3)以下なら回復を1つ流す
const help=(f,X)=>{if(X.T<(X.lim??132)&&f.shield<=(X.mr>.6?4:X.mr>.3?3:2))f.drop({p:X.core.p.slice()},'S')};
export function tick(f,dt){const X=f.X;if(!X)return;X.t+=dt;X.T+=dt;const P=f.phase==='play'&&X.act!=='die',go=a=>{X.act=a;X.t=0},hp=X.core.hp/X.core.max,rg=sat((X.T-118)/24),deep=X.act==='core'||X.act==='mix';
 X.gap=1+.9*Math.max(X.mr||0,.55*sat((f.took-(X.tk0??=f.took)-2)/3))*(1-rg); // 門番戦の中で多く当てられた人にも、少しだけ間を空ける
 if(rg>0&&!X.rage){X.rage=1;f.emit('rage',{p:X.p.slice()})}
 // 水圧の限界: 132秒(触手が残ったまま68秒を過ぎた時は84秒)を過ぎると機体がきしみ、2.6秒ごとに盾が1つ割れ、回復も出ない。逃げ回るだけ、振り回すだけでは勝てない
 X.lim??=132;if(X.act==='arm'&&X.T>68&&X.lim>84)X.lim=84;
 if(P&&X.T>X.lim&&(X.cr=(X.cr??1.5)-dt)<=0){X.cr=2.6;f.emit('creak',{p:f.p.slice(),k:.6});const v=[f.inv,f.lp,f.rl];f.inv=f.lp=f.rl=0;f.why='水圧';f.hurt(1,f.p);f.why=null;f.lp=v[1];f.rl=v[2];X.tk_=f.took}
 const live=X.grp(X.set).filter(e=>e.hp>0);
 if(X.act==='in'){if(X.t<.6)f.B=[];X.dv=lerp(-90,0,smooth(0,3.0,X.t));if(X.t>3.1){go('arm');X.set=0;f.emit('wake',{p:X.p.slice()})}}
 else if(X.act==='arm'){if(!live.length){help(f,X);if(X.set===0){X.set=1;X.t=0;f.emit('wake',{p:X.p.slice()})}else{go('open');f.emit('stun',{p:X.core.p});f.emit('gateopen',{p:X.core.p})}}}
 else if(X.act==='open'){if(X.t>1.7){go('core');X.bm=9;X.tor=4.5;X.sl=5}}
 else if(X.act==='core'){if(hp<=.60&&P){X.core.hp=Math.max(X.core.hp,X.core.max*.58);X.set=2;go('mix');X.wk=0;f.beam=null;X.m='';help(f,X);f.emit('wake',{p:X.p.slice()});f.emit('crushstep',{p:X.p.slice()})}}
 if(deep&&P){if(X.core.hp<=0){f.kill_(X.core.p.slice(),20000);X.t=0;X.slap=null;f.E=f.E.filter(e=>e.own);f.emit('crushstep',{p:X.p.slice()})}else beam(f,X,dt,hp,rg)}
 X.open=damp(X.open,deep||X.act==='open'||X.act==='die'?1:0,3,dt);X.wk=Math.max(0,X.wk-dt);X.op=X.wk>0||X.m==='chg';
 if(X.act==='die'){X.crush=smooth(0,4.0,X.t);if((X.dt_=(X.dt_||0)-dt)<=0&&X.t<4){X.dt_=.42-.07*X.t;f.emit('creak',{p:add(X.p,[(f.r()-.5)*90,(f.r()-.5)*110,(f.r()-.5)*90]),k:.5+X.t*.2})}if(X.t>4.1&&!X.fin){X.fin=1;f.emit('implode',{p:X.p.slice()})}if(X.t>6.6){f.X=null;f.win_();return}}
 // 壊した割合だけへこむ
 const tot=X.arm.reduce((s,e)=>s+e.hp/e.max,0)/9*.35+hp*.65;X.dent=damp(X.dent,1-tot,2.2,dt);
 const to=Math.atan2(f.o[2]-X.p[2],f.o[0]-X.p[0]),dy=wrap(to-X.yaw);X.yv=damp(X.yv,clamp(dy*1.6,-.30,.30),2.4,dt);X.yaw+=X.yv*dt;const[d]=frame(X);
 X.core.p=add(X.p,add(mul(d,HULL.core),[0,HULL.cy+X.dv,0]));X.core.f=d;X.core.on=deep&&P&&X.core.hp>0&&X.open>.6;
 for(const e of X.arm){const on=(X.act==='arm'||X.act==='mix')&&e.set===X.set;e.w_=on?(e.w_||0)+dt:Math.max(0,(e.w_||0)-dt*2);const p=elbow(X,e);e.v=[0,0,0];e.p=p;e.on=on&&e.hp>0&&e.w_>.9&&P;if(e.hp<=0)e.cut=(e.cut||0)+dt}
 if(!P||X.act==='in'||X.act==='open')return;
 // 当たった直後の3秒は、新しい攻めを始めない(続けざまに当て続けない)
 if(f.took!==X.tk_){X.tk_=f.took;X.rest=3-2.4*rg}const dr=(X.rest=(X.rest||0)-dt)>0?0:dt;
 // 薙ぎ払い: 上か下の層をまるごと払う。同じ深さに居続けられない
 if(X.slap){const s=X.slap;s.t+=dt;if(s.t>=s.T&&!s.hit){s.hit=1;f.emit('slap',{b:s.b,p:add(f.p,[0,s.b*8,0])});if(f.h*s.b>s.th){f.why='触手';f.hurt(1,f.p);f.why=null}}if(s.t>s.T+.7)X.slap=null}
 else if((X.sl-=dr/X.gap)<=0&&(live.length||deep&&rg>0)){X.sl=(X.act==='mix'?4.1:7.2)-rg*1.6;const b=X.act==='mix'?(X.n++%2?1:-1):f.h>0?1:-1,e=live[(X.n++)%Math.max(1,live.length)];X.slap={id:X.T,b,t:0,T:1.4,e,th:4-9*rg};f.emit('slapwarn',{b,p:e?.p||X.p})}
 if((X.gun-=dr/X.gap)<=0){X.c=(X.c||0)+1;X.gun=(X.act==='core'?7.4:deep?3.0:2.9)-rg*1.4;const g=add(X.p,add(mul(d,60),[0,X.c%2?30:-30,0]));const big=X.c%3===0&&X.act!=='core';f.fan(g,2.1,big?5:3,big?26:14,big?9:0)}
 if((deep||rg>0)&&(X.tor-=dr/X.gap)<=0){X.tor=(X.act==='mix'?5.4:7)-rg*1.8;f.emit('tubes',{p:X.p.slice()});const n=2;for(let i=0;i<n;i++)f.Q.push({t:.9+i*.28,f:()=>{if(f.X===X&&X.act!=='die'){const o=(i-(n-1)/2)*34,r=[222,o,-20+i*8];torp(f,r,i%2?1:-1);f.emit('torpfire',{p:pos(f,...r)})}}})}
 if((X.add-=dt)<=0){X.add=15;f.squad('fish',7,f.h>0?'shD':'shU',f.dir_,f.shield<=2&&rg<.5&&(X.sp=(X.sp||0)+1)<=(X.mr>.3?3:1)?'S':'B')}}
// 太い光: 溜めている間に炉を大きく削ると止まる。撃たれたら光で押し返せる
function beam(f,X,dt,hp,rg){if(!((X.rest||0)>0))X.bm-=dt/X.gap;if(X.m==='chg'){X.mt+=dt;X.charge=sat(X.mt/2.2);if(X.took>=60){X.m='';X.charge=0;X.wk=2.2;X.bm=9;f.emit('stun',{p:X.core.p});return}if(X.mt>2.2){X.m='beam';X.nb=(X.nb||0)+1;f.blast(()=>X.core.p,{el:X.core,own:X,md:X.nb%2?'aim':'sweep'});X.bh=0}}
 else if(X.m==='beam'){if(!f.beam){X.m='';X.charge=0;X.bm=(X.act==='core'?10:6.8)-rg*3.5}}else if(X.bm<=0&&!X.slap){X.m='chg';X.mt=0;X.took=0;f.emit('open',{})}}
// 外殻に当たった弾は通らない
export const block=(f,b)=>{const X=f.X;if(!X||X.dv<-40)return false;const x=b.p[0]-X.p[0],y=b.p[1]-X.p[1]-X.dv,z=b.p[2]-X.p[2];return(x*x+z*z)/(HULL.rx*HULL.rx)+y*y/(HULL.ry*HULL.ry)<1};
