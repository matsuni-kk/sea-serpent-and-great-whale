// 鏡の城の体。Tripoで1つ丸ごと作って部品に分けた立体(assets/boss/ice_castle と ice_mirror)を骨で動かす。遊びの判定は castle.js のまま、ここは絵だけ
// 立体の座標は 前(門)=-z、上=+y、1単位=1m、原点は城の中心軸と土台の底。閉じた城が湖からせり上がり、上半分が冠になって浮き、間に心臓が見える
import{add,sub,mul,mad,dot,cross,norm,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook,qslerp}from'../../math.js';import{LAKE}from'./plan.js';
const UP=[0,1,0],Z=[0,0,0],TAU=6.2831853,ry=a=>qaxis(UP,a),rx=a=>qaxis([1,0,0],a),rz=a=>qaxis([0,0,1],a),wrap=d=>d-Math.round(d/TAU)*TAU,R_=Math.random,S=()=>R_()*2-1;
const spr=(z,k,g,w,c,dt)=>{const n=dt*w>.5?2:1,m=Math.min(dt,.05)/n,v=k+'_';z[k]??=g;z[v]??=0;for(let i=0;i<n;i++){z[v]+=((g-z[k])*w*w-2*c*w*z[v])*m;z[k]+=z[v]*m}return z[k]};
// DEEP=戦う間、城壁を湖へ沈める深さ(両脇の塔が心臓を隠さない) TOP=冠の底の高さ GATE=心臓から門まで
const DEEP=24,SEAT=38.2,TOP=98,GATE=31,KA=[90,32,-28,-93,-152,155].map(a=>a*Math.PI/180),SP=['s0','s1','s2','s3','s4','s5'];
const snow=(fx,c,r,n,k=1)=>{for(let i=0;i<n;i++){const a=R_()*TAU,d=[Math.cos(a),0,Math.sin(a)];fx.p(2,add(mad(c,d,r+S()*5),[0,R_()*4,0]),add(mul(d,(10+R_()*26)*k),[0,(5+R_()*16)*k,0]),.9+R_()*.9,(5+R_()*7)*k,1.8,[1.5,1.7,2.0],.15)}};
export const body=(X,R)=>!!R.big?.has('ice_castle');
export function castle(cx,X,beat){const{f,fx,time}=cx,dt=cx.dt||0,B=cx.R.big,z=X.z_||(X.z_={}),H=X.heart,hp=H.hp/H.max,t=X.t,IN=X.act==='in',die=X.act==='die',T=IN?t:99,c=[X.p[0],LAKE,X.p[2]],fl=H.flash||0,loc={},st={};
 // 門が、入って来た自機を向く
 if(z.yaw===undefined){const d=sub(f.p,c);z.yaw=-Math.PI/2-Math.atan2(d[2],d[0])-.12;z.cr=0;z.rt=X.rot}
 const free=T>2.55,D=die?t:0;
 // 城壁: せり上がり、冠が離れると沈む。倒すと冠を受けて傾き、湖へ沈む
 const up=smooth(0,2.2,T),sk=die?smooth(4.3,6.2,D):0,hit=die?spr(z,'hit',D>4.3?1:0,9,.35,dt):0,by=lerp(-112,0,up)-spr(z,'dp',free?DEEP:0,5.5,.55,dt)-3*hit-120*sk*sk,tl=.03*hit+.20*sk,bw=qmul(qaxis(norm([Math.cos(z.yaw),0,-Math.sin(z.yaw)]),tl),ry(z.yaw)),bp=add(c,[0,by,0]);
 if(dt>0&&(T<2.4||T>2.5&&T<3.2||D>4.3&&D<6))snow(fx,c,86,T<2.4?3:4,T<2.4?1:1.3);
 // 冠
 if(free)z.cr-=(X.rot-z.rt)*.3;z.rt=X.rot;const ch=!die&&X.m==='chg'?X.charge||0:0,seat=c[1]+by+SEAT;z.cy??=seat;
 if(!free){z.cy=seat;z.cy_=0}else spr(z,'cy',TOP-6*ch,ch>0?5:6.5,.38,dt);let cy=z.cy+(free?1.4*Math.sin(X.T*.7):0),cp=[c[0]+S()*.35*ch,cy,c[2]+S()*.35*ch],ct=0;
 // 倒すと3.4秒から落ち、4.3秒に城壁へ当たって、城と一緒に沈む
 if(die){const u=sat((D-3.4)/.9);ct=.14*u*u+tl*.6;cy=D<4.3?lerp(z.cd??=z.cy,seat-1,u*u):seat-1;cp=[c[0],cy,c[2]];if(D<3.4)cp=add(cp,[S()*.5*sat(D/3),-1.5*sat(D/3),S()*.5*sat(D/3)])}
 const cw=qmul(qaxis([Math.cos(z.yaw+.7),0,Math.sin(z.yaw+.7)],ct),ry(z.yaw+z.cr));loc.crown={p:cp,w:cw};
 if(free&&!z.seam&&IN){z.seam=1;for(let i=0;i<70;i++){const a=R_()*TAU,d=[Math.cos(a),.1*S(),Math.sin(a)];fx.p(0,add(mad(c,d,66),[0,SEAT,0]),mul(d,30+R_()*80),.4+R_()*.6,.14+R_()*.14,0,i%3?[.70,.88,1]:[1,.6,.25],12)}snow(fx,add(c,[0,SEAT,0]),62,26,1.4)}
 // 尖塔: 順に突き出す。扇弾の前は、撃つ向きの塔が引っ込み、撃った瞬間に突き出る
 const nx=X.rot*2+((X.n_||0)+1)*2.1,pull=!die&&X.act==='fight'&&X.m==='fan'&&X.wk<=0?smooth(.55,.08,X.g):0,shot=(X.n_||0)>(z.n||0);if(shot){z.la=nx-2.1;z.n=X.n_}
 for(let i=0;i<6;i++){const a=i*TAU/6,w=wrap(a-(z.yaw+z.cr)-nx),near=Math.max(0,Math.cos(w)*1.6-.6),g=T<2.75+i*.1?0:1,n=SP[i],s=spr(z,'g'+i,g,13,.36,dt);if(shot){const v=Math.max(0,Math.cos(wrap(a-(z.yaw+z.cr)-z.la))*1.6-.6);z['q'+i+'_']=(z['q'+i+'_']||0)+20*v}const q=spr(z,'q'+i,-pull*near,12,.34,dt),d=[Math.cos(a),0,Math.sin(a)];
  loc[n]={o:[d[0]*7*q,9*q-3*ch,d[2]*7*q],s:Math.max(.30,lerp(.34,1,s))};
  // 倒すと1つずつ外れて落ちる
  if(die&&D>.5+i*.42){const u=D-.5-i*.42,k=u*u;const dw=[Math.cos(a-z.yaw-z.cr),0,Math.sin(a-z.yaw-z.cr)],o=S0(B,i),p=add(add(cp,qrot(cw,o)),[dw[0]*13*u,-19*k+3*u,dw[2]*13*u]);loc[n]={p,w:qmul(qaxis([dw[2],0,-dw[0]],Math.min(2.4,.34*k)),cw)};if(p[1]<LAKE-2&&!z['w'+i]){z['w'+i]=1;snow(fx,[p[0],LAKE,p[2]],8,18,1.2)}if(p[1]<-70)loc[n].s=.001}}
 const pk=spr(z,'pk',T>3.35?1:0,12,.36,dt),pj=spr(z,'pj',T>3.5?1:0,12,.32,dt);loc.peaks={o:[0,-26*(1-pk)-4*ch,0]};loc.peak={o:[0,-44*(1-pj)-6*ch,0]};
 // 心臓と、それを囲む輪
 const op=spr(z,'op',X.wk>0||die?1:0,9,.42,dt),ho=IN?smooth(2.6,3.2,T):1,hs=(1.0+.05*beat+fl*.08+.14*sat(op))*(1+.22*sat(D/3.6))*ho*(1-smooth(3.75,4.15,D));
 loc.heart={p:H.p,w:qmul(ry(X.T*.35),rx(.3)),s:Math.max(.001,hs)};loc.belt={p:add(H.p,[0,-15*sat(op),0]),w:qmul(qmul(ry(X.T*.5),rz(.32+.08*Math.sin(X.T*.9))),ry(X.T*(.9+1.6*ch))),s:Math.max(.001,(1.06+.16*sat(op)+.10*Math.max(0,-op))*ho*(die?1-smooth(1.2,2.2,D):1))};
 // 門: 城壁の正面から外れて、心臓の前へ移り、いつも自機を向く。心臓が開く時は格子が外へ倒れる
 const fw=H.f||[0,0,1],mv=IN?smooth(2.55,3.45,T):1,gw=add(bp,qrot(bw,[-.6,22.8,-69])),gd=X.gd||0,g1=mad(H.p,fw,GATE+3*op-2.2*gd),gq=qlook(fw,.05*Math.sin(X.T*.6));let gp=add([0,1,2].map(i=>lerp(gw[i],g1[i],mv)),mul(fw,26*Math.sin(mv*Math.PI))),gr=qslerp(bw,gq,mv);
 if(die){const u=Math.max(0,D-1.1);gp=mad(add(gp,[0,-16*u*u,0]),fw,9*u);gr=qmul(qaxis(norm(cross(UP,fw)),Math.min(1.5,.4*u*u)),gr)}
 loc.gate={p:gp,w:gr};const gl=die&&gp[1]<-20?.001:1;loc.gate.s=gl;for(let i=0;i<6;i++){const a=KA[i],o=spr(z,'k'+i,op>.02||X.wk>0||die?1:0,8.5-i%3,.36,dt);loc['k'+i]={q:qaxis([Math.sin(a),-Math.cos(a),0],1.78*o-.10*gd)};st['k'+i]=[gd*.8,0,1,0]}
 st.gate=[gd*.8,0,1,0];
 // 灯: 心臓の鼓動と、傷が増えるほど赤む割れ目
 const hot=(die?.55:.30*(1-hp))*beat*(1-sk),all=[fl*.10,0,.9*beat*(1-.7*sat(D/4)),hot];st.heart=[fl*.7,0,.50+.55*beat+.4*ch+.30*sat(op)+.8*sat(D/3),0];st.furn=[0,0,(IN?1.6-1.0*mv:.6)*beat*(die?1-sat(D/3):1),0];
 B.put('ice_castle',B.pose('ice_castle',bp,bw,1,loc),1,all,st,'castle')}
let O=null;const S0=(B,i)=>{if(!O){const s=B.S.ice_castle,q=s.h.bones,c=q[s.ix.crown].o;O=SP.map(n=>sub(q[s.ix[n]].o,c))}return O[i]};
// 鏡1枚。弱るほど破片がずれてひびが開き、割れると破片が飛んで、空の枠が倒れながら湖へ落ちる。作り直しでは破片が集まる
let G=null;export function plate(cx,X,e){const B=cx.R.big,fx=cx.fx,dt=cx.dt||0,z=e.z_||(e.z_={b:0}),s=B.S.ice_mirror,fl=e.flash||0,lit=e.lit||0,cr=1-Math.max(0,e.hp)/e.max;G||=Array.from({length:11},(_,j)=>s.h.bones[s.ix['g'+j]].o);
 const n=e.n||[0,0,1],w0=qlook(n,.12*Math.sin(X.T*.5+e.i)),loc={},st={};let p=add(e.p,cr>.6&&e.hp>0?[S()*.2,S()*.2,S()*.2]:Z),w=w0,sc=1;
 if(e.hp<=0){if(!z.b){z.p=p;z.w=w0;z.n=n}z.b+=dt;if(z.b>3.2)return;const u=z.b;p=add(z.p,[0,-10*u*u,0]);w=qmul(qaxis(norm(cross(UP,z.n)),-.16*u*u),z.w);
  if(p[1]<LAKE+18&&!z.s){z.s=1;snow(fx,[p[0],LAKE,p[2]],14,30,1.2)}}
 else if(z.b){z.b=0;z.s=0;z.r=1}
 if(z.r){z.r=Math.max(0,z.r-dt/.9);sc=1-smooth(.35,1,z.r)*.999}
 for(let j=0;j<11;j++){const o=G[j],h=((j*.618+e.i*.37)%1)-.5,d=norm([o[0],o[1]*.8,0]),k=z.r?z.r*z.r*24:cr*cr*2.2+cr*.35;
  if(e.hp<=0){const u=z.b,v=add(add(qrot(z.w,mul(d,26+34*Math.abs(h))),mul(z.n,44*h)),[0,20+16*h,0]);loc['g'+j]={p:add(add(z.p,qrot(z.w,o)),[v[0]*u,v[1]*u-17*u*u,v[2]*u]),w:qmul(z.w,qaxis(norm([h,.6,d[0]]),u*(3+9*h))),s:Math.max(.001,1-smooth(1.7,2.6,u))}}
  else loc['g'+j]={o:mul(add(d,[0,0,h*1.4]),k),q:qaxis(norm([d[1],-d[0],h]),h*(cr*.30+z.r*2||0))};
  st['g'+j]=[lit>.5?0:fl*.7,0,(1+fl)*lit*(1.3+.2*Math.sin(cx.time*9)),0]}
 B.put('ice_mirror',B.pose('ice_mirror',p,w,sc,loc),sc,[fl*.6,0,.9*lit,0],st,'m'+e.i)}
