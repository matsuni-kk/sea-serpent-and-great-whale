// 月面: 砂塵と巨砲。壊した物が減速せずに並んで飛び、盾にも弾にもなる
import{course,field,RY}from'./terrain.js';import{SRC,PODS,WAVES,TEMPO,DECK,SPD}from'./road.js';import{step,cover,block,laser,blow,ward}from'./debris.js';import{think,place,zones,rails,killed,KIND}from'./gimmick.js';import{bossIn,boss,approach}from'./boss.js';import{bot}from'./bot.js';import*as MB from'./mobs.js';
const CPS=[{s:0},{s:11760,n:'永久影',lead:300},{s:19880,n:'巨砲',lead:200}];
export default{id:'moon',low:-1e9,course,field,layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),ringY:RY,ringLim:[26,26,20,32],
 corr:C=>Array.from({length:Math.ceil(C.L/16)},()=>[0,0,1]),
 road:{WAVES,MINES:[],DECK,RINGS:[[330,-.3,.2],[400,0,.35],[470,.3,.2],[3300,.4,.1],[3380,.1,.3],[7250,-.3,.2],[7330,0,.3],[11050,.3,.2],[15650,-.4,.1],[15740,0,.25],[15830,.4,.1]],SPD,TEMPO},
 swarm:['hopper','skip'],
 units:{...MB.UNITS,hopper:{hp:2,rad:8.5,pt:100},gunner:{hp:8,rad:7,pt:200},mule:{hp:13,rad:11,pt:400},dozer:{hp:46,rad:13,pt:600},crawler:{hp:200,rad:26,pt:3000},lamp:{hp:24,rad:9,pt:400},stone:{hp:4.4,rad:7,pt:150},pod:{hp:7,rad:8,pt:200},armor:{hp:130,rad:16,pt:1000},muzzle:{hp:560,rad:15,pt:1000},crate:{hp:KIND.crate.hp,rad:KIND.crate.rad,pt:80},tower:{hp:KIND.tower.hp,rad:KIND.tower.rad,pt:120},boul:{hp:KIND.boul.hp,rad:KIND.boul.rad,pt:120},silo:{hp:KIND.silo.hp,rad:KIND.silo.rad,pt:150}},
 think:{...think,...MB.think},cps:CPS,areas:[['前哨平原',0],['採掘場',3500],['射出レール',7400],['永久影',11800],['基地外縁',15900],['火口の縁',19800]],
 // 瓦礫を砲弾にした瞬間だけ、全体をごく短く止める(格1=余りがある時だけ)
 stops:{shell:[.045,.18,1,.8,3],back:[.050,.15,1,.8,3],guard:[.070,.12,2,.75,3]},
 reset(f,from){f.mr=from===2?(f.mr||0)+1:0;/* ボスから何度目か */f.g_={K:[],Z:[],ln:[0,0,0],i:0,n:0,rt:.6,ri:0,sv:0,sc:0};while(f.g_.i<SRC.length&&SRC[f.g_.i][0]<f.s+120)f.g_.i++},
 spawn(f){if(f.mode==='rail')place(f)},
 tick(f,dt){rails(f,dt);step(f,dt);zones(f,dt);ward(f,dt);approach(f);boss(f,dt)},
 late(f){for(const e of f.E)if((e.k==='dozer'||e.k==='crawler')&&!e.heavy)e.heavy=1},
 cover,block,blow,killed(f,e,V,k){killed(f,e,V,k);MB.killed(f,e)},
 laser(f,z,at,dt){laser(f,z,at,dt)},
 end(f){bossIn(f)},bot,
 heat:f=>f.mode!=='rail'?1:f.s<3500?.10+.45*(f.s/3500)**1.4:f.s<7400?.66:f.s<11800?.55:f.s<15900?.8:1,
 camp:f=>f.s<3500?.12:f.s<11800?.25:.42,
 // 緩急の計測に足す分(弾ではない危険)
 heatK:f=>{const G=f.g_;return Math.min(.5,G.Z.length*.16+(Math.max(...G.ln)>0?.14:0)+f.E.filter(e=>e.k==='stone').length*.12)}};
