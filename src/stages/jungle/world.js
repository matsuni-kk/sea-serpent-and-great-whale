// 密林「巨木と延焼」の計算部。航路と地形=plan.js 風と火=fire.js 敵=foes.js ボス=roots.js 自動の手=skill.js
// 核: 蔓と綿毛の房に火をつけると、風下へ燃え広がる。風上から点ければ隠れた敵だけが焼け、読み違えると炎と煙が自分へ来る
import{course,field,Z0,NAMES,RY,AR,AD,HOL,FALL,slot,zone}from'./plan.js';import*as Fi from'./fire.js';import{think,place,stag}from'./foes.js';import*as Ro from'./roots.js';import{hand}from'./skill.js';import*as Mb from'./mobs.js';import{add,sub,mul,mad,dot,norm,cross,dist,sat,smooth,mix3,qlook}from'../../math.js';
const[,B1,B2,B3,B4,B5,B6]=Z0;
const HUSH=[[B4+60,B4+520],[B6-520,B6+900]];
// 緩急 [山の始まり, 山の終わり, 谷の秒]。谷は、綿毛の谷が開ける所・洞を抜けて林冠が開ける所・滝の上へ出る所
const TEMPO=[[2300,3080,4.5],[B2+60,HOL[1]-60,5],[B3+2300,B4-60,5],[B5+1200,B5+2700,4.5]];
const DECK={朝霧の森:[['seed',6,'glide'],['beetle',3,'head'],['seed',7,'chain']],綿毛の谷:[['seed',8,'glide'],['hornet',7,'hive'],['seed',7,'ring']],巨木の洞:[['seed',6,'chain'],['seed',6,'ring']],林冠:[['beetle',4,'dive'],['seed',9,'glide'],['beetle',4,'pass']],滝の裏:[['seed',7,'rise'],['beetle',3,'over']],根の谷:[['hornet',7,'hive'],['seed',9,'glide'],['beetle',4,'dive']]};
export default{id:'jungle',low:-1e9,course,field,layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),wide:[38,38,20,24],
 K:{AR,AD,LX:0},ringY:RY,ringLim:[30,30,24,28],swarm:['seed'],titleAt:[700,3000],areas:NAMES.map((n,i)=>[n,Z0[i]]),
 cps:[{s:0},{s:HOL[0]-260,n:'巨木の洞',lead:200},{s:B6-560,n:'根の機械',lead:200}],
 units:{seed:{hp:2,rad:8,pt:100},beetle:{hp:8,rad:7,pt:200},weave:{hp:6,rad:9,pt:250},stag:{hp:170,rad:22,pt:3000},core:{hp:2030,rad:15,pt:0},eye:{hp:80,rad:12,pt:0},...Mb.UNITS},
 stops:{topple:[.14,.10,3,.9,4]},
 road:{SPD:[[0,136],[B1,150],[B2+40,124],[HOL[0]+60,112],[HOL[1]-120,150],[B3+300,164],[B4+200,158],[FALL[0]-100,142],[B5,148],[B6-500,126]],
  WAVES:[[330,'seed',6,'glide',1],[820,'seed',7,'glide',1],[1120,'beetle',3,'head',1],[1620,'hornet',9,'hive',1,'P'],[2340,'trap',3,'snap',-1],[2560,'seed',8,'glide',1],[3080,'beetle',3,'over',1],
   [B1+260,'seed',8,'glide',1],[B1+620,'beetle',3,'hunt',1,'A'],[B1+1420,'seed',9,'ring',1,'B'],[B1+1700,'mantis',1,'duel',-1,'B'],[B1+2140,'beetle',4,'dive',1],[B1+2860,'beetle',4,'over',-1,'P'],[B1+3060,'seed',9,'glide',1],
   [HOL[0]+300,'seed',7,'chain',1,'B'],[HOL[0]+720,'beetle',3,'head',-1],
   [B3+780,'seed',9,'glide',1],[B3+960,'trap',4,'snap',1],[B3+1500,'stag',1,'heavy',1,'B'],[B3+2240,'hornet',10,'hive',-1],[B3+2560,'mantis',1,'duel',-1,'B'],[B3+3080,'beetle',5,'head',1,'B'],
   [B4+760,'seed',9,'rise',1],[B4+1080,'beetle',4,'over',1,'B'],[B4+1330,'seed',7,'chain',1],[B4+1560,'beetle',4,'head',-1],[B4+2050,'seed',9,'chain',-1,'B'],[B4+2420,'beetle',3,'hunt',-1,'A'],
   [B5+300,'trap',4,'snap',1],[B5+640,'hornet',10,'hive',1],[B5+1120,'beetle',5,'over',-1,'B'],[B5+1520,'mantis',2,'duel',-1,'B'],[B5+2080,'stag',1,'heavy',-1,'B'],[B5+2320,'beetle',4,'dive',1],[B5+2700,'seed',10,'cross',1]],
  MINES:[],DECK,TEMPO,
  /* 回復は、上手いほど余る「輪3つで1」を減らし、誰でも通る真ん中の回復へ寄せる。置くのは、山場が終わった直後 */
  RINGS:[[230,0,0],[2700,-.5,.2],[B1+140,.5,.2],[HOL[0]+20,0,0,'S'],[HOL[0]+580,.4,-.4],[B3+280,.2,.3],[B3+1240,-.1,.1,'S'],[B3+2860,0,.1,'S'],[B4+70,0,0,'S'],[B4+900,.4,.2],[FALL[0]+240,-.6,0],[FALL[0]+320,-.4,-.2],[B4+2300,.5,.3],[B5+960,0,.1,'S'],[B5+2200,.3,.5],[B6-850,0,.1,'S'],[B6-620,0,.1,'S']]},
 think:{...think,...Mb.think},late:Mb.late,
 reset(f,from,title){const L=Fi.build(f);f.g_={F:Fi.fresh(L,f.s),demo:from>0||title?2:f.s>260?2:0,wet:0};const W=f.g_.F;W.gi=L.G.findIndex(g=>g.s>f.s+70);if(W.gi<0)W.gi=L.G.length;Ro.relink(L,new Set());for(const n of L.R)n.wet_=0;place(f)},
 spawn(f){if(f.mode!=='rail'||f.X)return;f.hold=HUSH.some(([a,b])=>f.s>a&&f.s<b);place(f)},
 tick(f,dt,I){const G=f.g_,W=G.F;Fi.wind(f,dt);Fi.steer(f);
  // 見せる場面: 燃えた枝が風上の端へ落ち、火が風下へ走って、隠れた機械が焼ける。自分では何もしなくてよい
  if(G.demo===0&&f.s>150){G.demo=1;G.dT=.75;const g=W.L.G[0].A;G.dn=g.reduce((a,b)=>b.l<a.l&&b.k===0?b:a,g[4]);f.emit('ember',{p:G.dn.p,T:.75})}if(G.demo===1&&(G.dT-=dt)<=0){G.demo=2;if(W.t0[G.dn.i]<0)Fi.ignite(f,G.dn,f.vol(),0,'demo')}
  Fi.step(f,dt);stag(f,dt);
  // 煙の中では狙いが付きにくく、ビームも溜まらない
  f.gk=W.smk>.35?.25:1;for(const e of f.E)if(!e.own&&e.k!=='weave'){if(e.hid!==2)e.hr=e.hid?1:0;e.hid=W.smk>.55&&e.rc&&e.rc[0]>130?2:e.hr}
  // 滝の裏: 水しぶきが横から押す
  const wf=smooth(FALL[0]-60,FALL[0]+120,f.s)*(1-smooth(FALL[1]-100,FALL[1]+40,f.s));f.ex=[7*wf*Math.sin(f.t*1.1),-3*wf];
  if(f.X)Ro.tick(f,dt);uni(f)},
 killed:Mb.killed,block(f,b){if(Fi.touch(f,b))return true;return f.X?Ro.hitBody(f,b):false},
 blow(f,p,r,why,V){if(why===2)Fi.blow(f,p,r,V);if(why===2&&r>36)for(const e of f.E)if(e.k==='stag'&&dist(e.p,p)<r+14)(e.fb||=new Set()).add('c')},laser(f,z,at){Fi.beam(f,z,at)},
 heat(f){const s=f.s;return f.mode==='ring'?.85:s<B1?.08+.18*s/B1:s<B2?.28:s<B3?.10:s<B4?.24:s<B5?.28:.22},camp:()=>.3,
 bot:hand,
 // 円の戦いの視点: 根の機械を中央に見る。倒れた時は少し下を見る
 view(f,asp){if(f.mode==='rail')return null;const X=f.X,lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/1.7)):0,kl=1-Math.min(.42,.225*asp),p=add(add(mad(f.o,f.f,-25-9*lk),mul(f.rt,f.l*kl)),[0,7+f.h*.66,0]),t=[f.C.AC[0],RY-16*(X?.tilt||0),f.C.AC[2]];return{p,q:qlook(norm(sub(add(add(t,mul(f.rt,f.cx*14)),[0,lk*f.lR*3,0]),p)),f.roll*.10),fov:1.0}},
 end(f){Ro.enter(f)}};
// 共通のシェーダー(霧・光)へ渡す値。F.cave[0..7] の xyz
// 0=風の向き 1=(葉の裏返り, 煙, 区間の道のり) 2=(ボスの傾き, 炉の開き, 広間の風の回り) 3=広間の中心 4〜7=look.js が場面の光と霧を入れる
function uni(f){const q=f.C.lines[2],W=f.g_.F,X=f.X,set=(i,a,b,c)=>{const k=slot(i);q.x[k]=a;q.y[k]=b;q.z[k]=c};if(!q)return;set(0,...(W.w||[1,0,0]));set(1,W.flip,W.smk,f.mode==='ring'?Z0[6]+500:f.s);set(2,X?.tilt||0,X?.op||0,W.ring?W.rs:0);set(3,...f.C.AC)}
