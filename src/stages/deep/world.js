// 海の中「水圧と門番」の計算部。航路と岩=plan.js 核の水圧=pressure.js 敵と危険=foes.js ボス=keeper.js 自動の手=bot.js
import{course,field,Z0,NAMES,RY,AR,AD}from'./plan.js';import{press,depth}from'./pressure.js';import{think,demo,demoIn,vents}from'./foes.js';import*as Kp from'./keeper.js';import{hand}from'./bot.js';
import{sat,norm,add,mad,mul,qlook}from'../../math.js';
const[,CITY,GRAVE,VENT,TRENCH,END]=Z0;
const WAVES=[[980,'fish',12,'shU',1],[1560,'sub',1,'subD',1],[2120,'skate',4,'cross',1,'P'],
 [2700,'fish',12,'shU',-1],[2790,'sub',1,'subD',-1],[3330,'skate',3,'pass',1],
 [4240,'skate',4,'dive',1],[4640,'fish',13,'shU',1],[4760,'sub',1,'subD',-1],[5480,'skate',3,'hunt',1,'A'],[5960,'sub',1,'subU',1],[6040,'fish',13,'shD',-1],
 [6600,'fish',13,'shD',1],[6720,'sub',1,'subU',-1],[7330,'skate',4,'over',1],[7560,'sub',2,'subU',1],[7900,'fish',14,'shD',-1],[8320,'skate',4,'pass',-1,'B'],
 [9640,'skate',3,'head',1],[10160,'sub',2,'subU',1,'S'],[10820,'fish',14,'shD',-1],[11420,'skate',4,'cross',1,'P'],
 [12420,'fish',14,'shU',1],[12960,'skate',4,'over',1],[13480,'sub',1,'subD',1],[13560,'fish',14,'shU',-1],[14260,'skate',5,'pass',1],[14700,'fish',15,'shD',1],[14800,'sub',1,'subU',-1],[15500,'skate',4,'dive',-1,'B'],
 [16980,'sub',2,'subU',1],[17480,'fish',15,'shD',-1],[17600,'sub',1,'subU',1],[18160,'skate',4,'head',1],[18460,'fish',15,'shU',1],[18560,'sub',2,'subD',-1]];
const TEMPO=[[2680,3500,4.5],[6560,8500,5],[13460,15700,5],[17440,18980,5]];
const DECK={[NAMES[0]]:[['fish',10,'shU'],['skate',3,'cross']],[NAMES[1]]:[['skate',4,'pass'],['sub',1,'subU'],['fish',12,'shD']],[NAMES[3]]:[['skate',4,'cross'],['sub',1,'subD'],['fish',12,'shU']],[NAMES[4]]:[['sub',1,'subU'],['fish',12,'shD'],['skate',4,'pass']]};
// 爆雷 [道のり, 数]
const DCS=[[3050,4],[5250,5],[7050,5],[8050,6],[10550,5],[11700,4]];
export default{id:'deep',low:-1e9,course,field,layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),wide:[44,44,28,28],corr:C=>Array.from({length:Math.ceil(C.L/16)},()=>[0,0,1]),
 K:{AR,AD,LX:0},ringY:RY,ringLim:[30,30,30,32],swarm:['fish'],titleAt:[4300,6100],areas:NAMES.map((n,i)=>[n,Z0[i]]),
 cps:[{s:0},{s:VENT-420,n:NAMES[3],lead:260},{s:END-620,n:'門番',lead:200}],
 units:{fish:{hp:3,rad:5.5,pt:100},skate:{hp:8,rad:7.5,pt:200},sub:{hp:64,rad:15,pt:1200},torp:{hp:1.6,rad:4.6,pt:60},dc:{hp:1.6,rad:5,pt:60},armj:{hp:54,rad:11,pt:0},core:{hp:660,rad:13,pt:0}},
 stops:{crush:[.12,.10,3,.85,4],deepkill:[.06,.14,1,.8,3]},
 road:{SPD:[[0,132],[CITY-200,150],[GRAVE-100,124],[VENT-100,156],[TRENCH,142],[END-700,122]],WAVES,MINES:[],DECK,TEMPO,
  RINGS:[[250,0,.15],[1240,.3,.4],[1310,.4,-.2],[2000,-.3,-.5],[3820,0,.6],[3900,.2,.2],[3980,.3,-.4],[5100,-.5,.4],[5180,-.3,-.3],[8900,0,.2,'S'],[9240,-.3,.5],[9330,0,0],[9420,.3,-.5],[12080,0,.2,'S'],[13000,.5,.3],[14340,0,.1,'S'],[16160,-.4,-.2],[16250,0,.2,'S'],[16340,.4,.5],[19300,0,.1,'B'],[19620,0,-.1,'S'],[19900,.3,.3],[20140,-.25,-.2]]},
 think,
 reset(f,from,title){press(f);f.g_={sh:{},D:null,demo:from>0||title,di:0};while(f.g_.di<DCS.length&&DCS[f.g_.di][0]<f.s+300)f.g_.di++},
 spawn(f){const G=f.g_;if(f.mode!=='rail')return;f.hold=f.s>8560&&f.s<9100;if(!G.demo&&f.s>300){G.demo=1;if(f.s<700)demoIn(f)}
  while(G.di<DCS.length&&DCS[G.di][0]<f.s+520){const[s,n]=DCS[G.di++];if(f.tp==='谷')continue;for(let i=0;i<n;i++){const g=f.lim(s);f.unit('dc',{m:'dc',s:s+i*46,l:((i*2.4+f.r())%2-1)*g[1]*.62,vf:9+f.r()*13})}f.emit('dcs',{n})}},
 tick(f,dt){demo(f,dt);vents(f);if(f.X)Kp.tick(f,dt)},
 block:(f,b)=>Kp.block(f,b),
 heat:f=>f.mode==='ring'?1:f.s<CITY?.16+.3*(f.s/CITY):f.s<GRAVE?.5:f.s<VENT?.4:f.s<TRENCH?.5:.42,camp:f=>f.s<CITY?.12:.35,
 heatK:f=>{const G=f.g_;let k=0;for(const e of f.E)k+=e.m==='torp'?.10:e.m==='dc'&&e.near?.06:0;for(const q in G.sh)if(G.sh[q].m==='warn'||G.sh[q].m==='dash')k+=.18;return Math.min(.5,k)},
 bot:hand,
 view(f,asp){if(f.mode==='rail')return null;const lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/1.7)):0,kl=1-Math.min(.42,.225*asp),p=add(add(mad(f.o,f.f,-25-9*lk),mul(f.rt,f.l*kl)),[0,9.5+f.h*.66,0]),C=f.C.AC,t=[C[0],RY+3,C[2]];return{p,q:qlook(norm(add(add(t,mul(f.rt,f.cx*14)),[-p[0],-p[1]+lk*f.lR*3,-p[2]])),f.roll*.10),fov:1.0}},
 end(f){Kp.enter(f)},depth};
