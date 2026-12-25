// 氷: 氷河と鏡の城。磨かれた青い氷で弾を跳ね返し、盾の裏へ当てる。航路=plan.js 地形=terrain.js 並び=road.js 敵=foes.js 跳ね返り=bounce.js 雪崩=slope.js ボス=castle.js
import{course,RY,Z0,NAMES,FACES}from'./plan.js';import{field}from'./terrain.js';import{MAP}from'./mapbox.js';import{SPD,WAVES,TEMPO,DECK,RINGS}from'./road.js';import{think,rays,ray}from'./foes.js';import*as Mo from'./mobs.js';import*as Sl from'./slope.js';import{block,laser,wrap,look}from'./bounce.js';import{castleIn,boss,mirror}from'./castle.js';import{bot}from'./bot.js';import{lerp,sat}from'../../math.js';
export default{id:'ice',low:-1e9,course,field:C=>Object.assign(field(C),{map:MAP}),layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),ringY:RY,ringLim:[32,32,20,30],
 road:{WAVES,MINES:[],DECK,RINGS,SPD,TEMPO},swarm:['mite','seal'],
 units:{...Mo.UNITS,mite:{hp:2,rad:8.5,pt:100},skua:{hp:7,rad:7,pt:200},aegis:{hp:11,rad:9,pt:500},prism:{hp:13,rad:8,pt:400},crawl:{hp:9,rad:8,pt:250},hull:{hp:150,rad:24,pt:3000},lip:{hp:3,rad:20,pt:50},mirror:{hp:60,rad:20,pt:1000},heart:{hp:1000,rad:17,pt:0}},
 think:{...think,...Mo.think},cps:[{s:0},{s:8000,n:'雪崩の斜面',lead:240},{s:Z0[5]-420,n:'鏡の城',lead:200}],areas:NAMES.map((n,i)=>[n,Z0[i]]),
 stops:{back:[.045,.16,1,.7,3],glass:[.07,.12,2,.7,3]},mirror,
 reset(f,from,title){f.g_={bn:0,bk:0,av:[],li:0,pv:null,lz:null,demo:f.s>700||title?2:0,ad:f.s>8300?2:0};wrap(f);while(f.g_.li<Sl.LIPS.length&&Sl.LIPS[f.g_.li]<f.s+90)f.g_.li++;Sl.place(f)},
 spawn(f){if(f.mode==='rail'&&!f.X)Sl.place(f);
  // 最初の1回: 敵の光が青い氷で折れ、盾の機械の背中に当たって壊れる所を、安全に見せる
  const G=f.g_;if(G.demo===0&&f.s>640){G.demo=1;const d=f.unit('aegis',{m:'guard',i:0,n:1,sd:1,dumb:1,ds0:182,T:20,demo:1,on:false}),p=f.unit('prism',{m:'bend',i:0,n:1,sd:-1,T:7.4,demo:1,on:false});p.gn=99;G.dm=[d,p]}
  if(G.demo===1){const[d,p]=G.dm;if(p.gone||d.gone){G.demo=2;p.on=d.on=true}else if(p.t>3.5&&!p.ray&&f.s>FACES[0].s0-20&&d.rc&&p.rc){ray(f,p,{T:1.1,on:.35,safe:1});const r=p.ray,q=d.rc;const W=f.C.main.w[Math.min(f.C.main.N-1,(f.s+190)/8|0)],u=(W-p.rc[1])/((2*W-q[1])-p.rc[1]);r.c=[lerp(p.rc[0],q[0],u),W,lerp(p.rc[2],q[2],u)];r.to=()=>d.p;r.hit=()=>{p.on=d.on=true;f.damage(d,99,null,d.p,9);f.emit('bback',{p:d.p.slice(),env:1})};G.demo=2}}
  // 最初の雪崩も、勝手に落ちて砲台を飲み込む
  if(G.ad===0&&f.s>8360){G.ad=1;for(const e of f.E)if(e.k==='lip'&&!e.gone){e.gone=1;G.ad=2;Sl.start(f,e.s-90,1)}}},
 tick(f,dt){rays(f,dt);Sl.step(f,dt);look(f);boss(f,dt)},
 late(f){for(const e of f.E)if(e.k==='hull')e.heavy=1},
 killed(f,e,V,k){Mo.killed(f,e,V);if(e.k==='lip')Sl.start(f,e.s);if(V?.bn&&!e.own){f.score+=300;f.gain(.03);f.emit('bback',{p:e.p.slice(),e});if(e.k==='aegis'){f.g_.bw=(f.g_.bw||0)+1;f.stop(.045,.16,'back')}}},
 block,laser(f,z,at,dt){laser(f,z,at,dt)},end(f){castleIn(f)},bot,
 heat:f=>f.mode!=='rail'?1:f.s<3600?.08+.36*(f.s/3600)**1.4:f.s<8100?.40:f.s<11700?.46:f.s<16500?.52:.66,camp:f=>f.s<3600?.10:f.s<11700?.20:.32,
 heatK:f=>{let n=0;for(const e of f.E)if(e.ray&&!e.ray.safe)n++;if(f.X?.pl)for(const e of f.X.pl)if(e.ray)n++;return Math.min(.5,n*.2+(f.g_.av.length?.1:0))}};
