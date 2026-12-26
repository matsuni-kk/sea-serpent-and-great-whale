// 雲の上の面の絵・音・文言。雲は gpu.js、空と影は sky.js、材質は mats.js、形は models.js
import{SUN,Z,course,key}from'./plan.js';import{shader}from'./sky.js';import{CloudDraw}from'./gpu.js';import{dens}from'./cloud.js';import{build}from'./models.js';import{looks,SIZES}from'./mobs_look.js';import{Q as SP,mates}from'./spark.js';import{onShip}from'./ship.js';import{drawShip}from'./ship_big.js';import{RELAY,LINER,BIRDS,DOCK,BRIDGE,SPIRE,GATE,GLOW}from'./scene.js';import{bolt,WARM,COOL}from'./bolt.js';import{sound,hum,hush,thunder}from'./sound.js';import{place,at as cat}from'../track.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,qrot,qmul,qaxis,qlook,qnorm,rng}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},O3=[0,0,0],AMB=[1,.55,.14],HOT=[1,.46,.14],mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const sunc=[25,14.6,6.6],SUN0=[25,14.6,6.6],SUN1=[27,11.0,3.4];
let Q=new Map(),pv=new Map(),nx=new Map(),SC=null,gd_=null;
const put=(m,p,q,s,t,id)=>{const o=id!==undefined?pv.get(id):null;(Q.get(m)||Q.set(m,[]).get(m)).push([p,q,s,o?.[0]||p,o?.[1]||q,o?.[2]||s,t]);if(id!==undefined)nx.set(id,[p,q,s])};
const tn=(e,g=0,h=0)=>[1+(e.flash||0)*2.2,(e.id*.377)%1*.45,g,h];
// 稲光。1秒に3回までを、ここ1か所の番で守る(自機への落雷も艦の影も同じ番を通る)
const K={r:rng(31),nx:1.2,h:[],on:[]};
export const flash=(t,p,k=1,r=300,c=[1.,.90,.74])=>{K.h=K.h.filter(x=>t-x<1&&t>=x);if(K.h.length>=3||t-(K.h.at(-1)??-9)<.30)return false;K.h.push(t);K.on.push({p,t,k,r,c});return true};
const flame=(fx,p,d,v,dt,w,k,id)=>{if(dt>0){fx.p(8,p,v,.03,1.5*w,0,[1,.74,.46],14*k);fx.p(8,mad(p,d,1.2*w),v,.028,3.2*w,0,HOT,2.6*k)}fx.trail(id,p,1,11,{w:.5*w,g:-.28*w,c:HOT,k:21,al:3.4*k,L:.15})};
const plates=(fx,p,v,n,s,sp=70)=>{for(let i=0;i<n&&fx.deb.length<400;i++){const d=norm(sph()),q0=qnorm([S(),S(),S(),S()]),a=mad(p,d,2+R_()*4*s);fx.deb.push({p:a,pp:a,q:q0,pq:q0,v:add(v,mul(d,sp*(.3+R_()))),w:mul(sph(),7),s:s*(.5+R_()*.9),mesh:'k_bit'+(R_()*3|0),t:0,L:1.8+R_()*1.4,tint:1,hot:i%3?0:.7})}};
const SIZE={...SIZES,kite:1,link:1.3,saber:1.5,zep:7};
const ringOf=(fx,c,u,v,r,w,col,al,n=30)=>{const P=[];for(let i=0;i<=n;i++){const a=i/n*6.2832;P.push(add(add(c,mul(u,Math.cos(a)*r)),mul(v,Math.sin(a)*r)))}fx.strip(P,()=>w,col,()=>al,21,.3)};
// 雲を照らす灯り: 集雷塔の輪と、くぐる輪。光の出どころを必ず画面の中の物にそろえる [道のり, 位置, 色, 輪か]
let LAMPS=null;const lampsOf=C=>LAMPS||=(()=>{const m=C.main,L=[];SPIRE.forEach(([s,l,v],i)=>{if(s<Z.climb)L.push([s,place(m,s,l,v+6),i%3===1?[.34,.58,1]:[1,.60,.27],0])});GATE.forEach(([s,v,b],i)=>L.push([s,place(m,s,0,v),s<Z.climb&&!b?[1,.60,.27]:[.30,.52,1],1]));return L.sort((a,b)=>a[0]-b[0])})();
let LAMP2=null;const lamps2=C=>LAMP2||=[...DOCK.map(([s,l,v],i)=>[s,place(C.main,s,l*.90,v+(i%2?40:16)),i%2?64:76]),...BRIDGE.map(([s,l,v])=>[s,place(C.main,s,l,v-8),60])].sort((a,b)=>a[0]-b[0]);
// 盾: 針が残っている区画を包む、雷の網。撃つと面が見える
function shieldNet(cx,X){const{fx,f,time}=cx,k=X.sec,T=f.g_.T,A=X.rod.filter(e=>e.w===k&&e.hp>0);if(!A.length||!A[0].on)return;const c0=k===0?-110:k===1?11:124,h=c0>0?1:0;for(const e of A){if(R_()<.55){const s=c0+S()*56,sd=S()>0?1:-1;bolt(fx,add(e.p,[0,10,0]),onShip(T[h],[s,-4+R_()*24,sd*(31+R_()*8)]),{w:.26,k:.55+.4*R_(),c:WARM,n:4,j:.13})}}if(A.length>1&&R_()<.7)bolt(fx,add(A[0].p,[0,12,0]),add(A[1].p,[0,12,0]),{w:.3,k:.8,c:WARM,n:4,j:.10})}
const MOB=looks({put,tn,plates});
// 締まり: 明るさの倍率を区域ごとに変え、暗がりだけを青へ沈める。[道のり, 倍率]
/* 道のりごとの [位置, 露出, 締まり]。締まりは暗い側だけを沈めるので、露出を上げて光る縁を立て、締まりで影を戻す */const EX=[[0,.74,1.35],[Z.vale-300,.74,1.35],[Z.vale+500,.87,1.45],[Z.storm-2500,1,1.52],[Z.storm-500,1.05,1.70],[Z.storm+1300,1.22,1.55],[Z.storm+2700,.73,1.50],[Z.climb-600,.80,1.45],[Z.climb+300,.91,1.72],[Z.climb+1500,.76,1.37],[Z.gold,.74,1.35],[Z.boss,.74,1.35]],expoAt=s=>key(EX,s);
// 実際に面を照らす灯り: 自機と近い敵の輪郭 → 置き物に付いた灯り
let GL=null;const FILL=2.2e5,RIMK={kite:1.1,link:1.1,saber:1.1,zep:1,manta:1.25,rotor:2,jelly:1.2};
function lights(Ls,cx){const{f,cam,s}=cx,g=f.g_;if(!g||!SC)return;const c0=cam.p,z=cx.R.xd?.z||[0,0],w=mix(mix([1,.80,.62],[1,.66,.42],z[1]),[.70,.86,1],z[0]),k0=lerp(58,24,z[0]);
 // 縁の光: 見る側から見て後ろ上から手前へ当てる。影の雲の前でも、輪郭の線で読める
 const rim=(p,R,k)=>{const v=norm(sub(p,c0));Ls.push({p:[p[0]+v[0]*R,p[1]+v[1]*R+R*1.25,p[2]+v[2]*R],r:R*4.2,c:mul(w,k*R*R)})};rim(f.p,13,k0*1.1);
 /* 天空艦: 太陽が艦の向こうにあるので、こちらを向いた船腹を、雲の照り返しに見立てた青い光で起こす */const T=g.T||null;if(f.X&&T){const r=cross(T[0][1],T[0][2]),d=dot(sub(f.p,T[0][0]),r)>0?1:-1,k=1-.6*sat((f.X.act==='die'?f.X.t:0)/4);for(const[u,y,o]of[[-165,30,95],[-55,14,95],[60,8,95],[175,4,80]])Ls.push({p:onShip(T[u<0?0:1],[u,y,d*o]),r:250,c:mul([.50,.60,1],FILL*k*(f.X.sec>1?.6:1))})}
 for(const e of f.E.filter(e=>RIMK[e.k]&&e.hp>0&&!e.nw&&!e.gone&&dist(e.p,c0)<420).sort((a,b)=>dist(a.p,c0)-dist(b.p,c0)).slice(0,10))rim(e.p,Math.max(7,e.rad||7)*RIMK[e.k],k0);
 GL||=SC.flatMap(([k,p,q,,,far])=>(GLOW[k]||[]).map(o=>({p:add(p,qrot(q,o)),r:o[3],k:o[4]})));const A=[];for(const l of GL){const d=sub(l.p,c0);if(dot(d,f.f)>-40&&dot(d,d)<360000)A.push([dot(d,d),l])}A.sort((a,b)=>a[0]-b[0]);const kk=lerp(1,.42,z[0]);for(const[,l]of A.slice(0,16)){if(Ls.length>=60)break;Ls.push({p:l.p,r:l.r,c:mul([2100,980,320],l.k*kk)})}}
export default{id:'sky',big:{skyship:{max:2,det:.25,col:0,sw:[300,700]},sky_manta:{max:16,tex:'sky_foes',det:.2,col:0,sw:[70,190]},sky_rotor:{max:6,tex:'sky_foes',det:.2,col:0,sw:[90,240]},sky_jelly:{max:6,tex:'sky_foes',det:.2,col:0,sw:[90,240]}},title:'雲の上　雷雲と天空艦',win:'天空艦を墜とした',sun:SUN,sune:22,sunc,cs:[62,260,1100],gpu:CloudDraw,shader,flash,meshes:build,indoor:()=>false,canyon:()=>false,expo:cx=>expoAt(cx.f?.X?Z.boss:cx.f?.s||0),grade:cx=>[key(EX,cx.f?.X?Z.boss:cx.f?.s||0,2),.5,.6,1],lights,
 why:{落雷:'帯電が満ちる前に放つ',雷の柱:'光る柱が落ちる前に、横へ離れる',体:'編隊の間を抜ける',時間切れ:'避雷針へ帯電した一撃を通すと、盾が落ちる'},
 marks:(f,win)=>[{n:'雷雲',s:Z.storm,done:f.s>Z.climb||win,on:f.s>Z.storm&&f.s<Z.climb},{n:'夕日の雲海',s:Z.gold,done:f.s>Z.boss||win,on:f.s>Z.gold&&f.s<Z.boss},{n:'天空艦',s:Z.boss,done:win,on:!!f.X}],
 // 初めての場面でだけ、1行
 hint(f){const g=f.g_;if(!g||f.phase!=='play')return null;const z=g.z;if(z.w>0&&z.strikes<2)return[null,'溜まりすぎた　放たないと自分に落ちる',-1];if(z.zaps<9&&z.e>=SP.on&&f.targets().length)return[null,'帯電した　溜め撃ちが敵から敵へ走る',0];if(f.s<1700&&z.in&&!z.arcs)return[null,'雲に潜るほど、機体に電気がたまる',-1];if(f.s<8000&&!g.rt&&f.E.some(e=>e.k==='rotor'&&!e.nw&&e.t>1))return[null,'回転翼を片方だけ落とす　墜ちて周りを巻き込む',-1];if(f.s<13000&&!g.jl&&f.E.some(e=>e.k==='jelly'&&e.lt>.4))return[null,'光ったクラゲを撃つ　隣へ雷が走る',-1];if(z.brk<1&&z.e<SP.on&&f.s<5200&&f.E.some(e=>e.k==='link'&&e.sh&&e.t>1.2))return[null,'盾でつながった編隊　雲で帯電してから撃つ',-1];return null},
 units:{...MOB.units,
  kite(e,cx){const q=qlook(e.f,e.roll);put('k_kite',e.p,q,1.06,tn(e,.5),e.id);for(const x of[-1,1])if(cx.dt>0)cx.fx.p(8,add(e.p,qrot(q,[x*.8,-.1,5])),e.v||O3,.05,1.8,0,HOT,8);cx.fx.trail('kt'+e.id,add(e.p,qrot(q,[8.6,2.6,4])),.8,9,{w:.10,g:.3,c:[1,.95,.9],k:0,al:.5,L:.3});cx.fx.trail('ku'+e.id,add(e.p,qrot(q,[-8.6,2.6,4])),.8,9,{w:.10,g:.3,c:[1,.95,.9],k:0,al:.5,L:.3})},
  // 盾でつながる編隊: 隣どうしを雷の綱が結ぶ
  link(e,cx){const{f,fx,time}=cx,q=qmul(qlook(e.f,e.roll*.4),qaxis([0,0,1],time*1.6+e.ph)),A=mates(f,e),i=A.indexOf(e),n=A[(i+1)%A.length],z=e.sh?.55+.45*Math.sin(time*9+e.ph):0;put('k_link',e.p,q,1.12,tn(e,z),e.id);flame(fx,mad(e.p,e.f,-5.2),mul(e.f,-1),e.v||O3,cx.dt,1.1,.8,'lk'+e.id);
   if(e.sh&&n&&n!==e&&!(A.length===2&&i)){const L=dist(e.p,n.p);if(L<160){bolt(fx,e.p,n.p,{w:.34,k:.62,c:WARM,n:4,j:.09});fx.strip([e.p,n.p],()=>1.5,WARM,()=>.55,21,.15)}}
   e.wd=damp(e.wd||0,0,7,cx.dt);if(e.sh){const c=norm(sub(cx.cam.p,e.p)),u=norm(cross(c,[0,1,0])),v=cross(u,c);ringOf(fx,e.p,u,v,10.5+.4*Math.sin(time*7+e.ph),.16+.5*e.wd,WARM,.8+7*e.wd,26);if(e.wd>.1&&R_()<.8)for(let k=0;k<2;k++){const a=R_()*6.28,b=a+.8+R_();bolt(fx,add(e.p,add(mul(u,Math.cos(a)*10.5),mul(v,Math.sin(a)*10.5))),add(e.p,add(mul(u,Math.cos(b)*10.5),mul(v,Math.sin(b)*10.5))),{w:.2,k:e.wd,c:WARM,n:3,glow:0})}}},
  saber(e,cx){const q=qlook(e.f,e.roll);put('k_saber',e.p,q,1.05,tn(e,.5),e.id);for(const x of[-1,1])flame(cx.fx,add(e.p,qrot(q,[x*3.15,0,9])),mul(e.f,-1),e.v||O3,cx.dt,1.05,1,'sb'+e.id+x)},
  zep(e,cx){const{fx,dt}=cx,q=qlook(e.f,e.roll*.35),h=1-e.hp/e.max;put('k_zep',e.p,q,1,[1+(e.flash||0)*1.4,.2,.5,h>.5?(h-.5)*.4:0],e.id);for(const x of[-1,1])put('k_prop',add(e.p,qrot(q,[x*14.6,-10.2,6.6])),qmul(q,qmul(qaxis([1,0,0],1.5708),qaxis([0,1,0],cx.time*17*x))),.12,[1,.1,0,0],e.id+.1*x);if(dt>0){const o=qrot(q,[S()*8,S()*7,S()*28]);if(R_()<h*.7)fx.p(1,add(e.p,o),mul(e.v||O3,.8),.6+R_()*.5,2.4+R_()*3,1.8,[.07,.07,.08],.8);if(R_()<h*.5)fx.sparks(add(e.p,o),2,norm(o),50,HOT,40)}if(R_()<.12){const t=add(e.p,qrot(q,[0,1,-47]));bolt(fx,t,add(t,mul(sph(),13)),{w:.2,k:.5,c:WARM,n:3})}},
  rod(){},turret(){},core(){}},
 boss(X,cx){const f=cx.f;if(!f.g_.T)return;drawShip(cx,f.g_.T,X);shieldNet(cx,X)},
 draw(cx){const{f,fx,R,C,dt,cam,time}=cx,g=f.g_;if(!g)return;const X=R.xd,s=f.s,z=g.z,st=smooth(Z.storm-250,Z.storm+250,s)*(1-smooth(Z.climb+1250,Z.climb+1950,s)),red=smooth(Z.climb+1500,Z.gold,s),play=f.phase==='play';gd_=cx.gd;
  // ---- 区域の光 ----
  X.z=[st,red,0,smooth(Z.climb-200,Z.climb+500,s)*(1-smooth(Z.climb+1100,Z.climb+1750,s))];const sa=Math.max(st,.88*smooth(Z.storm-1700,Z.storm-600,s)*(1-smooth(Z.climb+1250,Z.climb+1950,s)));X.am=mix(mix([.24,.38,.88],[.036,.066,.150],sa),[.34,.40,.86],red*(1-st));X.ab=mix([.055,.09,.23],[.007,.013,.034],sa);
  const ic=Math.max(dens(C,cam.p),dens(C,f.p)*.8);X.inC=damp(X.inC,ic,ic>X.inC?9:3.5,dt);if(!(X.inC>=0&&X.inC<=1))X.inC=0;/* 起動直後に視点が未定のコマがある。1度でも数でない値が残ると画面全体が白く壊れる */const vl=smooth(Z.vale-500,Z.vale+500,s)*(1-smooth(Z.storm-1200,Z.storm-300,s));/* 雲の谷: 塔の影の中。青い日陰に、塔の上だけ金色 */if(vl>0){X.am=mix(X.am,[.15,.35,1.02],vl);X.ab=mix(X.ab,[.040,.098,.30],vl)}for(let i=0;i<3;i++)sunc[i]=lerp(SUN0[i],SUN1[i],red)*(1-.30*vl);
  const l=C.lines[2],q0=Math.round(.09*(l.N-1));l.x[q0]=st;l.y[q0]=red;l.z[q0]=X.inC;
  const at=(a,b,v)=>f.P(Math.min(s+a,C.L-50),b,v);X.fl=[];
  // 谷と雲海: 船着き場・灯台・橋の灯りが、影の雲に暖かい光だまりを作る
  if(st<.5&&s<Z.storm)for(const[s0,p,r]of lamps2(C)){const d=s0-s;if(d<-60||d>760||X.fl.length>1)continue;X.fl.push({p,r,c:[1,.56,.22],k:(1-st*2)*smooth(-60,40,d)*(1-smooth(560,760,d))*(11+.8*Math.sin(time*2.3+s0)),f:3.2e-5})}
  if(sa>.02){// 雲の奥で脈打つ帯電の芯。左右交互に置き、壁の丸みを横から照らす
   const L=[];for(const[s0,p,c,g]of lampsOf(C)){const d=s0-s;if(d<-60||d>620||s0<Z.storm-900)continue;const a=smooth(-60,30,d)*(1-(g&&s0>Z.climb?smooth(210,340,d):smooth(420,600,d)));if(a>.01)L.push([a*(g?.8:1),{p,r:g?64:86,c,k:sa*a*(g?(s0>Z.climb?3.8:7)+1.4*Math.sin(time*5-s0*.012):6.8+2.6*Math.sin(time*2.1+s0)*Math.sin(time*1.3+s0*.7)),f:3.6e-5}])}L.sort((a,b)=>b[0]-a[0]);for(const q of L.slice(0,2))X.fl.push(q[1]);const up=smooth(Z.climb-100,Z.climb+900,s)*(1-smooth(Z.climb+1700,Z.climb+2100,s));if(up>0){X.am=mix(X.am,[.10,.17,.46],up);X.ab=mix(X.ab,[.030,.052,.16],up)}/* 急上昇: 縦穴の先だけが夕日で明るく、手前は青紫に沈む */X.fl.push(up>.02?{p:at(215,-4,26),r:88,c:[1,.64,.34],k:up*(.9+5.0*smooth(Z.climb+900,Z.climb+1600,s)),f:4e-5}:{p:at(620,-20,50),r:380,c:[.12,.18,.34],k:st*3.2,f:1e-6});
   if(time>K.nx&&s>Z.storm-1500&&f.phase!=='dying'&&!(f.t-(g.show||-9)<1.4&&g.show)){const L=(K.r()<.5?-1:1)*(90+K.r()*170),tw=K.r()<.72&&SPIRE.find(q=>q[0]>s+170&&q[0]<s+820&&q[0]<Z.climb),p=tw?place(C.main,tw[0],tw[1],tw[2]+88):at(260+K.r()*520,L,20+K.r()*150);if(flash(time,tw?add(p,[0,-20,0]):p,1)){thunder(cx.au,{g:.22+K.r()*.16,r:.55+K.r()*.3,pan:L/200,delay:.12+K.r()*.4});if(tw)K.st={a:add(p,[S()*70,190+R_()*90,S()*70]),b:p,t:time};else if(K.r()<.7)K.st={a:add(p,[S()*60,120+R_()*90,S()*60]),b:add(p,[S()*50,-120-R_()*60,S()*50]),t:time}}K.nx=time+(K.r()<.35?.36+K.r()*.1:1.5+K.r()*1.7)}}
  if(K.nx>time+5)K.nx=time;K.on=K.on.filter(e=>time-e.t<.7&&time>=e.t);for(const e of K.on.slice(-1)){const a=time-e.t,v=a<.05?1:Math.exp(-(a-.05)*9)*(a>.11&&a<.17?1.5:1);X.fl.unshift({p:e.p,r:e.r,c:e.c,k:v*7.5*e.k,f:2.6e-5})}
  if(K.st&&time-K.st.t<.28&&time>=K.st.t){const u=1-(time-K.st.t)*3;bolt(fx,K.st.a,K.st.b,{w:2.6*u,k:1.7,c:WARM,br:7,n:6,j:.13});bolt(fx,K.st.a,K.st.b,{w:1.1*u,k:1.1,c:COOL,br:3,n:6,j:.17})}
  // ---- 大きさを教える物 ----
  SC||=(()=>{const m=C.main,L=[];RELAY.forEach(([a,b,c,d],i)=>L.push(['k_relay',place(m,a,b,c),qaxis([0,1,0],d),1,[1,.72+i*.03,.8,0],2600]));
   // 航路に沿って向きをそろえる物: 船着き場・吊り橋・灯りの輪。集雷塔は真っすぐ立つ
   const al=(s,v,rot)=>{const a=place(m,s-12,0,v),b=place(m,s+12,0,v);return qmul(qlook(norm(sub(b,a)),0),qaxis([0,1,0],rot))},fl=(s,rot)=>{const a=place(m,s-12,0,0),b=place(m,s+12,0,0);return qmul(qlook(norm([b[0]-a[0],0,b[2]-a[2]]),0),qaxis([0,1,0],rot))};
   DOCK.forEach(([a,b,v,d],i)=>L.push([i%2?'k_light':'k_dock',place(m,a,b,v),fl(a,(b>0?Math.PI:0)+d),1,[1,.60+i*.037,.7,0],2400,1]));BRIDGE.forEach(([a,b,v,d],i)=>L.push(['k_bridge',place(m,a,b,v),fl(a,d),1,[1,.66+i*.09,.7,0],2600,1]));
   SPIRE.forEach(([a,b,v],i)=>L.push(['k_spire',place(m,a,b,v),qaxis([0,1,0],i*1.1),1,[1,.1+i*.031,a<Z.climb?.75:.42,0],2400,2]));GATE.forEach(([a,v],i)=>L.push(['k_gate',place(m,a,0,v),al(a,v,0),1,[1,.62+i*.02,.8,0],1600,3,a]));return L})();
  SC.forEach(([k,p,q,sz,t,far,fix,s0],i)=>{if(!fix||dist(p,cam.p)>far)return;const w=fix===1?[0,1.6*Math.sin(time*.35+i),0]:[0,0,0];put(k,add(p,w),q,sz,[t[0],t[1],fix===2?t[2]*(.72+.28*Math.sin(time*3+i*1.7)):fix===3?.55+.45*Math.sin(time*5-s0*.012):t[2],0],'st'+i)});
  // 夕日の雲海: 同じ側の塔どうしを、たるんだ電線がつなぐ。ときどき雷が渡る
  if(s>Z.gold-600&&s<Z.boss)for(let i=0;i+2<SPIRE.length;i++){const a=SPIRE[i],b=SPIRE[i+2];if(a[0]<Z.gold||b[0]<s-60||a[0]>s+1500)continue;for(const y of[62,30]){const A=place(C.main,a[0],a[1],a[2]+y),B=place(C.main,b[0],b[1],b[2]+y),P=[];for(let j=0;j<=12;j++){const u=j/12;P.push(add(mix(A,B,u),[0,-34*4*u*(1-u)*.5,0]))}fx.strip(P,()=>.24,[.10,.09,.10],()=>.9,0,.3);if(y===62&&(time*.9+i*.37)%2.6<.16)bolt(fx,A,P[4],{w:.5,k:1.1,c:WARM,br:2,n:5,j:.08})}}
  for(const[k,p,q,sz,t,far,fix]of SC)if(!fix&&dist(p,cam.p)<far)put(k,add(p,[0,3*Math.sin(time*.4+p[0]),0]),qmul(qaxis([1,0,0],.012*Math.sin(time*.5+p[2])),q),sz,[t[0],t[1],.55+.45*Math.sin(time*2+p[0]),0],'rl'+(p[0]|0));
  LINER.forEach(([a,b,v,h,o],i)=>{const d=a-s;if(d<-500||d>2400)return;const c=cat(C.main,a),p0=place(C.main,a,b,v),t=(time*.11+i*1.7),dir=qrot(qaxis([0,1,0],h),[c.hx,0,c.hz]),p=add(mad(p0,dir,((time*7)%240)-120+0),[0,2.5*Math.sin(time*.5+i),0]),q=qlook(norm(add(dir,[0,.02*Math.sin(t*3),0])),.03*Math.sin(time*.37+i*2));put('k_liner',p,q,1,[1,.62+.05*i,.7,0],'ln'+i);if(o)fx.strip([add(p,qrot(q,[0,-4,-70])),add(p,qrot(q,[0,-46,-92])),add(p,qrot(q,[0,-130,-104]))],()=>.12,[.5,.5,.55],()=>.35,0,.3)});
  BIRDS.forEach(([a,b,v,n,h],i)=>{const d=a-s;if(d<-120||d>1100)return;const c=cat(C.main,a),adv=(1100-d)*.20,D=qrot(qaxis([0,1,0],h),[c.hx,0,c.hz]),r=cross(D,[0,1,0]),p0=add(place(C.main,a,b,v),mul(D,adv)),q=qlook(D,0);for(let k=0;k<n;k++){const e=k?((k+1>>1)*(k&1?1:-1)):0,w=6.4+(k*7%5)*.35,ph=time*w+k*.55,p=add(mad(mad(p0,r,e*3.1+.6*Math.sin(time*.8+k)),D,-Math.abs(e)*3.0),[0,.7*Math.sin(time*1.1+k*1.3)+.16*Math.sin(ph+1.6),0]),a=.18+.62*Math.sin(ph);put('k_bird',p,q,1.7,[.9,.7,0,0],'bd'+i+'_'+k);put('k_wr',p,qmul(q,qaxis([0,0,1],a)),1.7,[.9,.7,0,0],'br'+i+'_'+k);put('k_wl',p,qmul(q,qaxis([0,0,1],-a)),1.7,[.9,.7,0,0],'bl'+i+'_'+k)}});
  // ---- 嵐の奥の艦の影 ----
  if(!f.X&&s>13000&&s<14900&&g.sl!==undefined){g.sx=damp(g.sx??g.sl,g.sl,.8,dt);const u=s-14320,c=at(470,g.sx,30+Math.max(0,u-150)*.14),F=norm(add(f.f,mul(f.rt,-.55*Math.sign(g.sx)))),U=norm(sub([0,1,0],mul(F,F[1])));drawShip(cx,[[c,F,U],[c,F,U]],null,1)}
  // ---- 帯電した機体: 翼の端の放電 → 機体を這う雷 → 満ちたら全身 ----
  if(play||f.phase==='dying'){const e=z.e,J=f.p,G=cx.G,tip=x=>fx.X?.tip?fx.X.tip(cx.J,x,G.rig):add(J,mul(f.rt,x*9));let A,B;try{A=tip(-1);B=tip(1)}catch{A=mad(J,f.rt,-9);B=mad(J,f.rt,9)}const v=mul(f.f,f.vs||0);z.g=damp(z.g||0,e,10,dt);const on=e>=SP.on,ov=z.w>0;
   if(e>.12)for(const T of[A,B]){if(R_()<e*1.1)bolt(fx,T,add(T,add(mul(f.f,-3-R_()*7),mul(sph(),1.5+3.5*e))),{w:.05+.06*e,k:.35+.7*e,n:3,j:.24});if(dt>0)fx.p(8,T,v,.03,.8+2.4*e,0,COOL,3+13*e)}
   if(on&&R_()<.55)bolt(fx,R_()<.5?A:B,add(J,add(mul(f.f,S()*6),mul(f.up,S()*1.2))),{w:.07,k:.8,n:4,j:.16});if(on&&R_()<.35)bolt(fx,A,B,{w:.06,k:.7,n:5,j:.10});
   if(ov){const u=z.w/SP.warn;for(let i=0;i<3;i++){const a=add(J,mul(norm(sph()),lerp(26,12,u)));bolt(fx,a,J,{w:.09+.12*u,k:.9+u,n:4,j:.2})}const top=add(J,add(mul(f.f,30),[0,150,0]));if(R_()<.35+.6*u)bolt(fx,top,add(J,mul(sph(),6)),{w:.12+.2*u,k:.5+.8*u,c:WARM,n:6,j:.10});ringOf(fx,J,f.rt,f.up,lerp(24,6,u),.12+.2*u,WARM,2+6*u)}
   if(z.in&&dt>0&&play){for(const T of[A,B])if(R_()<.7)fx.p(3,T,mul(f.f,(f.vs||0)*.75),.22+R_()*.15,.5,2.2,mix([.80,.76,.74],[.20,.23,.30],st),.10);if(R_()<.6)fx.p(0,add(J,add(mul(f.f,20+R_()*60),add(mul(f.rt,S()*26),mul(f.up,S()*14)))),mul(f.f,-20),.5,.05,0,COOL,5+16*e)}}
  play&&!cx.demo?hum(cx.au,z.e,z.w>0,dt):hush();
  // 帯電した弾
  for(const b of f.A)if(b.el&&b.k===1&&!b.gone){for(let i=0;i<3;i++)bolt(fx,b.p,add(b.p,mul(sph(),7+5*b.el)),{w:.12,k:1,n:3,j:.2});if(dt>0)fx.p(8,b.p,b.v,.03,8*b.el,0,COOL,12)}
  // 走った雷は0.3秒残る
  ARC=ARC.filter(a=>(a.t+=dt)<.30);for(const a of ARC){const k=1-a.t/.30;bolt(fx,a.a,a.e?.p||a.b,{w:.75*k,k:1.9*k,c:COOL,br:k>.5?2:0,n:5,j:.11})}
  // 落雷の柱: 細い光の筋と、縮む輪 → 落ちる
  for(const b of z.poles){const P=v=>f.P(b.s,b.l,v),u=sat(b.t/b.T);if(b.t<b.T){fx.strip([P(-60),P(10),P(120)],()=>.30+.5*u,WARM,i=>[.5,1.6,.5][i]*(1+3*u)*(.7+.3*Math.sin(time*50)),21,.2);if(R_()<.25+.7*u)bolt(fx,P(130),P(-50),{w:.10+.16*u,k:.3+.7*u,c:WARM,n:6,j:.04});ringOf(fx,P(f.h),f.rt,f.up,lerp(22,6.5,u),.25,WARM,1.2+4*u);if(b.src?.p&&b.src.hp>0)bolt(fx,add(b.src.p,[0,12,0]),P(130),{w:.3,k:.6*u,c:WARM,n:6,j:.10})}else{const k=1-sat((b.t-b.T)/.26);if(k>0)bolt(fx,P(190),P(-70),{w:1.7*k,k:2.2*k,c:WARM,br:3,n:6,j:.05})}}
  MOB.dead(cx);
  for(const[m,A]of Q)if(R.m[m])R.batch(m,()=>{for(const a of A)R.inst(...a)});Q=new Map();pv=nx;nx=new Map()},
 sound,
 // ---- 計器: 画面の縁の青白い筋。数字は出さない ----
 hud(h,f,dt){const z=f.g_?.z;if(!z)return;const g=h.g,W=h.W,H=h.H,e=z.e;z.hg=damp(z.hg||0,e,8,dt);const k=z.hg;if(k<.06)return;const on=z.e>=SP.on,ov=z.w>0,t=performance.now()/1000,a=(on?.75:.42)*sat(k*1.4)*(ov?.7+.3*Math.sin(t*38):1);g.save();g.globalCompositeOperation='lighter';
  for(const sd of[0,1]){const x0=sd?W:0,q=sd?-1:1,G=g.createLinearGradient(x0,0,x0+q*W*(.05+.05*k),0);G.addColorStop(0,`rgba(120,190,255,${.34*a})`);G.addColorStop(1,'rgba(120,190,255,0)');g.fillStyle=G;g.fillRect(sd?W*.88:0,0,W*.12,H);
   // 下から上へ、溜まった分だけ雷の筋が伸びる
   const top=lerp(H*.97,H*.06,k),n=26;for(let j=0;j<(on?2:1);j++){g.beginPath();for(let i=0;i<=n;i++){const u=i/n,y=lerp(H*.97,top,u),x=x0+q*(9+j*7+(Math.sin(i*2.3+Math.floor(t*22)*1.7+j*5)+Math.sin(i*5.1+Math.floor(t*22)*.9))*(2.2+3.6*k));i?g.lineTo(x,y):g.moveTo(x,y)}g.strokeStyle=`rgba(215,238,255,${a*(j?.5:.95)})`;g.lineWidth=on?2.4:1.6;g.shadowColor='rgba(110,180,255,.9)';g.shadowBlur=10;g.stroke()}
   // 走る量の目印(6割)
   const y6=lerp(H*.97,H*.06,SP.on);g.shadowBlur=0;g.fillStyle=`rgba(230,242,255,${on?.95:.45})`;g.fillRect(sd?W-26:6,y6-1,20,on?3:1.5)}g.restore()},
 ev(e,cx){MOB.ev(e,cx);const{f,fx,gd,cam,time}=cx,sc=gd.sc,sh=v=>cam.sh=Math.max(cam.sh||0,sc.shake(v)),J=f.p;switch(e.t){
  case'arc':ARC.push({a:e.a,b:e.b,e:e.e,t:0});fx.light(e.b,[2600,4200,6200],90,.14);fx.sparks(e.b,14,norm(sph()),80,COOL,60);fx.p(8,e.b,O3,.10,18,.3,COOL,9);break;
  case'zapn':fx.shock(e.p,60+e.n*16,.34,1.0);sh(.16+.06*e.n);break;
  case'wardbreak':{for(const p of e.A){fx.shock(p,46,.32,1.2);fx.sparks(p,26,norm(sph()),110,WARM,70);for(let i=0;i<3;i++)bolt(fx,p,add(p,mul(norm(sph()),26)),{w:.3,k:1.4,n:4,j:.18})}flash(time,e.p,.45,160,[.62,.82,1]);sh(.55);break}
  case'ward':if(e.e)e.e.wd=1;fx.sparks(e.p,3,norm(sub(J,e.p)),70,WARM,30);break;
  case'ready':fx.shock(J,20,.3,.8);fx.p(8,J,mul(f.f,f.vs||0),.14,22,.4,COOL,5);break;
  case'discharge':fx.light(e.p,[2400,3800,5600],60,.1);for(let i=0;i<5;i++)bolt(fx,e.p,add(e.p,add(mul(f.f,8+R_()*20),mul(sph(),9))),{w:.14,k:1.4,n:4,j:.2});sh(.22);break;
  case'strike':{const p=e.p;if(flash(time,add(p,[0,60,0]),1.1,300))gd.fl=Math.max(gd.fl,e.self?.14:.05);fx.light(p,[8000,7200,5600],150,.16);if(e.self){ARC.push({a:add(p,[S()*20,190,S()*20]),b:p,t:0});fx.sparks(p,50,f.up,120,WARM,90)}else fx.sparks(f.P(e.s,e.l,-14),20,f.up,90,WARM,70);sh(e.self?.9:.45);break}
  case'reveal':flash(time,add(e.p,add(mul(f.f,190),mul(f.rt,Math.sign(e.l)*130))),1.25,460,[.72,.84,1]);K.st={a:add(e.p,add(mul(f.f,210),[0,190,0])),b:add(e.p,add(mul(f.f,170),[S()*60,-90,0])),t:time};sh(.3);break;
  case'shieldfall':flash(time,e.p,.8,300,[.62,.82,1]);fx.shock(e.p,170,.6,1.6);fx.shock(e.p,90,.4,1.2);for(let i=0;i<14;i++)bolt(fx,e.p,add(e.p,mul(norm(sph()),70+R_()*50)),{w:.5,k:1.4,n:5,j:.16});sh(.9);break;
  case'secfall':for(let i=0;i<6;i++)fx.X.at(i*.11,()=>fx.X.boom(add(add(e.p,mul(norm(sub(e.p,f.p)),46)),mul(sph(),34)),1+R_(),mul(f.f,f.vs*.6),{air:1}));sh(.9);break;
  case'blow':fx.X.boom(e.p,1.0*e.k,mul(f.f,f.vs*.92),{air:1});sh(.4);break;/* 艦と一緒に流す: 置き去りにすると、煙が自機の通り道へ来て、折れる艦が見えない */
  case'break':fx.X.boom(e.p,1.9,mul(f.f,f.vs*.95),{air:1});flash(time,e.p,1.4,420);sh(1);break;
  case'gunfire':if(e.i===9&&f.X)f.X.core.b_t=0;break;
  case'part':plates(fx,e.p,mul(f.f,(f.vs||0)*.7),e.k==='rod'?14:26,e.k==='rod'?1.6:2.4,80);fx.X.boom(e.p,e.k==='rod'?1.0:e.k==='core'?1.2:1.6,mul(f.f,(f.vs||0)*(e.k==='core'?.97:.7)),{air:1});break;
  case'kill':{const q=SIZE[e.k];if(!q||e.bo)break;const v=mul(e.v||O3,.5);plates(fx,e.p,v,e.k==='zep'?46:e.k==='saber'?9:6,q*.8,e.k==='zep'?90:75);if(e.k==='zep'){for(let i=0;i<8;i++)fx.X.at(.05+i*.09,()=>fx.X.boom(add(mad(e.p,v,.05+i*.09),[S()*12,S()*10,S()*30]),.8+R_()*.7,v,{air:1,few:1}));fx.X.boom(e.p,1.9,v,{air:1});sh(.9)}break}}},
};
let ARC=[];
