// 蜂・カマキリ・食虫植物の姿と動く部分・合図・音。形は Tripoの立体(assets/boss/jungle_<名前>)、骨の向きは 前=-z 上=+y 右=+x
// 動きの時間は 手本から取った基準.md の2節: 溜め→一気に振る→ぴたりと止まる→余韻。胴→付け根→先の順に遅れる
import{add,sub,mul,mad,norm,cross,dot,dist,sat,lerp,clamp,smooth,qrot,qmul,qaxis,qlook}from'../../math.js';import{OPEN,HOLD,DOWN as DT}from'./mobs.js';
const R=Math.random,S=()=>R()*2-1,Z=[0,0,0],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],AMB=[1,.50,.12],HOT=[1,.62,.24],SC={hornet:1.45,mantis:1.6,trap:1.35};
// 時刻表 [[時刻,値,緩急]…]。緩急が正なら加速して止まる、負なら減速して入る、無ければなめらか
export const key=(t,K)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0]){const[a,x]=K[i-1],[b,y,p=0]=K[i],u=(t-a)/(b-a);return x+(y-x)*(p>0?u**p:p<0?1-(1-u)**-p:u*u*(3-2*u))}return K.at(-1)[1]};
// ばね: 遅れて付いていき、行き過ぎてから戻る
export const spr=(o,k,to,w,z,dt)=>{let x=o[k]??to,v=o[k+'v']||0;const n=Math.max(1,Math.ceil(dt*w/.4)),h=dt/n;for(let i=0;i<n;i++){v+=(w*w*(to-x)-2*z*w*v)*h;x+=v*h}o[k]=x;o[k+'v']=v;return x};
const idle=(t,T,d=0)=>{const a=(t-d)/T*6.2832;return Math.sin(a+.45*Math.sin(a))};
const jolt=(o,e,dt,k)=>{const fl=e.flash||0;if(fl>.8&&(o.fl||0)<=.8){o.hs=R()<.5?-1:1;o.rxv=(o.rxv||0)+7*k;o.rzv=(o.rzv||0)+o.hs*6*k}o.fl=fl;spr(o,'rx',0,22,.32,dt);spr(o,'rz',0,19,.30,dt)};
let CP=[],nD=0;
const room=(R_,k)=>{const s=R_.big?.S['jungle_'+k];return s&&s.c<s.max},big=(cx,k,p,q,loc,all,st,id)=>{const B=cx.R.big,n='jungle_'+k,c=SC[k];B.put(n,B.pose(n,p,q,c,loc),c,all,st||{},id)};
// 腕の形: g=1 で鎌を閉じて胸を隠す、r=1 で振りかぶる、k=1 で振り切る
const arms=(g,r,k,lag=[0,0])=>{const L={};for(const[n,x]of[['R',1],['L',-1]]){L['a1'+n]={q:qmul(qaxis(YA,x*(.95*g-.42*r+1.18*k)),qaxis(ZA,x*(.10*g+.42*r-.30*k+lag[0])))};L['a2'+n]={q:qmul(qaxis(ZA,x*(.42*g-.10*r+.30*k+lag[0])),qaxis(YA,x*(.55*g+.55*k)))};L['a3'+n]={q:qaxis(ZA,x*(-.88*g+.62*r-.12*k+lag[1]))}}return L};
export const units=({burnt,put})=>({
 hornet(e,cx){if(e.nw||e.gone)return;const{dt,time:t,f}=cx,o=e.nv_||={},h=t+e.id*.37,T=1.5*(1+.05*(e.id%5));jolt(o,e,dt,1.1);const cu=spr(o,'cu',e.cu||0,22,.42,dt),b=burnt(e,f),d=norm(sub(f.p,e.p)),fw=norm(add(mul(e.f||[0,0,1],1-.9*cu),mul(d,.35+cu))),q=qmul(qlook(fw,(e.roll||0)*.7),qmul(qaxis(XA,o.rx-.30*cu+.08*idle(h,T,.05)),qaxis(ZA,o.rz))),p=add(e.p,[0,.5*idle(h,T),0]),/* 羽: 目に見える速さの震えに、速い細かい震えを重ねる */fl=Math.sin(h*61+e.id)*.52+.10*Math.sin(h*23),op=spr(o,'op',1,15,.38,dt);
  if(!room(cx.R,'hornet'))return;big(cx,'hornet',p,q,{wR:{q:qmul(qaxis(YA,-.9*(1-op)),qaxis(ZA,.12+fl))},wL:{q:qmul(qaxis(YA,.9*(1-op)),qaxis(ZA,-.12-fl))},ab:{q:qmul(qaxis(XA,.16+.12*idle(h,T,.22)+1.25*cu+Math.abs(o.rx)*.6),qaxis(YA,.12*idle(h,T*1.3,.3)))}},[e.flash||0,b,1.1+3*cu,0],0,e.id);
  if(dt>0&&cu>.25){const n=add(p,qrot(q,[0,-4.6*SC.hornet,-1.5]));cx.fx.p(8,n,e.v||Z,.024,2+3*cu,0,AMB,4*cu)}},
 mantis(e,cx){if(e.nw||!e.st||e.gone)return;const{dt,time:t,f,fx}=cx,o=e.nv_||={},h=t+e.id*.41,T=1.9;jolt(o,e,dt,.7);
  // 閉じる・開く・振る。開きは0.25秒で行き過ぎてから止まり、振りは0.12秒で止まる
  const a=e.at||0,cut=e.st==='cut',aim=e.st==='aim',K=cut?key(a,[[0,0],[.12,1,2.2],[.30,1],[HOLD,.0]]):0,r=aim?key(a,[[0,0],[.26,1.15,-2.2],[.40,1],[OPEN-.12,1],[OPEN,1.18]]):cut?key(a,[[0,1.18],[.07,0,1.6]]):e.st==='burn'?.85+.15*Math.sin(t*26):0,g=spr(o,'g',e.st==='guard'||e.st==='in'?1:0,e.op?24:11,e.op?.55:.6,dt),lg=[.05*idle(h,T,.18),.08*idle(h,T,.34)],b=burnt(e,f);
  const d=norm(sub(f.p,e.p)),q=qmul(qlook(d,(e.roll||0)*.5+.10*Math.sin((e.ph_||0)*1.15+1.2)*(1-(e.sw||0))),qmul(qaxis(XA,o.rx+.22*r-.42*K+.03*idle(h,T,.08)),qaxis(ZA,o.rz))),p=add(e.p,qrot(q,[0,.5*idle(h,T)*(1-(e.sw||0)),2.6*r-5.5*K])),l=qrot([-q[0],-q[1],-q[2],q[3]],norm(sub(f.p,p))),lamp=e.op?1.4+3.2*sat(aim?a/OPEN:1-a/HOLD)+.6*Math.sin(t*31):.30;o.p=p;o.q=q;
  if(!room(cx.R,'mantis'))return;big(cx,'mantis',p,q,{...arms(g,r,K,lg),head:{q:qmul(qaxis(YA,clamp(Math.atan2(-l[0],-l[2]),-.5,.5)+.22*idle(h,T*1.4,.4)*(1-r)),qaxis(XA,-.12*r+.2*K+.06*idle(h,T,.3)))}},[e.flash||0,b*.7,lamp,0],0,e.id);
  if(dt>0){const c=add(p,qrot(q,[0,-.2,-2.4]));if(e.op)fx.p(8,c,e.v||Z,.024,5+7*sat(aim?a/OPEN:1),0,AMB,2.4);if(cut&&a<.13)for(const x of[1,-1])for(let i=0;i<3;i++)fx.p(8,add(p,qrot(q,[x*(13-9*a/.13-i),6-14*a/.13,-6-10*a/.13])),e.v||Z,.10,3.2,0,HOT,3)}},
 trap(e,cx){if(!e.st||e.gone)return;const{dt,time:t,f,fx}=cx,o=e.nv_||={},h=t+e.tn;jolt(o,e,dt,.6);const a=e.at||0,ds=e.s-f.s;if(ds>900)return;
  // 口: 0.45秒かけて開き、行き過ぎて止まる。噛む時は0.09秒で閉じ、少し跳ね返る
  const cl=e.st==='bite'?key(a,[[0,.05],[.09,1.06,2.4],[.16,.96],[.24,1]]):spr(o,'cl',e.st==='open'?.04:.93+.03*idle(h,2.4),e.st==='open'?13:9,.45,dt);if(e.st==='bite')o.cl=cl;const b=burnt(e,f),d=norm(sub(f.p,e.p)),bk=mul(f.dir(e.s),-1),q=qmul(qlook(norm(add(mul(bk,1),mul(d,ds>8?.8:0))),.10*Math.sin(h*1.1)),qmul(qaxis(XA,o.rx+.05*idle(h,2.6)-(e.st==='open'?.12:0)),qaxis(ZA,o.rz))),p=e.p,op=1-sat(cl);
  if(!room(cx.R,'trap'))return;big(cx,'trap',p,q,{jR:{q:qaxis(YA,1.42*cl)},jL:{q:qaxis(YA,-1.42*cl)},core:{s:1+.10*op*Math.sin(t*9)}},[e.flash||0,b,.2,0],{core:[e.flash||0,b*.5,.15+op*(2.6+.8*Math.sin(t*13)),0]},e.id);
  put('jg_stem',add(p,qrot(q,[0,-6.5*SC.trap,-.5*SC.trap])),qaxis(YA,e.tn),1,[1,(e.id*.377)%1,0,b],'st'+e.id);if(dt>0&&op>.4&&ds>0){const c=add(p,qrot(q,[0,1,-3]));fx.p(8,c,Z,.024,6+3*Math.sin(t*13),0,AMB,2.2*op);if(R()<.5)fx.p(6,add(c,[S()*6,S()*5,S()*6]),[S()*4,3+S()*4,S()*4],1.1,.22,0,[1,.8,.4],1)}}});
// 倒れた体: 力が抜けて部位が開き、傾いて落ちてから爆ぜる
export function corpses(cx){const{dt,fx,R:Rr}=cx;for(const c of CP){c.t+=dt;c.v=add(c.v,[0,-52*dt,0]);if(c.k!=='trap')c.p=mad(c.p,c.v,dt);const a=smooth(0,DT[c.k]*.8,c.t),fl=.3+.7*(1-a),q=qmul(c.q,qmul(qaxis(ZA,c.s*(c.k==='hornet'?5:1.1)*c.t),qaxis(XA,(c.k==='trap'?.9:-.8)*a)));if(room(Rr,c.k)){const loc=c.k==='hornet'?{wR:{q:qaxis(ZA,-.9*a)},wL:{q:qaxis(ZA,.5*a)},ab:{q:qaxis(XA,-.5*a)}}:c.k==='mantis'?{...arms(0,-.6*a,0,[-.5*a,.5*a]),head:{q:qaxis(XA,-.5*a)}}:{jR:{q:qaxis(YA,-.35*a)},jL:{q:qaxis(YA,.15*a)},core:{s:1-.8*a}};big(cx,c.k,c.p,q,loc,[fl*.5*(c.t<.1?1:0),.35+.6*a,1-a,.35*(1-a)],0,c.id)}
  if(dt>0&&R()<.8){fx.p(1,add(c.p,[S()*3,S()*3,S()*3]),mul(c.v,.3),.35,2.6+2*R(),1.6,[1,.42,.10],1);if(R()<.4)fx.p(2,c.p,[S()*4,8,S()*4],1.1,3.4,2.4,[.115,.095,.08],.3)}
  if(c.u.kv)c.u.kv.p=c.p;if(c.t>DT[c.k]){c.gone=1;const z={hornet:.4,mantis:1.2,trap:1.0}[c.k];if(z>.5)fx.X.boom(c.p,z,mul(c.v,.4),{air:1,few:1});for(let i=0;i<10*z;i++)fx.p(23,add(c.p,[S()*4,S()*4,S()*4]),[S()*34,S()*30,S()*34],1.2+R(),.35+.5*R(),0,R()<.4?[.60,.36,.12]:[.12,.16,.04],1)}}CP=CP.filter(c=>!c.gone)}
export const reset=()=>{CP=[]};
export function ev(e,cx){const{f,fx}=cx;switch(e.t){
 case'mob_down':{const u=e.u;if(CP.length<14)CP.push({u,k:e.k_,p:e.p,q:u.nv_?.q||qlook(e.f,0),v:mul(e.v,.75),t:0,s:R()<.5?-1:1,id:'jc'+(nD++)});for(let i=0;i<8;i++)fx.p(20,e.p,[S()*40,S()*30+10,S()*40],.8,.10,0,[1,1,1],34);break}
 case'hv_in':for(let i=0;i<26;i++)fx.p(23,add(e.p,[S()*7,S()*6,S()*7]),[S()*34,10+S()*24,S()*34],1.6,.5+.5*R(),0,R()<.5?[.86,.42,.10]:[.80,.70,.42],1);fx.p(8,e.p,Z,.14,18,0,AMB,3);break;
 case'hv_shot':fx.p(8,e.p,Z,.08,8,0,HOT,5);break;
 case'mt_cut':fx.shock?.(e.p,34,.22,.6);break;
 case'tp_open':for(let i=0;i<14;i++)fx.p(23,add(e.p,[S()*9,S()*6,S()*9]),[S()*20,S()*16,S()*20],1.2,.5,0,[.10,.14,.03],1);break;
 case'tp_bite':for(let i=0;i<10;i++)fx.p(0,add(e.p,[S()*4,S()*7,S()*4]),[S()*46,S()*30,S()*46],.35,.07,0,HOT,14);break}}
export function sound(e,f,au){const r=()=>.94+R()*.12;switch(e.t){
 case'hv_in':f('pass_small',e.p,{rate:.55,g:4,near:.35});f('pass_small',e.p,{rate:1.9,g:1,near:.35,delay:.06});f('debris_ice',e.p,{rate:.6,g:-3,near:.3});return true;
 case'hv_shot':f('release',e.p,{rate:1.7*r(),g:-4,near:.4});return true;
 case'mt_in':f('pass_large',e.p,{rate:.8,g:2,near:.35});f('break_rock',e.p,{rate:1.5,g:-4,near:.35,delay:.25});return true;
 case'mt_open':f('warn_pull',e.p,{rate:1.15,g:4,near:.45});f('break_rock',e.p,{rate:2.0,g:-3,near:.4});return true;
 case'mt_cut':f('pass_small',e.p,{rate:1.25,g:5,near:.45});f('pass_small',e.p,{rate:.9,g:3,near:.45,delay:.03});return true;
 case'tp_open':if(au.lim('tpo',.06)){f('warn_pull',e.p,{rate:.8,g:4,near:.45});f('debris_rock',e.p,{rate:1.5,g:-3,near:.4})}return true;
 case'tp_bite':f('break_rock',e.p,{rate:.9*r(),g:e.hit?6:2,near:.45});f('blast_s',e.p,{rate:.7,g:e.hit?3:-2,near:.4});return true;
 case'mob_down':f(e.k_==='hornet'?'break_ice':'break_rock',e.p,{rate:(e.k_==='hornet'?1.5:.95)*r(),g:e.k_==='hornet'?-2:3,near:.3});f('launch',e.p,{rate:e.k_==='hornet'?1.1:.7,g:-4,near:.3});return true}
 return false}
