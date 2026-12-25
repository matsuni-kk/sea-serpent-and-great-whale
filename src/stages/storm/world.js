// 嵐の海: 大波と艦隊。波の谷では艦の弾が届かず、山に乗った数秒だけ撃ち合える
import{makeCourse,trackField}from'../track.js';import{waves,flow,height}from'./wave.js';import{sat,add,sub,mul,mad,norm,damp,qlook}from'../../math.js';
import{BASE,SEG,AREAS,WAVES,TEMPO,DECK,SPD,RINGS,SHIPS,GAP,SPOUTS}from'./road.js';import{fleet,think,sunk,resume}from'./fleet.js';import{step,cover,block,blow,laser,spouts,orb}from'./gimmick.js';import{bot}from'./bot.js';import{UNITS as MOB,think as mobThink,killed as mobDown}from'./mobs.js';import{bossIn,boss,bkilled,csm,ring,hull,newHull,lobs,U0,AR}from'./boss.js';
export{BASE};
const n16=(C,v)=>Array.from({length:Math.ceil(C.L/16)+1},()=>v.slice());
// 何度も被弾している人。下手の平均(9600mで3.4回、14000mで5.3回)より3回以上多い時だけ、回復を早め、撃って来る数を減らす
const weak=f=>f.took>f.s/2500+3;
export default{id:'storm',low:-1e9,course:()=>makeCourse(SEG,BASE),field:C=>trackField(C,{reach:200,out:300,g:()=>300,map:false,vox:false}),layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),
 corr:C=>n16(C,[0,0,1]),range:C=>n16(C,[34,34,29,34]),
 road:{WAVES,MINES:[],DECK,RINGS,SPD,TEMPO},swarm:['gull'],
 units:{gull:{hp:2,rad:8,pt:100},jet:{hp:8,rad:7,pt:200},skiff:{hp:9,rad:8,pt:250},sam:{hp:1.6,rad:6,pt:80},ddg:{hp:88,rad:27,pt:3000},cru:{hp:190,rad:38,pt:6000},tur:{hp:20,rad:8,pt:500},eye:{hp:150,rad:14,pt:1000},btur:{hp:46,rad:12,pt:500},...MOB},K:{AR},
 think:{...think,...mobThink,orb,csm},cps:[{s:0},{s:9300,n:'竜巻の海',lead:200},{s:18960,n:'巨大空母',lead:200}],areas:AREAS,titleAt:[4600,7400],ringY:BASE,ringLim:[40,40,29,40],
 reset(f,from){const mr=from===2?(f.g_?.mr||0)+1:0,G=waves();G.t=f.s/145;flow(G,0);const g=f.g_={G,W0:G.W,D0:G.D,S:[],si:0,T:[],ti:0,walls:[],foam:[],gap:0,nar:0,lkT:0,hid:0,nw:0,sv:0,vx:0,pull:0,bd:1e9,mr,far:null,U:0};while(g.si<SHIPS.length&&SHIPS[g.si][0]<f.s-60)g.si++;while(g.ti<SPOUTS.length&&SPOUTS[g.ti][0]<f.s-50)g.ti++;f.ex=[0,0];f.kv=0;resume(f);
  // 空の敵は、いつも波面より上を飛ぶ
  const R=Object.getPrototypeOf(f).rel;f.rel=function(ds,l,v){const p=R.call(this,ds,l,v),y=height(p[0],p[2],this.g_.G)+9,o=p[1];if(o<y+8){const k=(y+8-o)/16;p[1]=k>=1?y:o+k*k*8;if(this.rc)this.rc[2]+=p[1]-o}return p}},
 // 低く飛ぶほど視点も水面へ寄せる。前の波がそびえて見え、波の陰に入った事が分かる
 view(f,asp){if(f.mode==='ring')return ringView(f,asp);const kl=1-Math.min(.40,.215*asp),lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/1.7)):0,h=f.h,p=f.P(f.s-24-9*lk,f.l*kl,0),l=f.P(f.s+105,f.l*kl*.62+f.cx*7,0);p[1]=Math.max(BASE+h*(h<0?.93:.74)+5.2,(f.g_?.cy??0));l[1]=BASE+(h<0?h*.62:h*.5)+4.5+f.cy*4+lk*f.lR*1.6;return{p,q:qlook(norm(sub(l,p)),f.roll*.13),fov:1.0}},
 tick(f,dt){const g=f.g_;g.W0=g.G.W;g.D0=g.G.D;g.U=f.mode==='ring'?damp(Math.max(g.U,f.v||0),U0,1.6,dt):0;g.vx=-g.U;flow(g.G,dt,g.U);
  if(f.mode==='ring'){lobs(f,dt);ringTick(f,dt);step(f,dt);ring(f,dt);boss(f,dt);return}
  if(!f.X&&f.s>17600){g.far||=newHull(f);g.far.T+=dt;hull(f,g.far,dt)}
  let y=-1e9;for(const d of[0,20,45,75,110]){const p=f.P(f.s+d,f.l,0);y=Math.max(y,height(p[0],p[2],g.G)+5.5-d*.36)}if(f.p[1]<y){f.h+=y-f.p[1];f.place_()}
  {const p=f.P(f.s-24,f.l*.62,0);let c=-1e9;for(const d of[0,14,30])c=Math.max(c,height(p[0]+d,p[2],g.G)+4.4-d*.12);g.cy=g.cy===undefined?c:c>g.cy?damp(g.cy,c,14,dt):damp(g.cy,c,3,dt)}
  step(f,dt);spouts(f,dt);fleet(f,dt);boss(f,dt)},
 cover,block,blow,laser,killed(f,e,V){if(e.S)sunk(f,e,V);else if(e.own)bkilled(f,e);else mobDown(f,e,V);/* 盾が残り2以下の時だけ、倒した敵が回復を落とす。間は、前半は9秒、艦の谷間から先は13秒あける */const g=f.g_;if((f.mode==='rail'||f.X?.ez>.5)&&f.shield<=2&&f.phase==='play'&&e.k!=='sam'&&f.t-(g.aidT??-99)>(f.mode!=='rail'?14:weak(f)?6:f.s<14000?9:13)){g.aidT=f.t;f.drop(e,'S')}},bot,
 /* 盾が残り2以下の間は、撃って来る数を3分の1にする */heat:f=>f.mode!=='rail'?1:f.X?.7:(f.shield<=2?.35:1)*(weak(f)?.7:1)*(f.s<4300?.10+.35*(f.s/4300)**1.4:f.s<9600?.28:f.s<14000?.46:f.s<18500?.8:.4),camp:f=>f.s<4300?.12:f.s<9600?.28:.4,
 heatK:f=>{const g=f.g_;return Math.min(.5,(g.S.some(S=>S.sv!==null)?.25:0)+f.E.filter(e=>e.k==='sam').length*.08+g.pull*.3)},
 end(f){bossIn(f)}};
// 円形戦: 大波が後ろから来たら機体を持ち上げる。視点も水に潜らない
function ringTick(f,dt){const g=f.g_;let y=-1e9;for(const d of[0,14,34,60])y=Math.max(y,height(f.p[0]+d,f.p[2],g.G)+5.5-d*.30);if(f.p[1]<y){f.h+=y-f.p[1];f.place_()}f.kv=damp(f.kv||0,0,2.2,dt);f.ex=[0,f.kv];const c0=mad(add(f.o,mul(f.rt,f.l*.62)),f.f,-26);let c=-1e9;for(const d of[0,16,40])c=Math.max(c,height(c0[0]+d,c0[2],g.G)+4.6-d*.2);g.cy=g.cy===undefined?c:c>g.cy?damp(g.cy,c,12,dt):damp(g.cy,c,3,dt)}
function ringView(f,asp){const g=f.g_,X=f.X,lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/1.7)):0,kl=1-Math.min(.42,.225*asp),h=f.h,p=add(mad(add(f.o,mul(f.rt,f.l*kl)),f.f,-25-9*lk),[0,h*(h<0?.90:.70)+6.4,0]);p[1]=Math.max(p[1],g.cy??0);const lf=X?.lf||0,t=[f.AC[0]-(X?.act==='in'?0:16),52+lf*10+lk*f.lR*3+f.cy*5,f.AC[2]];return{p,q:qlook(norm(sub(mad(t,f.rt,f.cx*16),p)),f.roll*.10),fov:1.0}}
