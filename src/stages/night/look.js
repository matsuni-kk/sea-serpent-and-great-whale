// 夜の都市の絵・音・文言
import{Z as ZS,SUBS,BO,outAt,VIA,LINKS,HZ,zoneOf,front,pos,yawAt,arena,COOL,COOLH,rampPts}from'./plan.js';import{NightGpu}from'./gpu.js';import{shader}from'./shade.js';import{build as foes}from'./foe.js';import{build as mobs,looks}from'./mobs_look.js';import{build as boss,masts}from'./climber.js';import{draw as climberOld}from'./climber.js';import{draw as climberBig}from'./climber_big.js';const climber=(X,cx,p)=>(cx.R.big?.has('climber')?climberBig:climberOld)(X,cx,p);import{LW}from'./boss.js';import{dark}from'./world.js';import{onBody,mastPos,GRP,CORE,limbs}from'./boss.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,qrot,qmul,qaxis,qlook}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],HOT=[1,.34,.08],AMB=[1,.58,.22],TEAL=[.26,.92,.86],ARC=[.42,.80,1],COL=[AMB,TEAL,[.62,.82,1]];
const hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
const slot=i=>Math.round((.09+.82*i/7)*800),MOON=norm([.52,.60,-.61]),sunc=[.10,.14,.21];
// ---- 置く道具
let Q=new Map(),pv=new Map(),nx=new Map();
const put=(m,p,q,s=1,t,id)=>{const o=id!==undefined?pv.get(id):null;(Q.get(m)||Q.set(m,[]).get(m)).push([p,q,s,o?.[0]||p,o?.[1]||q,o?.[2]||s,t||[1,.3,0,0]]);if(id!==undefined)nx.set(id,[p,q,s])};
const lit=(e,g=0)=>[1+(e.flash||0)*2,(e.id*.377)%1,g*2.2,0]; // 露出を下げた分、敵の灯りだけ強める
// ---- 区域ごとの空気 [低い霞, 高い霞, 濃さ, 雨, 稲光の多さ, 月の強さ]
const AIR=[[[.042,.025,.012],[.006,.012,.025],.85,.08,0,1],[[.050,.026,.009],[.005,.007,.013],.95,.03,0,.6],[[.008,.042,.045],[.004,.017,.025],.95,.16,0,.5],[[.012,.022,.030],[.006,.011,.018],1.10,1,.5,.25],[[.010,.020,.038],[.008,.014,.026],.85,.45,1,.4],[[.082,.045,.019],[.006,.012,.026],.70,0,.15,1.6],[[.036,.022,.013],[.008,.013,.021],.90,.7,.9,.5]];
const ST=[0,ZS.b,ZS.c,ZS.d,ZS.e,ZS.f,ZS.g],airAt=s=>{const z=zoneOf(clamp(s,0,ZS.end-1)),k=z?smooth(-60,420,s-ST[z]):1,a=AIR[Math.max(0,z-1)],b=AIR[z];return a.map((v,i)=>Array.isArray(v)?v.map((x,j)=>lerp(x,b[i][j],k)):lerp(v,b[i],k))};
// ---- 区域ごとの露出(道中7つと、最後がボス)
const EX=[.32,.24,.27,.265,.32,.31,.30,.28],expoAt=s=>{if(s>=ZS.end-1)return EX[7];const z=zoneOf(clamp(s,0,ZS.end-1)),k=z?smooth(-60,420,s-ST[z]):1;return lerp(EX[Math.max(0,z-1)],EX[z],k)};
// 奥のもやと空の明るさ。暗い壁・敵・梁の形は、明るい奥を背にして読ませる(壁に乗る分は shade.js で弱めてある)
const HK=[4.0,1.4,1.5,1.5,3.9,3.6,3.1],hazeAt=s=>{const z=zoneOf(clamp(s,0,ZS.end-1)),k=z?smooth(-60,420,s-ST[z]):1;return lerp(HK[Math.max(0,z-1)],HK[z],k)};
// ---- 稲光。1回は2つの山。白くなりすぎないよう、同時に1つだけ
const LG={t:9,az:0,k:1,next:6,sk:[]};
export const flash=(k=1,az)=>{if(LG.t<.55)return;LG.t=0;LG.k=k;LG.az=az??R_()*6.283};
const boltNow=()=>{const t=LG.t;return LG.k*(Math.exp(-t*17)*.8*sat(t*60)+(t>.12?Math.exp(-(t-.12)*8.5):0))*(t<1.2?1:0)};
const zig=(a,b,n,w)=>{const d=sub(b,a),P=[a];for(let i=1;i<n;i++){const t=i/n;P.push(add(mad(a,d,t),mul(sph(),w*Math.sin(Math.PI*Math.min(t+.15,1)))))}P.push(b);return P};
const arcs=(fx,a,b,w,al,c=ARC,n=7)=>{const P=zig(a,b,n,len(sub(b,a))*.10);fx.strip(P,()=>w*.35,[.86,.95,1],()=>al*2,21,.3);fx.strip(P,()=>w*1.5,c,()=>al*.35,21,.3)};
// ---- 列車: 頭がその道のりで自機とすれ違う [道のり, 線路の左右, 自機の進みに対する割合, 両数]
const TRAINS=[[3860,11,-.34,9],[4380,-11,.42,10],[4860,27,-.30,8],[5250,-27,.36,9],[5700,11,-.34,10],[6200,-11,.40,8]],RY_=VIA.y+2.4+1.88;
const trains=(cx,f0)=>{const{f,C}=cx;TR.length=0;TRAINS.forEach(([m,l,r,n],k)=>{const h=m+(f.s-m)*r,dir=r<0?-1:1;for(let i=0;i<n;i++){const s=h-dir*i*20.4;if(s<VIA.s0+12||s>VIA.s1-12||s<f.s-120||s>f.s+950)continue;const p=pos(C,s,l,RY_),y=yawAt(C,s),fw=[Math.cos(y)*dir,0,-Math.sin(y)*dir];put(i===0?'trainH':'train',p,qlook(fw,0),1,[1,hash(k*17+i),0,0],'tr'+k+'_'+i);TR.push([p,s,i])}})};
let TR=[];
// ---- 車: 車線ごとに流れる。前照灯は停電でも残る
const LANES=[[5.4,1,17],[9.1,1,14],[13,1,12],[-5.4,-1,18],[-9.1,-1,15],[-13,-1,12]];
const FL_=4.74,mix_=r=>.35+.65*r;
const cars=cx=>{const{f,C,time}=cx,z=zoneOf(clamp(f.s,0,ZS.end-1));if(z===5||f.mode==='ring')return;LANES.forEach(([l,d,v],j)=>{const g=27+j*3,o=time*v*d,i0=Math.ceil((f.s-30-o)/g);for(let i=i0;i<i0+28;i++){const h=hash(i*7.3+j*131);if(h<.26)continue;const s=i*g+o+h*13;if(s<0||s>f.s+720||front(C,s)<0||s>ZS.end+60||zoneOf(clamp(s,0,ZS.end-1))===5)continue;const p=pos(C,s,l+(h-.5)*.8,4.66),y=yawAt(C,s);const bus=h>.93,ds=s-f.s;put('car'+(h>.80?1:0),p,qlook([Math.cos(y)*d,0,-Math.sin(y)*d],0),bus?[1.35,1.75,3.3]:1,[1,hash(i*3.1+j),0,0],'ca'+j+'_'+i);if(ds>-10&&ds<460){const k=1-sat((ds-260)/200),w=mix_(RAINW),b=bus?8.4:2.6,hx=Math.cos(y),hz=-Math.sin(y),q=[p[0]-hx*b,FL_,p[2]-hz*b],e=[q[0]-hx*(d<0?17:9),FL_,q[2]-hz*(d<0?17:9)],c=d<0?[1,.90,.72]:[1,.29,.05];cx.fx.strip([q,e],u=>bus?1.5:1.0,c,u=>(d<0?.62:.55)*w*k*(1-u*.98),21,.1);cx.fx.strip([[q[0],p[1]+.75,q[2]],[q[0]-hx*.6,p[1]+.75,q[2]-hz*.6]],()=>bus?1.5:1.1,c,()=>(d<0?1.6:1.1)*k,21,.1)}}})};
// 高架の坂道を行き来する車
let RC=null;const rampCars=cx=>{const{f,C,time,fx}=cx;if(f.mode==='ring'||f.s<700||f.s>3360)return;if(!RC){let L=0;const P=rampPts(C);RC=P.map((q,i)=>{if(i)L+=dist(q.p,P[i-1].p);return{p:q.p,L}})}const T=RC.at(-1).L,n=36;for(const d of[1,-1])for(let i=0;i<n;i++){const h=hash(i*5.7+d*41);if(h<.2)continue;const u=(((i+h*.6)*T/n+time*15*d)%T+T)%T;let j=1;while(j<RC.length-1&&RC[j].L<u)j++;const A=RC[j-1],B=RC[j],e=norm(sub(B.p,A.p)),t=(u-A.L)/Math.max(.01,B.L-A.L),s=[-e[2]*2.3*d,.02,e[0]*2.3*d],p=add(add(A.p,mul(sub(B.p,A.p),t)),s),D=dist(p,f.p);if(D>820)continue;const w=mul(e,d);put('car'+(h>.8?1:0),p,qlook(w,0),1,[1,hash(i*2.3+d),0,0],'rc'+d+'_'+i);const k=1-sat((D-560)/260),q=mad(p,w,2.6),z=[0,.75,0],up=[0,.10,0];fx.strip([add(q,up),add(mad(q,w,13),up)],()=>1.1,[1,.90,.72],v=>.42*k*(1-v*.98),21,.1);fx.strip([add(q,z),add(mad(q,w,.6),z)],()=>1.0,[1,.90,.72],()=>1.5*k,21,.1);const b=mad(p,w,-2.6);fx.strip([add(b,z),add(mad(b,w,-.6),z)],()=>1.0,[1,.29,.05],()=>1.2*k,21,.1)}};
// 遠くから見える、塔にしがみつく機械。戦いが始まるまでの姿だけの代役
let GX=null;const ghost=cx=>{const{f,time}=cx;if(f.mode==='ring'||f.X||f.g_.bs||f.s<20250||!f.AC){GX=null;return}GX||={act:'on',rol:0,o:f.AC,y:74,yaw:f.a0,el:[1,1,1],parts:[],g:GRP.map(G=>G.q.map(q=>({q,hp:1,flash:0,ch:0}))),core:{q:CORE,flash:0,hp:1},mu:[null,null,null],lt:[],m:'fan'};{const y0=GX.y;GX.y=lerp(262,74,smooth(21350,ZS.end,f.s));if(cx.dt>0){GX.vy=(GX.y-y0)/cx.dt;GX.slip=GX.vy<-9&&GX.vy>-120?1:0}}GX.step=time*.8;limbs(GX,cx.dt);GX.p=[GX.o[0],GX.y,GX.o[2]];for(const e of[...GX.g.flat(),GX.core])e.p=onBody(GX,e.q)};
const RIM={moth:1,hound:1.1,barge:2,gun:1,glider:1,warden:1.2,crawler:1.2};
// ---- 壊した変電塔の残骸
let WR=[],CURT=0,RAINW=0,HR=null,LP=null,seen={};
const KEYL=[[.62,140,40,200,[1,.66,.36],36000],[-.66,136,14,190,[1,.56,.26],22000],[-.20,152,88,210,[.62,.86,1],36000],[1.95,92,44,170,[.40,.92,1],52000],[-1.95,92,24,170,[1,.60,.28],52000]];
const lights=(Ls,cx)=>{const{f,C,time}=cx,g=f.g_;if(!g)return;const c0=cx.cam.p,on=p=>g.bo.some(b=>outAt(b,p))?0:1,ring=f.mode==='ring'||f.X;
 // 縁の光: 見る側から見て後ろ上に置き、手前へ当てる。暗い街の中で、自機と近い敵の輪郭だけが光る
 {const rim=(p,R,k)=>{const v=norm(sub(p,c0));Ls.push({p:[p[0]+v[0]*R,p[1]+v[1]*R+R*1.25,p[2]+v[2]*R],r:R*4.2,c:mul([.74,.87,1],k*R*R)})};rim(f.p,13,24);if(!ring)for(const e of f.E.filter(e=>e.hp>0&&!e.nw&&!e.gone&&!e.own&&RIM[e.k]&&dist(e.p,c0)<420).sort((a,b)=>dist(a.p,c0)-dist(b.p,c0)).slice(0,10))rim(e.p,Math.max(6,e.rad||6)*RIM[e.k],26)}
 // 変電塔・砲台・探照灯
 for(const e of f.E){if(e.hp<=0||Ls.length>40)continue;if(e.k==='sub'&&!e.dk)Ls.push({p:add(e.p,[0,3,0]),r:125,c:mul([.36,.74,1],2600*(.85+.15*Math.sin(time*31+e.id)))});else if(e.k==='lamp'&&!e.dk)Ls.push({p:mad(e.p,e.d,5),r:46,c:[900,860,760]});else if(e.k==='gun'&&(e.ch||0)>.05)Ls.push({p:mad(e.p,norm(sub(f.p,e.p)),7),r:46,c:mul(HOT,460*e.ch)})}
 if(!ring)MOB.lights(f,Ls);
 const gx=!ring&&(g.bs||GX);if(gx)for(const[da,R,h,r,cc,k]of KEYL){const w=gx.yaw+da,a=f.AC,q=[a[0]+Math.cos(w)*R,Math.max(gx.y+h,116),a[2]+Math.sin(w)*R];Ls.push({p:q,r,c:mul(cc,k*3)})}
 if(ring){const X=f.X||g.bs,a=f.AC,y=X?X.y:60;for(let i=0;i<5;i++){const h=f.th+(i-2)*.62,q=[a[0]+Math.cos(h)*150,y+[-60,70,-34][i%3],a[2]+Math.sin(h)*150];Ls.push({p:q,r:175,c:mul(i&1?[.46,.80,.95]:[1,.60,.30],i&1?9000:7000)})}
  // 機械への投光: 正面の左右から色を違えて2つ、上から1つ、背中側から縁を出す2つ。停電した側は消える
  if(X)for(const[da,R,h,r,cc,k]of KEYL){const w=X.yaw+da,q=[a[0]+Math.cos(w)*R,Math.max(y+h,116),a[2]+Math.sin(w)*R];Ls.push({p:q,r,c:mul(cc,k*(on(q)?1:.35))})}
  if(X){X.g.forEach((G,i)=>{for(const e of G)if(e.hp>0&&X.el[i]>.1)Ls.push({p:mad(e.p,norm(sub(f.p,e.p)),7),r:60,c:mul(i===1?ARC:i?HOT:AMB,900*X.el[i]*(1+(e.ch||0)*2))})});for(const m of X.mu)if(m)Ls.push({p:m.p,r:120,c:mul(ARC,2600)});if(X.act==='core'||X.act==='die')Ls.push({p:mad(X.core.p,norm(sub(f.p,X.core.p)),12),r:120,c:mul(ARC,5200)})}}
 // 街の灯り: 近くて強い順
 LP||=NightGpu.it?.lit&&lamps(NightGpu.it.lit,C);if(LP&&!ring){const s=f.s,A=[];for(const q of LP){if(q.s<s-30)continue;if(q.s>s+330)break;A.push([q,q.w/(1+Math.pow((q.s-s-40)/120,2))])}A.sort((a,b)=>b[1]-a[1]);for(const[q]of A.slice(0,Math.max(0,46-Ls.length))){const k=on(q.p);if(k)Ls.push({p:q.p,r:q.r,c:q.c})}}
 for(const[p,s,i]of TR)if(i%2===0&&Math.abs(s-f.s-40)<150&&Ls.length<54)Ls.push({p:[p[0],p[1]-2,p[2]],r:58,c:on(p)?[1500,1250,900]:[240,200,150]});
 // 消えた街では、自機の噴射と翼の灯りが周りを照らす
 const D=g.D;if(D>.02){Ls.push({p:mad(f.p,f.f,-12),r:120,c:mul([1,.50,.20],5200*D)});Ls.push({p:mad(f.p,f.f,52),r:165,c:mul([.80,.90,1],5400*D)})}
 const B=boltNow();if(LG.at&&B>.03)Ls.push({p:LG.at,r:260,c:mul([.7,.86,1],60000*B)});
 // 上限: 灯りがカメラのすぐそばに来ると、霧が光って画面全体が白くなる。カメラに届く強さを30までに抑える
 for(const l of Ls){const v=sub(l.p,c0),d2=v[0]*v[0]+v[1]*v[1]+v[2]*v[2],m=Math.max(...l.c),k=30*d2/Math.max(m,1e-6);if(k<1)l.c=mul(l.c,k)}};
const lamps=(L,C)=>L.map(([s,l,c,k,y,T,x,z])=>{let p,ss=s;if(T){const co=Math.cos(T.yaw),d=Math.sin(T.yaw);p=[T.x+x*co+z*d,4.6+y,T.z-x*d+z*co]}else{p=pos(C,s,l,13);if(y)p[1]=y}return{s:ss,p,c:mul(COL[c]||AMB,(T?950:700)*Math.min(2.2,.5+k)),r:T?52+Math.min(40,k*16):40,w:k*(T?1.3:.8)}}).sort((a,b)=>a.s-b.s);
// 前の道にまっすぐ伸びる光の筒
// 光の筋。先が広がる帯は段が粗いと中心線が折れて見えるので細かく刻む。まっすぐこちらを向いた時は重なって白く飛ぶので弱める
const CN=[0,.03,.07,.12,.18,.25,.33,.42,.52,.64,.78,1],cone=(fx,p,d,L,w0,w1,c,al)=>{const m=norm(sub(mad(p,d,L*.25),fx.r.cam)),k=al*(1-.82*Math.pow(Math.abs(d[0]*m[0]+d[1]*m[1]+d[2]*m[2]),12)),P=CN.map(t=>mad(p,d,L*t)),a=i=>k*Math.pow(1-CN[i],2.2);fx.strip(P,i=>lerp(w0,w1,CN[i]),c,a,21,.1);fx.strip(P,i=>lerp(w0,w1,CN[i])*.38,c,i=>a(i)*1.4,21,.1)};
// 太い光の柱: 芯を横に並べて、細い線ではなく面で光らせる
const shaft=(fx,p,d,L,w0,w1,c,al)=>{const s=norm(cross(d,sub(p,fx.r.cam)));for(const o of[-.6,-.36,-.12,.12,.36,.6])fx.strip(CN.map(t=>mad(mad(p,d,L*t),s,o*lerp(w0,w1,t))),i=>lerp(w0,w1,CN[i])*1.05,c,i=>al*(1-.55*o*o)*Math.pow(1-CN[i],1.5),21,.1)};
const jetp=(cx,p,v,w)=>cx.dt>0&&cx.fx.p(8,p,v,.024,w,0,HOT,9);
const HINT={sub:'青白い変電塔を撃つと　砲台が黙る',crawl:'停電させると　壁のクモが落ちる',dark:'灯りが消えた　縞の光る梁をよける',lamp:'探照灯に照らされると狙われる',boss:'鉄塔の変圧器を撃つと　つながる守りが消える',cut:'守りが消えた　いま撃つ',top:'登り切られた　塔が折れる前に落とせ'};
const MOB=looks({put,cone,lit,jetp,arcs});
export default{id:'night',title:'夜の都市　停電と摩天楼',win:'塔登りを撃ち落とした',sun:MOON,sune:9,sunc,cs:[70,300,900],dust:[.12,.12,.13],smoke:{c:[2.7,3.1,4.0],den:.68,L:.75},grav:16,indoor:()=>false,canyon:()=>false,chg:.42,shader,gpu:NightGpu,
 // 露出。暗い塊を6割残し、光だまりだけを明るくする。区域ごとの値は 測定.md
 expo:cx=>{const f=cx.f,D=f?.g_?.D||0;return expoAt(f?f.mode==='ring'?ZS.end:f.s:0)*(1+.8*D)},grade:()=>[1.4,.2,.5,1],
 why:{梁:'停電中は、縞の帯だけが梁の場所を教える。早めに上か下へ',柱:'柱は左右どちらかへ早めに寄る',ケーブル:'赤い玉の並びがケーブルの高さ',落雷:'縦の光の筋が出た所から、横へ離れる',塔が折れた:'登り切られる前に落とす。変圧器を撃って停電させると、登りが遅くなる'},
 marks:(f,win)=>[{n:'雨の大通り',s:ZS.d,done:f.s>ZS.e||win,on:f.s>ZS.d&&f.s<ZS.e},{n:'屋上',s:ZS.f,done:f.s>ZS.g||win,on:f.s>ZS.f&&f.s<ZS.g},{n:'塔登り',s:ZS.end,done:win,on:!!f.X}],
 hint(f){const g=f.g_;if(!g||f.phase!=='play')return null;const X=f.X;if(X){if(f.mode!=='ring'||X.act==='die')return null;if(X.top&&X.tp<7)return[null,HINT.top,-1];const cut=X.bt.findIndex((t,i)=>t>0&&X.g[i].some(e=>e.hp>0));if(cut>=0&&g.nb<14&&X.T<45)return[null,HINT.cut,-1];if(X.T<16&&X.mu.some(e=>e))return[null,HINT.boss,-1];return null}
  if(g.dA&&seen.dk<5)return[null,HINT.dark,-1];if(f.s<14000&&f.E.some(e=>e.k==='crawler'&&!e.nw&&!e.fl)&&f.E.some(e=>e.k==='sub'&&!e.auto&&e.hp>0&&e.s-f.s<620&&e.s-f.s>90))return[null,HINT.crawl,-1];if(f.s<9000&&f.E.some(e=>e.k==='sub'&&!e.auto&&e.hp>0&&e.s-f.s<620&&e.s-f.s>90))return[null,HINT.sub,-1];if(g.sp>.12&&f.s<18600)return[null,HINT.lamp,-1];return null},
 init(cx){MOB.reset();LP=RC=GX=null;WR=[];CURT=0;LG.t=9;LG.next=6;seen={dk:0}},
 meshes:()=>({...foes(),...mobs(),...boss()}),
 units:{...MOB.units,
  moth(e,cx){const q=qlook(e.f&&len(e.f)>.1?e.f:sub(cx.f.p,e.p),e.roll||0),a=.10+.42*Math.sin(cx.time*13+(e.ph||e.id*1.7)),t=lit(e,.5+.3*Math.sin(cx.time*9+e.id));put('moth',e.p,q,1.05,t,e.id);for(const x of[1,-1])put('mothW',add(e.p,qrot(q,[x*1.7,.35,0])),qmul(q,qaxis([0,0,1],a*x)),[x*1.12,1.12,1.12],t,e.id+(x>0?.3:.6));if(cx.dt>0)jetp(cx,add(e.p,qrot(q,[0,.1,6])),e.v||Z,1.5);cx.fx.trail('mo'+e.id,add(e.p,qrot(q,[0,.1,6])),1,10,{w:.34,g:-.1,c:HOT,k:21,al:1.8,L:.13})},
  hound(e,cx){const q=qlook(e.f&&len(e.f)>.1?e.f:sub(cx.f.p,e.p),e.roll||0),t=lit(e,.45+.4*Math.sin(cx.time*5+e.id));put('hound',e.p,q,1.05,t,e.id);for(const x of[-1,1]){const p=add(e.p,qrot(q,[x*3.9,.6,3.4]));jetp(cx,p,e.v||Z,2.3);cx.fx.trail('ho'+e.id+x,p,1,12,{w:.5,g:-.2,c:HOT,k:21,al:2.6,L:.17})}},
  barge(e,cx){const{f,fx}=cx,q=qlook(e.f&&len(e.f)>.1?e.f:f.f,(e.roll||0)*.5),h=1-e.hp/e.max,t=lit(e,.7+.25*Math.sin(cx.time*3));put('barge',e.p,q,1,t,e.id);for(const x of[-1,1]){const p=add(e.p,qrot(q,[x*2.4,3.4,32]));jetp(cx,p,e.v||Z,3.6);fx.trail('ba'+e.id+x,p,1,16,{w:1.1,g:-.4,c:HOT,k:21,al:3,L:.22})}if(cx.dt>0){if(R_()<.25){const z=[-15,-5,5,15][R_()*4|0];arcs(fx,add(e.p,qrot(q,[S()*4,-4.6+S()*3,z])),add(e.p,qrot(q,[S()*7,-10+S()*2,z+S()*7])),.16,2)}if(R_()<h*.7)fx.p(2,add(e.p,qrot(q,[S()*8,S()*5,S()*24])),mul(e.v||Z,.8),.6+R_()*.4,2+R_()*3,1.6,[.08,.08,.09],.8);if(R_()<h*.5)fx.sparks(add(e.p,qrot(q,[S()*8,S()*5,S()*24])),3,[0,-1,0],50,[.6,.85,1],40)}},
  sub(e,cx){const{f,fx,time}=cx;if(e.hp<=0)return;const on=e.dk?0:1,fx_=e.m==='mast'?norm(sub(f.p,e.p)):mul(f.dir?.(e.s)||[1,0,0],-1),q=qlook([fx_[0],0,fx_[2]],0),t=[1+(e.flash||0)*2,.4,on*(.85+.25*Math.sin(time*37+e.id)),0];put('sub',e.p,q,1,t,e.id);put('subR',e.p,qaxis([0,1,0],time*1.7),1,t,e.id+.5);
   if(on&&cx.dt>0){fx.p(8,e.p,Z,.024,15,0,[.30,.66,1],.55);if(R_()<.42){const i=R_()*3|0,j=(i+1)%3,P=k=>add(e.p,qrot(q,[(k-1)*2.6,k===1?14:12,k===1?-1.2:1]));arcs(fx,P(i),P(j),.14,2.4)}if(R_()<.10)fx.sparks(add(e.p,[S()*3,-2,S()*3]),2,[0,-1,0],26,[.6,.85,1],30)}},
  gun(e,cx){const{f,fx}=cx,op=e.op||0,to=norm(sub(f.p,e.p)),q=e.dk?qmul(qlook([to[0],0,to[2]],0),qaxis([1,0,0],-.35*op)):qlook(to,0),t=[1+(e.flash||0)*2,(e.id*.377)%1,e.dk?0:.35+(e.ch||0)*1.6,0],b=qlook([to[0],0,to[2]],0);put('gunB',e.p,b,1.25,[1,.2,0,0],e.id+.5);put('gun',e.p,q,1.25,t,e.id);
   for(const x of[-1,1]){const h=add(e.p,qrot(q,[x*2.75,0,.2]));put('gunD',h,qmul(q,qaxis([0,1,0],x*op*1.25)),[-x*1.25,1.25,1.25],t,e.id+(x>0?.2:.3))}if((e.ch||0)>.02&&cx.dt>0)for(const x of[-1,1])fx.p(8,add(e.p,qrot(q,[x*1.2,.25,-10])),Z,.024,.8+2.3*e.ch,0,HOT,2.5+4*e.ch)},
  lamp(e,cx){const q=qlook(e.d,0),k=e.lt??1;put('lampB',e.p,qlook([e.d[0],0,e.d[2]],0),1.3,[1,.3,0,0],e.id+.5);put('lamp',e.p,q,1.3,[1+(e.flash||0)*2,.3,k,0],e.id);if(k>.03){const hot=(cx.f.g_.sp||0)>.02||cx.f.g_.al>0;cone(cx.fx,mad(e.p,e.d,3),e.d,560,2.6,24,hot?[1,.72,.50]:[.84,.92,1],.16*k);if(cx.dt>0)cx.fx.p(8,mad(e.p,e.d,3.4),Z,.024,9,0,[.9,.95,1],1.8*k)}},
  slab(e,cx){const u=e.t||0;put('slab',e.p,qmul(qaxis(norm([Math.sin(e.j),.4,Math.cos(e.j)]),e.j+u*1.5),[0,0,0,1]),1.7,lit(e),e.id);if(cx.dt>0&&R_()<.5)cx.fx.p(2,e.p,mul(sph(),6),.8,3,1.5,[.10,.10,.10],.5)},
  eye(){},coil(){},arm(){},core(){}},
 big:{climber:{det:.3,col:0,sw:[330,800]},night_glider:{max:24,tex:'night_foes',det:.2,col:0,sw:[70,190]},night_warden:{max:6,tex:'night_foes',det:.2,col:0,sw:[90,240]},night_crawler:{max:6,tex:'night_foes',det:.2,col:0,sw:[100,260]}},
 boss(X,cx){climber(X,cx,put)},lights,
 draw(cx){const{f,fx,C,R,time,dt,cam}=cx,g=f.g_;if(!g)return;const s=f.mode==='ring'?ZS.end:f.s,A=airAt(s),z=zoneOf(clamp(s,0,ZS.end-1)),gp=NightGpu.it;
  // 稲光の時計。停電の間は、消えて1.2秒と3.6秒で必ず1回ずつ光らせ、形を読ませる
  LG.t+=dt;const b0=g.bo.at(-1);if(b0){for(const t of[1.2,3.6])if(b0.t>=t&&b0.t-dt<t)flash(.85)}LG.next-=dt*(A[4]>.05?1:0);if(LG.next<=0){LG.next=lerp(9,4.5,A[4])*(.6+.8*R_());if(!g.bo.length)flash(.7)}
  const B=boltNow(),l=C.lines[2],W=(i,x,y,q)=>{const k=slot(i);l.x[k]=x;l.y[k]=y;l.z[k]=q},O=[0,1,2].map(i=>{const b=g.bo[i];if(!b)return[0,0,0,0];const T=b.T??BO.T,Rr=b.R??BO.R;return[b.p[0],b.p[2],Math.min(Rr,b.t*BO.V),Math.max(0,(b.t-T)*BO.V)]});
  RAINW=A[3];if(gp)gp.rain=A[3];W(0,O[0][0],O[0][1],O[0][2]);W(1,O[0][3],O[1][0],O[1][1]);W(2,O[1][2],O[1][3],O[2][0]);W(3,O[2][1],O[2][2],O[2][3]);W(4,g.D,A[3],B);{const h=hazeAt(s);W(5,...mul(A[0],h));W(6,...mul(A[1],h))}CURT=damp(CURT,f.mode==='ring'||f.X?1:0,1.1,dt);W(7,LG.az,A[2]/1100,CURT);
  // 月。稲光の間だけ、同じ向きから強く照らして影を出す
  for(let i=0;i<3;i++)sunc[i]=[.10,.14,.21][i]*A[5]*1.3+[3.4,4.3,5.6][i]*B;
  trains(cx);cars(cx);rampCars(cx);ghost(cx);if(f.mode==='ring'||f.s>ZS.end-1900)masts(f,f.X||g.bs,cx,put);if(!f.X&&(g.bs||GX))climber(g.bs||GX,cx,put);
  // 残骸: 傾いて燃える
  for(const w of WR){w.t+=dt;put('sub',add(w.p,[0,-2.4*sat(w.t*1.6),0]),qmul(w.q,qaxis([.5,0,.86],.42*sat(w.t*1.3))),1,[.42,.4,0,0],w.id);const sm=1-.72*CURT;if(dt>0&&R_()<.6*(1-.5*CURT)){fx.p(2,add(w.p,[S()*3,3,S()*3]),[S()*4,12+R_()*8,S()*4],(1.4+R_())*(1-.4*CURT),3+R_()*3,2.4*(1-.5*CURT),[.07,.07,.08],.75*sm);if(R_()<.4)fx.p(1,add(w.p,[S()*3,1+S()*3,S()*3]),[S()*4,9,S()*4],.5+R_()*.3,1.6,1.4,[.2,.2,.2],.8)}if(R_()<.18)fx.sparks(add(w.p,[S()*3,S()*4,S()*3]),5,[0,-1,0],34,[.7,.88,1],44)}WR=WR.filter(w=>w.t<12);
  if(dt>0){// 通りの湯気と、梁の反射板を照らす前の灯り
   if(z!==5&&f.mode==='rail'&&R_()<dt*22){const q=pos(C,f.s+90+R_()*380,(R_()<.5?-1:1)*(front(C,f.s+200)>0?Math.min(40,front(C,f.s+200)-14):30)*(.5+.5*R_()),5.2);fx.p(2,q,[S()*1.5,3+R_()*4,S()*1.5],2.4+R_(),4+R_()*5,2.6,[.55,.55,.55],.16)}
   if(z===4||z===3)for(const[s,e]of COOL)if(s-f.s<1100&&s-f.s>-60&&R_()<dt*7){const q=pos(C,s,e*(front(C,s)+52),4.6+COOLH);fx.p(2,[q[0]+S()*14,q[1],q[2]+S()*14],[3+S()*2,13+R_()*5,S()*3],4.5+R_()*1.5,17+R_()*6,10,[.30,.34,.39],.34)}
   if(g.al>0&&R_()<.5)fx.p(8,f.p,mul(f.f,f.vs||0),.03,13,0,[1,.86,.7],.5)}
  // 縦の雷(ボス)。1秒前から細い筋
  const X=f.X;if(X)for(const b of X.lt){const t=b.t-b.d;if(t<0)continue;const p=b.p||add(f.o,mul(f.rt,b.l)),a=add(p,[0,120,0]),c=add(p,[0,-90,0]);if(!b.on){const u=sat(t/LW);fx.strip([a,p,c],()=>.35+.9*u,ARC,()=>.6+2.6*u*(.7+.3*Math.sin(time*46)),21,.3);fx.strip([a,p,c],()=>5.2,ARC,()=>.05+.10*u,21,.1)}else{const k=1-sat((t-LW)/.4);if(k>0){arcs(fx,a,c,1.8*k+.3,4.5*k,ARC,16)}}}
  // 輪の高架から機械へ向く投光の筋。手前(自機の側)は視界をふさぐので出さない
  {const B=X||g.bs||GX;if(B&&B.act!=='die')for(let i=0;i<9;i++){const w=i*.698+.2,dw=Math.abs(((w-f.th)%6.2832+9.4248)%6.2832-3.1416);if(dw<.62)continue;const p=[B.o[0]+Math.cos(w)*214,27,B.o[2]+Math.sin(w)*214];if(g.bo.some(b=>outAt(b,p)))continue;const t=[B.o[0]+Math.sin(time*.31+i*2.1)*26,B.y+30*Math.sin(time*.23+i*1.7),B.o[2]+Math.cos(time*.27+i)*26],d=norm(sub(t,p)),l=len(sub(t,p));cone(fx,p,d,l*1.5,2.4,21,i%3===1?[1,.80,.56]:[.78,.90,1],.17);if(dt>0)fx.p(8,p,Z,.024,8,0,[.9,.95,1],1.3)}}
  // 遠くからの目印: 塔の根元から空へ伸びる投光と、機械の目からこちらを探す光
  if(f.mode==='rail'&&f.s>ZS.f){const u=smooth(ZS.f,ZS.f+900,f.s),a=f.AC;for(let i=0;i<6;i++){const w=i*1.0472+.3,p=[a[0]+Math.cos(w)*120,20,a[2]+Math.sin(w)*120],d=norm([Math.cos(w)*(.16+.14*Math.sin(time*.21+i*1.9)),1,Math.sin(w)*(.16+.14*Math.sin(time*.17+i*2.3))]);shaft(fx,p,d,900,7,70,i&1?[1,.80,.54]:[.62,.88,1],.05*u)}
   const E=g.bs||GX;if(E&&!X)for(const[i,e]of E.g[0].entries()){const d=norm(add(sub(f.p,e.p),[160*Math.sin(time*.5+i*2.1),70*Math.sin(time*.37+i*1.3)-30,160*Math.cos(time*.43+i*1.7)]));cone(fx,e.p,d,620,4,44,[1,.86,.62],.20);if(dt>0)fx.p(8,e.p,Z,.024,16,0,[1,.86,.62],2)}}
  // 停電の波: 走る先頭の輪に火花
  for(const b of g.bo){const r=b.t*BO.V;if(dt>0&&r<(b.R??BO.R)&&r>30)for(let i=0;i<2;i++){const a=R_()*6.283,q=[b.p[0]+Math.cos(a)*r,8+R_()*50,b.p[2]+Math.sin(a)*r];if(dist(q,cam.p)<520)fx.sparks(q,4,[0,-1,0],30,[.75,.9,1],46)}}
  for(const q of LG.sk){q.t+=dt;const k=1-sat(q.t/.34);if(k>0)arcs(fx,q.a,q.b,3.2*k+.2,6*k,ARC,18)}LG.sk=LG.sk.filter(q=>q.t<.34);
  MOB.draw(cx);for(const[m,A_]of Q)if(R.m[m])R.batch(m,()=>{for(const a of A_)R.inst(...a)});Q=new Map();pv=nx;nx=new Map()},
 ev(e,cx){const{f,fx,gd,cam,C}=cx,sh=v=>cam.sh=Math.max(cam.sh||0,gd.sc?.shake?gd.sc.shake(v):v),X=f.X;MOB.ev(e,cx);switch(e.t){
  case'strike':{const a=add(e.p,[60*S(),520,60*S()]);LG.sk.push({a,b:add(e.p,[0,14,0]),t:0});LG.sk.push({a:add(a,[0,-150,0]),b:add(e.p,[150*S(),200,150*S()]),t:.08});LG.at=e.p;LG.t=9;flash(1.15,Math.atan2(e.p[2]-cam.p[2],e.p[0]-cam.p[0]));sh(.5);break}
  case'subdown':{LG.at=null;const d=norm(sub(f.p,e.p));if(e.i===undefined)WR.push({p:e.p.slice(),q:qlook([d[0],0,d[2]],0),t:0,id:'wr'+(WR.n=(WR.n||0)+1)});fx.X.boom(e.p,1.15,Z,{air:1});fx.shock(e.p,150,.5,1.2);fx.light(e.p,[5200,9800,15000],230,.4);for(let i=0;i<12;i++){const q=add(e.p,mul(norm(sph()),22+R_()*26));LG.sk.push({a:add(e.p,[0,8,0]),b:q,t:.05+R_()*.12})}fx.sparks(e.p,60,[0,1,0],90,[.7,.9,1],80);fx.X.at(.18,()=>fx.X.boom(add(e.p,[0,8,0]),.7,Z,{air:1,few:1}));sh(.7);break}
  case'blackout':seen.dk=(seen.dk||0)+1;break;
  case'gunfire':fx.p(8,mad(e.p,norm(sub(f.p,e.p)),11),Z,.06,e.k===2?12:6,.2,HOT,5);break;
  case'spot':fx.p(8,f.p,mul(f.f,f.vs||0),.10,26,.3,[1,.9,.78],3);break;
  case'bump':fx.sparks(e.p,46,mul(f.f,-1),90,[1,.66,.34],70);fx.shock(e.p,50,.3,1);sh(.9);break;
  case'step':if(X)sh(.16);break;
  case'shield':fx.p(8,mad(e.p,norm(sub(f.p,e.p)),8),Z,.12,17,.4,ARC,2.6);break;
  case'part':fx.X.boom(e.p,1.5,Z,{air:1,den:.5,L:.45});fx.shock(e.p,190,.6,1.4);for(let i=0;i<5;i++)fx.X.at(.1+i*.11,()=>fx.X.boom(add(e.p,mul(sph(),13)),.6+R_()*.5,Z,{air:1,few:1,den:.5,L:.45}));sh(1);break;
  case'slip':for(let i=0;i<30;i++){const a=R_()*6.283;fx.sparks([X.o[0]+Math.cos(a)*25,X.y+S()*40,X.o[2]+Math.sin(a)*25],6,[0,1,0],70,[1,.66,.34],60)}sh(1.1);break;
  case'tear':fx.dust(e.p,3,[.13,.13,.13],9);fx.sparks(e.p,20,[0,-1,0],50,[1,.7,.4],40);break;
  case'charge':fx.p(8,e.p,Z,.4,22,.3,ARC,2);break;
  case'bolt':flash(.8,Math.atan2(e.p[2]-cam.p[2],e.p[0]-cam.p[0]));fx.light(e.p,[4200,7600,11000],150,.2);sh(.5);break;
  case'stun':fx.shock(e.p,170,.6,1.3);fx.sparks(e.p,60,[0,1,0],80,[.7,.9,1],70);sh(.7);break;
  case'bare':fx.shock(e.p,150,.6,1.2);for(let i=0;i<4;i++)fx.X.at(i*.12,()=>fx.X.boom(add(e.p,mul(sph(),17)),.8,Z,{air:1,few:1,den:.5,L:.45}));sh(.8);break;
  case'blow':fx.X.boom(e.p,e.k,Z,{air:1,few:1,den:.5,L:.45});sh(.4);break;
  case'snap':for(let i=0;i<9;i++)fx.X.at(i*.09,()=>fx.X.boom(add(e.p,[S()*26,i*8-40,S()*26]),1.7+R_(),Z,{air:1}));fx.shock(e.p,420,1,1.7);fx.light(e.p,[20000,14000,8000],420,.8);sh(1.6);break;
  case'break':fx.X.boom(e.p,4.2,Z,{});for(let i=0;i<12;i++){const a=i*.5236;fx.X.at(.05+i*.06,()=>fx.X.boom(add(e.p,[Math.cos(a)*(40+i*3),S()*16,Math.sin(a)*(40+i*3)]),1.6,Z,{air:1}))}fx.shock(e.p,520,1.1,1.8);fx.light(e.p,[26000,16000,8000],460,.9);sh(1.6);break}},
 // 効果音。合成ずみの音の高さと重ね方を変えて作る
 sound(e,au){if(MOB.sound(e,au))return true;const r=.94+R_()*.12;switch(e.t){
  case'strike':au.f('crash',null,{rate:1.7,g:3});au.f('blast_xl',null,{rate:1.25,g:3,delay:.02});au.f('blast_xl',null,{rate:.42,g:4,delay:.28});return true;
  case'subdown':au.f('blast_l',e.p,{rate:.9,near:.25,g:4});au.f('beam_end',null,{rate:.62,g:5,delay:.03});au.f('break_metal',e.p,{rate:.7,near:.2,g:4,delay:.05});return true;
  case'blackout':au.f('beam_end',null,{rate:.42,g:6,delay:.10});au.f('spool',null,{rate:.36,g:2,delay:.12});for(let i=0;i<4;i++)au.f('hit',null,{rate:.44-.05*i,g:3-i*2,delay:.22+i*.17});return true;
  case'relight':if(e.pre){au.f('spool',null,{rate:.95,g:-1})}else{au.m?.stopCue?.('spool');au.f('beam_start',null,{rate:.75,g:2});for(let i=0;i<3;i++)au.f('hit',null,{rate:.7+.12*i,g:-1-i*2,delay:.10+i*.13})}return true;
  case'near':au.f(e.dk?'warn_wall':'warn_brake',null,{rate:e.dk?1.25:1.1,g:e.dk?3:-3});return true;
  case'bump':au.f('hit',null,{rate:.7,g:4});au.f('break_metal',null,{rate:.8,g:4});return true;
  case'gunfire':if(au.lim('gf',.07))au.f('blast_m',e.p,{rate:(e.k===2?.62:.85)*r,near:.22,g:e.k===2?3:0});return true;
  case'spot':au.f('warn_pull',null,{rate:1.5,g:4});au.f('warn_brake',null,{rate:1.35,g:2,delay:.12});return true;
  case'step':au.f('break_metal',e.p,{rate:.42*r,near:.2,g:1});au.f('blast_m',e.p,{rate:.40,near:.2,g:-2});return true;
  case'shield':if(au.lim('sd',.3))au.f('hit',e.p,{rate:1.7*r,near:.3,g:-2});return true;
  case'part':au.f('blast_xl',e.p,{rate:.8,near:.2,g:5});au.f('debris_metal',e.p,{rate:.7,near:.2,g:5,delay:.1});return true;
  case'slip':au.f('break_metal',null,{rate:.36,g:6});au.f('pass_large',null,{rate:.55,g:5,delay:.05});au.f('blast_l',null,{rate:.5,g:4,delay:1.0});return true;
  case'charge':au.f('spool',e.p,{rate:1.35,near:.3,g:1});return true;
  case'bolt':au.m?.stopCue?.('spool');au.f('crash',null,{rate:1.8*r,g:1});au.f('blast_l',null,{rate:1.2,g:1});return true;
  case'tear':au.f('break_metal',e.p,{rate:.55,near:.25,g:2});return true;
  case'stun':au.f('beam_end',null,{rate:.5,g:5});au.f('blast_l',e.p,{rate:.7,near:.3,g:3});return true;
  case'bare':au.f('breach',null,{rate:.55,g:5});au.f('blast_l',null,{rate:.7,g:3});return true;
  case'open':au.f('breach',null,{rate:.40,g:5});au.f('warn_wall',null,{rate:.6,g:3,delay:.3});return true;
  case'top':au.f('warn_wall',null,{rate:.75,g:4});return true;
  case'blow':if(au.lim('bw',.1))au.f('blast_l',e.p,{rate:.8*r,near:.25,g:0});return true;
  case'snap':au.f('blast_xl',null,{rate:.5,g:7});au.f('break_metal',null,{rate:.32,g:7,delay:.05});au.f('debris_metal',null,{rate:.5,g:6,delay:.3});return true;
  case'break':au.f('blast_xl',null,{rate:.42,g:8});au.f('debris_metal',null,{rate:.45,g:7,delay:.2});au.f('beam_end',null,{rate:.36,g:5,delay:.4});return true}}};
