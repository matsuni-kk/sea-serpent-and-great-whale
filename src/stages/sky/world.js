// 雲の上: 雷雲と天空艦。計算だけ(描画なし)。帯電と連鎖は spark.js、艦は ship.js、雲の形は cloud.js、配置は plan.js
import{trackField}from'../track.js';import{lerp,sat,smooth,clamp,rng}from'../../math.js';import{course,Z}from'./plan.js';import{dens}from'./cloud.js';
import{Q,spark0,sparkStep,sparkLate,blow,laser,pole,guards}from'./spark.js';import{ship0,shipStep,bossStep,rodHit}from'./ship.js';import{UNITS,think,killed}from'./mobs.js';
let _c;const C_=()=>{if(_c)return _c;const C=course();C.lines[1]=C.main;C.lines[2]={N:801,x:new Float32Array(801),y:new Float32Array(801),z:new Float32Array(801)};return _c=C};
const n16=C=>Math.ceil(C.L/16);
const WAVES=[
 // 足した敵3種(動きは mobs.js)は、最初の1回だけ前後をあけて単独で見せる
 // 雲海: 撃つ・動く → 全身が雲に沈んで帯電(敵なし) → 出た所に、密に並んだ群れ(1発で走るのを見る) → 盾でつないだ編隊
 [240,'kite',5,'cross',1],[620,'kite',6,'sky',-1],[1690,'kite',7,'rise',1,'P'],[2060,'link',4,'ring',-1],[2960,'manta',7,'school',1],[3720,'link',4,'chain',1,'A'],[4300,'saber',3,'dive',1],[4700,'link',4,'cross',-1,'P'],[5120,'kite',8,'ring',1],
 // 雲の谷: 後ろを取る敵と、盾の編隊が重なる
 [5860,'rotor',1,'hover',1],[6560,'link',5,'over',1],[6960,'manta',8,'school',-1,'S'],[7360,'zep',1,'heavy',1,'B'],[8250,'link',5,'ring',-1,'P'],[8750,'saber',4,'cross',1],[9250,'kite',7,'dive',-1],
 // 雷雲: 敵を減らす
 [10650,'jelly',5,'bloom',1,'S'],[12120,'link',4,'chain',-1],[12560,'jelly',4,'bloom',-1],[13050,'link',4,'drift',1,'P'],
 // 急上昇
 [15350,'kite',6,'head',-1],[16150,'saber',3,'tail',1],[16950,'rotor',2,'hover',1],
 // 夕日の雲海
 [18150,'manta',8,'school',1],[18560,'link',5,'cross',-1,'A'],[19060,'saber',4,'tail',1],[19480,'zep',1,'heavy',-1,'B'],[20300,'link',5,'over',1,'S'],[20800,'kite',8,'pass',-1]];
// 雷雲の広間: 稲光の一瞬だけ、奥の艦の影が見える。光ってから SHOT 秒おいて撃ってくる  [道のり, 影の左右]
export const SHADE=[[13180,150],[13560,120],[13940,-60],[14320,-140]],SHOT=.95;
// 落雷の柱 [道のり, 本数]
const POLES=[[10950,1],[12250,1],[14650,1],[15050,1],[19300,1],[20450,1]];
// 助けの補給: ここへ来た時に盾が残り2以下の人にだけ、目の前へ1つ出る [道のり]
const HELP=[6900,8900,11100,13300,15600,17800,19900];
export default{id:'sky',low:-1e9,course:C_,ring:false,
 field:C=>trackField(C,{reach:300,out:1e3,vox:false,map:false,g:()=>1e3}),
 layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),
 corr:C=>Array.from({length:n16(C)},()=>[0,0,1]),range:C=>Array.from({length:n16(C)},()=>[42,42,22,26]),
 road:{WAVES,MINES:[],SPD:[[0,160],[5600,172],[10300,158],[15100,190],[17300,165],[Z.boss,150]],TEMPO:[[8200,9300,4.5],[13100,14500,5],[18500,19600,4.5]],
  DECK:{雲海:[['kite',5,'cross'],['kite',6,'over'],['saber',2,'pass']],雲の谷:[['kite',7,'ring'],['saber',3,'pass'],['manta',6,'school']],雷雲:[['kite',5,'drift'],['kite',5,'chain']],急上昇:[['kite',5,'chain'],['manta',6,'school']],夕日の雲海:[['saber',3,'dive'],['manta',7,'school'],['rotor',1,'hover'],['kite',7,'over']]},
  RINGS:[[420,-.2,.1],[480,.1,.2],[540,.4,.1],[2440,.6,-.2],[2500,.7,0],[3020,-.6,0],[3080,-.7,-.2],[3900,.6,.1],[4500,-.7,0],[5050,.7,0],[5110,.7,.2],[6100,-.7,.1],[6900,.7,0],[7700,-.6,.1],[7760,-.7,0],[8400,.7,.1],[9100,-.7,0],[10500,0,0],[12420,.2,0],[14950,.1,.1,'S'],[15900,-.2,.1],[15980,-.1,.2],[16060,0,.3],[16900,.1,.2],[17500,0,0],[17570,.2,.1],[17640,.4,.2],[18800,.7,.1],[19300,-.7,0],[20000,.7,0],[20900,-.7,0],[21350,0,.1,'S'],[21450,0,.2]]},
 units:{...UNITS,kite:{hp:2,rad:9,pt:100},link:{hp:7,rad:7.5,pt:300},saber:{hp:8,rad:6.5,pt:200},zep:{hp:150,rad:24,pt:3000},rod:{hp:34,rad:10,pt:800},turret:{hp:128,rad:9},core:{hp:520,rad:14}},swarm:['kite','manta'],think,killed,
 cps:[{s:0},{s:Z.storm-100,n:'雷雲',lead:200},{s:Z.gold-200,n:'夕日の雲海',lead:200},{s:Z.boss-350,n:'天空艦',lead:200}],areas:[['雲海',0],['雲の谷',Z.vale],['雷雲',Z.storm],['急上昇',Z.climb],['夕日の雲海',Z.gold],['天空艦',Z.boss]],titleAt:[1900,5200],
 stops:{arc:[.06,.25,1,0,.05]},
 reset(f){const s=f.s;f.g_={z:spark0(),r:rng(51+(s|0)),sh:null,si:0,pi:0,hi:0,show:0};const g=f.g_;g.z.nc=f.charges;while(SHADE[g.si]&&SHADE[g.si][0]<s+50)g.si++;while(POLES[g.pi]&&POLES[g.pi][0]<s+100)g.pi++;while(HELP[g.hi]<s+700)g.hi++},
 tick(f,dt){const g=f.g_,play=f.phase==='play';guards(f);sparkStep(f,dt);
  // 雷の柱: 今いる所と、逃げた先のどちらかへ
  while(POLES[g.pi]&&f.s>POLES[g.pi][0]-f.vs*1.05){const[,n]=POLES[g.pi++];if(play)for(let i=0;i<n;i++)f.Q.push({t:i*.55,f:()=>f.phase==='play'&&pole(f,clamp(f.l+f.vl*.5+(g.r()-.5)*7,-42,42))})}
  if(f.s>HELP[g.hi]-600){const s=HELP[g.hi++],l=clamp(f.l,-20,20);if(play&&f.shield<=2)f.O.push({id:f.id++,s,p:f.P(s,l,0),f:f.dir(s),r:9,n:0,kd:f.kind('S'),t:0})}
  // 影の艦
  if(SHADE[g.si]&&f.s>SHADE[g.si][0]){const[,l]=SHADE[g.si++];g.show=f.t;g.sl=l;const p=f.P(f.s+330,l,46);f.emit('reveal',{p,l,i:g.si});if(play)f.Q.push({t:SHOT,f:()=>{if(f.phase!=='play')return;const q=f.P(f.s+300,l*.8,30);f.fan(q,1.75,g.si>2?5:3,g.si>2?26:14,0);f.emit('gunfire',{p:q,i:0})}})}
  if(!f.X&&!g.bs&&f.s>Z.boss-40&&play){g.bs=1;g.sh=ship0(f);bossStep(f,0,true)}else if(f.X){shipStep(f,dt);bossStep(f,dt)}
  f.gk=1},
 late(f,dt){sparkLate(f,dt)},blow(f,p){blow(f,p)},laser(f,L,at,dt){laser(f,L,at,dt)},rod(f,e){rodHit(f,e)},
 // 時間切れ: 艦が雲へ逃げる
 end(f){if(f.X&&f.phase==='play'&&f.X.act!=='die'){f.why='時間切れ';f.shield=0;f.emit('flee',{})}},
 heat(f){const s=f.s,b=s<2600?.06+.30*s/2600:s<5600?.46:s<10300?.60:s<15000?.42:s<17500?.46:.62;return b*(f.g_.z.in?.55:1)},
 camp:f=>lerp(.12,.30,sat(f.s/Z.boss)),
 // 検査用の自動の手。腕前に応じて、溜まっていなければ雲へ寄り、盾の編隊・針には帯電した一撃を取っておく。GIM=0 では使わない
 bot(b,f,dt,O){if(globalThis.process?.env?.GIM==='0')return O;const z=f.g_.z,k=b.k,sk=k.av||0;
  if((b.sq=(b.sq||0)-dt)<=0){b.sq=5;b.use=b.r()<(f.X&&f.X.ward>.5?.62+.38*sk:.30+.68*sk)}
  // 雷の柱: 気づいたら、近い側の広い方へ離れる
  for(const p of z.poles){if(p.t>=p.T||b.sn.has(p))continue;if(p.t<k.rt*.6)continue;b.sn.add(p);if(b.r()<.35+.62*sk&&Math.abs(f.l-p.l)<p.w+4){const L=f.lim(),sd=p.l>L[1]*.45?-1:p.l<-L[0]*.45?1:(f.l-p.l||b.r()-.5)>0?1:-1,q=p.l+sd*(p.w+9);b.av=p.T-p.t+.12;b.pd=b.av;b.ax=clamp(q/(q>0?L[1]:L[0])/1.2,-.95,.95);b.ay=clamp(f.h/30,-.6,.6)}}
  if((b.pd=(b.pd||0)-dt)>0)return O;
  const over=z.e>=1,ready=z.e>=Q.on;
  if(ready&&b.g&&f.cg&&(b.near>=2||b.g.sh||b.g.own)&&b.r()<(over?1:.3+.7*sk)*dt*9){b.sh=.1;O.fire=false}
  if(b.av>0||!b.use||f.X&&f.X.act==='sec'&&f.X.ward<.5)return O;const want=!ready,leave=z.e>.88&&z.in;if(!want&&!leave)return O;
  if((b.cq=(b.cq||0)-dt)<=0){b.cq=.18+k.th*.5;b.cp=null;const L=f.lim(),s=f.s+f.vs*.4;let m=1e9;for(let i=0;i<9;i++)for(let j=0;j<4;j++){const l=lerp(-L[0],L[1],(i+.5)/9),v=lerp(-L[2],L[3],(j+.5)/4),d=dens(f.C,f.P(s,l,v));if(want?d<.35:d>.1)continue;const q=Math.abs(l-f.l)+Math.abs(v-f.h)*1.2;if(q<m){m=q;b.cp=[l,v]}}}
  if(b.cp){const L=f.lim(),[l,v]=b.cp;b.av=.12;b.ax=clamp(l/(l>0?L[1]:L[0])/1.2,-.95,.95);b.ay=clamp(v/(v>0?L[3]:L[2])/1.25,-.95,.95)}return O}};
