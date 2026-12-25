// 砂漠: 石柱と巨像。ひびを撃った柱が反対側へ倒れ、敵を潰し、次の柱も倒して行く
import{course,field}from'./terrain.js';import{RY,WAVES,TEMPO,DECK,SPD,RINGS,AREAS}from'./plan.js';import{build,start,step,stopShot,stopFoe,killed}from'./pillars.js';import{think,apart}from'./foes.js';import*as MB from'./mobs.js';import{bossIn,boss,view}from'./boss.js';import{bot}from'./bot.js';
let CT=null;const tab=C=>CT||(CT=(()=>{const F=field(C);return{F,T:build(C,F),g:(x,z)=>F.height(x,z)}})());
export default{id:'desert',low:-1e9,course,field,pillars:tab,layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),ringY:RY,ringLim:[28,28,24,40],
 corr:C=>Array.from({length:Math.ceil(C.L/16)},()=>[0,0,1]),range:C=>Array.from({length:Math.ceil(C.L/16)},()=>[27,27,17,30]),
 road:{WAVES,MINES:[],DECK,RINGS,SPD,TEMPO},swarm:['scarab'],
 units:{scarab:{hp:2,rad:8,pt:100},falcon:{hp:8,rad:7.5,pt:200},bull:{hp:52,rad:12,pt:600},burrow:{hp:14,rad:10,pt:500},barge:{hp:200,rad:26,pt:3000},post:{hp:8,rad:9.5,pt:50},shin:{hp:460,rad:19,pt:800},core:{hp:600,rad:17,pt:1000},stone:{hp:5,rad:8,pt:150},...MB.UNITS},
 think:{...think,...MB.think},cps:[{s:0},{s:10240,n:'砂嵐',lead:300},{s:19700-16,n:'巨像',lead:200}],areas:AREAS,
 stops:{pfall:[.055,.14,1,.8,3],trip:[.105,.08,3,.78,3]},
 reset(f,from){const T=tab(f.C);f.mr=from===2?(f.mr||0)+1:0;f.d_={};start(f,T.T,T.g)},
 tick(f,dt){step(f,dt);boss(f,dt);
  // 神殿で盾が尽きかけた人へ、目の前に回復を流す(2か所まで)。被弾の少ない人には出ない
  if(f.mode==='rail'&&f.phase==='play'&&f.took>=8&&f.shield<=5){const n=f.d_.aid||0,at=[13700,15300,17600][n];if(f.s>at){f.d_.aid=n+1;if(f.s<19000)f.drop({rc:[150,f.l*.7,f.h*.7]},'S')}}},
 late(f){for(const e of f.E)if(e.k==='barge')e.heavy=1;apart(f);MB.late(f)},
 cover:stopFoe,block:stopShot,
 killed(f,e,V,k){if(MB.UNITS[e.k])MB.killed(f,e);else if(e.k==='post'){if(V)V.kills--;f.kills--;e.V_=V;killed(f,e)}else if(e.k==='shin'||e.k==='core')f.X?.down?.(f,e,V,k)},
 end(f){bossIn(f)},bot,view,
 heat:f=>f.mode!=='rail'?1:f.s<3500?.10+.42*(f.s/3500)**1.4:f.s<6900?.47:f.s<10300?.52:f.s<13300?.42:f.s<16800?.39:.66,
 camp:f=>f.s<3500?.12:f.s<10300?.25:.40,
 heatK:f=>Math.min(.4,f.d_.act.length*.10+f.E.filter(e=>e.k==='burrow'&&e.wu>0).length*.10)};
