// 夜の都市: 停電と摩天楼。遊びの中身(描画なし)。配置は plan.js、ボスは boss.js
// 核: 変電塔を壊すと、その街区の灯りが7秒消える。砲台・探照灯・無人機の誘導が止まる / その間は道を横切る梁やケーブルも直前まで見えない
import{trackField}from'../track.js';import{add,sub,mul,mad,norm,dist,dot,clamp,lerp,sat,smooth,damp,rng,qlook}from'../../math.js';import{K}from'../../fight.js';
import{course,city,layout,Z,AREAS,SUBS,BO,outAt,GUNS,LAMPS,HZ}from'./plan.js';import{bossIn,bossStep,bossBot,bossView}from'./boss.js';import{UNITS,think as mobThink,killed as mobKilled}from'./mobs.js';
const GIM=()=>globalThis.process?.env?.GIM,no=()=>GIM()==='0';
const WAVES=[
 // 環状大通り: 撃つ・動くに慣れる → 落雷で変電塔が勝手に落ち、撃ってきていた砲台が黙る(見本)
 [240,'moth',5,'cross',1],[760,'moth',6,'sky',-1],[1180,'moth',5,'chain',1,'P'],[2260,'glider',7,'flock',1],[2620,'moth',6,'over',1],
 // 高架下: 柱の間を縫う
 [3300,'warden',2,'guard',1],[4020,'hound',3,'hunt',-1,'A'],[4560,'glider',8,'flock',-1],[5060,'hound',4,'cross',-1,'S'],[5480,'moth',8,'rise',1],[5920,'moth',8,'chain',-1],
 // 看板の谷
 [6960,'crawler',2,'crawl',1,'P'],[7900,'glider',9,'flock',1],[8420,'barge',1,'heavy',1,'B'],[9400,'warden',1,'guard',-1],[9780,'crawler',4,'crawl',-1],[9940,'moth',8,'ring',1,'S'],
 // 雨の大通り: 三方からの砲火
 [10420,'moth',8,'pass',-1],[10900,'hound',4,'head',1],[11350,'glider',9,'flock',-1],[11860,'moth',9,'chain',1,'S'],[12360,'warden',2,'guard',1],[12820,'crawler',3,'crawl',-1],[13260,'hound',4,'dive',-1,'B'],
 // 変電所
 [15000,'glider',8,'flock',1],[15500,'hound',4,'tail',1,'S'],[16050,'warden',2,'guard',-1],[16540,'hound',4,'pass',1],
 // 屋上
 [17320,'glider',8,'flock',-1],[17800,'hound',4,'hunt',1,'A'],[18400,'barge',1,'heavy',-1,'B'],
 [20480,'moth',8,'over',1,'S'],[20980,'warden',2,'guard',1],[21360,'glider',9,'flock',1]];
export const dark=(f,p)=>f.g_.bo.some(b=>outAt(b,p));
export function blackout(f,p,o={}){f.g_.bo.push({p:p.slice(),t:0,...o});if(f.g_.bo.length>3)f.g_.bo.shift();f.g_.nb++;f.emit('blackout',{p:p.slice(),...o})}
const bos=(f,dt)=>{const g=f.g_;for(const b of g.bo){const T=b.T??BO.T,o=b.t;b.t+=dt;if(o<T-1&&b.t>=T-1)f.emit('relight',{p:b.p,pre:1});if(o<T&&b.t>=T)f.emit('relight',{p:b.p})}g.bo=g.bo.filter(b=>b.t<(b.T??BO.T)+(b.R??BO.R)/BO.V+.2);g.dk=dark(f,f.p)?1:0;g.dA=dark(f,f.P(f.s+130))?1:0;g.D=damp(g.D,g.dk,3.2,dt)};
// 砲台の組: 0.65秒光ってから、残っている門が同時に撃つ。灯りが消えると黙り、装甲の戸も開く
function guns(f,dt){const g=f.g_;for(const G of g.gs){const ds=G.s-f.s;G.m=G.m.filter(e=>e.hp>0&&!e.gone);const A=G.m.filter(e=>!e.dk);if(ds<95||ds>610||!A.length||f.tp==='谷'){for(const e of G.m)e.ch=0;if(!A.length)G.t=Math.max(G.t,.9);continue}
  G.t-=dt*(g.al>0?1.35:1);const c=sat(1-G.t/.65);for(const e of G.m)e.ch=e.dk?0:c;if(G.t>0)continue;G.t=f.s<3400?1.9:1.32;G.n++;
  for(const e of A){const top=Math.abs(e.l)<24,k=f.s<3000?0:1,W=1.45;for(let j=-k;j<=k;j++)top?f.shoot(e.p,W+Math.abs(j)*.1,j*4*(G.n&1?1:-1),j*10):f.shoot(e.p,W+Math.abs(j)*.1,j*12,(G.n%3-1)*5+j*Math.sign(e.l)*3);f.emit('gunfire',{p:e.p.slice()})}}
 g.gs=g.gs.filter(G=>G.s>f.s-40)}
// 探照灯: 筋の中に0.45秒いると見つかり、2.6秒のあいだ撃たれやすくなる
function lamps(f,dt){const g=f.g_;let c=0;for(const e of f.E)if(e.k==='lamp'&&!e.dk&&e.hp>0){const d=sub(f.p,e.p),L=Math.hypot(...d);if(L<640&&L>20&&dot(d,e.d)/L>.9955)c=1}
 g.sp=c?g.sp+dt:Math.max(0,g.sp-dt*1.5);if(g.sp>.45&&g.al<=0){g.al=2.6;g.at=.2;g.sp=0;f.emit('spot',{p:f.p})}
 if(g.al>0){g.al-=dt;if((g.at-=dt)<=0){g.at=.62;let b=null,m=640;for(const e of f.E)if((e.k==='lamp'||e.k==='gun')&&!e.dk&&e.hp>0){const d=dist(e.p,f.p);if(d<m&&e.s-f.s>90){m=d;b=e}}if(b)f.shoot(b.p,1.3,(f.r()-.5)*7,(f.r()-.5)*6)}}}
// 横切る障害物。当たると1つ削られる(回避中と宙返り中は抜けられる)
function hazards(f){const g=f.g_;if(f.mode!=='rail')return;while(g.hi<HZ.length&&HZ[g.hi].s<=f.s){const z=HZ[g.hi++];if(f.phase==='play'&&f.l>z.l0-2.4&&f.l<z.l1+2.4&&f.h>z.v0-1.8&&f.h<z.v1+1.8){f.why=z.k==='cable'?'ケーブル':z.k==='pier'?'柱':'梁';f.hurt(1,f.p);f.why=null;f.emit('bump',{p:f.p.slice()})}}
 const z=HZ[g.hi];if(z&&g.nz!==z&&(z.s-f.s)/f.vs<1.05){g.nz=z;f.emit('near',{z,dk:g.dA})}}
const still=(f,e)=>{e.p=f.P(e.s,e.l,e.y0);e.rc=[e.s-f.s,e.l,e.y0];e.dk=dark(f,e.p);if(e.rc[0]<-36||f.mode!=='rail')e.gone=1};
export default{id:'night',low:-1e9,course,ringY:66,ringLim:[28,28,20,30],wide:[38,38,22,27],
 corr:C=>Array.from({length:Math.ceil(C.L/16)},()=>[0,0,1]),
 field:C=>trackField(C,{reach:460,out:1e3,vox:false,map:false,g:(o,y)=>y}),
 layout(C){C.nt||=city(C);return layout(C,C.nt)},
 road:{WAVES,MINES:[[9080,4,120],[17100,4,120]],SPD:[[0,158],[Z.b,150],[Z.c,146],[Z.d,158],[Z.e,154],[Z.f,168],[Z.g,158]],TEMPO:[[5500,6500,4.5],[12100,13700,5],[18300,19500,5]],
  RINGS:[[520,0,0],[580,.25,.1],[640,.45,.2],[1300,-.4,.2],[1360,-.6,0],[2800,.4,-.3],[2860,.2,-.2],[3860,0,.3],[3920,-.2,.4],[4300,-.5,0],[5150,.4,.2],[5330,-.3,.3],[6700,0,.4,'S'],[7080,0,-.3],[7250,.5,0],[7310,.6,.2],[8200,-.4,.2],[8600,0,-.3],[9240,.2,-.2],[9300,.4,0],[10300,0,-.2],[10700,-.5,-.4],[10760,-.3,-.4],[11700,.5,.4],[11760,.6,.4],[13900,0,.2,'S'],[14600,.5,.5],[14660,.3,.6],[15300,-.4,-.2],[15700,.4,.5],[16400,0,-.4],[17000,0,.3],[18000,.5,-.2],[18620,-.3,.4],[19300,.2,-.2],[20300,0,.2],[20700,-.4,-.2],[20760,-.2,-.3],[21700,0,.1,'S']],
  DECK:{環状大通り:[['moth',5,'cross'],['moth',6,'over'],['hound',3,'pass']],高架下:[['moth',6,'over'],['hound',3,'cross'],['glider',7,'flock'],['hound',3,'pass']],看板の谷:[['moth',7,'drift'],['hound',3,'dive'],['glider',7,'flock']],雨の大通り:[['moth',7,'pass'],['hound',3,'cross'],['glider',7,'flock'],['hound',3,'over']],変電所:[['moth',6,'sky'],['hound',3,'pass'],['glider',7,'flock']],屋上:[['moth',7,'rise'],['hound',4,'dive'],['moth',7,'ring']],塔の根元:[['moth',7,'over'],['hound',4,'pass']]}},
 units:{...UNITS,moth:{hp:2,rad:9,pt:100},hound:{hp:8,rad:6.5,pt:200},barge:{hp:150,rad:24,pt:3000},sub:{hp:12,rad:10,pt:500},gun:{hp:24,rad:7.5,pt:300},lamp:{hp:9,rad:7,pt:250},slab:{hp:8,rad:8,pt:80},eye:{hp:66,rad:12},coil:{hp:95,rad:15},arm:{hp:95,rad:14},core:{hp:440,rad:19}},swarm:['moth','glider'],
 cps:[{s:0},{s:6700,n:'看板の谷',lead:200},{s:13950,n:'変電所',lead:200},{s:21650,n:'摩天楼',lead:250}],areas:AREAS,titleAt:[220,2300],
 stops:{dark_:[.07,.12,2,.7,4],smash_:[.12,.1,3,.8,4]},
 reset(f){const s=f.s;f.g_={bo:[],nb:0,dk:0,dA:0,D:0,sp:0,al:0,at:0,gs:[],si:0,gi:0,li:0,hi:0,nz:null,r:rng(91+(s|0)),bs:null};const g=f.g_;while(g.si<SUBS.length&&SUBS[g.si].s<s+150)g.si++;while(g.gi<GUNS.length&&GUNS[g.gi][0]<s+250)g.gi++;while(g.li<LAMPS.length&&LAMPS[g.li][0]<s+250)g.li++;while(g.hi<HZ.length&&HZ[g.hi].s<s+60)g.hi++;f.ry=66},
 spawn(f){const g=f.g_;if(f.mode!=='rail')return;
  while(g.si<SUBS.length&&SUBS[g.si].s<f.s+1000){const q=SUBS[g.si++];f.unit('sub',{m:'sub',s:q.s,l:q.l,y0:q.v,sid:q.id,auto:q.auto,p:f.P(q.s,q.l,q.v)})}
  while(g.gi<GUNS.length&&GUNS[g.gi][0]<f.s+900){const[s,A]=GUNS[g.gi],G={s,t:.95,n:g.gi++,m:[]};for(const[l,v]of A)G.m.push(f.unit('gun',{m:'gun',s,l,y0:v,p:f.P(s,l,v)}));g.gs.push(G)}
  while(g.li<LAMPS.length&&LAMPS[g.li][0]<f.s+1000){const[s,l,v,w,ph]=LAMPS[g.li++];f.unit('lamp',{m:'lamp',s,l,y0:v,w,j:ph,d:[0,1,0],p:f.P(s,l,v)})}},
 think:{...mobThink,
  sub(f,e){still(f,e);if(no())e.on=false;if(e.auto&&!e.z&&e.s-f.s<610){e.z=1;f.emit('strike',{p:e.p.slice()});f.Q.push({t:.22,f:()=>{if(e.hp>0){e.hp=0;e.gone=1;f.emit('subdown',{p:e.p.slice(),auto:1});blackout(f,e.p,{auto:1})}}})}},
  gun(f,e,dt){still(f,e);e.op=damp(e.op||0,e.dk?1:0,7,dt);if(e.dk&&!e.sf){e.sf=1;e.hp=Math.min(e.hp,5)}},
  lamp(f,e,dt){still(f,e);if(!e.dk)e.tt=(e.tt||0)+dt;const u=(e.tt||0)*e.w*2.2+e.j,q=f.P(Math.max(f.s+40,e.s-150),46*Math.sin(u),6+12*Math.sin(u*1.63+1));e.d=norm(sub(q,e.p));e.lt=damp(e.lt??1,e.dk?0:1,9,dt)},
  mast(f,e){},slab(f,e,dt){e.vy=(e.vy||0)-26*dt;e.p=add(e.p,[e.vx*dt,e.vy*dt,e.vz*dt]);e.rl_=(e.rl_||0)+dt;if(e.p[1]<f.ry-120||e.t>9)e.gone=1}},
 tick(f,dt){const g=f.g_;bos(f,dt);guns(f,dt);lamps(f,dt);hazards(f);if(f.X)bossStep(f,dt)},
 end(f){bossIn(f)},
 heat(f){const g=f.g_;if(f.X)return .5;const s=f.s,b=s<Z.b?.05+.22*s/Z.b:s<Z.c?.36:s<Z.d?.46:s<Z.e?.42:s<Z.f?.34:.44;return b*(g.al>0?1.6:1)*(g.dA?.12:1)},
 heatK(f){const g=f.g_;return(g.al>0?.35:0)+(f.X?.2:0)},
 camp:f=>lerp(.12,.30,sat(f.s/Z.end)),
 view(f,asp){return f.mode==='ring'?bossView(f,asp):null},
 killed(f,e,V,k){const g=f.g_;mobKilled(f,e,V);if(e.k==='sub'){f.emit('subdown',{p:e.p.slice(),i:e.mi});f.stop(.07,.12,'dark_');f.gain(.05);if(e.mi!==undefined)g.bs?.cut(e);else blackout(f,e.p)}},
 // 検査用の自動の手。障害物は、点いていれば2.8秒前・消えていれば1.15秒前に気づく。変電塔は腕前に応じた割合で狙う。GIM=0 では変電塔を撃てない
 bot(b,f,dt,O){const g=f.g_,k=b.k,L=f.lim();if(f.X&&f.mode==='ring')return bossBot(b,f,dt,O)||O;
  const z=HZ[g.hi];if(z){const u=(z.s-f.s)/Math.max(60,f.vs),see=dark(f,f.P(z.s))?1.15:2.8;if(u<see){if(b.hz!==z){b.hz=z;b.hw=k.rt*(.7+.6*b.r());b.hg=b.r()<.62+.38*k.av;b.ht=null}b.hw-=dt;if(b.hg&&b.hw<0){const M=6,wide=z.l1-z.l0>40,a=wide?z.v0-M:z.l0-M,c=wide?z.v1+M:z.l1+M,q=wide?f.h:f.l,lo=wide?-L[2]:-L[0],hi=wide?L[3]:L[1];if(q>a-1&&q<c+1||b.ht!==null){b.ht??=(c>hi-1||q-a<c-q)&&a>lo+1?a-3:c+3;const t=clamp(b.ht,lo,hi);b.av=.12;if(wide){b.ay=clamp(t/(t>0?L[3]:L[2])/1.25,-.95,.95);b.ax=b.x}else{b.ax=clamp(t/(t>0?L[1]:L[0])/1.2,-.95,.95);b.ay=b.y}}}}}
  if(!no()){for(const e of f.E)if(e.k==='sub'&&!e.auto&&e.hp>0){const ds=e.s-f.s;if(ds<190||ds>620)continue;if(b.sb!==e.id){b.sb=e.id;b.sw=k.rt*(.6+b.r());const n=g.gs.filter(G=>G.s>f.s+80&&G.s<f.s+1150).length,h=HZ.filter(q=>q.s>f.s+60&&q.s<f.s+1000).length;b.sg=b.r()<.3+.65*k.av&&(n>=1||h<2)}b.sw-=dt;if(b.sg&&b.sw<0&&b.av<=0&&f.proj(e.p)){b.g=e;b.th=.15}}}
  return O}};
