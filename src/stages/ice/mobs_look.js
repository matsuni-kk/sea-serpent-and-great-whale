// 足した敵3種(seal・wolf・bat)と落ちるつらら(icicle)の骨の動き・合図・倒れ方・音。動きの元は mobs.js。前は -Z
// 立体は assets/boss/ice_*.bin。骨: seal=body,wR,wL,tail / wolf=body,head,tail,fL,fR,bR,bL / bat=body,w1,w2,icicle(足でつかんだつらら)
import{Kit}from'../../kit.js';import{add,sub,mul,mad,norm,cross,dot,dist,qlook,qmul,qaxis,qrot,sat,smooth,lerp,clamp,rng}from'../../math.js';import{M,cry,chunk}from'./form.js';import{slopeV}from'./foes.js';
const R=Math.random,S=()=>R()*2-1,Z=[0,0,0],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],NO={s:.001},HOT=[1,.42,.12],RAY=[1,.13,.40],ICE=[.62,.88,1],SNOW=[2.0,2.12,2.3]; // 粉雪は面の明るさで受けるので、白く見える値まで上げる
const WS=1.25,BS=1.15,TAU=6.28319; // 狼とコウモリの倍率
export function mobForms(o){const r=rng(61);let k;
 // 狼の氷の鎧: 背と肩と腰に、後ろへ流れる透けた結晶。割れると無くなる
 k=new Kit();for(let i=0;i<11;i++){const u=i/10,z=lerp(-5.4,4.4,u);cry(k,[(r()-.5)*1.5,lerp(3.3,1.6,u),z],[(r()-.5)*.8,1,.65+.5*u],2.5+r()*1.7,.62+r()*.35,M.ice,r,5,.42)}
 for(const e of[-1,1]){for(const[x,y,z,L,w]of[[2.3,1.5,-4.4,4.8,1.25],[2.7,.5,-2.7,4.4,1.05],[2.4,-.4,-4.2,3.2,.9],[1.9,1.0,1.6,3.9,1.05],[2.0,.1,2.9,3.5,.9]])cry(k,[e*x*.8,y,z],[e*(.55+r()*.2),.55+.25*r(),.75],L,w,M.ice,r,5,.45);chunk(k,[e*2.5,.4,-3.3],[.42,1.7,1.5],M.ice,r,p=>[p[0],p[1],p[2]]);chunk(k,[e*1.9,.3,2.4],[.38,1.4,1.3],M.ice,r,p=>[p[0],p[1],p[2]])}o.wf_a=k.out();
 k=new Kit();for(let i=0;i<4;i++)cry(k,[(i-1.5)*.55,1.7,.2+i%2*.5],[(i-1.5)*.35,1,.9],2.5+r()*1.2,.5,M.ice,r,5,.4);for(const e of[-1,1])for(let i=0;i<2;i++)cry(k,[e*1.3,.7-i*.9,.3],[e*.85,.15-i*.3,.9],2.3+r(),.5,M.ice,r,5,.4);o.wf_h=k.out();
 // 落ちるつらら
 k=new Kit();cry(k,[0,4.4,0],[0,-1,0],10.2,1.25,M.ice,r,7,.14);for(let i=0;i<6;i++){const a=i/6*TAU;cry(k,[Math.cos(a)*.7,4.6,Math.sin(a)*.7],[Math.cos(a)*.22,-1,Math.sin(a)*.22],2.6+r()*2.6,.5,M.ice,r,5,.2)}o.icl=k.out();return o}
// ばね: 行き過ぎてから戻る
export const spr=(e,k,x,w,z,dt,x0=x)=>{const q=(e.sp_??={})[k]??=[x0,0],n=Math.min(4,Math.ceil(dt/.012)),h=dt/(n||1);for(let i=0;i<n;i++){q[1]+=((x-q[0])*w*w-2*z*w*q[1])*h;q[0]+=q[1]*h}return q[0]};
// 羽ばたき 1..-1: 打ち下ろしは速く、引き上げはゆっくり
export const beat=a=>{const u=((a/TAU)%1+1)%1;return u<.36?Math.cos(u/.36*Math.PI):-Math.cos((u-.36)/.64*Math.PI)};
// 放った時: 0.12秒で一気に振り、止まり、0.7秒かけて戻る
export const strike=(t=9)=>t<0?0:t<.12?(t/.12)**2:t<.20?1:1-smooth(.20,.90,t);
// 撃たれた時: 当たった側へ揺れて戻る
export const hurt=(e,dt)=>{const q=(e.sp_??={}).h??=[0,0];if(e.flash>.92&&!e.f0||e.ah){const d=(e.id*7+(e.hn=(e.hn||0)+1))%2?1:-1;q[1]+=d*(q[1]*d>4?0:e.ah?4:9);e.hs_=d;e.ah=0}e.f0=e.flash>.92;return spr(e,'h',0,21,.30,dt)};
const two=(k,g)=>({[k+'R']:g(1),[k+'L']:g(-1)}),rx=a=>({q:qaxis(XA,a)});
const big=(cx,k,id,p,q,loc,all,st,c=1)=>{const B=cx.R?.big,s=B?.S['ice_'+k];if(!s||s.c>=s.max)return null;const W=B.pose('ice_'+k,p,q,c,loc);B.put('ice_'+k,W,c,all,st||{},id);return W};
// 地面に沿った向き。上は斜面の面の向き
const stand=(f,e)=>{const ds=e.rc?.[0]||0,l=e.rc?.[1]||0,s=f.s+ds,d=f.dir(s),r=norm(cross(d,YA)),k=(slopeV(f,s,l+4)-slopeV(f,s,l-4))/8;return[d,norm(mad(YA,r,-k))]};
export const mobs=({put,shards,line,ring})=>{let DB=[],SP=[];
 const fall=(k,e,v,T,st)=>{DB.push({k,p:e.p.slice(),v,q:e.q_||qlook(e.f||ZA,0),ax:norm([1,.4*S(),.7*S()]),w:(3+R()*2.5)*(R()<.5?-1:1),t:0,T,st,id:{}});if(DB.length>12)DB.shift()};
 const spray=(cx,p,v,n,w)=>{for(let i=0;i<n;i++)cx.fx.p(2,add(p,[S()*w,S(),S()*w]),add(v,[S()*9,6+R()*9,S()*9]),.45+R()*.4,1.3+R()*1.7,1.8,SNOW,.34)};
 // 当たる場所の輪と、敵からそこへの細い弧。輪は時間が来るほど縮んで濃くなる
 const mark=(cx,e)=>{const{f,fx,time,cam}=cx,w=e.wj;if(!w||w.did||f.phase!=='play')return;const u=sat(w.t/w.T),c=f.P(f.s,w.l,w.h),r=lerp(15,6.2,u),a=(1.2+3.4*u)*(u>.7?.6+.4*Math.sin(time*55):1),rt=f.rt,up=norm(cross(rt,f.f));
  ring(fx,c,rt,up,r,.26+.24*u,RAY,a);for(const o of[.785,2.356,3.927,5.498]){const d=add(mul(rt,Math.cos(o)),mul(up,Math.sin(o)));line(fx,[mad(c,d,r+.6),mad(c,d,r+4.6-2*u)],.34,RAY,a)}
  const P=[],H=e.k==='icicle'?3:9;for(let i=0;i<=10;i++){const k=i/10;P.push(add([0,1,2].map(j=>lerp(e.p[j],c[j],k)),mul(YA,H*4*k*(1-k)*(e.k==='icicle'?1:1-sat(e.fly||0)))))}line(fx,P,i=>Math.max(.14,dist(P[Math.min(i,10)],cam.p)*.0020),RAY,.35+.9*u)};
 return{units:{
  // 腹で滑り、尾を左右へ遅れて振り、ひれで舵を取る。背の赤い灯は、列が縮むほど明るい。跳ぶ前は反り返ってこちらを向き、灯が速く点滅する
  seal(e,cx){const u=e.t-e.i*.09;if(u<.12)return;const{f,fx,time}=cx,dt=cx.dt||0,c=e.cr||0,fly=e.jp&&e.jp.u>=e.jp.W?sat(e.fly||0):0,air=fly>0,x=hurt(e,dt),n=1+.16*((e.id*.377)%1-.5),a=time*7.4*n+e.ph,tw=e.tw||0,turn=spr(e,'t',e.jp?1:0,11,.55,dt),sw=air?.25:1,[d,up]=stand(f,e),lean=spr(e,'l',clamp(e.roll||0,-1,1)*.8,8,.4,dt),op=spr(e,'o',air?1:c>.3?-.35:0,19,.32,dt);
   const pitch=air?lerp(.62,-.75,fly):.40*c+.05*Math.sin(a*.5),q=e.q_=qmul(qmul(qlook(d,0,up),qaxis(YA,(e.id%2?1:-1)*3.0*turn+.16*Math.sin(a-.4)*sw*(1-c)-lean*.4)),qmul(qaxis(ZA,-lean*.5+x*.7+(air?.5*Math.sin(fly*5+e.ph):0)),qaxis(XA,pitch))),bl=c>.05||air?.5+.5*Math.sin(time*46):.5+.5*Math.sin(time*(5+6*tw)+e.ph*.2),lamp=air?13:2.2+5*tw*bl+11*c*bl;
   big(cx,'seal',e,add(e.p,mul(up,.5*Math.abs(Math.sin(a*.5))*(1-c)-.9*c)),q,{...two('w',s=>({q:qmul(qaxis(YA,-s*(.34*Math.sin(a-.9)*sw*(1-c)+s*lean*.5)+s*.5*Math.min(0,op)),qaxis(ZA,s*(.16*Math.sin(a-1.3)*sw+.75*op+(s===e.hs_?x*.8:x*.2))))})),tail:{q:qmul(qaxis(YA,.62*Math.sin(a-1.9)*sw*(1-c)),qaxis(XA,-.85*c+.4*op-.12*Math.sin(a*.5)))}},[(e.flash||0)*.6,0,lamp,.06+.10*tw]);
   if(dt>0){const h=add(e.p,qrot(q,[0,2.6,-1.5]));fx.p(8,h,Z,.024,(3.6+2.4*tw)*(.75+.5*bl)+5*c*bl,0,[1,.30,.14],air?11:4+4.5*tw*bl+10*c*bl);if(!air&&R()<.34)spray(cx,add(e.p,qrot(q,[S()*2.4,-2.6,4])),mul(f.f,(f.vs||0)*.72),1,1.4);if(air)fx.trail('sl'+e.id,e.p,1,12,{w:1.5,g:.4,c:RAY,k:21,al:3,L:.2})}mark(cx,e)},
  // 四つ足で駆け、首は逆に振れて尾が遅れる。吐く前は氷の上で横滑りしながらこちらへ向き直り、頭を引いて口を光らせる。鎧が割れるともつれ、低く速く走る
  wolf(e,cx){const u=e.t-e.i*.25;if(u<.12)return;const{f,fx,time}=cx,dt=cx.dt||0,c=e.cr||0,jp=e.jp,air=jp&&jp.u>=jp.W,fly=air?sat(e.fly||0):0,w=e.wd?sat(e.wd.t/.55):0,k=strike(e.gt),x=hurt(e,dt),slip=e.slip||0,fast=e.fast||0,face=spr(e,'t',e.wd||jp||e.gt<.35?1:0,9,.52,dt),run=(1-.8*sat(face))*(1-c)*(air?0:1),a=(e.ru||0)*12.6+e.ph,[d,up]=stand(f,e),lean=spr(e,'l',clamp(e.roll||0,-1,1)*.7,8,.4,dt),low=spr(e,'d',fast*(1-c),7,.5,dt),sd=e.i%2?1:-1;
   const pt=(.15+.05*fast)*Math.sin(a-1.1)*run+.20*c-.16*w+.20*k+(air?lerp(.55,-.6,fly):0)-.12*slip,q=e.q_=qmul(qmul(qlook(d,0,up),qaxis(YA,sd*2.75*face-lean*.35+slip*1.1*Math.sin((e.br||0)*7)*sd)),qmul(qaxis(ZA,-lean*.4+x*.5+slip*.75*Math.sin((e.br||0)*9+1)),qaxis(XA,pt))),p=add(e.p,mul(up,WS*(.85*Math.sin(a+.5)*run-.7*low-1.5*c-1.1*slip)));
   const leg=(ph,fr)=>rx((.62+.20*fast)*Math.sin(a+ph)*run+(fr?1:-1)*(.42*(1-run)*sat(face)*(1-c)-.30*c)+(air?(fr?1.05:-.95)*(1-.5*smooth(.7,1,fly)):0)+slip*.7*Math.sin((e.br||0)*13+ph)),neck=-.6*(.15*Math.sin(a-1.9))*run+.55*w-.60*k+.10*c+.06*Math.sin(time*2.1+e.ph)-.20*fast,hot=e.br!==undefined?.55+.25*Math.sin(time*9+e.ph):.05,ey=1.6+1.6*fast+4*w+6*c;
   const W=big(cx,'wolf',e,p,q,{head:{q:qmul(qaxis(YA,(.16*Math.sin(time*1.6+e.ph)-x*.6)*(1-w)),qaxis(XA,neck))},tail:{q:qmul(qaxis(YA,.34*Math.sin(a*.5-1.2)+x*.8+lean*.4),qaxis(XA,.26*Math.sin(a-2.4)*run-.40*w+.5*k+.25*fast-.35*c))},fR:leg(0,1),fL:leg(-.55,1),bR:leg(-2.5,0),bL:leg(-3.05,0)},[(e.flash||0)*.5,0,ey,hot*(e.br!==undefined?1:.6)],null,WS);
   // 氷の鎧。傷むほど白く曇り、当たるたび光る
   if(W&&e.ar>0){const t=[Math.max(e.flash||0,.8*Math.abs(x)),.05+.10*(1-e.ar/(e.am||9)),0,(e.id*.377)%1];put('wf_a',W[0].p,W[0].q,WS,t,e.id+.25);put('wf_h',W[1].p,W[1].q,WS,t,e.id+.5)}
   if(dt>0){if(!air&&slip<.9&&R()<.30+.4*fast)spray(cx,add(p,qrot(q,[S()*2,-5.2,S()*7])),mul(f.f,(f.vs||0)*.74),1+(face>.5?2:0)+(slip>.3?2:0),2);const m=add(W?W[1].p:p,qrot(W?W[1].q:q,[0,-.8*WS,-4.2*WS]));if(w>0){fx.p(8,m,Z,.024,2+7*w,0,RAY,9*w);for(let i=0;i<2;i++)if(R()<w){const h=norm([S(),S(),S()]);fx.p(0,mad(m,h,9),add(mul(f.f,(f.vs||0)*.9),mul(h,-26)),.32,.10,0,ICE,20)}}
    if(fast>.3)fx.trail('wf'+e.id,add(p,qrot(q,[0,2.4,3])),1,9,{w:.7,g:-.3,c:HOT,k:21,al:2.4*fast,L:.2});if(c>0)fx.p(8,m,Z,.024,8*c,0,RAY,6*c)}mark(cx,e)},
  // こちらを向いて羽ばたき、抱えたつららの重みで沈む。落とす前は翼を高く上げて止まり、放すと軽くなって跳ね上がる
  bat(e,cx){const{f,fx,time}=cx,dt=cx.dt||0;if(e.t-e.i*.16<.1)return;const o=spr(e,'o',e.on?1:0,15,.42,dt,0),n=1-o,w=e.wd?smooth(0,.36,e.wd.t):0,lv=e.lv&&!e.ic?e.lv:0,k=lv?strike(lv):0,x=hurt(e,dt),hold=Math.max(w,k),a=e.fa=(e.fa??e.ph)+dt*(5.4+.9*((e.id*.37)%1)+6*smooth(.2,.8,lv))*(1-w),b=beat(a),w1=lerp(.04+.46*b,.80*w-1.0*k,hold),w2=lerp(.02+.50*beat(a-.9),.55*w-1.1*strike(lv?lv-.06:-1),hold),side=s=>x*(s===e.hs_?1:.25),up=spr(e,'j',lv?1.8:0,7,.35,dt),q=e.q_=qmul(qlook(norm(sub(f.p,e.p)),(e.roll||0)*.7+.06*Math.sin(time*1.6+e.ph)+x*.6),qaxis(XA,.06*Math.sin(time*1.9+e.ph)*(1-hold)+.32*w-.40*k-Math.abs(x)*.3));
   big(cx,'bat',e,add(e.p,[0,BS*((-.9*beat(a+.5)*(1-hold)+.9*w)*o+up-1.6*k),0]),q,{...two('w1',s=>({q:qmul(qaxis(YA,-s*.9*n),qaxis(ZA,s*(o*(w1+side(s))+n*.5)))})),...two('w2',s=>({q:qmul(qaxis(YA,-s*1.0*n),qaxis(ZA,s*(o*(w2+side(s)*1.2)-n*.9)))})),icicle:e.ic===0?NO:{q:qmul(qaxis(XA,.10*Math.sin(time*2.6+e.ph-.8)),qaxis(ZA,-x*.6)),o:[0,-.4*w,0]}},[(e.flash||0)*.6,0,2+6*w,.05],{icicle:[Math.max(e.flash||0,.35*w),0,0,0]},BS);
   if(dt>0){if(R()<.3)fx.p(2,add(e.p,qrot(q,[S()*11,S()*2,1])),mul(f.f,(f.vs||0)*.8),.7+R()*.4,1.1+R(),1.6,SNOW,.25);if(w>0){fx.p(8,add(e.p,[0,-6*BS,0]),Z,.024,3+7*w,0,RAY,6*w);for(let i=0;i<2;i++)fx.p(0,add(e.p,[S()*3,-2+S(),S()*3]),add(mul(f.f,(f.vs||0)*.9),[S()*8,-12,S()*8]),.4,.10,0,ICE,18)}}},
  icicle(e,cx){const{f,fx}=cx,p0=e.lp_||e.p,v=sub(e.p,p0);e.lp_=e.p.slice();const dn=e.wj?f.P(f.s,e.wj.l,e.wj.h):add(e.p,[0,-9,0]),d=norm(sub(dn,e.p)),q=qmul(qmul(qlook(d,0),qaxis(XA,Math.PI/2)),qaxis(YA,e.t*5));put('icl',e.p,q,1.15,[Math.max(e.flash||0,.12),.12,0,(e.id*.377)%1],e.id);if(cx.dt>0){fx.p(8,e.p,Z,.024,7,0,RAY,2.6);fx.trail('ic'+e.id,add(e.p,mul(d,-5)),1,12,{w:1.1,g:.4,c:RAY,k:21,al:3.4,L:.2})}mark(cx,e)}},
 draw(cx){const{dt,fx,f}=cx;
  for(const o of DB){o.t+=dt;o.v=mul(add(o.v,[0,-70*dt,0]),1-.4*dt);o.p=add(o.p,mul(o.v,dt));const u=smooth(0,.3,o.t),fl=.2*Math.sin(o.t*24),q=qmul(qaxis(o.ax,o.w*o.t),o.q),al=[Math.max(0,.7-o.t*5),.25+.5*sat(o.t*1.8),3*Math.max(0,1-o.t*2),.5*Math.max(0,1-o.t)];
   if(o.k==='wolf')big(cx,'wolf',o.id,o.p,q,{head:rx(.7*u+fl),tail:rx(-.8*u+fl),fR:rx(.8*u-fl),fL:rx(.5*u+fl),bR:rx(-.7*u-fl),bL:rx(-.4*u+fl)},al,null,WS);
   else big(cx,'bat',o.id,o.p,q,{...two('w1',s=>({q:qaxis(ZA,s*(.95*u+fl))})),...two('w2',s=>({q:qaxis(ZA,s*(.45*u-fl))})),icicle:NO},al,null,BS);
   if(dt>0&&R()<.7)fx.p(2,o.p,mul(o.v,.3),.6,2.4+R()*2,1.8,SNOW,.4);if(o.t>=o.T){shards(fx,o.p,YA,o.k==='wolf'?1.7:.9,mul(o.v,.5));fx.shock(o.p,o.k==='wolf'?70:44,.35,.9);if(o.k==='wolf')fx.explode(o.p,.6)}}DB=DB.filter(o=>o.t<o.T);
  // 倒れたコウモリから真下へ落ちるつらら
  for(const s of SP){s.t+=dt;const k=sat(s.t/s.T),p=[0,1,2].map(i=>lerp(s.p[i],s.q[i],i===1?k*k:k));put('icl',p,qaxis(YA,s.t*6),1.15,[.1,.1,0,.3],s.id);if(dt>0)fx.trail(s.id,add(p,[0,5,0]),1,10,{w:.9,g:.3,c:ICE,k:21,al:3,L:.2});if(k>=1){shards(fx,s.q,YA,1.6,mul(f.f,(f.vs||0)*.5),1.1);fx.shock(s.q,62,.36,1.1);spray(cx,s.q,mul(f.f,(f.vs||0)*.6),12,5)}}SP=SP.filter(s=>s.t<s.T)},
 ev(e,cx){const{f,fx,gd,cam}=cx,run=mul(f.f,(f.vs||0)*.8),sh=v=>cam&&(cam.sh=Math.max(cam.sh||0,gd?.sc?gd.sc.shake(v):v));switch(e.t){
  case'mb_warn':fx.p(8,e.p,run,.22,14,.3,RAY,5);fx.shock(e.p,26,.3,.6);break;
  case'mb_jump':spray(cx,add(e.p,[0,-4,0]),run,e.k==='wolf'?14:7,4);break;
  // 爆雷: 雪の柱と橙の火。続くほど大きい
  case'sl_boom':{const c=Math.min(e.c||0,8);fx.explode(e.p,.55+.05*c);fx.shock(e.p,46+c*6,.32,1);for(let i=0;i<14;i++)fx.p(0,add(e.p,[S()*3,S()*2,S()*3]),add(run,[S()*46,12+R()*50,S()*46]),.4+R()*.5,.15+R()*.1,0,HOT,22);for(let i=0;i<7;i++)fx.p(2,add(e.p,[S()*4,-2,S()*4]),add(run,[S()*8,18+R()*26,S()*8]),.9+R()*.6,3.5+R()*3,2,SNOW,.6);fx.light(e.p,mul(HOT,3600+500*c),70,.14);sh(.14+.03*c);break}
  // 鎧が一枚残らず飛び散る。ここが倒す合図なので大きく見せる
  case'wf_break':for(let i=0;i<4;i++)shards(fx,add(e.p,[S()*4,S()*3,S()*4]),YA,1.4,run,1.2);fx.p(8,e.p,run,.10,30,.6,[.80,.95,1],10);fx.shock(e.p,86,.36,1.4);fx.light(e.p,mul(ICE,6500),90,.16);sh(.5);break;
  case'wf_down':fall('wolf',e,add(run,[S()*16,22+R()*8,S()*16]),.58);fx.shock(e.p,60,.3,1);sh(.4);break;
  case'ib_drop':fx.p(8,add(e.p,[0,-6,0]),run,.10,12,.4,RAY,8);shards(fx,add(e.p,[0,-3,0]),[0,-1,0],.3,run,.4);break;
  case'ib_down':fall('bat',e,add(run,[S()*20,12+R()*8,S()*16]),.7);shards(fx,e.p,YA,.5,run,.7);break;
  case'ib_spear':SP.push({p:add(e.p,[0,-8,0]),q:e.q,T:e.T,t:0,id:'sp'+(SP.n=(SP.n||0)+1)+R()});break;
  case'ib_break':shards(fx,e.p,YA,1.1,run,.9);fx.shock(e.p,34,.26,.8);break;
  case'ib_land':shards(fx,e.p,YA,1.2,run,1);fx.shock(e.p,48,.3,1);sh(.2);break}},
 // 今ある音の高さと重ね方だけで作る
 sound(e,au){const r=.95+R()*.1,F=(n,o)=>au.f(n,e.p,o);switch(e.t){
  case'mb_warn':F('warn_pull',{rate:e.k==='wolf'?1.15:1.85,g:1,near:.35});F('spool',{rate:e.k==='wolf'?1.2:1.9,g:-3,near:.3});return true;
  case'mb_jump':F('debris_ice',{rate:1.3*r,g:-1,near:.3});return true;
  case'sl_boom':if(au.lim('slb',.045)){F('blast_m',{rate:1.3*r+.05*Math.min(e.c||0,8),g:1,near:.25});F('debris_ice',{rate:.9*r,g:-3,near:.25})}return true;
  case'wf_in':au.f('pass_large',null,{rate:.8,g:1});F('break_ice',{rate:.5,g:-2,near:.3});return true;
  case'wf_break':F('break_ice',{rate:.72,g:8,near:.2});F('debris_ice',{rate:1.05,g:5,near:.2,delay:.06});au.f('gate_center',null,{rate:1.2,g:-3});return true;
  case'wf_down':F('blast_l',{rate:1.05,g:2,near:.25});F('break_ice',{rate:.6,g:4,near:.25,delay:.05});return true;
  case'ib_in':au.f('pass_large',null,{rate:1.4,g:-1});for(let i=0;i<4;i++)F('break_ice',{rate:2.2+.25*i,g:-9,near:.3,delay:i*.09});return true;
  case'ib_drop':F('break_ice',{rate:1.3*r,g:3,near:.3});F('warn_pull',{rate:2.0,g:-2,near:.3});return true;
  case'ib_down':F('break_metal',{rate:1.5*r,g:-4,near:.25});F('debris_ice',{rate:1.4*r,g:-1,near:.25});return true;
  case'ib_spear':F('spool',{rate:2.1,g:-4,near:.3});F('break_ice',{rate:.8,g:5,near:.25,delay:e.T});return true;
  case'ib_break':if(au.lim('icb',.05))F('break_ice',{rate:1.5*r,g:4,near:.25});return true;
  case'ib_land':F('break_ice',{rate:.95*r,g:3,near:.25});return true}return false}}};
