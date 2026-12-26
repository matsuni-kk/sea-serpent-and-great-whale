// 天空艦(全長440m)。戦い方と時計だけ。体の動きは ship_move.js、絵は ship_big.js
// 体の座標は [前, 上, 右]。避雷針6本が2本ずつ、艦尾・中央・艦首の盾を支える。帯電した一撃は2本をまとめて焼き切る
import{clamp,lerp,sat,damp}from'../../math.js';import{shieldUp,pole,Q}from'./spark.js';import{moveStep,stagger,onShip,ship0,mastAt,MAST,STRIKE,FAN,BREAK}from'./ship_move.js';
// 的の場所は、立体の実際の部品の位置(避雷針は白い碍子の高さ、砲塔は船べりの丸い砲座、大砲は砲口)
export const ROD=[[-146,59,17],[-74,58,0],[-17,58,0],[39,58,0],[94,59,0],[153,59,0]];
export const TUR=[[[-79,-8,43],[9,-8,41],[64,-8,40]],[[-41,-8,-41],[9,-8,-40],[63,-8,-40]]],CORE=[188,-23,0];
export{ship0,onShip};export const shipStep=moveStep;
// 帯電した一撃が針に通った: 針は焼き切れる
export function rodHit(f,e){if(!e.sh||e.hp<=0)return;e.sh=0;e.hp=.01;e.burn=1;f.damage(e,1,null,e.p)}
const say=(X,a)=>{X.act=a;X.t=0};
// 斉射の時計 S.vt と落雷の時計 S.lt は「撃つ瞬間・落ちる瞬間」が0。体の身ぶりはこの時計を先読みする。2つが重ならないよう、片方の身ぶりの間はもう片方を待たせる
const swing=S=>S.vt>-1.82&&S.vt<.6||S.ff>-.95&&S.ff<.4,storm=S=>S.lt>-STRIKE-.02&&S.lt<.35;
export function bossStep(f,dt,start){const g=f.g_,S=g.sh;let X=f.X;
 if(start){X={k:'skyship',name:'天空艦',en:'SKY FORTRESS',act:'in',t:0,T:0,p:[0,0,0],parts:[],sec:0,rep:1,ply:3.2,pg:2};const u=(k,q,o)=>{const e=f.unit(k,{own:X,m:'x',q0:q,on:false,gn:1.6,ds:300,...o});X.parts.push(e);return e};X.rod=ROD.map((q,i)=>u('rod',q,{i,w:i>>1}));for(const e of X.rod)shieldUp(e,e.hp);X.tur=TUR.map((L,s)=>L.map((q,i)=>u('turret',q,{i,s,gn:1.4+i*.8})));X.core=u('core',CORE,{});X.heel=0;X.az=0;/* 手加減 0〜1: 道中で8回以上やられた人だけに効く。落雷・砲塔・護衛の間隔が空き、盾が残り2以下なら補給が続く */X.ez=clamp((f.took-7.5)/3.5,0,1);
  const R=()=>X.rod.reduce((s,e)=>s+(e.hp>0?1:0),0)/6,Tn=s=>X.tur[s].reduce((q,e)=>q+e.hp,0)/X.tur[s].reduce((q,e)=>q+e.max,0);X.bars=()=>[[Tn(0),1,X.sec!==0],[Tn(1),1,X.sec!==1],[X.core.hp/X.core.max,1.8,X.act!=='duel']];X.label=()=>{const n=X.rod.filter(e=>e.hp>0&&e.w===X.sec).length;return n?[String(n),'避雷針']:X.sec<2?[String(X.tur[X.sec].filter(e=>e.hp>0).length),'砲塔']:[String(Math.ceil(X.core.hp/X.core.max*100)),'主砲']};X.next=22;f.boss_(X);return}
 X.t+=dt;X.T+=dt;const T=g.T;for(const e of X.parts){const h=T[e.q0[0]>0?1:0];if(e.k==='rod')e.p=mastAt(h,S,e.i,MAST[e.i][3]);else if(e.k==='turret')e.p=onShip(h,e.q0);e.f=T[0][1]}X.p=T[0][0];if(X.act==='die'){die(f,X,S,dt);return}
 X.heel=damp(X.heel,0,.8,dt);
 for(const e of X.parts)if(e.hp<=0&&!e.bk){e.bk=1;S.kv-=e.k==='rod'?10:24;S.kr+=(e.i%2?1:-1)*(e.k==='rod'?.4:.8);X.heel=1;stagger(S,e.k==='rod'?'rod':'turret',e.q0[0]>0?1:0,S.l>0?-1:1);f.emit('part',{p:e.p.slice(),k:e.k})}
 const k=X.sec,rods=X.rod.filter(e=>e.w===k&&e.hp>0),fight=X.act==='sec'||X.act==='duel',ward=rods.length>0;X.ward=damp(X.ward??1,ward?1:0,6,dt);
 for(const e of X.rod)e.on=fight&&e.w===k&&e.hp>0;
 S.lt=S.lt<2?S.lt+dt:9;if(X.act!=='sec')S.vt=-3;if(!(X.act==='duel'&&ward))S.ff=-9;if(X.wk>0&&!S.wk&&k===2)stagger(S,'stun',1,1);S.wk=X.wk>0;
 // 針が落ちた瞬間: 盾が割れて、艦がよろめく
 if(fight&&!ward&&X.opened!==k){X.opened=k;X.wk=2.2;S.kx+=30;stagger(S,k===2?'stun':'fall',k?1:0,S.l>0?-1:1);f.emit('shieldfall',{p:onShip(T[k?1:0],[k===0?-110:k===1?11:124,40,0]),k});f.stop(.10,.2,'arc');f.gain(.12);f.aid(X,X.rod[k*2])}
 // 針が残っている間は、雷を集めて返してくる
 /* 主砲が溜めている間は落とさない: 撃ち込む時間と、よける時間を分ける */
 if(fight&&f.phase==='play'&&!f.beam&&!(k===2&&!ward&&(X.m==='chg'||X.m==='beam'))&&!(X.ply<=dt&&swing(S))&&(X.ply-=dt)<=0){S.lt=-STRIKE;X.ply=(ward?4.3-.2*k:k===2?4.6:5.0)*(1+1.0*X.ez);/* 針を失った空では、雷が行き場をなくして自機へ落ちる */const n=k===2?2:1;f.emit('rodcharge',{p:(rods[0]||X.core).p.slice(),k});for(let i=0;i<n;i++)f.Q.push({t:.25+i*.52,f:()=>f.phase==='play'&&f.X&&f.X.act!=='die'&&pole(f,clamp(f.l+f.vl*.55+(f.r()-.5)*(i?18:15),-42,42),1.05,{src:rods[0]})})}
 // 護衛の小編隊: 雷がたまるまでの撃つ相手で、雷の中継にもなる
 if(fight&&f.phase==='play'&&!f.beam&&!(k===2&&!ward&&X.m==='chg')){X.es=(X.es??1.2)-dt;if(X.es<=0){X.es=(ward?10:13)*(1+.4*X.ez);if(f.E.filter(e=>e.k==='kite'&&!e.gone).length<4){f.squad('kite',4,['ring','cross','rise','pass'][(X.en_=(X.en_||0)+1)%4],X.en_&1?1:-1)}}}
 if(fight&&f.phase==='play'&&X.ez>.5&&(X.az-=dt)<=0&&f.shield<=2){X.az=7.5;const s=f.s+560,l=clamp(f.l,-20,20);f.O.push({id:f.id++,s,p:f.P(s,l,0),f:f.dir(s),r:9,n:0,kd:f.kind('S'),t:0})}
 if(X.act==='in'){X.mouth=X.rod[0];if(X.t>5.6)say(X,'sec')}
 else if(X.act==='sec'){const A=X.tur[k];const L=A.filter(e=>e.hp>0),n=L.length,cy=(ward?6.1:n<2?2.75:3.75)*(1+.7*X.ez);if(S.vs!==k){S.vs=k;S.vt=-2.4;S.vn=0}/* 片舷の斉射: 艦が反対へ傾いて離れ、寄せ切った所で、艦尾側から順に撃つ */if(!(S.vt<-1.82&&S.vt+dt>=-1.82&&storm(S)))S.vt+=dt;for(const e of A){e.on=!ward&&e.hp>0;const i=L.indexOf(e);e.ch=i>=S.vn?sat(1-(i*.17-S.vt)/.65):0}
  if(S.vn<n&&S.vt>=S.vn*.17){const e=L[S.vn++];e.sn=(e.sn||0)+1;if(e.sn%3)f.shoot(e.p,1.55,(f.r()-.5)*6,(f.r()-.5)*5);else f.fan(e.p,1.8,3,15,0);S.tu[e.s*3+e.i].f=0;S.G.push(5,(S.l>0?1:-1)*.22);S.G.push(1,(S.l>0?1:-1)*16);f.emit('gunfire',{p:e.p.slice(),i:e.i})}if(S.vt>cy-1.9){S.vt-=cy;S.vn=0}
  X.mouth=rods[0]||A.find(e=>e.hp>0)||X.core;if(A.every(e=>e.hp<=0)){if(f.shield<=2)X.aid=0;/* 残りが少ない人には、区画を抜けるたびに補給 */f.aid(X,A[1]);f.emit('secfall',{k,p:A[1].p.slice()});X.sec++;say(X,X.sec<2?'over':'turn');X.ply=5;if(X.sec===1)f.Q.push({t:1.2,f:()=>f.X&&f.phase==='play'&&f.squad('kite',6,'chain',-1)})}}
 else if(X.act==='over'){X.mouth=X.rod[2];if(X.t>3.6)say(X,'sec')}
 else if(X.act==='turn'){X.mouth=X.rod[4];if(X.t>4.4){say(X,'duel');X.m='fan';X.mt=0;X.ply=2.5}}
 else if(X.act==='duel'){const e=X.core;X.mouth=ward?rods[0]:e;if(ward){e.on=false;if(S.ff<-8){S.ff=-1.3;S.fd=0}if(!(S.ff<-.95&&S.ff+dt>=-.95&&storm(S)))S.ff+=dt;if(S.ff>=0&&!S.fd){S.fd=1;S.gf=0;f.fan(e.p,1.9,5,24,0);f.emit('gunfire',{p:e.p.slice(),i:9})}if(S.ff>1.3){S.ff-=3.0*(1+.9*X.ez);S.fd=0;S.fs=-(S.fs||1)}}
  else{e.on=!!(X.op||X.m==='beam'||X.wk>0||X.m==='fan')&&e.hp>0;f.maw(X,e,dt,{tf:2.6,tc:3.8,need:92,next:()=>'fan',fan:hp=>{const n=(hp<.5?3:2)-(X.ez>.5?1:0);S.fn=n;for(let i=0;i<n;i++)f.Q.push({t:FAN[i],f:()=>{if(f.X&&X.act==='duel'){S.gf=0;f.fan(e.p,1.8,i%2?3:5,i%2?12:27,i%2?0:8);f.emit('gunfire',{p:e.p.slice(),i:9})}}})}});
   if(e.hp<=0&&f.phase==='play'){S.kx+=90;/* とどめの爆発は胴の中ほどで。砲口で出すと、1.4秒後に煙の中を通って画面が真っ黒になる */{const p=onShip(f.g_.T[0],[-40,46,0]),R=[-f.f[2],0,f.f[0]],k=95*(S.l>0?1:-1);/* この爆発だけは空に残って機体が追いつくので、通り道から横へ離す */f.kill_([p[0]+R[0]*k,p[1],p[2]+R[2]*k],30000)};f.g_.z.poles=[]}}}}
// 爆発は、折れ口から艦首・艦尾へ順に走らせる。煙は自機から見て艦の向こう側と上へ置き、折れて沈む形を隠さない
function die(f,X,S,dt){const T=f.g_.T,far=(p,k)=>{const d=[p[0]-f.p[0],0,p[2]-f.p[2]],l=Math.hypot(...d)||1;return[p[0]+d[0]/l*k,p[1]+k*.35,p[2]+d[2]/l*k]};X.bn=(X.bn||0)-dt;if(X.bn<=0&&X.t<5.6){X.bn=.24+.16*f.r();const h=f.r()<.5?0:1,r=Math.min(1,.15+X.t/3.2),u=(h?1:-1)*(12+(h?170:180)*r*f.r());f.emit('blow',{p:far(onShip(T[h],[u,6+26*f.r(),(f.r()-.5)*40]),40),k:.42+f.r()*.55})}
 if(X.t>BREAK&&!X.br){X.br=1;f.boost=1;f.emit('break',{p:far(onShip(T[0],[0,10,0]),46)})}if(X.t>6.4)f.win_()}
