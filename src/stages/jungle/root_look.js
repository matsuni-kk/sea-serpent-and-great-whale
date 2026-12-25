// ボス「根の機械」の絵。Tripoで1体丸ごと作った assets/boss/jungle_root を、骨80本で動かす
// 胴は自機の方へ回り、8本の脚は地面に刺さったまま。脚の形は roots.js の rootQ(当たりと同じ線)へ沿わせるので、絵と当たりがずれない
import{add,sub,mul,mad,dot,cross,norm,len,lerp,sat,clamp,damp,smooth,qaxis,qmul,qrot,qlook}from'../../math.js';import{NR,EYES,rootQ,tip}from'./roots.js';import{spr}from'./mobs_look.js';
const R=Math.random,S=()=>R()*2-1,X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],FC=[1,.42,.10],K=9,TH=1.42,inv=q=>[-q[0],-q[1],-q[2],q[3]],idle=(t,T,d=0)=>{const a=(t-d)/T*6.2832;return Math.sin(a+.45*Math.sin(a))};
// 元の立体の脚: 節ごとの向き(付け根から先へ)と横の向き
let R0=null;const rest=s=>{const o=[];for(let i=0;i<NR;i++){const P=[];for(let k=0;k<K;k++)P.push(s.h.bones[s.ix[`g${i}_${k}`]].o);const d=sub(P[K-1],P[0]),h=norm([d[0],0,d[2]]),l=norm(cross(h,Y_));o.push(P.map((p,k)=>inv(qlook(norm(sub(P[Math.min(K-1,k+1)],P[Math.max(0,k-1)])),0,l))))}return o};
export function drawRoot(X,cx){const{f,fx,dt,time:t}=cx,B=cx.R.big,s=B?.S.jungle_root;if(!s)return;R0||=rest(s);const o=X.nv||={bk:Array.from({length:NR},()=>new Float32Array(K)),ey:[0,0,0]},die=X.act==='die',F=X.f||[0,0,1],rt=norm(cross(F,Y_)),ch=X.charge||0,fl=X.core.flash||0,L=X.lane,loc={},st={};
 // 胴の動き: 息 → 溜めで後ろへ引く → 吐くと同時に突き出して反動で戻る。叩きつけでは、振る脚と反対へ傾いてから、振り下ろす側へ倒れ込む
 if(dt>0){const n=(X.sh||0)*10+(X.do==='spit'?1:0);if(X.do==='spit'&&n!==o.sn&&X.sh>0)o.rcv=(o.rcv||0)+46;o.sn=n;if(fl>.8&&(o.fl||0)<=.8&&X.wk>0)o.rcv=(o.rcv||0)-7;o.fl=fl;if(X.act!==o.act){if(X.act==='down')o.tiv=(o.tiv||0)+.9;o.act=X.act}}
 const pull=X.do==='spit'?smooth(.1,.6,X.dt)*(1-smooth(.6,.7,X.dt)):.9*ch,sd=L?Math.sign(dot(sub(tip(X,L.i),X.C),rt)):0,sw=L?smooth(0,.8,L.t)*(1-smooth(1.0,1.2,L.t))*-1+smooth(1.0,1.2,L.t)*(1-smooth(1.6,2.3,L.t))*1.2:0;
 const rc=spr(o,'rc',-6*pull,13,.38,dt),ti=spr(o,'ti',X.tilt,11,.34,dt),ro=spr(o,'ro',sd*sw*.13,10,.5,dt),sh=die?.02*Math.sin(t*47)*(1-smooth(3.5,5,X.t)):ch>.4?.004*ch*Math.sin(t*61):0,bz=.9*idle(X.T,3.6);
 const dn=die?smooth(1.6,5,X.t):0,p=add(mad(X.p,F,rc),[0,bz-9*(ti-X.tilt)-34*dn,0]),q=qmul(qlook(F,0),qmul(qaxis(X_,-.05*idle(X.T,3.6,.25)*.4+.17*ti+.10*pull-.012*rc+.22*dn),qaxis(Z_,ro+sh+.10*dn)));
 // 水の玉と枝は、胴の動きに遅れて揺れる
 const yw=X.yaw||0,dy=Math.atan2(Math.sin(yw-(o.yw??yw)),Math.cos(yw-(o.yw??yw)));o.yw=yw;const lg=spr(o,'lg',clamp(dt>0?dy/dt*.16:0,-.16,.16)-ro*.7,7,.22,dt),kx=spr(o,'kx',-.02*rc-.10*(ti-X.tilt),8,.2,dt);
 const lamp=die?.25+.9*R()*(1-dn):.30+.10*Math.sin(X.T*1.7)+1.2*ch+.6*X.tilt,/* 傷つくと、黒く焦げるのではなく、溝の奥が赤く熱を持つ。全体が焦げるのは倒れた時だけ */hurt=1-X.core.hp/X.core.max,bd=die?sat(X.t/3):0,all=[fl*.16,bd,lamp,die?.5*(1-dn):.16*X.tilt+.30*hurt*hurt];
 // 扉: 閉じている間は中央で合わさり、開くと外側のちょうつがいで70度開く。炉の玉は奥で強く光る
 const op=X.op,cl=1-smooth(0,.35,op),a=1.24*smooth(.08,1,op),jt=ch>.3?.01*Math.sin(t*53):0;loc.doorR={o:[-11.6*cl,0,0],q:qaxis(Y_,-a+jt)};loc.doorL={o:[11.6*cl,0,0],q:qaxis(Y_,a-jt)};loc.core={o:[0,0,-6*op],q:qmul(qaxis(Y_,t*.5),qaxis(Z_,t*.33)),s:1+.05*op*Math.sin(t*7)+.10*ch};st.core=[fl,die?dn*.8:0,.35+2.6*op+2.4*ch,.3*op];st.doorR=st.doorL=[fl*.2,bd,lamp*.6,.5*op+.5*ch];
 X.eye.forEach((e,i)=>{o.ey[i]=damp(o.ey[i],e.hp>0?0:1,4,dt);if(i>1)return;const n=i?'L':'R',x=i?-1:1,v=o.ey[i];loc['tank'+n]={q:qmul(qaxis(Z_,-lg+x*.018*idle(X.T,3.6,.45+i*.2)+x*.10*v),qaxis(X_,kx)),s:1-.10*v};st['tank'+n]=[(e.flash||0)*.7,Math.max(bd,sat(v*1.06)),(1-v)*(.9+.3*Math.sin(X.T*2.3+i)+.8*(X.act==='drink')),.35*v*(1-dn)];loc['horn'+n]={q:qmul(qaxis(Z_,-lg*1.5+x*.03*idle(X.T,3.6,.7)),qaxis(X_,kx*1.4))};st['horn'+n]=all});
 // 脚: 8本の節を rootQ の線へ乗せる。燃える・焦げる・水で戻るは、火のついた所(先から3割)から両側へ走る
 for(let i=0;i<NR;i++){const r=X.rs[i],P=[],bk=o.bk[i];for(let k=0;k<K;k++)P.push(rootQ(X,i,k/(K-1),[0,0,0]));const d=sub(P[K-1],P[0]),h=norm([d[0],0,d[2]]),l=norm(cross(h,Y_)),slam=L?.i===i?sat(L.t/.8)*(1-smooth(1.35,2.1,L.t)):0,dr=X.act==='drink'?X.t*1.1:r.wet>7?(8-r.wet)*1.2:-1;
  for(let k=0;k<K;k++){const u=k/(K-1),n=`g${i}_${k}`,on=die?smooth(0,1,X.t*.8-(1-u)*1.2):r.st?sat(r.t*2.2-Math.abs(u-.72)*2.6):0;bk[k]=on>bk[k]?on:damp(bk[k],on,7,dt);const T=norm(sub(P[Math.min(K-1,k+1)],P[Math.max(0,k-1)])),b=bk[k],hot=r.st===1?.75+.25*Math.sin(t*17+k*2+i):r.hot*.7,/* 吸い上げた水が、先から付け根へふくらんで上る */w=dr>=0?Math.exp(-((((1-u)-dr)*6.8)**2)):0;
   loc[n]={p:P[k],w:qmul(qlook(T,0,l),R0[i][k]),s:TH*(1-.10*b+.26*w+.10*slam*u)*(k===K-1?.92-.40*slam:1)};/* 焦げは一気に最後まで進める。途中で止めると、縁の赤い光が面いっぱいに残って塗り絵に見える */st[n]=[0,sat(b*1.05),.22+1.4*w,Math.max(b*hot*.8,slam*smooth(.35,1,u)*(1.1+.4*Math.sin(t*38)))]}
  if(dt>0&&r.wet>0&&R()<.35){const q=rootQ(X,i,.35+.6*R(),[0,0,0]);fx.p(4,add(q,[S()*6,-4,S()*6]),[S()*2,-14,S()*2],.8,1.2+R(),1.2,[.62,.78,.86],.30)}
  if(slam>.2&&dt>0){const q=tip(X,i);fx.p(8,q,[0,0,0],.024,10+14*slam,0,FC,1.6*slam);for(let j=0;j<2;j++)fx.p(20,add(q,[S()*12,S()*6,S()*12]),[S()*12,-20,S()*12],.7,.10,0,[1,1,1],30)}}
 B.put('jungle_root',B.pose('jungle_root',p,q,1,loc),1,all,st);X.vp=p;X.vq=q;return[p,q]}
