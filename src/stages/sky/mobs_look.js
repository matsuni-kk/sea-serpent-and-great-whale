// 道中だけの敵3種類(manta・rotor・jelly)の骨の動き・見た目の合図・音・仮の形。動きは mobs.js
// 本番の姿は Tripoの立体(assets/boss/sky_<種>)を R.big で置く。look.js の big: に登録されるまでと、同時の最大数を超えた時は、k_ で始まる仮の形で描く
import{Hull,M,oct,both}from'./hull.js';import{ry,rz}from'../../kit.js';import{add,sub,mul,mad,cross,norm,dist,sat,qrot,qmul,qaxis,qlook}from'../../math.js';import{bolt,WARM}from'./bolt.js';
const R_=Math.random,S=()=>R_()*2-1,O3=[0,0,0],HOT=[1,.46,.14],AMB=[1,.62,.24],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],sph=()=>{let a;do a=[S(),S(),S()];while(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]>1);return a};
const sin=Math.sin,rx_=a=>qaxis(XA,a),ry_=a=>qaxis(YA,a),rz_=a=>qaxis(ZA,a);
export function build(rotor){const O={},put=(k,seed,f)=>{const K=new Hull(seed);f(K,K.r);O[k]=K.out()},P={g:.05,h:.09,b:.05,min:.8,max:2.2};
 // エイ: 平たい胴と、2つに折れる布の羽、細い尾。右の羽だけ作り、左は鏡写し
 put('k_mantaB',81,K=>{K.loft([[-5.2,oct(.9,.35,.4)],[-3.6,oct(2.1,.85,.4,.05)],[-.4,oct(2.5,1.15,.4,.15)],[2.8,oct(1.7,.85,.4,.1)],[4.8,oct(.7,.4,.4)]],P);both(e=>{K.eye([e*1.5,.15,-4.5],norm([e*.4,.1,-1]),.34);K.blade([[[e*.9,0,-4.8],1.5,.3],[[e*1.5,-.2,-6.4],.7,.12]],YA,{...P,edge:M.cop});K.bell([e*.9,.1,4.4],ZA,.5,.8)});K.cb([0,1.15,-1],[.35,.2,1.3],M.amber,.08)});
 put('k_manta1',82,K=>{K.blade([[[0,0,-.6],7.6,.8],[[2.2,.1,-.2],6.6,.55],[[4.1,.1,.5],5.2,.36]],YA,{...P,under:M.cloth,edge:M.cop});K.rod([0,.35,-2.6],[4.1,.2,-1.4],.09,M.cop,5)});
 put('k_manta2',83,K=>{K.blade([[[0,0,0],5.2,.36],[[2.0,0,1.0],3.4,.22],[[3.6,0,2.4],1.1,.08]],YA,{...P,under:M.cloth,edge:M.cop});K.insul([3.5,0,2.4],[4.0,.1,.9],3,.24)});
 put('k_mantaT',84,K=>{K.rod(O3,[0,.1,6.5],.22,M.steel,7);K.insul([0,.1,3.2],[0,.1,6.4],4,.42);K.blade([[[0,0,.6],1.5,.14],[[0,1.7,2.0],.5,.05]],XA,P)});
 // 砲台: 一つ目の胴に3本の砲、左右の腕の先に輪で囲んだ回転翼
 put('k_rotorB',85,K=>{K.loft([[-4.8,oct(1.2,1.0,.4)],[-3.4,oct(2.2,1.9,.4)],[1.6,oct(2.7,2.3,.4)],[4.2,oct(1.9,1.6,.4)],[5.6,oct(.9,.8,.4)]],P,(j,k)=>j===1&&k%4===2?{skip:.6}:{});K.eye([0,.3,-4.6],[0,0,-1],.95);for(const x of[-1.5,0,1.5])K.lathe([x,-2.0,-1.5],[0,0,-1],[[0,.4],[3.6,.32],[3.6,.5],[4.6,.5],[4.6,.24],[4.0,.2]],M.steel,12);K.insul([0,2.3,1.5],[0,5.6,2.2],5,.7);both(e=>{K.cb([e*2.6,.5,.4],[.7,.7,1.3],M.raw,.12);K.cb([e*2.0,1.9,-1.6],[.2,.16,.7],M.amber,.05)})});
 put('k_rotorF',86,K=>{K.truss([0,0,0],[2.0,0,0],1.1,3,.12);K.torus([5.0,0,0],YA,3.7,.42,M.ship,34,8);K.torus([5.0,.5,0],YA,3.75,.14,M.coil,34,6);rotor(K,[5.0,0,0],3.4,5);for(let i=0;i<3;i++){const a=i/3*6.283+.5;K.rod([5.0,-.35,0],[5+Math.cos(a)*3.6,-.2,Math.sin(a)*3.6],.12,M.steel,6)}K.cb([8.8,0,0],[.2,.4,.7],M.amber,.05)});
 // クラゲ: 布の傘と銅の縁、中に灯り。触手は根元と先の2節
 put('k_jellyB',87,K=>{const D=[];for(let i=0;i<=9;i++){const a=i/9*1.5708;D.push([5.4*Math.sin(a),6.8*Math.cos(a)**.8])}K.lathe([0,1.2,0],YA,D,M.cloth,30);K.lathe([0,1.2,0],YA,[[0,6.3],[-.5,5.2],[.2,3.4],[.6,0]],M.dark,28);K.torus([0,1.2,0],YA,6.75,.38,M.coil,40,8);for(let i=0;i<8;i++){const a=(i+.5)/8*6.283;K.cb([Math.cos(a)*6.8,.9,Math.sin(a)*6.8],[.5,.6,.5],i%2?M.foe:M.amber,.1,ry(-a))}K.lathe([0,.8,0],[0,-1,0],[[0,2.4],[1.2,2.1],[2.1,1.2],[2.5,0]],M.amber,20);K.insul([0,6.4,0],[0,9.2,0],4,.7)});
 put('k_jelly1',88,K=>{K.rod(O3,[0,-6,0],.34,M.cop,8);K.insul([0,-.6,0],[0,-5.8,0],6,.75,0)});
 put('k_jelly2',89,K=>{K.rod(O3,[0,-5.6,0],.22,M.cop,7);K.insul([0,-.3,0],[0,-5.6,0],5,.5)});
 return O}
// ---- 動きの型。往復の波ではなく、溜め → 一気に振る → 行き過ぎて止まる → 余韻、の時間配分にする ----
const cyc=x=>x-Math.floor(x),ez=t=>t*t*(3-2*t),back=t=>{t=sat(t)-1;return 1+2.7*t*t*t+1.7*t*t};
// 1周の値(-1.2〜1)。0〜.46=ゆっくり持ち上げる .54まで=止める .68まで=一気に下ろす .82まで=行き過ぎて戻る 残り=滑空
const beat=x=>{x=cyc(x);return x<.46?-1+2*ez(x/.46):x<.54?1:x<.68?1-2.2*((x-.54)/.14)**1.5:x<.82?-1.2+.2*ez((x-.68)/.14):-1};
// 傘: 0〜.14=ぎゅっと縮む .24まで=縮んで止まる 残り=ゆっくり開く。1で開き切り、-1で縮み切り
const puff=x=>{x=cyc(x);return x<.14?1-2*ez(x/.14):x<.24?-1:-1+2*ez((x-.24)/.76)};
// 撃たれた時の揺れ: 当たった向きへ傾き、ばねで戻る。e.kX=横の傾き e.kS=当たった側(±1)
const hit=(e,f,q,dt)=>{const n=e.flash||0;if(n>(e.fo||0)+.12){const d=sub(e.p,f.p),r=qrot(q,XA);e.kS=(d[0]*r[0]+d[1]*r[1]+d[2]*r[2]+S()*30)>0?-1:1;e.kW=(e.kW||0)-e.kS*7.5}e.fo=n;const m=Math.min(dt,.033);e.kW=((e.kW||0)-(e.kX||0)*260*m)*Math.exp(-7*m);e.kX=(e.kX||0)+e.kW*m;return e.kX};
export const SIZES={manta:1,rotor:2.4,fan:1.3,jelly:1.5};
export const looks=({put,tn,plates})=>{
 const DEAD=[];let dn=0;
 // 立体を置けたら true。loc=骨ごとの回転 all=[白く光る,焦げ,灯,赤熱]
 /* エイは遠くでも読めるように1.3倍で置く */const BIG={manta:1.3};const big=(cx,e,p,q,loc,all,st)=>{const B=cx.R?.big,k='sky_'+e.k;if(!B?.has?.(k))return false;const s=B.S[k];if(s.c>=s.max)return false;const z=BIG[e.k]||1;B.put(k,B.pose(k,p,q,z,loc),z,all,st||{},e);return true};
 const J=(p,q,o,r)=>[add(p,qrot(q,o)),qmul(q,r)];
 // 倒した直後の体。力が抜けて部位が開き、傾いて落ちてから弾ける(0.3〜0.55秒)。当たりは無い
 const fall=(e,L)=>{const o=e.e;if(!o?.vq)return;if(DEAD.length>11)DEAD.shift();DEAD.push({k:o.k,p:e.p.slice(),q:o.vq,v:mul(e.v||O3,.86),t:0,L,s:o.kS||(S()>0?1:-1),a:o.va||[0,0],id:'dd'+(dn=(dn+1)%997),z:e.z})};
 const dead=cx=>{const{fx,dt,f}=cx;for(let i=DEAD.length-1;i>=0;i--){const e=DEAD[i],u=(e.t+=dt)/e.L;if(u>=1||dist(e.p,cx.cam.p)>700){if(u>=1)fx.X.boom(e.p,e.k==='jelly'?.8:.55,mul(f.f,(f.vs||0)*.5),{air:1,few:1});DEAD.splice(i,1);continue}e.v=add(e.v,[0,-74*dt,0]);e.p=add(e.p,mul(e.v,dt));const g=ez(sat(u*1.6)),h=sin(e.t*17)*(1-u),q=qmul(e.q,qmul(rz_(-e.s*(.35*g+1.5*u*u)),rx_(.5*u))),on=R_()<.35?1.6:.05;
   if(e.k==='manta'){const a=x=>x*(e.a[0]*(1-g)+(e.s===x?.95:.35)*g+.12*h),b=x=>x*(e.a[1]*(1-g)+(e.s===x?1.25:.6)*g+.3*h);big(cx,e,e.p,q,{w1R:{q:rz_(a(1))},w2R:{q:rz_(b(1))},w1L:{q:rz_(a(-1))},w2L:{q:rz_(b(-1))},tail:{q:rx_(-.7*g+.3*h)}},[.5*(1-sat(u*5)),.55+.35*u,on,.45*(1-u)])}
   else big(cx,e,e.p,q,{body:{s:1-.14*g},a1R:{q:rz_(.95*g+.2*h)},a2R:{q:rz_(.7*g+.4*h)},a1L:{q:rz_(-.75*g+.2*h)},a2L:{q:rz_(-.9*g+.4*h)},c1:{q:rx_(.35*g+.2*h)},c2:{q:rx_(.6*g+.4*h)}},[.5*(1-sat(u*5)),.6+.3*u,on*(e.z?2.5:1),.5*(1-u)]);
   if(dt>0){fx.p(3,add(e.p,mul(sph(),1.6)),mul(e.v,.35),.5+R_()*.3,1.1+R_()*.7,2.4,[.08,.08,.09],.5);if(R_()<.35)fx.sparks(e.p,2,norm(sph()),46,HOT,40)}}};
 return{dead,units:{
  // 胴 → 付け根(0.12秒遅れ) → 先(0.27秒遅れ) → 尾(0.40秒遅れ)。撃つ前は高く反らして止め、撃った瞬間に打ち下ろし、胴は逆へ跳ねる。出てくる時は畳んだ羽を開き切る
  manta(e,cx){if(e.nw)return;const{f,fx,time,dt}=cx,fr=e.fr/6.2832,b=d=>beat((time-d)*fr+e.ph),am=1-.55*(e.sq||0),op=e.op||0,rk=e.rk||0,rd=4*rk*(1-rk),fl=e.fl||0,un=back(((e.u??9)-.12)/.75),fo=sat((e.lv||0)*1.6)+1-un,q0=qlook(e.f,e.roll),hx=hit(e,f,q0,dt),hs=x=>e.kS===x?1.7*hx*-x:.5*hx*-x,k=(1-op)*(1-sat(fo))*(1-.8*rk);
   const a1=x=>(.12+.42*am*b(.12))*k+.84*op-.62*rk*(1-rk**8)-.45*fl-.95*fo+hs(x),a2=x=>(.06+.46*am*b(.27))*k+.66*op-.95*rd-.35*rk*(1-rk**8)-.65*fl-1.05*fo+1.5*hs(x);
   const q=qmul(qmul(q0,rz_(hx)),rx_(-.10*b(.05)*k+.24*op-.34*rd)),p=add(add(e.p,[0,-.85*am*b(0)*k,0]),mul(e.f,-1.6*rd)),tl=qmul(ry_(.26*sin(time*fr*3.14+e.ph)+.4*(e.roll||0)),rx_(.26*b(.40)*k-.40*op+.55*rd)),la=.95+.5*sat(-b(0))+6.5*op*op+3*rk*rk,br=.75*sat(1-e.hp/e.max);
   if(!big(cx,e,p,q,{w1R:{q:rz_(a1(1))},w2R:{q:rz_(a2(1))},w1L:{q:rz_(-a1(-1))},w2L:{q:rz_(-a2(-1))},tail:{q:tl}},[(e.flash||0)*.55,br*.4,la,0],{[e.kS>0?'w1R':'w1L']:[(e.flash||0)*.6,br,la*.8,br*.25]})){const t=tn(e,.25+.75*op);put('k_mantaB',p,q,1,t,e.id);for(const x of[1,-1]){const[p1,q1]=J(p,q,[x*1.9,.1,0],rz_(x*a1(x))),[p2,q2]=J(p1,q1,[x*4.1,.1,.5],rz_(x*a2(x)));put('k_manta1',p1,q1,[x,1,1],t,e.id+(x>0?.1:.2));put('k_manta2',p2,q2,[x,1,1],t,e.id+(x>0?.3:.4))}const[a,c]=J(p,q,[0,.1,4.6],tl);put('k_mantaT',a,c,1,t,e.id+.5)}
   e.vq=q;e.va=[a1(1),a2(1)];const tip=x=>{const h=qmul(q,rz_(x*a1(x)));return add(p,mul(add(qrot(q,[x*1.9,0,0]),add(qrot(h,[x*4,0,1]),qrot(qmul(h,rz_(x*a2(x))),[x*3.4,0,2.4]))),BIG.manta))};
   for(const x of[-1,1])fx.trail('mt'+e.id+x,tip(x),.8,10,{w:.11,g:.3,c:[1,.95,.9],k:0,al:.55,L:.34});
   if(dt>0){/* 寿命は0.05秒。0.022秒だと、1コマ進んだ時点で明るさが6%まで落ちて見えない */const vv=e.v||mul(f.f,f.vs||0);fx.p(8,add(p,qrot(q,[0,.1,6.4])),vv,.05,2.1,0,HOT,11);fx.p(8,add(p,qrot(q,[0,-.4,-6.6])),vv,.05,1.7+5*op*op,0,AMB,9+13*op*op);if(op>.3)for(const x of[-1,1])fx.p(8,tip(x),vv,.05,.9+1.6*op,0,AMB,10*op)}},
  // 左右の翼は、胴の傾きに0.12秒遅れて輪ごと傾く。撃つ前は翼を後ろへ引いて止め、撃った瞬間に前へ振り、胴は後ろへ跳ねる。降りてくる時は翼を上へ畳んでいる。落ちた翼は消え、煙を引いて回る
  rotor(e,cx){if(e.nw||!e.qr)return;const{f,fx,time,dt}=cx,a=e.fa||0,ch=e.ch||0,pg=ez(sat(ch*2.1)),pl=e.kP=(e.kP||0)+(pg-(e.kP||0))*(1-Math.exp(-(pg>(e.kP||0)?30:17)*dt)),rk=a?0:e.rk||0,rd=4*rk*(1-rk),un=back(((e.u??9)-.35)/.8),hx=hit(e,f,e.qr,dt),q=qmul(e.qr,rz_(.6*hx)),L=x=>a&&e.fs===x,ti=x=>{const w=time*3.7+e.ph+x*.55,lp=sat(a*2.4);return qmul(rz_(-1.0*(e.bk||0)*(1-lp)+x*(.05*beat(w/6.2832)+1.15*(1-un)+.9*(e.kS===x?-hx:-.3*hx)-lp*(.55+.20*sin(a*13)))),rx_(-.14*(1-pl)+.46*pl+.02*ch*sin(time*55+x)-.42*rd-.16*rk*(1-rk**8)+.06*sin(w-.7)+lp*.5*sin(a*7)))},r=ti(1),l=ti(-1),fR=e.fn?.[0]?.flash||0,fL=e.fn?.[1]?.flash||0,sc=.7*sat(1-e.hp/e.max),dm=a?.75:sc*.6,la=(1.15+.45*sin(time*3.4+e.ph))*(1-.9*rk)+6.2*ch*ch*(.85+.15*sin(time*42))+4*rk**3;
   if(!big(cx,e,e.p,q,{rR:{q:r,s:L(1)?0:1},rL:{q:l,s:L(-1)?0:1}},[(e.flash||0)*.55,dm,a?(R_()<.5?.1:1.4):la,a?.5:0],{rR:[fR*.8,.8*sat(1-(e.fn?.[0]?.hp??17)/17),la*.7,0],rL:[fL*.8,.8*sat(1-(e.fn?.[1]?.hp??17)/17),la*.7,0]})){put('k_rotorB',e.p,q,1,[1+(e.flash||0)*2.2,.3,.3+.9*ch,a?.3:0],e.id);for(const x of[1,-1])if(!L(x)){const[p1,q1]=J(e.p,q,[x*2.7,.6,.4],x>0?r:l);put('k_rotorF',p1,q1,[x,1,1],[1+(x>0?fR:fL)*2.2,.3,.4,0],e.id+(x>0?.1:.2))}}
   /* 残像の中心は、立体と仮の形で付け根が違う */const bm=cx.R?.big?.has?.('sky_rotor');for(const x of[1,-1]){if(L(x))continue;const[p1,q1]=J(e.p,q,bm?[x*3.12,-.05,0]:[x*2.7,.6,.4],x>0?r:l),c=add(p1,qrot(q1,[x*(bm?4.45:5),.15,0])),u=qrot(q1,XA),v=qrot(q1,ZA);/* 回る羽根の残像 */for(let k=0;k<3;k++){const b0=x*(time*27+e.ph)+k*2.094,P=[];for(let j=0;j<=6;j++){const b=b0-x*j*.16;P.push(add(c,add(mul(u,Math.cos(b)*2.9),mul(v,sin(b)*2.9))))}fx.strip(P,j=>.9*(1-j/7),[.62,.60,.58],j=>.34*(1-j/7),0,.3)}
    if(dt>0&&R_()<.6)fx.p(3,add(c,mul(qrot(q1,YA),-1.5)),add(mul(qrot(q1,YA),-46),mul(e.v||O3,.6)),.22,.8,2.4,[.8,.78,.76],.10)}
   const m=add(e.p,qrot(q,[0,.2,-5.4]));if(dt>0){if(ch>.02){fx.p(8,m,e.v||mul(f.f,f.vs||0),.05,2+7*ch,0,AMB,8+16*ch);if(R_()<ch)bolt(fx,m,add(m,mul(sph(),5+6*ch)),{w:.12,k:.5+.8*ch,c:WARM,n:3})}else fx.p(8,m,e.v||mul(f.f,f.vs||0),.05,2.2,0,HOT,9);if(dt>0)for(const x of[1,-1])if(!L(x))fx.p(8,add(e.p,qrot(q,[x*12.2,.2,0])),e.v||mul(f.f,f.vs||0),.05,1.3,0,HOT,7);
    if(a){const s=add(e.p,qrot(q,[e.fs*3.4,.6,.4]));/* 3=煙 1=炎。炎を毎コマ出すと火の玉になり、胴が隠れる */fx.p(3,add(s,mul(sph(),.8)),mul(e.v||O3,.35),.55+R_()*.35,1.0+R_()*.8,2.6,[.07,.07,.08],.55);if(R_()<.18)fx.p(1,s,mul(e.v||O3,.8),.22,1.1,1.5,[.06,.06,.07],.6);fx.p(8,s,e.v||O3,.03,5+3*R_(),0,HOT,12);if(R_()<.7)fx.sparks(s,3,norm(sph()),60,HOT,44)}}},
  fan(){},
  // 傘がぎゅっと縮んで止まり、ゆっくり開く。触手は0.15秒、先は0.32秒遅れる。溜まるほど触手を持ち上げて止め、隣へ渡した瞬間に振り下ろす
  jelly(e,cx){if(e.nw)return;const{f,fx,time,dt}=cx,lt=e.lt||0,fr=(3.5+(e.ph%1)*.8)/6.2832,b_=d=>puff((time-d)*fr+e.ph);if((e.lo||0)>.45&&lt<=.45)e.jk=1;e.lo=lt;e.jk=(e.jk||0)*Math.exp(-5.5*dt);const jk=e.jk,rd=4*jk*(1-jk),un=back(((e.u??9)-.15)/.85),w=time*fr*3.14+e.ph,d=sub(f.p,e.p),q0=qlook(norm([d[0],0,d[2]]),.10*sin(w)),hx=hit(e,f,q0,dt),q=qmul(q0,qmul(rz_(1.2*hx),rx_(.08*sin(w*.8)-.16*rd))),k=1-.75*lt,b=(1+.075*b_(0)*k+.06*lt-.12*rd)*(.62+.38*un),hs=x=>(e.kS===x?1.5:.4)*-x*hx,A=(x,o)=>[x*(.12+.28*b_(.15)*k+.68*lt-.45*rd-.40*(1-un)+hs(x)),x*(.06+.40*b_(.32+o)*k+.50*lt-.95*rd-.70*(1-un)+1.4*hs(x))],[r1,r2]=A(1,0),[l1,l2]=A(-1,.05),c1=.20*b_(.18)*k+.12*lt-.3*rd,c2=.34*b_(.36)*k-.6*rd,br=.7*sat(1-e.hp/e.max),la=.6+.3*sat(-b_(0))+7.5*lt*lt*(.85+.15*sin(time*37+e.ph))+3*jk**3;e.vq=q;
   if(!big(cx,e,e.p,q,{body:{s:b},a1R:{q:qmul(rz_(r1),rx_(.12*sin(w-.9)))},a2R:{q:qmul(rz_(r2),rx_(.22*sin(w-2)))},a1L:{q:qmul(rz_(l1),rx_(.12*sin(w-1.2)))},a2L:{q:qmul(rz_(l2),rx_(.22*sin(w-2.3)))},c1:{q:qmul(rx_(c1),rz_(.10*sin(w*.7)))},c2:{q:qmul(rx_(c2),rz_(.18*sin(w*.7-1.1)))}},[(e.flash||0)*.55,br,la,.35*lt])){const t=tn(e,.25+.95*lt,0);put('k_jellyB',e.p,q,b,t,e.id);[[[4.2,.6,0],qmul(rz_(r1),rx_(.12*sin(w-.9))),qmul(rz_(r2),rx_(.22*sin(w-2)))],[[-4.2,.6,0],qmul(rz_(l1),rx_(.12*sin(w-1.2))),qmul(rz_(l2),rx_(.22*sin(w-2.3)))],[[0,-1,0],rx_(c1),rx_(c2)]].forEach(([o,a,c],i)=>{const[p1,q1]=J(e.p,q,o,a),[p2,q2]=J(p1,q1,[0,-6,0],c);put('k_jelly1',p1,q1,1,t,e.id+.1+i*.2);put('k_jelly2',p2,q2,1,t,e.id+.2+i*.2)})}
   if(lt>.12){const ax=cx.R?.big?.has?.('sky_jelly')?6:4.2,tip=x=>{const h=qmul(q,rz_(x>0?r1:l1));return add(add(e.p,qrot(q,[x*ax,0,0])),add(qrot(h,[0,-6,0]),qrot(qmul(h,rz_(x>0?r2:l2)),[0,-5.6,0])))};if(dt>0)fx.p(8,add(e.p,[0,1,0]),e.v||O3,.03,6+15*lt,0,AMB,2+7*lt);if(R_()<lt*1.2)bolt(fx,add(e.p,qrot(q,[S()*4,0,S()*4])),tip(R_()<.5?1:-1),{w:.14+.10*lt,k:.6+.8*lt,c:WARM,n:4,j:.16});
    if(lt>.35){const N=f.E.find(o=>o.k==='jelly'&&o.g===e.g&&o.i===(e.i+1)%e.n&&o!==e&&!o.nw&&!o.gone&&o.hp>0);if(N&&dist(N.p,e.p)<120&&R_()<.5+.5*lt)bolt(fx,e.p,add(N.p,mul(sph(),3)),{w:.20+.16*lt,k:.35+.55*lt,c:WARM,n:5,j:.10})}}
   if(dt>0&&R_()<.25)fx.p(3,add(e.p,[S()*5,-9-R_()*5,S()*5]),mul(e.v||O3,.5),.5,1.2,2.2,[.7,.68,.68],.09)}},
 ev(e,cx){const{f,fx}=cx,run=mul(f.f,(f.vs||0)*.55);switch(e.t){
  case'mt_in':for(let i=0;i<5;i++)fx.p(3,add(e.p,mul(sph(),7)),add(run,[S()*14,26+R_()*30,S()*14]),.7+R_()*.4,3+R_()*3,2,[.86,.84,.84],.34);break;
  case'mt_shot':fx.p(8,e.p,O3,.07,10,.2,AMB,6);break;
  case'mt_down':fall(e,.34+R_()*.14);fx.shock(e.p,30+4*Math.min(e.c,8),.26,.6+.05*Math.min(e.c,8));fx.sparks(e.p,10,norm(sph()),64,WARM,40);break;
  case'rt_in':fx.shock(e.p,70,.5,.7);break;
  case'rt_shot':fx.p(8,mad(e.p,norm(sub(f.p,e.p)),6),O3,.07,16,.2,AMB,8);fx.shock(e.p,30,.2,.7);break;
  case'rt_break':/* 炎の玉は出さない。回りながら墜ちる胴が隠れる */fx.p(8,e.p,mul(f.f,f.vs||0),.12,16,.2,HOT,9);plates(fx,e.p,run,12,1.5,70);fx.light(e.p,[6000,3600,1500],80,.14);fx.sparks(e.p,30,norm(sph()),90,HOT,60);fx.shock(e.p,54,.3,1);break;
  case'rt_down':fx.X.boom(e.p,e.fa?1.7:1.2,run,{air:1});if(e.fa){fx.shock(e.p,110,.45,1.3);fx.light(e.p,[7000,4600,2200],150,.2);fx.X.at(.1,()=>fx.X.boom(add(e.p,mul(sph(),12)),.9,run,{air:1,few:1}))}break;
  case'jl_in':for(let i=0;i<4;i++)fx.p(3,add(e.p,mul(sph(),8)),add(run,[S()*8,18+R_()*16,S()*8]),.9,4+R_()*3,1.8,[.8,.78,.78],.30);break;
  case'jl_pass':if(!e.a.gone&&!e.b.gone){bolt(fx,e.a.p,e.b.p,{w:.6,k:1.3,c:WARM,br:2,n:5,j:.12});fx.sparks(e.b.p,8,norm(sph()),50,WARM,40)}break;
  case'jl_down':fall(e,e.z?.32:.5);fx.sparks(e.p,e.z?40:16,norm(sph()),e.z?120:60,WARM,60);if(e.z){fx.light(e.p,[7600,5400,2800],140,.16);fx.shock(e.p,84,.34,1.2);for(let i=0;i<7;i++)bolt(fx,e.p,add(e.p,mul(norm(sph()),16+R_()*22)),{w:.34,k:1.5,c:WARM,n:4,j:.18})}break}}}};
// 今ある音の高さと重ね方だけで作る
export const sounds=zap=>(e,au)=>{const r=.94+R_()*.12;switch(e.t){
 case'mt_in':if(e.i===0){au.f('pass_large',null,{rate:1.55,g:2});au.f('pass_large',e.p,{rate:2.1,near:.3,g:-2,delay:.22})}return true;
 case'mt_shot':return true;
 case'mt_down':au.f('break_ice',e.p,{rate:.86+.08*Math.min(e.c,9),near:.3,g:e.c?1:-1});return true;
 case'rt_in':if(au.lim('rti',.4)){au.f('spool',e.p,{rate:.58,near:.2,g:2});au.f('pass_large',null,{rate:.72,g:1})}return true;
 case'rt_aim':au.f('warn_brake',null,{rate:1.35,g:0});return true;
 case'rt_shot':au.f('blast_m',e.p,{rate:.74*r,near:.25,g:2});return true;
 case'rt_break':au.f('break_metal',e.p,{rate:.8*r,near:.25,g:4});au.f('spool',e.p,{rate:1.5,near:.2,g:1,delay:.08});return true;
 case'rt_down':au.f('blast_l',e.p,{rate:.86*r,near:.2,g:e.fa?5:3});au.f('debris_metal',e.p,{rate:.9,near:.2,g:3,delay:.12});return true;
 case'jl_in':if(e.i===0){au.f('gate_center',null,{rate:.55,g:-2});zap(au,{g:.16,r:.7,delay:.3})}return true;
 case'jl_pass':if(au.lim('jlp',.25))zap(au,{g:.10,r:1.5,lp:4200});return true;
 case'jl_down':au.f('break_ice',e.p,{rate:.62*r,near:.25,g:3});zap(au,{g:e.z?.5:.2,r:e.z?.7:1.2});return true}return false};
