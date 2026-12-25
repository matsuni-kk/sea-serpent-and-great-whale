// 跳ね玉(skip)・反射鏡(mirror)・もぐら(mole)の姿と動く部分・砂・合図。形は Tripo の立体(assets/boss/moon_hopper・moon_mirror・moon_mole)、骨の向きは 前=-z 上=+y 右=+x
// 時間は 手本から取った基準.md の2節: 溜め→一気に振る→止まる→余韻。胴→付け根→先の順に遅れる
import{add,sub,mul,mad,norm,cross,dot,sat,lerp,clamp,smooth,qrot,qmul,qaxis,qlook}from'../../math.js';import{SC,FOCUS}from'./mobs.js';import{bas}from'./cannon_view.js';import{rel}from'./debris.js';
const R=Math.random,S=()=>R()*2-1,Z=[0,0,0],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],SUNC=[1,.93,.74],HOT=[1,.52,.18],FILE={skip:'moon_hopper',mirror:'moon_mirror',mole:'moon_mole'},DT={skip:.42,mirror:.75,mole:.62};
// 時刻表 [[時刻,値,緩急]…]。緩急が正なら加速して止まる、負なら減速して入る
const key=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const[a,x]=K[i-1],[b,y,p=0]=K[i],u=(t-a)/(b-a);return x+(y-x)*(p>0?u**p:p<0?1-(1-u)**-p:u*u*(3-2*u))}return K.at(-1)[1]};
const spr=(o,k,to,w,z,dt)=>{let x=o[k]??to,v=o[k+'v']||0;const n=Math.max(1,Math.ceil(dt*w/.4)),h=dt/n;for(let i=0;i<n;i++){v+=(w*w*(to-x)-2*z*w*v)*h;x+=v*h}o[k]=x;o[k+'v']=v;return x};
const jolt=(o,e,dt,k)=>{const fl=e.flash||0;if(fl>.8&&(o.fl||0)<=.8){o.rxv=(o.rxv||0)+6*k;o.rzv=(o.rzv||0)+(R()<.5?-1:1)*6*k}o.fl=fl;spr(o,'rx',0,20,.3,dt);spr(o,'rz',0,18,.3,dt)};
const room=(cx,k)=>{const s=cx.R.big?.S[FILE[k]];return s&&s.c<s.max},big=(cx,k,p,q,loc,all,id)=>{const B=cx.R.big,n=FILE[k];B.put(n,B.pose(n,p,q,SC[k],loc),SC[k],all,{},id)};
const ground=(cx,p)=>cx.F.height(p[0],p[2]),burnt=e=>(1-e.hp/e.max)*.45;
// 足: a=持ち上げ(正で外へ開いて上がる)。前後の足は少しずらす
const legs=(a,b)=>({fR:{q:qaxis(ZA,a)},fL:{q:qaxis(ZA,-a)},bR:{q:qaxis(ZA,b)},bL:{q:qaxis(ZA,-b)}});
const jet=(fx,p,k)=>fx.p(8,p,[0,-26,0],.03,2.6*k+.6,0,HOT,7*k);
let CP=[],nD=0;
export const units={
 // 縮む→一気に伸びて蹴る→空中で足を畳む→着く前に足を伸ばして待つ→着いて深く縮む
 skip(e,cx){if(e.gone||e.air===undefined||!room(cx,'skip'))return;const{dt,f}=cx,o=e.nv_||={},a=e.air,h=4*a*(1-a),arc=(36+(e.i%3)*4)*h;jolt(o,e,dt,1);const g=ground(cx,e.p),y=e.p[1]+(g+3.2*SC.skip-(e.p[1]-arc))*(1-h)-2.7*SC.skip*e.sq,lf=a>0?key(a,[[0,-.30],[.10,-.34],[.30,.46,-2],[.72,.40],[.93,-.20],[1,-.12]]):.10+.52*e.sq,b=spr(o,'lb',lf,17,.42,dt),fr=spr(o,'lf',lf,24,.46,dt);
  const d=norm(sub(f.p,e.p)),q=qmul(qlook(norm([d[0],d[1]*.6,d[2]]),(e.roll||0)*.5+.12*Math.sin(a*6.28)),qmul(qaxis(XA,o.rx+(a>0?.24*(1-2*a):.10*e.sq)),qaxis(ZA,o.rz))),p=[e.p[0],y,e.p[2]];o.p=p;o.q=q;big(cx,'skip',p,q,legs(fr,b),[.10+(e.flash||0)*.9,burnt(e),1.6+2.6*smooth(.25,.45,a)*(1-smooth(.5,.7,a)),0],e.id);
  // 目の灯と、蹴った直後の足の噴射。灰色の岩の前でも群れが見える
  cx.fx.p(8,add(p,qrot(q,mul([0,.2,-3.6],SC.skip))),Z,.03,3.4,0,HOT,2.6);if(a>0&&a<.30)for(const x of[-1,1])jet(cx.fx,add(p,qrot(q,[x*8,-3.5,-4])),1-a/.3);
  if(dt>0&&a>0&&a<.10)for(let i=0;i<3;i++)cx.fx.p(0,[p[0]+S()*9,g+1,p[2]+S()*9],[S()*16,20+R()*26,S()*16],1+R(),.09,0,[.62,.61,.60],2.4)},
 // 立体は鏡の面が +z(後ろ)を向き、元から16度上向きなので、前後を返して置く。
 // 鏡は遅れて付いて来て行き過ぎてから止まる。束ねている間は小刻みに合わせ直し、割り込まれると跳ね上がる
 mirror(e,cx){if(e.gone||!e.st||!room(cx,'mirror'))return;const{dt,time:t,f,fx}=cx,o=e.nv_||={},g=ground(cx,e.p),bump=.25*Math.sin(t*9+e.id)+.2*Math.sin(t*14.3);jolt(o,e,dt,.5);const p=[e.p[0],g+8.9*SC.mirror+bump,e.p[2]];
  const d=sub(f.p,p),el=Math.atan2(d[1]-6,Math.hypot(d[0],d[2])),on=e.op,fo=e.z?sat(e.z.t/FOCUS):0,to=e.st==='stun'?1.05:on?el-.10+.012*Math.sin(t*31):.80+.10*Math.sin(t*1.6+e.id),di=spr(o,'di',to,on?13:6,.38,dt),q=qmul(qlook(norm([-d[0],0,-d[2]]),0),qmul(qaxis(XA,o.rx*.6+.012*Math.sin(t*11)),qaxis(ZA,o.rz*.6)));o.p=p;o.q=q;
  big(cx,'mirror',p,q,{dish:{q:qaxis(XA,.28-di)}},[.06+(e.flash||0)*(on?1.2:.7),burnt(e),1.2+3*fo,0],e.id);
  const c=add(p,qrot(q,qrot(qaxis(XA,.28-di),mul([0,.9,3.4],SC.mirror)))),cc=add(c,mul(YA,3.45*SC.mirror));if(on){fx.p(8,cc,Z,.03,7+15*fo,0,SUNC,2+7*fo*fo);fx.beamLight(mad(cc,norm(d),9),mul(SUNC,2600+9000*fo),90)}
  if(e.z){const a=rel(f,[0,e.z.l,e.z.v]),r=e.z.r*lerp(2.6,.35,fo),u=norm(cross(sub(a,cc),YA)),w=cross(u,norm(sub(a,cc)));for(let i=0;i<6;i++){const x=i/6*6.2832+t*.5,m=add(mul(u,Math.cos(x)),mul(w,Math.sin(x)));fx.strip([mad(cc,m,7.4*SC.mirror),mad(a,m,r)],()=>.10+.22*fo,SUNC,()=>.35+2.6*fo*fo,20,.3)}}
  if(dt>0&&R()<.7)for(const s of[-1,1])fx.p(0,add([p[0],g+.6,p[2]],qrot(q,[s*6*SC.mirror,0,S()*7])),[S()*9,6+R()*13,S()*9],.8+R()*.7,.08,0,[.62,.61,.60],2)},
 // 砂の下: 盛り上がりだけが走る。飛び出す時は爪を後ろへ畳み、頂点で広げ、潜る前に前へそろえて砂をかく。ドリルは回り続ける
 mole(e,cx){if(e.gone)return;const{dt,time:t,f,fx}=cx,o=e.nv_||={},q0=e.fq||0,g=ground(cx,e.p);jolt(o,e,dt,.6);if(!q0){o.p=null;if(dt>0){const n=e.boil||0;if(R()<.22+.6*n)fx.sand([e.p[0]+S()*5*(1+n),g,e.p[2]+S()*5],.05+.22*n);if(n>.2)fx.p(8,[e.p[0],g+1,e.p[2]],Z,.03,5+4*n,0,HOT,.5*n)}return}
  if(!room(cx,'mole'))return;const dl=-2*e.sw*30/2.5,dv=58*4*(1-2*q0)/2.5,dir=norm(add(add(mul(f.rt,dl),mul(YA,dv*.72)),mul(f.f,-14))),q=qmul(bas(mul(dir,-1),norm(add(mul(f.f,-1),mul(YA,.35)))),qmul(qaxis(XA,o.rx),qaxis(ZA,o.rz+.5*Math.sin(q0*3.14)*e.sw))),cl=spr(o,'cl',key(q0,[[0,-.85],[.18,-.70],[.42,.42,-2],[.62,.34],[.84,.75],[1,-.35,2]]),15,.36,dt),sc=.16*Math.sin(t*17)*(q0>.72?1:.3);o.p=e.p;o.q=q;o.dr=(o.dr||0)+dt*(15+16*sat(1-q0*2));
  big(cx,'mole',e.p,q,{drill:{q:qaxis(ZA,-o.dr)},cR:{q:qaxis(YA,cl+sc)},cL:{q:qaxis(YA,-cl+sc)}},[.08+(e.flash||0)*.9,burnt(e),1.4+2.4*smooth(.25,.44,q0)*(1-smooth(.46,.6,q0)),0],e.id);
  if(dt>0){const n=add(e.p,mul(dir,-6));if(q0<.55)for(let i=0;i<4;i++)fx.p(0,add(n,[S()*7,S()*7,S()*7]),mul(dir,-14-R()*22),1.1+R(),.10,0,[.62,.61,.60],2.4);if(R()<.6)fx.sparks(mad(e.p,dir,11*SC.mole*.8),1,dir,30,HOT,16)}}};
// 倒れた体: 力が抜けて部位が垂れ、低い重力で流れてから爆ぜる
export function corpses(cx){const{dt,fx}=cx;for(const c of CP){c.t+=dt;c.v=add(c.v,[0,-30*dt,0]);c.p=mad(c.p,c.v,dt);const g=ground(cx,c.p)+5;if(c.p[1]<g){c.p[1]=g;c.v[1]=0}const a=smooth(0,DT[c.k]*.75,c.t),q=qmul(c.q,qmul(qaxis(ZA,c.s*(c.k==='mirror'?.35:2.1)*c.t),qaxis(XA,-.7*a)));
  if(room(cx,c.k))big(cx,c.k,c.p,q,c.k==='skip'?{fR:{q:qaxis(ZA,-.5*a)},fL:{q:qaxis(ZA,-.6*a)},bR:{q:qaxis(ZA,.5*a)},bL:{q:qaxis(ZA,.2*a)}}:c.k==='mirror'?{dish:{q:qaxis(XA,.28-lerp(c.di,-.75,a*a))}}:{cR:{q:qaxis(YA,-1.0*a)},cL:{q:qaxis(YA,.6*a)},drill:{q:qaxis(ZA,-6*a)}},[c.t<.1?.8:0,.3+.6*a,1-a,.7*(1-a)],c.id);
  if(dt>0&&R()<.7)fx.sparks(add(c.p,[S()*5,S()*4,S()*5]),3,mul(c.v,.01),40,HOT,26);if(c.t>DT[c.k]){c.gone=1;fx.X.boom(c.p,{skip:.6,mirror:1.15,mole:1.15}[c.k],mul(c.v,.4),{few:1,den:.4,L:.4});if(c.k!=='skip')fx.sand([c.p[0],g-5,c.p[2]],.7)}}CP=CP.filter(c=>!c.gone)}
export const reset=()=>{CP=[]};
export function ev(e,cx){const{f,fx,cam}=cx,vf=mul(f.f,(f.vs||0)*.8);switch(e.t){
 case'mob_down':{const u=e.u;if(CP.length<12)CP.push({k:e.k_,p:u.nv_?.p||e.p,q:u.nv_?.q||qlook(e.f,0),v:mul(e.v,.8),di:u.nv_?.di||0,t:0,s:R()<.5?-1:1,id:'mc'+(nD++)});
   if(e.k_==='mirror')for(let i=0;i<44;i++)fx.p(0,add(e.p,[S()*8,3+S()*8,S()*8]),add(vf,[S()*70,S()*60+10,S()*70]),.6+R(),.10+R()*.08,0,SUNC,8+R()*26);break} // 割れた鏡のかけら
 case'sk_land':fx.sand([e.p[0],ground(cx,e.p),e.p[2]],.16);break;
 case'mr_aim':fx.p(8,add(e.p,[0,5,0]),vf,.10,16,.3,SUNC,9);break;
 case'mr_burn':fx.p(8,e.p,vf,.09,11,.6,SUNC,16);fx.shock(e.p,64,.25,1);fx.strip([add(e.q,[0,4,0]),e.p],()=>1.3,SUNC,()=>9,21,.3);break;
 case'mr_break':for(let i=0;i<30;i++)fx.p(0,add(e.p,[S()*8,4+S()*8,S()*8]),add(vf,[S()*60,20+S()*50,S()*60]),.5+R()*.6,.09,0,SUNC,20);fx.p(8,add(e.p,[0,5,0]),vf,.07,14,.4,SUNC,9);break;
 case'ml_up':{const g=[e.p[0],ground(cx,e.p),e.p[2]];fx.sand(g,1.5);for(let i=0;i<26;i++)fx.p(0,add(g,[S()*6,1,S()*6]),[S()*40,40+R()*60,S()*40],1.2+R(),.16+R()*.22,0,[.42,.41,.40],1.4);cam.sh=Math.max(cam.sh||0,.10);break}
 case'ml_down':fx.sand([e.p[0],ground(cx,e.p),e.p[2]],.8);break}}
