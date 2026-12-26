// 戦いの中身(fight.js)を画面の絵と爆発に置き換える
import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook,qslerp,dist,mix3}from'./math.js';import{SER,WS,K,TP}from'./fight.js';import{bend}from'./greatwhale.js';import{PM}from'./layout.js';
const R=Math.random,S=()=>R()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],D=Math.PI/180;
const WER=.0150,WEYE=[[[-.0918,-.1105,-.2468],norm([-.985,-.10,-.10])],[[.1026,-.1110,-.2468],norm([.990,.02,-.06])]];
export const EYE={x:15.4,y:18.6,z:-77.6,r:3.9};
const PET=[[70,-25,34],[130,-24,50],[-70,-25,34],[-130,-24,50]]; // 向き・閉じた角・開いた角。-25度で4枚の内側が中心軸に届く
const RIM=.030; // 海蛇の胴の縁の光。谷の影に沈んでも輪郭が読める強さ
// 背びれの組み方。v=左右の開き l=立つ角度 in=埋める深さ w=幅 k=大きさ(3つで1組の大小)
const CR={v:.26,l:.50,in:.52,w:.55,k:(u,i)=>(.14+.42*Math.sin(Math.PI*Math.pow(Math.min(1,u*1.02),.55)))*[.82,1.12,.72][i%3]};
const MAG=[1,.05,.42]; // 敵の弾だけの色
const LZ=[[.05,.74,1],[.07,.40,1],[.46,.20,1]]; // 自機の弾: 水色→青→紫の順に強い
const HOT=[1,.50,.16],GUNK=[.55,.53,.50];
const BC=[.16,.62,1]; // 大出力ビーム
const GUN=[[-1.9,-.35,-5.2],[1.9,-.35,-5.2]]; // 左右の砲口(機体の座標)
export const IT={P:[1,.40,.06],B:[.20,.62,1],S:[.95,.95,1]}; // 強化部品の色
const cc_=c=>[Math.min(1,c[0]*.6+.4),Math.min(1,c[1]*.6+.4),Math.min(1,c[2]*.6+.4)];
import{Screen,HUSK}from'./feel.js';
export class GDraw{
 constructor(R_,cr,fx){this.R=R_;this.cr=cr;this.fx=fx;this.reset()}
 reset(){this.lb=null;this.tw=null;this.mz=[];this.im=[];this.pv=new Map();this.bm=[];this.fl=0;this.cr.scar=[];this.dt=0;this.hk=[];(this.sc=this.sc||new Screen()).reset()}
 // 前のコマの位置を覚えて渡す
 p(id,key,p,o){const q=this.pv.get(id);o.pp=q?.p;o.pq=q?.q;o.ps=q?.s;o.h=[o.w||0,o.tp??q?.ph??o.ph??0,o.sd||0,o.am??1];o.g=[o.f||0,o.ph||0,o.ht||0,o.bu||0];this.nx.set(id,{p:p.slice(),q:o.q,s:o.s,ph:o.ph||0});this.cr.put(key,p,o)}
 draw(f,dt,time,cam){this.nx=new Map();const cr=this.cr,fx=this.fx;
  // 倒した相手は、白く焼けて固まってから爆発する。止まっている間は小さく震える
  const jt=(e,a)=>{const k=Math.sin(time*170+e.ph*9)*a;return add(e.p,mul(f.rt,k*(e.rad||6)*.10))};for(const h of this.hk)h.t+=this.rdt||0;this.hk=this.hk.filter(h=>h.t<h.d);
  this.road(f,dt,time);for(const e_ of f.E.concat(this.hk)){const hk=e_.husk,e=hk?Object.assign({},hk,{p:jt(hk,1),flash:1.3,m:hk.m==='fix'?'husk':hk.m}):e_.hs>0?Object.assign({},e_,{p:jt(e_,e_.hs/(e_.hT||1))}):e_;if(e.own||e.p[1]<-500||e.m==='fix')continue;const un=this.look?.units?.[e.k];if(un){Object.assign(this.cx,{dt,time});un(e,this.cx);continue}const sd=(e.id*.377)%1,ph=time*(e.k==='ray'?5.2:e.k==='oya'?1.9:e.k==='kurage'?2.6:4)+e.ph,sc={ray:1,oya:2.9,kurage:.62,yago:1.15,fighter:1.25}[e.k],bu=e.hp<e.max?.42:0;let q;if(e.k==='yago'){const n=e.wn||[0,1,0];const t=norm(cross(cross(n,mad(e.f,n,-dot(e.f,n))),n));q=qlook(mul(t,-1),0,n)}else if(e.k==='kurage')q=qmul(qaxis([1,0,0],.25*Math.sin(time*.7+e.ph)),qaxis([0,1,0],e.ph+time*.2));else q=qlook(e.f,e.roll);
   this.p(e.id,e.k==='oya'?'ray':e.k,e.p,{q,s:e.k==='ray'||e.k==='oya'?20*sc:e.k==='kurage'?sc:2*sc,f:e.flash,ph,sd,bu,w:e.k==='kurage'?.8:.35});
   if(e.k==='oya'&&dt>0){const h=1-e.hp/e.max,o=[S()*26,S()*3,S()*20];if(R()<h*.7)fx.p(2,add(e.p,o),mul(e.v,.7),1.4+R(),4+R()*4,2.4,[.10,.09,.09],.5);if(R()<h*.5)fx.sparks(add(e.p,o),2,[0,1,0],50,HOT,40)}
   if(e.k==='fighter'&&dt>0){const b=mad(e.p,e.f,-5);fx.p(8,b,mul(e.f,60),.03,1.8,0,[1,.42,.12],16);fx.trail('ef'+e.id,b,1,10,{w:.35,g:.5,c:[1,.45,.16],k:21,al:2.2,L:.16})}}
  if(f.S)this.serp(f,f.S,dt,time);if(f.W)this.whale(f,f.W,dt,time);if(f.X?.draw||this.look?.boss){Object.assign(this.cx,{dt,time});f.X&&this.look.boss?.(f.X,this.cx)}
  // 敵弾: 赤紫の芯と尾
  for(const b of f.B){if(b.hp<=0)continue;const u=b.t/b.T,z=1.2+.5*Math.sin(time*30+b.id);if(dt>0){fx.p(8,b.p,Z,.022,2.2*z,0,MAG,30);fx.p(8,b.p,Z,.022,.95,0,[1,.62,.86],46);fx.p(8,b.p,Z,.05,(3.4+4*u)*sat(b.t*3),0,MAG,1.5)}fx.trail('b'+b.id,b.p,1,12,{w:.6,g:-.3,c:MAG,k:21,al:5,L:.13})}
  this.msl(f,dt,time);this.arms(f,dt,time);this.gold(f,dt,time)
  // 太い光: 細い線で狙いを見せてから撃つ。薙ぎ払いは通り道の帯も見せる。押し合いの間は、ぶつかった所で止まる
  const b=f.beam;if(b&&b.e){const d=norm(sub(b.e,b.p)),C=b.cl,E=C?b.e:mad(b.e,d,260),w=C?1:b.t<b.W?0:Math.min(1,(b.t-b.W)/.06)*sat((b.T-b.t)/.22);if(!w){const u=sat(b.t/b.W),a=.25+.75*u;fx.strip([b.p,E],()=>.28+.25*Math.sin(time*60),[1,.10,.30],()=>2.4*a,20,.3);fx.p(8,b.p,Z,.03,8+14*a,0,[1,.36,.09],5*a);
     if(b.md==='sweep'){const g=f.lim(),P=[];for(let i=0;i<=16;i++){const l=lerp(b.l,-b.sd*(g[b.sd>0?0:1]+10),i/16*u);P.push(f.mode==='rail'?f.P(f.s+20,l,b.h):add(add(f.o,mul(f.f,20)),add(mul(f.rt,l),[0,b.h,0])))}fx.strip(P,()=>1.1,[1,.12,.24],i=>1.7*(.5+.5*Math.sin(time*26-i*.9)),21,.3);fx.strip(P,()=>5.5,[1,.08,.16],()=>.22,21,.3)}}
   else{const Le=dist(b.p,E),fr=(b.t-b.W)*2600;this.R.beam.put(0,b.p,d,{R:(C?4.6:4.6)*(.35+.65*w),L:C?Le:Le+20,front:C?1e6:fr,pow:w,worn:(1-w)*(b.t>b.W+.1?.8:0),grow:C?-.002:.002,foe:1,seed:.61});this.R.beam.put(1,b.p,d,{R:2.6*w,pow:.8*w,foe:1});
    fx.beamLight(b.e,[26000*w,9000*w,2600*w],170);fx.beamLight(b.p,[30000*w,11000*w,3000*w],220);if(dt>0)for(let i=0;i<5;i++){const q=mix3(b.p,b.e,.55+R()*.5);fx.p(0,add(q,mul(sph(),5)),add(mul(sph(),60),mul(f.f,f.vs*.8)),.3+R()*.3,.09,0,[1,.42,.12],30)}
    if(C)this.clash(f,b,d,dt,time)}}
  this.pv=this.nx}
 // 光と光がぶつかる所: 白い塊、両側へ散る火花、広がる輪
 clash(f,b,d,dt,time){const fx=this.fx,C=b.cl,p=b.e,k=.7+.3*Math.sin(time*31)*Math.sin(time*13),vf=mul(f.f,f.vs||0),z=clamp(dist(p,fx.r.cam)/90,.6,2);if(dt<=0)return;fx.p(8,p,vf,.022,2.6*z*k,0,[1,.95,.88],14);this.R.beam.put(2,p,d,{R:1.9*z,pow:.8+.25*k,foe:1,seed:.2});this.R.beam.put(2,p,mul(d,-1),{R:1.9*z,pow:.8+.25*k,seed:.7});
  const u=norm(cross(d,[0,1,0])),v=cross(u,d);for(let i=0;i<13;i++){const a=R()*6.283,q=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));fx.p(0,mad(p,q,2),add(vf,add(mul(q,70+R()*150),mul(d,(R()-.5)*120))),.25+R()*.4,.10*z,0,R()<.5?[.30,.68,1]:HOT,44)}
  fx.beamLight(p,[26000*k,20000*k,24000*k],260)}
 // 道に置いた物と味方機。機雷と岩はまとめて描き、味方機は自機と同じ機体を使う
 road(f,dt,time){const R_=this.R,fx=this.fx,M=[],K_={[PM.rock]:[],rock3:[]},c=R_.cam;
  for(const e of f.E)if(e.m==='fix'&&e.p[1]>-500){const un=this.look?.units?.[e.k];if(un){Object.assign(this.cx,{dt,time});un(e,this.cx);continue}if(e.k==='mine')M.push([e,3.6,dist(e.p,c)]);else(K_[e.id%2?'rock3':PM.rock]).push([e,9.5*(e.sz||1)])}
  for(const far of[0,1]){const A=M.filter(q=>(q[2]>420)===!!far);if(A.length)R_.batch(far?'mineF':PM.mine,()=>{for(const[e,z]of A){const q=qaxis([0,1,0],time*.35+e.j);R_.inst(e.p,q,z,e.pp_||e.p,q,z,[1,(e.id*.618)%1,1,0]);e.pp_=e.p}})}
  for(const k in K_)if(K_[k].length)R_.batch(k,()=>{for(const[e,z]of K_[k]){const ax=norm([Math.sin(e.j),.3,Math.cos(e.j)]),q=t=>qaxis(ax,e.j+t*2.1);R_.inst(e.p,q(e.t),z,e.pp_||e.p,q(e.t-dt),z,[1,(e.id*.618)%1,1,0]);if(dt>0&&e.fall&&e.t<e.fall+.6&&R()<.6)fx.p(3,add(e.p,mul(sph(),7)),[0,8,0],1.2+R(),3+R()*3,2.0,[.42,.31,.22],.35);e.pp_=e.p}});
  const J=[];if(f.al)J.push([f.al,0,f.al.dn?1:0]);for(const w of f.wg)J.push([w,w.roll,0]);if(J.length)R_.batch('ghost',()=>{for(const[w,ro,dn]of J){w.ak=(w.ak||0)+((w.ad?1:0)-(w.ak||0))*.22;if(w.ad)w.al=w.ad;w.ad=null;const q=qlook(w.ak>.01&&w.al?norm(add(mul(w.f||f.f,1-w.ak),mul(w.al,w.ak))):w.f||f.f,dn?w.t*4:ro||clamp(dot(w.v||Z,f.rt)*.02,-1,1));R_.inst(w.p,q,1.15,w.pp_||w.p,w.pq_||q,1.15,[.16*5,.5*5,1*5,.3]);w.pp_=w.p;w.pq_=q;w.q=q}});
  for(const[w,,dn]of J){const d=qrot(w.q,[0,0,-1]);for(const e of[-1,1]){const b=add(mad(w.p,d,-9),mul(qrot(w.q,[1,0,0]),e*1.47));fx.trail('wj'+w.id+e,b,1,14,{w:.34,g:.4,c:dn?HOT:[.25,.62,1],k:21,al:3.2,L:.14});if(dt>0)fx.p(8,b,w.v,.022,1.5,0,dn?HOT:[.45,.75,1],14)}
   if(dn&&dt>0){fx.p(2,w.p,mul(w.v,.6),1.6,3+R()*3,2.4,[.09,.085,.08],.8);fx.p(1,w.p,mul(w.v,.9),.4,2.4,1.4,HOT,.9)}}}
 // ミサイル: 太く残る煙の帯・燃える尾・噴射口の光。1発ごとに道筋が分かれて見える
 msl(f,dt,time){const fx=this.fx;for(const m of f.A){if(m.k!==3||!m.on)continue;const d=norm(m.v),b=mad(m.p,d,-3.2),big=m.d>10?1.45:m.d<5?.78:1,a=m.t-m.dl;if(!m.ig){if(dt>0&&R()<.6)fx.p(7,b,mul(m.v,.8),.35,.8,2,[.9,.92,.95],.25);continue}
   fx.tail('ms'+m.id,b,1,{w:.75*big,g:2.5*big,c:[1,1,1],k:22,al:.85,L:1.05,s:(m.id*.377)%1});
   fx.trail('mf'+m.id,b,1,9,{w:1.05*big,g:-.6,c:HOT,k:21,al:15,L:.075});fx.trail('mg'+m.id,b,1,40,{w:.42*big,g:-.2,c:[1,.36,.09],k:21,al:4.4,L:.42});
   if(dt>0){fx.p(8,b,m.v,.022,2.5*big,0,[1,.74,.42],22);fx.p(8,b,m.v,.03,7*big,0,HOT,2.0);if(R()<.55)fx.p(20,b,add(mul(m.v,.45),mul(sph(),24)),.35+R()*.5,.07,0,[1,1,1],50);const st=len(m.v)*dt,n=Math.min(3,Math.ceil(st/6));for(let i=0;i<n;i++)fx.p(3,mad(b,d,-st*(i+R())/n),add(mul(m.v,.10),mul(sph(),5)),.9+R()*1.1,(1.0+R()*.9)*big,3.0,GUNK,.20)}}}
 // 自機の弾: 二条の光。溜め弾は光の玉。回転中は機体を巻く光の輪
 arms(f,dt,time){const fx=this.fx,up=f.up,c=LZ[f.lv];let n=0;
  for(const a of f.A){if(a.k===3)continue;const d=norm(sub(a.v,mul(f.f,(f.vs||0)*.8)));if(a.k===1){const z=1+.12*Math.sin(time*50);if(dt>0){fx.p(8,a.p,Z,.022,4.6*z,0,[.55,1,.8],34);fx.p(8,a.p,Z,.03,11*z,0,c,8);fx.p(8,a.p,Z,.05,24,0,c,1.4);for(let i=0;i<2;i++)fx.p(0,add(a.p,mul(sph(),2)),add(mul(d,-90),mul(sph(),22)),.35+R()*.3,.10,0,c,26)}fx.trail('c'+a.id,a.p,1,22,{w:1.5,g:-1,c,k:21,al:7,L:.26});fx.beamLight(a.p,mul(c,9000),120);continue}
   if(a.g===1){const b=mad(a.p,d,-Math.min(9,a.t*900+1)),o=sat((.40-a.t)/.12);fx.strip([b,a.p],()=>.34,HOT,()=>6*o,21,.2);if(dt>0&&n++<5)fx.p(8,a.p,Z,.022,1.1,0,[1,.6,.25],10*o);continue}
   if(a.g===2){const b=mad(a.p,d,-Math.min(30,a.t*1200+2));fx.strip([b,a.p],()=>1.25,c,()=>3.6,21,.2);fx.strip([b,a.p],()=>.45,[.9,1,.95],()=>13,21,.6);if(dt>0){fx.p(8,a.p,Z,.022,3.4,0,c,14);fx.p(0,b,mul(sph(),16),.3,.07,0,c,24)}if(n++<4)fx.beamLight(a.p,mul(c,4200),70);continue}
   if(a.k===2){const b=mad(a.p,d,-Math.min(16,a.t*1000+1));fx.bolt([b,a.p],3.2,mul(MAG,1.1));if(n++<5)fx.beamLight(a.p,mul(MAG,2000),44);if(dt>0)fx.p(8,a.p,Z,.022,1.5,0,MAG,12);continue}
   this.twin(f,a,d,c,n++)}
  this.twinEnd(f,dt,c);
  const J=f.p,nz=add(mad(f.nose(),f.jf||f.f,6),mul(up,2.2));if(f.ch>0&&f.phase==='play'){const k=f.ch,full=k>=1,hz=this.look?.chg??1/* にじみの強さ。水中や霧の面では下げて、照準の先を隠さない */,z=(.8+1.7*k)*(1+.10*Math.sin(time*(full?46:24)));if(dt>0){fx.p(8,nz,mul(f.f,f.vs||0),.022,z,0,[.7,1,.86],(full?26:10*k)*hz);fx.p(8,nz,mul(f.f,f.vs||0),.03,z*2.6*Math.sqrt(hz),0,c,(full?5:2.4*k)*hz);if(R()<.7){const o=norm(sph()),v=mul(f.f,f.vs||0);fx.p(0,mad(nz,o,8),add(v,mul(o,-34)),.22,.055,0,c,22)}}fx.beamLight(nz,mul(c,2600*k*hz),42)}
  this.laser(f,dt,time);
  // 宙返り: 翼の端が描く2本の輪
  if(f.lp>0){const q=f.vq||f.quat(),rt=qrot(q,[1,0,0]);for(const e of[-1,1])fx.trail('lp'+e,add(f.vo?add(J,f.vo):J,qrot(q,[e*6.6,-.2,2.6])),1,80,{w:.14,g:.6,c:[.22,.72,1],k:21,al:3.2,L:.55});fx.beamLight(J,[500,1500,1900],40)}
  // 横転: 翼の端が、機体の後ろへ2本の光のねじれを残す
  if(f.rl>0&&f.phase==='play'){const u=1-f.rl/.55,a=Math.sin(3.14*sat(u)),q=f.vq||f.quat(),c=f.vo?add(J,f.vo):J;const h=this.rq||{q,c};if(dt>0){/* 1コマで大きく回るので、間を4つに割って丸い軌跡にする */const on=sat((u-.09)/.20)*sat((u-.09)/.20)*(1-.7*sat((u-.8)/.2));/* 回り始める前のまっすぐな筋は出さない。出すと、回り始めで筋が角ばって折れて見える */for(let i=1;i<=4;i++){const m=qslerp(h.q,q,i/4),o=mix3(h.c,c,i/4);for(const e of[-1,1])fx.trail('rl'+e,add(o,qrot(m,[e*6.6,-.2,2.6])),on,240,{w:.13,g:.5,c:[.22,.72,1],k:21,al:3.4,L:.34})}}this.rq={q,c};fx.beamLight(J,mul([.45,.95,1],1500*a),40)}else this.rq=null}
 // 二条の光。左右の砲口から長い光の槍が半拍ずらして出て、狙いの手前で寄り合う。強さが上がると太く長くなる
 guns(f){const q=f.vq||f.quat(),c=f.vo?add(f.p,f.vo):f.p,o=v=>add(c,qrot(q,v));return[o(GUN[0]),o(GUN[1])]}
 lance(M,h0,d,s,up,e,g,lv,tr,L){ // e=左右 g=機首からの距離 L=長さ。戻り値は末端→先端の点
  const P=[],n=4,S0=Math.max(0,g-L);for(let i=0;i<=n;i++){const w=S0+(g-S0)*i/n,r=lerp(1.9,.70,smooth(0,240,w));P.push(add(mad(h0,d,w-g),add(mul(s,e*r),mul(up,-.30*(1-smooth(0,60,w))))))}
  return P}
 twin(f,a,d,c,n){const fx=this.fx,lv=f.lv,B=this.tw||(this.tw=new Map()),g=dist(a.p,f.nose()),s=norm(cross(d,f.up)),up=cross(s,d),L0=[52,66,86][lv],W=[5.0,6.2,7.8][lv],M=this.gp||(this.gp=this.guns(f)),q=mul(c,[1,1.12,1.22][lv]),T=[];
  for(const[i,e]of[[0,-1],[1,1]]){const k=i===(a.sd>0?1:0)?0:26,h=g-k;if(h<2)continue;const L=Math.min(L0,h+1),P=this.lance(M[i],mad(a.p,d,-k),d,s,up,e,h,lv,a.id*1.9,L);fx.bolt(P,W,q);T.push([P,e,i])}
  /* 撃った場所を、槍の向き d と同じ割合(.8)で機体と一緒に前へ運ぶ。運ばないと、横の敵を撃った時に槍と残りの光の向きが食い違い、途中で折れて見える */const b0=B.get(a.id),o=b0?b0.o.map(m=>mad(m,f.f,(f.vs||0)*.8*(a.t-b0.at))):M.map(m=>m.slice());for(const[P,,i]of T)this.wake(f,o[i],P[0],d,q,lv,a.id+i*.5,0);
  B.set(a.id,{o,at:a.t,lv,T,W,q,d,on:this.fr_=(this.fr_||0)+1,t:0});if(n<7)fx.beamLight(a.p,mul(c,f.mode==='ring'?1400:4200),64)}
 // 弾が通った跡に残る光。撃った場所に残り、機体が横へ動くと扇のように開く。o=撃った時の砲口 e=光の槍の末端 t=弾が消えてからの秒
 wake(f,o,e,d,c,lv,sd,t){const g=dot(sub(e,o),d),T=[.17,.20,.24][lv],s0=Math.max(0,dot(sub(f.nose(),o),d),g-(T-t)*K.shotV),D=mul(sub(e,o),1/Math.max(g,1e-3));if(g-s0<3)return;const n=6,P=[],A=[];for(let i=0;i<=n;i++){const w=lerp(s0,g,i/n);P.push(mad(o,D,w));A.push(sat(1-(t+(g-w)/K.shotV)/T))}this.fx.strip(P,()=>[1.5,1.8,2.2][lv],c,i=>A[i],25,(sd*.618)%1,false,i=>lerp(s0,g,i/n))}
 // 当たって消えた弾は、先端がその場に残り、後ろの光が流れ込んで縮む
 twinEnd(f,dt,c){const B=this.tw;this.gp=null;if(B){const live=new Set(f.A.map(a=>a.id));for(const[id,b]of B){if(live.has(id))continue;b.t+=dt;const u=b.t/.075;if(b.t>.24){B.delete(id);continue}const mv=mul(f.f,(f.vs||0)*dt);if(b.e){b.e=b.e.map(p=>p&&add(p,mv));b.o=b.o.map(p=>add(p,mv))}for(const[,,i]of b.T)b.e?.[i]&&this.wake(f,b.o[i],b.e[i],b.d,b.q,b.lv,id+i*.5,b.t);if(!b.e){b.e=[];for(const[P,,i]of b.T)b.e[i]=P[0].slice()}if(u>=1)continue;for(const[P]of b.T){const m=P.length-1;for(let i=0;i<=m;i++)P[i]=add(P[i],mv);const L=dist(P[0],P[m])*(1-u),Q=[mad(P[m],b.d,-L),P[m]];if(L>1)this.fx.bolt(Q,b.W*(1-.3*u),mul(b.q,1-.4*u))}}}
  // 当たった所: 撃った側へ裂けて跳ね返る光の針
  if(this.im?.length){for(const m of this.im){m.t+=dt;m.p=mad(m.p,m.v,dt);const u=m.t/.085;if(u<1)for(const[o,l]of m.D){const s=(2+9*Math.sqrt(u))*l*m.z;this.fx.bolt([mad(m.p,o,s*u*.7),mad(m.p,o,s)],1.7*m.z*(1-u),mul(mix3(m.c,[1,.8,.5],.35),1.1-u))}}this.im=this.im.filter(m=>m.t<.085)}
  // 砲口: 前へ裂ける白い炎と、砲身を囲む輪。撃つたびに形が変わる
  const Zm=this.mz||(this.mz=[]);if(!Zm.length)return;const G=this.guns(f),fx=this.fx,q=f.vq||f.quat(),F=qrot(q,[0,0,-1]),X=qrot(q,[1,0,0]),Y=qrot(q,[0,1,0]);for(const m of Zm){m.t+=dt;const u=m.t/.055;if(u>=1)continue;const k=1-u,p=G[m.i],z=m.z,c=m.c;fx.bolt([p,mad(p,F,(4.5+5*u)*z)],3.0*z*(.5+.5*k),mul(c,1.1*k));
    if(dt>0){fx.p(8,p,mul(f.f,f.vs||0),.022,3.4*z*k,0,c,16*k);fx.p(8,p,mul(f.f,f.vs||0),.022,1.0*z,0,[1,1,1],30*k)}fx.beamLight(mad(p,F,2),mul(c,4200*k*z),46)}this.mz=Zm.filter(m=>m.t<.055)}
 // 大出力ビーム。溜めて縮む球 → 先端が走って貫く束 → 当たった先の冠 → 根元から離れて前へ抜け、藍の筋だけ残してちぎれる
 laser(f,dt,time){const z=f.lz,fx=this.fx,bm=this.R.beam,vf=mul(f.f,f.vs||0);let q=this.lb;
  if(z&&z.p){if(!q||q.z!==z)q=this.lb={z,o:0,L:0,w:0};q.d=z.d;q.p=add(mad(f.nose(),q.d,1.6),f.vo||Z)}
  else if(!z){if(!q)return;q.o+=dt;if(q.o>.85){this.lb=null;return}q.p=add(mad(f.nose(),q.d,1.6),f.vo||Z)}else return;
  const p=q.p,d=q.d;if(z&&z.t<.28){const k=z.t/.28,s=k<.72?smooth(0,.72,k):1-.45*smooth(.72,1,k);const gu=norm(cross(d,f.up));for(const e of[-1,1])bm.put(1,mad(mad(p,gu,e*1.9),d,-1),d,{R:.3+1.5*s,pow:.4+1.2*k});if(k>.25)for(let j=0;j<2;j++){const P=[];for(let i=0;i<=6;i++)P.push(add(mad(p,gu,(i/3-1)*1.9),mul(sph(),i%6?.55:0)));fx.strip(P,()=>.16+.12*k,[.45,.82,1],()=>9*k,21,.6)}if(dt>0)for(let i=0;i<4;i++){const o=norm(sph()),l=16+R()*12;fx.p(0,mad(p,o,l),add(vf,mul(o,-l/.17)),.17,.055,0,R()<.35?[.8,.95,1]:BC,16+30*k)}fx.beamLight(p,mul(BC,7000*k*k),70);return}
  if(z){if(z.end!==undefined)q.o+=dt;let L=K.bL;if(this.S&&(f.mode==='rail'||!fx.sea))for(let i=6;i<60;i++)if(this.S.solid(mad(p,d,i*16))<-2){L=i*16;break}
   // 下向きの束は水面で止まる(波があれば、当たる場所の波の高さで3回詰める)。水の無い面では、近くの床だけを調べる(遠くは上の行)
   if(d[1]<-.01){if(fx.sea){let l=L;for(let i=0;i<3;i++){const g=mad(p,d,Math.min(l,K.bL)),w=fx.wy(g[0],g[2]);l=Math.max(w?75:1/* 目の前の波は突き抜ける */,(p[1]-1-w)/-d[1])}L=Math.min(L,l)}else if(this.S)for(let i=1;i<12;i++)if(this.S.solid(mad(p,d,i*8))<-1){L=Math.min(L,i*8);break}}
   if(!fx.sea&&L<K.bL){let b=L,a=b-16;while(a>0&&this.S.solid(mad(p,d,a))<.5){b=a;a-=16}a=Math.max(0,a);for(let i=0;i<6;i++){const m=(a+b)/2;if(this.S.solid(mad(p,d,m))<.5)b=m;else a=m}L=b} // 当たった光が床や壁の裏に隠れないよう、表面まで戻す
   q.C=!!z.L;q.L=z.L?Math.max(6,z.L-1.6):L;q.fr=(z.t-.28)*2600;q.pw=1+.35*sat(z.t/1.8);q.T=z.t-.28}
  // 撃った瞬間は太く明るく、約0.4秒で落ち着く。押し続けると少しずつ育つ
  const o=q.o,off=smooth(.10,.85,o),front=q.fr+o*2600,L=Math.min(q.L,front),on=1-smooth(0,.16,o),kick=Math.exp(-(q.T||0)*7),n=f.wg.length,R0=(q.C?3.2:3.0*(1+.08*n))*(1+.60*kick+.04*Math.sin(time*37))*(1-.25*off),E=mad(p,d,L),hit=(q.C||q.L<K.bL-1)&&front>=q.L,gr=q.C?.002:.004,ge=.020;
  bm.put(0,p,d,{R:R0,L:q.L+(q.C?0:3),front,tail:o>0?o*o*1100+o*150-30:-1e6,pow:q.pw*(1+.9*kick)*(1-.55*off),worn:off*1.05,grow:gr,seed:.13});
  if(on>.02){const gu=norm(cross(d,[0,1,0]));for(const e of[-1,1])bm.put(1,mad(mad(p,gu,e*R0*.42),d,.3),d,{R:(1.35+1.5*kick)*on,pow:1.1*on})}if(hit&&on>.02&&!q.C)bm.put(2,mad(E,d,-1.5),d,{R:(R0+ge*L)*.85,pow:on,seed:.4});
  // 味方機の光: 前方の1点で主の束へ合流する
  const JD=Math.min(L,250),J_=mad(p,d,JD);for(const w of f.wg){const dd=norm(sub(J_,w.p)),a=mad(w.p,dd,5.5);if(on>.3)w.ad=dd;const l=dist(a,J_);const fw=front-(w.bl||0)*2600;if(fw<20)continue;bm.put(0,a,dd,{R:1.9*(1+.4*kick)*(1-.3*off),L:l,front:Math.min(l,fw),tail:o>0?o*o*1100+o*150-30:-1e6,pow:.85*q.pw*(1-.5*off),worn:off,grow:.004,seed:10.3+w.i*.2});if(on>.02){bm.put(1,a,dd,{R:(.62+.9*kick)*on,pow:1.0*on});fx.beamLight(a,mul(BC,1800*on),40)}}if(n&&on>.02&&front>JD&&L>=250)bm.put(1,J_,d,{R:(4.4+n)*on,pow:.65*on});
  if(on<=.02)return;for(let i=0;i<5;i++){const l=10+i*i*30;if(l<L)fx.beamLight(mad(p,d,l),mul([.12,.46,1.15],(8000+i*10000)*on*(1+1.0*kick)),105+i*55)}
  if(dt<=0)return;const u=norm(cross(d,[0,1,0])),v=cross(u,d),ring=(l,r)=>{const a=R()*6.28;return[add(mad(p,d,l),mul(add(mul(u,Math.cos(a)),mul(v,Math.sin(a))),r)),add(mul(u,Math.cos(a)),mul(v,Math.sin(a)))]};
  for(let i=0;i<7;i++){const l=8+R()*R()*Math.min(L,420),[a,e]=ring(l,R0*.9+l*gr);if(l<L)fx.p(0,a,add(add(vf,mul(d,460)),mul(e,18+R()*46)),.18+R()*.26,.07+R()*.08,0,R()<.3?[.8,.95,1]:BC,30)}
  // 撃った瞬間に後ろへ吹き返す風
  if(kick>.25){for(let i=0;i<5;i++){const[a,e]=ring(0,3);fx.p(0,a,add(mul(vf,.9),add(mul(d,-60-R()*70),mul(e,50+R()*70))),.16+R()*.16,.09,0,[.70,.86,1],16*kick)}}
  // 放電: 束から近くの岩や海面へ走る。0.05秒ごとに向きが変わる
  q.az=(q.az||0)-dt;if(q.az<=0){q.az=.055;q.ar=[];if(R()<.85)for(let k=0;k<3;k++){const l=30+R()*Math.min(L*.6,240),[a,e]=ring(l,R0*.7+l*gr);let D=0;if(this.S&&f.mode==='rail')for(let i=1;i<9;i++)if(this.S.solid(mad(a,e,i*7))<0){D=i*7;break}if(!D&&fx.sea&&e[1]<-.25){const h=a[1]-fx.wy(a[0],a[2]);if(h<60)D=h/-e[1]}const r=D||10+R()*16,P=[a];for(let i=1;i<=7;i++)P.push(add(mad(a,e,r*i/7),mul(sph(),i<7?r*.09:0)));q.ar.push([P,!!D])}for(const[P,D]of q.ar)if(D){const g=P[7];fx.p(8,g,Z,.05,3,0,BC,14);fx.sparks(g,3,mul(d,-.4),70,[.5,.85,1],40)}}
  for(const[P,D]of q.ar||[])fx.strip(P,i=>.30*(1-i/9),[.45,.82,1],i=>(D?7:4)*(1-i/9)*on,21,.6);
  // 風圧: 海面は両側へ割れ、岩肌からは砂と破片がはがれる
  const hv=fx.sea&&fx.wy(p[0],p[2])?1:0; // 波のある面は水面すれすれを飛ぶ。水煙で前が見えなくならないよう、遠くだけに薄く出す
  for(let i=0;i<4;i++){const l=(hv?60:26)+R()*Math.min(L-20,330),a=mad(p,d,l);if(l>L)continue;const wy=fx.sea?fx.wy(a[0],a[2]):0,h=a[1]-wy;if(fx.sea&&h<58&&(!this.S||this.S.solid([a[0],wy+1,a[2]])>1.5)){const k=sat(1.15-h/58),e=R()<.5?-1:1,q_=[a[0]+u[0]*e*(4+R()*7),wy+.25,a[2]+u[2]*e*(4+R()*7)];if(R()<.55)fx.p(10,q_,Z,.8+k*.7,(3+R()*4)*(1+l*.004),0,[(9+R()*17)*k*(1+l*.004),0,0],.85);fx.p(4,q_,[u[0]*e*(26+R()*30),(18+R()*30)*k,u[2]*e*(26+R()*30)],.9+R()*.6,2.5+R()*3,2.6,[.72,.86,1],.34*k*(hv?.5:1));if(R()<.3)fx.p(11,q_,Z,1.8,7+R()*6,1.6,[1,1,1],.8*k)}
   if(this.S&&f.mode==='rail'){const s_=this.S.solid(a);if(s_>1&&s_<34){const nn=this.S.normal(a),g=mad(a,nn,-s_),k=1-s_/34;fx.p(3,g,add(mul(nn,16+R()*24),mul(d,60)),.9+R()*.8,2.4+R()*3,2.4,f.s>14040&&f.s<20760?[.82,.87,.94]:[.42,.32,.23],.42*k);fx.p(20,g,add(mul(nn,40+R()*50),add(mul(d,90),mul(sph(),30))),.5+R()*.5,.08,0,[1,1,1],50*k)}}}
  if(hit&&L<900&&!q.C){const z_=1+L/260;fx.beamLight(E,mul([.16,.52,1.15],42000*on),230);const nn=this.S&&(f.mode==='rail'||!fx.sea)?this.S.normal(E):[0,1,0],wy=fx.sea?fx.wy(E[0],E[2]):0;for(let i=0;i<12;i++){const a=R()*6.28,e=add(mul(u,Math.cos(a)),mul(v,Math.sin(a)));fx.p(i<5?20:0,E,add(mul(nn,30+R()*90),mul(e,90+R()*190)),.4+R()*.6,(.12+R()*.10)*z_,0,i<5?[1,1,1]:R()<.55?BC:[1,.6,.25],44)}
   if(fx.sea&&E[1]-wy<4){fx.p(10,[E[0],wy+.25,E[2]],Z,1.4,9*z_,0,[34*z_,0,0],1);fx.p(11,[E[0],wy+.25,E[2]],Z,3,16,1.6,[1,1,1],1)}else{if(L>150||R()<.2)fx.dust(E,2.4,[.42,.33,.26],3);if(!q.sc||dist(q.sc,E)>5){const g=q.sc&&dist(q.sc,E)<90?q.sc:E;fx.X.scorch(g,E,(R0+ge*L)*.7,0,7,1);q.sc=E.slice()}}
   if((q.bt=(q.bt||0)-dt)<=0&&L>150){q.bt=.34;fx.X.boom(mad(E,d,-6),.35+R()*.25,Z,{few:1,den:.4,L:.4})}}else q.sc=null}
 // 強化部品: 色つきの結晶を2つの輪が回る。記号は表示側で重ねる
 item(f,o,dt,time){const fx=this.fx,c=IT[o.kd],k=sat(o.t*3),vl=o.v||Z,r=4.6*k*(1+.05*Math.sin(time*5+o.id)),a=time*2.2+o.id,U=[Math.cos(a),0,Math.sin(a)],V=[-Math.sin(a),0,Math.cos(a)],Y=[0,1,0],T=mad(o.p,Y,r*1.25),B=mad(o.p,Y,-r*1.25),q=[U,V,mul(U,-1),mul(V,-1)].map(d=>mad(o.p,d,r*.8));for(let i=0;i<4;i++){for(const g of[T,B])fx.strip([g,q[i]],()=>.30,cc_(c),()=>4.5,21,.3);fx.strip([q[i],q[(i+1)%4]],()=>.30,cc_(c),()=>4.5,21,.3)}
  for(const[e,R0]of[[1,1.75],[-1,2.05]]){const P=[],t=.5*e,A=[Math.cos(time*e*1.7),0,Math.sin(time*e*1.7)],N=norm(add(cross(A,Y),mul(Y,t)));for(let i=0;i<=32;i++){const g=i/32*6.2832;P.push(add(add(o.p,mul(A,Math.cos(g)*r*R0)),mul(N,Math.sin(g)*r*R0)))}fx.strip(P,()=>.42,c,i=>2.6*(.4+.6*Math.abs(Math.sin(i/32*6.2832-time*4))),21,.3)}
  if(dt>0){fx.p(8,o.p,vl,.022,r*1.5,0,c,7);fx.p(8,o.p,vl,.03,r*4.2,0,c,.7)}fx.beamLight(o.p,mul(c,2600),70)}
 // 輪: 金属の輪と、その内側を走る光
 gold(f,dt,time){const fx=this.fx;for(const o of f.O){if(o.kd){this.item(f,o,dt,time);continue}const gd=o.n>1,c=gd?[1,.42,.03]:[.12,.50,1],y=[0,1,0],rt=norm(cross(o.f,y)),u=cross(rt,o.f),sp=time*(gd?2.4:1.4)+o.id,near=dist(o.p,f.p),k=sat(o.t*3);for(const[r,w,al,cc]of[[o.r,2.7,gd?1.3:1.1,c],[o.r,1.3,gd?2.8:2.2,c],[o.r,.34,5,cc_(c)],[o.r*1.22,.16,1.8,c]]){const P=[];for(let i=0;i<=40;i++){const a=i/40*6.2832;P.push(add(add(o.p,mul(rt,Math.cos(a)*r*k)),mul(u,Math.sin(a)*r*k)))}fx.strip(P,()=>w,cc,i=>al*(.62+.38*Math.sin(i/40*6.2832*3-sp*3)),21,.3)}
   for(let j=0;j<(gd?3:1);j++){const a=sp+j*2.094,p=add(add(o.p,mul(rt,Math.cos(a)*o.r)),mul(u,Math.sin(a)*o.r));if(dt>0)fx.p(8,p,o.v||Z,.022,1.5,0,cc_(c),20)}if(near<700)fx.beamLight(o.p,mul(c,1500),60)}}
 serp(f,Q,dt,time){const cr=this.cr,fx=this.fx,N=Q.node.length,hs=SER.HS;if(!N)return;const hq=qlook(Q.head.f,Q.head.r,Q.head.u),H=Q.head.p,die=Q.act==='die'?Q.t:0,far=1;if(dt>0)this.plow(f,Q,dt);
  if(cr.S.seg)this.body(Q,time);else Q.node.forEach((q,i)=>{const u=i/(N-1),tp=TP(u);this.p('s'+i,'vert',q.p,{q:qlook(q.f,0,q.u),s:[SER.R*tp,SER.R*tp,SER.SEG*.62],bu:q.dead?.85:0,ht:.1,sd:(i*.618)%1,w:.35,boss:17})});
  this.crest(Q,time);const tl=Q.tail;this.p('stail','tail',tl.p,{q:qlook(tl.f,0,tl.u),s:.42,w:.3,boss:26,bu:die>.05?.9:0});
  // 腹の炉
  for(const c of Q.core){const a=c.hp>0,q=qlook(Q.node[c.n]?.f||[1,0,0],0,c.g?mul(c.g,-1):undefined),on=c.on&&a;this.p('c'+c.n,'core',c.p,{q,s:.105,f:c.flash,ht:a?(on?.55+.45*(1-c.hp/c.max):.18):0,bu:a?0:.95,sd:(c.n*.37)%1,boss:7});if(a){this.p('g'+c.n,'coreg',mad(c.p,c.g||[0,-1,0],1.9),{q,s:2.1*(1+.06*Math.sin(time*9+c.n)),ht:on?.5+.4*(1-c.hp/c.max):.2,sd:(c.n*.37)%1,boss:7});if(on&&dt>0){fx.p(8,c.p,Z,.03,6,0,[1,.36,.08],2.4);if(R()<.10)fx.p(20,c.p,add(mul(sph(),20),mul(f.f,f.vs*.8)),.5+R()*.5,.10,0,[1,1,1],40)}}}
  // 頭・花びら・のど
  const st=Q.throat,bu=die>2.4?.95:die?.5*sat(die/2.4):0,ch=Q.charge||0;this.p('sh','head',H,{q:hq,s:hs,f:st.flash*.10,ht:.25+ch*.75,bu,sd:.2,w:.5,boss:46});
  this.eyes(Q,H,hq,hs,f,bu,time,dt);if(Q.throat.hp>0)cr.heat(st.p,160*ch*ch+(st.on?60:14));for(const c of Q.core)if(c.hp>0)cr.heat(c.p,c.on?120*(1+.12*Math.sin(time*9+c.n)):16);
  PET.forEach(([g,a,b],i)=>{const G=g*D,A=lerp(a,b,clamp(Q.pt[i],-.14,1.22))*D+sat(Q.pt[i]*3)*(.022*Math.sin(Q.ph*1.3-i*.9)-clamp(Q.hv[0]*.0004,-.12,.08)),t=[-26*Math.sin(G),-21+26*Math.cos(G),-73.5];this.p('sp'+i,'petal',add(H,qrot(hq,mul(t,hs))),{q:qmul(hq,qmul(qaxis([0,0,1],G),qaxis([1,0,0],A))),s:[i>1?-hs:hs,hs,hs],f:st.flash*.05,ht:ch*.8,bu,sd:i*.21,w:.4,boss:30})});
  this.p('st','throat',add(H,qrot(hq,[0,-21*hs,-72*hs-(Q.th||0)])),{q:hq,s:1.15*hs,f:st.flash*.6,ht:.15+ch*1.2+(st.on?.3:0),bu,sd:.7,w:.6,boss:20});
  if(dt>0&&(ch>0||st.on)){const p=st.p,k=.3+ch;fx.p(8,p,mul(f.f,f.vs*.6),.03,4+6*k,0,[1,.36,.09],2+4*ch);fx.beamLight(p,[4200*k,1500*k,400*k],80);for(let i=0;i<3*k;i++){const d=norm(sph());fx.p(0,add(p,mul(d,26)),add(mul(d,-46),mul(f.f,f.vs)),.45,.07,0,[1,.42,.12],26)}}}
 // 谷底の森を胴が割って出入りする所: 雪と土が胴に沿って吹き上がり、体に乗った雪は幕になって落ちる
 plow(f,Q,dt){const fx=this.fx,N=Q.node.length,w=this.pw||(this.pw={g:[],n:0});if(!this.S||!N)return;w.n++;const V=mul(f.f,f.vs*.35),SN=[4.6,4.2,3.8],EA=[2.1,1.7,1.3];
  // 谷底までの高さは重いので、1コマに4つの節だけ測り直す
  for(let i=0;i<N;i++)if(w.g[i]===undefined||(i+w.n)%7===0){const p=Q.node[i].p;w.g[i]=this.S.solid(p)>60?60:this.S.solid(p)}
  for(let i=0;i<N;i++){const q=Q.node[i],h=w.g[i],r=SER.R*TP(i/(N-1)),v=q.pp?mul(sub(q.p,q.pp),Math.min(1/dt,120)):Z,sp=Math.min(1.6,len(sub(v,mul(f.f,f.vs)))/110+.25),o=w.g[i+1];
   if(o!==undefined&&(h>0)!==(o>0)){const m=mix3(q.p,Q.node[i+1].p,h/(h-o)),k=sp*(.55+.45*TP(i/(N-1)));for(let j=R()<.5?1:0;j<2;j++){const a=R()*6.283,e=[Math.cos(a),0,Math.sin(a)];fx.p(3,add(m,mul(e,r*(.8+R()*.7))),add(V,add(mul(e,16+R()*30),[0,(26+R()*52)*k,0])),.55+R()*.6,(3+R()*4.5)*(.7+.5*k),2.2,R()<.55?SN:EA,.30)}
    for(let j=0;j<6;j++){const a=R()*6.283,e=[Math.cos(a),0,Math.sin(a)];fx.p(20,add(m,mul(e,r)),add(V,add(mul(e,20+R()*46),[0,(50+R()*90)*k,0])),.7+R()*.7,.10+R()*.08,0,SN,26)}
    // 立ち上がり、縦の筋に裂けて落ちる雪の幕。胴を囲んで立てる
    if(R()<.5){const a=R()*6.283,o=r*(1.0+R()*1.3);fx.p(10,add(m,[Math.cos(a)*o,-6,Math.sin(a)*o]),Z,.9+R()*.7,r*(1.0+R()*.9),0,[(38+R()*50)*(.5+.5*k),0,0],.95)}
    if(R()<.12){const a=R()*6.283;fx.p(7,add(m,[Math.cos(a)*r*1.4,R()*8,Math.sin(a)*r*1.4]),add(V,[Math.cos(a)*10,18+R()*34*k,Math.sin(a)*10]),1.0+R()*.7,9+R()*8,1.9,SN,.12)}}
   else if(h>0&&h<44&&R()<.42*sp){const e=norm(add(mul(q.u,.7),sph()));fx.p(R()<.6?3:7,mad(q.p,e,r*.95),add(mul(v,.45),[0,-10-R()*14,0]),.6+R()*.6,1.8+R()*3,1.9,SN,.20*(1-h/44)+.05)}}
  // 頭が割って出た瞬間と、倒れて谷底へ落ちた瞬間は、太い柱で見せる
  const hd=w.g[0]>4;if(w.hd!==undefined&&hd!==w.hd){const m=[Q.head.p[0],Q.head.p[1],Q.head.p[2]],k=1;for(let j=0;j<24;j++){const a=R()*6.283,u=R(),e=[Math.cos(a),0,Math.sin(a)];fx.p(3,add(m,mul(e,6+R()*18)),add(V,add(mul(e,14+u*52),[0,(120-86*u)*k*(.5+R()*.7),0])),.7+R()*.9,5+R()*8,2.2,R()<.55?SN:EA,.34)}for(let j=0;j<90;j++){const e=norm(sph());fx.p(20,mad(m,e,8),add(V,add(mul(e,60+R()*80),[0,60+R()*120,0])),.9+R()*.9,.16,0,SN,30)}for(let j=0;j<18;j++){const a=j*.349+R()*.3,o=9+R()*15;fx.p(10,add(m,[Math.cos(a)*o,-8,Math.sin(a)*o]),Z,1.3+R()*.9,11+R()*10,0,[56+R()*66,0,0],1)}fx.shock(m,150,.6,.9)}w.hd=hd}
 // 海蛇の目: 自機を追う。視線は小さく跳ぶように動き、ときどきまばたきし、ひるむと閉じる
 eyes(Q,H,hq,hs,f,bu,time,dt){const E=this.ey||(this.ey={d:null,n:2,b:0});if(dt>0){E.n-=dt;if(E.n<0){E.n=2.2+R()*4;E.b=.24}E.b=Math.max(0,E.b-dt)}const bl=E.b>0?Math.sin(Math.PI*(1-E.b/.24)):0,hurt=sat((Q.throat.flash||0)*1.2),lid=Math.max(bl,hurt*.75,Q.act==='die'?sat(Q.t*.6-.4):0),ch=Q.charge||0,iq=[-hq[0],-hq[1],-hq[2],hq[3]];
  for(const e of[-1,1]){const c=[e*EYE.x,EYE.y,EYE.z],p=add(H,qrot(hq,mul(c,hs))),o=norm([e*.80,-.05,-.60]);let g=qrot(iq,norm(sub(f.p,p)));const k=dot(g,o);if(k<.80){const t=norm(sub(g,mul(o,k)));g=norm(add(mul(o,.80),mul(t,.60)))}const m=this['eg'+e]||g,a=1-Math.exp(-(dt||0)*(dist(m,g)>.10?26:5)),n=norm(mix3(m,g,a));this['eg'+e]=n;this.p('ey'+e,'eye',p,{q:qlook(mul(qrot(hq,n),-1),0,qrot(hq,[0,1,0])),s:EYE.r*hs,ph:.30-.22*ch,ht:1.6+3.2*ch,bu,w:e>0?1:0,sd:0,am:lid,boss:46})}}
 // 背びれ: 口の花びらと同じ形を2枚ずつ、背に八の字に立てる。首で大きく、尾へ小さい。曲がりと速さに少し遅れて倒れる
 crest(Q,time){const N=Q.node.length;for(let i=1;i<N-1;i++){const u=i/(N-1),n=Q.node[i],r=SER.R*TP(u),k=CR.k(u,i),b=n.f,U=n.u,sd=norm(cross(b,U)),dead=n.dead?.85:0,fl=.05*Math.sin(time*2.1-i*.7);
  for(const e of[-1,1]){const a=CR.v,o=norm(add(mul(U,Math.cos(a)),mul(sd,e*Math.sin(a)))),L=CR.l+fl,dr=norm(add(mul(b,-Math.cos(L)),mul(o,Math.sin(L)))),up=norm(add(mul(b,Math.sin(L)),mul(o,Math.cos(L))));this.p('f'+i+e,'petal',mad(n.p,o,r*CR.in),{q:qlook(dr,0,mul(up,-1)),s:[e*k*CR.w,k,k],far:.45,ph:1,f:RIM*.7,bu:dead,ht:.05,sd:(i*.618+e*.2)%1,w:.35,boss:16})}}}
 // 胴体: 太さに合わせて節を割り、隣と端の点を共有する曲線に沿わせる
 body(Q,time){const cr=this.cr,m=cr.S.seg,N=Q.node.length,hx=(m.hi[0]-m.lo[0])/2,hz=(m.hi[2]-m.lo[2])/2;if(!this.cut){const w=[];let b=-.35;while(b<N-.4){const L=TP(sat(b/(N-1)))*SER.R*2*(hz/hx)*.94/SER.SEG;w.push(L);b+=L}const k=(N-.65+.35)/w.reduce((a,c)=>a+c,0);this.cut=[-.35];for(const v of w)this.cut.push(this.cut.at(-1)+v*k)}
  const at=u=>{const i=clamp(Math.floor(u),0,N-2),t=u-i,P=k=>Q.node[clamp(k,0,N-1)].p,a=P(i),b=P(i+1);if(t<0||t>1)return mad(a,sub(b,a),t);const m0=i?mul(sub(b,P(i-1)),.5):sub(b,a),m1=i<N-2?mul(sub(P(i+2),a),.5):sub(b,a),t2=t*t,t3=t2*t;return add(add(mul(a,2*t3-3*t2+1),mul(m0,t3-2*t2+t)),add(mul(b,3*t2-2*t3),mul(m1,t3-t2)))};
  const up=u=>{const i=clamp(Math.floor(u),0,N-2);return norm(mix3(Q.node[i].u,Q.node[i+1].u,clamp(u-i,0,1)))};for(let i=0;i<this.cut.length-1;i++){const u0=this.cut[i],u1=this.cut[i+1],uc=(u0+u1)/2,A=at(u0),B=at(uc),E=at(u1),L=dist(A,E),q=qlook(norm(sub(A,E)),0,up(uc)),r=v=>TP(sat(v/(N-1)))*SER.R/hx,s=r(uc),sz=L*1.05/(2*hz),bw=mul(sub(add(A,E),mul(B,2)),4/(L*L)),ex=qrot(q,[1,0,0]),ey=qrot(q,[0,1,0]),k=sz*sz/s,tp=(r(u1)-r(u0))/s/(2*hz),n0=clamp(Math.round(u0),0,N-1),n1=clamp(Math.round(u1),0,N-1);let dead=0,hot=.06,fl=RIM;for(let n=n0;n<=n1;n++)if(Q.node[n].dead)dead=1;for(const c of Q.core)if(c.n>=u0&&c.n<u1&&c.hp>0){if(c.on)hot=.45+.2*Math.sin(time*7+i);fl=Math.max(fl,c.flash*.12)}
   this.p('s'+i,'seg',B,{q,s:[s,s,sz],f:fl,ph:dot(bw,ex)*k,am:dot(bw,ey)*k,tp,ht:hot,bu:dead?.85:0,sd:(i*.618)%1,w:.35,boss:22})}}
 // 大鯨の目: 頭の曲げに付いて動き、自機を追う。巨体なので動きは海蛇より遅い
 weyes(f,W,time,dt){const E=this.we||(this.we={n:3,b:0});if(dt>0){E.n-=dt;if(E.n<0){E.n=3.5+R()*5;E.b=.50}E.b=Math.max(0,E.b-dt)}const bl=E.b>0?Math.sin(Math.PI*(1-E.b/.50)):0,ch=W.charge||0,lid=Math.max(bl,W.act==='die'?.25+.75*sat(W.t/3.5):0,sat((W.brow[0].flash||0)*.9),W.wk>0?.45:0,.10),iq=[-W.q[0],-W.q[1],-W.q[2],W.q[3]];
  for(const[i,[c0,N]]of WEYE.entries()){const p=bend(W,c0),n0=norm(sub(bend(W,mad(c0,N,.02)),p));
   const w=add(W.p,qrot(W.q,mul(mad(p,n0,-WER*.60),WS))),o=n0;let g=qrot(iq,norm(sub(f.p,w)));const k=dot(g,o);if(k<.66){const t=norm(sub(g,mul(o,k)));g=norm(add(mul(o,.66),mul(t,.7513)))}const m=E['g'+i]||g,a=1-Math.exp(-(dt||0)*(dist(m,g)>.12?12:2.6)),n=norm(mix3(m,g,a));E['g'+i]=n;this.p('we'+i,'eye',w,{q:qlook(mul(qrot(W.q,n),-1),0,qrot(W.q,[0,1,0])),s:WER*WS,ph:.42-.30*ch,ht:1.0+3.4*ch,bu:W.act==='die'?sat(W.t/5.4)*.85:0,w:i,sd:1,am:lid,boss:176})}}
 whale(f,W,dt,time){this.weyes(f,W,time,dt);const cr=this.cr,fx=this.fx,die=W.act==='die'?W.t:0,all=[...W.sac,...W.back,...W.brow];
  for(const e of all){const a=e.hp>0,r=e.k==='brow'?.052:e.k==='plate'?.040:.034;cr.mark(e.o,r,a?(e.on?.30+.55*(1-e.hp/e.max)+(e.k==='brow'?W.charge*.8:0):.05):0,e.flash,a?0:1,e.k==='brow'&&e.on?.15+W.charge*1.6:0)}
  for(const s of cr.scar)s.h=Math.max(0,s.h-dt*.28);
  if(cr.R?.big)cr.R.big.wb=W.gw;this.p('W','whale',W.p,{q:W.q,s:WS,ph:W.ph,am:W.am,w:W.wet,bu:die?sat(die/5.4)*.30:0,ht:W.charge,boss:176});
  if(dt>0){const c=W.brow[0];if(c.on){const k=W.charge;fx.p(8,c.p,Z,.03,8+18*k,0,[1,.36,.09],1.5+5*k);fx.beamLight(mad(c.p,W.f,34),[5200*k,1800*k,480*k],120);for(let i=0;i<4*k;i++){const d=norm(sph());fx.p(0,add(c.p,mul(d,70)),mul(d,-120),.5,.16,0,[1,.42,.12],30)}}
   this.wwater(f,W,dt)}}
 // 大鯨のまわりの水: 出る前に海が盛り上がる → 出ると体から幕になって落ちる → 尾とひれの先から振り飛ぶ → 倒れると寄せ波が広がる
 wwater(f,W,dt){const fx=this.fx,w=this.ww||(this.ww={v:[],ft:W.ft}),up=W.v_.y||0,nose=f.wp([0,-.05,-.48]),W1=[.62,.76,.86],W2=[.74,.92,1.04];
   if((W.act==='in'||W.act==='rise')&&nose[1]<10&&nose[1]>-190){const k=smooth(-190,-10,nose[1]),r=26+58*k;for(let i=0;i<9*k+1;i++){const a=R()*6.283,q=Math.sqrt(R()),h=(5+34*k*k)*(1-q*q)+3;fx.p(10,[nose[0]+Math.cos(a)*q*r,.3,nose[2]+Math.sin(a)*q*r],Z,1.1+R()*.5,16+R()*22,0,[h,0,0],.55+.35*k);if(i<4)fx.p(11,[nose[0]+Math.cos(a)*r*(1+R()*.5),.3,nose[2]+Math.sin(a)*r*(1+R()*.5)],Z,2.4+R(),14+R()*16,1.6,[1,1,1],.9)}if(R()<.5*k)fx.p(7,[nose[0]+S()*r,8,nose[2]+S()*r],[S()*6,16+R()*20,S()*6],1.6,12,1.6,W2,.12)}
   const fast=sat(Math.abs(up)/60),n=W.wet*(26+90*fast);if(W.wet>.3&&W.p[1]>-90)for(let i=0;i<n;i++){const s=R()<.5?-1:1,k=R(),o=k<.34?[s*(.13+R()*.13),-.18-R()*.17,-.10+R()*.22]:k<.62?[S()*.18,.05+R()*.26,.30+R()*.16]:[S()*.11,-.10-R()*.13,-.46+R()*.7],p=f.wp(o);if(p[1]>3){fx.p(0,p,[S()*3,up*.45-8-R()*14,S()*3],1.1+R()*1.1,(.14+R()*.20)*(1+.8*fast),0,W1,1.1*W.wet);if(W.act!=='dive'&&R()<.008+.010*fast)fx.p(7,p,[S()*4,up*.38-10,S()*4],.9+R()*.6,(5+R()*6)*(1+fast*.5),1.5,W2,(.05+.03*fast)*W.wet)}}
   // 尾・ひれの先: 速く振れた時だけ、しぶきと白い筋が飛ぶ
   if(W.p[1]>-60)[[.17,.29,.44],[-.17,.29,.44],[.25,-.34,.11],[-.25,-.34,.11]].forEach((o,i)=>{const p=f.wp(o),q=w.v[i],v=q?mul(sub(p,q),1/Math.max(dt,1e-3)):Z,l=len(v);w.v[i]=p;if(q&&l>60&&l<900&&p[1]>2){const k=sat((l-60)/160);for(let j=0;j<16*k;j++)fx.p(0,mad(p,v,-R()*dt),add(mul(v,.35+R()*.3),mul(sph(),16)),.7+R()*.8,.14+R()*.14,0,W1,1.3*k);if(i<2&&W.act!=='dive'&&p[1]<40&&R()<.35*k)fx.p(7,mad(p,v,-R()*dt),mul(v,.22),.5+R()*.4,5+R()*5,2,W2,.07*k)}
    // 尾・ひれが海を打った瞬間: 打った所から水の壁が立ち、輪が広がる
    if(W.act!=='dive'&&!W.fz&&q&&q[1]>9&&p[1]<=9&&v[1]<-26&&l<900){const h=sat(-v[1]/130);for(let j=0;j<26;j++){const a=R()*6.283,r=6+R()*46;fx.p(10,[p[0]+Math.cos(a)*r,.3,p[2]+Math.sin(a)*r],Z,1.1+R()*.7,14+R()*14,0,[(50+R()*66)*(.5+h*.7)*(1-r/80),0,0],.95)}for(let j=0;j<150;j++){const a=R()*6.283,d=30+R()*90;fx.p(0,[p[0]+Math.cos(a)*R()*34,3,p[2]+Math.sin(a)*R()*34],[Math.cos(a)*d,(40+R()*110)*(.5+h*.7),Math.sin(a)*d],1.2+R()*1.2,.16+R()*.26,0,W1,1.6)}for(let j=0;j<16;j++){const a=R()*6.283,r=R()*70;fx.p(11,[p[0]+Math.cos(a)*r,.3,p[2]+Math.sin(a)*r],Z,3+R()*2,20+R()*24,1.5,[1,1,1],1)}fx.shock([p[0],10,p[2]],120,.6,.7)}});
   // 潮: 丸めた背が海を割った瞬間から0.6秒、高い水柱が立ち、頂でほどけて落ちる
   if(W.act==='back'&&W.T-(W.ft??-9)<.6&&W.p[1]>-40){const p=f.wp([0,.03,-.20]),k=1-(W.T-W.ft)/.6;for(let i=0;i<14;i++)fx.p(0,p,[S()*(5+9*R()),(95+R()*75)*(.6+.4*k),S()*(5+9*R())],1.7+R()*1.2,.20+R()*.26,0,W1,1.9);if(R()<.5)fx.p(10,[p[0]+S()*4,Math.max(.3,p[1]-4),p[2]+S()*4],Z,1.3+R()*.5,9+R()*6,0,[(66+R()*44)*(.6+.4*k),0,0],.95);if(R()<.6)fx.p(7,p,[S()*7,(70+R()*60)*(.6+.4*k),S()*7],1.1+R()*.7,5+R()*6,2.2,W2,.08)}
   if(W.ft!==w.ft){w.ft=W.ft;if(W.act==='back'){const p=f.wp([0,.035,-.17]);for(let i=0;i<46;i++){const v=[S()*16,70+R()*70,S()*16];fx.p(i%3?0:7,p,v,1.2+R()*.9,i%3?.2:7+R()*6,i%3?0:2.2,i%3?W1:W2,i%3?1.3:.16)}}else if(W.act==='sac'&&W.kd===1)fx.shock(f.wp([0,.25,.45]),110,.5,.5)}
   // 海面に触れている所の白波。倒れ込んだ後は、輪になって外へ広がる
   if(Math.abs(W.p[1])<80)for(let i=0;i<6;i++){const p=f.wp([S()*.13,-.05,S()*.44]);if(Math.abs(p[1])<46)fx.p(11,[p[0],.3,p[2]],Z,2.2+R(),10+R()*14,1.5,[1,1,1],.85)}
   if(W.act==='die'&&W.fz){w.r=(w.r||40)+dt*58;for(let i=0;i<9;i++){const a=R()*6.283,r=w.r*(.92+R()*.12);fx.p(10,[W.p[0]+Math.cos(a)*r,.3,W.p[2]+Math.sin(a)*r],Z,1.0+R()*.4,16+R()*16,0,[Math.max(2,15-w.r*.045),0,0],.6);fx.p(11,[W.p[0]+Math.cos(a)*r*.93,.3,W.p[2]+Math.sin(a)*r*.93],Z,2.2+R(),16+R()*16,1.5,[1,1,1],.7)}}else w.r=0}
 // 海の2体だけの爆発: 真ん中に火の玉を置かず、体の裏側と縁で小さく順に起こす。倒れる姿が隠れない
 edge(f,X,p,n,k,T=0){const v=f.S?mul(f.f,f.vs*.4):Z,d=norm(sub(p,f.p)),u=norm(cross(d,[0,1,0])),w=cross(u,d),r=f.S?SER.R*1.25:36,a0=R()*6.283;for(let i=0;i<n;i++){const a=a0+i*2.4,e=add(mul(u,Math.cos(a)),mul(w,Math.sin(a))),q=add(mad(p,d,r*.75),mul(e,r*(.85+R()*.35)));X.at(T*i/n+.01,()=>{X.boom(q,k*(.75+R()*.5),v,{air:1,den:.35,L:.45,few:1});for(let j=0;j<12;j++)this.fx.p(0,mad(p,e,r*.7),add(mul(e,70+R()*170),mul(sph(),45)),.45+R()*.6,.13,0,R()<.3?[1,1,1]:HOT,38);this.fx.p(8,mad(p,e,r*.8),Z,.09,r*.55,.5,HOT,3.2)})}}
 // 出来事 → 爆発と揺れ
 ev(e,f,cam,sg){const fx=this.fx,X=fx.X,far=e.p?dist(e.p,cam.p):0,N=f.feel,sc=this.sc,sh=v=>cam.sh=Math.max(cam.sh||0,N?sc.shake(v,e.t==='dmg'||e.t==='bossdie'||e.t==='dead'):v),J=f.p,fl0=this.fl;if(N)this.kick(e,f,sc);switch(e.t){
  case'laser':if(!e.g){(this.mz||(this.mz=[])).push({t:0,i:e.sd>0?1:0,z:[1,1.15,1.35][e.lv],a:R()*1.57,c:LZ[e.lv]});X.at(.032,()=>(this.mz||[]).push({t:0,i:e.sd>0?0:1,z:[.9,1.05,1.25][e.lv],a:R()*1.57,c:LZ[e.lv]}))}else fx.p(8,e.p,mul(f.f,f.vs||0),.03,5,0,e.g===1?HOT:LZ[e.lv],14);sg.lag=Math.min(3,(sg.lag||0)+(e.g?.42:.07));if(e.g){sh(e.g===1?.24:.20);fx.light(e.p,mul(e.g===1?HOT:LZ[e.lv],4200),50,.07)}break;
  case'charged':fx.shock(f.nose(),16,.22,.5);break;
  case'cshot':fx.p(8,e.p,mul(f.f,f.vs||0),.07,15,0,LZ[f.lv],16);fx.light(e.p,mul(LZ[f.lv],9000),90,.14);sg.fire(.30,true);sh(.30);break;
  case'cblast':{const c=LZ[f.lv];X.boom(e.p,f.S||f.W?.62:1.05,f.mode==='rail'?mul(f.f,(f.vs||0)*.35):Z,{air:1,den:.6,L:.6});fx.p(8,e.p,Z,.07,34,.6,c,7);fx.p(8,e.p,Z,.20,60,.4,c,.8);fx.shock(e.p,170,.45,1.3);fx.light(e.p,mul(c,24000),200,.18);for(let i=0;i<60;i++){const d=norm(sph());fx.p(0,mad(e.p,d,8),mul(d,120+R()*200),.35+R()*.5,.13,0,c,40)}sh(clamp(.8-far/700,.25,.7));this.fl=Math.max(this.fl,.03);break}
  case'piece':{const q=e.q;fx.piece({p:e.p,q:q.q,mesh:q.mesh,sc:q.sc,tint:q.tint,o:e.o,why:e.why,yaw:e.o.yaw,ang:e.o.ang},{p:J,v:f.vs,f:f.f});break}
  case'crash':sh(.9);sg.fire(.2,true);break;case'burst':sh(.7);fx.shock(e.p,70,.35,.9);sg.fire(.3,true);break;case'ramwall':sh(clamp(1.1-far/500,.2,.9));break;
  case'chase':fx.strip([e.p,e.q],()=>.28,MAG,()=>5,21,.3);if(R()<.5)fx.sparks(e.q,4,mul(f.f,-1),60,HOT,40);break;
  case'allyjoin':fx.light(e.p,[2600,7000,12000],110,.3);fx.shock(e.p,60,.4,.9);for(let i=0;i<40;i++)fx.p(0,e.p,add(mul(f.f,(f.vs||0)*.9),mul(sph(),60)),.4+R()*.4,.09,0,[.35,.8,1],40);break;
  case'allydown':X.boom(e.p,.8,mul(f.f,(f.vs||0)*.5),{air:1});break;
  case'tink':fx.sparks(e.p,4,norm(sub(J,e.p)),90,[1,.7,.4],40);break;
  case'deflect':fx.p(8,e.p,Z,.08,9,.4,[.6,1,1],16);fx.sparks(e.p,16,f.f,120,[.5,.95,1],60);fx.light(e.p,[1200,3200,3600],60,.12);sh(.25);break;
  case'tempo':if(e.B)for(const p of e.B){fx.sparks(p,8,f.f,70,[.7,.9,1],40);fx.p(8,p,Z,.18,5,.3,[.7,.9,1],12)}break;
  case'graze':fx.sparks(e.p,3,mul(f.f,-1),60,MAG,30);break;
  case'roll':sg.lag=Math.min(3,(sg.lag||0)+1);break;
  case'ring':{const c=e.n>1?[1,.45,.05]:[.15,.55,1];for(let i=0;i<34;i++){const a=R()*6.283,o=add(mul(f.rt,Math.cos(a)*9),mul(f.up,Math.sin(a)*9));fx.p(0,add(J,o),add(mul(f.f,(f.vs||0)*.9),mul(o,1.6)),.4+R()*.4,.09,0,c,34)}fx.light(J,mul(c,6000),60,.25);sg.fire(e.n>1?.30:.18,true);break}
  case'item':{const c=IT[e.k];for(let i=0;i<70;i++){const a=R()*6.283,o=add(mul(f.rt,Math.cos(a)*8),mul(f.up,Math.sin(a)*8));fx.p(0,add(J,o),add(mul(f.f,(f.vs||0)*(.8+R()*.3)),mul(o,R()*3)),.5+R()*.5,.10,0,c,40)}fx.light(J,mul(c,11000),90,.35);fx.shock(J,60,.4,.8);sg.fire(.24,true);break}
  case'mshot':{// 放り出す: 白いガスと小さな反動
   const v=mul(f.f,f.vs||0);for(let i=0;i<4;i++)fx.p(7,e.p,add(v,add(mul(f.up,-10-R()*12),mul(sph(),8))),.4+R()*.3,1.2,3.2,[.92,.94,.97],.35);fx.light(e.p,[1600,1500,1300],34,.08);sg.lag=Math.min(3,(sg.lag||0)+.22);cam.sh=Math.min(.6,(cam.sh||0)+.05);break}
  case'mign':{// 点火: 後ろへ噴く炎と丸い煙
   const d=norm(e.v),b=mad(e.p,d,-3);fx.p(8,b,e.v,.05,7,.5,[1,.80,.5],24);fx.p(8,b,e.v,.14,13,.4,HOT,3);for(let i=0;i<9;i++)fx.p(3,b,add(mul(e.v,.55),add(mul(d,-30-R()*40),mul(sph(),14))),.8+R()*.8,1.6+R()*1.4,3.2,GUNK,.34);for(let i=0;i<8;i++)fx.p(20,b,add(mul(e.v,.7),add(mul(d,-60*R()),mul(sph(),40))),.3+R()*.5,.07,0,[1,1,1],60);fx.light(b,[9000,4200,1300],80,.16);sg.lag=Math.min(3.2,(sg.lag||0)+.26);cam.sh=Math.min(.75,(cam.sh||0)+.09);break}
  case'mhit':{// 着弾: 火の玉・黒煙・飛び散る破片・遅れて続く小さな爆発
   const k=e.z>25?1.12:e.z<15?.52:.74,v=f.mode==='rail'?mul(f.f,(f.vs||0)*.35):Z;X.boom(e.p,k*(e.boss?1:.6+.4*sat((far-90)/200)),v,{air:1,few:e.z<25,c:[.10,.09,.085],den:.55,L:e.boss?.55:.45});fx.p(8,e.p,v,.05,16*k,.5,[1,.92,.78],46);for(let i=0;i<20*k;i++){const d=norm(add(sph(),[0,.2,0]));fx.p(20,e.p,add(v,mul(d,90+R()*220)),.5+R()*.9,.10+R()*.08,0,[1,1,1],80)}
   for(let i=0;i<(e.z>25?3:e.boss?2:1);i++)X.at(.07+R()*.20,()=>X.boom(add(mad(e.p,v,.12),mul(sph(),13*k)),k*(.38+R()*.2),v,{few:1,air:1,den:.5,L:.5}));cam.sh=Math.min(1.0,(cam.sh||0)+clamp(.34*k-far/2600,.05,.34));break}
  case'clutch':this.fl=Math.max(this.fl,.05);fx.shock(J,130,.5,1.5);fx.light(J,[2600,9000,11000],110,.35);sg.fire(.5,true);for(let i=0;i<60;i++){const d=norm(sph());fx.p(0,mad(J,d,6),add(mul(f.f,(f.vs||0)*.8),mul(d,70+R()*130)),.4+R()*.4,.09,0,[.35,.92,1],44)}break;
  case'clash':this.fl=Math.max(this.fl,.10);fx.shock(f.beam?.e||J,200,.5,1.6);sh(1.0);break;
  case'clwin':sg.fire(1.0);fx.shock(e.p,340,.7,1.8);this.fl=Math.max(this.fl,.20);sh(1.4);for(let i=0;i<5;i++)X.at(.02+i*.10,()=>X.boom(add(e.p,mul(sph(),18)),.34+R()*.36,f.S?mul(f.f,f.vs*.4):Z,{air:1,den:.4,L:.5}));for(let i=0;i<150;i++){const d=norm(sph());fx.p(0,e.p,mul(d,120+R()*260),.5+R()*.8,.16,0,R()<.6?BC:HOT,50)}break;
  case'cllose':sh(.9);break;case'ram':sh(.6);break;
  case'loop':sg.fire(.42,true);fx.shock(J,50,.35,.8);break;case'loopend':sg.fire(.35,true);sh(.25);break;
  case'lzon':sh(.35);break;case'lzfire':sg.fire(.34,true);fx.shock(e.p,170,.45,1.5);this.fl=Math.max(this.fl,.05);sg.lag=Math.min(3.4,(sg.lag||0)+2.6);sh(1.2);break;
  case'wipe':fx.light(e.p,[9000,5400,1300],160,.3);break;
  case'hit':{const bk=norm(sub(J,e.p)),hc=LZ[f.lv],zf=clamp(far/130,.7,2.4);fx.sparks(e.p,e.big?18:7,bk,130,[1,.62,.26],60);fx.p(8,e.p,Z,.05,e.big?9:4.2,.3,[1,.6,.28],e.big?6:e.boss?2.6:4.5);if(!e.big&&(this.im||(this.im=[])).length<10)this.im.push({p:e.p.slice(),v:mul(f.f,f.vs||0),t:0,z:zf,c:hc,D:[0,1,2,3,4].map(()=>{const o=sph();return[norm(add(o,mul(bk,.75))),.55+R()*.9]})});if(e.big)X.boom(e.p,.40,Z,{few:1,air:1,den:.5,L:.5});if(e.e&&R()<(e.big?1:.28)&&['sac','plate','brow'].includes(e.k)){const s=e.k==='brow'?.06:.035;this.cr.scar.push({p:add(e.e.o,[S()*s*.8,S()*s*.5,S()*s]),r:.010+R()*.012,h:1});if(this.cr.scar.length>39)this.cr.scar.shift()}break}
  case'kill':{const k=e.k;if(k==='bullet'){fx.p(8,e.p,Z,.10,9,.5,MAG,8);for(let i=0;i<14;i++)fx.p(0,e.p,mul(sph(),70),.35+R()*.3,.07,0,MAG,30);fx.light(e.p,[3000,300,1400],50,.12);break}
   if(k==='mine'){X.boom(e.p,.46+.24*sat((far-90)/200),Z,{c:[.10,.09,.085],den:.6,L:.45});fx.frag({p:e.p,mesh:PM.mine,sc:3.6,tint:1,o:{kind:'mine'},why:2,q:[0,0,0,1]},{p:J});sh(clamp(.5-far/700,0,.4));break}if(k==='rock'){fx.dust(e.p,2.4,[.42,.31,.22],16);fx.sparks(e.p,12,[0,1,0],90,HOT,40);for(let i=0;i<5;i++)fx.frag({p:add(e.p,mul(sph(),5)),mesh:PM.rock,sc:9.5,tint:1,o:{kind:'rubble'},why:2,q:[0,0,0,1]},{p:J});sh(clamp(.6-far/600,0,.45));break}
   const hd=N?HUSK[k]||e.hd||0:0,go=()=>{
   const v=mul(e.v||Z,.5),z={ray:.62,oya:2,fighter:.95,yago:.8,kurage:.72,core:.74,throat:2,sac:1.5,plate:1.35,brow:2}[k]||.7;{const sm=['ray','fighter','yago','kurage'].includes(k),nz=sm?.62+.38*sat((far-90)/200):1;X.boom(e.p,z*nz,v,k==='kurage'?{c:[.17,.13,.11],den:.6,L:.5}:k==='core'?{few:1,air:1,den:.5,L:.55}:sm?{den:.55,L:.42}:{})}if(k==='yago')fx.dust(e.p,1.6,[.42,.31,.22],8);if(k==='oya')for(let i=0;i<9;i++)X.at(.1+i*.13+R()*.05,()=>X.boom(add(mad(e.p,v,.1+i*.13),[S()*46,S()*9,S()*30]),.6+R()*.8,v,{air:1}));if(z>1){for(let i=0;i<(z>1.4?7:3);i++)X.at(.08+R()*.55,()=>X.boom(add(f.W&&e.e.o?f.wp(e.e.o):e.p,mul(sph(),16*z)),.35+R()*.4,v,{few:1,air:1}));sh(clamp(1.4-far/900,.35,1.1));this.fl=Math.max(this.fl,.05*z)}};if(hd){if(e.e&&!e.e.own)this.hk.push({husk:e.e,t:0,d:hd});fx.p(8,e.p,Z,hd+.02,(e.e?.rad||6)*1.5,.2,[1,.86,.7],3);X.at(hd,go)}else go();break}
  case'mass':{const c=LZ[f.lv];fx.shock(e.p,90+e.n*9,.4,1.1);fx.light(e.p,mul(c,9000+e.n*900),150,.14);this.fl=Math.max(this.fl,.02+e.n*.003);sh(.3+e.n*.03);break}
  case'volley':if(e.bo){sg.fire(Math.min(1.3,.45+e.n*.05));this.fl=Math.max(this.fl,.04)}break;
  case'dmg':sh(1.1);this.fl=Math.max(this.fl,.12);fx.sparks(J,40,[0,1,0],70,[1,.55,.2],80);X.boom(mad(J,f.f,3),.34,mul(f.f,f.vs),{few:1,air:1});break;
  case'beam':sh(1.2);this.fl=.16;break;
  case'blow':if(f.S||f.W)this.edge(f,X,e.p,1,f.S?.30:.62*e.k+.12);else X.boom(e.p,e.k,f.S?mul(f.f,f.vs*.35):Z,{few:e.k<1});sh(clamp(.9-far/900,.2,.8));if(f.W&&e.o){this.cr.scar.push({p:e.o,r:.03+R()*.03,h:1});if(this.cr.scar.length>39)this.cr.scar.shift()}break;
  case'stun':if(f.S||f.W){this.edge(f,X,e.p,5,f.S?.32:.5,.28);fx.shock(e.p,f.S?90:190,.5,1.4);fx.light(e.p,mul(HOT,16000),180,.22)}else X.boom(e.p,1.2,f.S?mul(f.f,f.vs*.4):Z,{den:.45,L:.5});sh(.8);break;
  case'bossdie':if(f.S||f.W){const P=f.S?f.S.node.filter((_,i)=>i%4===1).map(q=>q.p):[-.42,-.24,-.05,.14,.32].map(z=>f.wp([0,z>.25?.05:-.10,z]));P.forEach((p,i)=>X.at(i*.17,()=>this.edge(f,X,p,3,f.S?.34:.62,.3)));fx.shock(e.p,f.S?150:330,.8,1.8);fx.light(e.p,mul(HOT,30000),300,.35)}else X.boom(e.p,2,f.S?mul(f.f,f.vs*.4):Z);this.fl=.35;sh(1.3);break;
  case'breach':{const k=e.k||1,q=[e.p[0],.3,e.p[2]],rk=Math.sqrt(k),W1=[.66,.86,1.04],W2=[.74,.92,1.06];
   // 太い水柱 → 立ち上がる水煙 → しずくの雨 → 泡
   for(let i=0;i<20*k;i++){const a=R()*6.283,r=(.25+.75*Math.sqrt(R()))*88*rk,h=(42+R()*46)*rk*(1-r/(210*rk));fx.p(10,[q[0]+Math.cos(a)*r,.3,q[2]+Math.sin(a)*r],Z,1.2+h*.010,24+R()*24,0,[h,0,0],.95)}
   for(let i=0;i<64*k;i++){const a=R()*6.283,o=R(),r=(58+R()*62)*rk,u=(40+R()*84)*rk*(1-o*.45),d=22+o*70;fx.p(4,[q[0]+Math.cos(a)*r,3+R()*10,q[2]+Math.sin(a)*r],[Math.cos(a)*d,u,Math.sin(a)*d],1.0+R()*1.1,7+R()*9,1.5,R()<.5?W1:W2,.15+R()*.11)}
   for(let i=0;i<44*k;i++){const a=R()*6.283,r=(64+R()*64)*rk,d=26+R()*52;fx.p(7,[q[0]+Math.cos(a)*r,4+R()*20,q[2]+Math.sin(a)*r],[Math.cos(a)*d,6+R()*20,Math.sin(a)*d],1.5+R()*1.5,12+R()*14,1.6,W2,.06+R()*.05)}
   for(let i=0;i<420*k;i++){const a=R()*6.283,r=(25+R()*70)*rk,d=20+R()*75;fx.p(0,[q[0]+Math.cos(a)*r,3,q[2]+Math.sin(a)*r],[Math.cos(a)*d,(70+R()*130)*rk,Math.sin(a)*d],1.6+R()*2,.16+R()*.30,0,[.62,.76,.88],1.7)}
   for(let i=0;i<18*k;i++){const a=R()*6.283,r=R()*130*rk;fx.p(11,[q[0]+Math.cos(a)*r,.3,q[2]+Math.sin(a)*r],Z,5+R()*2.5,28+R()*32,1.5,[1,1,1],1)}fx.shock([q[0],20,q[2]],320,.9,1.1);sh(1.1);break}
  case'dead':X.boom(J,1.5,mul(f.f,f.vs*.2));sh(1.6);this.fl=.4;break}if(N){const v=this.fl;this.fl=sc.white(fl0,v)}}
 // カメラを押す向きと強さ(回転の揺れの代わり)。撃たれた時は来た向きから、撃った時は後ろへ
 kick(e,f,sc){const b=mul(f.f,-1);switch(e.t){case'dmg':e.p&&dist(e.p,f.p)>3?sc.from(e.p,f.p,1.5,1e4):sc.push(f.up,-1.3);break;case'lzfire':sc.push(b,1.7);break;case'cshot':sc.push(b,.55);break;case'laser':if(e.g)sc.push(b,.22);break;case'mhit':sc.from(e.p,f.p,.32,420);break;case'cblast':sc.from(e.p,f.p,.7,520);break;case'kill':{const z=HUSK[e.k]||0;if(z>.06)sc.from(e.p,f.p,1.1,700);break}case'mass':sc.push(b,.3+e.n*.05);break;case'clwin':sc.push(f.f,1.8);break;case'burst':case'deflect':sc.push(b,.35);break;case'bossdie':sc.from(e.p,f.p,2,2000);break}}
}
