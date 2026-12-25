// ボス「天空艦」の姿。Tripoで1隻丸ごと作り、部品に分けた立体(assets/boss/skyship)を、ship.js の動きに合わせて骨ごとに置く
// 立体の座標: 前=-z 上=+y 右=+x、1単位=1m、原点=艦の中心。胴は前後2本の骨(hull0=後ろ hull1=前)でなめらかにつながり、撃沈の時だけ中央で折れる
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,qrot,qmul,qaxis,qlook}from'../../math.js';import{ROD,TUR,CORE,onShip}from'./ship.js';import{bolt,WARM}from'./bolt.js';
const XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],O3=[0,0,0],HOT=[1,.46,.14],R_=Math.random,S_=()=>R_()*2-1,sph=()=>[S_(),S_(),S_()],inv=q=>[-q[0],-q[1],-q[2],q[3]],ez=t=>{t=sat(t);return t*t*(3-2*t)};
// 艦の姿勢 [位置,前,上] → 回転
const quat=(F,U)=>{const q=qlook(F,0),u=qrot(q,YA),a=Math.atan2(dot(cross(u,U),F),dot(u,U));return qmul(qaxis(F,a),q)};
// 遅れて付いてくるばね。目標 g、速さ w、止まりやすさ z
const spr=(o,k,g,w,z,dt)=>{const m=Math.min(dt,.033),v=k+'v';o[v]=(o[v]||0)+((g-(o[k]||0))*w*w-2*z*w*(o[v]||0))*m;return o[k]=(o[k]||0)+o[v]*m};
// 撃つ部位: 溜めの前半で奥へ引いて止める(1) → 撃った瞬間0.07秒で突き出す → 反動で深く下がる → 0.8秒で戻る
const KICK=[[0,1],[.07,-.35],[.17,1.5],[.26,1.35],[1.05,0]],kick=t=>{for(let i=1;i<KICK.length;i++)if(t<KICK[i][0]){const[a,u]=KICK[i-1],[b,v]=KICK[i];return lerp(u,v,ez((t-a)/(b-a)))}return 0};
const recoil=(e,ch,dt,fired)=>{if(fired)e.b_t=0;e.b_t=(e.b_t??9)+dt;return spr(e,'b_r',e.b_t<1.05?kick(e.b_t):ez(ch*1.9),46,.9,dt)};
const TN=['tR0','tR1','tR2','tL0','tL1','tL2'],RINGS=[[-1,0],[1,0],[-1,1],[1,1]];
export function drawShip(cx,T,X,shade){const{time,fx,dt,f,R}=cx,B=R.big,S=B?.S.skyship;if(!S||S.c>=S.max)return;const ix=S.ix,O=n=>S.h.bones[ix[n]].o,q=T.map(h=>quat(h[1],h[2])),die=X?.act==='die'?X.t:0,dk=sat(die/5),loc={hull0:{q:q[0],p:T[0][0]},hull1:{q:q[1],p:T[1][0]}},st={},hOf=n=>O(n)[2]>0?0:1,w3=n=>add(T[hOf(n)][0],qrot(q[hOf(n)],O(n))),vs=mul(f.f,(f.vs||0)*.5),A=f.g_?.sh?.a_||{},M=X||(f.g_.shd||={}),wv=d=>{const a=time*1.15-d;return Math.sin(a+.45*Math.sin(a))};
 const blk=die>0&&R_()<.35+.5*dk?0:1,lamp=(shade?3.2:5)*blk*(1-.7*dk);
 // 避雷針: 雷を呼ぶ前に後ろへしなって震え、落とした瞬間に前へ跳ねる。焼き切れると、自機の側へ倒れて船べりに引っかかる
 const ply=X?.ply??9,hit=X&&ply>(M.b_p??9)+.5;M.b_p=ply;if(hit)M.b_k=1;M.b_k=(M.b_k||0)*Math.exp(-5*dt);const u=X?ez((1.4-ply)/.9):0;
 ROD.forEach((r,i)=>{const n='rod'+i,e=X?.rod[i],live=!e||e.hp>0,on=!!e?.on&&live;if(live){const a=on?.085*u-.16*M.b_k+.006*u*Math.sin(time*70+i):0;loc[n]={q:qmul(qaxis(XA,spr(M,'b_a'+i,a+.010*wv(i*.5),17,.22,dt)),qaxis(ZA,.012*wv(i*.4+1)+(e?.flash||0)*.05))};st[n]=[(e?.flash||0)*.7,0,lamp,on?.22+.9*u+1.3*M.b_k:0]}
  else{const l=qrot(inv(q[hOf(n)]),sub(f.p,w3(n)));e.b_s??=l[0]>0?1:-1;e.b_f=(e.b_f||0)+dt;const t=e.b_f,a=t<.8?1.30*(t/.8)**2.2:1.30-.17*Math.abs(Math.sin(8.5*(t-.8)))*Math.exp(-2.6*(t-.8));loc[n]={q:qmul(qaxis(ZA,-e.b_s*a),qaxis(XA,.22*a))};st[n]=[0,.80,0,.45*Math.exp(-t*.5)];
   if(dt>0&&t<9&&R_()<.35)fx.p(3,add(w3(n),mul(sph(),3)),vs,.7+R_()*.5,3,2.2,[.07,.07,.08],.5)}
  if(on&&R_()<.30+.5*u){const t=onShip(T[hOf(n)],[r[0],r[1]+11,r[2]]);bolt(fx,t,add(t,mul(sph(),14+8*u)),{w:.22,k:.5+.6*u,c:WARM,n:3})}});
 // 砲塔: 自機を追う。溜めで奥へ引き、撃つと突き出て深く下がる。壊れると下を向いて焦げる
 TN.forEach((n,i)=>{const e=X?.tur.flat()[i],sd=i<3?1:-1,h=hOf(n);if(!e){st[n]=[0,0,lamp,0];return}const al=e.hp>0,l=qrot(inv(q[h]),norm(sub(f.p,e.p))),fired=e.gn>(e.b_g??e.gn)+.8;e.b_g=e.gn;const act=al&&e.on,k=1-Math.exp(-5*dt);e.b_y=lerp(e.b_y||0,act?clamp(Math.atan2(-l[2]*sd,l[0]*sd),-.55,.55):al?.12*wv(i):.2*sd,k);e.b_v=lerp(e.b_v||0,act?clamp(Math.asin(clamp(l[1],-1,1)),-.40,.40):al?0:-.62,al?k:k*.5);
  const rc=act?recoil(e,e.ch||0,dt,fired):spr(e,'b_r',al?0:.6,12,.6,dt);loc[n]={q:qmul(qaxis(YA,e.b_y),qaxis(ZA,sd*(e.b_v+.10*(e.flash||0)))),o:[-sd*(4.2*rc+1.2*(e.flash||0)),0,0]};if(!al)e.b_d=(e.b_d||0)+dt;st[n]=[(e.flash||0)*.75,al?.55*sat(1-e.hp/e.max):.93,al?lamp:0,al?(act?.12+1.5*ez((e.ch||0)*1.2)**2+1.2*Math.exp(-e.b_t*9):0):.35*Math.exp(-e.b_d*.4)];
  if(!al&&dt>0&&R_()<.5)fx.p(3,mad(e.p,sph(),3),vs,.8+R_()*.6,3+R_()*3,2.4,[.06,.06,.07],.6);if(act&&e.ch>.05&&dt>0)fx.p(8,add(e.p,qrot(q[h],[sd*5,0,0])),e.v||vs,.05,3+10*e.ch*e.ch,0,[1,.62,.24],5+13*e.ch)});
 // 浮く輪: 艦が動きたい向きへ先に傾いて押す。後ろの輪は0.2秒遅れ、行き過ぎて戻る。区画を失うと力が抜ける。撃沈では順に外れて落ちる
 RINGS.forEach(([sd,fr],i)=>{const n='ring'+i,h=fr,lost=X&&X.sec>1-fr+(fr?0:0)&&!fr?1:0,g=[clamp((A.v||0)*.004*(fr?-1:1)+.05*wv(1.1-fr*.7+i),-.30,.30),clamp(-(A.l||0)*.007-(A.rol||0)*.25*sd+.045*wv(.6-fr*.7+i*.8),-.38,.38)],w=fr?7.5:5.2,a=spr(M,'b_x'+i,g[0]-(lost?.18:0),w,.42,dt),b=spr(M,'b_z'+i,g[1]+(lost?.16*sd:0),w,.42,dt);loc[n]={q:qmul(qaxis(ZA,b),qaxis(XA,a))};st[n]=[0,lost?.55:.2*dk,lost?(R_()<.2?4:.3):lamp,0];
  if(die>.7+i*.62){const d=(X.rg||={})[i]||=(()=>{const p=w3(n);fx.X.boom(add(p,mul(cross(T[h][1],T[h][2]),sd*14)),fr?.7:1.1,vs,{air:1});return{p,v:add(mul(f.f,(f.vs||0)*.86),add(mul(cross(T[h][1],T[h][2]),sd*16),[0,10,0])),w:q[h],t:0}})();d.t+=dt;d.v=add(d.v,[0,-52*dt,0]);d.p=add(d.p,mul(d.v,dt));d.w=qmul(qmul(qaxis(ZA,-sd*1.1*dt),qaxis(XA,.7*dt)),d.w);loc[n]={p:d.p,w:d.w};st[n]=[0,.75,0,.4*Math.exp(-d.t)];if(dt>0)fx.p(3,add(d.p,mul(sph(),14)),mul(d.v,.4),.9,5+R_()*4,2.2,[.07,.07,.08],.6)}
  else if(!shade&&!die){/* 羽根の残像 */const p=w3(n),Q=qmul(q[h],loc[n].q),ux=qrot(Q,XA),uz=qrot(Q,ZA);for(let k=0;k<3;k++){const b0=sd*time*(lost?7:19)+k*2.094,P=[];for(let j=0;j<=6;j++){const c=b0-sd*j*.15;P.push(add(p,add(mul(ux,Math.cos(c)*19),mul(uz,Math.sin(c)*19))))}fx.strip(P,j=>5.4*(1-j/7),[.60,.56,.50],j=>.22*(1-j/7),0,.3)}
   if(dt>0&&R_()<(lost?.5:.35))fx.p(3,add(p,qrot(Q,[S_()*18,-9,S_()*18])),add(qrot(Q,[0,-70,0]),vs),.5,3.4,2.6,lost?[.08,.08,.09]:[.80,.78,.76],lost?.5:.12)}});
 M.b_w=(M.b_w||0)+dt*(12-10.5*dk);loc.prop={q:qaxis(ZA,M.b_w)};
 // 艦首の大砲: 溜めで奥へ引いて震え、撃つと突き出て深く下がる
 {const e=X?.core,du=X?.act==='duel',ch=du&&X.m==='chg'?X.charge||0:0,bm=du&&X.m==='beam',rc=e?recoil(e,ch,dt,false):0,al=!e||e.hp>0,s=f.g_.sh||{};
  loc.gun={q:qmul(qaxis(YA,-(s.gy||0)),qaxis(XA,s.gp||0)),o:[ch*.35*S_(),ch*.35*S_(),6.5*rc+(bm?3.2+.8*S_():0)+1.5*(e?.flash||0)]};st.gun=[(e?.flash||0)*.6,al?.5*sat(1-(e?e.hp/e.max:1)):.9,al?lamp:0,al?(du?.12:0)+1.9*ch*ch+(bm?1.6:0):.4];
  if(du&&al&&dt>0&&(ch>.03||bm)){const m=mad(e.p,s.gd||T[1][1],9);fx.p(8,m,e.v||vs,.05,6+26*ch*ch,0,[1,.62,.24],5+13*ch);if(R_()<ch)bolt(fx,m,add(m,mul(sph(),10+12*ch)),{w:.3,k:.6+ch,c:WARM,n:3})}}
 const fl=X?Math.max(0,...X.parts.map(e=>e.flash||0))*.07:0,all=[fl,.62*dk,lamp,.45*dk];st.tX=[fl,0,lamp,0];
 B.put('skyship',B.pose('skyship',T[0][0],q[0],1,{...loc,hull0:{p:T[0][0],w:q[0]},hull1:{p:T[1][0],w:q[1]}}),1,all,st,shade?'影':'艦')}
