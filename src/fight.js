// 戦いの中身。描画から独立し、Nodeでもそのまま走る。
// 操作は I={x,y,fire,ms,sp,roll,rh}。x,yは照準の画面位置(-1〜1、上が+)。機体は照準を追って動き、弾は機体から照準の先へ飛ぶ。
// fire=押している間は撃ち続け、同時に溜まる。離すとチャージ弾。ms=押している間は敵を捕まえ続け、離すとミサイルを一斉に放つ。
// sp=押している間は大出力ビーム(ゲージが続く限り)。ボスの太い光へ撃ち返すと押し合いになる。roll=回避で弾をはじく。rh=回避を押し続けている → 宙返り。
import{newWing,stepWing,place}from'./wing.js';import{at}from'./course.js';import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,cross,norm,len,dist,mix3,qlook,qrot,qmul,qaxis,qslerp,rng}from'./math.js';import{setPiece}from'./layout.js';import{Budget,HOLD,HOLDGAP}from'./feel.js';import{WAVES,MINES,DECK,TEMPO,PM}from'./road.js';
// 面(stages/<id>/world.js)から受け取る物は this.st、表は this.T。何も渡さなければ海の面として、これまでと同じに動く。差し込み口の一覧は stages/面の作り方.md
export const K={shield:6,AR:290,AD:600,LX:-60,TAN:.545,aimD:280,shotV:820,chgA:.35,chgT:.75,rollT:.55,rollCd:1.15,hitR:3.4,assist:.055,lockR:.23,lockT:.085,blastR:42,bMin:.28,bR:9,bL:950,bD:2.2,loopT:1.7,loopCd:3.4,just:.22,push:.75};
export const POW=[1,1.6,2.3];
// 出撃前に選ぶ装備。gun=主砲の型 gap=間隔 d=1発の強さ tube=強化段階ごとの発射管 md=1発の強さ ms=巻き込む半径 mr=1本の装填秒 bT=ビームが続く秒 bP=押し合いの強さ bD=ビームの強さ
export const LO=[{k:'std',n:'標準',gun:'twin',gap:.085,d:.92,tube:[4,6,8],md:7,ms:18,mr:.62,bT:2.8,bP:1.03,bD:1},{k:'scat',n:'散弾',gun:'scat',gap:.36,d:5.0,tube:[6,9,12],md:4.4,ms:13,mr:.42,bT:2.6,bP:1,bD:.9},{k:'slug',n:'重砲',gun:'slug',gap:.30,d:3.3,tube:[2,3,4],md:13,ms:32,mr:1.4,bT:3.0,bP:1.06,bD:1.1}];
export const SPD=[[0,145],[3300,170],[10800,145],[14000,130],[16500,160],[20700,170],[23300,160],[26400,140]];
export const HP={ray:2,fighter:8,yago:8,kurage:3,oya:210,mine:1,rock:7},RAD={ray:9,fighter:6,yago:8,kurage:9,oya:26,bullet:2.6,mine:5,rock:9},PT={ray:100,fighter:200,yago:200,kurage:150,oya:3000,mine:50,rock:100};
// 味方機の並ぶ場所 [左右,上下,前後]
// 道に置く輪。[進んだ距離m, 左右, 上下] 左右上下は動ける幅に対する割合
export const RINGS=[[820,.1,.1],[2250,.2,.2],[5650,-.3,.2],[10900,0,.1],[13900,0,.2,'S'],[17300,.4,.2],[17360,.6,.4],[18400,-.4,.3],[18460,-.6,.1],[19500,0,.6],[20000,.5,-.2],[21000,.2,.2],[23200,-.2,.2],[26050,0,.2,'S'],[210,0,0],[270,.3,.1],[330,.6,.2],[1450,-.5,.3],[1510,-.7,.1],[1570,-.5,-.2],[2350,.7,.5],[2410,.4,.7],[3700,-.6,0],[3780,-.2,.5],[5000,.7,-.2],[5080,.7,.4],[6300,-.7,.6],[7700,0,-.7],[7780,.6,-.5],[8900,-.5,.6],[8980,-.8,.2],[10400,.5,.5],[11800,-.7,0],[11880,-.2,.6],[12600,.7,-.3],[12680,.3,-.7],[13700,0,.6],[21200,-.6,.3],[21290,-.2,.7],[22100,.7,0],[22900,-.7,-.3],[22990,-.3,-.7],[24700,.6,.5],[24800,.8,0],[25700,-.5,.5],[25800,0,.8]].sort((a,b)=>a[0]-b[0]);
export const SER={s0:14250,s1:20450,N:27,SEG:12.5,R:8.6,HS:.50,cores:14};
// 胴の太さ: 頭のすぐ後ろでくびれ、首で最も太く、尾へ細くなる
export const TP=u=>.36+1.12*Math.pow(1-u,1.35)-.30*Math.exp(-u*u/.0022);
// クジラの弱点(体の座標。全長1) [位置, 向き, 大きさ]
export const WP={sac:[[-.077,-.220,.145],[-.067,-.205,.220],[-.018,-.200,.245],[.062,-.205,.150],[.050,-.205,.215],[-.030,-.226,.175]],back:[[-.05,.055,-.30],[.05,.055,-.26],[-.055,.06,-.20],[.055,.06,-.15],[-.05,.06,-.09],[.05,.055,-.03],[-.035,.05,.03],[.03,.05,.08]],brow:[[0,.012,-.43]]};
export const WS=300;
// ---- ボスの動きの土台 ----
// 重さのある追従: 狙いが飛んでも、位置・速さ・加速度が続く。o[k]=位置 o.v_[k]=速さ o.a_[k]=加速度。w=ばねの速さ z=減衰 f=外からの力 L=力の立ち上がり
const foll=(o,k,g,w,dt,z=1,f=0,L=10)=>{o[k]??=0;const V=o.v_,A=o.a_,a=w*w*(g-o[k])-2*z*w*(V[k]||0)+f;A[k]=damp(A[k]||0,a,L,dt);V[k]=(V[k]||0)+A[k]*dt;return o[k]+=V[k]*dt};
// 通る点と時刻を結ぶ、加速度まで続く曲線。始めと終わりの速さを渡す
function path_(T,P,v0,v1){const n=T.length,m=P.map(()=>[0,0,0]);for(let k=0;k<3;k++){const c=[],d=[];c[0]=0;d[0]=v0[k];for(let i=1;i<n-1;i++){const a=1/(T[i]-T[i-1]),b=1/(T[i+1]-T[i]),r=3*((P[i][k]-P[i-1][k])*a*a+(P[i+1][k]-P[i][k])*b*b),q=2*(a+b)-a*c[i-1];c[i]=b/q;d[i]=(r-a*d[i-1])/q}m[n-1][k]=v1[k];for(let i=n-2;i>=0;i--)m[i][k]=d[i]-c[i]*m[i+1][k]}
 return t=>{let i=0;while(i<n-2&&t>T[i+1])i++;const h=T[i+1]-T[i],u=(t-T[i])/h,o=[[],[],[]];for(let k=0;k<3;k++){const a=P[i][k],b=P[i+1][k],p=m[i][k]*h,q=m[i+1][k]*h,c3=2*a-2*b+p+q,c2=3*b-3*a-2*p-q;o[0][k]=((c3*u+c2)*u+p)*u+a;o[1][k]=((3*c3*u+2*c2)*u+p)/h;o[2][k]=(6*c3*u+2*c2)/h/h}return o}}
const BEND=16;const FL=85; // 胴が頭の跡を流れる速さ m/s
const soft=(x,m)=>m*Math.tanh(x/m);
export class Fight{
 constructor(C,corr,range,wall,obs,st){this.feel=1;this.fb=new Budget();this.fb.more(st?.stops);this.st=st||{};this.sea=!st||st.id==='sea';if(st?.K)Object.assign(K,st.K);for(const k in st?.units||{}){const u=st.units[k];HP[k]=u.hp;RAD[k]=u.rad;PT[k]=u.pt??100}this.T={WAVES,MINES,DECK,RINGS,SPD,TEMPO:this.sea?TEMPO:[],...st?.road};this.ry=st?.ringY??46;this.C=C;this.ob=obs||[];this.corr=corr;this.range=range;this.wall=wall||(()=>null);const e=at(C.main,C.L-1);this.end=C.L-1;this.AC=[e.x+e.hx*K.AD-e.hz*K.LX,0,e.z+e.hz*K.AD+e.hx*K.LX];this.a0=Math.atan2(-e.hz,-e.hx);this.ev=[];this.reset()}
 co(s){const c=this.corr,f=clamp(s/16,0,c.length-1.001),i=f|0,t=f-i,w=1-smooth(this.end-500,this.end,s);return[lerp(c[i][0],c[i+1][0],t)*w,lerp(c[i][1],c[i+1][1],t)*w]}
 // 道なりの座標 → 世界。終点の先はまっすぐ延ばす
 P(s,l=0,v=0){const d=Math.max(0,s-this.end),a=at(this.C.main,clamp(s,0,this.end)),c=this.co(s),L=l+c[0]+K.LX*smooth(0,K.AD-K.AR,d),y=lerp(a.y+c[1],this.ry,smooth(0,300,d));return[a.x+a.hx*(d+Math.min(0,s))-a.hz*L,y+v,a.z+a.hz*(d+Math.min(0,s))+a.hx*L]}
 dir(s){return norm(sub(this.P(s+10),this.P(s-10)))}
 // 岩に当たらずに動ける幅 [左,右,下,上]
 lim(s=this.s){if(this.mode==='ring')return this.st.ringLim||[26,26,20,32];const c=this.range,f=clamp(s/16,0,c.length-1.001),i=f|0,t=f-i;return[0,1,2,3].map(k=>lerp(c[i][k],c[i+1][k],t))}
 reset(from=0,lo=this.lo||LO[0]){this.lo=lo;this.id=1;this.E=[];this.B=[];this.A=[];this.O=[];this.M=[];this.Q=[];this.G=new Map();this.ev.length=0;this.r=rng(11+from);Object.assign(this,{t:0,s:!this.sea?this.st.cps?.[from]?.s??0:from===2?26150:from===1?SER.s0-260:0,v:145,l:0,h:0,vl:0,vh:0,roll:0,spin:0,mode:'rail',phase:'play',th:this.a0,w:0,dir_:1,shield:K.shield,score:0,maxN:0,kills:0,missed:0,shots:0,charges:0,rolls:0,rings:0,lv:from?2:0,tb:lo.tube[from?2:0],bg:from?1:.5,lz:null,spl:0,lks:[],lT:0,mh:0,Vs:[],clu:0,cls:0,clashes:0,wins:0,bt:-9,kb:0,sb:0,ck:0,ct:0,cs:1,cm:null,stops:0,sgp:0,salvos:0,lp:0,lcd:0,la:0,lR:0,rh:0,rhu:0,loops:0,beams:0,mis:0,items_:0,serpDone:from===2,cd:0,hd:0,ch:0,cg:0,rl:0,rcd:0,dash:0,ts:1,tsT:0,tsD:0,tsS:1,boost:0,wave:0,ri:0,S:null,W:null,inv:1.5,end_:0,cx:0,cy:0,hit:0,took:0,from,beam:null,play:0,aimP:null,X:null,hold:false,ex:[0,0],gk:1,vk:1,ended:false});this.ml=this.mh_=0;this.gm=-99;this.wa=0;this.rcT=K.rollT+K.rollCd;this.lcT=K.loopT+K.loopCd;this.wg=[];this.al=null;this.cn=this.cnM=0;this.cnT=0;this.idl=0;this.dk=0;this.tq=0;this.tp='';this.tpT=this.wvT=0;this.rests=0;this.brk=0;this.mi=0;this.sv=0;for(let i=0;i<from;i++)this.join();for(const o of this.ob){o.ang=0;o.alive=o.n;for(const q of o.pc){q.a=1;setPiece(o,q)}}const{WAVES,MINES,RINGS}=this.T;while(this.mi<MINES.length&&MINES[this.mi][0]<this.s+200)this.mi++;while(this.wave<WAVES.length&&WAVES[this.wave][0]<this.s-50)this.wave++;while(this.ri<RINGS.length&&RINGS[this.ri][0]<this.s+40)this.ri++;if(from===2&&this.sea){this.wave=WAVES.length;this.mi=MINES.length}this.place_();this.fb.reset();this.st.reset?.(this,from);for(const w of this.wg){w.x=[[42,30,6],[20,-23,-2],[58,-8,23]][w.i];w.p=place(this,w.x)}}
 gain(x){if(this.lz||this.bg>=1)return;this.bg=Math.min(1,this.bg+x);if(this.bg>=1)this.emit('bfull',{})}
 // 当たりの重さ: 一瞬だけ時間を遅くする。続けては止めない
 // feel=1 では kind の名前で配分表(feel.js)に聞く。feel=0 は元の止め方
 stop(sec,slow,kind){if(this.feel){const q=kind&&this.fb.ask(kind);if(!q||this.tsT>q[0])return;[this.tsT,this.tsS]=q;this.tsD=q[0];this.ts=q[1];this.stops++;this.why_=kind;return}if(!(sec>0)||this.sgp>0&&sec<.2||this.tsT>sec)return;this.ts=slow;this.tsT=sec;this.sgp=sec+.14;this.stops++}
 emit(t,d){this.ev.push({...d,t})}
 // 基準の向き。レールでは道なり、円の戦いでは中心向き
 place_(){if(this.mode==='rail'){this.f=this.dir(this.s);this.p=this.P(this.s,this.l,this.h);this.o=this.P(this.s)}else{[this.o,this.f]=this.orb(this.th);this.rt=norm(cross(this.f,[0,1,0]));this.p=add(mad(this.o,this.rt,this.l),[0,this.h,0])}this.rt=norm(cross(this.f,[0,1,0]));this.up=cross(this.rt,this.f);this.bp=this.p;
  if(this.lp>0){const u=1-this.lp/K.loopT,a=this.la=6.28319*lerp(u,smooth(0,1,u),.55),R=this.lR;this.p=add(mad(this.p,this.f,R*(.85*Math.sin(a)+.68*(1-Math.cos(a)))),[0,R*(1-Math.cos(a)),0])}else this.la=0}
 orb(th){const c=Math.cos(th),n=Math.sin(th);return[[this.AC[0]+c*K.AR,this.ry,this.AC[2]+n*K.AR],[-c,0,-n]]}
 rel(ds,l,v){if(this.mode==='rail'){const w=at(this.C.main,clamp(this.s+ds,0,this.end)).w,k=Math.min(1,(w*.80-8)/64);this.rc=[ds,l*k,v];return this.P(this.s+ds,l*k,v)}this.rc=null;return add(add(mad(this.o,this.f,ds),mul(this.rt,l)),[0,v,0])}
 // 世界 → 道なりの座標
 inv_(p){let ds=dot(sub(p,this.o),this.f),l=0,v=0;for(let i=0;i<3;i++){const b=this.P(this.s+ds),f=this.dir(this.s+ds),d=sub(p,b);const k=dot(d,f);l=dot(d,norm(cross(f,[0,1,0])));v=d[1];if(i<2)ds+=k}return[ds,l,v]}
 // 機体の姿勢: 機首は照準へ向く
 quat(){const a=this.aimP?norm(sub(this.aimP,this.p)):this.f,x=clamp(dot(a,this.rt),-.7,.7),y=clamp(dot(a,this.up),-.5,.5),f=norm(add(this.f,add(mul(this.rt,x*.62+this.vl*.004),mul(this.up,y*.62+this.vh*.005))));this.jf=f;const q=qlook(f,this.roll+this.spin);return this.la?qmul(qaxis(this.rt,this.la),q):q}
 // 押し合いの間は斜め後ろへ回り、2本の光がぶつかる所を見せる。口は画面の中でゆっくり揺れる
 view(){const v=this.view0(),k=this.ck,m=this.cm;if(this.kb>.002){const g=this.kb*this.kb*(3-2*this.kb)*(1-k);v.p=add(v.p,add(mul(qrot(v.q,[1,0,0]),this.sb*g),add(mul(this.f,-9*g),[0,5*g,0])))}if(!(k>.002)||!m)return v;const a=this.asp||16/9,t=Math.tan(v.fov/2),sd=this.cs,p=add(v.p,add(mul(this.rt,sd*30*k),add(mul(this.f,-12*k),[0,11*k,0]))),x=sd*.34+.12*Math.sin(this.ct*2.3),y=.34+.08*Math.sin(this.ct*3.1),q=qmul(qlook(norm(sub(m,p))),qmul(qaxis([0,1,0],Math.atan(x*t*a)),qaxis([1,0,0],-Math.atan(y*t))));return{p,q:qslerp(v.q,q,k),fov:v.fov}}
 view0(){const asp=this.asp||16/9,sv=this.st.view?.(this,asp);if(sv)return sv;if(this.mode==='rail'){const kl=1-Math.min(.40,.215*asp),kh=.68,lk=this.lp>0?Math.sin(3.1416*sat(1-this.lp/K.loopT)):0,p=add(this.P(this.s-24-9*lk,this.l*kl,this.h*kh),[0,6.6,0]),l=this.P(this.s+105,this.l*kl*.62+this.cx*7,this.h*.42+this.cy*4+4+lk*this.lR*1.6);return{p,q:qlook(norm(sub(l,p)),this.roll*.13),fov:1.0}}
  const W=this.W,k=W?W.look:0,kl=1-Math.min(.42,.225*asp),p=add(add(mad(this.o,this.f,-25-9*(this.lp>0?Math.sin(3.1416*sat(1-this.lp/K.loopT)):0)),mul(this.rt,this.l*kl)),[0,7.0+this.h*.66,0]),lk=this.lp>0?Math.sin(3.1416*sat(1-this.lp/K.loopT)):0,t=W?mix3([this.AC[0],52,this.AC[2]],[W.p[0],clamp(W.p[1],14,110)*.72+8+(W.up||0)*68,W.p[2]],.55*k):[this.AC[0],52,this.AC[2]];return{p,q:qlook(norm(sub(add(mad(t,this.rt,this.cx*14),[0,lk*this.lR*3,0]),p)),this.roll*.10),fov:1.0}}
 // 世界 → 画面(-1〜1)と奥行き。描画側が実際のカメラを渡せば、そちらを使う
 proj(p,cam=this.cam||this.view(),asp=this.asp||16/9){const v=sub(p,cam.p),w=dot(v,qrot(cam.q,[0,0,-1]));if(w<4)return null;const t=Math.tan(cam.fov/2);return[dot(v,qrot(cam.q,[1,0,0]))/(w*t*asp),dot(v,qrot(cam.q,[0,1,0]))/(w*t),w,t]}
 unit(k,o){const e={id:this.id++,k,hp:HP[k]||1,p:[0,-999,0],v:[0,0,0],f:[0,0,1],roll:0,on:true,t:0,ph:this.r()*6.28,flash:0,rad:RAD[k]||6,shot:0,...o};e.max=e.hp;this.E.push(e);return e}
 // ---- 1刻み ----
 step(dt0,I){this.asp=I.asp||this.asp;if(this.phase==='over'||this.phase==='clear')return;this.play+=dt0;
  this.sgp-=dt0;if(this.tsT>0){this.tsT-=dt0;if(this.tsT<=0){this.ts=1;this.tsD=0}else if(this.tsD>0)/* 急に止まり、なめらかに戻る */this.ts=lerp(1,this.tsS,sat(this.tsT/(this.tsD*.35)))}if(this.feel)this.fb.step(dt0);const dt=dt0*this.ts;this.t+=dt;if(this.inv>0)this.inv-=dt;this.boost=damp(this.boost,0,1.1,dt);this.hit=damp(this.hit,0,3,dt0);
  this.cx=clamp(I.x,-1,1);this.cy=clamp(I.y,-1,1);
  this.move(dt,I);this.spawn();this.field(dt);this.wing(dt);this.pace(dt);if(this.S)this.serpent(dt);if(this.W)this.whale(dt);this.st.tick?.(this,dt,I);
  for(const e of this.E){/* 当たった相手だけ止まる。まわりは動き続ける */const ho=e.hs>0;if(ho)e.hs-=dt0;else e.t+=dt;e.flash=damp(e.flash,0,9,ho?0:dt);if(!e.own)this.think(e,ho?0:dt);if(dt>0){if(e.lp)e.v=mix3(e.v,mul(sub(e.p,e.lp),1/dt),e.lp2?.35:1),e.lp2=1;e.lp=e.p}}
  // 自機がこの2秒ほどいた位置の真ん中。敵弾の一部はここを狙う(左右に揺れ続けるだけでは避けきれない)
  this.ml=damp(this.ml,this.l,.8,dt);this.mh_=damp(this.mh_,this.h,.8,dt);this.weapon(dt0,I);this.bolts(dt);this.shots_(dt);this.items(dt);this.beam_(dt);
  if(this.Q.length){for(const q of this.Q)q.t-=dt;const g=this.Q.filter(q=>q.t<=0);this.Q=this.Q.filter(q=>q.t>0);for(const q of g)q.f()}this.st.late?.(this,dt,I);
  this.E=this.E.filter(e=>!e.gone);if(this.shield<=0&&this.phase==='play'){this.phase='dying';this.end_=1.9;this.beam=null;this.emit('dead',{p:this.p})}if(this.phase==='dying'&&(this.end_-=dt)<=0){this.phase='over';this.emit('over',{})}}
 move(dt,I){const g=this.lim(),X=clamp(this.cx*1.2,-1,1),Y=clamp(this.cy*1.25,-1,1),tl=X>0?X*g[1]:X*g[0],th=Y>0?Y*g[3]:Y*g[2],ol=this.l,oh=this.h;
  // 何も避けていない回避を続けると、次までが延びる。弾を弾く・かわすと元に戻る
  if(this.rcd<=0)this.wa=Math.max(0,this.wa-dt*.7);this.rcd-=dt;if(I.roll&&this.rl<=0&&this.rcd<=0&&this.phase==='play'){this.rl=K.rollT;this.rcT=this.rcd=K.rollT+K.rollCd*(1+.8*this.wa);this.wa=Math.min(3,this.wa+1);this.rolls++;const d=tl-this.l;this.dash=Math.sign(Math.abs(d)>2?d:this.vl||1);this.clu=0;this.emit('roll',{sd:this.dash})}
  this.lcd-=dt;if(I.rh)this.rh+=dt;else this.rh=this.rhu=0;
  if(this.rh>.19&&!this.rhu&&this.lp<=0&&this.lcd<=0&&this.phase==='play'){this.rhu=1;this.clu=0;this.lp=K.loopT;this.lcT=this.lcd=K.loopT+K.loopCd*(1+.5*this.wa);this.wa=Math.min(3,this.wa+1);this.loops++;this.lR=clamp((g[3]-this.h+10)/2,7,17);let n=0;for(const e of this.E)if(e.m==='tail'&&!e.ov&&e.t>.8){e.ov=1;e.t0=e.t+.45;n++}this.emit('loop',{n})}
  if(this.lp>0&&(this.lp-=dt)<=0){this.lp=0;this.inv=Math.max(this.inv,.25);this.emit('loopend',{})}
  const mv=this.lz?2.2:3.4;let nl=damp(this.l,tl,mv,dt),nh=damp(this.h,th,mv,dt);if(this.rl>0){this.rl-=dt;const u=1-sat(this.rl/K.rollT);nl+=this.dash*62*(1-u)*dt;this.spin=this.dash*12.566*(1-Math.pow(1-u,1.7));if(this.rl<=0)this.spin=0}
  nl=clamp(nl+this.ex[0]*dt,-g[0],g[1]);nh=clamp(nh+this.ex[1]*dt,-g[2],g[3]);if(dt>0){this.vl=damp(this.vl,(nl-ol)/dt,10,dt);this.vh=damp(this.vh,(nh-oh)/dt,10,dt)}this.l=nl;this.h=nh;
  if(this.mode==='rail'){const SPD=this.T.SPD;let j=0;while(j<SPD.length-1&&SPD[j+1][0]<this.s)j++;let v=SPD[j][1]*this.vk;const S=this.S;if(S&&S.act!=='gone'){const left=S.act==='body'||S.act==='in'?Math.max(4,24-S.t)+38:S.act==='die'?6:Math.max(6,40-S.t);v=clamp((SER.s1-this.s)/left,80,150)}if(this.lz)v*=.62;if(this.st.ring===false){if(this.s>this.end-40)this.s=Math.min(this.s,this.end-40)}else if(this.s>this.end)v=lerp(140,80,smooth(this.end,this.end+K.AD-K.AR,this.s));this.v=damp(this.v,v,1.1,dt);const vv=this.v*(1+this.boost*.45);this.s+=vv*dt;this.vs=vv;const a=at(this.C.main,clamp(this.s,0,this.end));this.roll=damp(this.roll,clamp(this.vl*.017+a.k*this.v*.55,-1.15,1.15),6,dt);
   if(this.st.ring!==false&&this.s>=this.end+K.AD-K.AR){this.mode='ring';this.th=this.a0;this.w=0;this.dir_=1}
   if(this.sea){if(!this.W&&this.s>this.end-60)this.whaleIn()}else if(!this.ended&&this.s>this.end-60){this.ended=true;this.st.end?.(this)}}
  else{if(Math.abs(this.cx)>.12)this.dir_=Math.sign(this.cx);const sw=this.W&&this.W.act==='in'?.10:1,t=(this.dir_*.075+this.cx*.24)*sw;this.w=damp(this.w,t,1.7,dt);this.th-=this.w*dt;this.vs=this.v=damp(this.v,60+Math.abs(this.w)*K.AR,1.5,dt);this.roll=damp(this.roll,clamp(this.w*1.9+this.vl*.014,-1.15,1.15),5,dt)}
  this.place_()}
 // ---- 道中の敵 ----
 spawn(){const{WAVES,MINES,RINGS}=this.T;this.st.spawn?.(this);while(this.mi<MINES.length&&MINES[this.mi][0]<this.s+900&&this.mode==='rail'){const[c,n,w]=MINES[this.mi++];if(!(this.sea&&c>SER.s0&&c<SER.s1&&!this.serpDone)&&!this.hold)this.field_(c,n,w)}while(this.ri<RINGS.length&&RINGS[this.ri][0]<this.s+900&&this.mode==='rail'){const[s,a,b,kd]=RINGS[this.ri++],g=this.lim(s);this.O.push({id:this.id++,s,p:this.P(s,a>0?a*g[1]:a*g[0],b>0?b*g[3]:b*g[2]),f:this.dir(s),r:kd?6:9,n:kd?0:1,kd:kd&&this.kind(kd),t:0})}while(this.wave<WAVES.length&&WAVES[this.wave][0]<=this.s&&!this.wait_()){const[at_,k,n,m,sd,rw]=WAVES[this.wave++];if(this.late_(at_,rw))continue;if(!(this.S&&at_>SER.s0&&at_<SER.s1)&&!this.hold){this.idl=0;this.squad(k,n,m,sd,rw)}}if(this.sea&&!this.S&&!this.serpDone&&this.from<2&&this.s>=SER.s0&&this.s<SER.s1-2500)this.serpentIn()}
 squad(k,n,m,sd,rw){if(k==='rock')return this.rocks(n,sd);if((k==='ray'||this.st.swarm?.includes(k))&&!this.W&&!this.X&&this.mode==='rail')n+=Math.min(3,this.cn/14|0);if(m==='hunt'){if(this.wg.length>=3){m='pass';rw='B'}else this.ally(sd)}const g=this.id;this.G.set(g,{n,left:n,ok:n,rw,al:rw==='A'?this.al:null});for(let i=0;i<n;i++)this.unit(k,{m,i,n,sd,g,a:i/n*6.2832,j:[this.r()-.5,this.r()-.5,this.r()-.5]});this.emit('squad',{k,n,m,rw})}
 think(e,dt){if(e.m==='fix')return this.fix(e,dt);const{i,n,sd,j}=e;if(e.dv)return this.dive(e,dt);let ds,l,v,T=7.4,t=e.t;const q=e.p,own=this.st.think?.[e.m];if(own){const o=own(this,e,dt);if(o){this.put(e,this.rel(o[0],o[1],o[2]),dt);if(t>(o[3]??T)){e.gone=1;this.lost(e)}}return}
  if(e.m==='cross'){const k=i-(n-1)/2;t-=.05*Math.abs(k);ds=110*Math.exp(-2.1*Math.max(t,0))+84+Math.abs(k)*11;l=sd*(50-14.5*t)+k*13+sd*150*Math.exp(-2.3*Math.max(t,0));v=8+9*Math.sin(t*.9+.5)-Math.abs(k)*1.5;if(Math.abs(k)<.6)this.gun(e,t,[2.0,4.2])}
  else if(e.m==='chain'){t-=i*.17;T=7.8;const u=Math.max(t,0);ds=90*Math.exp(-2.0*u)+80+i*3;l=sd*38*Math.sin(u*1.12+.4);v=9+15*Math.cos(u*.86)+(sd>0?130:-105)*Math.exp(-2.4*u);if(i%2)this.gun(e,u,[2.4+i*.1,4.6+i*.1,6.6+i*.1])}
  else if(e.m==='ring'){const r=lerp(150,25,smooth(0,1.9,t));ds=60*Math.exp(-1.6*t)+94;const a=e.a+t*.95*sd;l=Math.cos(a)*r*1.35;v=11+Math.sin(a)*r*.78;if(i%2)this.gun(e,t,[2.8+i*.12,5.2+i*.12])}
  else if(e.m==='over'){t-=i*.24;const k=i-(n-1)/2;const u=Math.max(t,0);ds=-70+(156+(i%2)*24)*smooth(0,1.5,u);l=k*13.5+7*Math.sin(u*1.3+i);v=lerp(15,5+(i%3)*8,smooth(.2,1.8,u))+3*Math.sin(u*1.7+i*2);T=7.6;if(u>6.3){ds+=(u-6.3)**2*190;v+=(u-6.3)**2*34}this.gun(e,u,[2.2,3.6,5.0])}
  else if(e.m==='wall'){t-=i*.13;const u=Math.max(t,0),side=(i%2?1:-1)*sd;T=8.6;ds=520*Math.exp(-2.4*u)+84+(i>>1)*28;const w=(e.wt=(e.wt||0)-dt)<=0||e.wl===undefined?(e.wt=.07,this.wall(this.s+ds,side,-6+(i%3)*13+4*Math.sin(u*.9+i))):null;if(w){e.wn=w.n;e.wl=e.wl===undefined?w.l:w.l}e.ws=damp(e.ws??e.wl??side*50,e.wl??side*50,9,dt);v=-6+(i%3)*13+4*Math.sin(u*.9+i);this.gun(e,u,[2.0,3.6,5.2,6.8]);const p=this.P(this.s+ds,e.ws,v);e.side=side;this.rc=[ds,e.ws,v];this.put(e,p,dt);if(u>T){e.gone=1;this.lost(e)}return}
  else if(e.m==='drift'){T=9.5;ds=360-37*t+j[0]*70+i*7;l=(((i*2.4)%1.7)-.85)*27+j[1]*9;v=2+(((i*1.7)%1.5)-.75)*16+3*Math.sin(t*1.1+i);if(ds<-24){e.gone=1;this.lost(e);return}}
  // 後ろに付いて撃ってくる。宙返りすると前へ行き過ぎて、背中を見せる
  if(e.m==='tail'){const u=Math.max(t-i*.3,0),k=i-(n-1)/2;if(!e.ov){ds=lerp(-190,-50-Math.abs(k)*9,smooth(0,1.5,u));l=this.l*.7+k*15+4*Math.sin(u*1.3+i);v=this.h*.7+9+3*Math.sin(u*1.7+i);e.d0=ds;e.l0=l;e.v0=v;const G=[2.2,3.3,4.4,5.5,6.6];if(e.shot<G.length&&u>=G[e.shot]+i*.22){e.shot++;this.shootB(this.s+ds,ds,l,v)}if(u>7.6){e.ov=e.late=1;e.t0=t;e.shot=0}T=99}
   else{const w=Math.max(0,t-e.t0),q=smooth(0,1.15,w);ds=lerp(e.d0,86+(i%2)*20,q);l=lerp(e.l0,k*14+7*Math.sin(w*1.2+i),q);v=lerp(e.v0,7+(i%3)*7+4*Math.sin(w*1.6+i*2),q)+16*Math.sin(3.14*q);if(e.late)this.gun(e,w,[2,3.4,4.8]);T=e.t0+(e.late?6.5:6);if(w>5.2){ds+=(w-5.2)**2*190;v+=(w-5.2)**2*30}}}
  // 上から降りてくる・下から湧き上がる・大きな親が頭上を追い越して前に居座る
  if(e.m==='dive'){t-=i*.2;const k=i-(n-1)/2,u=Math.max(t,0);ds=230-140*smooth(0,1.6,u)+(i%2)*20;l=k*15+sd*10*Math.sin(u*1.1);v=lerp(135,4+(i%3)*9,smooth(0,1.5,u))+4*Math.sin(u*1.5+i);this.gun(e,u,[2.1,3.7,5.3]);T=7;if(u>5.9){ds+=(u-5.9)**2*180;v+=(u-5.9)**2*30}}
  if(e.m==='rise'){t-=i*.16;const k=i-(n-1)/2,u=Math.max(t,0);ds=190-100*smooth(0,1.8,u);l=k*14*lerp(.35,1,smooth(.2,1.8,u))+sd*14*Math.sin(u*.9);v=lerp(-95,14,smooth(0,1.3,u))+10*Math.sin(u*1.3+i*.7);if(i%2)this.gun(e,u,[2.3,4.2,6.1])}
  if(e.m==='heavy'){const u=t;T=24;ds=lerp(-130,128,smooth(0,2.8,u))+(u>21?(u-21)**2*150:0);l=sd*24*Math.sin(u*.52);v=lerp(58,17,smooth(.6,2.9,u))+7*Math.sin(u*.8);if((e.gn=(e.gn??3.6)-dt)<=0&&u<21&&!e.hid&&this.tp!=='谷'){e.c=(e.c||0)+1;e.gn=e.c%3?1.9:3.0;this.fan(e.p,1.9,e.c%3?3:7,e.c%3?13:34,e.c%3===2?10:0)}}
  // 後ろから両脇をかすめて抜き、目の前で群れになる
  if(e.m==='pass'){const k=i-(n-1)/2,u=Math.max(t-i*.13,0),s_=i%2?1:-1,q=smooth(.95,2.4,u);T=6.8;ds=lerp(-75,82+Math.abs(k)*9,smooth(0,1.45,u));l=lerp((this.l+s_*(15+(i%3)*5))/clamp((at(this.C.main,clamp(this.s+ds,0,this.end)).w*.80-8)/64,.3,1),k*11+13*Math.sin(u*1.25+i*.6)*sd,q);v=lerp(this.h+5+(i%3)*4,9+12*Math.sin(u*1.05+i*.9),q);if(i%2===0)this.gun(e,u,[3.0,5.0,7.0]);if(e.k!=='ray'&&u>6){ds+=(u-6)**2*190;v+=(u-6)**2*34}}
  // 正面から突っ込んで来て、撃ちながら脇をすれ違う
  if(e.m==='head'){const u=t-i*.42,D=560,V=235;T=99;ds=D-V*Math.max(u,0);if(e.j3===undefined&&ds<330){e.j3=clamp(this.l+(i%2?1:-1)*(13+(i%3)*4),-46,46);e.j4=clamp(this.h+5+(i%3)*5,-10,26)}const l0=(i-(n-1)/2)*24,v0=16+(i%2)*14,q=smooth(330,60,ds);l=lerp(l0,e.j3??l0,q)+5*Math.sin(u*3+i);v=lerp(v0,e.j4??v0,q);if(e.shot<2&&ds<(e.shot?215:330)&&!e.hid){e.shot++;this.shoot(e.p,1.25,(this.r()-.5)*6,(this.r()-.5)*5)}if(ds<-34){e.gone=1;this.lost(e);return}}
  // 味方機を追う。味方と自機の間を、同じ道筋で飛ぶ
  if(e.m==='hunt'){const a=e.al||(e.al=this.G.get(e.g)?.al),u=Math.max(t-.35-i*.12,0);T=10.4;const q=this.track(Math.max(0,t-.34*(i+1)),sd);ds=q[0]-20-13*i;l=q[1]+(i-1)*7;v=q[2]+3*Math.sin(u*2.2+i*2);if((e.tk=(e.tk??1.6+i*.3)-dt)<=0&&a&&!a.done){e.tk=.55;this.emit('chase',{p:e.p.slice(),q:a.p.slice()})}if(u>4)this.gun(e,u,[5.6,8.2])}
  // 海から飛び出して目の前に居座る大エイ
  if(e.m==='breach'){const u=t;T=15;ds=lerp(330,118,smooth(0,2.4,u))+(u>12.4?(u-12.4)**2*160:0);l=sd*22*Math.sin(u*.6);v=u<1.5?lerp(-120,58,Math.sin(1.5708*sat(u/1.5))):lerp(58,16,smooth(1.5,3.4,u))+7*Math.sin(u*.8);if(!e.bz&&u>.55){e.bz=1;const q=this.P(this.s+ds,l,0);this.emit('breach',{p:[q[0],0,q[2]],k:.55})}if((e.gn=(e.gn??3.2)-dt)<=0&&u<12&&!e.hid&&this.tp!=='谷'){e.c=(e.c||0)+1;e.gn=2.4;this.fan(e.p,1.9,e.c%2?3:5,e.c%2?13:26,0)}}
  if(e.m==='sky'){const u=Math.max(t-i*.15,0);ds=lerp(170,120,sat(u/3))+20*Math.sin(u+i);l=sd*(120-34*u)+i*sd*9;v=26+12*Math.sin(u*1.2)+(i%2)*9;T=7.5+i*.15;if(i%2)this.gun(e,u,[2.4,4.6])}
  this.put(e,this.rel(ds,l,v),dt);if(e.k==='oya'&&this.mode==='rail')this.ram_(e.p,30);if(t>T){if((e.k==='ray'||this.st.swarm?.includes(e.k))&&this.mode==='rail'&&this.s>2600&&e.rc){e.dv={t:-i*.16,rc:e.rc.slice(),to:null};return}if(e.k==='ray'&&t<T+1.1){e.p=add(e.p,mul(this.up,(t-T)**2*70));return}e.gone=1;this.lost(e)}}
 put(e,p,dt){e.rc=this.rc;const o=e.q||p;e.q=p;const dv=mul(sub(p,o),1/Math.max(dt,1e-3)),f=norm(add(mul(sub(dv,mul(this.f,(this.vs||0)*.55)),1),mul(this.f,1e-3)));e.f=dt>0?norm(mix3(e.f,f,1-Math.exp(-6*dt))):e.f;const tr=dot(cross(e.f,f),[0,1,0]);e.roll=damp(e.roll,clamp(-tr*5,-1,1),4,Math.max(dt,0));e.p=p}
 // 編隊の最後: 自機めがけて1体ずつ突っ込む
 dive(e,dt){const d=e.dv;d.t+=dt;if(d.t>0&&!d.to){const o=this.off(0,0);d.to=[this.l+this.vl*.35+o[0],this.h+this.vh*.35+o[1]]};const u=Math.max(0,d.t)/1.35,k=smooth(0,.92,u),ds=d.rc[0]*(1-u)-46*u*u;this.rc=[ds,d.to?lerp(d.rc[1],d.to[0],k):d.rc[1],(d.to?lerp(d.rc[2],d.to[1],k):d.rc[2])+9*Math.sin(3.14*sat(u))];this.put(e,this.P(this.s+ds,this.rc[1],this.rc[2]),dt);if(u>1){e.gone=1;this.lost(e)}}
 gun(e,u,T){if(e.shot<T.length&&u>=T[e.shot]*(this.tp==='山'?.52:.76)){e.shot++;if(!e.hid&&this.tp!=='谷'&&this.r()*(this.tp==='山'?.6:1)<(this.st.heat?this.st.heat(this):this.mode!=='rail'?1:this.s<3500?.08+.37*(this.s/3500)**1.5:this.s<11000?.58:this.s<SER.s0?.7:1))this.shoot(e.p,1.75+this.r()*.35,(this.r()-.5)*5,(this.r()-.5)*4)}}
 // 開幕だけ狙いを散らす。操作を覚える前に撃墜されると、遊び始める前に終わるため
 off(a,b){const g=this.gr(),q=this.r()*6.283,m=g>0?(8+this.r()*12)*Math.min(1,.4+g*1.8):0;return[(this.r()-.5)*a+Math.cos(q)*m,(this.r()-.5)*b+Math.sin(q)*m]}
 gr(){return this.mode==='rail'?clamp(1-this.s/3000,0,1):0}
 // ---- 機雷と落石: 世界に置いてあり、自機の方が近づいていく ----
 field_(c,n,w){const g=this.lim(c);for(let i=0;i<n;i++){const a=i*2.4+this.r()*.8,q=Math.sqrt((i+.5)/n)*1.05,s=c+(this.r()-.5)*2*w;this.unit('mine',{m:'fix',s,l:Math.cos(a)*q*(g[1]+4),y0:3+Math.sin(a)*q*20,j:this.r()*6.28,p:this.P(s,0,-900)})}}
 rocks(n,sd){for(let i=0;i<n;i++){const s=this.s+350+i*62+this.r()*24,g=this.lim(s);this.unit('rock',{m:'fix',s,fall:1.9+i*.36,l:clamp(this.l*.5+(i%2?1:-1)*sd*(4+this.r()*22),-g[0],g[1]),y0:-4+this.r()*16,j:this.r()*6.28,sz:.8+this.r()*.5})}this.emit('rocks',{n})}
 fix(e,dt){const ds=e.s-this.s;let v=e.y0;if(e.fall){const u=sat(e.t/e.fall);v+=165*(1-u*u);if(e.t>e.fall+1.2)v-=60*(e.t-e.fall-1.2)**2}else v+=2.2*Math.sin(e.t*1.1+e.j);const o=e.p;e.p=this.P(e.s,e.l,v);e.rc=[ds,e.l,v];if(ds<-40||this.mode!=='rail')e.gone=1}
 // 爆発が隣の機雷・敵・壁へうつる
 pop(p,R,V,d=8){for(const e of this.E)if(!e.own&&e.hp>0&&!e.gone){const x=dist(e.p,p);if(x<R+e.rad*.5)this.Q.push({t:.07+x*.0032,f:()=>this.damage(e,d,V,e.p)})}this.smash(p,R*.62,2,V)}
 // ---- 壊せる壁・回る羽根・岩の山 ----
 near_(p,r,f){if(this.mode!=='rail')return;for(const o of this.ob)if(o.alive&&Math.abs(o.s-this.s)<950){const x=o.x-p[0],y=o.y-p[1],z=o.z-p[2];if(x*x+y*y+z*z>(o.R+r)**2)continue;for(const q of o.pc)if(q.a)f(o,q)}}
 cut(o,q,why,V){if(!q.a)return;q.a=0;o.alive--;this.brk++;this.score+=20*this.mul;this.gain(.002);if(this.cn)this.cnT=Math.max(this.cnT,1.3);this.emit('piece',{o,q,why,p:[q.x,q.y,q.z]});if(!o.alive||o.alive<o.n*.35&&!o.dn){o.dn=1}}
 smash(p,r,why,V){this.st.blow?.(this,p,r,why,V);let n=0;this.near_(p,r,(o,q)=>{if(Math.hypot(q.x-p[0],q.y-p[1],q.z-p[2])<r+q.rad*.6){this.cut(o,q,why,V);n++}});return n}
 // 大エイは壁を突き破って進む
 ram_(p,r){if(this.smash(p,r,2))this.emit('ramwall',{p})}
 field(dt){if(this.mode!=='rail')return;for(const o of this.ob){const d=o.s-this.s;if(o.spin&&Math.abs(d)<1600){o.ang+=o.spin*dt;for(const q of o.pc)if(q.a)setPiece(o,q)}
   if(!o.alive||d<-14||d>14||this.phase!=='play')continue;let h=null;for(const q of o.pc)if(q.a&&Math.hypot(q.x-this.p[0],q.y-this.p[1],q.z-this.p[2])<q.rad*.72+2.3){h=q;break}
   if(!h)continue;const p=[h.x,h.y,h.z];this.smash(p,13,1);if(this.rl>.05){this.score+=300;this.stop(.04,.3,'wall');this.emit('burst',{p})}else{this.why='壁';this.hurt(1,p);this.why=null;this.emit('crash',{p})}}}
 // ---- 連続撃破。途切れるまで点の倍率が上がり、次に来る群れも濃くなる。被弾で切れる ----
 get mul(){return 1+Math.min(this.cn,60)/20}
 chain_(n=1){const a=this.cn/10|0;this.cn+=n;this.cnM=Math.max(this.cnM,this.cn);this.cnT=2.8;if((this.cn/10|0)>a)this.emit('chain',{n:(this.cn/10|0)*10})}
 // ---- 緩急(road.js の TEMPO)。山: 補充が早く、撃ち返しも濃い → 片付け: 補充を止め、残りを落とさせる → 谷: 敵を出さず、輪を流す。連続撃破は谷では切れない ----
  // 谷の後に出す編隊は、間をあけて1つずつ。大きく遅れた物は、部品を持つ物だけ出す
 wait_(){return this.feel>0&&(this.tp==='片付け'||this.tp==='谷'||this.wvT>this.t)}
 late_(s,rw){if(!this.feel||this.s-s<60)return false;if(!rw&&this.s-s>420)return true;this.wvT=this.t+1.5;return false}
 tempo_(dt,n){if(!this.feel)return false;const L=this.T.TEMPO||[];while(this.tq<L.length&&!this.tp&&this.s>L[this.tq][1]+500)this.tq++;const q=L[this.tq];if(!q){this.tp='';return false}
  if(!this.tp&&this.s>=q[0])this.tp='山',this.emit('tempo',{k:'山'});if(this.tp==='山'&&this.s>=q[1]){if(q[2]>0){this.tp='片付け';this.tpT=0}else{this.tp='';this.tq++}}
  if(this.tp==='片付け'){this.tpT+=dt;if(!n&&this.tpT>.4||this.tpT>9){this.tp='谷';this.tpT=q[2];this.rests++;this.flow_();/* 残った弾は光になって消える。全部落とした時はビームも少し溜まる */const B=this.B.map(b=>b.p);this.B=[];if(!n)this.gain(.08);this.emit('tempo',{k:'谷',sec:q[2],B,ok:!n})}}
  else if(this.tp==='谷'&&(this.tpT-=dt)<=0){this.tp='';this.tq++;this.idl=0;this.wvT=0;this.emit('tempo',{k:''})}
  if(this.tp==='片付け'||this.tp==='谷'){this.cnT=Math.max(this.cnT,2.6);return true}return false}
 // 谷に流す輪: ゆるい弧に6つ。くぐって流すだけで、ビームが少し溜まる
 flow_(){const a=this.r()<.5?1:-1;for(let i=0;i<6;i++){const s=this.s+300+i*85,g=this.lim(s),x=.62*Math.sin(i*.75-.5)*a,y=.15+.4*Math.sin(i*.6);if(s>this.end-300)break;if(this.O.some(o=>o.s&&Math.abs(o.s-s)<50))continue;this.O.push({id:this.id++,s,p:this.P(s,x>0?x*g[1]:x*g[0],y>0?y*g[3]:y*g[2]),f:this.dir(s),r:9,n:1,t:0})}}
 pace(dt){const{WAVES,DECK}=this.T;if(this.cn&&!this.lz&&!this.S&&!this.W&&!this.X&&(this.cnT-=dt)<=0){this.emit('chainend',{n:this.cn});this.cn=0}
  if(this.mode!=='rail'||this.S||this.X||this.hold||this.phase!=='play'||this.s>this.end-700||this.sea&&!this.serpDone&&this.s>SER.s0-420)return;let n=0;for(const e of this.E)if(e.m!=='fix'&&e.hp>0){const d=e.rc?e.rc[0]:0;if(d>25||e.t<1.4)n++}
  if(this.tempo_(dt,n))return;this.idl=n>(this.tp==='山'?4:1)?0:this.idl+dt;const w=WAVES[this.wave];if(this.idl>.12&&(!w||w[0]-this.s>this.vs*1.1)){const D=DECK[this.zone];if(D){const q=D[this.dk++%D.length];this.idl=0;this.squad(q[0],q[1],q[2],this.r()<.5?1:-1);this.emit('extra',{})}}}
 // ---- 味方機: 追っ手を全部落とすと仲間になり、最後まで一緒に飛ぶ ----
 track(t,sd){const u=smooth(0,1.7,t);return[lerp(-60,132,u)+9*Math.sin(t*.8),lerp(sd*19,22*Math.sin(t*.95)*sd,u),lerp(11,9+10*Math.sin(t*1.35+.6),u)]}
 ally(sd){this.al={t:0,sd,p:this.P(this.s-60),v:[0,0,0],id:this.id++};this.emit('allyin',{})}
 join(){const i=[0,1,2].find(k=>!this.wg.some(w=>w.i===k));if(i===undefined)return;const a=this.al,w=newWing(this,i,a&&!a.dn?this.track(a.t,a.sd):null);if(a)w.p=a.p;this.wg.push(w);return w}
 wing(dt){const a=this.al;if(a){a.t+=dt;const q=this.track(a.t,a.sd),p=a.dn?add(a.p,mul(a.v,dt)):this.P(this.s+q[0],q[1],q[2]);if(dt>0)a.v=a.dn?add(a.v,[0,-40*dt,0]):mul(sub(p,a.p),1/dt);a.p=p;a.f=norm(add(a.v,mul(this.f,1)));if(a.dn&&a.t>a.dn+1.6)this.al=null;if(!a.dn&&a.t>10.2||this.mode!=='rail'&&!a.dn){a.dn=a.t;a.done=1;this.emit('allydown',{p})}}
  for(const w of this.wg)stepWing(this,w,dt)}
 wshot(w,b){const d=sub(b.p,w.p),m=len(d);if(m<8)return;const fv=mul(this.f,this.vs||0),T=clamp(m/700,.05,.7),n=mad(w.p,w.f,7);this.A.push({id:this.id++,k:0,g:0,w:1,p:n,pp:n,v:add(mul(norm(sub(b.p,n)),700),fv),tg:b,t:0,T,d:b.own?.16:.5,sd:1})}
 lost(e){if(e.m==='fix')return;if(e.hp>0&&!e.own){this.missed++;const g=this.G.get(e.g);if(g){g.ok--;g.left--}}}
 // ---- 敵の弾: まっすぐ飛ぶ。撃った時の自機の動きの先を狙うので、向きを変えれば外れる ----
 shoot(p,T,a=0,b=0){const o={id:this.id++,k:'bullet',p:p.slice(),t:0,T,hp:1};if(this.mode==='rail'){const r=this.inv_(p),g=this.lim();if(r[0]<50)return;o.r0=r;const w=this.off(0,0);a+=w[0];b+=w[1];const c=this.r()<(this.sea?this.s<SER.s0?.15:.45:this.st.camp?.(this)??lerp(.15,.45,sat(this.s/this.end)));o.to=[clamp(c?this.ml:this.l+this.vl*T*.45,-g[0],g[1])+a,clamp(c?this.mh_:this.h+this.vh*T*.45,-g[2],g[3])+b]}else{const[c,f]=this.orb(this.th-this.w*T),rt=norm(cross(f,[0,1,0])),k=this.r()<.45;o.v=mul(sub(add(mad(c,rt,(k?this.ml:this.l+this.vl*T*.3)+a),[0,(k?this.mh_:this.h+this.vh*T*.3)+b,0]),p),1/T)}this.B.push(o);this.emit('shoot',{p})}
 shootB(s,ds,l,v){const g=this.lim(),T=1.25,o=this.off(0,0);this.B.push({id:this.id++,k:'bullet',bk:1,p:this.P(s,l,v),t:0,T,hp:1,r0:[ds,l,v],to:[clamp(this.l+this.vl*T*.3,-g[0],g[1])+o[0],clamp(this.h+this.vh*T*.3,-g[2],g[3])+o[1]]});this.emit('shoot',{p:this.p,bk:1})}
 fan(p,T,n,w,h=0){for(let i=0;i<n;i++){const k=n>1?i/(n-1)*2-1:0;this.shoot(p,T+Math.abs(k)*.12,k*w,h*(1-k*k))}}
 shots_(dt){for(const b of this.B){b.t+=dt;b.pp=b.p;const u=b.t/b.T;let near=1e9;if(b.r0){if(this.mode!=='rail'){b.gone=1;continue}const r=b.r0,ds=r[0]*(1-u);b.p=this.P(this.s+ds,lerp(r[1],b.to[0],u),lerp(r[2],b.to[1],u));if(Math.abs(ds)<5)near=Math.hypot(lerp(r[1],b.to[0],u)-this.l,lerp(r[2],b.to[1],u)-this.h);if(ds<-22||(b.bk&&u>2.6))b.gone=1}else{b.p=mad(b.p,b.v,dt);near=dist(b.p,this.p);if(u>1.35)b.gone=1}
   if(!b.gone&&this.st.cover?.(this,b))b.gone=1;if(b.gone||this.phase!=='play')continue;if(this.lp>0){if(near<K.hitR+2&&this.age()<K.just)this.clutch(b.p);continue}if(this.rl>.10&&near<8.5){b.gone=1;if(this.age()<K.just)this.clutch(b.p);this.deflect(b)}else if(near<K.hitR){b.gone=1;this.hurt(1,b.p)}else if(near<8&&!b.gz){b.gz=1;this.emit('graze',{p:b.p})}}
  // 体当たり
  if(this.phase==='play'&&this.lp<=0)for(const e of this.E)if(!e.own&&!e.gone&&dist(e.p,this.p)<e.rad*.62+2.6){if(this.rl>.10){if(this.age()<K.just)this.clutch(e.p);continue}this.why=e.k==='rock'?'岩':e.k==='mine'?'機雷':'体'+(this.dbg?e.k+(e.dv?'突':e.m):'');this.hurt(1,e.p);this.why=null;this.damage(e,e.k==='oya'?6:99,null,e.p)}this.B=this.B.filter(b=>!b.gone)}
 deflect(b){this.ok_();let tg=null,m=1e9;for(const e of this.E)if(e.on&&e.hp>0&&!e.hid){const d=dist(e.p,this.p);if(d<m){m=d;tg=e}}this.score+=50;this.A.push({id:this.id++,k:2,p:b.p.slice(),pp:b.p.slice(),v:add(mul(this.f,700),mul(this.f,this.vs)),tg,t:0,T:clamp(m/700,.12,.7),d:3});this.emit('deflect',{p:b.p})}
 // 回避を始めてからの秒。当たる寸前に回避を始めると「見切り」: 時間が一瞬遅くなり、発射管が全部埋まり、ビームも溜まる
 ok_(){if(!this.wa)return;this.wa=0;this.rcd=Math.min(this.rcd,Math.max(0,this.rl)+K.rollCd*.6);this.rcT=K.rollT+K.rollCd}
 age(){return this.rl>0?K.rollT-this.rl:this.lp>0?K.loopT-this.lp:9}
 clutch(p){if(this.clu||this.phase!=='play')return;this.clu=1;this.cls++;this.score+=500;this.gain(.16);this.tb=this.tubes;this.stop(.34,.28,'clutch');this.emit('clutch',{p})}
 hurt(n,p){if(this.phase!=='play'||this.W?.act==='die'||this.X?.act==='die')return;if(this.lp>0||this.rl>.08){this.ok_();if(this.age()<K.just)this.clutch(p);return}if(this.inv>0)return;if(this.cn>=5)this.emit('chainend',{n:this.cn,hit:1});this.cn=0;this.shield-=n;this.took+=n;this.inv=.9;this.hit=1;if(this.feel)this.stop(0,0,'hurt');this.emit('dmg',{p,n,why:this.why})}
 // ---- 照準と武器 ----
 targets(){return this.E.filter(e=>e.on&&e.hp>0&&!e.gone&&!e.hid)}
 // 照準の先の点と、照準に重なっている敵
 aim(R,no){const cam=this.cam||this.view(),a=this.asp||16/9,t=Math.tan(cam.fov/2),d=add(add(qrot(cam.q,[0,0,-1]),mul(qrot(cam.q,[1,0,0]),this.cx*t*a)),mul(qrot(cam.q,[0,1,0]),this.cy*t)),P=mad(cam.p,d,K.aimD);let b=null,m=R;for(const e of this.targets()){if(no&&no.includes(e))continue;const s=this.proj(e.p,cam,a);if(!s||s[2]<30)continue;const q=Math.hypot((s[0]-this.cx)*a,s[1]-this.cy)-Math.min(.12,e.rad/(s[2]*s[3])*.9);if(q<m){m=q;b=e}}return[P,b]}
 get tubes(){return this.lo.tube[this.lv]}
 weapon(dt,I){const[P,e]=this.aim(K.assist*(this.beam?.cl?3:1)),L=this.lo;this.aimP=P;this.over=e;if(this.phase!=='play'){this.ch=this.hd=this.cg=0;this.lks=[];this.lz=null;return}
  this.gain(dt*.022*this.gk);this.tb=Math.min(this.tubes,this.tb+dt/L.mr*Math.pow(POW[this.lv],.7));
  if(I.sp&&!this.spl&&this.bg>=K.bMin&&!this.lz&&this.lp<=0){this.beams++;this.lz={t:0,tk:0,V:this.vol(),d:null};this.emit('lzon',{p:this.nose()})}this.spl=I.sp;
  this.rack(dt,I);if(this.lz){this.hd=this.ch=this.cg=0;this.laser(dt,P,e,I);return}
  // 主砲: 押している間は撃ち続け、同時に溜まる
  this.cd-=dt;if(I.fire){this.hd+=dt;this.ch=sat((this.hd-K.chgA)/K.chgT);if(this.ch>=1&&!this.cg){this.cg=1;this.emit('charged',{})}if(this.cd<=0&&this.lp<=0){this.cd=Math.max(this.cd+L.gap,L.gap*.5);this.bolt(P,e)}}
  else{if(this.cg&&this.lp<=0){this.big(P,this.aim(K.assist*2.4)[1],this.vol());this.cd=.16}if(this.lp<=0||!this.cg)this.hd=this.ch=this.cg=0}}
 // ミサイル: 押している間、照準のまわりの敵を次々に捕まえる。倒すのに要る数だけ割り振る
 rack(dt,I){const L=this.lks=this.lks.filter(q=>q.hp>0&&!q.gone&&q.on&&!q.hid),N=Math.floor(this.tb+1e-4);
  if(I.ms){if(!this.mh){this.mh=1;this.lT=0}this.lT-=dt;if(this.lT<=0&&L.length<N){const cam=this.cam||this.view(),a=this.asp||16/9;let b=null,m=1e9;for(const e of this.targets()){let n=0;for(const q of L)if(q===e)n++;if(n>=(e.own||e.k==='oya'?Math.max(4,Math.ceil(N*.7)):Math.ceil(e.hp/this.lo.md)))continue;const s=this.proj(e.p,cam,a);if(!s||s[2]<30||s[2]>620)continue;const d=Math.hypot((s[0]-this.cx)*a,s[1]-this.cy)-Math.min(.12,e.rad/(s[2]*s[3])*.9);if(d>K.lockR)continue;const q=d+n*(e.own?.1:10);if(q<m){m=q;b=e}}if(b){L.push(b);this.lT=K.lockT;this.emit('lock',{p:b.p,n:L.length,full:L.length===N})}}}
  else if(this.mh){this.mh=0;if(L.length&&this.lp<=0){const V=this.vol();V.w=.2+.06*L.length;this.salvos++;L.forEach((e,i)=>this.missile(e,i,V));for(const w of this.wg)for(let j=0;j<2;j++)this.missile(L[(w.i*2+j)%L.length],L.length+w.i*2+j,V,w);this.tb-=L.length;this.emit('salvo',{n:L.length})}else if(!L.length)this.emit('empty',{});this.lks=[]}}
 // 1回の攻撃で壊した数をまとめる
 vol(){const V={kills:0,w:0,t:0};this.Vs.push(V);return V}
 vols(dt){for(const V of this.Vs){if((V.w-=dt)>0||this.lz?.V===V||this.A.some(a=>a.V===V)){V.t=0;continue}if((V.t+=dt)<.3)continue;V.done=1;const n=V.kills;if(n>this.maxN)this.maxN=n;if(n<2)continue;const sc=100*n*n;this.score+=sc;const bo=n>=8&&!this.lz&&this.t-(this.bt||-9)>15;if(bo){this.bt=this.t;this.boost=Math.min(1,.35+n*.05)}this.emit('volley',{n,score:sc,bo})}this.Vs=this.Vs.filter(V=>!V.done)}
 // 大出力ビーム: 照準へ向けて貫き、敵も弱点も敵弾も焼く
 laser(dt,P,e,I){const z=this.lz,p=this.nose(),C=this.beam?.cl,L=this.lo,d=norm(sub(e?e.p:P,p));if(z.end!==undefined){if((z.end-=dt)<=0){this.lz=null;this.emit('lzoff',{})}return}
  z.t+=dt;z.d=z.d?norm(mix3(z.d,d,1-Math.exp(-(e?14:10)*dt))):d;z.p=p;z.w=this.wg.length;z.k=(1+.35*sat(z.t/1.8))*(1+.16*z.w);z.L=C?dist(this.beam.e,p):0;const at=(q,r)=>{const w=sub(q,p),k=dot(w,z.d);return k>-4&&k<(z.L||K.bL)&&len(mad(w,z.d,-k))<r+k*.010};z.on=z.t>.28;
  if(z.on){this.bg=Math.max(0,this.bg-dt/L.bT*(C?.55:1));if(!z.f){z.f=1;this.stop(.05,.2,'beam');this.emit('lzfire',{p})}if((z.tk-=dt)<=0){z.tk+=.1;for(const q of this.targets())if(!(C&&q===this.beam.el)&&at(q.p,q.rad+K.bR)){this.score+=20;this.damage(q,(q.own?K.bD:4)*L.bD*z.k,z.V,q.p,3)}}this.st.laser?.(this,z,at,dt);this.near_(p,1e3,(o,q)=>{if(at([q.x,q.y,q.z],q.rad+K.bR*.8))this.cut(o,q,2)});for(const b of this.B)if(!b.gone&&at(b.p,16)){b.gone=1;this.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}}
  if(this.bg<=0||(!I.sp&&z.t>.6&&!C)){z.end=.18;z.on=false}}
 // ミサイル1発: 翼の下で順番を待ち → 外と下へ放り出され → 間を置いて点火 → 弧を描いて一気に加速する
 missile(e,i,V,w){const sd=i&1?1:-1,j=(i>>1)%4;this.mis++;this.A.push({id:this.id++,k:3,i,sd,j,p:this.pod(sd,j),pp:this.p,v:[0,0,0],tg:e,t:0,dl:i*.055,d:w?4:this.lo.md,V,w})}
 pod(sd,j){return add(mad(this.p,this.rt,sd*(3.0+j*.8)),mul(this.up,-1.3))}
 fly(b,dt){const a=b.t-b.dl,vs=this.mode==='rail'?this.vs||0:70;if(a<0){b.p=b.w?add(b.w.p,mul(this.rt,b.sd*2.5)):this.pod(b.sd,b.j);return false}
  if(!b.on){b.on=1;b.v=add(mul(this.f,vs+10),add(mul(this.rt,b.sd*(24+11*b.j+this.r()*9)),mul(this.up,-20+15*b.j+this.r()*7)));this.emit('mshot',{p:b.p,sd:b.sd,i:b.i,id:b.id})}
  if(a<.16){b.v=mad(b.v,[0,1,0],-46*dt);b.p=mad(b.p,b.v,dt);return true}
  if(!b.ig){b.ig=1;this.emit('mign',{p:b.p,id:b.id,v:b.v})}
  // 狙った敵が先に倒れたら、まだ誰も追っていない敵へ移る
  if(!b.tg||b.tg.hp<=0||b.tg.gone||!b.tg.on){b.tg=null;const D=norm(b.v);let m=1e9;for(const e of this.targets()){const w=sub(e.p,b.p),l=len(w);if(l>420||dot(w,D)<l*.4||!e.own&&this.A.some(o=>o!==b&&o.k===3&&o.tg===e))continue;if(l<m){m=l;b.tg=e}}}
  const g=b.tg,sp=vs+50+345*Math.min(1,(a-.16)/.6),D=norm(b.v),R=g?dist(g.p,b.p):0,w=g?norm(sub(mad(g.p,sub(g.v,mul(this.f,vs)),Math.min(.6,R/390)),b.p)):this.f,tn=1-Math.exp(-dt*(.8+16*sat((a-.2)/.4)+26*sat((a-1.1)/.5)));b.v=mul(norm(mix3(D,w,tn)),sp);b.p=mad(b.p,b.v,dt);return true}
 nose(){return add(mad(this.p,this.jf||this.f,8),mul(this.up,-.3))}
 bolt(P,e){const p=this.nose(),k=this.shots&1?1:-1,L=this.lo,W=POW[this.lv],fv=mul(this.f,this.vs||0);this.shots++;
  if(L.gun==='scat'){const n=[6,8,11][this.lv],d=norm(sub(e?mad(e.p,sub(e.v,fv),dist(e.p,p)/K.shotV):P,p)),x=norm(cross(d,this.up)),y=cross(x,d);for(let i=0;i<n;i++){const a=i*2.4+this.r(),r=.052*Math.sqrt((i+.3)/n);this.A.push({id:this.id++,k:0,g:1,p,pp:p,v:add(mul(norm(add(d,add(mul(x,Math.cos(a)*r),mul(y,Math.sin(a)*r)))),K.shotV*(.92+.16*this.r())),fv),tg:null,t:0,T:.40,d:L.d*W/n,sd:i&1?1:-1})}this.emit('laser',{p,sd:0,lv:this.lv,g:1});return}
  const V=L.gun==='slug'?1150:K.shotV;let v,T=.8;if(e){let t=dist(e.p,p)/V;for(let i=0;i<3;i++)t=dist(mad(e.p,sub(e.v,fv),t),p)/V;T=Math.max(t,.03);v=mul(sub(mad(e.p,e.v,T),p),1/T)}else v=add(mul(norm(sub(P,p)),V),fv);
  this.A.push({id:this.id++,k:0,g:L.gun==='slug'?2:0,hs:L.gun==='slug'?[]:null,p,pp:p,v,tg:e,t:0,T,d:L.d*W,sd:k});this.emit('laser',{p,sd:k,lv:this.lv,g:L.gun==='slug'?2:0})}
 big(P,e,V){const p=this.nose();this.charges++;this.A.push({id:this.id++,k:1,p,pp:p,v:add(mul(norm(sub(P,p)),330),mul(this.f,this.vs||0)),tg:e,t:0,T:e?clamp(dist(e.p,p)/430,.25,1.0):.75,d:10,V});this.emit('cshot',{p,lk:!!e})}
 // 弾を進め、敵・弱点・体に当てる
 bolts(dt){const W=this.W,S=this.S;for(const b of this.A){b.t+=dt;b.pp=b.p;const g=b.tg;if(b.k===3){if(!this.fly(b,dt))continue}else{if(g&&g.hp>0&&!g.gone&&g.on){const r=Math.max(.02,b.T-b.t),w=mul(sub(mad(g.p,g.v,r),b.p),1/r);b.v=mix3(b.v,w,b.k===1?sat(b.t/b.T*1.4)*(1-Math.exp(-22*dt)):1-Math.exp(-14*dt))}b.p=mad(b.p,b.v,dt)}
   const d=sub(b.p,b.pp),q=dot(d,d)||1,q_=q;let h=null,m=1e9;for(const e of this.E){if(!e.on||e.hp<=0||e.gone||b.hs?.includes(e))continue;const w=sub(e.p,b.pp),u=sat(dot(w,d)/q),x=len(mad(w,d,-u));if(x<e.rad+(b.k?4:2.4)&&u<m){m=u;h=e}}
   if(!b.w&&this.mode==='rail'){let hq=null,mo=null,u0=h?m:1.01;this.near_(b.p,60,(o,q)=>{const w=[q.x-b.pp[0],q.y-b.pp[1],q.z-b.pp[2]],u=sat(dot(w,d)/q_),x=len(mad(w,d,-u));if(x<q.rad+(b.k?3:1)&&u<u0){u0=u;hq=q;mo=o}});if(hq){const p=mad(b.pp,d,u0);if(b.k===1){b.gone=1;this.burst(p,null,b.V)}else if(b.k===3){b.gone=1;this.mhit(b,p)}else{this.cut(mo,hq,b.g===2?2:0);if(b.g===2)this.smash(p,8,2);else b.gone=1;if(b.g!==1&&b.gone)this.smash(p,3,0)}if(b.gone)continue}}
   if(h){b.gone=1;const p=mad(b.pp,d,m);if(b.k===1)this.burst(p,h,b.V);else if(b.k===3)this.mhit(b,p,h);else{this.damage(h,b.d,b.V,p,b.k);if(b.hs&&!h.own&&h.k!=='oya'){b.gone=0;b.hs.push(h)}}if(b.gone)continue}
   if(this.st.block?.(this,b)){b.gone=1;b.k===1?this.burst(b.p,null,b.V):b.k===3?this.mhit(b,b.pp):this.emit('tink',{p:b.pp});continue}
   if(W&&W.p[1]>-120){const x=qrot([-W.q[0],-W.q[1],-W.q[2],W.q[3]],sub(b.p,W.p));if((x[0]/26)**2+((x[1]+12)/34)**2+(x[2]/130)**2<1){b.gone=1;b.k===1?this.burst(b.p,null,b.V):b.k===3?this.mhit(b,b.pp):this.emit('tink',{p:b.pp});continue}}
   if(S&&S.node.length)for(const[i,n]of S.node.entries())if(dist(n.p,b.p)<SER.R*TP(i/(S.node.length-1))*.72){b.gone=1;b.k===1?this.burst(b.p,null,b.V):b.k===3?this.mhit(b,b.pp):this.emit('tink',{p:b.pp});break}
   if(!b.gone&&b.t>(b.k===1?b.T+(g?.25:0):b.k===3?b.dl+(b.tg?3:1.6):b.g===1?b.T:.85)){b.gone=1;if(b.k===1)this.burst(b.p,null,b.V);if(b.k===3)this.mhit(b,b.p)}}this.A=this.A.filter(b=>!b.gone);this.vols(dt)}
 // ミサイルの着弾: まわりも巻き込む
 mhit(b,p,h){const r=this.lo.ms;this.smash(p,r*.8,2);this.emit('mhit',{p,z:r,boss:!!h?.own});if(h)this.damage(h,b.d,b.V,p,4);for(const e of this.E)if(e!==h&&e.on&&e.hp>0&&!e.gone&&!e.own&&dist(e.p,p)<r+e.rad*.5)this.damage(e,b.d*.4,b.V,e.p,4);for(const q of this.B)if(dist(q.p,p)<r){q.gone=1;this.emit('kill',{p:q.p,k:'bullet',e:q,v:[0,0,0]})}}
 // 溜め撃ちの爆発: 周りの敵も敵弾も巻き込む。同時に壊した数の2乗が点になる
 burst(p,h,V=this.vol()){this.emit('cblast',{p});this.smash(p,K.blastR*.9,2);if(h)this.damage(h,10,V,p,1);for(const e of this.E)if(e!==h&&e.on&&e.hp>0&&!e.gone&&dist(e.p,p)<K.blastR+e.rad*.5)this.damage(e,5,V,e.p,1);for(const b of this.B)if(dist(b.p,p)<K.blastR){b.gone=1;this.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}}
 damage(e,n,V,p,k=0){if(e.hp<=0||e.gone)return;const boss=!!e.own;if(boss&&e.own.wk>0)n*=1.6;
  // ボスの部位はミサイルだけで攻め続けると装甲が固まる。溜め撃ちかビームが当たると割れて元に戻る
  if(boss){const g=Math.exp(-(this.t-(e.gt||0))*.035);e.gd=(e.gd||0)*g;e.gt=this.t;if(k===4){n*=1-.78*sat(e.gd*1.25-.25);e.gd=Math.min(1,e.gd+n/110);if(e.gd>.85&&this.t-(this.gm??-99)>14){this.gm=this.t;this.emit('guard',{p:e.p.slice()})}}else if(k===1||k===3){if(e.gd>.5&&k===1)this.emit('gbreak',{p:e.p.slice()});e.gd=k===1?0:e.gd*.8}}
e.hp-=n;e.flash=1;if(boss&&this.phase==='play')e.own.took=(e.own.took||0)+n;if(e.hp<=0){e.hp=0;e.dead=1;const ds=boss?999:dist(e.p,this.p),nr=boss?0:sat((125-ds)/75);if(V&&e.k!=='mine')V.kills++;if(e.k!=='mine'&&e.k!=='rock')this.kills++;if(!boss)e.gone=1;this.chain_();this.score+=Math.round((boss?1000:PT[e.k]||100)*this.mul*(1+nr));this.gain(boss?.05:e.k==='oya'?.3:e.k==='mine'?.008:.013*(1+1.6*nr));if(e.k==='mine')this.pop(e.p,38,V);if(e.k==='rock')this.pop(e.p,22,V,4);this.st.killed?.(this,e,V,k);if(this.feel){if(boss||e.k==='oya'||e.heavy)this.stop(0,0,'part');else if(V&&e.k!=='mine'&&e.k!=='rock'){const n=V.kills,q=n===12?'mass12':n===8?'mass8':n===4?'mass4':0;if(q&&!(V.ms>=n)){V.ms=n;this.stop(0,0,q);this.emit('mass',{p:e.p.slice(),n})}}}else if(boss||e.k!=='ray'&&k!==3)this.stop(boss||e.k==='oya'?.15:.05,.1);this.emit('kill',{p:e.p.slice(),k:e.k,e,v:mul(this.f,(this.vs||0)*.5)});
   if(e.k==='kurage')for(const o of this.E)if(o!==e&&o.k==='kurage'&&o.hp>0&&dist(o.p,e.p)<40)this.Q.push({t:.13+dist(o.p,e.p)*.004,f:()=>this.damage(o,4,V,o.p)});
   const g=this.G.get(e.g);if(g){g.left--;if(g.left<=0&&g.ok===g.n&&n<90){this.score+=g.n*200;if(g.rw==='A'){const a=g.al;if(a&&!a.done&&this.al===a){a.done=1;const w=this.join();this.al=null;this.sv++;this.shield=Math.min(K.shield,this.shield+1);this.score+=3000;if(w)this.emit('allyjoin',{p:w.p,n:this.wg.length})}}else if(g.rw)this.drop(e,g.rw);this.emit('wipe',{p:e.p,n:g.n,score:g.n*200,rw:g.rw})}}}
  else{if(this.feel&&!boss&&HOLD[k]&&!(this.t-(e.ht||-9)<(k?.05:HOLDGAP))){e.ht=this.t;e.hs=HOLD[k]*this.fb.k;e.hT=e.hs}this.emit('hit',{p:p||e.p,k:e.k,e,boss,big:k===1,k_:k})}}
 // ---- 輪は3つで盾が1つ戻る。印の付いた編隊を全滅させると強化部品が出る ----
 kind(k){if(k==='P'&&this.lv>1)k='B';if(k==='S'&&this.shield>=K.shield)k='B';return k}
 drop(e,k){const g=this.lim(),kd=this.kind(k),R=6,N=0;if(this.mode==='rail'){const r=e.rc||this.inv_(e.p),s=this.s+Math.max(210,r[0]+95),L=this.lim(s);this.O.push({id:this.id++,s,p:this.P(s,clamp(r[1],-L[0]*.7,L[1]*.7),clamp(r[2],-L[2]*.6,L[3]*.6)),f:this.dir(s),r:R,n:N,kd,t:0})}else{const T=3.4,[c,f]=this.orb(this.th-this.w*T),rt=norm(cross(f,[0,1,0])),to=add(mad(c,rt,clamp((this.r()-.5)*36,-g[0],g[1])),[0,(this.r()-.3)*22,0]);this.O.push({id:this.id++,p:e.p.slice(),v:mul(sub(to,e.p),1/T),f,r:R,n:N,kd,t:0,T})}}
 items(dt){for(const o of this.O){o.t+=dt;if(o.v)o.p=mad(o.p,o.v,dt);const d=sub(o.p,this.bp),k=dot(d,this.f),x=len(mad(d,this.f,-k));
   // 強化部品は近づくと機体へ吸い寄せられる
   if(o.kd&&k>-6&&k<85&&x<24&&x>1)o.p=add(o.p,mul(mad(d,this.f,-k),-Math.min(1,dt*3.4)));
   if(this.phase==='play'&&Math.abs(k)<(o.v?14:8)&&x<o.r+(o.kd?5:2.5)){o.gone=1;if(o.kd){this.take(o);continue}const a=this.rings;this.rings+=o.n;this.score+=o.n*300;this.gain(.05);let sh=0;if((this.rings/3|0)>(a/3|0)&&this.shield<K.shield){this.shield++;sh=1}this.emit('ring',{p:o.p,n:o.n,sh})}else if(k<-30||(o.T&&o.t>o.T+1.2))o.gone=1}this.O=this.O.filter(o=>!o.gone)}
 take(o){const k=this.kind(o.kd);this.items_++;this.score+=500;if(k==='P'){this.lv++;this.tb=this.tubes}if(k==='S')this.shield=Math.min(K.shield,this.shield+2);if(k==='B')this.gain(.6);this.emit('item',{p:o.p,k,lv:this.lv,n:this.tubes})}
 // ---- 太い光: 狙いを定める線が出てから撃つ。動く・回避する・こちらのビームで押し返す、の3つで受けられる ----
 // md: aim=ゆっくり追ってくる sweep=端から端まで薙ぎ払う。el=光を吐く口
 blast(src,o={}){const g=this.lim(),sd=this.l>0?1:-1;this.beam={t:0,src,md:'aim',l:this.l,h:this.h,th:this.th,p:src(),W:.75,T:1.75,sd,...o};const b=this.beam;if(b.md==='sweep'){b.W=1.0;b.T=2.5;b.l=sd>0?g[1]+10:-g[0]-10}this.emit('aim',{p:b.p,md:b.md})}
 beamEnd(){const b=this.beam;if(this.mode==='rail')return this.P(this.s,b.l,b.h);const[c,f]=this.orb(b.th);return add(mad(c,norm(cross(f,[0,1,0])),b.l),[0,b.h,0])}
 beam_(dt){const b=this.beam,zl=this.lz&&this.lz.end===undefined;if(zl&&!(this.kb>.002)){const v=this.view0(),x=dot(sub(this.p,v.p),qrot(v.q,[1,0,0]));this.sb=-(x<0?-1:1)*Math.max(3,12.5-Math.abs(x)*.8)}this.kb=Math.max(0,Math.min(1,(this.kb||0)+(zl?dt/.32:-dt/.55)));if(!b?.cl)this.ck=this.ck>.003?damp(this.ck,0,4,dt):0;if(!b)return;b.p=b.src();const z=this.lz,C=b.cl;
  if(C){// 光と光の押し合い。照準を口に合わせ続けるほど強く押せる
   C.t+=dt;this.ct+=dt;this.cm=b.p;this.ck=damp(this.ck,1,4.5,dt);const d=norm(sub(b.p,this.nose())),c=z&&z.end===undefined&&z.d?Math.acos(clamp(dot(d,z.d),-1,1)):9;C.q=smooth(.15,.025,c);C.s+=(K.push*this.lo.bP*(1+.08*this.wg.length)*(.25+.75*C.q)-b.own.pw)*dt;b.e=mix3(this.nose(),b.p,clamp(C.s,.04,1));
   if(C.s>=1){this.beam=null;this.wins++;this.score+=5000;this.boost=1;b.own.wk=2.8;this.stop(.38,.18,'clwin');this.emit('clwin',{p:b.p});this.damage(b.el,b.el.max*.20,null,b.p,5);return}
   C.lo=c>.16?(C.lo||0)+dt:0;if(C.lo>(c>6?0:.35)||C.s<=.05){b.cl=null;b.md='aim';b.t=b.W+.05;b.T=b.W+.75;b.sg=.45;b.l=this.l;b.h=this.h;b.th=this.th;this.emit('cllose',{p:b.p})}return}
  b.t+=dt;if((b.sg=(b.sg||0)-dt)<=0){const v=(b.t<b.W-.15?26:15)*dt,x=this.l-b.l,y=this.h-b.h,q=Math.hypot(x,y)||1;if(b.md==='sweep'){b.h+=clamp(y,-9*dt,9*dt);if(b.t>b.W){const g=this.lim();b.l-=b.sd*(g[0]+g[1]+20)/(b.T-b.W)*dt}}else{b.l+=x/q*Math.min(q,v);b.h+=y/q*Math.min(q,v)}}
  const w=this.th-b.th;b.th+=Math.sign(w)*Math.min(Math.abs(w),(b.md==='sweep'||b.t<b.W-.15?.30:.055)*dt);b.e=this.beamEnd();if(b.t>=b.W&&!b.on){b.on=1;this.emit('beam',{p:b.p})}
  if(b.on&&b.el?.hp>0&&z?.on&&b.t<b.T-.12&&dot(norm(sub(b.p,z.p)),z.d)>Math.cos(.12)){b.cl={s:.40,t:0,q:1};this.ct=0;this.cs=this.l>0?-1:1;this.clashes++;this.stop(.12,.15,'clash');this.emit('clash',{p:b.p});return}
  if(b.on&&(b.sg||0)<=0&&this.phase==='play'&&dist(b.e,this.p)<6.8){const o=b.own;this.hurt(o&&!o.bh?1:2,this.p);if(o)o.bh=1}if(b.t>b.T)this.beam=null}
 // ---- ボスの口: 弾をばらまく → 溜める → 太い光。溜めの間に撃ち込むと止まり、光を押し返すと大きくひるむ ----
 maw(B,e,dt,o){const go=m=>{B.m=m;B.mt=0};B.mt=(B.mt||0)+dt;B.m||='fan';B.n||=0;const hp=e.hp/e.max;B.pw=hp<.45?.50:.42;
  if(B.wk>0){B.op=true;B.charge=0;if((B.wk-=dt)<=0){B.op=false;B.n++;go(o.next?.(hp)||'fan')}return}
  if(B.m==='fan'){B.op=false;B.charge=0;if(!B.fd){B.fd=1;o.fan(hp)}if(B.mt>o.tf){B.fd=0;B.took=0;B.op=true;go('chg');this.emit('open',{})}}
  else if(B.m==='chg'){B.charge=sat(B.mt/o.tc);B.need=o.need*(1+.8*(B.st||0));if(B.took>=B.need){B.st=(B.st||0)+1;B.wk=2.2;B.un=0;this.emit('stun',{p:e.p});this.aid(B,e)}else if(B.mt>o.tc){go('beam');this.blast(()=>e.p,{el:e,own:B,md:hp<.62&&B.n%2?'sweep':'aim'})}}
  else if(B.m==='beam'){B.charge=1;if(!this.beam&&(B===this.W||B.rep)&&(B.un=(B.un||0)+1)>=5&&B.un%2){this.blast(()=>e.p,{el:e,own:B,md:'aim'});this.emit('open',{})}else if(!this.beam){B.charge=0;B.op=false;B.n++;go(o.next?.(hp)||'fan')}}}
 // 弱点は組ごとに順に開く。今の組を壊すと、一拍おいて次の組が光る
 grp(B,L,n){if(L[0].w===undefined)L.forEach((e,i)=>e.w=Math.floor(i/n));const w=Math.min(...L.filter(e=>e.hp>0).map(e=>e.w));if(L.wv===undefined){L.wv=w;return w}if(w!==L.wv&&w<99){if(L.wt===undefined){L.wt=B.T+.8;L.wx=w;return -1}if(B.T<L.wt)return -1;L.wv=w;L.wt=undefined}return L.wv}
 // 盾が少ない時だけ、節目で補給を落とす。1体につき2回まで
 aid(B,e){if(this.shield<=3&&(B.aid=(B.aid||0)+1)<=2)this.drop(e,'S')}
 // 面のボス: this.X に置く。kill_=倒した合図 win_=面の終わり
 boss_(X){this.X=X;X.took??=0;X.charge??=0;X.t??=0;X.T??=0;X.act??='in';this.emit('boss',{k:X.k,n:X.name,en:X.en});return X}
 kill_(p,sc=20000){const X=this.X;X.act='die';X.t=0;X.op=false;this.B=[];this.beam=null;this.score+=sc;this.ts=.3;this.tsT=.9;this.tsD=0;this.emit('bossdie',{k:X.k,n:X.name,sc,p})}
 win_(){this.score+=50000+this.shield*3000;this.phase='clear';this.emit('clear',{})}
 // ==== 中ボス: 大蛇 ====
 serpentIn(){const S=this.S={act:'in',t:0,T:0,hs:-90,open:0,node:[],took:0,charge:0,beamN:0,die:0,pt:[0,0,0,0],lw:0,lx:0,ly:0,sx:1,amp:1,v_:{},a_:{}};S.core=[];for(let i=0;i<SER.cores;i++)S.core.push(this.unit('core',{own:S,hp:17,n:i+2,on:false,rad:6}));S.throat=this.unit('throat',{own:S,hp:440,on:false,rad:10});this.emit('boss',{k:'serpent'});
  // 頭: hp=[前方の距離,左右,上下] hv=速さ ha=加速度。tr=頭の通った跡。胴はこの跡だけを通る
  S.rr=rng((this.s*8|0)+(this.play*60|0));S.hp=[-90,-10,20];S.hv=[60,14,0];S.ha=[0,0,0];S.kf=[0,0,0];S.U=0;S.u=-FL;S.ph=0;S.lf=1;S.gl=[268,18,14];S.gt=0;S.sq=[];S.tr=[];for(let d=360;d>0;d-=4)S.tr.push([-90-d,-10-14/145*d,20,-2.2*d/145,1,0]);
  this.go_(4,[[1.5,40,16,22],[2.8,196,8,13],[4,266,-14,15]],[4,-9,0])}
 // 決まった時間で通り抜ける動き。始めは今の速さと加速度をそのまま引き継ぐ
 go_(T,K,v1){const S=this.S,p=S.hp.slice();S.mv={t:0,T,p,v:S.hv.slice(),a:S.ha.slice(),f:path_([0,...K.map(k=>k[0])],[p,...K.map(k=>k.slice(1))],S.hv,v1)}}
 // 折り返し: 半径Rの半円。t0=入る時刻 x=入る所 d=入る側 sg=1で前へ向いて入り手前へ返る(-1は逆) v=高さ
 loop_(t0,x,d,v,sg=1,l0=d*31,R=44,T=.95){this.way(x,0,0);const A=31,up=Math.sqrt(Math.max(900,4*R*R-(2*A*Math.max(.4,this.kw_))**2))*.8,o=[];for(let j=0;j<=4;j++){const a=j*Math.PI/4;o.push([t0+T*j/4,x+sg*R*Math.sin(a)+FL*T*j/4,l0+d*A*(Math.cos(a)-1),v+up*(1-Math.cos(a))/2])}return o}
 // ボス用のなめらかな道。元の道は16mごとの直線つなぎで、そのまま使うと体が折れて進む。x=自機からの距離 → 世界
 way(x,l,v){let T=this.wy_;const S0=13200,H=12;if(!T){T=this.wy_=[];for(let s=S0;s<23600;s+=H){const p=this.P(s),a=at(this.C.main,clamp(s,0,this.end));T.push([p[0],p[1],p[2],-a.hz,a.hx,Math.min(1,(a.w*.80-8)/64)])}}const f=clamp((this.s+x-S0)/H,1,T.length-3.01),i=f|0,t=f-i,t2=t*t,t3=t2*t,w=[(1-3*t+3*t2-t3)/6,(4-6*t2+3*t3)/6,(1+3*t+3*t2-3*t3)/6,t3/6],o=[0,0,0,0,0,0];for(let j=0;j<4;j++){const q=T[i-1+j];for(let k=0;k<6;k++)o[k]+=q[k]*w[j]}this.kw_=o[5];const L=l*o[5];return[o[0]+o[3]*L,o[1]+v,o[2]+o[4]*L]}
 // 頭を動かす。決まった動きの間はその曲線、それ以外は狙いへ重く寄る
 head_(dt,g,w){const S=this.S,M=S.mv,p=S.hp,v=S.hv,a=S.ha,F=S.kf;for(let k=0;k<3;k++)F[k]=damp(F[k],0,9,dt);
  if(M){M.t+=dt;const t=Math.min(M.t,M.T),[q,qv,qa]=M.f(t),B=.45,u=sat(t/B),e=u*u*u*(u*(6*u-15)+10),e1=u<1?30*u*u*(u-1)*(u-1)/B:0,e2=u<1?60*u*(2*u*u-3*u+1)/B/B:0;for(let k=0;k<3;k++){const c=M.p[k]+M.v[k]*t+M.a[k]*t*t/2,cv=M.v[k]+M.a[k]*t,d=q[k]-c,d1=qv[k]-cv,d2=qa[k]-M.a[k];p[k]=c+d*e;v[k]=cv+d1*e+d*e1;a[k]=M.a[k]+d2*e+2*d1*e1+d*e2}if(M.t>=M.T){for(let k=0;k<3;k++)p[k]+=v[k]*(M.t-M.T);S.mv=null}}
  else for(let k=0;k<3;k++){a[k]=damp(a[k],w[k]*w[k]*(g[k]-p[k])-2*(w[3]||1)*w[k]*v[k]+F[k],w[4]||12,dt);v[k]+=a[k]*dt;p[k]+=v[k]*dt}S.hs=p[0]}
 // 次に向かう先を自分で選ぶ。左右を渡り、間の長さも行き先も毎回違う
 roam(dt,x,lo,hi,y0,y1,t0,t1){const S=this.S,r=S.rr;if((S.gt-=dt)<=0){S.gs=-(S.gs||1);S.gt=lerp(t0,t1,r());S.gl=[x+(r()-.5)*16,S.gs*lerp(lo,hi,r()),lerp(y0,y1,r())]}return S.gl}
 serpent(dt){const S=this.S;S.t+=dt;S.T+=dt;const live=S.core.filter(c=>c.hp>0).length,F=S.kf;let g=S.gl,w=[1.1,1.5,1.2],amp=1,sx=1,u=S.back?FL:-FL,lw=0,dash=0,mo=.05+.04*Math.sin(S.T*1.1)+.03*Math.sin(S.T*.47+1),mw=5.5,mz=.8,ml=.055,br=.8;const MT=S.mv?S.mv.t:0;
  if(S.rb)u=lerp(-FL,FL,smooth(.45,.95,S.mv?MT:9));if(S.act==='in'){mo=S.t<.7?-.05:.95*smooth(.9,1.5,S.t)*smooth(3.1,2.3,S.t);if(S.t>3.2){S.act='body';S.t=0;S.gun=1.2}}
  else if(S.act==='body'){g=this.roam(S.mv?0:dt,266,16,34,2,26,1.5,3.0);lw=.5;if(S.gun<.5)mo=.5*smooth(.5,.15,S.gun);if((S.gun-=dt)<=0){const c=S.core.filter(c=>c.hp>0&&c.on),n=Math.min(c.length,2+(S.T>14?1:0)+(S.T>22?1:0));for(let i=0;i<n;i++){const k=c[Math.floor(this.r()*c.length)];this.shoot(k.p,1.9+i*.16,(this.r()-.5)*7,(this.r()-.5)*5)}S.gun=1.75}if(live===0||S.t>25){S.act='away';S.t=0;S.broke=live===0;for(const c of S.core)c.on=false;
    // 身を縮めてから前へ抜け、上がりながら折り返して正面へ向き直る
    const[x,l,v]=S.hp,d=S.hv[1]<0?-1:1;S.sd=d;this.go_(4.5,[[.5,x+12,l*.8+d*4,v-6],...this.loop_(1.3,372,d,12),[3.3,352,-d*22,26],[4.5,112,-d*8,12]],[-46,5,0])}}
  else if(S.act==='away'){u=lerp(-FL,FL,smooth(.7,1.4,S.t));if(S.t>1.9){S.act='face';S.t=0;S.back=true;S.mt=0;S.took=0}}
  else if(S.act==='face'){const T=S.throat;
   if(S.t<2.1){lw=.5*smooth(1.2,2.1,S.t);mo=S.t<.75?0:1.0*smooth(.8,1.25,S.t)*smooth(2.05,1.65,S.t);S.gl=[98,(S.sd||1)*-13,13];S.gt=1}
   else if(S.m==='ram'){// 突進: 身を引いて縮み、狙いを定め、体ごと突っ込んで後ろへ抜ける。抜けた後は頭上を越えて前へ戻る
    S.mt+=dt;S.op=true;S.charge=.6;const kw=Math.max(.2,this.kw_||1);if(!S.rw){S.rw=1;S.rb=0;this.emit('ram',{p:T.p})}
    if(S.mt<1.15){if(S.mt<.75)S.rl=[this.l,this.h];g=[212,S.rl[0]/kw*.55,S.rl[1]*.5+13];w=[2.9,2.0,2.4];sx=1.5;lw=.7;mo=S.mt<.25?-.05:lerp(.75,1.12,smooth(.3,1.1,S.mt));mw=7}
    else if(!S.rb){dash=1;sx=.06;mo=1.15;mw=9;if(S.hp[0]<62){mo=S.hp[0]>-60?-.12:.16;mw=26;mz=.5;ml=.012}const tg=Math.max(.02,(S.hp[0]-70)/Math.max(80,-S.hv[0])),k=clamp(3.2/tg,3,9);g=[S.hp[0]+clamp((-485-S.hv[0])*9,-1240,1240)/4+S.hv[0],S.rl[0]/kw,S.rl[1]+2];w=[2,k,k,1,60];
     if(S.sc===undefined)S.sc=Math.sign(S.rl[0]-this.l*.64)||1;
     // 体が全部カメラの後ろへ抜けたら、見えない所で向き直り、頭上を越えて前へ戻る
     if(S.node.length&&S.node.every(q=>q.x<-74)){S.rb=1;dash=0;const d=S.rl[0]>0?-1:1;S.sd=d;S.sc=undefined;S.kw=0;S.hp=[-125,d*20,66];S.hv=[360,0,0];S.ha=[0,0,0];S.u=-FL;S.tr=[];for(let k=360;k>0;k-=4)S.tr.push([-125-k-S.U,d*20,66-k*.03,S.ph-k*.004,S.amp,0]);this.go_(2.8,[[.42,30,d*27,60],...this.loop_(.88,206,d,36),[2.8,112,-d*10,12]],[-42,5,0])}}
    if(S.mt>=1.15)for(const[i,q]of S.node.entries())if(q.ds>.5&&this.phase==='play'&&dist(q.p,this.p)<SER.R*TP(i/(S.node.length-1))+1.8){this.hurt(S.rh?2:1,q.p);S.rh=1;break}
    if(S.mt>2.72&&S.rb){S.m='ret';S.mt=0;S.op=false;S.charge=0;S.rw=0;S.sc=undefined}}
   else if(S.m==='ret'){S.mt+=dt;mo=MT<.9?0:.9*smooth(1.3,1.7,MT)*smooth(2.6,2.25,MT);lw=.5*smooth(1.2,2,S.mt);S.gl=[98,(S.sd||1)*-13,13];S.gt=1;if(S.mt>2){S.m='fan';S.mt=0}}
   else{const st=S.wk>0,ch=S.m==='chg',bm=S.m==='beam';
    // ふだんは左右に間合いを取り、溜めの間は動きを止めて狙い、ひるむと頭が落ちる
    if(st){g=[104,S.hp[1]*.6,S.wk>.7?-3:9];w=[1.6,1.2,1.7,.55];amp=1.5;lw=.12;mo=S.wk>.6?.86+.07*Math.sin(S.T*2.1):.5;mw=3.4;mz=.42;ml=.13;br=2}
    else if(ch||bm){g=[ch?100+10*S.charge:112,this.l*.35,12-4*S.charge];w=[1.5,1.0,1.3];amp=ch?.65:.4;lw=.85;const q=S.charge;if(ch){mo=.52+.20*smooth(.24,.32,q)+.18*smooth(.50,.58,q)+.20*smooth(.80,.88,q);mw=8;mz=.55;br=1.6}else{mo=this.beam&&(this.beam.on||this.beam.cl)?1.16+.03*Math.sin(S.T*31):1.0;mw=10;mz=.6}}
    else{g=this.roam(dt,98,7,18,6,19,1.5,3.1).slice();w=[1.6,1.1,1.1];lw=.6;S.sq=S.sq.filter(t=>t>S.T);if(S.sq.some(t=>t-S.T<.32)){g[0]+=16;g[2]+=3;w[0]=3.4;mo=-.05;mw=9}if(S.T-(S.sf??-9)<.26){mo=.78;mw=17;mz=.55;ml=.02}if(S.T-(S.be??-9)<.55){mo=.62;mw=5}}
    const on=!!(this.beam?.on&&this.beam.el===T);if(st&&!S.st_){F[0]+=470;F[2]+=330;F[1]+=(S.hp[1]<0?-1:1)*150}if(on&&!S.bn_)F[0]+=300;if(!on&&S.bn_){S.be=S.T;if(!st)F[0]-=130}S.st_=st;S.bn_=on;
    this.maw(S,T,dt,{tf:1.8,tc:4.0,need:75,next:hp=>hp<.75&&S.n%2?'ram':'fan',fan:hp=>{for(let i=0;i<(hp<.4?3:2);i++){S.sq.push(S.T+.2+i*.6);this.Q.push({t:.2+i*.6,f:()=>{if(T.hp>0&&this.S){S.kf[0]-=360;S.sf=S.T;this.fan(S.head.p,1.7,5,i?22:28,i?8:0)}}})}}})}
   S.throat.on=S.op&&S.throat.hp>0;if(S.throat.hp<=0){S.act='die';S.t=0;S.dn=SER.N-1;this.B=[];this.beam=null;S.mv=null;F[0]+=620;F[2]+=420;S.dx=[S.hp[0]+S.hv[0]*.3+16,S.hp[1]+S.hv[1]*.3,S.hp[2]];this.emit('bossdie',{k:'serpent',p:S.throat.p});this.ts=.3;this.tsT=.9;this.tsD=0}else if(this.s>SER.s1){S.act='flee';S.t=0;S.throat.on=false;S.op=false;S.charge=0;this.emit('flee',{});
    const[x,l,v]=S.hp,d=l<0?1:-1;this.go_(3.8,[...this.loop_(.42,x-10,-d,Math.max(v,12)+4,-1,l),[2.4,x+330,l*.3,56],[3.8,x+1380,0,56]],[1050,0,0])}}
  else if(S.act==='flee'){mo=.5*smooth(.5,.1,S.t);u=lerp(FL,-FL,smooth(1.3,2,S.t));if(S.t>3.8)this.serpentOut()}
  else if(S.act==='die'){// のけぞり、力が抜けて沈む。胴は尾から順に吹き飛ぶ
   S.op=true;S.charge=0;const k=smooth(.5,2.6,S.t);mo=S.t<.9?1.2:.72+.10*Math.sin(S.T*2.7);mw=S.t<.9?8:2.6;mz=.45;ml=.1;br=2.4;g=[S.dx[0]+8*S.t,S.dx[1],S.dx[2]+lerp(8,-46,k)];w=[1.2,.9,1.5,.7];amp=lerp(1.9,.5,k);lw=0;u=FL*.7;const n=SER.N-1-Math.floor(S.t/.085);while(S.dn>n&&S.dn>=0){const q=S.node[S.dn];if(q){q.dead=1;this.emit('blow',{p:q.p,k:.62+this.r()*.35});if(S.dn%4===0){F[1]+=(S.rr()-.5)*260;F[2]+=S.rr()*130}}S.dn--}if(S.t>2.65&&!S.fin){S.fin=1;this.emit('blow',{p:S.head.p,k:2.0});this.score+=20000;this.boost=1}if(S.t>2.9)this.serpentOut()}
  if(!this.S)return;
  this.head_(dt,g,w);
  // 口と花びら: 1枚ずつ遅れて開き、閉じる
  const H_=S.mh||(S.mh=[]);H_.push([S.T,mo]);while(H_.length>90)H_.shift();for(let i=0;i<4;i++){let k=H_.length-1;const T0=S.T-[0,2,1,3][i]*ml;while(k>0&&H_[k][0]>T0)k--;foll(S,'q'+i,H_[k][1],mw,dt,mz,0,40)}S.pt=[S.q0,S.q1,S.q2,S.q3];S.open=S.q0;
  // のど: 息を吸うと奥へ、吐くと前へ
  S.bph=(S.bph||0)+dt*br;foll(S,'th',3.2*Math.sin(S.bph)+(S.m==='chg'&&S.back?-5*S.charge:0)+(S.T-(S.sf??-9)<.2||S.m==='beam'&&this.beam?.on?9:0),6,dt,.7,0,30);
  // 跡を流す。頭が後ろへ下がる時は胴ごと下がる
  S.u=damp(S.u,u,3.5,dt);const uu=S.u+(S.back&&!S.mv?Math.max(0,S.hv[0]):0);S.uu=uu;S.U+=uu*dt;foll(S,'amp',amp,2.6,dt,1,0,8);foll(S,'sx',sx,dash?9:4,dt,1,0,24);S.pr_=damp(S.pr_??1.75,(1.75+.35*Math.sin(S.T*.43)+.25*Math.sin(S.T*.71+2))*(S.act==='die'?1.6*(1-sat(S.t/3)):1),4,dt);S.ph+=dt*S.pr_;
  S.lf=damp(S.lf,S.back?0:1,2.2,dt);const X=S.hp[0],hd=[X-S.U,S.hp[1],S.hp[2],S.ph,S.amp,dash],tr=S.tr,la=tr[tr.length-1];
  // 曲げのこわさ: 鋭い折れは、胴を後ろへ伝わる間にほぐれる
  {const m=tr.length-1,k0=Math.min(.4,BEND*dt);let A=tr[0];for(let i=1;i<m;i++){const q=tr[i],B=tr[i+1],k=k0*Math.min(1,(m-i)/6),da=Math.hypot(q[0]-A[0],q[1]-A[1],q[2]-A[2])+.01,db=Math.hypot(B[0]-q[0],B[1]-q[1],B[2]-q[2])+.01,w=da/(da+db),o=[q[0],q[1],q[2]];for(let j=0;j<3;j++)q[j]+=k*(A[j]+(B[j]-A[j])*w-q[j]);A=o}}
  const N=SER.N,D=N*SER.SEG+2;
  // 頭から跡をたどり、弧の長さで節を置く。体のうねりは頭で0、後ろほど大きい
  const put=(q,d)=>{const x=q[0]+S.U,e=smooth(18,190,d)*q[4]*S.sx,o=11.5*e*Math.sin(q[3]),kw=S.sc!==undefined||S.act==='face'&&S.m==='ret'?q[5]:0;let l=q[1]+o,v=q[2]+4*e*Math.sin(q[3]*.63+1)+26*S.lf*smooth(95,10,x);const c=kw>0&&x<42&&x>-460?kw*smooth(42,-44,x):0;if(c){const r=Math.max(.2,this.kw_||1),m=S.sc||S.sl||1,dd=(S.rl[0]-this.l*.64)*m;S.sl=m;l+=m*Math.max(0,19-dd)*c/r;v-=2*c}return this.way(x,l,v)};
  const pt=[],L=[0];let a=0,ne=9;pt.push(put(hd,0));for(let i=tr.length-1;i>=0&&a<D+16;i--){const q=tr[i],e=Math.hypot(q[0]-hd[0],q[1]-hd[1],q[2]-hd[2]);if(i===tr.length-1){if(e<.05)continue;ne=e}let p=put(q,a);const b=dist(p,pt[pt.length-1]);p=put(q,a+b);a+=dist(p,pt[pt.length-1]);pt.push(p);L.push(a)}
  const n=pt.length,T0=(()=>{const v=[S.hv[0]-uu,S.hv[1],S.hv[2]],l=len(v);if(l<20)return mul(sub(pt[1],pt[0]),1/L[1]);const p=put([hd[0]-v[0]/l,hd[1]-v[1]/l,hd[2]-v[2]/l,hd[3]-S.pr_/l,hd[4],dash],1);return norm(sub(p,pt[0]))})();
  // 置いたばかりの点は、頭から離れるにつれて少しずつ曲線に効かせる
  if(ne<4&&n>4){const h=L[2],t=L[1]/h,A=pt[0],B=pt[2],m=mul(sub(pt[3],pt[2]),1/(L[3]-L[2])),t2=t*t,t3=t2*t,w=smooth(0,4,ne);for(let k=0;k<3;k++)pt[1][k]=lerp((2*t3-3*t2+1)*A[k]+(t3-2*t2+t)*h*T0[k]+(3*t2-2*t3)*B[k]+(t3-t2)*h*m[k],pt[1][k],w)}
  const tn=i=>{if(i===0)return T0;if(i===n-1)return mul(sub(pt[i],pt[i-1]),1/(L[i]-L[i-1]));const h0=L[i]-L[i-1],h1=L[i+1]-L[i],A=mul(sub(pt[i],pt[i-1]),1/h0),B=mul(sub(pt[i+1],pt[i]),1/h1);return mul(add(mul(A,h1),mul(B,h0)),1/(h0+h1))};
  let j=0;const ev=d=>{while(j<n-2&&L[j+1]<d)j++;while(j>0&&L[j]>d)j--;const h=L[j+1]-L[j],t=(d-L[j])/h,A=pt[j],B=pt[j+1],m0=tn(j),m1=tn(j+1),t2=t*t,t3=t2*t;return[[0,1,2].map(k=>(2*t3-3*t2+1)*A[k]+(t3-2*t2+t)*h*m0[k]+(3*t2-2*t3)*B[k]+(t3-t2)*h*m1[k]),norm([0,1,2].map(k=>-((6*t2-6*t)*(A[k]-B[k])/h+(3*t2-4*t+1)*m0[k]+(3*t2-2*t)*m1[k])))]};
  if(!la||Math.hypot(hd[0]-la[0],hd[1]-la[1],hd[2]-la[2])>=4)tr.push(hd);while(tr.length>30&&pt.length<tr.length-14)tr.shift();
  const old=S.node,nd=[],h0=ev(0);let ti=tr.length-1;for(let i=0;i<N;i++){const d=(i+.5)*SER.SEG,[p,f]=ev(d),o=old[i];const q=tr[Math.max(0,tr.length-1-j)];nd.push({p,f,x:dot(sub(p,this.o),this.f),pp:o?.p,pf:o?.f,dead:o?.dead,ds:q[5],r:0})}
  // 曲がりへ体を傾ける。頭から尾へ順に伝わる
  for(let i=0;i<N;i++){const A=nd[Math.min(N-1,i+2)].f,B=nd[Math.max(0,i-2)].f,k=Math.min(N-1,i+2)-Math.max(0,i-2);nd[i].b=-soft(cross(A,B)[1]*4/k*1.2,.45)}for(let i=0;i<N;i++){let s=0,c=0;for(let k=-2;k<=2;k++)if(nd[i+k]){s+=nd[i+k].b*(3-Math.abs(k));c+=3-Math.abs(k)}nd[i].r=s/c}
  {let U=null;for(let i=0;i<N;i++){const q=nd[i],h=norm(cross(q.f,[0,1,0])),v=cross(h,q.f),g=add(mul(v,Math.cos(q.r)),mul(h,Math.sin(q.r)));if(!U)U=g;else{U=norm(mad(U,q.f,-dot(U,q.f)));const a=Math.atan2(dot(cross(U,g),q.f),dot(U,g));U=norm(qrot(qaxis(q.f,soft(a*.30,.085)),U))}q.u=U}}
  S.node=nd;const e_=ev(N*SER.SEG);S.tail={p:e_[0],f:e_[1],u:nd[N-1].u};
  // 視線が先、頭が続き、首から後ろは跡をたどる。首より大きくは曲げない
  foll(S,'lw',lw,5,dt,1,0,20);foll(S,'lx',(S.gl[1]-S.hp[1])*.6,4,dt,1,0,20);foll(S,'ly',(S.gl[2]-S.hp[2])*.6,4,dt,1,0,20);{const f=h0[1],to=S.back?norm(sub(this.p,h0[0])):norm(add(mul(this.f,70),add(mul(this.rt,S.lx),[0,S.ly,0]))),an=Math.acos(clamp(dot(f,to),-1,1)),ax=cross(f,to),l=len(ax);let hf=f;if(l>1e-4&&S.lw>.001)hf=norm(qrot(qaxis(mul(ax,1/l),soft(an,.45)*S.lw*smooth(3.1,2.4,an)),f));S.head={p:h0[0],f:hf,r:nd[0].r}}
  for(const c of S.core){const q=nd[c.n],r=norm(cross(q.f,[0,1,0])),u=cross(r,q.f);const w=sub(this.p,q.p),t=norm(mad(w,q.f,-dot(w,q.f))),g=norm(mad(mul(u,-1),t,.8));c.g=g;c.p=mad(q.p,g,SER.R*TP(c.n/(N-1))*.80);c.on=S.act==='body'&&q.x>62&&c.hp>0&&this.grp(S,S.core,5)===c.w}
  const H=S.head,hr=norm(cross(H.f,[0,1,0])),hu=cross(hr,H.f);S.throat.p=add(mad(H.p,H.f,60*SER.HS),mul(hu,-21*SER.HS))}
 serpentOut(){for(const c of this.S.core)c.gone=1;this.S.throat.gone=1;this.S=null;this.serpDone=true;this.emit('bossout',{})}
 // ==== 大ボス: クジラ ====
 whaleIn(){const W=this.W={act:'in',t:0,T:0,p:[this.AC[0],-190,this.AC[2]],yaw:0,pitch:0,roll:0,ph:0,wet:1,look:0,a:1.2,took:0,sp:1,charge:0,y:-190,stage:0,gun:2,v_:{},a_:{},R:0,swp:.3,pg:.9,sw:1,am:.6,uu:1,rr:rng((this.play*60|0)+5)};const mk=(k,L,hp,rad)=>L.map(o=>this.unit(k,{own:W,o,hp,on:false,rad}));W.sac=mk('sac',WP.sac,52,12);W.back=mk('plate',WP.back,42,11);W.brow=mk('brow',WP.brow,720,19);W.q=[0,0,0,1];this.emit('boss',{k:'whale'})}
 // 口・胸びれ・尾・頭。場面の意味と泳ぎの拍から狙いを決め、それぞれの重さで遅れて動かす
 pose_(dt,pt){const W=this.W,V=W.v_,t=W.t,a=W.act,P=Math.max(0,W.swp),gl=sat(1-P*1.5),ph=W.ph,st=W.wk>0,up=smooth(-30,50,W.y),kg=a==='sac'||a==='back'||a==='brow'&&W.m!=='beam'&&!st?smooth(.75,.1,W.gun):0,sh=W.T-(W.ft??-9),k1=W.a0===a?0:1;W.a0=a;
  // 尾: 上げはゆっくり、打ち下ろしは速い
  const be=Math.sin(ph-2+.38*Math.sin(ph-2));let tb=0,ta=.10+.30*P,jaw=.05+.03*Math.sin(W.T*.7)+.02*Math.sin(W.T*1.13),jw=3.4,jz=.8,fl=-.10+.20*gl*Math.sin(W.T*.83),fr=-.10+.20*gl*Math.sin(W.T*.83-.55),fs=.12+.42*sat(P-.35),fw=2.4,hd=soft((pt-W.pitch)*.35,.10);
  // 打つ拍の合間に、ひれも1かきする
  const row=.24*sat(P)*Math.sin(ph*.5+.6);fl+=row;fr+=.24*sat(P)*Math.sin(ph*.5+.25);
  if(a==='in'||a==='rise'){const t0=a==='in'?.55:.45,t1=a==='in'?1.65:1.35;if(t<t0){tb=.42;fs=.35;jaw=0}else if(t<t1){tb=-.10;fs=.95;fl=fr=-.35;jaw=0}else{const u=t-t1;jaw=u<.25?0:.98*smooth(.25,.7,u)*smooth(a==='in'?2.6:1.95,a==='in'?1.9:1.45,u);jw=6;jz=.6;fs=.95-.95*smooth(.05,.8,u);fl=.62*smooth(.1,.9,u)-1.0*smooth(1.3,2.2,u);fr=fl*.92+.06;fw=3.2;hd+=.06*jaw}}
  else if(a==='dive'){jaw=0;if(t<.55){tb=.50;ta=.05;fl=fr=.48;fs=.1;fw=4}else if(t<1.15){tb=-.52;ta=.06;fl=fr=-.55;fs=.5;fw=4}else if(t<2.6){fs=.95;fl=fr=-.25}else{fs=.05;fl=fr=.38;fw=2.8}}
  else if(a==='sac'){jaw+=.30*kg+(sh<.35?.16:0);fl+=.22*kg-(sh<.4?.45:0);fr+=.12*kg-(sh<.55?.38:0)}
  else if(a==='back'){jaw+=.22*gl;fl+=.18*kg;fr+=.18*kg;if(sh<1.2)tb+=.16*Math.sin(Math.max(0,sh)*2.6)}
  else if(a==='brow'){if(st){const s=W.wk>.8;jaw=s?.80+.05*Math.sin(W.T*1.9):.35;jw=s?3.2:2.6;jz=.42;fl=s?-.72:-.2;fr=s?-.60:-.1;fs=s?.30:.1;fw=1.9;tb=s?-.22:.1;ta*=.4;hd=s?-.11:.02}
   else if(W.m==='chg'){const c=W.charge;jaw=.16+.16*smooth(.14,.20,c)+.20*smooth(.42,.48,c)+.32*smooth(.70,.78,c);jw=5.5;jz=.55;fl=.10+.44*c;fr=.05+.42*smooth(.08,1,c);fs=.05;ta=.10;tb=.22*c;hd=.07*c-.02}
   else if(W.m==='beam'){const on=this.beam?.on||this.beam?.cl;jaw=on?.96+.025*Math.sin(W.T*29):.84;jw=11;jz=.6;fl=on?-.62:.55;fr=on?-.55:.5;fs=on?.55:.05;fw=on?5:3;tb=on?-.30:.24;ta=.14;hd=on?.10:.05}
   else{jaw=.05+.42*kg+(sh<.45?.40:0);if(sh<.45)jw=8;fl+=.30*kg-(sh<.5?.40:0);fr+=.24*kg-(sh<.62?.36:0);if(W.T-(W.be??-9)<.6)jaw=Math.max(jaw,.62)}}
  else if(a==='die'){if(t<1.3){jaw=1;jw=5;fl=.6*Math.sin(t*5.2);fr=.55*Math.sin(t*4.4+1.1);fs=0;fw=5;ta=.42;hd=.10}else if(t<2.75){jaw=.62;jw=2.2;jz=.5;fl=-.55;fr=-.4;fs=.15;fw=1.5;ta=.04;tb=-.12;hd=-.06}else{jaw=.42;jw=2;fl=.62;fr=.5;fs=.2;fw=2;ta=.03;tb=.30;hd=-.10}}
  // 曲がる側と逆へ尾が遅れ、傾きを胸びれで支える
  const yw=V.yaw||0,ro=soft((V.roll||0)*.5+yw*.4,.28);foll(W,'tb',tb,3.4,dt,.7,0,14);foll(W,'ta',ta,4,dt,1,0,14);foll(W,'jaw',jaw,jw,dt,jz,0,24);foll(W,'fl',fl+ro,fw,dt,.62,0,16);foll(W,'fr',fr-ro,fw*.88,dt,.62,0,16);foll(W,'fs',fs,2.6,dt,.9,0,14);foll(W,'ty',-soft(yw*1.1,.45),1.7,dt,.7,0,10);foll(W,'hd',hd,3.6,dt,.8,0,14);
  W.ps={jaw:sat(W.jaw),fl:soft(W.fl,.95),fr:soft(W.fr,.95),fs:sat(W.fs),tl:soft(W.tb+W.ta*be,.62),ty:W.ty,hd:soft(W.hd,.12)}}
 whale(dt){const W=this.W;W.t+=dt;W.T+=dt;W.look=damp(W.look,1,.8,dt);
  // 95秒を超えると怒り、弾が少しずつ増える。弱点を狙わず粘るだけでは勝てない
  if(W.T>95&&W.act!=='die'&&W.act!=='in'&&this.phase==='play'){if(!W.rage){W.rage=1;W.rg=1.6;this.emit('rage',{p:W.p.slice()})}if((W.rg-=dt)<=0){if(W.y>-25){W.rg=Math.max(.75,2.1-(W.T-95)*.025);this.fan(W.brow[0].p,1.95,3,11,4)}else W.rg=.3}}
  const C=this.AC,to=norm([this.o[0]-W.p[0],0,this.o[2]-W.p[2]]);let ty=100,pt=0,rl=0,face=false,rate=.13,set=null,ay=null,pw=null,wy=1.15,zy=.62,wp=1.5,zp=.7,wr=1.15;
  const go=a=>{W.act=a;W.t=0;W.took=0;W.sub=0},left=L=>L.filter(e=>e.hp>0).length,t=W.t,V=W.v_,nose=W.y+129*Math.sin(W.pitch),out=k=>{if(!W.sub&&W.y>-60){W.sub=1;this.emit('breach',{p:[W.p[0],0,W.p[2]],k})}};
  // 海から出る: 深い所で尾を溜め、打って加速し、出た後は重さで減速して、行き過ぎてから沈む
  const leap=(t0,top,a0,g,h)=>{if(W.hv_)return;if(t<t0){ay=a0;pw=.35}else if(!W.lf&&W.y<-40){ay=(Math.sqrt(2*g*(top+40))-(V.y||0))*3.6;pw=2.1}else{if(!W.lf)W.lf=t;if(V.y>2||W.y>h){ay=-g*(V.y>0?1:1.25);pw=1.1*smooth(W.lf+1.4,W.lf,t)+.2}else W.hv_=1}pt=W.lf?clamp(V.y/88,-.30,1)*1.0:1.05};W.up=damp(W.up||0,(W.act==='in'||W.act==='rise')&&W.lf?sat(W.y/90):0,2.2,dt);
  if(W.act==='in'){leap(.55,118,70,70,92);out(1.6);wp=1.9;zp=.9;if(t>=4.83){go('sac');W.gun=1.6}}
  else if(W.act==='sac'){ty=100;rl=.55;set=W.sac;if(!left(W.sac)||t>38)go('dive')}
  else if(W.act==='dive'){// 潜る: 頭を上げて尾を持ち上げる溜め → 頭から落ちる → 水の重さで止まる
   if(t<.55){ty=W.y0+16;wy=2.6;pt=.20;wp=2.4;pw=1.5}else if(t<2.6){pt=t<1.7?-.80:-.35;wp=1.95;zp=.85;pw=.9;if(W.y>-70)ay=-175;else{ty=-168;wy=2.2;zy=1}}else{ty=-6;wy=1.75;zy=1;pt=.10;pw=1.2}if(!W.sub&&(nose<4||t>2)){W.sub=1;this.emit('breach',{p:[W.p[0],0,W.p[2]],k:1.3})}if(t>2.6&&W.sub<2){W.sub=2;W.stage++;if(W.stage===2)go('rise')}if(W.act==='dive'&&t>4.4)go('back');W.wet=1}
  else if(W.act==='back'){ty=2;rl=-.42;rate=.17;set=W.back;if(!left(W.back)||t>38)go('dive')}
  else if(W.act==='rise'){leap(.45,126,60,84,88);out(2);wp=2.0;zp=.9;W.wet=1;if(t>=3.4){go('brow');W.n=0;W.m='fan';W.mt=0}}
  else if(W.act==='brow'){face=true;ty=84;pt=-.10;set=W.brow;const e=W.brow[0];if(e.hp>0)this.maw(W,e,dt,{tf:2.4,tc:5.2,need:120,fan:()=>{}});if(W.wk>0){pt=W.wk>.8?-.24:-.06;ty=W.wk>.8?70:82;wp=1.6;zp=.45;pw=W.wk>.8?.08:.9}else if(W.m==='chg'){pt=-.10+.02*W.charge;ty=84+4*W.charge;pw=.35-.2*W.charge}else if(W.m==='beam'){pt=-.11;ty=87;pw=.75}if(!left(W.brow)){go('die');W.charge=0;this.B=[];this.beam=null;this.E=this.E.filter(e=>e.own);this.ts=.25;this.tsT=1.3;this.tsD=0;V.pf=1.6;this.emit('bossdie',{k:'whale',p:W.brow[0].p})}}
  else if(W.act==='die'){// のけぞって止まり、横へ倒れながら、重さに負けて落ちる
   face=true;rl=.95*smooth(.4,4,t);wr=.8;if(t<2.75){ty=86-7*t;wy=.8;pt=.34;wp=1.2;zp=.6;pw=t<1.3?1.5:.05}else if(W.y>-60){ay=-92;pt=-.62;wp=1.1;zp=.9;pw=.05}else{ty=-250;wy=.95;zy=1.1;pt=-.4;wp=.9;pw=.05}if((W.bt=(W.bt||0)-dt)<=0&&t<4.6){W.bt=.10;const o=[(this.r()-.5)*.14,(this.r()-.5)*.12,-.42+this.r()*.85];this.emit('blow',{p:this.wp(o),k:.7+this.r()*.8,o})}if(!W.sub&&t>3&&nose<4){W.sub=1;this.emit('breach',{p:[W.p[0],0,W.p[2]],k:3})}if(t>6.2){this.score+=50000+this.shield*3000;this.phase='clear';this.emit('clear',{})}}
  if(W.act!==W.pa){W.pa=W.act;W.y0=W.y;W.hv_=0;W.lf=0}
  // 泳ぎ: 数回打っては滑る。打つたびに進み、滑ると遅くなって沈む。間の長さは毎回違う
  if((W.sw-=dt)<=0){W.gd=!W.gd;W.sw=W.gd?lerp(1.4,3.2,W.rr()):lerp(2.6,5.2,W.rr());W.pg=W.gd?.12:lerp(.8,1.15,W.rr())}
  foll(W,'swp',pw??W.pg,3.2,dt,1,0,14);const P=Math.max(0,W.swp);W.ph+=dt*(.70+1.45*P);W.am=.34+.86*P;W.sp=.4+P;const cs=Math.cos(W.ph-2.4),q=W.uu=damp(W.uu,.48+.80*P*2*cs*cs,1.2,dt);
  // 撃つ前に身を締め、撃つと反動で浮く。弱点を失うと身をよじる
  const L_=left(W.sac)+left(W.back);if(W.ll!==undefined&&L_<W.ll){V.rf=(W.rr()<.5?-1:1)*1.5;V.pf=(V.pf||0)+.5}W.ll=L_;const st=W.wk>0,bn=!!this.beam?.on&&W.act==='brow';if(st&&!W.st_){V.pf=2.6;V.yf=120;V.rf=(W.rr()<.5?-1:1)*1.3}if(bn&&!W.bn_){V.pf=1.7;V.yf=60}if(!bn&&W.bn_)W.be=W.T;W.st_=st;W.bn_=bn;V.pf=damp(V.pf||0,0,5,dt);V.yf=damp(V.yf||0,0,5,dt);V.rf=damp(V.rf||0,0,5,dt);if(set&&!st&&W.m!=='beam'){const k=smooth(.6,.05,W.gun);pt+=.045*k;ty-=3.5*k}
  if(set)ty+=(set===W.back?4:8)*(q-1)*1.1+(set===W.back?1.5:3)*Math.sin(W.T*.37+1);
  if(ay!==null){W.a_.y=damp(W.a_.y||0,ay,7,dt);V.y=(V.y||0)+W.a_.y*dt;W.y+=V.y*dt}else foll(W,'y',ty,wy,dt,zy,V.yf,7);foll(W,'pitch',pt,wp,dt,zp,V.pf,9);
  // 泳ぐ輪。見せたい面を自機へ向ける。正面を向く場面の前は、水の中で向き直っておく
  if(W.act==='rise'||W.act==='dive'&&W.stage>=1&&t>1.5)face=true;W.a+=rate*q*dt;foll(W,'R',face&&W.act!=='dive'?20:62,.75,dt,1,0,8);W.nr=damp(W.nr||0,W.act==='brow'?52:0,.55,dt);W.p=[C[0]+Math.cos(W.a)*W.R+Math.cos(W.yaw)*W.nr,W.y-1.3*W.am*Math.sin(W.ph-2),C[2]+Math.sin(W.a)*W.R+Math.sin(W.yaw)*W.nr];
  const wrap=d=>d-Math.round(d/6.28318531)*6.28318531,h=face?Math.atan2(to[2],to[0]):W.a+Math.PI/2,k0=W.hk;if(k0===undefined)W.yaw=h;W.hk=h;W.hf=face!==W.fc||k0===undefined?0:damp(W.hf||0,dt>0?clamp(wrap(h-k0)/dt,-.5,.5):0,3,dt);W.fc=face;const wq=face?1.75:1.3;foll(W,'yaw',W.yaw+wrap(h-W.yaw),wq,dt,.95,2*.95*wq*W.hf*.9,8);
  const f0=[Math.cos(W.yaw),0,Math.sin(W.yaw)],rt=cross(f0,[0,1,0]),sd=clamp(dot(rt,to)*3,-1,1);W.sd=W.act==='die'?W.sd??sd:sd;foll(W,'roll',rl*-(W.act==='die'?W.sd<0?-1:1:W.sd)-soft((V.yaw||0)*.45,.3),wr,dt,.8,V.rf,8);
  this.pose_(dt,pt);
  const pc=W.pitch+.020*W.am*Math.sin(W.ph-2),cp=Math.cos(pc);W.f=[f0[0]*cp,Math.sin(pc),f0[2]*cp];W.q=qlook(W.f,W.roll);W.wet=damp(W.wet,W.act==='sac'||W.act==='brow'?.25:1,W.act==='sac'||W.act==='brow'?.16:3,dt);
  for(const L of[W.sac,W.back,W.brow])for(const e of L){e.p=this.wp(e.o);const v=sub(this.p,W.p),lv=[dot(v,qrot(W.q,[1,0,0])),dot(v,qrot(W.q,[0,1,0]))];let vis=true;if(L===W.sac)vis=lv[1]<60||lv[0]*e.o[0]>0;if(L===W.back)vis=e.p[1]>1;e.on=L===set&&e.hp>0&&vis&&(L!==W.brow||W.op)&&(L!==W.sac||this.grp(W,L,3)===e.w)}
  if(set&&W.act!=='die'){const rg=sat((W.T-85)/70);W.gun-=dt*(1+rg*1.3);if(W.gun<=0){W.ft=W.T;const A=set.filter(e=>e.hp>0),g=()=>{const e=A[Math.floor(this.r()*A.length)]||set[0];return this.wp([e.o[0]*1.3,e.o[1],e.o[2]])},ok=()=>W.act!=='die'&&this.phase==='play';W.add=(W.add||0)+1;
    if(W.act==='sac'){this.fan(g(),2.2,5,W.add%2?30:18,W.add%2?0:12);W.gun=2.5}
    else if(W.act==='back'){for(let i=0;i<7;i++)this.Q.push({t:i*.17,f:()=>ok()&&this.shoot(g(),2.1,(this.r()-.5)*12,(this.r()-.5)*10)});W.gun=2.9}
    else if(W.m==='beam'||W.wk>0)W.gun=1;else{if(!W.op)for(let i=0;i<2;i++)this.Q.push({t:i*.8,f:()=>ok()&&this.fan(W.brow[0].p,2.0,7+Math.round(rg*8),i?24:36,i?10:-6)});else{this.fan(W.brow[0].p,2.2,3+Math.round(rg*6),16);if(rg>.3)for(let i=0;i<3;i++)this.Q.push({t:.5+i*.3,f:()=>ok()&&this.shoot(W.brow[0].p,1.5,(this.r()-.5)*30,(this.r()-.5)*24)})}W.gun=W.op?2.4:3.0}
    if(W.add%5===3)this.squad('ray',W.act==='brow'?4:6,'sky',this.dir_,this.shield<=3&&(W.sup=(W.sup||0)+1)<=2?'S':'B')}}}
 wp(o){return add(this.W.p,qrot(this.W.q,mul(o,WS)))}
 get zone(){if(!this.sea){if(this.X)return this.X.name;const A=this.st.areas||[['',0]];let i=0;while(i<A.length-1&&A[i+1][1]<=this.s)i++;return A[i][0]}return this.mode==='ring'||this.W?'大鯨':this.S?'海蛇':this.s<3512?'外洋':this.s<11040?'赤岩峡谷':this.s<14040?'山体坑道':this.s<20760?'雪嶺谷':this.s<23264?'断裂峡':'海上都市'}
}
