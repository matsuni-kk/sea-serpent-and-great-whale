// 天空艦(全長440m)。動きと戦い方だけ。絵は ship_big.js
// 体の座標は [前, 上, 右]。避雷針6本が2本ずつ、艦尾・中央・艦首の盾を支える。帯電した一撃は2本をまとめて焼き切る
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,qrot,qmul,qaxis}from'../../math.js';import{shieldUp,pole,Q}from'./spark.js';
// 的の場所は、立体の実際の部品の位置(避雷針は白い碍子の高さ、砲塔は船べりの丸い砲座、大砲は砲口)
export const ROD=[[-146,59,17],[-74,58,0],[-17,58,0],[39,58,0],[94,59,0],[153,59,0]];
export const TUR=[[[-79,-8,43],[9,-8,41],[64,-8,40]],[[-41,-8,-41],[9,-8,-40],[63,-8,-40]]],CORE=[188,-23,0];
const foll=(o,k,g,w,dt,z=1,f=0,L=8)=>{const a=w*w*(g-o[k])-2*z*w*(o.v_[k]||0)+f;o.a_[k]=damp(o.a_[k]||0,a,L,dt);o.v_[k]=(o.v_[k]||0)+o.a_[k]*dt;return o[k]+=o.v_[k]*dt};
export const ship0=f=>({x:610,l:130,v:-250,yaw:-.5,pit:.32,rol:.2,v_:{},a_:{},t:0,sep:0,kx:0,kl:0,kv:0,kr:0});
export function shipStep(f,dt){const S=f.g_.sh,X=f.X;S.t+=dt;const T=S.t,sw=Math.sin(T*.47)+.5*Math.sin(T*.83+1.3),hv=Math.sin(T*.39+.7)+.4*Math.sin(T*.77);let g,a,w=[.9,1,1],wa=1.1;
 if(X.act==='in'){g=X.t<3.2?[470,64,26]:[330,-108,14];a=[X.t<3.2?-.35:0,X.t<2?.20:.03,X.t<3.2?.12:-.10];w=[.95,1.15,1.25]}
 else if(X.act==='sec'){const k=X.sec,sd=k?1:-1,c=k?10:-62;/* 艦首を内へ振って横腹を見せ、艦尾が画面の外へ切れないだけ前へ出す *//* 高さ: 42mより低いと砲塔の列が雲に沈む(見える割合61%→80%)。艦首を少し上げて、近い側の針の先を画面に収める */g=[(k?207:314)+22*sw,sd*(122+c*.30+9*hv),(k?42:47)+8*hv];a=[-sd*.30+.04*hv,(k?.02:.07)+.03*sw,-sd*(.10+.05*hv)+(X.heel||0)*.25*-sd]}
 else if(X.act==='over'){const u=sat(X.t/3.6),sd=X.sec?1:-1;g=[lerp(330,190,u),lerp(-sd*110,sd*110,smooth(.1,.9,u)),30+60*Math.sin(3.14*u)];a=[0,.05,-sd*.35*Math.sin(3.14*u)];w=[1.2,1.6,1.7]}
 else if(X.act==='turn'||X.act==='duel'){g=[X.m==='chg'?330:354,100+14*sw,64+7*hv];/* 艦首の砲を正面へ向け、胴は斜め後ろへ長く見せる */a=[Math.PI+.58+.05*sw-.04*clamp(f.l/60,-1,1),.04*hv,.12*sw];w=[.8,.9,.95];wa=X.act==='turn'?.95:1.2;if(X.wk>0){g[0]+=36;a[2]+=.30;a[1]-=.12}}
 else{g=[366+16*X.t,96,60-7*X.t*X.t*.5];a=[Math.PI+.58+.08*X.t,-.05*X.t,.14*X.t];w=[.5,.5,.6];S.sep=damp(S.sep,1,.5,dt)}
 for(const k of['kx','kl','kv','kr'])S[k]=damp(S[k],0,5,dt);
 foll(S,'x',g[0],w[0],dt,.92,S.kx);foll(S,'l',g[1],w[1],dt,.88,S.kl);foll(S,'v',g[2],w[2],dt,.85,S.kv);foll(S,'yaw',a[0],wa,dt,.9,0,6);foll(S,'pit',a[1],1.1,dt,.8,0,6);foll(S,'rol',a[2],1.0,dt,.7,S.kr,6);f.g_.T=shipPose(f)}
// 世界での姿勢。後ろ半分・前半分の [位置,前,上]
export function shipPose(f){const S=f.g_.sh,B=f.f,R=norm(cross(B,[0,1,0])),o=add(add(mad(f.o,B,S.x),mul(R,S.l)),[0,S.v,0]),cy=Math.cos(S.yaw),sy=Math.sin(S.yaw);let F=add(mul(B,cy),mul(R,sy));F=norm(add(mul(F,Math.cos(S.pit)),[0,Math.sin(S.pit),0]));let r=norm(cross(F,[0,1,0])),U=cross(r,F);U=qrot(qaxis(F,S.rol),U);r=cross(F,U);const mk=k=>{if(!S.sep)return[o,F,U];const e=S.sep*k,q=qmul(qaxis(r,.40*e),qaxis(U,.14*e)),F2=qrot(q,F),U2=qrot(q,U);/* 胴は1枚続き。離さずに、中央から折れてへの字に沈む */return[add(add(mad(o,F,7*e),mul(U,-30*Math.abs(e))),mul(r,3*e)),F2,U2]};return[mk(-1),mk(1)]}
export const onShip=(T,q)=>add(add(mad(T[0],T[1],q[0]),mul(T[2],q[1])),mul(cross(T[1],T[2]),q[2]));
// 帯電した一撃が針に通った: 針は焼き切れる
// 主砲は付け根(艦首から155m)で自機へ向く。砲口の的・溜めの光・光線の出どころを、絵と同じ向きにそろえる
function gun(f,X,S,T,dt){const e=X.core,r=cross(T[1],T[2]),o=onShip(T,[155,-23,0]),d=norm(sub(f.p,o)),du=X.act==='duel',al=e.hp>0,k=1-Math.exp(-2.6*dt);S.gy=lerp(S.gy||0,du&&al?clamp(Math.atan2(dot(d,r),dot(d,T[1])),-.40,.40):0,k);S.gp=lerp(S.gp||0,du&&al?clamp(Math.asin(clamp(dot(d,T[2]),-1,1)),-.16,.16):al?0:-.22,k);
 const c=Math.cos(S.gp);S.gd=norm(add(add(mul(T[1],Math.cos(S.gy)*c),mul(r,Math.sin(S.gy)*c)),mul(T[2],Math.sin(S.gp))));e.p=mad(o,S.gd,33)}
export function rodHit(f,e){if(!e.sh||e.hp<=0)return;e.sh=0;e.hp=.01;e.burn=1;f.damage(e,1,null,e.p)}
const say=(X,a)=>{X.act=a;X.t=0};
export function bossStep(f,dt,start){const g=f.g_,S=g.sh;let X=f.X;
 if(start){X={k:'skyship',name:'天空艦',en:'SKY FORTRESS',act:'in',t:0,T:0,p:[0,0,0],parts:[],sec:0,rep:1,ply:3.2,pg:2};const u=(k,q,o)=>{const e=f.unit(k,{own:X,m:'x',q0:q,on:false,gn:1.6,ds:300,...o});X.parts.push(e);return e};X.rod=ROD.map((q,i)=>u('rod',q,{i,w:i>>1}));for(const e of X.rod)shieldUp(e,e.hp);X.tur=TUR.map((L,s)=>L.map((q,i)=>u('turret',q,{i,s,gn:1.4+i*.8})));X.core=u('core',CORE,{});X.heel=0;X.az=0;/* 手加減 0〜1: 道中で8回以上やられた人だけに効く。落雷・砲塔・護衛の間隔が空き、盾が残り2以下なら補給が続く */X.ez=clamp((f.took-7.5)/3.5,0,1);
  const R=()=>X.rod.reduce((s,e)=>s+(e.hp>0?1:0),0)/6,Tn=s=>X.tur[s].reduce((q,e)=>q+e.hp,0)/X.tur[s].reduce((q,e)=>q+e.max,0);X.bars=()=>[[Tn(0),1,X.sec!==0],[Tn(1),1,X.sec!==1],[X.core.hp/X.core.max,1.8,X.act!=='duel']];X.label=()=>{const n=X.rod.filter(e=>e.hp>0&&e.w===X.sec).length;return n?[String(n),'避雷針']:X.sec<2?[String(X.tur[X.sec].filter(e=>e.hp>0).length),'砲塔']:[String(Math.ceil(X.core.hp/X.core.max*100)),'主砲']};X.next=22;f.boss_(X);return}
 X.t+=dt;X.T+=dt;const T=g.T;for(const e of X.parts){e.p=onShip(T[e.q0[0]>0?1:0],e.q0);e.f=T[0][1]}gun(f,X,S,T[1],dt);X.p=T[0][0];if(X.act==='die'){die(f,X,S,dt);return}
 X.heel=damp(X.heel,0,.8,dt);
 for(const e of X.parts)if(e.hp<=0&&!e.bk){e.bk=1;S.kv-=e.k==='rod'?10:24;S.kr+=(e.i%2?1:-1)*(e.k==='rod'?.4:.8);X.heel=1;f.emit('part',{p:e.p.slice(),k:e.k})}
 const k=X.sec,rods=X.rod.filter(e=>e.w===k&&e.hp>0),fight=X.act==='sec'||X.act==='duel',ward=rods.length>0;X.ward=damp(X.ward??1,ward?1:0,6,dt);
 for(const e of X.rod)e.on=fight&&e.w===k&&e.hp>0;
 // 針が落ちた瞬間: 盾が割れて、艦がよろめく
 if(fight&&!ward&&X.opened!==k){X.opened=k;X.wk=2.2;S.kr+=.9;S.kx+=30;f.emit('shieldfall',{p:onShip(T[k?1:0],[k===0?-110:k===1?11:124,40,0]),k});f.stop(.10,.2,'arc');f.gain(.12);f.aid(X,X.rod[k*2])}
 // 針が残っている間は、雷を集めて返してくる
 /* 主砲が溜めている間は落とさない: 撃ち込む時間と、よける時間を分ける */
 if(fight&&f.phase==='play'&&!f.beam&&!(k===2&&!ward&&(X.m==='chg'||X.m==='beam'))&&(X.ply-=dt)<=0){X.ply=(ward?3.7-.2*k:k===2?3:4.3)*(1+1.0*X.ez);/* 針を失った空では、雷が行き場をなくして自機へ落ちる */const n=k===2?2:1;f.emit('rodcharge',{p:(rods[0]||X.core).p.slice(),k});for(let i=0;i<n;i++)f.Q.push({t:.25+i*.52,f:()=>f.phase==='play'&&f.X&&f.X.act!=='die'&&pole(f,clamp(f.l+f.vl*.55+(f.r()-.5)*(i?18:15),-42,42),1.05,{src:rods[0]})})}
 // 護衛の小編隊: 雷がたまるまでの撃つ相手で、雷の中継にもなる
 if(fight&&f.phase==='play'&&!f.beam&&!(k===2&&!ward&&X.m==='chg')){X.es=(X.es??1.2)-dt;if(X.es<=0){X.es=(ward?10:13)*(1+.4*X.ez);if(f.E.filter(e=>e.k==='kite'&&!e.gone).length<4){f.squad('kite',4,['ring','cross','rise','pass'][(X.en_=(X.en_||0)+1)%4],X.en_&1?1:-1)}}}
 if(fight&&f.phase==='play'&&X.ez>.5&&(X.az-=dt)<=0&&f.shield<=2){X.az=7.5;const s=f.s+560,l=clamp(f.l,-20,20);f.O.push({id:f.id++,s,p:f.P(s,l,0),f:f.dir(s),r:9,n:0,kd:f.kind('S'),t:0})}
 if(X.act==='in'){X.mouth=X.rod[0];if(X.t>5.6)say(X,'sec')}
 else if(X.act==='sec'){const A=X.tur[k];for(const e of A){e.on=!ward&&e.hp>0;if(e.hp<=0)continue;e.gn-=dt;e.ch=sat(1-e.gn/.65);if(e.gn<=0){const n=A.filter(q=>q.hp>0).length;e.sn=(e.sn||0)+1;e.gn=(ward?5.6+f.r():(n<2?2.3:3.3)+.9*f.r())*(1+.7*X.ez);if(e.sn%3)f.shoot(e.p,1.55,(f.r()-.5)*6,(f.r()-.5)*5);else f.fan(e.p,1.8,3,15,0);f.emit('gunfire',{p:e.p.slice(),i:e.i})}}
  X.mouth=rods[0]||A.find(e=>e.hp>0)||X.core;if(A.every(e=>e.hp<=0)){if(f.shield<=2)X.aid=0;/* 残りが少ない人には、区画を抜けるたびに補給 */f.aid(X,A[1]);f.emit('secfall',{k,p:A[1].p.slice()});X.sec++;say(X,X.sec<2?'over':'turn');X.ply=5;if(X.sec===1)f.Q.push({t:1.2,f:()=>f.X&&f.phase==='play'&&f.squad('kite',6,'chain',-1)})}}
 else if(X.act==='over'){X.mouth=X.rod[2];if(X.t>3.6)say(X,'sec')}
 else if(X.act==='turn'){X.mouth=X.rod[4];if(X.t>4.4){say(X,'duel');X.m='fan';X.mt=0;X.ply=2.5}}
 else if(X.act==='duel'){const e=X.core;X.mouth=ward?rods[0]:e;if(ward){e.on=false;X.wf=(X.wf??1.2)-dt;if(X.wf<=0){X.wf=3.0*(1+.9*X.ez);f.fan(e.p,1.9,5,24,0);f.emit('gunfire',{p:e.p.slice(),i:9})}}
  else{e.on=!!(X.op||X.m==='beam'||X.wk>0||X.m==='fan')&&e.hp>0;f.maw(X,e,dt,{tf:2.6,tc:3.8,need:92,next:()=>'fan',fan:hp=>{const n=(hp<.5?3:2)-(X.ez>.5?1:0);for(let i=0;i<n;i++)f.Q.push({t:.35+i*.62,f:()=>{if(f.X&&X.act==='duel'){f.fan(e.p,1.8,i%2?3:5,i%2?12:27,i%2?0:8);f.emit('gunfire',{p:e.p.slice(),i:9})}}})}});
   if(e.hp<=0&&f.phase==='play'){S.kx+=90;/* とどめの爆発は胴の中ほどで。砲口で出すと、1.4秒後に煙の中を通って画面が真っ黒になる */f.kill_(onShip(f.g_.T[0],[-70,16,0]),30000);f.g_.z.poles=[]}}}}
function die(f,X,S,dt){X.bn=(X.bn||0)-dt;if(X.bn<=0&&X.t<5.4){X.bn=.17+.12*f.r();const h=f.g_.T[f.r()<.5?0:1],u=lerp(-210,200,f.r()),/* 煙はその場に残り、機体が追いつく。通り道に近い艦首の側は、頭の上で弾けさせて画面を塞がない */q=[u,u>20?34+30*f.r():(f.r()-.4)*46,(f.r()-.5)*70];f.emit('blow',{p:onShip(h,q),k:.7+f.r()*.9})}if(X.t>1.5&&!X.br){X.br=1;f.boost=1;f.emit('break',{p:onShip(f.g_.T[0],[0,0,0])})}if(X.t>6.4)f.win_()}
