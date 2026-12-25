// 足した敵3種(ffish・bmine・msub)の骨の動き・合図・倒れ方・音。動きの元は mobs.js。前は -Z
// 立体は assets/boss/storm_*.bin。骨: fish=body,wR,wL,tail / mine=body(気球),bomb(吊られた機雷) / sub=body,pR,pL(前の舵),rR,rL(後ろの舵)
import{add,sub,mul,mad,norm,cross,dist,qlook,qmul,qaxis,qrot,sat,smooth,lerp,clamp}from'../../math.js';import{height}from'./wave.js';import{splash}from'./splash.js';
const R=Math.random,S=()=>R()*2-1,Z=[0,0,0],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],HOT=[1,.42,.12],RAY=[1,.13,.40],FOAM=[.80,.92,1],SMOKE=[.055,.055,.06],TAU=6.28319,FS=1.35,MS=1.2,US=1.3;
const hs=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
// ばね: 行き過ぎてから戻る
const spr=(e,k,x,w,z,dt,x0=x)=>{const q=(e.sp_??={})[k]??=[x0,0],n=Math.min(4,Math.ceil(dt/.012)),h=dt/(n||1);for(let i=0;i<n;i++){q[1]+=((x-q[0])*w*w-2*z*w*q[1])*h;q[0]+=q[1]*h}return q[0]};
const hurt=(e,dt)=>{const q=(e.sp_??={}).h??=[0,0];if(e.flash>.92&&!e.f0){const d=(e.id*7+(e.hn=(e.hn||0)+1))%2?1:-1;q[1]+=d*(q[1]*d>4?0:8);e.hs_=d}e.f0=e.flash>.92;return spr(e,'h',0,21,.30,dt)};
// 撃った時: 0.12秒で一気に振り、止まり、0.7秒かけて戻る
const strike=(t=9)=>t<0?0:t<.12?(t/.12)**2:t<.20?1:1-smooth(.20,.90,t);
const two=(k,g)=>({[k+'R']:g(1),[k+'L']:g(-1)}),rx=a=>({q:qaxis(XA,a)}),lit=e=>(e.flash||0)*.55;
export const mobs=({ring,put})=>{let DB=[],n_=0;
 const big=(cx,k,id,p,q,loc,all,st,c)=>{const B=cx.R?.big;if(!B?.has(k)){put(cx,'crate2',k+(id.id??id),p,q,2);return null}const W=B.pose(k,p,q,c,loc);B.put(k,W,c,all,st||{},id);return W};
 const drops=(fx,p,v,n,w,up)=>{for(let i=0;i<n;i++)fx.p(0,add(p,[S()*w,R()*2,S()*w]),add(v,[S()*up*.6,up*(.5+R()*.7),S()*up*.6]),.5+R()*.5,.10+R()*.12,0,FOAM,2.6)};
 // 当たる場所の輪。時間が来るほど縮んで濃くなる
 const mark=(cx,e)=>{const{f,fx,time,cam}=cx,w=e.wj;if(!w||f.phase!=='play')return;const u=sat(w.t/w.T),c=f.P(f.s,w.l,w.h),r=lerp(15,6.2,u),a=(1.2+3.4*u)*(u>.7?.6+.4*Math.sin(time*55):1),up=norm(cross(f.rt,f.f));ring(fx,c,f.rt,up,r,.26+.24*u,RAY,a);
  for(const o of[.785,2.356,3.927,5.498]){const d=add(mul(f.rt,Math.cos(o)),mul(up,Math.sin(o)));fx.strip([mad(c,d,r+.6),mad(c,d,r+4.6-2*u)],()=>.34,RAY,()=>a,20,.3)}
  const P=[],H=22*(1-sat((e.fly||0)*1.6));for(let i=0;i<=10;i++){const k=i/10;P.push(add([0,1,2].map(j=>lerp(e.p[j],c[j],k)),[0,H*4*k*(1-k),0]))}fx.strip(P,i=>Math.max(.14,dist(P[Math.min(i,10)],cam.p)*.0020),RAY,()=>.35+.9*u,20,.3)};
 return{units:{
  // 水の中で灯が近づき、水面が盛り上がり、跳ねると同時にひれが一気に開く。昇る間は細かく羽ばたき、頂上で止めて滑り、頭を下げて畳みながら飛び込む。尾は体より遅れて左右へ振れる
  ffish(e,cx){const{f,fx,time}=cx,dt=cx.dt||0,G=f.g_.G,X=cx.R.storm,fly=e.fly||0,pre=e.pre||0;if(fly<=0){spr(e,'o',0,18,.5,dt,0);if(pre>0){const y=height(e.p[0],e.p[2],G),p=[e.p[0],y+.6,e.p[2]],k=pre*pre;fx.p(8,p,Z,.026,2+7*k,0,e.wj?RAY:HOT,2+10*k);fx.beamLight([p[0],y+4,p[2]],mul(e.wj?RAY:HOT,900*k),40);for(let i=0;i<4;i++)X.spray(p[0]+S()*3,y+1+3*k*R(),p[2]+S()*3,3+5*k,2+4.5*k,R(),.5*pre,{soft:3,rot:S()*.4})}mark(cx,e);return}
   const x=hurt(e,dt),o=spr(e,'o',fly<.86||e.dive?1:-.2,17,.36,dt,0),hz=1+.18*(hs(e.id,1)-.5),a=time*21*hz+e.ph,fl=(1-smooth(.22,.46,fly))*(e.dive?.5:1),gl=1-fl,d=f.dir(f.s+(e.rc?.[0]||0)),v=spr(e,'t',e.dive?1:0,12,.6,dt),ln=clamp(e.roll||0,-1,1),pt=e.dive?lerp(.75,-.55,sat(fly*1.5)):lerp(1.0,-1.05,smooth(0,1,fly))+.05*Math.sin(time*5+e.ph),q=e.q_=qmul(qmul(qlook(d,0),qaxis(YA,(e.id%2?1:-1)*3.05*v+.10*Math.sin(a*.42-.5)-ln*.3)),qmul(qaxis(XA,v>.5?-pt*.6:pt),qaxis(ZA,-ln*.6+x*.8+.10*Math.sin(time*3.1+e.ph)*gl)));
   const w=s=>-.95*(1-o)+o*(.20*gl+.05*Math.sin(time*9+e.ph+s)*gl+fl*.62*Math.sin(a-.5))+(s===e.hs_?x:x*.25);
   const W=big(cx,'storm_fish',e,e.p,q,{...two('w',s=>({q:qmul(qaxis(YA,-s*.85*(1-o)),qaxis(ZA,s*w(s)))})),tail:{q:qmul(qaxis(YA,(.50*fl+.13)*Math.sin(a*.42-1.6)-x*.5),qaxis(XA,-.35*(1-o)+.12*Math.sin(a*.42-2.2)))}},[lit(e)+.07,0,4.6+4*fl+(e.dive?7:0),e.dive?.25:.09],null,FS);
   if(dt>0){const t=add(e.p,qrot(q,[0,.2,5.4*FS]));fx.p(8,t,Z,.024,2.6+2*fl,0,e.dive?RAY:HOT,9+8*fl);/* 噴射の火が腹とひれを照らす。暗い海の上でも形が見える */fx.beamLight(add(t,qrot(q,[0,-5,-2])),mul(e.dive?RAY:HOT,2600),42);fx.trail('ff'+e.id,t,1,13,{w:.7,g:.5,c:e.dive?RAY:HOT,k:21,al:e.dive?3:1.9,L:.22});if(fly<.42){const k=1-fly/.42;for(let i=0;i<2;i++)X.spray(t[0]+S()*2,t[1]-2-R()*4,t[2]+S()*2,2+3*R(),3+4*R(),R(),.6*k,{soft:3,rot:S()*.5});drops(fx,t,mul(f.f,(f.vs||0)*.8),k>.4?2:1,1.5,9)}}mark(cx,e)},
  // 気球がふくらみながら上がり、機雷は遅れて揺れる。機雷の灯はゆっくり点滅し、隣から火が来ると速く明滅してふくらむ。隣との間に、たるんだ綱
  bmine(e,cx){const{f,fx,time,cam}=cx,dt=cx.dt||0;if(!(e.gr>0))return;const u=e.t-e.i*.11,x=hurt(e,dt),w=e.t*1.55+e.i*.9,bn=e.bn_?sat((f.t-e.bn_)/.17):0,gr=spr(e,'g',.25+.75*sat(e.gr),11,.38,dt,.25)*(1+.16*bn),sx=.09*Math.sin(w-1.1)+x*.5+.35*Math.sin(u*6)*Math.exp(-u*1.5),sz=.11*Math.sin(w*.83-.7+e.i)+x*.3+.4*Math.cos(u*5.2)*Math.exp(-u*1.4),q=qmul(qlook(f.f,0),qmul(qaxis(YA,.5*Math.sin(e.t*.35+e.i)+e.i*1.1),qaxis(ZA,.07*Math.sin(w)-x*.3))),bl=bn?1:Math.pow(.5+.5*Math.sin(time*3.1+e.i*.8),6),all=[lit(e)+.05+.3*bn,0,1.2+1.5*bl+8*bn,.3*bn];
   const W=big(cx,'storm_mine',e,e.p,q,{body:{s:gr},bomb:{q:qmul(qaxis(XA,sx),qaxis(ZA,sz))}},all,{bomb:[lit(e)+.5*bn,0,2+9*bl+12*bn,.10+.8*bn]},MS),c=W?add(W[1].p,qrot(W[1].q,[0,-3.4*MS*gr,0])):e.p;e.cp=c;
   if(dt>0){fx.p(8,c,Z,.024,3+4*bl+9*bn,0,HOT,4+10*bl+20*bn);fx.beamLight(add(c,[0,1,0]),mul(HOT,900+2600*bl),36);if(u<1.1&&R()<.8)drops(fx,add(c,[0,-3,0]),Z,1,2.4,4)}
   const o=f.E.find(o=>o.k==='bmine'&&o.g===e.g&&o.i===e.i+1&&o.gr>.5&&!o.gone&&o.hp>0);if(o?.cp&&e.gr>.5){const D=dist(c,cam.p),P=[];for(let i=0;i<=8;i++){const k=i/8;P.push(add([0,1,2].map(j=>lerp(c[j],o.cp[j],k)),[0,-2.6*4*k*(1-k)*.5,0]))}const h=e.bn_||o.bn_,k=h?sat((f.t-h)/.17):0,rv=!!o.bn_&&!e.bn_;fx.strip(P,()=>.16+D*.0009,HOT,i=>h?((rv?1-i/8:i/8)<k?9:1.2):.55,20,.3)}},
  // 深さを保って走り、谷では塔から水を流し落として現れる。浮く時は船首が上がりすぎて戻り、舵は遅れて切れる。撃つ前は船首を沈めて構え、塔の灯が強まる
  msub(e,cx){const{f,fx,time}=cx,dt=cx.dt||0,G=f.g_.G,X=cx.R.storm,T=e.T??-9;if(T<-9)return;const x=hurt(e,dt),d=f.dir(f.s+(e.rc?.[0]||0)),w=e.wd?sat(e.wd.t/.6):0,k=strike(e.gt),vy=clamp((e.dw||0)*.012,-.35,.35),pt=spr(e,'p',(e.out?.10:-.16)-.14*smooth(0,.7,w)+.16*k-vy*.5,6.5,.34,dt),dv=spr(e,'d',e.out?-.45:.55,8,.42,dt),ln=clamp(e.roll||0,-1,1),yw=spr(e,'y',-ln*.5,5,.5,dt),q=e.q_=qmul(qmul(qlook(d,0),qaxis(YA,yw*.4+.03*Math.sin(time*1.3+e.ph))),qmul(qaxis(XA,pt),qaxis(ZA,-ln*.35+x*.28+.06*Math.sin(time*1.7+e.ph)))),lamp=1.6+.8*Math.sin(time*2.2+e.ph)+9*w,hp=e.hp/e.max,rd=spr(e,'e',dv,6,.4,dt);
   big(cx,'storm_sub',e,e.p,q,{...two('p',s=>rx(dv+x*s*.3+.05*Math.sin(time*2.9+s))),...two('r',s=>rx(-.7*rd+s*yw*.7))},[lit(e),.35*(1-hp),lamp,.05+.35*w],null,US);if(dt<=0)return;
   const y=height(e.p[0],e.p[2],G),t=add(e.p,qrot(q,[0,8.6*US,-1])),r=[-d[2],0,d[0]];
   if(T>0){// 塔が割る水と、塔から落ちる水
    for(let i=0;i<10;i++){const a=(time*1.9+i/10+e.id*.17)%1,s=i&1?1:-1,z=2+5.5*a,b=add(mad(e.p,d,9-30*a),mul(r,s*(3.5+9*a)));X.spray(b[0],height(b[0],b[2],G)+1+4*Math.sin(3.1*a),b[2],z*1.4,z,hs(i,e.id),.7*(1-a)*Math.min(1,a*7),{soft:3,rot:s*.3})}
    const wet=Math.exp(-(e.ot||0)*1.4);for(let i=0;i<8*wet;i++){const a=R(),b=add(t,qrot(q,[S()*2.5,-2-11*a,S()*6]));X.spray(b[0],b[1],b[2],1.6+2*a,3+3*a,R(),.6*wet,{soft:2,rot:S()*.2})}
    if(w>0){fx.p(8,t,Z,.024,2+8*w,0,RAY,10*w);fx.beamLight(t,mul(RAY,3000*w),50)}if(hp<.6&&R()<.5)fx.p(2,t,[-8,11,2],1.4,3+R()*2,2.2,SMOKE,.55)}
   else for(let i=0;i<3;i++)X.spray(e.p[0]+S()*9,y+.7,e.p[2]+S()*5,4+3*R(),1.6,R(),.35,{soft:3})}},
 draw(cx){const{dt,fx,f}=cx,G=f.g_?.G;if(!G)return;
  for(const o of DB){o.t+=dt;const sub_=o.k==='storm_sub';o.v=sub_?mul(o.v,1-1.2*dt):mul(add(o.v,[0,-80*dt,0]),1-.3*dt);o.p=add(o.p,mul(o.v,dt));const y=height(o.p[0],o.p[2],G),u=smooth(0,.35,o.t);
   if(sub_){// 船首を上げて、尾から沈む
    o.p[1]=Math.min(o.p[1],y+2)-5*o.t*dt*o.t;const q=qmul(o.q,qmul(qaxis(XA,.95*smooth(.1,1.7,o.t)),qaxis(ZA,.5*o.s*smooth(0,1.4,o.t))));big(cx,o.k,o.id,add(o.p,[0,-10*smooth(.6,2,o.t),0]),q,{...two('p',s=>rx(.8*u*s)),...two('r',s=>rx(-.9*u*s))},[Math.max(0,.6-o.t*4),.35+.5*sat(o.t),Math.max(0,2-o.t*3),.5*Math.max(0,1-o.t*.6)],null,US);
    if(dt>0){if(R()<.6)fx.p(2,add(o.p,[0,6,0]),[-9,13+R()*6,2],2,4+R()*4,2.6,SMOKE,.7);if(R()<.45)fx.p(1,add(o.p,[S()*4,5,S()*4]),[0,9,0],.5,3+R()*3,1.3,[1,1,1],1);if(o.t>.5&&!o.b){o.b=1;fx.X.boom(add(o.p,[0,4,0]),1.2,Z,{});fx.shock(o.p,90,.4,1)}for(let i=0;i<4;i++)cx.R.storm.spray(o.p[0]+S()*12,y+1.5,o.p[2]+S()*7,6,3.5,R(),.6*sat(2.2-o.t),{soft:4})}}
   else{// 飛翔体は、ひれの力が抜けて錐もみし、海へ落ちて水柱になる
    const q=qmul(qaxis(o.ax,o.w*o.t),o.q);big(cx,o.k,o.id,o.p,q,{...two('w',s=>({q:qaxis(ZA,s*(.9*u+.25*Math.sin(o.t*26+s)))})),tail:{q:qaxis(YA,.7*Math.sin(o.t*18))}},[Math.max(0,.8-o.t*5),.3+.5*sat(o.t*1.8),2*Math.max(0,1-o.t*2),.6],null,FS);if(dt>0&&R()<.8){fx.p(2,o.p,mul(o.v,.25),.8,1.8+R()*1.6,2,SMOKE,.6);if(R()<.5)fx.p(1,o.p,mul(o.v,.3),.3,1.6,1,[1,1,1],.9)}if(o.p[1]<y){splash([o.p[0],y,o.p[2]],Z,1.0,3.4,20+R()*10);drops(fx,[o.p[0],y,o.p[2]],Z,10,3,24);o.t=99}}}DB=DB.filter(o=>o.t<o.T)},
 ev(e,cx){const{f,fx,gd,cam}=cx,run=mul(f.f,(f.vs||0)*.8),sh=v=>cam.sh=Math.max(cam.sh||0,gd.sc.shake(v)),P=e.p;switch(e.t){
  case'ff_rise':drops(fx,P,Z,5,2,9);return true;case'ff_warn':fx.p(8,P,Z,.22,13,.3,RAY,6);fx.shock(P,28,.3,.7);return true;
  case'ff_leap':splash(P,Z,.75,e.big?4:2.8,e.big?22:14);drops(fx,P,mul(run,.6),12,2.4,22);return true;case'ff_in':splash(P,Z,.7,2.4,11);drops(fx,P,Z,7,2,15);return true;
  case'ff_down':{DB.push({k:'storm_fish',id:{n:n_++},p:P.slice(),v:add(run,[S()*18,12+R()*12,S()*14]),q:qlook(f.f,S()),ax:norm([1,.4*S(),.8*S()]),w:(6+R()*4)*(R()<.5?-1:1),t:0,T:2.6});if(DB.length>14)DB.shift();fx.p(8,P,run,.08,10,.4,HOT,9);return true}
  case'bm_up':splash(P,Z,.9,3,12);return true;
  case'bm_boom':{const c=Math.min(e.c||0,7);fx.X.boom(P,.75+.07*c,mul(run,.15),{few:c>2?1:0,den:.5});fx.shock(P,54+c*8,.32,1);fx.light(P,mul(HOT,9000+1800*c),130,.18);for(let i=0;i<14;i++)fx.p(20,P,add(mul(run,.3),[S()*46,10+R()*44,S()*46]),.6+R()*.5,.14,0,HOT,24);{const y=height(P[0],P[2],f.g_.G);if(P[1]-y<34)splash([P[0],y,P[2]],Z,1.1,5,18)}sh(.16+.03*c);return true}
  case'bm_all':fx.shock(P,190,.6,1.3);sh(.5);return true;
  case'ms_up':for(let i=0;i<4;i++)splash(add(P,[S()*9,0,S()*5]),Z,.8,3.4,12+R()*8);drops(fx,P,Z,16,6,22);return true;case'ms_in':splash(P,Z,.8,5,10);return true;
  case'ms_fire':fx.p(8,P,Z,.08,13,.4,RAY,9);fx.light(P,[7000,2000,2800],90,.12);return true;
  case'ms_down':DB.push({k:'storm_sub',id:{n:n_++},p:P.slice(),v:mul(f.f,(f.vs||0)*.55),q:qlook(f.f,0),s:R()<.5?1:-1,t:0,T:2.3});fx.X.boom(add(P,[0,6,0]),1.7,mul(run,.5),{L:1});fx.shock(P,130,.5,1.1);for(let i=0;i<5;i++)splash(add(P,[S()*16,-1,S()*9]),mul(run,.5),1.3,6,30+R()*16);sh(.7);return true}return false},
 // 今ある音の高さと重ね方だけで作る。一打の海の音は o(名前,位置,設定)
 sound(e,au,o){const r=.95+R()*.1,F=(n,q)=>au.f(n,e.p,q);switch(e.t){
  case'ff_rise':if(au.lim('ffr',.10))F('spool',{rate:2.0*r,g:-7,near:.35});return true;
  case'ff_leap':if(au.lim('ffl',.07)){o('col',e.p,{rate:1.55*r,g:-5,near:.4});F('launch',{rate:1.9*r,g:-7,near:.3})}return true;
  case'ff_warn':F('warn_pull',{rate:1.8,g:1,near:.35});return true;case'ff_in':if(au.lim('ffi',.10))o('col',e.p,{rate:1.9*r,g:-10,near:.45});return true;
  case'ff_down':F('break_metal',{rate:1.7*r,g:-5,near:.25});return true;
  case'bm_up':if(au.lim('bmu',.09))F('inhale',{rate:1.5+.12*(e.i||0),g:-5,near:.4});return true;
  case'bm_boom':F('blast_m',{rate:1.0+.09*Math.min(e.c||0,7),g:1,near:.28});if((e.c||0)>0)o('bell',e.p,{rate:1+.12*Math.min(e.c,7),g:-12,near:.5});return true;
  case'bm_all':au.f('gate_center',null,{rate:1.15,g:-1});return true;
  case'ms_up':o('slam',e.p,{rate:1.6*r,g:-3,near:.45});if(e.n===1){o('groan',e.p,{rate:1.5,g:1,near:.4});au.f('pass_large',null,{rate:.9,g:-2})}return true;
  case'ms_in':o('col',e.p,{rate:.9*r,g:-9,near:.45});return true;case'ms_fire':o('gun',e.p,{rate:1.35*r,g:-2,near:.34});return true;
  case'ms_down':F('blast_l',{rate:.95,g:2,near:.26});o('groan',e.p,{rate:1.2,g:-1,near:.3,delay:.35});return true}return false}}};
