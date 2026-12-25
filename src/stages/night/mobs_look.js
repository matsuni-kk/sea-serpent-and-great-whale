// 道中だけの敵3種類(glider・warden・crawler)の仮の形・動く部分・見た目の合図・音。動きは mobs.js
// 本番の姿は Tripoの立体(assets/boss/night_<名前>)を R.big で置く。骨の動きは下の units。kit の形は、立体が無い時・同時の最大数を超えた時の代わりと、取れた部品に使う
import{Hull,M,oct,both}from'./hull.js';import{FX as X}from'./foe.js';import{ry,rz}from'../../kit.js';import{add,sub,mul,mad,cross,norm,sat,qrot,qmul,qaxis,qlook,qbasis}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,Z=[0,0,0],HOT=[1,.34,.08],AMB=[1,.58,.22],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],GS=1.25;
export function build(){const O={},put=(k,seed,f)=>{const K=new Hull(seed);f(K,K.r);O[k]=K.out()},flat=(x,y,z)=>[x,-z,y];
 // 紙飛行機: 折り目の立った三角の胴と、付け根で動く羽
 put('glider',61,K=>{const P={g:.04,h:.06,b:.04,min:.8,max:2.4,skip:0},t=(w,h)=>[[0,-h],[w,h*.25],[0,h*.45],[-w,h*.25]];K.loft([[-5.4,t(.06,.08)],[-1.6,t(.55,1.0)],[3.6,t(1.0,1.9)],[4.8,t(.7,1.3)]],P);K.rod([0,-.08,-5.5],[0,-1.92,3.6],.07,M.steel,5);both(e=>{K.rod([e*.1,.06,-5.4],[e*1.0,.5,3.6],.07,M.steel,5);K.cb([e*.30,.18,-3.6],[.05,.09,.7],M.amber,.02,ry(-e*.12))});K.bell([0,-.1,4.9],ZA,.5,.7)});
 put('gliderW',62,K=>{K.prism([[0,-4.6],[4.1,3.4],[3.7,4.4],[0,4.0]],-.06,.06,M.foe,flat);K.prism([[.5,-2.6],[2.6,2.9],[.5,3.3]],.06,.12,M.hull,flat);K.rod([0,0,-4.7],[4.15,0,3.5],.09,M.steel,5);K.rod([0,0,-1.6],[3.75,.02,4.3],.05,M.steel,4);K.cb([3.9,0,3.9],[.14,.10,.5],M.amber,.03)});
 // 警備機: 左右に羽根車を持つ胴・首を振る灯りの筒・左右の装甲板
 put('warden',63,K=>{const P={g:.07,h:.16,b:.09,min:1,max:2.8};K.loft([[-1.2,oct(3.3,2.5,.35,.4)],[2.2,oct(3.9,2.9,.35,.4)],[5.2,oct(2.6,2.0,.35,.5)],[6.8,oct(1.2,1.0,.35,.6)]],P);K.lathe([0,0,-1.2],[0,0,-1],[[0,3.1],[.9,3.0],[.9,2.7],[.2,2.6]],M.steel,26);
  both(e=>{const c=[e*6.6,.4,1.6];K.cb([e*4.2,.4,1.6],[1.0,.5,1.1],M.hull,.12);K.lathe(c,YA,[[-1.1,2.1],[-.8,2.5],[.9,2.5],[1.3,2.2],[1.3,1.95],[-.8,2.1],[-1.1,2.1]],M.foe,24);for(let i=0;i<7;i++){const a=i/7*6.283;K.cb([c[0]+Math.cos(a)*1.1,c[1],c[2]+Math.sin(a)*1.1],[.95,.08,.26],M.steel,.02,ry(-a))}K.lathe(c,YA,[[-.9,0],[-.7,.5],[.8,.4],[1,0]],M.raw,10);K.cb([e*9.0,.5,1.6],[.12,.34,.5],M.amber,.03);K.cb([e*2.2,3.1,.6],[.34,.16,.34],M.amber,.05);K.pipe([[e*3.0,-1.8,1],[e*4.4,-2.4,2],[e*5.0,-.8,2.2]],.16,M.steel,6)});
  K.cb([0,-2.9,2.4],[1.6,.4,2.0],X.haz,.08);K.bell([0,.6,6.7],ZA,.8,1)});
 put('wardenL',64,K=>{K.lathe(Z,ZA,[[-2.0,2.45],[-2.3,2.55],[-2.3,2.3],[-1.7,2.2],[1.2,2.0],[1.9,1.2],[2.0,0]],M.foe,26);K.lathe(Z,[0,0,-1],[[1.9,2.25],[2.05,0]],X.lens,26);for(let i=0;i<4;i++)K.lathe([0,0,i*.4],ZA,[[0,2.1],[0,2.4],[.14,2.4],[.14,2.1]],M.steel,20)});
 put('wardenS',65,K=>{for(const[x,z,a,w]of[[-.75,-.35,.42,.85],[-2.15,-.75,.14,.75]]){K.cb([x,0,z],[w,2.75,.20],M.foe,.12,ry(a));K.cb([x,0,z-.22],[w*.7,2.1,.08],M.hull,.04,ry(a))}K.cb([-2.82,0,-.86],[.09,2.5,.24],X.haz,.02);for(const y of[-2,2])K.lathe([0,y-.4,0],YA,[[0,.4],[.8,.4]],M.steel,10)});
 // クモ: 平たい胴・腹の丸い灯り・2本ずつ4組の脚。壁に付く側が -y
 put('crawler',66,K=>{const P={g:.06,h:.14,b:.08,min:.9,max:2.6};K.loft([[-4.6,oct(1.3,.6,.35,.1)],[-2.6,oct(2.7,1.15,.35,.2)],[.8,oct(3.1,1.35,.35,.25)],[2.4,oct(1.6,.8,.35,.2)]],P);K.loft([[2.2,oct(1.5,.8,.35,.3)],[4.4,oct(2.9,1.5,.35,.7)],[7.4,oct(2.4,1.3,.35,.8)],[9.0,oct(1.0,.6,.35,.7)]],P);
  K.lathe([0,-1.0,-1.0],[0,-1,0],[[0,2.0],[.3,2.0],[.4,1.75],[.1,1.6]],M.steel,22);K.lathe([0,-1.0,-1.0],[0,-1,0],[[0,1.62],[.35,1.35],[.62,.8],[.72,0]],M.amber,20);both(e=>{K.eye([e*.55,.35,-4.5],norm([e*.3,.1,-1]),.30);K.eye([e*1.25,.45,-3.8],norm([e*.7,.15,-1]),.22);K.pipe([[e*1.2,1.4,-1.6],[e*1.5,2.1,1],[e*1.3,1.9,4]],.14,M.steel,6);K.cb([e*1.4,2.1,5.8],[.10,.12,1.0],M.amber,.03)});K.cb([0,1.6,-.6],[.8,.12,1.3],X.haz,.03)});
 put('crawlerL',67,K=>{for(const[a,b]of[[-3.6,-1.0],[-.9,.9]]){const h=[0,0,b*.5],k=[3.9,3.0,a*.55+b*.3],n=[6.6,1.2,a*.9],p=[8.6,-2.3,a*1.15];K.rod(h,k,.42,M.hull,8,true);K.rod(k,n,.34,M.foe,8,true);K.rod(n,p,.24,M.steel,8,true);K.lathe([k[0],k[1],k[2]-.5],ZA,[[0,0],[0,.62],[1.0,.62],[1.0,0]],M.steel,12);K.rod([1.0,.9,b*.45],[3.2,3.3,a*.42+b*.3],.12,M.steel,5);K.lathe(p,YA,[[-.1,.7],[.25,.55],[.4,.2]],M.raw,10)}});
 return O}
// 立体を置けたら true。loc=骨ごとの回転 all=[白く光る,焦げ,灯,赤熱]
const SC={glider:1.38,warden:1.38,crawler:1.33},big=(cx,e,p,q,loc,all,st)=>{const B=cx.R?.big,k='night_'+e.k,s=B?.S[k];if(!s||s.c>=s.max)return false;const c=SC[e.k];B.put(k,B.pose(k,p,q,c,loc),c,all,st||{},e.id);return true};
// ---- 動きの部品。基準は 手本から取った基準.md の2節(溜め→一気に振る→止まる→余韻、部位は胴から先へ遅れる)
// 時刻表どおりに動かす: [[時刻,値,緩急],…]。緩急が正なら加速して止まる、負なら減速して入る、無ければなめらか
export const key=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const[a,x]=K[i-1],[b,y,p=0]=K[i],u=(t-a)/(b-a);return x+(y-x)*(p>0?u**p:p<0?1-(1-u)**-p:u*u*(3-2*u))}return K.at(-1)[1]};
// ばね: 遅れて付いていき、行き過ぎてから戻る
export const spr=(o,k,to,w,z,dt)=>{let x=o[k]??to,v=o[k+'v']||0;const n=Math.max(1,Math.ceil(dt*w/.4)),h=dt/n;for(let i=0;i<n;i++){v+=(w*w*(to-x)-2*z*w*v)*h;x+=v*h}o[k]=x;o[k+'v']=v;return x};
// 待っている間の上下。周期T秒、d秒遅れ。行きは速く、戻りはゆっくり
const idle=(t,T,d=0)=>{const a=(t-d)/T*6.2832;return Math.sin(a+.45*Math.sin(a))};
// 撃たれた時: 押された向きへ0.1秒で傾き、揺れて戻る。hs=当たった側
const jolt=(o,e,dt,k)=>{const fl=e.flash||0;if(fl>.8&&(o.fl||0)<=.8){o.hs=R_()<.5?-1:1;o.rxv=(o.rxv||0)+7*k;o.rzv=(o.rzv||0)+o.hs*6*k}o.fl=fl;spr(o,'rx',0,22,.32,dt);spr(o,'rz',0,19,.30,dt)};
// 警備機の体の引き: 照らし続けて0.42秒までに引いて止まり、撃つ瞬間に0.1秒で突き出し、反動で下がって、1秒かけて戻る
const PULL=[[.10,0],[.42,1,-2.5]],SHOT=[[0,1],[.10,-.8,2.2],[.14,-.8],[.25,.5,-1.8],[.32,.5],[1.0,0]];
// クモの体の起こし: しゃがむ→一気に起きる→止まる→反って止める→0.85秒で撃つ→突き出して反動→余韻
const REAR=[[0,0],[.10,-.16],[.30,1.10,2],[.38,1],[.44,1],[.58,1.16,-2.2],[.85,1.16],[.94,.70,2],[.98,.70],[1.08,1.07,-1.8],[1.2,1]];
export const looks=({put,cone,lit,jetp,arcs})=>{let DB=[],CP=[],nD=0;
 // 倒れた機体: すぐ消さない。力が抜けて部位が開き、傾きながら落ちてから爆ぜる
 const SW={glider:.32,warden:.56,crawler:.50},limp=(e,v,end)=>{const u=e.u,o=u?.nv_;if(!o?.q||CP.length>13)return end(e.p,o?.q);CP.push({k:u.k,p:o.p.slice(),q:o.q,v,t:0,T:u.fl>0?.06:SW[u.k],s:R_()<.5?-1:1,oa:o.oa||0,op:o.op||0,id:'cp'+(nD++),end})},LIMP={
  glider:(o,a)=>({wR:{q:qaxis(ZA,-.55*a*(o.s>0?1:.4))},wL:{q:qaxis(ZA,.55*a*(o.s>0?.4:1))}}),
  warden:(o,a)=>({lens:{q:qaxis(XA,-.45*a)},sR:{q:qaxis(YA,-o.oa*(1-a)-1.25*a)},sL:{q:qaxis(YA,o.oa*(1-a)+(o.s>0?.6:1.1)*a)}}),
  crawler:(o,a)=>Object.fromEntries([['fR',1,1],['fL',-1,1],['bR',1,.7],['bL',-1,.7]].map(([n,x,k])=>[n,{q:qaxis(ZA,x*(o.op*(1-a)+(.95+.25*(x===o.s))*k*a))}]))};
 // 取れた部品は、回りながら落ちる
 const drop=(m,p,v,q,s)=>{DB.push({m,p:p.slice(),v,q,s,ax:norm([S(),S(),S()]),w:5+R_()*7,t:0,id:'mb'+(nD++)});if(DB.length>30)DB.shift()};
 const wall=(e,f)=>{const fw=f.dir(e.s),r0=norm(cross(fw,YA)),n=mul(r0,-e.side);return[fw,n,qbasis(cross(fw,n),n,mul(fw,-1))]};
 return{reset(){DB=[];CP=[]},
 units:{
  glider(e,cx){if(e.nw)return;const o=e.nv_||={},{dt,time}=cx,T=1.6*(.86+.056*(e.i%6)),h=time+(e.ph||0);jolt(o,e,dt,1.1);
   // 羽は畳んで飛び出し、途中で一気に開いて行き過ぎ、戻る。開いた勢いで胴の頭が上がる
   const op=spr(o,'op',(e.op||0)>.35?1:0,17,.40,dt),fold=(1-op)+(.05-.10*idle(h,T,.16))*sat(op),q=qmul(qlook(e.f,e.roll||0),qmul(qaxis(XA,o.rx+.05*idle(h,T,.05)+.010*(o.opv||0)),qaxis(ZA,o.rz))),p=add(e.p,[0,.42*idle(h,T),0]),hit=Math.abs(o.rx)*2.2,w=x=>Math.max(-.4,Math.min(1.05,fold+hit*(o.hs===x?1:.25))),t=lit(e,.5+.3*Math.sin(time*8+e.ph));o.p=p;o.q=q;
   if(!big(cx,e,p,q,{wR:{q:qaxis(ZA,w(1))},wL:{q:qaxis(ZA,-w(-1))}},[e.flash||0,0,5+1.6*Math.sin(time*8+e.ph),0])){put('glider',p,q,GS,t,e.id);for(const x of[1,-1])put('gliderW',add(p,qrot(q,[x*.55*GS,.35*GS,0])),qmul(q,qaxis(ZA,x*w(x)*1.42)),[x*GS,GS,GS],t,e.id+(x>0?.3:.6))}
   const b=add(p,qrot(q,[0,0,4.4]));if(dt>0){jetp(cx,b,e.v||Z,3.4);if(op>.3)for(const x of[1,-1])cx.fx.p(8,add(p,qrot(qmul(q,qaxis(ZA,x*w(x))),[x*5.4,.2,1.6])),e.v||Z,.024,1.5,0,AMB,5)}cx.fx.trail('gl'+e.id,b,1,14,{w:.62,g:-.1,c:HOT,k:21,al:3.6,L:.20})},
  warden(e,cx){if(e.nw||!e.d)return;const{f,fx,time,dt}=cx,o=e.nv_||={},T=1.8*(.9+.2*(((e.ph||0)*.37)%1)),hh=time+(e.ph||0);jolt(o,e,dt,.75);if(e.cl>2.3&&!(o.cl>2.3))o.sh=0;o.cl=e.cl;o.sh=(o.sh??9)+dt;
   // 体の引き。溜めている間は待機の上下も止める
   const pl=spr(o,'pl',o.sh<1.05?key(o.sh,SHOT):e.lk?key(e.lt||0,PULL):0,48,.9,dt),still=1-.85*sat(Math.abs(pl)),d=sub(f.p,e.p),fc=norm([d[0],d[1]*.35,d[2]]),q=qmul(qlook(fc,(e.roll||0)*.6+.05*idle(hh,T*1.6)*still+o.rz),qaxis(XA,-.35*(e.lv?sat(e.lv):0)+.13*pl+o.rx+.02*idle(hh,T,.08)*still)),p=add(e.p,qrot(q,[0,.34*idle(hh,T)*still,2.4*pl])),t=lit(e,.5+.5*Math.sin(time*(e.lk?22:4)+e.ph)),c=add(p,qrot(q,[0,0,-1.6])),ql=qlook(e.d,0),k=e.lm||0,ch=e.ch||0;
   const l=qrot([-q[0],-q[1],-q[2],q[3]],e.d),cl=(v,m)=>Math.max(-m,Math.min(m,v)),/* 板は胴より遅れて開き、行き過ぎて戻る。溜めで少し引き込み、撃つと反動で跳ねる */oa=.8*Math.max(0,Math.min(1.35,spr(o,'oa',(e.lk||e.dk||(e.ex||0)>0?1:.22+.07*idle(hh,T,.32))-.22*Math.max(0,pl)-.35*Math.min(0,pl)+Math.abs(o.rx)*.8,18,.38,dt)));o.p=p;o.q=q;if(!big(cx,e,p,q,{lens:{q:qmul(qaxis(YA,cl(Math.atan2(-l[0],-l[2]),.35)),qaxis(XA,cl(Math.asin(cl(l[1],1)),.15)))},sR:{q:qaxis(YA,-oa)},sL:{q:qaxis(YA,oa)}},[e.flash||0,0,e.dk?.2:3.2+t[2],0],{lens:[e.flash||0,0,k*(5+4*ch),0]})){put('warden',p,q,1,t,e.id);put('wardenL',c,ql,1,[t[0],.3,k*(1+ch*.8),0],e.id+.2);for(const x of[1,-1])put('wardenS',add(p,qrot(q,[x*3.0,.2,-3.5])),qmul(q,qaxis(YA,-x*oa*2.3)),[x,1,1],t,e.id+(x>0?.4:.6))}
   if(k>.03){const col=e.lk?[1,.70,.44]:[.84,.92,1];cone(fx,mad(c,e.d,2.2),e.d,430,2.3,33,col,(e.lk?.26:.17)*k);if(cx.dt>0){fx.p(8,mad(c,e.d,4.6),Z,.024,8+5*e.op,0,[.95,.95,.9],(2.2+2*e.op)*k);if(ch>0)fx.p(8,mad(c,e.d,5.2),Z,.024,3+9*ch,0,HOT,3+8*ch)}}
   if(cx.dt>0){for(const x of[-1,1]){fx.p(8,add(p,qrot(q,[x*9.2,.3,-.5])),e.v||Z,.024,1.8,0,e.lk?HOT:AMB,5*(.6+.4*Math.sin(time*(e.lk?22:4)+e.ph)));if(R_()<.5)fx.p(8,add(p,qrot(q,[x*7,-2.4,.6])),[0,-26,0],.12,1.8,1,HOT,2)};if(e.dk&&R_()<.10)fx.sparks(c,3,[0,-1,0],24,[.7,.88,1],30)}},
  crawler(e,cx){if(e.nw||e.s===undefined)return;const{f,fx,time,dt}=cx,[,n,q0]=wall(e,f),o=e.nv_||={};jolt(o,e,dt,.8);const op=spr(o,'op',e.up&&!e.fl?key(e.ut||0,REAR):0,e.up?50:10,e.up?.9:.7,dt),o1=spr(o,'o1',op,20,.42,dt),o2=spr(o,'o2',op,14,.5,dt),born=spr(o,'bn',1,13,.40,dt),g=e.gait*.17+e.ph,fl=sat(e.fl*5),air=e.air?1:0;let q=qmul(qmul(q0,qaxis(YA,3.1416*(e.tn||0)*(e.i%2?-1:1))),qmul(qaxis(XA,.95*op+.22*air+o.rx*(op>.4?1:-1)),qaxis(ZA,o.rz)));if(e.fl)q=qmul(q,qaxis(norm([.8,.3*Math.sin(e.ph),.5]),e.fl*(4+Math.sin(e.ph))));
   const p=mad(e.p,n,2.8*op+.25*Math.abs(Math.sin(g))*(1-op)),t=lit(e,e.dk?0:.35+(e.ch||0)*2.6);o.p=p;o.q=q;let j=0;const L=[];
   for(const x of[1,-1])for(const z of[1,-1]){/* 足は、壁を踏んでいる時間が6割5分、前へ振る時間が3割5分。振りは速く、着いたら止まる */const w=(((g+(x*z>0?0:3.1416)+(z>0?0:.5))/6.2832)%1+1)%1,sg=w>.65?(w-.65)/.35:0,run=sat(1-op)*(1-fl)*(1-air),sw=.40*(sg?-Math.cos(3.1416*Math.pow(sg,.8)):1-2*w/.65)*run,up=(.46*Math.sin(3.1416*sg)+.03*Math.sin(time*7+j))*run+(z>0?1.0*o1+.07*(e.ch||0)*Math.sin(time*31+j):-.55*o2)+.75*fl*(1+.3*Math.sin(time*23+j*2))+.35*air+1.1*(1-born)+(o.hs===x?1.4:.3)*Math.abs(o.rx);L.push([x,z,qmul(qaxis(YA,x*sw),qaxis(ZA,x*up))]);j++}
   if(!big(cx,e,p,q,Object.fromEntries(L.map(([x,z,r])=>[(z>0?'f':'b')+(x>0?'R':'L'),{q:r}])),[e.flash||0,0,e.dk?0:4+6*(e.ch||0),0])){put('crawler',p,q,1,t,e.id);L.forEach(([x,z,r],i)=>put('crawlerL',add(p,qrot(q,[x*2.4,.3,z>0?-2.0:1.6])),qmul(q,r),[x,1,z],[t[0],t[1],.3,0],e.id+.1+.1*i))}
   if(cx.dt>0){const b=add(p,qrot(q,[0,-4.4,-3.4]));/* 胴の外。これより内側だと体に隠れて見えない */if(op>.2&&!e.dk)fx.p(8,b,e.v||Z,.024,4+9*(e.ch||0),0,AMB,3+9*(e.ch||0));if(!e.dk)for(const x of[-1,1])fx.p(8,add(p,qrot(q,[x*1.9,2.9,2.4])),e.v||Z,.024,1.7,0,HOT,4.5);
    if(!e.fl&&!air&&(e.up?R_()<.8:R_()<.22)){const c=add(mad(p,n,-3.8),qrot(q0,[S()*7,0,S()*3]));fx.sparks(c,e.up?4:2,add(n,mul(f.dir(e.s),.8)),e.up?46:26,[1,.66,.34],34)}
    if(e.fl&&R_()<.5)arcs(fx,add(p,[S()*3,S()*3,S()*3]),add(p,[S()*8,S()*8,S()*8]),.14,2)}}},
 // 機体を手前の上から照らす作業灯。夜の街に沈まないようにする。群れは3機に1つ
 lights(f,Ls){for(const e of f.E){if(Ls.length>34||e.nw||e.hp<=0||e.dk)continue;const c=e.k==='glider'?e.i%3===1&&700:e.k==='warden'?1100:e.k==='crawler'&&1500;if(!c)continue;const t=mad(e.p,norm(sub(f.p,e.p)),11);Ls.push({p:[t[0],t[1]+7,t[2]],r:44,c:[c,c*.80,c*.58]})}},
 draw(cx,g=130){const{dt}=cx;for(const o of DB){o.t+=dt;o.v=mul(add(o.v,[0,-g*.45*dt,0]),1-.5*dt);o.p=add(o.p,mul(o.v,dt));put(o.m,o.p,qmul(qaxis(o.ax,o.w*o.t),o.q),o.s,[1,.4,0,0],o.id);if(dt>0&&R_()<.3)cx.fx.p(1,o.p,mul(o.v,.3),.35,1.1,1,[.2,.2,.2],.7)}DB=DB.filter(o=>o.t<1.7&&o.p[1]>3);
  for(const o of CP){o.t+=dt;const u=sat(o.t/o.T),a=1-(1-u)**2.6,B=cx.R?.big;o.v=add(mul(o.v,1-1.2*dt),[0,-46*dt,0]);o.p=add(o.p,mul(o.v,dt));const q=qmul(o.q,qmul(qaxis(ZA,o.s*.95*u*u),qaxis(XA,-.40*u*u))),s=SC[o.k],k='night_'+o.k,S_=B?.S[k];if(S_&&S_.c<S_.max)B.put(k,B.pose(k,o.p,q,s,LIMP[o.k](o,a)),s,[sat(1-o.t*9),.25+.45*u,R_()<.35+.5*u?0:1.2,.25+.9*u*u],{},o.id);else put(o.k,o.p,q,o.k==='glider'?GS:1,[1,.4,0,0],o.id);
   if(dt>0&&o.k!=='glider'){if(R_()<.5)arcs(cx.fx,add(o.p,[S()*5,S()*3,S()*5]),add(o.p,[S()*8,S()*6,S()*8]),.13,1.6);if(R_()<.6)cx.fx.p(2,add(o.p,[S()*4,S()*3,S()*4]),mul(o.v,.4),.6,2.6,1.8,[.07,.07,.08],.7)}if(u>=1){o.e=1;o.end(o.p,q)}}CP=CP.filter(o=>!o.e)},
 ev(e,cx){const{f,fx}=cx,run=mul(f.f,(f.vs||0)*.55),fly=(k=30)=>add(run,[S()*k,12+R_()*k*.7,S()*k]);switch(e.t){
  case'gl_in':fx.sparks(e.p,e.wall?14:6,norm(sub(f.p,e.p)),60,[1,.74,.42],46);if(e.i===0&&e.wall){fx.shock(e.p,46,.35,.9);fx.light(e.p,[5200,3300,1500],90,.18)}break;
  case'gl_down':{fx.shock(e.p,34+e.c*5,.28,.7+.06*e.c);limp(e,add(mul(e.v||Z,.8),[S()*9,7,S()*9]),(p,q=qlook(e.f||f.f,0))=>{for(const x of[1,-1])drop('gliderW',p,add(fly(26),qrot(q,[x*22,8,0])),q,[x*GS,GS,GS]);fx.X.boom(p,.42,Z,{air:1,few:1})});break}
  case'wd_lock':fx.p(8,f.p,mul(f.f,f.vs||0),.10,20,.3,[1,.80,.56],2.4);break;
  case'wd_shot':fx.p(8,e.p,Z,.07,13,.2,HOT,5);fx.shock(e.p,30,.2,.7);break;
  case'wd_down':{fx.sparks(e.p,34,YA,70,[1,.8,.55],60);limp(e,add(mul(f.f,(f.vs||0)*.86),[S()*6,5,S()*6]),(p,q=qlook(norm(sub(f.p,e.p)),0))=>{for(const x of[1,-1])drop('wardenS',p,add(fly(34),qrot(q,[x*26,6,0])),q,[x,1,1]);drop('wardenL',p,fly(20),q,1);fx.X.boom(p,.95,Z,{air:1});fx.X.at(.12,()=>fx.X.boom(add(p,[S()*6,S()*4,S()*6]),.6,Z,{air:1,few:1}));fx.shock(p,90,.4,1)});break}
  case'cr_in':fx.sparks(e.p,16,norm(sub(f.p,e.p)),50,[1,.66,.34],50);break;
  case'cr_shot':fx.p(8,mad(e.p,norm(sub(f.p,e.p)),5),Z,.07,9,.2,HOT,5);break;
  case'cr_fall':for(let i=0;i<3;i++)arcs(fx,e.p,add(e.p,[S()*12,S()*12,S()*12]),.3,4);fx.sparks(e.p,26,[0,-1,0],56,[.7,.88,1],60);break;
  case'cr_down':{fx.sparks(e.p,26,YA,60,[1,.7,.4],54);limp(e,add(mul(f.f,(f.vs||0)*.5),[0,3,0]),p=>{for(let i=0;i<4;i++)drop('crawlerL',add(p,[S()*4,S()*3,S()*4]),fly(38),qlook(norm([S(),S(),S()+.01]),0),[i&1?1:-1,1,i&2?1:-1]);fx.X.boom(p,.85,Z,{air:1});fx.shock(p,80,.4,1);if(e.fall)fx.dust(p,1.6,[.13,.13,.13],9)});break}}},
 // 今ある音の高さと重ね方だけで作る
 sound(e,au){const r=.94+R_()*.12;switch(e.t){
  case'gl_in':if(e.i===0){au.f('pass_large',null,{rate:1.9,g:3});au.f('break_metal',e.p,{rate:1.7,near:.3,g:-1})}else if(e.i<7)au.f('hit',e.p,{rate:1.3+.11*e.i,near:.3,g:-5});return true;
  case'gl_down':au.f('break_ice',e.p,{rate:1.0+.09*Math.min(e.c,9),near:.3,g:e.c?2:0});return true;
  case'wd_in':if(au.lim('wdi',.4)){au.f('spool',null,{rate:.62,g:0});au.f('beam_start',e.p,{rate:1.35,near:.3,g:-1,delay:.35})}return true;
  case'wd_lock':au.f('warn_brake',null,{rate:1.55,g:2});au.f('break_metal',e.p,{rate:1.25,near:.3,g:-3,delay:.06});return true;
  case'wd_shot':au.f('blast_m',e.p,{rate:.70*r,near:.25,g:2});return true;
  case'wd_miss':au.f('break_metal',e.p,{rate:1.5,near:.25,g:-7});return true;
  case'wd_down':au.f('beam_end',null,{rate:.95,g:2});au.f('blast_l',e.p,{rate:1.0*r,near:.3,g:2});au.f('debris_metal',e.p,{rate:.8,near:.25,g:2,delay:.1});return true;
  case'cr_in':if(au.lim('cri',.15)){au.f('break_metal',e.p,{rate:.62,near:.3,g:2});for(let i=0;i<4;i++)au.f('hit',e.p,{rate:.62+.05*(i&1),near:.3,g:-2,delay:.08+i*.075})}return true;
  case'cr_rear':if(au.lim('crr',.2))au.f('spool',e.p,{rate:1.7,near:.3,g:-2});return true;
  case'cr_shot':au.f('blast_m',e.p,{rate:.92*r,near:.25,g:0});return true;
  case'cr_fall':if(au.lim('crf',.12))au.f('break_metal',e.p,{rate:.5*r,near:.3,g:2});return true;
  case'cr_down':au.f('blast_l',e.p,{rate:1.15*r,near:.3,g:1});au.f('debris_metal',e.p,{rate:.62,near:.3,g:2,delay:.06});return true}}}};
