// 地下「蛍火と土竜」の計算部。航路と岩=cave.js 結晶=crystal.js 敵=foes.js ボス=mole.js 自動の手=skill.js
// 核: 灯すと羽虫が寄り、割ると光の槍になって一掃できる。割った分だけ先が暗くなり、暗い所では羽虫も待ち伏せも自機へ来る
import{course,field as mk,Z0,NAMES,RY,AR,AD}from'./cave.js';import*as Cr from'./crystal.js';import{think,bites}from'./foes.js';import*as Mo from'./mole.js';import{hand}from'./skill.js';import*as Mb from'./mobs.js';import{sat,dist,norm,cross,mul,add,mad,rng}from'../../math.js';
let FF=null;const field=C=>{FF=mk(C);Mb.init(FF);return FF};
const[,HALL,DARK,SHAFT,PIT,FALL,DOOR,END]=Z0;
// 静かにする所(編隊を止める): 山のあとの息継ぎ
const HUSH=[[2080,2330],[6050,6280],[9560,9800],[15640,15840],[19900,20300]];
// 新しい敵を1種類だけ見せる: トカゲは決まった所、小グモと甲虫は初めて出てから飛ぶ距離(m)の間、ほかの編隊を止める
const SOLO=[2330,2545],NEW={spider:400,beetle:440};
// 緩急 [山の始まり, 山の終わり, 谷の秒]。谷は、広間の奥・縦穴の手前・坑道の手前・大空洞が開ける所
const TEMPO=[[3900,5000,4.5],[7560,8700,4.5],[13200,14700,5],[16280,17700,4.5]];
// 山の間、敵が減った時にすぐ足す編隊
const DECK={柱の広間:[['bat',3,'head'],['gnat',9,'gnat'],['bat',4,'pass']],暗がり:[['gnat',9,'gnat'],['bat',3,'head']],縦穴:[['gnat',9,'gnat']],採掘場:[['bat',4,'over'],['gnat',10,'gnat'],['bat',4,'dive']],崩れる坑道:[['rock',7,'rock'],['bat',3,'over'],['gnat',8,'gnat']]};
// 待ち伏せの場所 [道のり, 角度]。岩の壁を探して張り付く
const LURK=[[6960,20],[7180,95],[7560,12],[7960,70],[8420,20],[8560,160],[9080,166],[10420,20],[13050,28],[13820,150],[16760,95],[19240,20],[19480,90]];
let LQ=null;function lurkers(f){if(LQ)return LQ;const col=FF.newCol(),D=p=>{FF.column(p[0],p[2],col);return FF.density(p[0],p[1],p[2],col)};return LQ=LURK.map(([s,g])=>{const a=g*Math.PI/180,o=f.P(s),rt=norm(cross(f.dir(s),[0,1,0])),d=add(mul(rt,Math.cos(a)),[0,Math.sin(a),0]);let r=12;while(r<96&&D(mad(o,d,r))>0)r+=2;r-=4;return{s,l:Math.cos(a)*r,v:Math.sin(a)*r,p:mad(o,d,r),n:mul(d,-1)}})}
const PROPS=[[16060,24],[16620,-22],[17240,22],[17800,-22]];
export default{id:'under',low:-1e9,course,field,layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),wide:[36,36,18,26],
 K:{AR,AD,LX:0},ringY:RY,ringLim:[30,30,22,30],swarm:['gnat'],titleAt:[2420,5600],
 areas:NAMES.map((n,i)=>[n,Z0[i]]),
 cps:[{s:0},{s:SHAFT-240,n:'縦穴',lead:200},{s:END-620,n:'土竜',lead:200}],
 units:{gnat:{hp:2,rad:7,pt:100},bat:{hp:8,rad:7,pt:200},lurk:{hp:7,rad:9,pt:250},mukade:{hp:170,rad:22,pt:3000},prop:{hp:9,rad:10,pt:300},maw:{hp:1900,rad:12,pt:0},claw:{hp:90,rad:8,pt:0},lump:{hp:4000,rad:13,pt:0},...Mb.UNITS},
 stops:{spear:[.13,.10,3,.85,4],fall:[.10,.10,3,1,1]},
 road:{SPD:[[0,142],[HALL,152],[DARK,138],[SHAFT-100,112],[SHAFT+560,96],[SHAFT+1400,120],[PIT,156],[FALL,176],[DOOR,140],[END-500,120]],
  WAVES:[[60,'gnat',6,'gnat',1],[820,'gnat',8,'gnat',0,'P'],[1340,'bat',3,'head',1],[1560,'gnat',12,'gnat',-1],
   [2560,'gnat',14,'gnat',0],[2800,'bat',4,'dive',1],[3000,'bat',3,'hunt',1,'A'],[3560,'gnat',16,'gnat',1,'P'],[4080,'bat',4,'pass',-1],[4420,'gnat',16,'gnat',0],[4700,'bat',4,'over',1],[4900,'gnat',12,'gnat',-1,'S'],
   [6290,'spider',5,'web',1],[6860,'gnat',11,'gnat',1],[7160,'gnat',12,'gnat',0,'B'],[7600,'spider',6,'web',-1],[7900,'gnat',12,'gnat',-1],[8260,'bat',3,'tail',1],[8540,'gnat',11,'gnat',1,'B'],
   [9920,'gnat',16,'gnat',1],[9960,'spider',5,'web',1],[10280,'bat',5,'rise',1],[10560,'gnat',14,'gnat',-1,'B'],[10900,'beetle',1,'shell',1,'B'],
   [11420,'bat',5,'dive',-1,'P'],[11720,'gnat',14,'gnat',0],[12700,'gnat',12,'gnat',1],[13000,'bat',4,'over',-1],[13280,'bat',3,'hunt',-1,'A'],[13560,'beetle',2,'shell',1],[13900,'gnat',17,'gnat',0,'S'],[14200,'bat',5,'pass',1],[14520,'gnat',16,'gnat',-1],
   [15900,'rock',7,'rock',1],[16280,'bat',4,'head',1],[16600,'rock',8,'rock',-1],[16700,'spider',6,'web',1],[16900,'gnat',12,'gnat',1,'B'],[17240,'rock',8,'rock',1],[17460,'bat',4,'head',-1],[17640,'rock',8,'rock',-1],
   [18560,'beetle',1,'shell',-1],[19000,'gnat',14,'gnat',1],[19400,'bat',3,'dive',1]],
  MINES:[[1750,7,100],[11950,9,130],[14550,10,140]],DECK,TEMPO,
  RINGS:[[230,0,.1],[290,.3,.2],[350,.5,0],[1450,-.5,.2],[1510,-.6,-.2],[3300,.6,.3],[3370,.3,.6],[4300,-.6,.2],[4370,-.6,-.3],[5800,0,.2,'B'],[7000,0,-.6],[8300,.6,-.3],[9500,0,.3,'S'],[10100,.5,-.5],[10180,0,-.6],[10260,-.5,-.4],[12300,-.6,.5],[12370,-.3,.7],[14200,.7,.2],[15650,0,.2,'B'],[16120,.5,-.3],[16450,-.5,.1],[16800,.4,.3],[17150,-.4,-.2],[17500,.5,.1],[17850,-.3,.2],[18250,0,0],[18700,0,.2,'B'],[19650,0,.2,'B']]},
 think:{...think,...Mb.think},
 reset(f,from,title){const L=Cr.build(f,FF);f.g_={L,c:Cr.fresh(L),w:[],Q:[],ln:[],lit:[],bt:1,used:0,nl:0,nq:0,li:0,pi:0,fr:null,lm:.4,V:null};for(const q of L)if(q.g===0){const c=f.g_.c[q.i];if(from===0){c.st=1;c.T=99;c.lt=0}}for(const p of['li','pi']){const A=p==='li'?LURK:PROPS;while(f.g_[p]<A.length&&A[f.g_[p]][0]<f.s+80)f.g_[p]++}f.g_.zi=0;f.g_.so=0;f.g_.sn={};{const Z=Mb.lizards(f);while(f.g_.zi<Z.length&&Z[f.g_.zi].s<f.s+80)f.g_.zi++}f.g_.big=f.s>12100;f.g_.demo=from>0||title},
 spawn(f){const G=f.g_;if(f.mode!=='rail')return;f.hold=HUSH.some(([a,b])=>f.s>a&&f.s<b)||f.s>SOLO[0]&&f.s<SOLO[1]||f.s<G.so;for(const k in NEW)if(!G.sn[k]&&f.E.some(e=>e.k===k)){G.sn[k]=1;G.so=f.s+NEW[k]}
  {const Z=Mb.lizards(f);while(G.zi<Z.length&&Z[G.zi].s<f.s+640){const z=Z[G.zi++];if(G.c[z.q.i].st<2)f.unit('lizard',{m:'crys',z,a:'hide',at:0,u:0,p:z.T[0].p.slice()})}}
  while(G.li<LURK.length&&LURK[G.li][0]<f.s+820){const q=lurkers(f)[G.li++];f.unit('lurk',{m:'lurk',q0:q,a:'hide',at:0,p:q.p.slice()})}
  while(G.pi<PROPS.length&&PROPS[G.pi][0]<f.s+800){const[s,l]=PROPS[G.pi++];f.unit('prop',{m:'prop',s,l,v0:-4})}
  if(!G.big&&f.s>12160){G.big=1;f.unit('mukade',{m:'mukade',heavy:1,sd:1});f.emit('squad',{k:'mukade',n:1,m:'heavy'})}},
 tick(f,dt,I){const G=f.g_;G.V&&G.V.done&&(G.V=null);Cr.steer(f);Cr.step(f,dt);
  // 見せる場面: 落ちた岩が灯った結晶を割り、群れが槍で消える。自分では何もしなくてよい
  if(!G.demo&&f.s>330){const N={};for(const e of f.E)if(e.lamp&&e.t-e.lt>.7)N[e.lamp.i]=(N[e.lamp.i]||0)+1;const i=Object.keys(N).find(k=>N[k]>=4);if(i||f.s>560){G.demo=1;G.dq=i?G.L[i]:G.L.find(o=>o.g===0&&o.s>f.s+140);G.dT=.55;if(G.dq)f.emit('demo',{p:G.dq.p,q:G.dq})}}
  if(G.dq&&(G.dT-=dt)<=0){const V=f.vol();for(const o of G.L)if(o.g===0)G.c[o.i].T=3;Cr.crack(f,G.dq,3,V);G.dq=null}
  // 暗い所の敵には、近づくまで狙いが付かない
  G.lm+=(Cr.lum(f,f.mode==='rail'?f.P(f.s+150):f.p)-G.lm)*Math.min(1,dt*3);const R=205+330*G.lm;
  for(const e of f.E){if(e.hid!==2)e.hr=e.hid?1:0;let d=0;if(e.k==='lurk')d=e.a==='hide'&&!e.lit&&e.q0.s-f.s>150;else if(e.k==='lizard')d=e.a==='hide';else if(e.k==='spider')d=e.a==='fold';else if(!e.own&&e.k!=='gnat'&&e.k!=='prop'&&e.k!=='mine'&&f.mode==='rail')d=e.rc?.[0]>R;e.hid=d?2:e.hr}
  bites(f,dt);
  // 崩落: 後ろから天井が落ちてくる。先へ急ぐほど離れる
  if(f.mode==='rail'&&f.s>FALL+60&&G.fr===null&&f.s<DOOR-900)this.fall(f,340);if(G.fr!==null){f.vk=f.s<DOOR+120?1.16:1;G.fr+=SPDF*dt;if(f.rings>G.rg){G.rg=f.rings;f.boost=Math.max(f.boost,.7)}const d=G.fd=f.s-G.fr;
   for(const q of G.L)if(!q.ring&&q.s<G.fr+30&&q.s>FALL)G.c[q.i].st=3;if(d<6&&f.phase==='play'){f.why='崩落';f.hurt(1,f.P(f.s-20));f.why=null;G.fr=f.s-170;f.boost=1}if(f.s>DOOR+60||G.fr>DOOR+40){G.fr=null;f.vk=1;G.fd=null;G.fallen=1;f.emit('fallend',{})}}
  // 大空洞の口で、土竜が壁の向こうを並んで掘り進む
  if(!G.pass&&f.s>END-1500){G.pass=1;f.emit('under',{p:f.P(f.s+60,70,0)})}
  if(f.X)Mo.tick(f,dt)},
 fall(f,d){const G=f.g_;if(G.fallen||G.fr!==null)return;G.fr=f.s-d;G.rg=f.rings;f.emit('fall',{p:f.P(f.s-120)});f.stop(0,0,'fall')},
 killed(f,e,V){Mb.killed(f,e,V);if(e.k==='prop'){f.emit('propfall',{p:e.p.slice()});for(const o of f.E)if(o!==e&&!o.own&&o.hp>0&&!o.gone&&dist(o.p,e.p)<95)f.Q.push({t:.18+dist(o.p,e.p)*.002,f:()=>f.damage(o,o.heavy?40:20,V,o.p)});this.fall(f,300)}},
 block(f,b){if(Cr.touch(f,b)||Mb.thread(f,b))return true;return f.X?Mo.hitBody(f,b):false},
 blow(f,p,r,why,V){if(why===2)Cr.blow(f,p,r,V)},laser(f,z,at){Cr.beam(f,z,at)},
 heat(f){const G=f.g_;return f.mode==='ring'?1:G.lit?.length>2||G.ln?.length?.28:f.s<HALL?.25:f.s>=DARK&&f.s<SHAFT?.28:.36},camp:()=>.3,heatK:f=>f.g_?.fr!=null?.25:0,
 bot:hand,
 // 円の戦いの視点: 中央の柱を見ながら、土竜が出ている間はそちらへ少し寄る
 view(f,asp){if(f.mode==='rail')return null;const X=f.X,k=X&&(X.act==='peek'||X.act==='beam'||X.act==='ram'||X.act==='in'||X.act==='die')?1:0;f.vk_=(f.vk_||0)+((k?.42:.16)-(f.vk_||0))*.03;const lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/1.7)):0,kl=1-Math.min(.42,.225*asp),p=add(add(mad(f.o,f.f,-25-9*lk),mul(f.rt,f.l*kl)),[0,7+f.h*.66,0]),C=f.C.AC,b=[C[0],RY+8,C[2]],t=X?mixv(b,X.act==='dig'||X.act==='back'?X.mk||b:X.p,f.vk_):b;return{p,q:qlk(norm(add(add(t,mul(f.rt,f.cx*14)),[-p[0],-p[1]+lk*f.lR*3,-p[2]])),f.roll*.10),fov:1.0}},
 end(f){Mo.enter(f)}};
import{mix3 as mixv,qlook as qlk}from'../../math.js';
const SPDF=176*1.16*1.03;
