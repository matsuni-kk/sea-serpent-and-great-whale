// 中ボス「海蛇」の動き。fight.js から serpentIn / serpent / serpentOut を呼ぶ。座標は自機から見た [前方x, 左右l, 上下v](m)
// 2つの動かし方を行き来する。どちらへ移る時も、今の体の点と勢いをそのまま引き継ぐ
//  跡=頭の通った跡を胴がたどる(泳ぐ・飛び出す・突っ込む・潜る)   形=首と尾の2本の鎖(鎌首・溜め・噛みつき・吐く・ひるむ・倒れる)
// 力は首の付け根から出て、頭と尾の先へ遅れて届く。当たりも絵も同じ節 S.node を使う
// 行動: in=谷底の森を割って飛び出し、鎌首をもたげて吠え、身をひるがえして前へ出る body=前を泳ぎ、縮んでから腹の炉で撃つ。ときどき大きな輪を描く
//  away=身を縮めて谷底へ潜る face=目の前に立ち上がる。fan=首を引いて打ち出す chg=3段でのけぞる beam=首を突き出して吐く ram=巻いて縮み、全身で突っ込む die=空へ反り、力が抜けて谷底へ落ちる
import{at}from'./course.js';import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,cross,norm,len,dist,qrot,qaxis,rng}from'./math.js';import{SER,TP}from'./fight.js';import{Springs,Past,Limb,blow,mixP,spread}from'./motion.js';
const BEND=16,FL=85,RAD=Math.PI/180; // 跡の折れがほぐれる速さ / 胴が跡を流れる速さ m/s
const soft=(x,m)=>m*Math.tanh(x/m);
// 重さのある追従: 狙いが飛んでも、位置・速さ・加速度が続く
const foll=(o,k,g,w,dt,z=1,f=0,L=10)=>{o[k]??=0;const V=o.v_,A=o.a_,a=w*w*(g-o[k])-2*z*w*(V[k]||0)+f;A[k]=damp(A[k]||0,a,L,dt);V[k]=(V[k]||0)+A[k]*dt;return o[k]+=V[k]*dt};
// 通る点と時刻を結ぶ、加速度まで続く曲線。始めと終わりの速さを渡す
function path_(T,P,v0,v1){const n=T.length,m=P.map(()=>[0,0,0]);for(let k=0;k<3;k++){const c=[],d=[];c[0]=0;d[0]=v0[k];for(let i=1;i<n-1;i++){const a=1/(T[i]-T[i-1]),b=1/(T[i+1]-T[i]),r=3*((P[i][k]-P[i-1][k])*a*a+(P[i+1][k]-P[i][k])*b*b),q=2*(a+b)-a*c[i-1];c[i]=b/q;d[i]=(r-a*d[i-1])/q}m[n-1][k]=v1[k];for(let i=n-2;i>=0;i--)m[i][k]=d[i]-c[i]*m[i+1][k]}
 return t=>{let i=0;while(i<n-2&&t>T[i+1])i++;const h=T[i+1]-T[i],u=(t-T[i])/h,o=[[],[],[]];for(let k=0;k<3;k++){const a=P[i][k],b=P[i+1][k],p=m[i][k]*h,q=m[i+1][k]*h,c3=2*a-2*b+p+q,c2=3*b-3*a-2*p-q;o[0][k]=((c3*u+c2)*u+p)*u+a;o[1][k]=((3*c3*u+2*c2)*u+p)/h;o[2][k]=(6*c3*u+2*c2)/h/h}return o}}

// ==== 形 ====
// 角度は度。front=首の付け根→中→頭の仰角(90で真上、90を超えると後ろへ反り、0で自機の方) bend=その横曲げ  tail=付け根から尾の先まで5か所の仰角 sway=その向き(0で奥、90で右、-90で左) wave=尾へ送る波の深さ
const I={front:0,bend:3,tail:6,sway:11,wave:16},NP=17,ROOT=10,M=28;
const shape=(o,b=new Array(NP).fill(0))=>{const a=b.slice();for(const k in o){const v=o[k];if(v.length)v.forEach((x,i)=>a[I[k]+i]=x);else a[I[k]]=v}return a};
export const POSE=(()=>{const HOVER=shape({front:[158,92,-4],bend:[-24,20,4],tail:[-8,4,34,30,-22],sway:[-66,-22,44,104,156],wave:9});return{HOVER,
 COIL:shape({front:[180,116,-34],bend:[-34,28,2],tail:[2,-14,26,44,24],sway:[-84,-40,34,112,176],wave:5},HOVER), // 首をS字に畳んで引く
 SPIT:shape({front:[114,58,-12],bend:[-6,8,0],tail:[-18,10,48,20,-46],sway:[-50,-14,40,90,124],wave:12},HOVER), // 打ち出す
 RISE:shape({front:[96,92,60],bend:[0,0,0],tail:[-90,-90,-88,-80,-70],sway:[0,0,0,10,20],wave:0}),
 ROAR:shape({front:[122,94,28],bend:[-14,14,0],tail:[-34,-16,26,54,40],sway:[-50,-34,30,96,150],wave:5},HOVER), // 高く立って吠える
 CHG1:shape({front:[162,98,-6],bend:[34,-22,-6],tail:[-4,-6,36,44,4],sway:[-90,-30,50,124,190],wave:6},HOVER),
 CHG2:shape({front:[164,104,4],bend:[-46,32,8],tail:[4,-10,30,52,26],sway:[-60,-50,26,112,196],wave:5},HOVER),
 CHG3:shape({front:[158,120,14],bend:[-8,8,0],tail:[10,-18,20,60,64],sway:[-80,-62,16,112,204],wave:3},HOVER), // 一番後ろまで反る
 SPEW:shape({front:[112,48,-8],bend:[-6,6,0],tail:[-20,8,44,64,96],sway:[-40,-12,24,46,64],wave:16},HOVER), // 首を伸ばし切って吐く
 JOLT:shape({front:[146,132,64],bend:[12,34,20],tail:[-24,14,60,20,-50],sway:[-54,0,60,110,150],wave:20},HOVER),
 LIMP:shape({front:[154,72,-30],bend:[-8,16,26],tail:[-20,-16,6,4,-34],sway:[-60,-30,24,70,110],wave:7},HOVER), // 首が折れて垂れる
 SPRING:shape({front:[188,112,-54],bend:[-52,46,2],tail:[18,-28,10,42,-30],sway:[-110,-24,80,180,262],wave:2},HOVER), // 全身を巻いて縮む
 ARCH:shape({front:[112,142,168],bend:[0,14,10],tail:[-34,14,70,60,10],sway:[-50,-6,46,94,134],wave:26},HOVER),
 HANG:shape({front:[116,72,-66],bend:[6,20,30],tail:[-44,-30,-10,-6,-50],sway:[-60,-34,8,46,86],wave:6},HOVER),
 FALL:shape({front:[40,-28,-78],bend:[14,24,20],tail:[-40,-24,-10,-30,-60],sway:[-50,-30,0,30,60],wave:4},HOVER)}})();
const dF=(e,a)=>[-Math.cos(e)*Math.cos(a),Math.cos(e)*Math.sin(a),Math.sin(e)],dT=(e,a)=>[Math.cos(e)*Math.cos(a),Math.cos(e)*Math.sin(a),Math.sin(e)];
const FD=.013,TD=.030; // 1節ごとの遅れ[秒] 首側・尾側
const at3=(H,d,b,u)=>spread([H.at(d,b),H.at(d,b+1),H.at(d,b+2)],u)*RAD,at5=(H,d,b,u)=>spread([0,1,2,3,4].map(k=>H.at(d,b+k)),u)*RAD;
// 付け根から頭までの向きと長さ。待機の形で頭が狙いの場所へ来るように、付け根の行き先を決める
const reach=(A,m)=>{let o=[0,0,0];for(let i=0;i<ROOT;i++){const u=(i+.5)/ROOT;o=mad(o,dF(spread(A.slice(0,3),u)*RAD,m*spread(A.slice(3,6),u)*RAD),SER.SEG)}return o};
class Neck{
 constructor(){this.S=new Springs(NP,12,.62);this.fr=new Limb(ROOT,SER.SEG);this.tl=new Limb(M-ROOT,SER.SEG);this.on=false;this.m=1;this.t=0}
 // 今の体の点(頭から尾へ、節の間隔ごと)から始める
 start(P,v,A,sd,hv){this.H=new Past(1);this.S.set(A);this.fr.from(P.slice(0,ROOT+1).reverse());this.tl.from(P.slice(ROOT));this.r=P[ROOT].slice();this.rv=v.slice();this.on=true;this.V=null;this.mt=0;this.m=sd;this.P=P;this.r0=undefined;this.h=P[0].slice();this.hv=hv.slice()}
 // o={A:形, to:付け根の行き先, rw:付け根の速さ, sw:形の速さ, sz:粘り, sd:左右の向き, sh:震え}
 step(o,dt){this.t+=dt;this.mt+=dt;const t=this.t,A=o.A.slice();
  // 息と、休む間のゆっくりした揺れ。周期をずらし、同じ形に戻らないようにする
  A[1]+=2.4*Math.sin(t*1.7);A[2]-=3*Math.sin(t*1.7-.8);A[4]+=6*Math.sin(t*.83);A[5]-=7*Math.sin(t*.83-.7);if(o.sh)A[2]+=o.sh*Math.sin(t*47);
  const x=this.S.step(A,dt,o.sw||10,o.sz||.6);this.m=damp(this.m,o.sd,1.7,dt);this.H.add(x,dt);const H=this.H,m=this.m;
  const k=o.rw||2.6,z=o.rz||.8,q=1+2*dt*z*k+dt*dt*k*k;let a=mul(sub(o.to,this.r),k*k*dt);const L=len(a),mx=(o.ra||900)*dt;if(L>mx)a=mul(a,mx/L);if(o.f)a=mad(a,o.f,dt);this.rv=mul(add(this.rv,a),1/q);this.r=mad(this.r,this.rv,dt);
  const af=[],al=[],nT=M-ROOT,ease=smooth(0,.7,this.mt);for(let i=0;i<ROOT;i++){const d=i*FD,u=(i+.5)/ROOT;af.push(dF(at3(H,d,0,u),m*at3(H,d,3,u)))}
  for(let i=0;i<nT;i++){const d=i*TD,u=(i+.5)/nT,w=H.at(d,16)*RAD*smooth(0,.35,u);al.push(dT(at5(H,d,6,u)+w*Math.sin(t*2.6-i*.52),m*at5(H,d,11,u)+w*1.5*Math.sin(t*1.9-i*.40+1)))}
  {const e=(o.min??54)-this.r0;if(e>0&&this.r0!==undefined){const j=Math.min(1,16*dt);this.r[0]+=e*j;if(this.rv[0]<0)this.rv[0]*=1-j}}
  const F=this.fr.step(this.r,af,dt,i=>lerp(5,(o.fk||30)*(1-.03*i),ease),o.fz||.62,.4);
  if(this.mt<1){const w=4.2,q=1+2*dt*w+dt*dt*w*w;this.hv=mul(add(this.hv,mul(sub(o.g,this.h),w*w*dt)),1/q);this.h=mad(this.h,this.hv,dt);const e=mul(sub(this.h,F[ROOT]),1-smooth(.45,1,this.mt)),r0=this.r;for(let i=0;i<=ROOT;i++)F[i]=add(F[i],e);this.r=F[0].slice();this.rv=add(this.rv,mul(e,Math.min(8,.5/dt)*dt))}
  const T=this.tl.step(this.r,al,dt,i=>lerp(2.2,lerp(11,5.2,i/nT),ease),.46,1);const P=[...F.slice(1).reverse(),...T],k1=1-Math.exp(-30*dt);this.V=P.map((p,i)=>{const v=mul(sub(p,this.P[i]),1/Math.max(dt,1e-4)),o=this.V?.[i];return o?add(o,mul(sub(v,o),k1)):v});this.P=P;this.r0=this.P[0][0];return this.P}}

// ==== 道と頭 ====
// 決まった時間で通り抜ける動き。始めは今の速さと加速度をそのまま引き継ぐ
const go_=(S,T,K,v1)=>{const p=S.hp.slice();S.mv={t:0,T,p,v:S.hv.slice(),a:S.ha.slice(),f:path_([0,...K.map(k=>k[0])],[p,...K.map(k=>k.slice(1))],S.hv,v1)}};
// 折り返し: 半径Rの半円。t0=入る時刻 x=入る所 d=入る側 sg=1で前へ向いて入り手前へ返る(-1は逆) v=高さ
const loop_=(f,t0,x,d,v,sg=1,l0=d*31,R=44,T=.95)=>{way(f,x,0,0);const A=31,up=Math.sqrt(Math.max(900,4*R*R-(2*A*Math.max(.4,f.kw_))**2))*.8,o=[];for(let j=0;j<=4;j++){const a=j*Math.PI/4;o.push([t0+T*j/4,x+sg*R*Math.sin(a)+FL*T*j/4,l0+d*A*(Math.cos(a)-1),v+up*(1-Math.cos(a))/2])}return o};
// ボス用のなめらかな道。元の道は16mごとの直線つなぎで、そのまま使うと体が折れて進む
export function way(f,x,l,v){let T=f.wy_;const S0=13200,H=12;if(!T){T=f.wy_=[];for(let s=S0;s<23600;s+=H){const p=f.P(s),a=at(f.C.main,clamp(s,0,f.end));T.push([p[0],p[1],p[2],-a.hz,a.hx,Math.min(1,(a.w*.80-8)/64)])}}const g=clamp((f.s+x-S0)/H,1,T.length-3.01),i=g|0,t=g-i,t2=t*t,t3=t2*t,w=[(1-3*t+3*t2-t3)/6,(4-6*t2+3*t3)/6,(1+3*t+3*t2-3*t3)/6,t3/6],o=[0,0,0,0,0,0];for(let j=0;j<4;j++){const q=T[i-1+j];for(let k=0;k<6;k++)o[k]+=q[k]*w[j]}f.kw_=o[5];const L=l*o[5];return[o[0]+o[3]*L,o[1]+v,o[2]+o[4]*L]}
// 頭を動かす(跡の時)。決まった動きの間はその曲線、それ以外は狙いへ重く寄る
function head_(S,dt,g,w){const M=S.mv,p=S.hp,v=S.hv,a=S.ha,F=S.kf;for(let k=0;k<3;k++)F[k]=damp(F[k],0,9,dt);
 if(M){M.t+=dt;const t=Math.min(M.t,M.T),[q,qv,qa]=M.f(t),B=.45,u=sat(t/B),e=u*u*u*(u*(6*u-15)+10),e1=u<1?30*u*u*(u-1)*(u-1)/B:0,e2=u<1?60*u*(2*u*u-3*u+1)/B/B:0;for(let k=0;k<3;k++){const c=M.p[k]+M.v[k]*t+M.a[k]*t*t/2,cv=M.v[k]+M.a[k]*t,d=q[k]-c,d1=qv[k]-cv,d2=qa[k]-M.a[k];p[k]=c+d*e;v[k]=cv+d1*e+d*e1;a[k]=M.a[k]+d2*e+2*d1*e1+d*e2}if(M.t>=M.T){for(let k=0;k<3;k++)p[k]+=v[k]*(M.t-M.T);S.mv=null}}
 else for(let k=0;k<3;k++){a[k]=damp(a[k],w[k]*w[k]*(g[k]-p[k])-2*(w[3]||1)*w[k]*v[k]+F[k],w[4]||12,dt);v[k]+=a[k]*dt;p[k]+=v[k]*dt}S.hs=p[0]}
// 次に向かう先を自分で選ぶ。左右を渡り、間の長さも行き先も毎回違う
const roam=(S,dt,x,lo,hi,y0,y1,t0,t1)=>{const r=S.rr;if((S.gt-=dt)<=0){S.gs=-(S.gs||1);S.gt=lerp(t0,t1,r());S.gl=[x+(r()-.5)*16,S.gs*lerp(lo,hi,r()),lerp(y0,y1,r())]}return S.gl};
// 鎖の点から跡を作り直す。うねりは0から始め、点の間は曲線で埋める
function retrace(S,P,V){const o=[];for(let i=P.length-1;i>0;i--){const a=P[Math.min(P.length-1,i+1)],b=P[i],c=P[i-1],d=P[Math.max(0,i-2)];for(let j=0;j<3;j++){const t=j/3,q=[0,1,2].map(k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k]))));o.push([q[0],q[1],q[2],S.ph,0,0,1,V?add(mul(V[i],1-t),mul(V[i-1],t)):null])}}S.tr=o;S.U=0;S.u=0;S.amp=0;S.v_.amp=0}
export function serpentIn(f){const S=f.S={act:'in',t:0,T:0,hs:190,open:0,node:[],took:0,charge:0,beamN:0,die:0,pt:[0,0,0,0],lw:0,lx:0,ly:0,sx:1,amp:0,v_:{},a_:{}};S.core=[];for(let i=0;i<SER.cores;i++)S.core.push(f.unit('core',{own:S,hp:17,n:i+2,on:false,rad:6}));S.throat=f.unit('throat',{own:S,hp:440,on:false,rad:10});f.emit('boss',{k:'serpent'});
 S.rr=rng((f.s*8|0)+(f.play*60|0));S.sd=S.rr()<.5?-1:1;S.neck=new Neck();S.hp=[196,-S.sd*34,-104];S.hv=[0,0,150];S.ha=[0,0,0];S.kf=[0,0,0];S.U=0;S.u=0;S.ph=0;S.lf=0;S.gl=[268,18,14];S.gt=0;S.sq=[];S.tr=[];for(let d=360;d>0;d-=4)S.tr.push([196,-S.sd*34,-104-d,0,0,0,1]);
 go_(S,1.05,[[.62,182,-S.sd*30,-8],[1.05,160,-S.sd*22,40]],[-60,S.sd*16,60])}
export function serpentOut(f){for(const c of f.S.core)c.gone=1;f.S.throat.gone=1;f.S=null;f.serpDone=true;f.emit('bossout',{})}

// ==== 1コマ ====
export function serpent(f,dt){const S=f.S,B=S.neck,Q=POSE;S.t+=dt;S.T+=dt;const live=S.core.filter(c=>c.hp>0).length,F=S.kf,th=S.throat;
 let g=S.gl,w=[1.1,1.5,1.2],amp=1,sx=1,u=S.back?FL:-FL,lw=0,dash=0,rg=0,mo=.05+.04*Math.sin(S.T*1.1)+.03*Math.sin(S.T*.47+1),mw=5.5,mz=.8,ml=.055,br=.8,C=null,look=null;const MT=S.mv?S.mv.t:0;
 if(S.act==='in'){u=0;amp=0;rg=1;// 谷底から飛び出す(〜1.05) → 鎌首をもたげて吠える(〜2.5) → 身をひるがえして前へ(〜4.2)
  mo=S.t<1.1?-.05:1.15*smooth(1.2,1.5,S.t)*smooth(2.75,2.4,S.t);if(S.t>1.28&&!S.ry){S.ry=1;f.emit('bellow',{p:S.node[0].p.slice()})}if(S.t>1.2&&S.t<2.4){mo+=.05*Math.sin(S.T*33);mw=9;mz=.55}
  if(S.t>1.05&&S.t<2.62){const k=smooth(1.0,1.5,S.t),[a,b]=blow(S.t,{at:1.62,w:.42,s:.2,h:.55,r:.4});C={A:mixP(Q.RISE,[k,Q.HOVER],[a*.55,Q.COIL],[b,Q.ROAR]),g:[128-18*b+16*a,-S.sd*16,24+18*b],rw:3,sh:b*1.5};lw=1}
  else if(S.t>=2.62){u=-FL;amp=smooth(3.0,4.2,S.t);if(!S.ot){S.ot=1;S.lv=1;leave(S);const[x,l,v]=S.hp;go_(S,1.75,[[.34,x-20,l+S.sd*18,v+10],[.74,x+16,S.sd*46,v+12],[1.2,216,S.sd*44,26],[1.75,268,S.sd*16,14]],[14,-S.sd*14,-8])}rg=1-smooth(3.0,4.1,S.t)}
  if(S.t>4.3){S.act='body';S.t=0;S.gun=1.2;S.gs=S.sd;S.ring=5.2}}
 else if(S.act==='body'){// 縮んで(深いS字)から伸びる拍で泳ぐ。撃つ直前に縮み、撃つと波が尾へ走る
  g=roam(S,S.mv?0:dt,262,16,36,0,26,1.5,2.8).slice();lw=.5;const k=S.gun;if(!S.mv){const c=smooth(.62,.12,k),p=smooth(1.75,1.62,k)*smooth(1.2,1.5,k);g[0]+=-22*c+20*p;w=[1.1+1.2*Math.max(c,p),1.5,1.35];sx=1.35+.55*c-.45*p}else rg=S.rgn?smooth(.1,.5,MT)*smooth(S.mv.T,S.mv.T-.7,MT):0;
  if(k<.5&&!S.mv)mo=.62*smooth(.5,.15,k);if(S.rgn&&S.mv){mo=1.1*smooth(.8,1.15,MT)*smooth(2.0,1.7,MT);lw=.9;look=f.p}else S.rgn=0;
  if((S.gun-=dt)<=0){const c=S.core.filter(c=>c.hp>0&&c.on),n=Math.min(c.length,2+(S.T>14?1:0)+(S.T>22?1:0));for(let i=0;i<n;i++){const k=c[Math.floor(f.r()*c.length)];f.shoot(k.p,1.9+i*.16,(f.r()-.5)*7,(f.r()-.5)*5)}S.gun=1.75}
  // 大きな輪: 上へ反って自機の前まで戻り、下をくぐって前へ抜ける。胴の輪の中を自機が通る
  if(!S.mv&&(S.ring-=dt)<=0&&S.t<20){S.ring=7.5;S.rgn=1;const[x,l,v]=S.hp,d=l<0?-1:1;go_(S,3.1,[[.62,x-4,l*.7,66],[1.25,170,-d*14,86],[1.8,136,-d*20,30],[2.25,176,-d*8,-36],[3.1,264,d*14,6]],[30,d*6,16])}
  if((live===0||S.t>25)&&!S.rgn){S.act='away';S.t=0;S.broke=live===0;for(const c of S.core)c.on=false;S.rgn=0;const[x,l,v]=S.hp,d=S.hv[1]<0?-1:1;S.sd=d;
   // 身を縮めて伸び上がり、頭から谷底へ潜る。森の下を戻って、自機の目の前に立ち上がる
   go_(S,2.75,[[.42,x+12,l*.8,v+18],[.88,x+52,d*18,v-14],[1.32,x+58,d*24,-88],[1.85,x-10,d*14,-128],[2.32,146,-d*8,-92],[2.75,126,-d*16,28]],[-46,d*4,120])}}
 else if(S.act==='away'){u=lerp(-FL,0,smooth(1.0,1.9,S.t));rg=smooth(.2,.9,S.t);sx=S.t<.45?1.7:.6;mo=S.t<.4?.4*smooth(.1,.3,S.t):-.05;amp=1-smooth(.5,1.4,S.t);if(S.t>2.0){S.act='face';S.t=0;S.back=true;S.mt=0;S.took=0;S.m=undefined}}
 else if(S.act==='face'){
  if(S.t<2.1){// 立ち上がって吠え、構えに入る
   if(S.t<.75){u=0;rg=1;mo=.0;amp=0;S.ry=0}else{if(S.t>1.04&&!S.ry){S.ry=1;f.emit('bellow',{p:S.node[0].p.slice(),k:1})}const[a,b]=blow(S.t,{at:1.16,w:.36,s:.18,h:.45,r:.5});C={A:mixP(Q.HOVER,[a,Q.COIL],[b,Q.ROAR]),g:[112-10*b,-(S.sd||1)*14,20+16*b],rw:3,sh:b*1.4};lw=1;mo=1.12*smooth(.98,1.14,S.t)*smooth(1.95,1.6,S.t);mw=9;mz=.55}S.gl=[98,(S.sd||1)*-13,13];S.gt=1}
  else if(S.m==='ram'){// 突進: 全身を巻いて縮み、狙いを定め、ぴたりと止まってから突っ込む。抜けた後は頭上を越えて前へ戻る
   S.mt+=dt;S.op=true;S.charge=.6;const kw=Math.max(.2,f.kw_||1);if(!S.rw){S.rw=1;S.rb=0;S.lv=0;f.emit('ram',{p:th.p})}
   if(S.mt<1.15){if(S.mt<.75)S.rl=[f.l,f.h];const c=1-(1-sat(S.mt/.8))**2.6;C={A:mixP(Q.HOVER,[c,Q.SPRING]),g:[lerp(150,196,c),S.rl[0]/kw*.55,S.rl[1]*.5+14+16*c],rw:4.2,sh:S.mt>.8?2.2*smooth(.8,1.1,S.mt):0,sw:9};lw=1;mo=S.mt<.25?-.05:lerp(.6,1.12,smooth(.3,1.1,S.mt));mw=7}
   else if(!S.rb){if(!S.lv){S.lv=1;leave(S)}dash=1;sx=.06;amp=0;u=0;mo=1.15;mw=9;if(S.hp[0]<62){mo=S.hp[0]>-60?-.12:.16;mw=26;mz=.5;ml=.012}const tg=Math.max(.02,(S.hp[0]-70)/Math.max(80,-S.hv[0])),k=clamp(3.2/tg,3,9);g=[S.hp[0]+clamp((-485-S.hv[0])*9,-1240,1240)/4+S.hv[0],S.rl[0]/kw,S.rl[1]+2];w=[2,k,k,1,60];
    if(S.sc===undefined)S.sc=Math.sign(S.rl[0]-f.l*.64)||1;
    // 体が全部カメラの後ろへ抜けたら、見えない所で向き直り、頭上を越えて前へ戻る
    if(S.node.length&&S.node.every(q=>q.x<-74)){S.rb=1;dash=0;const d=S.rl[0]>0?-1:1;S.sd=d;S.sc=undefined;S.kw=0;S.hp=[-125,d*20,66];S.hv=[360,0,0];S.ha=[0,0,0];S.u=-FL;S.tr=[];for(let k=360;k>0;k-=4)S.tr.push([-125-k-S.U,d*20,66-k*.03,S.ph-k*.004,S.amp,0,1]);go_(S,2.8,[[.42,30,d*27,60],...loop_(f,.88,206,d,36),[2.8,112,-d*10,12]],[-42,5,0])}}
   else{u=lerp(-FL,FL,smooth(.45,.95,MT));amp=.8}
   if(S.mt>=1.15)for(const[i,q]of S.node.entries())if((q.ds>.5||!S.rb)&&f.phase==='play'&&dist(q.p,f.p)<SER.R*TP(i/(S.node.length-1))+1.8){f.hurt(S.rh?2:1,q.p);S.rh=1;break}
   if(S.mt>2.72&&S.rb){S.m='ret';S.mt=0;S.op=false;S.charge=0;S.rw=0;S.sc=undefined;S.rb=0}}
  else if(S.m==='ret'){S.mt+=dt;S.gl=[98,(S.sd||1)*-13,13];S.gt=1;if(S.mv&&MT<2.66){u=lerp(-FL,FL,smooth(.45,.95,MT));amp=.8;mo=MT<.9?0:.95*smooth(1.3,1.7,MT)*smooth(2.7,2.3,MT);lw=.5*smooth(1.2,2,S.mt)}else{C={A:Q.HOVER,g:[104,(S.sd||1)*-14,19],rw:2.8};lw=1}if(S.mt>2.6){S.m='fan';S.mt=0}}
  else{const st=S.wk>0,ch=S.m==='chg',bm=S.m==='beam',fire=!!(f.beam&&f.beam.el===th&&(f.beam.on||f.beam.cl));lw=1;
   if(st){// ひるみ: 頭が後ろへ跳ね、首が折れて垂れ、2回揺れてから起き上がる
    S.s0??=S.wk;const e=S.s0-S.wk,j=smooth(0,.10,e)*(1-smooth(.26,.62,e)),l=smooth(.24,.66,e)*(1-smooth(S.s0-.75,S.s0-.1,e));C={A:mixP(Q.HOVER,[j,Q.JOLT],[l,Q.LIMP]),g:[106,S.hp[1]*.6,lerp(19,14,l)],rw:1.8,rz:.55,sw:j>.1?17:6.5,sz:.42};if(l>0){C.A[1]+=16*l*Math.exp(-e*.7)*Math.sin(e*4.4);C.A[4]+=26*l*Math.exp(-e*.6)*Math.sin(e*3.3)}lw=1;mo=S.wk>.6?.86+.07*Math.sin(S.T*2.1):.5;mw=3.4;mz=.42;ml=.13;br=2}
   else if(ch){// 溜め: 右へ、左へ、真ん中で一番後ろへと3段で引く。撃つ直前の0.35秒は止まる
    const q=S.charge,s1=smooth(.03,.22,q),s2=smooth(.34,.52,q),s3=smooth(.66,.86,q);C={A:mixP(mixP(mixP(Q.HOVER,[s1,Q.CHG1]),[s2,Q.CHG2]),[s3,Q.CHG3]),g:[100+10*q+8*s3,f.l*.35,19+2*q+8*s3],rw:1.8,sw:6,sh:q<.91?1.3*q:0};mo=.52+.20*smooth(.24,.32,q)+.18*smooth(.50,.58,q)+.20*smooth(.80,.88,q);mw=8;mz=.55;br=1.6}
   else if(bm){// 吐く: 0.17秒で首を突き出し、反動で押し戻されながら耐える
    S.bt=fire?(S.bt||0)+dt:0;const k=fire?smooth(0,.17,S.bt)*(1+.14*Math.exp(-S.bt*5)*Math.sin(S.bt*18)):0;C={A:mixP(Q.CHG3,[k,Q.SPEW]),g:[126-34*k+10*smooth(.2,1.6,S.bt),f.l*.35,26-10*k],rw:fire?5:2,sw:fire?19:6,sz:.5,sh:fire?2.4:0};mo=fire?1.16+.03*Math.sin(S.T*31):1.0;mw=10;mz=.6;look=f.beam?.e&&f.beam.on?f.beam.e:null}
   else{// 弾: 首をS字に畳み、0.16秒で打ち出す。胴の波が遅れて尾へ抜ける
    g=roam(S,dt,102,9,24,14,27,1.5,3.1).slice();S.sq=S.sq.filter(t=>t>S.T-.9);let a=0,b=0;for(const t of S.sq){const[x,y]=blow(S.T-t+1.17,{at:1,w:.30,s:.14,h:.05,r:.34});a=Math.max(a,x);b=Math.max(b,y)}
    C={A:mixP(Q.HOVER,[.82*a*(1-b),Q.COIL],[b,Q.SPIT]),g:[g[0]+12*a-14*b,g[1],g[2]+5*a-3*b],rw:a+b>.05?4:1.9,sw:a+b>.05?17:9};if(a>.15&&b<.2){mo=-.05;mw=9}if(S.T-(S.sf??-9)<.26){mo=.86;mw=17;mz=.55;ml=.02}if(S.T-(S.be??-9)<.55){mo=.62;mw=5}}
   if(!st)S.s0=undefined;const on=!!(f.beam?.on&&f.beam.el===th);if(!on&&S.bn_)S.be=S.T;S.bn_=on;if(st&&!S.st_)B.rv=add(B.rv,[46,(S.hp[1]<0?-1:1)*22,30]);S.st_=st;
   f.maw(S,th,dt,{tf:1.95,tc:4.0,need:75,next:hp=>hp<.75&&S.n%2?'ram':'fan',fan:hp=>{for(let i=0;i<(hp<.4?3:2);i++){S.sq.push(S.T+.50+i*.56);f.Q.push({t:.50+i*.56,f:()=>{if(th.hp>0&&f.S){S.sf=S.T;f.fan(S.head.p,1.7,5,i?22:28,i?8:0)}}})}}})}
  th.on=S.op&&th.hp>0;if(th.hp<=0){S.act='die';S.t=0;S.dn=SER.N-1;f.B=[];f.beam=null;S.mv=null;S.back=true;if(!B.on)enter(f,S,Q.HOVER);B.rv=add(B.rv,[170,0,110]);S.dx=S.hp.slice();f.emit('bossdie',{k:'serpent',p:th.p});f.ts=.3;f.tsT=.9;f.tsD=0}
  else if(f.s>SER.s1){S.act='flee';S.t=0;th.on=false;S.op=false;S.charge=0;f.emit('flee',{});if(B.on)leave(S);C=null;const[x,l,v]=S.hp,d=l<0?1:-1;
   go_(S,3.8,[...loop_(f,.42,x-10,-d,Math.max(v,12)+4,-1,l),[2.1,x+240,l*.3,62],[2.9,x+470,d*14,-70],[3.8,x+800,d*14,-150]],[380,0,-60])}}
 else if(S.act==='flee'){rg=1;mo=.5*smooth(.5,.1,S.t);u=lerp(FL,-FL,smooth(1.3,2,S.t));if(S.t>3.8)serpentOut(f)}
 else if(S.act==='die'){// 空へ反り返って震え、力が抜けて首が折れ、谷底へ落ちる。胴は尾から順に吹き飛ぶ
  S.op=true;S.charge=0;const t=S.t,a=smooth(0,.30,t)*(1-smooth(.72,1.0,t)),h=smooth(.72,1.0,t)*(1-smooth(1.6,2.3,t)),k=smooth(1.6,2.3,t),fall=Math.max(0,t-1.35);C={A:mixP(Q.HOVER,[a,Q.ARCH],[h,Q.HANG],[k,Q.FALL]),g:[S.dx[0]+100*smooth(0,.5,t)-46*smooth(1.3,2.5,t),S.dx[1],S.dx[2]+44*smooth(0,.5,t)-34*fall*fall],rw:t<1?3.4:5,rz:.7,sw:t<.6?22:11,sz:.45,sh:t<.9?7*(1-t/.9):0,fk:t<.8?34:16,k:.25};lw=.25*(1-smooth(.1,.5,t));mo=t<.9?1.2:.72+.10*Math.sin(S.T*2.7);mw=t<.9?8:2.6;mz=.45;ml=.1;br=2.4;
  const n=SER.N-1-Math.floor(t/.085);while(S.dn>n&&S.dn>=0){const q=S.node[S.dn];if(q){q.dead=1;f.emit('blow',{p:q.p,k:.62+f.r()*.35})}S.dn--}if(t>2.65&&!S.fin){S.fin=1;f.emit('blow',{p:S.head.p,k:2.0});f.score+=20000;f.boost=1}if(t>2.9)serpentOut(f)}
 if(!f.S)return;
 // 形で動かす。頭が狙い g へ来るように付け根を置く
 if(C){if(!B.on)enter(f,S,C.A);const R=mad(mul(reach(C.A,B.m),C.k??.76),reach(Q.HOVER,B.m),1-(C.k??.76));C.to=sub(C.g,R);C.sd=S.sd||1;const P=B.step(C,dt),o=S.hp;S.hv=mul(sub(P[0],o),1/Math.max(dt,1e-4));S.hp=P[0].slice();S.ha=[0,0,0];S.hs=S.hp[0]}
 else{if(B.on)leave(S);head_(S,dt,g,w)}
 // 口と花びら: 1枚ずつ遅れて開き、閉じる
 const H_=S.mh||(S.mh=[]);H_.push([S.T,mo]);while(H_.length>90)H_.shift();for(let i=0;i<4;i++){let k=H_.length-1;const T0=S.T-[0,2,1,3][i]*ml;while(k>0&&H_[k][0]>T0)k--;foll(S,'q'+i,H_[k][1],mw,dt,mz,0,40)}S.pt=[S.q0,S.q1,S.q2,S.q3];S.open=S.q0;
 // のど: 息を吸うと奥へ、吐くと前へ
 S.bph=(S.bph||0)+dt*br;foll(S,'th',3.2*Math.sin(S.bph)+(S.m==='chg'&&S.back?-5*S.charge:0)+(S.T-(S.sf??-9)<.2||S.m==='beam'&&f.beam?.on?9:0),6,dt,.7,0,30);
 // 跡を流す。頭が後ろへ下がる時は胴ごと下がる
 S.pr_=damp(S.pr_??1.75,(1.75+.35*Math.sin(S.T*.43)+.25*Math.sin(S.T*.71+2)),4,dt);S.ph+=dt*S.pr_;
 const N=SER.N,D=N*SER.SEG+2,pt=[],L=[0],W=(x,l,v)=>way(f,x,l,v);let n,T0,ds=()=>0,uu=0;
 if(C){S.uu=0;const P=B.P;for(const p of P){const q=W(p[0],p[1],p[2]);if(pt.length)L.push(L[L.length-1]+dist(q,pt[pt.length-1]));pt.push(q)}n=pt.length}
 else{S.u=damp(S.u,u,3.5,dt);uu=S.u+(S.back&&!S.mv?Math.max(0,S.hv[0]):0);S.uu=uu;S.U+=uu*dt;foll(S,'amp',amp,2.6,dt,1,0,8);foll(S,'sx',sx,dash?9:4,dt,1,0,24);S.lf=damp(S.lf,S.back?0:1,2.2,dt);S.rg=damp(S.rg??1,rg,6,dt);
  const hd=[S.hp[0]-S.U,S.hp[1],S.hp[2],S.ph,S.amp,dash,S.rg],tr=S.tr,la=tr[tr.length-1];
  // 形で動いていた勢いは、跡へ移ってもすぐには消えない
  for(const q of tr)if(q[7]){const e=Math.exp(-6*dt);for(let k=0;k<3;k++){q[k]+=q[7][k]*dt;q[7][k]*=e}if(Math.abs(q[7][0])+Math.abs(q[7][1])+Math.abs(q[7][2])<1)q[7]=null}
  // 曲げのこわさ: 鋭い折れは、胴を後ろへ伝わる間にほぐれる
  for(let n=dash?3:2;n--;){const m=tr.length-1,k0=Math.min(.4,(dash?BEND*3:BEND)*dt/2);let A=tr[0];for(let i=1;i<m;i++){const q=tr[i],E=tr[i+1],ax=q[0]-A[0],ay=q[1]-A[1],az=q[2]-A[2],bx=E[0]-q[0],by=E[1]-q[1],bz=E[2]-q[2],da=Math.hypot(ax,ay,az)+.01,db=Math.hypot(bx,by,bz)+.01,w=da/(da+db),tn=1-(ax*bx+ay*by+az*bz)/(da*db),k=(k0+(.45-k0)*smooth(.006,.05,tn))*Math.min(1,(m-i)/4),o=[q[0],q[1],q[2]];for(let j=0;j<3;j++)q[j]+=k*(A[j]+(E[j]-A[j])*w-q[j]);A=o}}
  // 頭から跡をたどり、弧の長さで節を置く。体のうねりは頭で0、後ろほど大きい。q[6]=1の所は持ち上げず、通った跡のまま
  const put=(q,d)=>W(...bend(f,S,q,d));
  let a=0,ne=9;pt.push(put(hd,0));for(let i=tr.length-1;i>=0&&a<D+16;i--){const q=tr[i],e=Math.hypot(q[0]-hd[0],q[1]-hd[1],q[2]-hd[2]);if(i===tr.length-1){if(e<.05)continue;ne=e}let p=put(q,a);const b=dist(p,pt[pt.length-1]);p=put(q,a+b);a+=dist(p,pt[pt.length-1]);pt.push(p);L.push(a)}n=pt.length;
  {const v=[S.hv[0]-uu,S.hv[1],S.hv[2]],l=len(v);if(l>=20){const p=put([hd[0]-v[0]/l,hd[1]-v[1]/l,hd[2]-v[2]/l,hd[3]-S.pr_/l,hd[4],dash,S.rg],1);const a=norm(sub(p,pt[0])),b=mul(sub(pt[1],pt[0]),1/L[1]);T0=norm(add(b,mul(sub(a,b),smooth(20,70,l)*smooth(-.1,.6,dot(a,b)))))}}
  // 置いたばかりの点は、頭から離れるにつれて少しずつ曲線に効かせる
  if(ne<4&&n>4){T0||=mul(sub(pt[1],pt[0]),1/L[1]);const h=L[2],t=L[1]/h,A=pt[0],E=pt[2],m=mul(sub(pt[3],pt[2]),1/(L[3]-L[2])),t2=t*t,t3=t2*t,w=smooth(0,4,ne);for(let k=0;k<3;k++)pt[1][k]=lerp((2*t3-3*t2+1)*A[k]+(t3-2*t2+t)*h*T0[k]+(3*t2-2*t3)*E[k]+(t3-t2)*h*m[k],pt[1][k],w)}
  if(!la||Math.hypot(hd[0]-la[0],hd[1]-la[1],hd[2]-la[2])>=4)tr.push(hd);while(tr.length>30&&pt.length<tr.length-14)tr.shift();ds=j=>tr[Math.max(0,tr.length-1-j)][5]}
 T0||=mul(sub(pt[1],pt[0]),1/L[1]);
 const tn=i=>{if(i===0)return T0;if(i===n-1)return mul(sub(pt[i],pt[i-1]),1/(L[i]-L[i-1]));const h0=L[i]-L[i-1],h1=L[i+1]-L[i],A=mul(sub(pt[i],pt[i-1]),1/h0),E=mul(sub(pt[i+1],pt[i]),1/h1);return mul(add(mul(A,h1),mul(E,h0)),1/(h0+h1))};
 let j=0;const ev=d=>{while(j<n-2&&L[j+1]<d)j++;while(j>0&&L[j]>d)j--;const h=L[j+1]-L[j],t=(d-L[j])/h,A=pt[j],E=pt[j+1],m0=tn(j),m1=tn(j+1),t2=t*t,t3=t2*t;return[[0,1,2].map(k=>(2*t3-3*t2+1)*A[k]+(t3-2*t2+t)*h*m0[k]+(3*t2-2*t3)*E[k]+(t3-t2)*h*m1[k]),norm([0,1,2].map(k=>-((6*t2-6*t)*(A[k]-E[k])/h+(3*t2-4*t+1)*m0[k]+(3*t2-2*t)*m1[k])))]};
 const old=S.node,nd=[],h0=ev(0);for(let i=0;i<N;i++){const[p,q]=ev((i+.5)*SER.SEG),o=old[i];nd.push({p,f:q,x:dot(sub(p,f.o),f.f),pp:o?.p,pf:o?.f,dead:o?.dead,ds:ds(j),r:0})}
 // 曲がりへ体を傾ける。頭から尾へ順に伝わる
 for(let i=0;i<N;i++){const A=nd[Math.min(N-1,i+2)].f,E=nd[Math.max(0,i-2)].f,k=Math.min(N-1,i+2)-Math.max(0,i-2);nd[i].b=-soft(cross(A,E)[1]*4/k*1.2,.45)}for(let i=0;i<N;i++){let s=0,c=0;for(let k=-2;k<=2;k++)if(nd[i+k]){s+=nd[i+k].b*(3-Math.abs(k));c+=3-Math.abs(k)}nd[i].r=s/c}
 // 視線が先、頭が続き、首から後ろは跡をたどる
 foll(S,'lw',lw,5,dt,1,0,20);foll(S,'lx',(S.gl[1]-S.hp[1])*.6,4,dt,1,0,20);foll(S,'ly',(S.gl[2]-S.hp[2])*.6,4,dt,1,0,20);{const v=h0[1],to=S.back||C||look?norm(sub(look||f.p,h0[0])):norm(add(mul(f.f,70),add(mul(f.rt,S.lx),[0,S.ly,0]))),an=Math.acos(clamp(dot(v,to),-1,1)),ax=cross(v,to),l=len(ax),lim=foll(S,'li',C?1.6:look?.9:.45,6,dt,1,0,20);let hf=v;if(l>1e-4&&S.lw>.001)hf=norm(qrot(qaxis(mul(ax,1/l),soft(an,Math.max(.2,lim))*S.lw*smooth(3.1,2.4,an)),v));
  // 頭の上向き。真上を向いても裏返らないよう、前のコマから少しずつ世界の上へ戻す
  const up=[0,1,0],pr=S.hu||up,k=Math.sqrt(Math.max(0,1-hf[1]*hf[1])),a=norm(mad(pr,hf,-dot(pr,hf))),b=norm(mad(up,hf,-dot(up,hf)));S.hu=k<.05?a:norm(add(a,mul(sub(b,a),1-Math.exp(-9*k*k*dt))));if(!S.hu.every(Number.isFinite))S.hu=a;S.head={p:h0[0],f:hf,r:nd[0].r,u:S.hu}}
 // 背の向き。頭から順にねじれずに送り、立った首では腹が自機を向く
 {let U=S.hu;for(let i=0;i<N;i++){const q=nd[i];U=norm(mad(U,q.f,-dot(U,q.f)));const h=cross(q.f,[0,1,0]),k=len(h);if(k>.12){const hn=mul(h,1/k),v=cross(hn,q.f),g=add(mul(v,Math.cos(q.r)),mul(hn,Math.sin(q.r))),a=Math.atan2(dot(cross(U,g),q.f),dot(U,g));U=norm(qrot(qaxis(q.f,soft(a*.30,.085)*smooth(.12,.7,k)),U))}const pu=old[i]?.u;if(pu){const w=norm(mad(pu,q.f,-dot(pu,q.f))),a=Math.atan2(dot(cross(w,U),q.f),dot(w,U));q.u=norm(qrot(qaxis(q.f,clamp(a*(1-Math.exp(-9*dt)),-4.5*dt,4.5*dt)),w))}else q.u=U}}
 S.node=nd;const e_=ev(N*SER.SEG);S.tail={p:e_[0],f:e_[1],u:nd[N-1].u};
 for(const c of S.core){const q=nd[c.n],w=sub(f.p,q.p),t=norm(mad(w,q.f,-dot(w,q.f))),d=norm(mad(mul(q.u,-1),t,.8));c.g=d;c.p=mad(q.p,d,SER.R*TP(c.n/(N-1))*.80);c.on=S.act==='body'&&q.x>62&&c.hp>0&&f.grp(S,S.core,5)===c.w}
 const H=S.head;th.p=add(mad(H.p,H.f,60*SER.HS),mul(H.u,-21*SER.HS))}
// 跡の点 q(頭からの弧の長さ d)の、うねり・持ち上げ・自機をよける分まで入れた場所
function bend(f,S,q,d){const x=q[0]+S.U,e=smooth(18,190,d)*q[4]*S.sx,o=11.5*e*Math.sin(q[3]),kw=S.sc!==undefined||S.act==='face'&&S.m==='ret'?q[5]:0;let l=q[1]+o,v=q[2]+4*e*Math.sin(q[3]*.63+1)+26*S.lf*(1-q[6])*smooth(95,10,x);const c=kw>0&&x<42&&x>-460?kw*smooth(42,-44,x):0;if(c){const r=Math.max(.2,f.kw_||1),m=S.sc||S.sl||1,dd=(S.rl[0]-f.l*.64)*m;S.sl=m;l+=m*Math.max(0,19-dd)*c/r;v-=2*c}return[x,l,v]}
// 跡 → 形: 今の体(うねり込み)の点を、節の間隔で並べ直して渡す
function enter(f,S,A){const tr=S.tr,P=[S.hp.slice()];let i=tr.length-1,c=S.hp.slice(),rest=SER.SEG,a=0;while(P.length<=M){if(i<0){const a=P[P.length-1],b=P[P.length-2]||add(a,[-1,0,0]);P.push(mad(a,norm(sub(a,b)),SER.SEG));continue}const q=bend(f,S,tr[i],a),d=dist(q,c);if(d<rest){rest-=d;a+=d;c=q;i--}else{c=mad(c,norm(sub(q,c)),rest);a+=rest;P.push(c.slice());rest=SER.SEG}}S.neck.start(P,mul(S.hv,.3),A,S.sd||1,S.hv);S.mv=null}
// 形 → 跡: 鎖の点をそのまま通った跡にする
function leave(S){const B=S.neck;if(!B.on)return;B.on=false;retrace(S,B.P,B.V);S.rg=1;S.lf=S.back?0:S.lf}
