// 門番: 海溝の口に鎖で留められた耐圧要塞。触手は広い爆発で外し、炉は狭く強い爆発で潰す。体力ぶん外殻がへこみ、最後は水圧で内側へ潰れる
// 動き: 行動ごとの形は keeper_move.js。ここでは、どの秒にどの形かを pose() で選ぶ。在り処(係留点)は X.A、そこから鎖の届く所まで乗り出す
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dist,norm,dot,qrot}from'../../math.js';import{torp,pos}from'./foes.js';import{Body,F as S,CORE,blow,mixP,shape,plus,keys,slapW,slapS}from'./keeper_move.js';
export const HULL={rx:62,ry:72},IN=6.2,DIE=8.3; // 殻の大きさ・登場の秒・撃破の秒
// 触手の組。0=上の3本 1=下の3本 2=横から回り込む3本
export const ARMS=[0,0,0,1,1,1,2,2,2];
const wrap=d=>d-Math.round(d/6.2831853)*6.2831853;
export function enter(f){const A=f.AC,X=f.boss_({k:'gate',name:'門番',en:'GATEKEEPER',act:'in',t:0,T:3.1-IN,p:[A[0],f.ry,A[2]],A:[A[0],f.ry,A[2]],lit:0,eye:0,gs:9,tb:9,sp_:9,yaw:f.a0,yv:0,wk:0,op:false,pw:.44,n:0,gun:2.4,tor:5,sl:4.6,bm:4,add:9,dent:0,open:0,dv:0});X.bd=new Body(X,X.A);X.bd.sp.set(HIDE);X.bl=ARMS.slice(0,8).map(()=>0);X.k_=ARMS.map(()=>0);
 X.arm=ARMS.map((q,i)=>f.unit('armj',{own:X,m:'x',on:false,soft:.32,i,set:q,ph:i*1.7}));X.core=f.unit('core',{own:X,m:'x',on:false,arm:1});X.parts=[...X.arm,X.core];X.mouth=X.core;
 const grp=s=>X.arm.filter(e=>e.set===s);X.grp=grp;X.bars=()=>X.act==='core'||X.act==='mix'||X.act==='die'?[[X.core.hp/X.core.max,1.7],...(X.act==='mix'?grp(2).map(e=>[e.hp/e.max,.42]):[])]:X.arm.filter(e=>e.set<2).map(e=>[e.hp/e.max,.42,e.set!==X.set]);
 X.label=()=>X.act==='core'||X.act==='mix'||X.act==='die'?['炉','']:[String(X.arm.filter(e=>e.hp>0&&e.set<2).length),'触手'];X.set=0;
 // 手加減: ここまでに多く撃たれた人ほど、攻めの間が空き、殻がもろく、回復が多い。あまり撃たれていない人には効かない
 const mr=X.mr=sat((f.took-7)/2.5);X.gap=1;for(const e of X.parts)e.hp=e.max=e.max*(1-(e===X.core?.40:.30)*mr);
 for(let i=0;i<(f.shield<=2?1+(mr>.3)+(mr>.6):f.shield<=4&&mr>.3?1:0);i++)f.drop({p:add(X.p,[i*30,60,0])},'S');return X}
// 胴の向き(ひねりも含めた水平の向き)
export const frame=X=>{const v=X.bd?qrot(X.bd.q,[0,0,-1]):[Math.cos(X.yaw),0,Math.sin(X.yaw)],d=norm([v[0],0,v[2]]);return[d,[-d[2],0,d[0]]]};
// 登場: 暗い所で炉と灯りだけがともり、触手が先に伸びてきて、いったん縮んでから画面いっぱいに躍り出て吠える
const HIDE=shape({fwd:-235,up:-84,lean:12,lift:-10,curl:50,fan:-.35,len:.9}),LURK=shape({fwd:-150,up:-54,lean:4,lift:0,curl:34,fan:-.25,len:1}),REACH=shape({fwd:-66,up:-26,lean:15,lift:12,curl:-14,fan:-.42,len:1.5}),COIL=shape({fwd:-104,up:-40,lean:22,wrap:1,len:.95,shake:.3}),
 LOOM=shape({fwd:112,up:18,lean:-22,open:1,len:1.12,shake:.3}),ROAR=shape({fwd:92,up:2,lean:11,open:1.02,len:1.16,shake:1}),EASE=shape({fwd:-12,up:-8,lean:-3,open:.3,len:1}),
 // 撃破: のけぞって硬直し、最後に1度だけ手を伸ばし、力が抜けて垂れ、潰れてから傾いて沈む
 SPASM=shape({fwd:-8,up:16,lean:-20,roll:24,twist:-14,open:1.08,lift:6,len:1.2,shake:1}),LAST=shape({fwd:70,up:-4,lean:17,roll:-6,lift:16,curl:-22,fan:-.3,len:1.4,shake:.5}),SAG=shape({fwd:44,up:-4,lean:29,roll:-10,limp:1}),CAVE=shape({fwd:112,up:22,lean:10,roll:-9,limp:.8,shake:1}),KEEL=shape({fwd:116,up:26,side:-34,lean:15,roll:50,twist:-16,limp:1,shake:.12}),SINK=shape({fwd:100,up:-300,side:-96,lean:34,roll:104,twist:-30,limp:1}),
 REEL=mixP(S.IDLE,[.7,S.THROWN]);
// いまの形と、追いつく速さ・粘り
function pose(f,X,gap){const t=X.t,a=X.act;
 if(a==='in')return[keys(t,[[0,HIDE],[1.5,LURK],[2.2,REACH],[2.75,COIL],[3.05,COIL],[3.42,LOOM,'e'],[3.8,ROAR],[4.85,ROAR],[5.6,EASE],[IN,S.IDLE]]),t>2.9&&t<3.9?15:8,.62];
 if(a==='die')return[keys(t,[[0,S.IDLE],[.2,SPASM,'o'],[.95,SPASM],[1.5,LAST,'e'],[2.05,LAST],[2.9,SAG,'e'],[3.95,CAVE],[4.3,CAVE],[5.2,KEEL,'e'],[5.45,KEEL],[DIE,SINK,'e']]),t<1.7?13:t>4.3&&t<5.5?5.5:7,t>4.3?.5:.6];
 if(a==='open')return[keys(t,[[0,S.IDLE],[.26,S.PRY,'o'],[1.12,S.PRY],[1.5,S.SLUMP,'e']]),12,.55];
 let T=S.IDLE,w=8,z=.62;
 // 段の変わり目: のけぞる→縮む→ぜんぶ開いて吠える
 if(a==='core'&&t<2.5)T=keys(t,[[0,S.SLUMP],[.55,S.CROUCH],[.88,S.FLARE,'e'],[1.4,S.FLARE],[2.5,S.IDLE]]);else if((a==='mix'||a==='arm'&&X.set===1)&&t<2.3)T=keys(t,[[0,S.IDLE],[.16,REEL,'o'],[.52,S.CROUCH],[.84,S.FLARE,'e'],[1.36,S.FLARE],[2.3,S.IDLE]]);
 if(T!==S.IDLE)w=13;
 const s=X.slap,at=X.big?1.25:.95,rem=X.gun*gap;let g=0;
 if(s){const[p,q]=blow(s.t,{at:s.T-.10,w:1.18,s:.44,h:.30,r:1.05});T=mixP(T,[p,slapW(s.b,s.g)],[q,slapS(s.b,s.g)]);w=s.t>s.T-.6&&s.t<s.T+.3?17:9;z=.66}
 if(X.wk>0&&X.wk0){const k=X.wk0-X.wk;T=keys(k,[[0,S.IDLE],[.2,S.THROWN,'o'],[.55,S.THROWN],[1.25,S.HANG,'e'],[X.wk0-.35,S.HANG],[X.wk0,S.IDLE]]);w=k<.5?15:8;z=.55}
 else if(X.m==='chg'){T=keys(X.mt,[[0,S.IDLE],[.85,S.GATHER],[2.2,S.CLENCH]]);w=9}else if(X.m==='beam'){const b=f.beam;T=b&&!b.on?S.CLENCH:S.BLAST;w=b&&b.on?15:10}
 else{if(X.sp_<1.3)T=mixP(T,[1-smooth(.45,1.3,X.sp_),S.SPENT]);
  // 撃つ時は、引く→銃口ごと乗り出す→撃って押し返される
  if(!(X.rest>0)||X.gs<1.5)g=s?.3:1}
 if(g>0){const n=X.gs<1.5&&rem>at,u=n?(X.big_?1.25:.95)+X.gs:at-rem;if(u>0){const B=n?X.big_:X.big,A=B?1.25:.95,[p,q]=blow(u,{at:A,w:B?.85:.6,s:.30,h:.05,r:1.15}),v=X.v_;T=plus(plus(T,mixP(S.IDLE,[p,B?S.PULL2:S.PULL]),g),mixP(S.IDLE,[q,B?S.SHOVE2:S.SHOVE]),g);T[3]+=g*q*v*7;if(u>A-.55&&u<A+.1)w=Math.max(w,14)}}
 // 魚雷: 腹を見せて管を開き、放つたびに横へ揺れる(押し返しは push)
 if(X.tb<1.9){const k=smooth(0,.45,X.tb)*(1-smooth(1.25,1.9,X.tb));T=T.slice();T[1]+=14*k;T[3]-=13*k;T[6]+=16*k;T[8]+=.3*k}
 return[T,w,z]}
// 薙ぐ1本: 高く(下の層なら横低く)構えて止まり、爪の先が自機の目の前を横切り、行き過ぎてから戻る
const AHEAD=.19; // 爪は骨より これだけ遅れて来るので、先に振り始める(測った値)
function lead(f,X){const s=X.slap;if(!s||!s.e)return null;const{t,T,b,g}=s,o=t+AHEAD-T,u=Math.min(1,blow(t+AHEAD,{at:T,w:1.2,s:.42,h:9,r:1})[1]),k=smooth(0,.42,t)*(1-smooth(T+.62,T+1.25,t)),lat=o<0?-205*(1-u):185*(1-Math.exp(-o*5.5)),dn=smooth(.42,.95,o),mx=(A,B,C)=>A.map((v,i)=>lerp(lerp(v,B[i],u),C[i],dn)),r=f.rt,h=add(add(mad(f.p,r,-g*lat),mul(f.f,10)),[0,b*13-f.h*.85+(1-u)*b*34,0]);
 // 構え=爪を画面の中へ持ち上げて見せる / 当たり=伸ばし切る / 行き過ぎた後=力を抜いて、画面の下と横へ引っ込める
 return{i:s.e.i,k,seg:lerp(lerp(22,27,u),18,dn),pull:smooth(T-.50,T-.20,t)*(1-smooth(T+.10,T+.45,t)),h,el:mx(b>0?[56,86,98,18]:[6,-14,34,82],b>0?[72,48,-6,-54]:[-46,-34,0,34],[-26,-58,-34,16]),az:mx(b>0?[-38,-52,-40,-20].map(v=>v*g):[-64,-84,-62,-26].map(v=>v*g),[8,16,24,28].map(v=>v*g),[58,74,50,20].map(v=>v*g))}}
// 段が変わるたび、盾が残り1(手加減の人は3)以下なら回復を1つ流す
const help=(f,X)=>{if(X.T<(X.lim??132)&&f.shield<=(X.mr>.6?4:X.mr>.3?3:2))f.drop({p:X.core.p.slice()},'S')};
export function tick(f,dt){const X=f.X;if(!X)return;for(const k of['gs','tb','sp_'])X[k]+=dt;const wk_=X.wk,m_=X.m;X.t+=dt;X.T+=dt;const P=f.phase==='play'&&X.act!=='die',go=a=>{X.act=a;X.t=0},hp=X.core.hp/X.core.max,rg=sat((X.T-118)/24),deep=X.act==='core'||X.act==='mix';
 X.gap=1+.9*Math.max(X.mr||0,.55*sat((f.took-(X.tk0??=f.took)-2)/3))*(1-rg); // 門番戦の中で多く当てられた人にも、少しだけ間を空ける
 if(rg>0&&!X.rage){X.rage=1;f.emit('rage',{p:X.p.slice()})}
 // 水圧の限界: 132秒(触手が残ったまま68秒を過ぎた時は84秒)を過ぎると機体がきしみ、2.6秒ごとに盾が1つ割れ、回復も出ない。逃げ回るだけ、振り回すだけでは勝てない
 X.lim??=132;if(X.act==='arm'&&X.T>68&&X.lim>84)X.lim=84;
 if(P&&X.T>X.lim&&(X.cr=(X.cr??1.5)-dt)<=0){X.cr=2.6;f.emit('creak',{p:f.p.slice(),k:.6});const v=[f.inv,f.lp,f.rl];f.inv=f.lp=f.rl=0;f.why='水圧';f.hurt(1,f.p);f.why=null;f.lp=v[1];f.rl=v[2];X.tk_=f.took}
 const live=X.grp(X.set).filter(e=>e.hp>0);
 if(X.act==='in'){if(X.t<.6)f.B=[];if(X.t>3.5&&!X.wo){X.wo=1;f.emit('wake',{p:X.p.slice()})}if(X.t>IN){go('arm');X.set=0}}
 else if(X.act==='arm'){if(!live.length){help(f,X);if(X.set===0){X.set=1;X.t=0;f.emit('wake',{p:X.p.slice()})}else{go('open');for(const e of X.arm)if(e.hp<=0){const[,r]=frame(X);X.bd.kick(e.i,add(mul(r,ROLL[e.i]*260),[0,-120,0]))}f.emit('stun',{p:X.core.p});f.emit('gateopen',{p:X.core.p})}}}
 else if(X.act==='open'){if(X.t>1.7){go('core');X.bm=9;X.tor=4.5;X.sl=5}}
 else if(X.act==='core'){if(hp<=.60&&P){X.core.hp=Math.max(X.core.hp,X.core.max*.58);X.set=2;go('mix');X.wk=0;f.beam=null;X.m='';help(f,X);f.emit('wake',{p:X.p.slice()});f.emit('crushstep',{p:X.p.slice()})}}
 if(deep&&P){if(X.core.hp<=0){f.kill_(X.core.p.slice(),20000);X.t=0;X.slap=null;f.E=f.E.filter(e=>e.own);f.emit('crushstep',{p:X.p.slice()})}else beam(f,X,dt,hp,rg)}
 X.open=damp(X.open,deep||X.act==='open'||X.act==='die'?1:0,3,dt);X.wk=Math.max(0,X.wk-dt);X.op=X.wk>0||X.m==='chg';
 if(X.act==='die'){X.crush=.5*smooth(1.9,4.0,X.t)+.5*smooth(4.02,4.24,X.t);if((X.dt_=(X.dt_||0)-dt)<=0&&X.t<4){X.dt_=.42-.07*X.t;f.emit('creak',{p:add(X.p,[(f.r()-.5)*90,(f.r()-.5)*110,(f.r()-.5)*90]),k:.5+X.t*.2});if(X.t>1.8){X.jn=-(X.jn||1);/* 殻が鳴るたび、体ごと片側へがくんと落ちる */X.bd.push([-70,-110,X.jn*60],50,X.jn*130,X.jn*40)}}if(X.t>4.1&&!X.fin){X.fin=1;/* 潰れた所へ水が吸い込まれ、触手も中へ引かれてから力なく開く */for(const a of X.bd.a)if(a.P)X.bd.kick(a.i,mul(norm(sub(X.p,a.P[7])),430));X.bd.push([-60,-70,0],50,190,40);f.emit('implode',{p:mad(add(X.p,[0,26,0]),norm(sub(X.A,f.o)),105)})/* 泡は体の後ろへ。白い泡を背に、傾く影が見える */}if(X.t>DIE){f.X=null;f.win_();return}}
 // 壊した割合だけへこむ
 const tot=X.arm.reduce((s,e)=>s+e.hp/e.max,0)/9*.35+hp*.65;X.dent=damp(X.dent,1-tot,2.2,dt);
 const to=Math.atan2(f.o[2]-X.p[2],f.o[0]-X.p[0]),dy=wrap(to-X.yaw);X.yv=damp(X.yv,clamp(dy*1.6,-.30,.30),2.4,dt);X.yaw+=X.yv*dt;
 body(f,X,dt,wk_,m_);const[d]=frame(X);X.core.f=d;X.core.on=deep&&P&&X.core.hp>0&&X.open>.6;
 for(const e of X.arm){const on=(X.act==='arm'||X.act==='mix')&&e.set===X.set;e.w_=on?(e.w_||0)+dt:Math.max(0,(e.w_||0)-dt*2);e.v=[0,0,0];e.p=X.bd.a[e.i].P[4].slice();e.on=on&&e.hp>0&&e.w_>.9&&P}
 if(!P||X.act==='in'||X.act==='open')return;
 // 当たった直後の3秒は、新しい攻めを始めない(続けざまに当て続けない)
 if(f.took!==X.tk_){X.tk_=f.took;X.rest=3-2.4*rg}const dr=(X.rest=(X.rest||0)-dt)>0?0:dt;
 // 薙ぎ払い: 上か下の層をまるごと払う。同じ深さに居続けられない
 if(X.slap){const s=X.slap;s.t+=dt;if(s.t>=s.T&&!s.hit){s.hit=1;f.emit('slap',{b:s.b,p:add(f.p,[0,s.b*8,0])});if(f.h*s.b>s.th){f.why='触手';f.hurt(1,f.p);f.why=null}}if(s.t>s.T+1.25)X.slap=null}
 else if((X.sl-=dr/X.gap)<=0&&(live.length||deep&&rg>0)){X.sl=(X.act==='mix'?3.2:6.3)-rg*1.6;const b=X.act==='mix'?(X.n++%2?1:-1):f.h>0?1:-1,e=live[(X.n++)%Math.max(1,live.length)]||X.arm[6+X.n%2],z=[-1,0,1,-1,0,1,-1,1,-1][e.i];X.slap={id:X.T,b,g:z?-z:X.n%2?1:-1,t:0,T:1.75,e,th:4-9*rg};f.emit('slapwarn',{b,p:e?.p||X.p})}
 if((X.gun-=dr/X.gap)<=0){X.c=(X.c||0)+1;X.gun=(X.act==='core'?7.4:deep?3.0:2.9)-rg*1.4;const v=X.c%2?1:-1,g=X.bd.W([0,v*30,-60]);const big=X.c%3===0&&X.act!=='core';f.fan(g,2.1,big?5:3,big?26:14,big?9:0);X.gs=0;X.big_=big;X.bd.push([big?-560:-330,v*-40,0],-v*(big?260:150),v*40)}
 X.big=(X.c||0)%3===2&&X.act!=='core';if(X.gs>1.5||X.gun*X.gap<1.2)X.v_=X.c%2?-1:1;
 if((deep||rg>0)&&(X.tor-=dr/X.gap)<=0){X.tor=(X.act==='mix'?5.4:7)-rg*1.8;X.tb=0;f.emit('tubes',{p:X.p.slice()});const n=2;for(let i=0;i<n;i++)f.Q.push({t:.9+i*.28,f:()=>{if(f.X===X&&X.act!=='die'){const o=(i-(n-1)/2)*34,r=[222,o,-20+i*8];torp(f,r,i%2?1:-1);f.emit('torpfire',{p:pos(f,...r)});X.bd.push([-190,60,i%2?-90:90],-60,i%2?-110:110)}}})}
 if((X.add-=dt)<=0){X.add=15;f.squad('fish',7,f.h>0?'shD':'shU',f.dir_,f.shield<=2&&rg<.5&&(X.sp=(X.sp||0)+1)<=(X.mr>.3?3:1)?'S':'B')}}
// 胴と触手を1コマ進める。撃たれた分だけ押され、行動の変わり目で弾みを付ける
function body(f,X,dt,wk_,m_){const B=X.bd,t=X.t,die=X.act==='die',all=[...X.arm,X.core],away=norm(sub(X.A,f.o));
 if(X.wk>0&&(X.wk>wk_||!X.wk0))X.wk0=X.wk;if(m_==='beam'&&X.m!=='beam'){X.sp_=0;B.push([-120,-60,0],60)}if(X.m==='beam'&&f.beam?.on&&!X.bo){X.bo=1;B.push([420,0,0],40)}if(X.m!=='beam')X.bo=0;
 for(const e of all){const h=(e.hp_??e.hp)-e.hp;e.hp_=e.hp;if(e!==X.core&&e.hp<=0){if(!e.cut){const g=ROLL[e.i];B.push([-300,60,g*-120],-90,g*170,g*60);B.kick(e.i,add(mul(away,420),[0,90,0]));for(const o of X.arm)if(o!==e&&o.hp>0){B.kick(o.i,add(mul(away,220),[0,70,0]));B.flinch(o.i,.75)}}e.cut=(e.cut||0)+dt}
  if(h>0&&!die){const k=Math.min(1,h/e.max*(e===X.core?9:4));if(e===X.core){B.push([-170*k,20*k,0],-90*k);for(const o of X.arm)if(o.hp>0)B.flinch(o.i,.55*k)}else{B.kick(e.i,add(mul(away,420*k),[0,90*k,0]));B.flinch(e.i,.9*k);B.push([-110*k,10*k,ROLL[e.i]*-50*k],-22*k,ROLL[e.i]*70*k,ROLL[e.i]*40*k)}}}
 for(const e of X.arm){const on=e.hp>0&&(X.act==='in'?e.set===0&&t>1.7:(X.act==='arm'||X.act==='mix')&&e.set===X.set||(die||X.act==='core')&&e.set===2);X.k_[e.i]=damp(X.k_[e.i],on?1:0,X.act==='in'?2.2:4,dt)}
 // 灯り: 登場は炉→殻の灯りの順にともる
 X.eye=X.act==='in'?smooth(.35,1.0,t)*(t<1.7&&Math.sin(t*37)*Math.sin(t*13)>.55?.25:1):1;X.lit=X.act==='in'?.10*smooth(.9,1.5,t)+.25*smooth(1.7,2.5,t)+.65*smooth(3.0,3.5,t):die?1-smooth(3.6,4.2,t)+smooth(4.5,4.9,t)*(1-smooth(5.6,7.8,t)):1; // 潰れた後も残り火だけが明滅し、沈みながら消える

 // 絞り羽根: 弱点が開く時は1枚ずつこじ開けられ、開くたびに胴が揺れる。吠える時は半分だけ開く
 for(let k=0;k<8;k++){const o=X.act==='open'?(t>.24+.115*ORD[k]?1:0):X.act==='core'||X.act==='mix'||die?1:X.act==='in'&&t>3.4&&t<4.7?.5+.06*Math.sin(t*61+k):0,b=X.bl[k];if(o===1&&b<.02&&X.act==='open')B.push([20,0,0],k%2?50:-30,(k<4?1:-1)*70);X.bl[k]=damp(b,o,X.act==='open'?16:7,dt)}
 let gz=0;const b=f.beam;if(X.m==='beam'&&b?.e){const v=sub(b.e,X.A);gz=clamp(Math.atan2(v[2],v[0])-X.yaw,-9,9);gz=clamp(wrap(gz),-.6,.6)*57.3}X.gz=damp(X.gz||0,gz,7,dt);
 const[T,w,z]=pose(f,X,X.gap);B.step(dt,X,T,w,z,{yaw:X.yaw,crush:X.crush||0,gaze:X.gz,bank:-X.yv*26,aw:Math.max(8,w*.85),calm:die||X.act==='in'?.35:1,lead:lead(f,X),on:i=>X.k_[i],cut:i=>die&&t<1.6?0:X.arm[i].cut||0});
 X.p=add(B.bp,[0,4,0]);X.core.p=B.W(CORE)}
const ROLL=[-1,.3,1,-1,-.3,1,-1,1,-1],ORD=[0,4,2,6,1,5,3,7];
// 太い光: 溜めている間に炉を大きく削ると止まる。撃たれたら光で押し返せる
function beam(f,X,dt,hp,rg){if(!((X.rest||0)>0))X.bm-=dt/X.gap;if(X.m==='chg'){X.mt+=dt;X.charge=sat(X.mt/2.2);if(X.took>=60){X.m='';X.charge=0;X.wk=2.2;X.bm=9;f.emit('stun',{p:X.core.p});return}if(X.mt>2.2){X.m='beam';X.nb=(X.nb||0)+1;f.blast(()=>X.core.p,{el:X.core,own:X,md:X.nb%2?'aim':'sweep'});X.bh=0}}
 else if(X.m==='beam'){if(!f.beam){X.m='';X.charge=0;X.bm=(X.act==='core'?10:6.8)-rg*3.5}}else if(X.bm<=0&&!X.slap){X.m='chg';X.mt=0;X.took=0;f.emit('open',{})}}
// 外殻に当たった弾は通らない
export const block=(f,b)=>{const X=f.X;if(!X||X.act==='in'&&X.t<3.4||X.fin)return false;const x=b.p[0]-X.p[0],y=b.p[1]-X.p[1],z=b.p[2]-X.p[2];return(x*x+z*z)/(HULL.rx*HULL.rx)+y*y/(HULL.ry*HULL.ry)<1};
