// 火山「溶岩と火竜」の計算部。航路と岩=land.js 割れ目と柱=vent.js 敵=foes.js ボス=drake.js 自動の手=hand.js
// 核: 溶岩の黒い皮の割れ目を撃ち抜くと1秒後に溶岩の柱が噴く。敵の列がこれから通る所へ噴かせると、列ごと焼ける。輸送機と火竜は、焼いて赤くしないと弾が通らない
import{course,field as mk,Z0,NAMES,RY,AR,AD,FALL,zone,at}from'./land.js';import*as Ve from'./vent.js';import{think}from'./foes.js';import*as Dr from'./drake.js';import{hand}from'./hand.js';import*as Mo from'./mobs.js';
import{sat,smooth,dist,norm,cross,mul,add,mad,lerp,mix3,qlook,clamp,dot,sub}from'../../math.js';
let FF=null;const field=C=>FF=mk(C);
const[,RIV,FAL,TUB,LAK,ASH,RIF,END]=Z0;
// 静かにする所: 山のあとの息継ぎ
const HUSH=[[6420,6700],[8480,8900],[14330,14980],[18600,18950],[20700,21000]];
// 緩急 [山の始まり, 山の終わり, 谷の秒]。谷は、滝が見える所・溶岩洞・湖の出口・裂け目の入口
const TEMPO=[[3300,5500,4.5],[7300,8150,4.5],[10700,13500,5],[15400,17900,4.5]];
const DECK={溶岩の川:[['drone',6,'file'],['kite',4,'pass'],['carp',5,'leap']],滝の裏:[['kite',4,'over'],['drone',5,'rise']],溶岩洞:[['drone',6,'file']],溶岩湖:[['drone',7,'file'],['carp',6,'leap'],['kite',4,'dive']],灰の谷:[['drone',6,'file'],['kite',4,'over']],火口への裂け目:[['drone',6,'file'],['carp',4,'leap']]};
const FSP=175*1.03,CH=[15420,18560]; // 火砕流の速さ・追ってくる区間
export default{id:'volcano',low:-1e9,course,field,layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),wide:[36,36,18,26],
 K:{AR,AD,LX:0},ringY:RY,ringLim:[30,30,20,30],swarm:['drone','bat'],titleAt:[10500,14300],
 areas:NAMES.map((n,i)=>[n,Z0[i]]),
 cps:[{s:0},{s:LAK-160,n:'溶岩湖',lead:200},{s:END-620,n:'火竜',lead:200}],
 units:{drone:{hp:3,rad:6.5,pt:100},kite:{hp:8,rad:7.5,pt:200},carp:{hp:6,rad:8,pt:200},hauler:{hp:92,rad:17,pt:3000},heart:{hp:Dr.HPB,rad:15,pt:0},...Mo.UNITS},
 stops:{scald:[.15,.10,3,.85,4],erupt1:[.10,.10,3,1,1]},
 road:{SPD:[[0,142],[RIV,156],[FAL,134],[FALL.a,122],[TUB,152],[LAK,152],[ASH,176],[RIF,150],[END-500,124]],
  WAVES:[[230,'drone',6,'file',1],[1000,'kite',3,'head',1],[1250,'drone',7,'file',-1,'P'],[1720,'carp',4,'leap',1],[1960,'drone',7,'file',1],[2320,'kite',3,'hunt',1,'A'],
   [2760,'turtle',2,'float',1,'B'],[3160,'carp',5,'leap',-1,'P'],[3420,'kite',4,'pass',1],[3640,'drone',8,'file',1],[3980,'hauler',1,'haul',1,'S'],[4260,'turtle',2,'float',-1],[4560,'kite',4,'dive',1],[4860,'carp',6,'leap',1],[5120,'drone',8,'file',1,'B'],[5380,'kite',4,'over',-1],
   [6900,'kite',4,'head',1],[7300,'drone',7,'rise',1],[7480,'kite',4,'over',-1],[7780,'carp',3,'leap',1],[7900,'drone',7,'pass',-1,'P'],
   [9080,'bat',9,'flock',1,'B'],[9480,'drone',7,'file',-1],
   [10280,'carrier',3,'bomb',1,'B'],[10620,'hauler',1,'haul',-1,'B'],[10860,'carp',6,'leap',1],[11160,'turtle',3,'float',-1],[11420,'kite',5,'pass',1],[11640,'drone',8,'file',1,'P'],[11920,'kite',3,'hunt',-1,'A'],[12260,'hauler',2,'haul',1,'B'],[12560,'carp',7,'leap',-1],[12860,'turtle',2,'float',1],[13140,'carrier',4,'bomb',-1],[13340,'drone',8,'file',-1],
   [15080,'drone',7,'file',1],[15560,'carrier',3,'bomb',-1],[15900,'bat',10,'flock',-1,'B'],[16260,'kite',5,'over',1],[16600,'hauler',1,'haul',1,'P'],[16900,'drone',8,'file',1],[17240,'kite',4,'head',1],[17540,'bat',10,'flock',1,'B'],[17800,'kite',4,'over',-1],
   [19060,'bat',9,'flock',1],[19360,'carp',6,'leap',1],[19680,'kite',4,'tail',1],[19980,'drone',8,'file',-1,'B'],[20260,'carp',5,'leap',-1]],
  MINES:[[2520,7,90],[6250,8,110],[9900,7,90],[14080,10,130],[19900,8,110]],DECK,TEMPO,
  RINGS:[[180,0,.1],[240,.2,.2],[300,.4,.1],[1500,-.5,.2],[3000,.5,.3],[3070,.6,0],[4400,-.5,-.3],[5700,0,.3,'B'],[6460,.2,.3],[7190,0,0],[7690,.2,0],[8300,0,.2,'S'],[8700,-.3,0],[10150,0,.2,'B'],[11900,.6,.4],[13900,0,.2,'S'],[14500,.3,.2],[15500,.4,-.3],[15840,-.5,.1],[16180,.4,.3],[16520,-.4,-.2],[16880,.5,.1],[17240,-.4,.2],[17600,.3,-.1],[17960,-.3,.3],[18300,0,0],[18760,0,.3,'S'],[20400,0,.2,'B'],[20800,0,.1]]},
 think:{...think,...Mo.think},
 reset(f,from,title){const L=Ve.build(f,FF);Mo.init(FF);f.g_={L,c:Ve.fresh(L),ln:{},used:0,gate:FALL.gate.map(([s,l],i)=>({s,l,w:i?10:15,i,fl:0})),fr:null,fd:null,demo:from>0||title,first:0};for(const g of f.g_.gate)if(g.s<f.s)g.gone=1;f.st.V_=null},
 spawn(f){if(f.mode==='rail')f.hold=HUSH.some(([a,b])=>f.s>a&&f.s<b)},
 tick(f,dt,I){const G=f.g_;Ve.steer(f);Ve.step(f,dt);
  // 見せる場面: 煙を引いた採掘機が割れ目へ墜ち、柱が勝手に噴いて、列を焼く
  if(!G.demo&&f.s>345){G.demo=1;const q=G.L.find(o=>o.g===1);f.unit('drone',{m:'crash',q0:q,on:false,n:1,i:0,sd:1});f.Q.push({t:2.42,f:()=>Ve.open(f,q,null,2)})}
  // 溶岩の幕: 切れ目の外は当たる
  for(const g of G.gate){g.fl=Math.max(0,g.fl-dt*3);if(!g.gone&&f.mode==='rail'&&f.s>=g.s){g.gone=1;const l=f.l+f.co(f.s)[0];if(Math.abs(l-g.l)>g.w+1.5){f.why='溶岩の幕';f.hurt(1,f.p);f.why=null}f.emit('gate',{p:f.p.slice(),g})}}
  // 火砕流: 後ろから灰の壁が迫る。輪で加速し、噴いた柱が壁を割って遅らせる
  if(f.mode==='rail'&&f.s>CH[0]&&G.fr===null&&!G.fled&&f.s<CH[1]-900){G.fr=f.s-300;G.rg=f.rings;f.emit('pyro',{p:f.P(f.s-150)})}
  if(G.fr!==null){G.fr+=FSP*(1.045+.03*sat((f.s-CH[0])/2600))*dt;if(f.rings>G.rg){G.rg=f.rings;f.boost=Math.max(f.boost,.7);G.fr-=26}G.fd=f.s-G.fr;
   for(const q of G.L)if(!q.ring&&!q.cut&&q.s<G.fr+24&&q.s>G.fr-60){const c=G.c[q.i];if((c.st===2||c.st===3)&&!c.cut){c.cut=1;G.fr-=92;f.emit('fsplit',{p:q.p.slice(),q})}}
   if(G.fd<7&&f.phase==='play'){f.why='火砕流';f.hurt(1,f.P(f.s-14));f.why=null;G.fr=f.s-190;f.boost=1}
   if(f.s>CH[1]){G.fr=null;G.fd=null;G.fled=1;f.emit('fled',{})}}
  if(f.X)Dr.tick(f,dt)},
 killed(f,e,V){Mo.killed(f,e,V);if(e.k==='hauler'){f.emit('hfall',{p:e.p.slice()});for(const o of f.E)if(o!==e&&!o.own&&o.hp>0&&!o.gone&&dist(o.p,e.p)<70)f.Q.push({t:.2+dist(o.p,e.p)*.002,f:()=>f.damage(o,18,f.vol(),o.p)})}},
 cover(f,b){return Ve.shade(f,b)},
 block(f,b){if(Ve.touch(f,b))return true;const G=f.g_;if(f.mode==='rail'&&!b.w)for(const g of G.gate){if(g.gone||g.s-f.s>900)continue;const a=at(f.C.main,g.s),k=(b.p[0]-a.x)*a.hx+(b.p[2]-a.z)*a.hz,k0=((b.pp||b.p)[0]-a.x)*a.hx+((b.pp||b.p)[2]-a.z)*a.hz;if(k0<=0&&k>0){const l=-(b.p[0]-a.x)*a.hz+(b.p[2]-a.z)*a.hx;if(Math.abs(l-g.l)<g.w-2){g.w=Math.min(32,g.w+.35);g.fl=1;return false}if(Math.abs(l-g.l)<g.w+34){g.w=Math.min(32,g.w+(b.k===1?11:b.k===3?5:.8));g.fl=1;f.emit('gopen',{p:b.p.slice(),g});return true}return true}}
  return f.X?Dr.hitBody(f,b):false},
 blow(f,p,r,why,V){if(why===2)Ve.blow(f,p,r,V)},laser(f,z,at_){Ve.beam(f,z,at_)},
 heat(f){const k=Ve.roaring(f)?.5:1;return k*(f.mode==='ring'?1:f.s<RIV?.24:f.s<FAL?.17:f.s<LAK?.26:f.s<ASH?.32:.62)},camp:()=>.3,heatK:f=>f.g_?.fr!=null?.25:0,
 bot:hand,
 // 円の戦いの視点: 火口の真ん中を見ながら、火竜の方へ寄る
 view(f,asp){if(f.mode==='rail')return null;const X=f.X,k=X?X.act==='die'?.8:X.act==='in'?.5:.46:0;f.vk_=(f.vk_||0)+(k-(f.vk_||0))*.03;const lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/1.7)):0,kl=1-Math.min(.42,.225*asp),p=add(add(mad(f.o,f.f,-25-9*lk),mul(f.rt,f.l*kl)),[0,7+f.h*.66,0]),C=f.C.AC,b=[C[0],RY+4,C[2]];let t=b;if(X){const c=[X.p[0],clamp(X.p[1],RY-26,RY+80),X.p[2]];f.vt_=f.vt_?mix3(f.vt_,c,.05):c;t=mix3(b,f.vt_,f.vk_)}else f.vt_=null;return{p,q:qlook(norm(add(add(t,mul(f.rt,f.cx*14)),[-p[0],-p[1]+lk*f.lR*3,-p[2]])),f.roll*.10),fov:1.0}},
 end(f){Dr.enter(f)}};
