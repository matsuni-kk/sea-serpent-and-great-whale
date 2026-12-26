// 巨砲の動き。160mの六本脚の大砲が、1回撃つごとに「引く→踏み込んで砲口を突きつける→止まる→撃って押し戻される」
//  体の中心は、狙っている向きの前後 fw・左右 sd・高さ y・仰け反り pt・傾き rl を、重さの違うばねで追う。砲塔は速く回って行き過ぎて止まり、砲身は体が傾いても自機を向き続ける
//  脚は地面をつかんだまま。体が行き過ぎた脚から順に、低い重力で高く上げて打ち直す。小砲を撃つ時は、その脚を振り上げて踏み鳴らす
//  撃つと、砲身が後ろへ滑る→体が押される→前の脚が浮く→薬室が開いて熱が抜ける、の順に遅れて伝わる
//  倒れる時: 砲身の付け根が折れて垂れる→砲口が地面を打つ→脚が1本ずつ折れて体が傾く→弾薬庫が破裂し、砲塔が浮いてゆっくり落ち、傾いて止まる
import{clamp,sat,smooth,lerp,qmul,qaxis,qlook,qrot,cross,norm}from'../../math.js';
export const HI=57; // 砲塔の輪の高さ
const UP=[0,1,0],TAU=6.2831853,wrap=d=>d-Math.round(d/TAU)*TAU,fw_=y=>[Math.cos(y),0,Math.sin(y)],rt_=y=>[-Math.sin(y),0,Math.cos(y)];
// 足の置き場 [右,前](砲塔の輪から)。並びは RM RF LF LM LB RB
export const REST=[[-79.5,-31.8],[-38.4,44.2],[55.4,34.4],[80.9,-65.5],[28.4,-130.9],[-48.2,-110.8]];
const NB=[[1,5],[0,2],[1,3],[2,4],[3,5],[4,0]]; // 隣の脚。隣どうしは同時に上げない
const spr=(M,k,to,w,z,dt)=>{const v=k+'v',d=1+2*dt*z*w+dt*dt*w*w;M[v]=((M[v]||0)+dt*w*w*(to-(M[k]||0)))/d;return M[k]=(M[k]||0)+M[v]*dt};
export const newMove=(yb,low=0)=>({yb,ybv:0,fw:0,sd:0,y:-low,pt:0,rl:0,op:0,rc:0,vt:0,fire:9,jt:9,sp:9,slam:0,leg:REST.map(()=>({a:1,n:0,h:0,x:0,z:0})),set:0,sn:0,c:[0,0]});
const rest=(M,p,i,ax=0,az=0)=>{const f=fw_(M.yb),r=rt_(M.yb),o=REST[i];return[p[0]+M.c[0]+ax+r[0]*o[0]+f[0]*o[1],p[2]+M.c[1]+az+r[2]*o[0]+f[2]*o[1]]};
const lift=(M,i,e,T,h)=>{const g=M.leg[i];g.a=0;g.T=T;g.hh=h;g.sx=g.x;g.sz=g.z;g.ex=e[0];g.ez=e[1]};
// 撃った・詰まった・節が飛んだ時の力。k=強さ
export const kick=(M,k=1,up=0)=>{M.fire=0;M.jt=0;M.rcv=(M.rcv||0)+330*k;M.fwv=(M.fwv||0)-150*k*(1-up);M.ptv=(M.ptv||0)+.62*k*(1-up);M.yv=(M.yv||0)-(18+74*up)*k;M.elv_=.9*k*(1-up);for(const i of up?[]:[1,2]){const g=M.leg[i];if(g.a>=1)lift(M,i,[g.x,g.z],.62,9*k)}};
export const jolt=(M,k=1)=>{M.jt=0;M.fwv-=95*k;M.ptv-=.75*k;M.yv-=46*k;M.rlv+=.45*k*(M.sn%2?1:-1)};
// 脚 i を振り上げて T 秒後に打ち下ろす
export const stomp=(M,p,i,T,h=34)=>{const g=M.leg[i];if(g.a<1)return;const e=rest(M,p,i),f=fw_(M.yb),r=rt_(M.yb),o=REST[i],l=Math.hypot(...o);lift(M,i,[e[0]+(r[0]*o[0]+f[0]*o[1])/l*9,e[1]+(r[2]*o[0]+f[2]*o[1])/l*9],T,h);g.st=1};
// 主砲の構え3種: 低く踏み込む / 横へ振り出して斜めから / 前脚を上げて見下ろす  [前へ,横へ,高さ,仰け反り,傾き]
const POSE=[[46,0,-15,-.05,0],[34,30,-8,.02,-.15],[30,-12,13,.17,.05]],BACK=[[-20,0,-9,.09,0],[-14,-22,-7,.03,.14],[-18,4,-17,-.08,-.04]];
const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
// 主砲の1発の構え。u=0で狙い始め 1で発射
function aimPose(M,u){const k=M.sn%3,B=BACK[k],P=POSE[k];return u<.24?mix([0,0,0,0,0],B,smooth(0,.2,u)):mix(B,P,smooth(.24,.60,u))}
// X: act t m mt charge wk aim(狙い中) at/aT(狙い始めてからの秒/長さ) lf(真上への砲撃までの秒。撃った後は負) yaw el  elw=砲身を向けたい角度(世界)
export function move(X,dt){const M=X.M,p=X.p,act=X.act,t=X.t;if(!M.set){M.set=1;M.leg.forEach((g,i)=>{const e=rest(M,p,i);g.x=e[0];g.z=e[1]})}
 M.fire+=dt;M.jt+=dt;M.slam=Math.max(0,M.slam-dt*2.2);const T=M.T=(M.T||0)+dt,ch=X.charge||0,st=X.wk>0,die=act==='die';
 let P=[0,0,0,0,0],w=3.4,z=.62,op=0,ow=6;
 if(X.aim){const u=sat(X.at/X.aT);P=aimPose(M,u);w=u<.24?5:6.2;z=.66;op=u<.6?-.12*smooth(.5,.6,u):lerp(-.12,.62,smooth(.62,.8,u));ow=13}
 else if(act==='arm'||act==='core'&&X.m==='fan'){/* 待つ間も、足場を探すように体重を移し続ける */P=[6*Math.sin(T*1.1),9*Math.sin(T*.73),-3-3*Math.cos(T*2.2),.02*Math.sin(T*1.1+.6),.035*Math.sin(T*.73+.8)];w=2.6}
 if(act==='idle'){P=[0,0,-26*X.low,0,0];w=2.4}
 if(act==='in'){// 折りたたんだ体が、脚を打ち込みながら段を踏んで立ち上がる
  P=t<.5?[-8,0,-34,-.04,0]:t<1.0?[-8,0,-20,.05,.07]:t<1.5?[0,0,-4,-.03,-.06]:X.aim?P:[8,0,12,.08,0];w=t<1.5?5.5:X.aim?w:3.2;z=.42;if(!X.aim)op=t>1.6?.5:0}
 if(act==='open'){// 装甲を失って膝をつき、砲身を露出させて構え直す
  P=t<.9?[-26,10,-24,.12,.15]:t<1.7?[-10,0,-13,-.08,-.05]:[22,0,6,.05,0];w=t<.9?4.2:3.4;z=.5;op=t<1.7?0:t<1.95?-.25:.85;ow=12}
 if(act==='core'&&!X.aim){
  if(st){const r=smooth(.75,.1,X.wk);P=[lerp(-16,8,r),14*(1-r),lerp(-25,4,r),lerp(-.11,.05,r),.15*(1-r)];w=4;z=.4;op=1.25;ow=7}
  else if(X.m==='chg'){// 沈んで踏ん張り、溜まるほど砲口が迫る。放つ直前に一度引いて止まる
   const a=smooth(0,.35,X.mt),c=smooth(.6,3.7,X.mt),h=smooth(.90,.97,ch);P=[lerp(-20*a,44,c)-10*h,0,-13*a-3*c-3*h,lerp(.05*a,-.035,c),0];w=5;z=.7;op=X.mt<.45?0:X.mt<.7?-.3:.75+.35*ch;ow=11}
  else if(X.m==='beam'){const b=X.mt;P=[lerp(34,-26,smooth(0,2.2,b)),0,-14,.045+.02*b,0];w=4.4;z=.55;op=1.15;ow=9}}
 if(X.lf!=null){// 真上へ: 尻を落として砲身を立てる→止まる→撃って地面へ押し込まれる
  const a=X.lf>0?smooth(.95,.3,X.lf):smooth(-1.5,-.7,X.lf);P=[-14*a,0,-20*a,.26*a,0];w=X.lf>0?5.2:3.2;z=X.lf>0?.75:.4;op=X.lf>0?lerp(0,.5,smooth(.4,.2,X.lf)):.2}
 if(die){const q=smooth(0,.25,t);P=t<.9?[-24*q,0,-6,.13*q,-.04]:t<1.55?[2,-6,-15,-.05,-.13]:t<2.15?[10,-10,-27,-.09,-.19]:[14,-4,-40,-.05,-.23];w=t<.9?6:2.9;z=.34;op=1.3}
 // 体
 const pf=M.fw,ps=M.sd;spr(M,'fw',P[0],w,z,dt);spr(M,'sd',P[1],w*.9,z,dt);spr(M,'y',P[2],w*1.05,z*.8,dt);spr(M,'pt',P[3],w*1.15,z*.62,dt);spr(M,'rl',P[4]-(X.yv||0)*.13,w*.95,z*.6,dt);
 const f=fw_(X.yaw),r=rt_(X.yaw),cx=f[0]*M.fw+r[0]*M.sd,cz=f[2]*M.fw+r[2]*M.sd,vx=dt?(cx-M.c[0])/dt:0,vz=dt?(cz-M.c[1])/dt:0;M.c=[cx,cz];
 // 砲身: 体が仰け反っても世界の向きを保つ。撃つと遅れて跳ね上がる
 M.elv_=(M.elv_||0)*Math.exp(-9*dt);spr(M,'kel',0,7,.36,dt);M.kelv+=M.elv_*dt*9;
 spr(M,'rc',act==='in'&&t<1.6||act==='idle'?16*(act==='idle'?X.low:1):0,M.fire<.12?16:5.2,M.fire<.12?.5:.95,dt);M.rc=clamp(M.rc,-3,27);
 spr(M,'op',op,ow,.42,dt);spr(M,'vt',M.fire>.42&&M.fire<1.15||st&&X.wk<1.9&&X.wk>.7?1:0,M.vt<.5?11:6,.5,dt); // 薬室の蓋
 X.el+=((X.elv??0))*dt;
 // 胴の向き: 砲塔に少し遅れて、脚を踏み替えながら回る
 const dy=wrap(X.yaw-M.yb),yt=Math.abs(dy)>.16?dy-Math.sign(dy)*.10:0;if(!die){const a=clamp(yt*7,-.85,.85);M.ybv+=(a-M.ybv)*(1-Math.exp(-5*dt));M.yb+=M.ybv*dt}X.yb=M.yb;
 // 脚
 let air=0;for(const g of M.leg)if(g.a<1)air++;
 const fast=X.aim||X.m==='beam'||M.fire<.5;let bi=-1,bd=fast?17:13;
 M.leg.forEach((g,i)=>{if(g.a>=1){const e=rest(M,p,i),d=Math.hypot(e[0]-g.x,e[1]-g.z)*(i===M.li?.7:1);if(d>bd&&M.leg[NB[i][0]].a>=.8&&M.leg[NB[i][1]].a>=.8){bd=d;bi=i}}});
 if(bi>=0&&air<3&&!die&&!(act==='in'&&t<1.4)&&act!=='idle'){const e=rest(M,p,bi,clamp(vx*.16,-14,14),clamp(vz*.16,-14,14));lift(M,bi,e,fast?.34:.62,fast?11:17);M.li=bi}
 M.leg.forEach((g,i)=>{if(g.a<1){g.a=Math.min(1,g.a+dt/g.T);const u=g.a,q=g.st?smooth(.1,.8,u):smooth(.08,.9,u);g.x=lerp(g.sx,g.ex,q);g.z=lerp(g.sz,g.ez,q);
   // 上げる時はすっと、頂で少し止まり、打ち下ろしは速い
   g.h=g.hh*(u<.62?Math.sin(1.5708*sat(u/.5))**.8:1-((u-.62)/.38)**2.2);if(u>=1){g.h=0;g.n++;g.k=g.hh/22;g.st=0;M.yv-=9*g.k;M.slam=Math.max(M.slam,g.k);const o=REST[i];M.rlv+=.05*g.k*Math.sign(o[0]);M.ptv+=.045*g.k*Math.sign(o[1])}}
  else{/* 押された時は、つかんだまま地面を削って滑る */const e=rest(M,p,i),dx=e[0]-g.x,dz=e[1]-g.z,d=Math.hypot(dx,dz),mx=die?60:36;g.sl=0;if(d>mx){const k=(d-mx)/d;g.x+=dx*k;g.z+=dz*k;g.sl=(d-mx)/Math.max(dt,.004)}}});
 if(act==='in'){/* 登場の脚の打ち込み */const S=[[.12,1],[.30,3],[.48,5],[.70,2],[.88,0],[1.06,4]];while((M.is||0)<6&&t>S[M.is||0][0]){stomp(M,p,S[M.is||0][1],.42,30);M.is=(M.is||0)+1}}
 if(die)fall(X,M,dt);
 pose(X)}
// 体の姿勢を1回だけ作る。当たり判定も絵もこれを使う
export function pose(X){const M=X.M,F=fw_(X.yaw),R=norm(cross(F,UP)),T=M.T||0,h=.0035*Math.sin(T*3.3);M.qt=qmul(qaxis(R,M.pt+h),qaxis(F,M.rl));M.qf=qmul(M.qt,qlook(F,0));M.qb=qmul(M.qt,qlook(fw_(M.yb),0));M.C=[X.p[0]+M.c[0],X.p[1]+HI+M.y+.7*Math.sin(T*2.1),X.p[2]+M.c[1]];
 M.el=X.el-M.pt*.92+M.kel+(X.act==='core'&&(X.charge||0)>.2&&!(X.wk>0)?.006*X.charge*Math.sin(T*41):0);return M}
// 砲塔に固定した点(右,上,後ろ。砲塔の輪から)の世界の場所
export const at=(M,v)=>{const q=qrot(M.qf,v);return[M.C[0]+q[0],M.C[1]+q[1]+(M.up||0),M.C[2]+q[2]]};
// 崩れる: 秒ごとの出来事は die の中で1回ずつ起きる
function fall(X,M,dt){const t=X.t,D=M.D??={ba:0,bv:0,bn:0,tv:0,tx:0,txv:0,leg:[0,0,0,0,0,0],lv:[0,0,0,0,0,0]};
 // 砲身: 付け根が裂けて折れ曲がり、砲口が地面を打って跳ねる
 if(t>.45){const lim=1-.10*smooth(2.2,3.2,t);D.bv+=dt*(1.5*Math.sin(Math.max(.25,D.ba+.25)));D.ba+=D.bv*dt;if(D.ba>.62*lim){D.ba=.62*lim;if(D.bv>.12){D.bn++;D.hit=t}D.bv*=-.26}}
 // 脚: 1本ずつ膝が折れて外へ開く
 const at=[1.45,.95,2.35,2.75,9,2.05];for(let i=0;i<6;i++)if(t>at[i]){D.lv[i]+=((1-D.leg[i])*14-3.2*D.lv[i])*dt;D.leg[i]+=D.lv[i]*dt}
 // 砲塔: 破裂で浮き、傾きながらゆっくり落ちて、輪の上へ斜めに噛む
 if(t>2.7&&!D.pop){D.pop=1;D.tv=27;D.txv=.16}if(D.pop&&!D.land){D.tv-=17.5*dt;M.up=(M.up||0)+D.tv*dt;D.tx+=D.txv*dt;if(M.up<=0&&D.tv<0){M.up=0;if(D.tv<-12){D.tv*=-.22;D.txv*=.25;D.th=t}else{D.land=1;D.th=t}}}}
