// 宇宙: 流星と旗艦。遊びの中身(描画なし)。配置と影の計算は plan.js、旗艦は flagship.js
// 核: 恒星の光。日なた=ビームが溜まる・狙われる / 影=溜まらない・狙われにくい・待ち伏せがいる。フレアの間は日なたが焼ける
import{trackField}from'../track.js';import{add,sub,mul,mad,norm,dist,clamp,lerp,sat,smooth,damp,rng,qlook}from'../../math.js';import{K}from'../../fight.js';
import{course,SUN,WR,BOSS,FLARE,SEC,rocks,rockDist,lit,litShip}from'./plan.js';import{UNITS,think as mobs,late,killed as mobKilled,perchAt}from'./mobs.js';import{ship0,shipStep,shipPose,bossStep,PASS0}from'./flagship.js';
// 日なた・影・灼けた光の溜まり方 / 予兆・焼射・灼けた光の秒 / 日なたにいて1被弾するまでの秒
export const Q={sun:2.2,shade:.35,glow:6.6,warn:3,burn:3.5,after:6,hurt:1.65};
const WAVES=[
 // 漂石帯: 撃つ・動くに慣れる → 1回目のフレアは巨岩の影が道ごと覆う(何もしなくても安全。日なたを飛ぶ敵だけが焼ける)
 [260,'drone',5,'cross',1],[800,'drone',6,'sky',-1],[1330,'drone',6,'chain',1,'P'],[1900,'lance',3,'head',1],[2330,'drone',5,'show',-1],[2480,'drone',5,'show',-1],
 // 帆の群れの初回(3800m)と、岩虫の初回(LURK の5500m)は、前後をあけてその敵だけを見せる
 [3800,'sail',7,'glide',-1],[4450,'lance',4,'dive',-1,'P'],[4800,'lance',3,'hunt',1,'A'],
 // 砕けた環: 影は片側だけ → 両側あるが片方は割れる
 [5850,'barge',1,'heavy',1,'B'],[7500,'drone',8,'ring',-1],[7850,'lance',4,'tail',1],[8250,'drone',7,'chain',-1,'S'],[8650,'lance',4,'pass',1,'P'],[9050,'drone',8,'sky',1],
 [10850,'drone',8,'over',-1],/* 盾持ちの初回 */[11300,'guard',1,'ward',1,'S'],
 // 流星群: 割った破片が前の敵に当たる
 [12000,'drone',7,'drift',1],[12600,'sail',7,'glide',1],[13150,'lance',4,'over',-1],[13700,'drone',8,'cross',-1,'S'],
 [15050,'guard',2,'ward',1,'B'],[15500,'drone',7,'rise',1],
 // 沈んだ艦
 [16150,'drone',7,'head',1],[17250,'drone',6,'chain',-1],
 // 艦影
 [17960,'sail',7,'glide',1,'S'],[18300,'barge',1,'heavy',1,'B'],[18750,'guard',2,'ward',-1],[19150,'lance',4,'tail',-1]];
// 影に潜む機雷・待ち伏せ機・岩に化けた虫。[s, 影の中に置く数, 種類, 置き場所(初回に見せる物だけ)]
const LURK=[[4300,2,'husk'],[5500,1,'mimic',[27,13]],[6560,3,'mine'],[6900,2,'husk'],[7260,2,'mine'],[8480,2,'mimic'],[10180,3,'mine'],[10560,2,'husk'],[13950,2,'mimic'],[15000,1,'mimic'],[20000,2,'mimic']];
// 艦の中の砲塔 [s, 左右-1..1, 上下-1..1] と、道をふさぐ板
const TUR=[[16420,-.8,.3],[16560,.8,-.4],[16900,.75,.5],[17080,-.8,0],[17420,.8,.2],[17560,-.75,-.5],[17660,.5,.8]],SLAB=[[16760,-.2,.1],[16860,.35,-.25],[16990,-.4,-.2],[17120,.1,.35],[17200,.4,0]];
const MET=[11750,14150];
const bits=(f,s,l,v,off)=>lit(f.C,f.P(s,l,v),off);
// 日なたか。動かない影と旗艦の影の両方を見る
export const sunAt=(f,p)=>{const g=f.g_;return lit(f.C,p,g.off)*(g.T?litShip(p,g.T):1)};
// 影の中の置き場所を探す。見つからなければ置かない
const shadeSpot=(f,s,r)=>{for(let i=0;i<24;i++){const g=f.lim(s),l=lerp(-g[0],g[1],r())*.92,v=lerp(-g[2],g[3],r())*.85;if(bits(f,s,l,v,0)<.1&&bits(f,s+30,l,v,0)<.1)return[l,v]}return null};
const phase=(f,k)=>{const F=f.g_.fl;F.st=k;F.t=0;f.emit('flare',{k,n:F.n})};
// フレア。回避・宙返り・無敵では防げない。防ぐのは影だけ
function flare(f,dt){const g=f.g_,F=g.fl;F.t+=dt;
 if(F.st==='idle'){const q=FLARE[F.i];if(q&&f.s>=q.s-Math.max(120,f.vs)*Q.warn){F.i++;F.n++;F.s0=q.s;phase(f,'warn')}else if(F.ask){F.ask=0;F.n++;phase(f,'warn')}}
 else if(F.st==='warn'&&F.t>=Q.warn){g.ex=0;g.b0=g.burns;g.fd=null;phase(f,'burn')}
 else if(F.st==='burn'){if(f.phase==='play'){g.ex=g.lit>.5?g.ex+dt:Math.max(0,g.ex-dt*.6);if(g.ex>=Q.hurt){g.ex=0;const s=[f.rl,f.lp,f.inv];f.rl=f.lp=f.inv=0;f.why='フレア';f.hurt(1,mad(f.p,SUN,6));f.why=null;f.rl=s[0];f.lp=s[1];g.burns++;f.emit('sear',{p:f.p})}}
  // 日なたの敵も焼ける。点にも連鎖にもならない
  if((g.fry-=dt)<=0){g.fry=.16;for(const e of f.E)if(!e.own&&e.hp>0&&!e.gone&&!e.nw&&!(e.k==='mimic'&&e.hd)&&e.k!=='meteor'&&e.k!=='slab'&&e.k!=='barge'&&F.t>.25+(e.id%7)*.13&&sunAt(f,e.p)>.5){e.hp=0;e.gone=1;const q=f.G.get(e.g);if(q){q.left--;q.ok--}g.fd=e;f.emit('kill',{p:e.p.slice(),k:e.k,e,v:mul(f.f,f.vs*.6),fry:1})}for(const b of f.B)if(sunAt(f,b.p)>.5)b.gone=1}
  // 焼かれずに隠れきり、盾が減っている時は、焼けた敵機が補給を落とす
  if(F.t>=Q.burn){if(g.burns===g.b0&&f.shield<=3&&f.phase==='play'){const q=f.P(f.s+240,f.l*.6,f.h*.6);f.drop(g.fd&&dist(g.fd.p,f.p)<500?g.fd:{p:q},'S')}phase(f,'after')}}
 else if(F.st==='after'&&F.t>=Q.after)phase(f,'idle')}
// 割れる岩: 敵の砲が当たり、ひびが入ってから砕ける。影が1つ減る
function crack(f,dt){const g=f.g_;for(const o of g.rk){if(g.off>>o.id&1)continue;const d=o.s-f.s;if(o.ck===undefined){let go=0;if(o.id===1)go=g.fl.st==='warn'&&g.fl.n===3;else go=d<520&&d>120&&f.E.some(e=>(e.k==='barge'||e.k==='lance')&&e.hp>0&&e.t>1.5)&&g.fl.st==='idle';if(go){o.ck=0;f.emit('rockhit',{id:o.id,p:o.p,R:o.R})}}
  else if((o.ck+=dt)>(o.id===1?Q.warn+.9:1.3)){g.off|=1<<o.id;f.emit('rockbreak',{id:o.id,p:o.p,R:o.R})}}}
// 流星: 恒星の側の、前から飛んでくる(後ろからだと避けようがない)。線が先に出る(line秒) → 飛来。溜め撃ちで割ると破片が前へ飛ぶ
const LINE=1.1,FLY=1.3,VM=500;
function meteors(f,dt){const g=f.g_;if(f.s<MET[0]||f.s>MET[1]||f.tp==='谷'||f.phase!=='play')return;if((g.mt-=dt)>0)return;const u=sat((f.s-MET[0])/(MET[1]-MET[0])),r=g.r,L=f.lim();g.mn++;g.mt=lerp(1.5,.92,Math.sin(u*Math.PI))*(.8+.4*r());
 const aim=g.mn%2===0,l=aim?clamp(f.l+f.vl*.25+(r()-.5)*18,-L[0],L[1]):lerp(-L[0],L[1],r()),v=aim?clamp(f.h+f.vh*.25+(r()-.5)*12,-L[2],L[3]):lerp(-L[2],L[3],r()),T=LINE+FLY,to=f.P(f.s+f.vs*T,l,v),D=norm(add(add(mul(SUN,.55),mul(f.f,.95)),[(r()-.5)*.5,(r()-.1)*.5,(r()-.5)*.5]));
 const e=f.unit('meteor',{m:'meteor',to,D,T,hid:1,j:r()*6.28,sz:.85+r()*.4,big:aim});f.emit('meteor',{e,to,D})}
export default{id:'space',low:-1e9,course,ring:false,wide:[60,60,30,36],
 field:C=>trackField(C,{reach:300,out:1e3,vox:false,map:false,extra:(p,d)=>rockDist(C,p,d),
  g:(o,y)=>{if(o.s<WR[0]||o.s>WR[1])return 200;const[w,c]=SEC(o.s),a=Math.abs(o.lat),v=Math.abs(y-o.y),k=Math.min(w-a,c-v,(w*.42+c*.5-(a-w*.58)-(v-c*.5)*.9)*.72);return k>0?k:k>-7?-Math.min(-k,7+k)-.2:-k-7}}),
 layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),
 road:{WAVES,MINES:[[2050,3,120]],SPD:[[0,150],[16050,138],[17900,152],[BOSS,140]],TEMPO:[[7600,9000,4.5],[12300,14200,5],[18300,19300,4.5]],
  RINGS:[[520,0,0],[580,.25,.1],[640,.5,.2],[1650,-.4,.2],[1710,-.6,0],[2700,.3,.1],[2760,.1,-.1],[4500,-.5,.3],[4560,-.2,.5],[5450,.6,-.2],[5510,.7,.1],[7000,.7,.2],[7060,.6,-.1],[8050,-.5,.3],[8110,-.3,.5],[9500,0,.3],[10350,-.7,.1],[10410,-.8,-.1],[11900,0,.6],[14600,.3,.2],[14660,.5,.4],[14720,.3,.6],[15300,0,.1,'S'],[16650,0,.2],[17000,0,0],[17320,0,-.1],[18100,-.4,.2],[18160,-.6,.4],[19600,0,.2],[19660,-.2,.3],[19720,-.4,.2],[20800,0,.1,'S']],
  DECK:{漂石帯:[['drone',5,'cross'],['drone',6,'over'],['lance',3,'pass'],['drone',6,'chain']],砕けた環:[['lance',3,'cross'],['drone',7,'ring'],['sail',6,'glide'],['drone',6,'rise'],['lance',3,'dive'],['drone',7,'pass']],流星群:[['drone',6,'drift'],['drone',6,'chain'],['lance',3,'sky']],沈んだ艦:[['drone',5,'head'],['drone',5,'chain']],艦影:[['lance',4,'pass'],['drone',7,'over'],['sail',6,'glide'],['lance',3,'dive'],['drone',7,'ring']]}},
 units:{...UNITS,drone:{hp:2,rad:9,pt:100},lance:{hp:8,rad:6.5,pt:200},barge:{hp:150,rad:24,pt:3000},husk:{hp:7,rad:7.5,pt:250},meteor:{hp:9,rad:8.5,pt:300},slab:{hp:7,rad:9,pt:80},wgun:{hp:7,rad:7,pt:200},turret:{hp:112,rad:9},hatch:{hp:66,rad:10},cannon:{hp:960,rad:14}},swarm:['drone'],
 cps:[{s:0},{s:10950,n:'流星群',lead:200},{s:15250,n:'沈んだ艦',lead:200},{s:20450,n:'旗艦',lead:300}],areas:[['漂石帯',0],['砕けた環',5400],['流星群',11500],['沈んだ艦',15900],['艦影',17900],['旗艦',BOSS-150]],titleAt:[200,2400],
 stops:{},
 reset(f){const s=f.s;f.g_={fl:{st:'idle',t:9,i:0,n:0},lit:1,L:1,ex:0,burns:0,fry:0,off:0,mt:0,mn:0,li:0,ti:0,si:0,r:rng(77+(s|0)),T:null,sh:null,rk:rocks(f.C).filter(o=>o.id).map(o=>({id:o.id,p:o.p,R:o.R,s:[0,10100,5450,7850,8450,11450,12600][o.id]}))};const g=f.g_;while(FLARE[g.fl.i]&&FLARE[g.fl.i].s-500<s){g.fl.i++;g.fl.n++}while(LURK[g.li]&&LURK[g.li][0]<s+100)g.li++;while(TUR[g.ti]&&TUR[g.ti][0]<s+100)g.ti++;while(SLAB[g.si]&&SLAB[g.si][0]<s+100)g.si++},
 spawn(f){const g=f.g_;if(f.mode!=='rail')return;while(g.li<LURK.length&&LURK[g.li][0]<f.s+850){const[s,n,k,at]=LURK[g.li++];for(let i=0;i<n;i++){const S=s+(i-(n-1)/2)*70,q=at||shadeSpot(f,S,g.r);if(k==='mimic'){const L=f.lim(S);perchAt(f,S,q||[(g.r()<.5?-L[0]:L[1])*(.35+.3*g.r()),(g.r()-.5)*L[3]],g.r)}else if(q)f.unit(k,{m:k==='mine'?'fix':'lurk',s:S,l:q[0],y0:q[1],j:g.r()*6.28,p:f.P(S,q[0],q[1])})}}
  while(g.ti<TUR.length&&TUR[g.ti][0]<f.s+800){const[s,a,b]=TUR[g.ti++],q=SEC(s);f.unit('wgun',{m:'lurk',s,l:a*(q[0]-5),y0:b*(q[1]-5),wa:[Math.abs(a)>Math.abs(b)?-Math.sign(a):0,Math.abs(a)>Math.abs(b)?0:-Math.sign(b)],j:g.r()*6.28})}
  while(g.si<SLAB.length&&SLAB[g.si][0]<f.s+800){const[s,a,b]=SLAB[g.si++],q=f.lim(s);f.unit('slab',{m:'fix',s,l:a*q[1],y0:b*q[3],j:g.r()*6.28,p:f.P(s,0,-900)})}},
 late,
 think:{...mobs,
  // 待ち伏せ: 近づくと目を開き、0.75秒おいて撃つ
  lurk(f,e,dt){const ds=e.s-f.s,near=ds<(e.k==='wgun'?430:380);e.op=damp(e.op||0,near?1:0,5,dt);if(near&&!e.wk){e.wk=1;e.t0=e.t;f.emit('wake',{p:e.p.slice(),k:e.k})}if(e.wk&&f.g_.fl.st!=='burn'){const u=e.t-e.t0;if((e.shot||0)<2&&u>.75+(e.shot||0)*1.05&&ds>70){e.shot=(e.shot||0)+1;f.shoot(e.p,1.45,(f.r()-.5)*5,(f.r()-.5)*4)}}e.p=f.P(e.s,e.l+(e.k==='husk'?3*Math.sin(e.t*.6+e.j):0),e.y0+(e.k==='husk'?2*Math.sin(e.t*.8+e.j):0));e.rc=[ds,e.l,e.y0];if(ds<-40)e.gone=1},
  meteor(f,e){const u=e.t-e.T;e.hid=e.t<LINE?1:0;e.p=mad(e.to,e.D,-u*VM);e.rc=[80,0,0];if(u>1.4)e.gone=1},
  // 見本: 影の外を並んで飛び、フレアに焼かれる
  show(f,e){const{i,n,sd}=e,t=e.t-i*.12;return[lerp(620,330,smooth(0,3.2,t))+i*16,sd*(172+i*9)+6*Math.sin(t*1.3+i),24+10*Math.sin(t*.9+i*.8),12]}},
 tick(f,dt){const g=f.g_;g.pl=g.lit;flare(f,dt);crack(f,dt);meteors(f,dt);
  if(!g.sh&&f.s>PASS0&&f.phase==='play')g.sh=ship0(f);if(g.sh){shipStep(f,dt);g.T=shipPose(f)}
  if(!f.X&&!g.bs&&f.s>BOSS&&f.phase==='play'){g.bs=1;bossStep(f,0,true)}else if(f.X)bossStep(f,dt);
  g.lit=sunAt(f,f.p);g.L=damp(g.L,g.lit,14,dt);const F=g.fl.st;f.gk=g.L>.5?(F==='after'?Q.glow:F==='burn'?0:Q.sun):Q.shade},
 heat(f){const g=f.g_,F=g.fl;if(F.st==='burn'||F.st==='warn'&&F.t>1.2)return 0;const s=f.s,b=s<2600?.06+.24*s/2600:s<6000?.42:s<11500?.58:s<14300?.34:s<16100?.52:s<17900?.34:.5;return b*.68*(g.L<.5?.45:1)},
 heatK(f){const F=f.g_.fl.st;return(F==='burn'?.6:F==='warn'?.3:0)+(f.s>MET[0]&&f.s<MET[1]?Math.min(.5,f.E.filter(e=>e.k==='meteor').length*.16):0)},
 camp:f=>lerp(.12,.28,sat(f.s/BOSS)),
 // 上下に広い面なので、低く飛んでも自機が操作表示の裏へ沈まないよう、カメラが下までついていく
 view(f,asp){const kl=1-Math.min(.40,.215*asp),lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/K.loopT)):0,g0=6.6-.32*f.h,g=g0<7.4?g0:7.4+(g0-7.4)*.12,dy=Math.min(-2.2,-.26*f.h-2.6),p=add(f.P(f.s-24-9*lk,f.l*kl),[0,f.h+g,0]),l=f.P(f.s+105,f.l*kl*.62+f.cx*7);l[1]+=f.h+g+dy+f.cy*4+lk*f.lR*1.6;return{p,q:qlook(norm(sub(l,p)),f.roll*.13),fov:1.0}},
 killed(f,e,V,k){mobKilled(f,e,V,k);if(e.k==='meteor'){f.emit('mbreak',{p:e.p.slice(),big:k===1,D:e.D});f.gain(k===1?.03:.01);if(k===1){let n=0;for(const o of f.E)if(o!==e&&!o.own&&o.hp>0&&!o.gone&&!o.hid&&o.k!=='mine'&&n<6&&dist(o.p,e.p)<230){n++;const d=.12+dist(o.p,e.p)/420;f.emit('frag',{a:e.p.slice(),e:o,d});f.Q.push({t:d,f:()=>f.damage(o,o.k==='barge'?14:8,V,o.p)})}}}},
 // 検査用の自動の手。腕前に応じた割合でフレアの影へ入り、灼けた光では日なたへ出る。GIM=0 では使わない
 bot(b,f,dt,O){const g=f.g_,F=g.fl,no=globalThis.process?.env?.GIM==='0';if(no)return O;const k=b.k.av||0;
  if(b.fn!==F.n+F.st){b.fn=F.n+F.st;b.fw=b.k.rt*(.7+.6*b.r());if(F.st==='warn')b.fu=b.r()<.45+.55*k}
  b.fw-=dt;const hide=(F.st==='warn'&&F.t>.4||F.st==='burn'),out=F.st==='after'&&F.t<5;if(!b.fu||b.fw>0||!(hide||out))return O;
  if((b.fq=(b.fq||0)-dt)<=0){b.fq=.12+b.k.th*.5;const L=f.lim(),s=f.s+f.vs*(F.st==='warn'&&F.t<2.2?Math.max(.4,3-F.t):.35);let m=1e9;b.fp=null;const w=hide?0:1;for(let i=0;i<9;i++)for(let j=0;j<5;j++){const l=lerp(-L[0],L[1],(i+.5)/9),v=lerp(-L[2],L[3],(j+.5)/5),p=f.P(s,l,v);if(Math.abs(sunAt(f,p)-w)>.3)continue;let e=0;for(const[a,c]of[[13,0],[-13,0],[0,10],[0,-10]])if(Math.abs(sunAt(f,f.P(s,l+a,v+c))-w)>.4)e+=9;const d=Math.abs(l-f.l)+Math.abs(v-f.h)*1.2+e;if(d<m){m=d;b.fp=[l,v]}}}
  if(b.fp&&(hide||g.L<.5)){const L=f.lim(),[l,v]=b.fp;b.av=.1;b.ax=clamp(l/(l>0?L[1]:L[0])/1.2,-.95,.95);b.ay=clamp(v/(v>0?L[3]:L[2])/1.25,-.95,.95)}return O}};
