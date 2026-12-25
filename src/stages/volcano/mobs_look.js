// 道中だけの敵3種類(bat・turtle・carrier)と火山弾(magma)の骨の動き・見た目の合図・倒れ方・音。動きは mobs.js。前は -Z
// 立体は assets/boss/volcano_*.bin。骨: bat=body,w1,w2 / turtle=body,head,f,b / carrier=body,w1,w2,bomb(足でつかんだ火山弾)
import{Kit}from'../../kit.js';import{add,sub,mul,mad,norm,cross,qlook,qmul,qaxis,qrot,sat,smooth,lerp,rng}from'../../math.js';import{play}from'./snd.js';
const R=Math.random,S=()=>R()*2-1,HOT=[1,.34,.06],MAG=[1,.05,.42],Z=[0,0,0],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],NO={s:.001};
export const HANG=6.5; // 運び屋の中心から火山弾までの下向きの距離
const CY=-2.5,BR_=[.06,CY-3.99,0]; // 運び屋の絵を下げる量と、その時の火山弾の位置
export function mobForms(M){const k=()=>{const K=new Kit();K.fine=1;return K};
 // 火山弾: 角の立った黒い岩。割れ目が明るく光る
 {const K=k(),r=rng(83),P=[];for(let j=0;j<=7;j++){const w=j/7*3.14159,Q=[];for(let i=0;i<11;i++){const u=i/11*6.28319+(j%2)*.28,t=3.0*(.84+r()*.30);Q.push([Math.sin(w)*Math.cos(u)*t,Math.cos(w)*t,Math.sin(w)*Math.sin(u)*t])}P.push(Q)}for(let j=0;j<7;j++)for(let i=0;i<11;i++){const a=P[j][i],b=P[j][(i+1)%11],c=P[j+1][(i+1)%11],d=P[j+1][i];for(let T of[[a,b,c],[a,c,d]]){let n=cross(sub(T[1],T[0]),sub(T[2],T[0]));if(Math.hypot(...n)<1e-4)continue;if(n[0]*T[0][0]+n[1]*T[0][1]+n[2]*T[0][2]<0)T=[T[0],T[2],T[1]];K.face(T,104,T.map(p=>[p[0]+p[2],p[1]]))}}M.magma=K.out()}
 return M}
// 立体を1つ置く。席が一杯の時は false
// ばね: 行き過ぎてから戻る。撃たれた揺れにも使う
const spr=(e,k,x,w,z,dt)=>{const q=(e.sp_??={})[k]??=[x,0],n=Math.min(4,Math.ceil(dt/.012)),h=dt/(n||1);for(let i=0;i<n;i++){q[1]+=((x-q[0])*w*w-2*z*w*q[1])*h;q[0]+=q[1]*h}return q[0]};
// 羽ばたき 1..-1: 打ち下ろしは速く、引き上げはゆっくり
const beat=a=>{const u=((a/6.28319)%1+1)%1;return u<.36?Math.cos(u/.36*Math.PI):-Math.cos((u-.36)/.64*Math.PI)};
// 撃った時: 0.12秒で一気に振り、ぴたりと止まり、0.7秒かけて戻る
const strike=(t=9)=>t<0?0:t<.12?(t/.12)**2:t<.20?1:1-smooth(.20,.90,t);
// 撃たれた時: 当たった側だけ大きく揺れる。返り値は傾き
const hurt=(e,dt)=>{const q=(e.sp_??={}).h??=[0,0];if(e.flash>.92&&!e.f0){const d=((e.id*7+(e.hn=(e.hn||0)+1))%2?1:-1);q[1]+=d*(q[1]*d>4?0:9);e.hs_=d}e.f0=e.flash>.92;return spr(e,'h',0,21,.30,dt)};
const TS=1.3; // 亀の倍率。長さ23m
const big=(cx,k,id,p,q,loc,all,st,c=1)=>{const B=cx.R?.big,s=B?.S['volcano_'+k];if(!s||s.c>=s.max)return false;B.put('volcano_'+k,B.pose('volcano_'+k,p,q,c,loc),c,all,st||{},id);return true};
const two=(k,g)=>({[k+'R']:g(1),[k+'L']:g(-1)}),yz=(y,z)=>({q:qmul(qaxis(YA,y),qaxis(ZA,z))});
export const mobs=({put})=>{let DB=[];
 // 倒れた体: 焦げて、翼や足が力なく上がり、回りながら落ちる
 const fall=(k,e,v,h=1)=>{DB.push({k,p:e.p.slice(),v,q:qlook(e.f||ZA,0),h,ax:norm([1,.3*S(),.8*S()]),w:(2.2+R()*2.4)*(R()<.5?-1:1),t:0,id:{}});if(DB.length>14)DB.shift()};
 const face=(e,f,y=0)=>{const d=sub(f.p,e.p);return norm([d[0],d[1]*y,d[2]])};
 return{units:{
  // 岩と同じ色なので、輪郭を光らせて胸に火をともす。羽ばたきは肩から先へ遅れて伝わる。急降下の間は翼を後ろへたたむ。縮んだ時に明るくなる
  bat(e,cx){if(!e.on&&!(e.t>.2))return;const dt=cx.dt||0,o=spr(e,'o',e.op||0,17,.42,dt),c=sat(1-o),w=9.5+(e.id%5)*.8,a=cx.time*w+e.ph,ga=e.ga||0,k=strike(e.gt),x=hurt(e,dt);
   // 羽ばたいては滑空する。1.5〜1.9秒の周期で、1羽ずつずれる
   const P=1.5+(e.id*.37%1)*.4,v=((cx.time/P+e.ph)%1+1)%1,gl=Math.max(smooth(.60,.68,v)*(1-smooth(.92,1,v)),ga,k),up=.30+.75*ga-1.25*k,wing=l=>lerp(.10+.56*beat(a-l),up,gl),tip=l=>lerp(-.06+.60*beat(a-l),.12+.45*ga-.95*strike((e.gt??9)-.05),gl),side=s=>x*(s===e.hs_?1.1:.35),q=qmul(qlook(e.f||ZA,(e.roll||0)*1.1+.14*Math.sin(cx.time*2.3+e.ph)+x*.9),qaxis(XA,.12*Math.sin(a+.6)*o*(1-gl)+.42*ga-.50*k-Math.abs(x)*.5)),h=sat(.12+.5*(e.tw||0)+(e.bn?.6:0)+.5*ga);
   big(cx,'bat',e,add(e.p,[0,(-.35*beat(a+.5)*(1-gl)-.5*k)*o,0]),q,{...two('w1',s=>yz(-s*.75*c,s*(o*(wing(0)+side(s))+c*.25))),...two('w2',s=>yz(-s*.95*c,s*(o*(tip(1.0)+side(s)*1.3)-c*.35)))},[Math.max((e.flash||0)*.55,.08+.18*(e.tw||0)*o),0,5+9*h,.3+.7*h]);
   if(cx.dt>0&&o>.3)cx.fx.p(8,add(e.p,qrot(q,[0,.3,-1.6])),Z,.024,2.2+2.6*(e.tw||0)+1.6*ga,0,[1,.70,.30],(2.2+6*(e.tw||0)+9*ga)*o);
   if(cx.dt>0){if(R()<.10+.35*(e.tw||0))cx.fx.p(0,add(e.p,[S()*4,S(),S()*2]),mul(e.v||Z,.5),.6+R()*.5,.13,0,HOT,20);if(e.bn&&R()<.8)cx.fx.p(1,e.p,mul(e.v||Z,.6),.3,2.6,1,HOT,1.6)}},
  // 閉じている間は首と足を甲羅へ引き込む。首を出すと頭を持ち上げ、のどが光る。足は前後が逆にこぐ
  turtle(e,cx){if(!e.armor)return;const{f,fx,time}=cx,dt=cx.dt||0,o=spr(e,'o',e.op||0,15,.45,dt),c=e.ch||0,pull=smooth(0,.55,c),k=strike(e.gt),x=hurt(e,dt),n=Math.max(-.12,1-o),q=qmul(qlook(face(e,f),0),qmul(qaxis(ZA,.06*Math.sin(time*1.1+e.ph)+x*.35),qaxis(XA,.05*Math.sin(time*1.4+e.ph)*(1-pull)+.13*pull-.12*k+.04*o))),hot=e.hot>0?.55+.35*sat(e.hot/2):0,fl=(e.flash||0)*(o>.45||e.hot>0?1:.18),g=time*(3.4+.5*((e.id*.37)%1))+e.ph,m=(.35+.65*o)*(1-.8*pull),L=Math.max(hot,.22+.08*Math.sin(time*2+e.ph));
   const leg=(z,ph)=>s=>({q:qmul(qaxis(YA,s*(.42*Math.sin(g+ph+(s>0?0:.6))*m-z*.45*n)),qaxis(ZA,s*(.20*Math.cos(g+ph)*m+.10))),o:[-s*1.7*n,.5*n,z*-1.3*n]});
   big(cx,'turtle',e,e.p,q,{head:{q:qmul(qaxis(YA,.20*Math.sin(time*1.7+e.ph)*o*(1-pull)+x*.5*o),qaxis(XA,.50*o+.22*pull-.42*k+.05*Math.sin(time*3.6+e.ph-.7)*o*(1-pull)+Math.abs(x)*.6*o)),o:[0,.4*n,3.0*n+1.5*pull-1.3*k]},...two('f',leg(-1,0)),...two('b',leg(1,2.5))},[Math.max(fl,.05),0,4+3*hot,L],{head:[Math.max(fl,.05),0,3+7*c,Math.max(hot,.9*c)]},TS);
   if(cx.dt>0){if(c>0){fx.p(8,e.mo,Z,.024,2+6*c,0,[1,.62,.24],10*c);for(let i=0;i<2;i++){const d=norm([S(),S(),S()]);if(R()<c)fx.p(0,mad(e.mo,d,9),mul(d,-24),.32,.10,0,HOT,24)}}
    const w=qrot(q,[S()*7,0,S()*9]);if(R()<.5&&e.up>-9)fx.p(0,add(e.p,[w[0],-.8,w[2]]),[S()*8,9+R()*12,S()*8],.6+R()*.4,.14,0,HOT,16);if(R()<.10)fx.p(3,add(e.p,[S()*4,4,S()*4]),[S()*3,9,S()*3],1.3,3+R()*3,1.2,[.16,.155,.16],.30)}},
  // 重い羽ばたき。落とす0.45秒前に体を起こして弾が明るくなり、放すと軽くなって速く羽ばたき、上へ逃げる
  carrier(e,cx){const{f,fx,time}=cx,dt=cx.dt||0,o=e.op||0,b=e.b,own=b&&b.st===0&&!b.gone&&b.hp>0,lv=e.lv?sat(e.lv*1.6):0,ga=own?smooth(.05,.6,o):0,k=strike(e.lv||9),x=hurt(e,dt),a=e.fa=(e.fa??e.ph)+dt*(4.0+.6*((e.id*.37)%1)+6.5*smooth(.25,.8,e.lv||0))*(1-ga),hold=Math.max(ga,k),w1=lerp(.08+.42*beat(a),.72*ga-.95*k,hold),w2=lerp(.05+.48*beat(a-.85),.50*ga-1.05*strike((e.lv||9)-.06),hold),side=s=>x*(s===e.hs_?.9:.25),jump=spr(e,'j',e.lv?0:own?0:1.5,7,.35,dt),q=qmul(qlook(face(e,f,.2),(e.roll||0)*.7+.05*Math.sin(time*1.5+e.ph)+x*.6),qaxis(XA,.05*Math.sin(time*1.9+e.ph)*(1-hold)+.30*ga-.34*k+.30*lv*(1-k)-Math.abs(x)*.3)),p=add(e.p,qrot(q,[0,CY-.55*beat(a+.5)*(1-hold)-.7*ga+2.2*k+jump,0])),bl=own?1.4+.8*Math.sin(time*5+e.ph)+4.5*ga:0;
   if(own){e.bp=add(p,qrot(q,BR_));}
   big(cx,'carrier',e,p,q,{...two('w1',s=>({q:qaxis(ZA,s*(w1+side(s)))})),...two('w2',s=>({q:qaxis(ZA,s*(w2+side(s)*1.3))})),bomb:own?{o:[0,-.35*o,0]}:NO},[e.flash||0,0,1+o,.05+.12*o],{bomb:[own?b.flash||0:0,0,bl,own?.25+.5*o:0]});
   if(cx.dt>0&&R()<.35)fx.p(0,add(p,qrot(q,[S()*10,2+S()*2,1.5])),[S()*3,-5,S()*3],.7+R()*.5,.13,0,HOT,18);
   // 落とす先: 火竜の火の玉と同じ、赤紫の縦の筋と輪
   if(e.vt&&!e.lv){const g=add(e.vt.p,[0,4,0]),a=.45+.35*Math.sin(time*18),C=[];for(let i=0;i<=22;i++){const u=i/22*6.28319;C.push(add(g,[Math.cos(u)*10,0,Math.sin(u)*10]))}fx.strip(C,()=>.5,MAG,()=>2.6*a,21,.3);fx.strip([g,add(g,[0,16,0]),add(g,[0,34,0])],()=>.45,MAG,i=>[2.4,2.0,0][i]*a,21,.3)}},
  // 火山弾: つかまれている間は運び屋の骨が描く。放されたら、同じ弾だけを回しながら落とす
  magma(e,cx){if(!e.on&&e.st===0)return;const k=e.st?1:.5;if(e.st){const q=qmul(qaxis(norm([1,.3,.4]),(e.ft||0)*7),qlook(face(e,cx.f),0));if(!big(cx,'carrier',e,e.p,q,{body:NO,bomb:{s:1000,p:e.p}},[0,0,0,0],{bomb:[e.flash||0,0,5,.8]}))put('magma',e.id,e.p,q,.85,[e.flash||0,k,0,(e.id*.37)%1])}
   if(cx.dt>0){const p=e.st?e.p:e.c?.bp||e.p;cx.fx.p(8,p,Z,.024,6,0,HOT,1.7*k);if(R()<.4)cx.fx.p(0,add(p,[S()*2,-2,S()*2]),[S()*3,-8,S()*3],.7,.15,0,HOT,20);if(e.st)cx.fx.trail('mg'+e.id,e.p,1,14,{w:2.0,g:.4,c:HOT,k:21,al:5,L:.3})}}},
 draw(cx){const{dt}=cx;for(const o of DB){o.t+=dt;o.v=mul(add(o.v,[0,-60*dt,0]),1-.5*dt);o.p=add(o.p,mul(o.v,dt));const u=smooth(0,.35,o.t),fl=.12*Math.sin(o.t*22),s1=s=>({q:qaxis(ZA,s*(.85*u+fl))}),s2=s=>({q:qaxis(ZA,s*(.35*u-fl))}),leg=s=>({q:qaxis(ZA,s*(.5*u+fl))});
   big(cx,o.k,o.id,o.p,qmul(qaxis(o.ax,o.w*o.t),o.q),o.k==='turtle'?{head:{q:qaxis(XA,.7*u)},...two('f',leg),...two('b',leg)}:{...two('w1',s1),...two('w2',s2),...(o.k==='carrier'?{bomb:NO}:{})},[Math.max(0,.6-o.t*4),.35+.6*sat(o.t*1.6),1.5,o.h*Math.max(0,.8-o.t*.6)],null,o.k==='turtle'?TS:1);
   if(o.k!=='bat'&&!o.x&&o.t>.55&&dt>0){o.x=1;cx.fx.explode(o.p,o.k==='turtle'?.7:.55)}if(dt>0&&R()<.7)cx.fx.p(1,o.p,mul(o.v,.3),.35,o.k==='bat'?1.4:3.2,1,HOT,1.1)}DB=DB.filter(o=>o.t<(o.k==='bat'?1.1:.62))},
 ev(e,cx){const{f,fx,cam}=cx,run=mul(f.f,(f.vs||0)*.5),fly=k=>add(run,[S()*k,10+R()*k*.7,S()*k]),hot=(p,n,s,r)=>{for(let i=0;i<n;i++)fx.p(0,add(p,[S()*r,S()*r,S()*r]),[S()*s,s*(.2+R()*.8),S()*s],.5+R()*.7,.15+R()*.2,0,HOT,24)};switch(e.t){
  case'bt_fire':fx.strip([e.a,add(mul(add(e.a,e.p),.5),[S()*2,2,S()*2]),e.p],()=>.7,HOT,i=>[3,5,3][i],21,.12);fx.p(1,e.p,run,.35,4,1,HOT,2);break;
  case'bt_down':{fall('bat',e,fly(20));hot(e.p,10,30,2);fx.shock(e.p,20+e.c*4,.24,.6);break}
  case'tt_tink':fx.sparks(add(e.p,[S()*5,5+S()*2,S()*5]),5,norm(sub(f.p,e.p)),34,[1,.72,.40],34);break;
  case'tt_shot':fx.p(8,e.p,Z,.07,12,.2,HOT,6);fx.shock(e.p,26,.2,.7);break;
  case'tt_down':{fall('turtle',e,add(fly(16),[0,14,0]));hot(e.p,30,54,7);fx.shock(e.p,64,.4,1);for(let i=0;i<4;i++)fx.dust(add(e.p,[S()*6,S()*3,S()*6]),1.2,[.10,.095,.095],4);if(cam)cam.sh=Math.max(cam.sh||0,.25);break}
  case'cr_down':fall('carrier',e,fly(18));hot(e.p,14,40,5);break;
  case'mg_boom':fx.explode(e.p,.9);hot(e.p,34,70,4);fx.shock(e.p,92,.42,1.1);for(let i=0;i<9;i++){const d=norm([S(),S()*.7,S()]),a=e.p,b=mad(a,d,16),c=add(mad(a,d,34),[0,-6,0]);fx.strip([a,b,c],()=>.9,HOT,j=>[6,4,0][j],21,.35)}if(cam)cam.sh=Math.max(cam.sh||0,.3);break;
  case'mg_land':hot(add(e.p,[0,3,0]),18,52,5);fx.shock(add(e.p,[0,3,0]),34,.35,.9);break}},
 // 今ある音の高さと重ね方だけで作る
 sound(e,au){const r=.95+R()*.1,p=(k,o)=>play(au,k,e.p,o),f=(...a)=>au.f(...a);switch(e.t){
  case'bt_in':for(let i=0;i<5;i++)p('scream',{g:-13+i,rate:2.0+.2*i,near:.25,delay:i*.08});p('scream',{g:-9,rate:2.1,near:.2});return true;
  case'bt_fire':if(au.lim('btf',.05))p('splash',{g:-9,rate:1.8,near:.25});return true;
  case'bt_down':if(au.lim('btd',.05))p('scream',{g:-10,rate:2.3+.08*Math.min(e.c,8),near:.25});return true;
  case'tt_tink':if(au.lim('ttk',.07))p('clank',{g:-4,rate:.75*r,near:.25});return true;
  case'tt_open':if(au.lim('tto',.2)){p('snap',{g:-9,rate:1.5,near:.22});p('swell',{g:-6,rate:1.25,near:.22})}return true;
  case'tt_shot':p('splash',{g:1,rate:.8,near:.22});return true;
  case'tt_down':p('snap',{g:4,rate:.9,near:.2});p('roar',{g:-6,rate:1.7,near:.2});return true;
  case'cr_in':f('pass_large',null,{rate:1.15,g:0});p('scream',{g:-3,rate:.95,near:.25});return true;
  case'cr_aim':if(au.lim('cra',.2))f('warn_pull',e.p,{rate:1.7,near:.3,g:-2});return true;
  case'cr_drop':p('scream',{g:-6,rate:1.35*r,near:.25});p('snap',{g:-9,rate:1.6,near:.25});return true;
  case'cr_down':p('scream',{g:-2,rate:.72*r,near:.25});p('crack',{g:-6,rate:1.3,near:.25});return true;
  case'mg_boom':if(au.lim('mgb',.06)){f('blast_l',e.p,{rate:1.1*r,near:.3,g:1});p('erupt',{g:-5,rate:1.7,near:.25})}return true;
  case'mg_land':p('crack',{g:0,rate:.8,near:.22});return true}return false}}};
