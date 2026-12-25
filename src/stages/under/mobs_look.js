// 道中だけの敵3種類の骨の動き・合図・倒れ方。動きは mobs.js。立体は assets/boss/under_*.bin(前=-z 上=+y)
import{add,sub,mul,mad,dot,norm,cross,qmul,qaxis,qrot,sat,smooth,lerp,mix3}from'../../math.js';
const R=Math.random,S=()=>R()*2-1,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],AMB=[1,.56,.16],GOLD=[1,.80,.38];
const bas=(f,u)=>{const z=mul(f,-1),x=norm(cross(Math.abs(dot(u,z))>.97?[.3,.1,1]:u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];if(t>0){const s=Math.sqrt(t+1)*2;return[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;return[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;return[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;return[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]};
const spr=(e,k,x,w,z,dt)=>{const q=(e.sp_??={})[k]??=[x,0],n=Math.min(4,Math.ceil(dt/.012)),h=dt/(n||1);for(let i=0;i<n;i++){q[1]+=((x-q[0])*w*w-2*z*w*q[1])*h;q[0]+=q[1]*h}return q[0]};
const strike=(t=9)=>t<0?0:t<.12?(t/.12)**2:t<.20?1:1-smooth(.20,.90,t);
const hurt=(e,dt)=>{const q=(e.sp_??={}).h??=[0,0];if(e.flash>.92&&!e.f0){const d=((e.id*7+(e.hn=(e.hn||0)+1))%2?1:-1);q[1]+=d*(q[1]*d>4?0:9);e.hs_=d}e.f0=e.flash>.92;return spr(e,'h',0,21,.30,dt)};
const step=a=>{const s=Math.sin(a);return s*(1.2-.2*s*s)}; // 足: 端で少し止まる
let DB=[];const has=(cx,k)=>{const s=cx.R.big?.S['under_'+k];return s&&s.c<s.max};
const big=(cx,k,id,p,q,loc,all,st,c=1)=>{if(!has(cx,k))return false;const B=cx.R.big;B.put('under_'+k,B.pose('under_'+k,p,q,c,loc),c,all,st||{},id);return true};
// 立体が無い時の代わり(今ある形)
const spare=(add_,e,q,k)=>add_('r_lurk',e.id,e.p,q,k,[e.flash||0,0,0,0]);
export const reset=()=>{DB=[]};
export function down(e){if(!['spider','beetle','lizard'].includes(e.k))return;if(e.k==='spider'&&DB.length>10)DB.shift();DB.push({k:e.k,p:e.p.slice(),v:add(mul(e.v||[0,0,0],.35),[S()*10,12+R()*8,S()*10]),q:e.q_||[0,0,0,1],ax:norm([1,.4*S(),.9*S()]),w:(2+R()*2.2)*(R()<.5?-1:1),t:0,L:e.k==='spider'?.55:.75,id:{},a:e.k==='beetle'?1:.3})}
export const units=add_=>({
 spider(e,cx){if(!e.w0)return;const{f,fx,time}=cx,dt=cx.dt||0,b=mul(f.f,-1),lp=e.a==='leap',ct=e.a==='cut',x=hurt(e,dt),o=spr(e,'o',e.a==='fold'?0:lp?1.25:ct?.4:1,15,.42,dt),r=e.rz||0,k=lp?sat(e.at/.12):0,w=1.5+(e.id%5)*.14,a=time*(6.283/w)+e.ph;
  // 糸の先で頭を下に向けて下がる。飛びつく時は頭を自機へ向ける
  const h=lp?norm(mix3([0,-1,0],norm(sub(f.p,e.p)),k)):ct?norm([Math.sin(e.at*7),-1,Math.cos(e.at*6)*.6]):norm(add([0,-1,0],mul(b,.30+.45*r))),q=e.q_=qmul(bas(h,lp?norm(add(b,[0,.8,0])):b),qaxis(Z,.10*Math.sin(a*.5)+x*.6)),leg=(ph,s,g)=>s*(1.15*(1-o)+g+.13*step(a-ph)+x*(s===e.hs_?.9:.2)+(ct?.5*Math.sin(time*34+ph*3):0));
  const t=.75*r-.95*k,L={gR:{q:qaxis(Z,leg(0,1,t))},gL:{q:qaxis(Z,leg(.9,-1,t))},qR:{q:qaxis(Z,leg(1.5,1,-.35*r-.5*k))},qL:{q:qaxis(Z,leg(2.4,-1,-.35*r-.5*k))}},g=.8+3.2*r+2*k;
  if(!big(cx,'spider',e,e.p,q,L,[(e.flash||0)*.6,0,g,0]))spare(add_,e,q,1.4);
  if(!lp&&!ct&&e.tp0){const tl=mad(e.p,h,-5.0),n=8,P=[];for(let i=0;i<=n;i++){const u=i/n;P.push([lerp(tl[0],e.tp0[0],u)+Math.sin(u*3.14)*.5*Math.sin(time*2+e.ph),lerp(tl[1],e.tp0[1],u),lerp(tl[2],e.tp0[2],u)])}fx.strip(P,()=>.15,[.72,.84,1],()=>1.1+1.6*r,20,.3)}
  if(dt>0&&(r>.2||k))fx.p(8,mad(e.p,h,3.6),[0,0,0],.05,2.4+2*r,0,AMB,6*r+3*k)},
 beetle(e,cx){if(!e.armor)return;const{f,fx,time}=cx,dt=cx.dt||0,o=spr(e,'o',e.op||0,19,.40,dt),pr=e.pr||0,k=strike(e.gt),x=hurt(e,dt),tk=e.tk=Math.max(0,(e.tk||0)-dt),bk=mul(f.f,-1),b=time*3.6+e.ph;
  // 背をこちらへ向け、頭を上にして飛ぶ。開く前に体を縮め、開くと反って腹を見せる
  const up=norm(add(mul(bk,1),[0,.42-.25*o,0])),h=norm(add([0,1,0],mul(f.f,.42))),q=e.q_=qmul(bas(h,up),qmul(qaxis(Z,(e.roll||0)*.7+.07*Math.sin(b*.5)+x*.5+pr*.05*Math.sin(time*62)),qaxis(X,.10*Math.sin(b*.5+.6)-.16*pr+.22*o-.20*k))),fw=o*.10*Math.sin(time*58+e.ph),sh=s=>({q:qmul(qaxis(Y,s*(-.10*pr+1.02*o+fw)),qaxis(Z,s*(.42*o+fw*.6)))}),lg=(ph,s,g)=>({q:qaxis(Y,s*(g*o-.18*pr+.12*step(b-ph)+(s===e.hs_?x*.8:0)))});
  const p=add(e.p,add([0,.7*Math.sin(b*.5+1),0],mul(bk,-2.4*k+1.5*pr))),g=.25+1.8*pr+4.2*o+(o>.4?1.2*Math.sin(time*16):0);
  if(!big(cx,'beetle',e,p,q,{sR:sh(-1),sL:sh(1),gR:lg(0,1,-.35),gL:lg(.7,-1,-.35),qR:lg(1.3,1,.4),qL:lg(2.0,-1,.4)},[(e.flash||0)*(o>.4?.7:.12),0,g,0],{sR:[(e.flash||0)*.10+tk*2,0,.2,0],sL:[(e.flash||0)*.10+tk*2,0,.2,0]}))spare(add_,e,q,2.2);
  if(dt>0&&o>.25)fx.p(8,add(p,qrot(q,[0,2.4,4.6])),[0,0,0],.04,3.6*o,0,AMB,5*o);if(dt>0&&pr>.3&&R()<.4)fx.p(3,add(p,qrot(q,[S()*6,2,S()*6])),[S()*5,-12,S()*5],.7,.5+R(),1.2,[.32,.30,.27],.35)},
 lizard(e,cx){if(!e.wn)return;const{f,fx,time}=cx,dt=cx.dt||0,x=hurt(e,dt),lp=e.a==='leap',hd=e.a==='hide',rn=e.a==='run',sh=e.a==='show'||e.a==='wake',a=rn?time*21:time*3.4+e.ph,m=spr(e,'m',rn?1:lp?.7:hd?0:.28,16,.5,dt),lk=spr(e,'k',sh?1:0,20,.35,dt),et=e.a==='eat'?smooth(0,.25,e.at)*(1-smooth(.42,.55,e.at)):0,n=e.wn,d=e.wd||f.f,k=lp?sat(e.at/.16):0;
  const F0=norm(mad(d,n,-dot(d,n))),h=lp?norm(mix3(F0,norm(sub(f.p,e.p)),k)):norm(mad(F0,n,.34*lk-.25*et)),q=e.q_=qmul(bas(h,lp?norm(mix3(n,[0,1,0],k*.7)):n),qmul(qaxis(Y,.16*m*Math.sin(a)+x*.4),qaxis(Z,x*.4))),lg=(ph,s)=>({q:qmul(qaxis(Y,s*.62*m*step(a+ph)+(s===e.hs_?x:0)),qaxis(Z,s*(lp?.55*k:0)))}),tl=i=>({q:qaxis(Y,(hd?.26:.10)+(.10+.34*m+.25*lk)*Math.sin(a*(rn?1:.6)-.7-i*.75)-(lp?.1:0))});
  const g=hd?.18+.10*Math.sin(time*1.1+e.ph):sh?2.6*sat(e.at*8):e.a==='full'?3.2+.8*Math.sin(time*9):1.0+1.6*et;
  if(!big(cx,'lizard',e,lp?e.p:mad(e.p,n,.9*lk),q,{fR:lg(0,1),bL:lg(.4,-1),fL:lg(3.14,-1),bR:lg(3.54,1),t1:tl(0),t2:tl(1),t3:tl(2)},[(e.flash||0)*.6+(sh?.5*(1-sat(e.at*4)):0),0,g,0]))spare(add_,e,q,1.8);
  if(dt>0&&(e.a==='full'||sh))fx.p(8,mad(e.p,n,3),[0,0,0],.04,3.4,0,GOLD,(e.a==='full'?4:6)*(sh?sat(e.at*8):1))}});
// 倒れた体: 力が抜けて羽や脚が開き、焦げながら傾いて落ち、0.5〜0.75秒後に砕ける
export function bodies(cx){const{fx,dt}=cx;for(const b of DB){if(dt>0){b.t+=dt;b.v[1]-=46*dt;b.p=mad(b.p,b.v,dt);b.q=qmul(qaxis(b.ax,b.w*dt*Math.min(1,b.t*4)),b.q);if(R()<.7)fx.p(3,b.p,[S()*5,6+R()*8,S()*5],.8,1.2+R()*1.4,1.6,[.16,.14,.12],.5);if(b.t>b.L&&!b.x){b.x=1;fx.sparks(b.p,b.k==='spider'?10:22,[0,1,0],70,AMB,34);fx.dust(b.p,b.k==='spider'?.7:1.3,[.30,.28,.25],7);fx.X.boom(b.p,b.k==='spider'?.42:.78,mul(b.v,.3),{den:.55,L:.45})}}
  if(b.x)continue;const u=smooth(0,.35,b.t),W=s=>({q:qaxis(Z,s*.9*u)}),V=s=>({q:qmul(qaxis(Y,s*1.2*u),qaxis(Z,s*.5*u))}),L=b.k==='spider'?{gR:W(1),gL:W(-1),qR:W(1),qL:W(-1)}:b.k==='beetle'?{sR:V(-1),sL:V(1),gR:W(-.6),gL:W(.6),qR:W(-.6),qL:W(.6)}:{fR:W(.8),fL:W(-.8),bR:W(.8),bL:W(-.8),t1:{q:qaxis(Y,.4*u)},t2:{q:qaxis(Y,.5*u)},t3:{q:qaxis(Y,.6*u)}};big(cx,b.k,b.id,b.p,b.q,L,[.7*(1-sat(b.t*7)),.15+.75*sat(b.t/b.L),1.5*(1-u),0],{},1)}DB=DB.filter(b=>!b.x)}
export function lights(Ls,cx){let n=0;for(const e of cx.f.E){if(Ls.length>=58)break;/* 近い4体だけ、自機の側の上から弱い白い光を当てて形を読ませる */if(n<4&&(e.k==='spider'&&e.a!=='fold'||e.k==='beetle'||e.k==='lizard'&&e.a!=='hide')&&e.rc&&e.rc[0]>12&&e.rc[0]<250){n++;Ls.push({p:add(mad(e.p,cx.f.f,-17),[7,15,0]),r:e.k==='spider'?46:60,c:e.k==='spider'?[1100,1200,1400]:[2100,2250,2600]})}if(e.k==='beetle'&&e.op>.3)Ls.push({p:mad(e.p,cx.f.f,-7),r:70,c:mul(AMB,2600*e.op)});else if(e.k==='lizard'&&(e.a==='show'||e.a==='full'||e.a==='eat')&&e.wn)Ls.push({p:mad(e.p,e.wn,8),r:75,c:mul(GOLD,2400)});else if(e.k==='spider'&&(e.rz||0)>.4)Ls.push({p:mad(e.p,cx.f.f,-6),r:46,c:mul(AMB,900*e.rz)})}}
export const HINT=[['spider','小グモは、糸を撃つと落ちる'],['beetle','岩の羽が開いて、腹が光った時だけ通る'],['lizard','灯すと水晶のトカゲが正体を出す　倒すと灯りが戻る']];
