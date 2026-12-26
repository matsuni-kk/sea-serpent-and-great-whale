// 門番の絵。Tripoで1体丸ごと作った assets/boss/deep_keeper を、骨で動かす(骨の名前は tripo/deep/骨組み.mjs)
// 胴の場所・向きと、触手の点の列は keeper_move.js が決める(的の場所と同じ物)。ここは骨をそこへ運び、灯り・絞り羽根・へこみ・泡と泥を足す
import{add,sub,mul,mad,dot,cross,norm,dist,len,lerp,sat,smooth,qaxis,qmul,qrot,qlook,mix3}from'../../math.js';import{CORE}from'./keeper_move.js';
const N='deep_keeper',K=8,Y_=[0,1,0],X_=[1,0,0],Z_=[0,0,1],R=Math.random,sph=()=>[R()*2-1,R()*2-1,R()*2-1],inv=q=>[-q[0],-q[1],-q[2],q[3]];
// 線に沿う向き。寝かせた形の向き T0 から始めて、付け根から先へ、いちばん小さい回し方で運ぶ(真上へ立ててもねじれない)
const turn=(u,A,B)=>{const c=cross(A,B),d=dot(A,B);if(d<-.999)return u;return qrot((q=>{const l=Math.hypot(...q);return q.map(v=>v/l)})([c[0],c[1],c[2],1+d]),u)};
const along=(P,u,T0)=>{let T1=T0;return P.map((p,k)=>{const T=norm(sub(P[Math.min(P.length-1,k+1)],P[Math.max(0,k-1)]));if(T1)u=turn(u,T1,T);T1=T;u=norm(mad(u,T,-dot(u,T)));return qlook(T,0,u)})};
let R0=null;const rest=s=>{const b=n=>s.h.bones[s.ix[n]].o,L=[];for(let i=0;i<14;i++){const nm=i<9?`a${i}_`:`r${i-9}_`,P=[];for(let k=1;k<(i<9?K:3);k++)P.push(b(nm+k));P.unshift(sub(mul(P[0],2),P[1]));L.push({nm,P,g:dist(P[1],P.at(-1))/(P.length-2),T:norm(sub(P[1],P[0])),q:along(P,Y_).map(inv)})}const H=[];for(let k=0;k<8;k++){const o=b('bl'+k),l=Math.hypot(o[0],o[1]);H.push([-o[1]/l,o[0]/l,0])}return{L,H,dn:[0,1,2,3,4].map(k=>mul(norm(b('dn'+k)),-1)),core:b('core')}};
export function drawKeeper(X,cx,B){const big=cx.R.big,s=big.S[N],{f,time:t,dt}=cx;if(!s)return;R0||=rest(s);const D=X.bd,o=X.nv||={},die=X.act==='die',cr=X.crush||0,op=X.open||0,ch=X.charge||0,fl=X.core.flash||0,dent=X.dent||0,loc={},st={},q=D.q,p=D.bp,bs=D.bs,W=v=>D.W(v),x=D.sp.x,sp=len(sub(p,o.p||p))/Math.max(dt,1e-3);if(dt>0)o.p=p;
 const flick=.88+.12*Math.sin(t*9)*Math.sin(t*4.3),dead=dent>.35?(Math.sin(t*31+Math.sin(t*7)*4)>.75-dent?1:.35):1,lit=X.lit??1,eye=X.eye??1,lamp=(die?(X.t<1.7?1.25:X.fin?(Math.sin(X.t*23)*Math.sin(X.t*9)>-.1?.62:.16):R()<.55*(1-cr)?.9:.10):(.95-.35*dent)*flick*dead)*lit,all=[fl*.05,0,lamp,.06*dent+(X.fin?.05:.22*cr)];loc.body={s:bs};
 // 絞り羽根: 1枚ずつ、ふちのちょうつがいで外へ跳ね上がる。溜めている間は震え、炉が止まりかけると半ば閉じる
 for(let k=0;k<8;k++){const u=X.bl[k];loc['bl'+k]={q:qaxis(R0.H[k],-1.92*u-(ch>.3?.06*Math.sin(t*37+k*2):0)*op-.05*x[11]*Math.sin(t*53+k*1.7)*u)};st['bl'+k]=[fl*.10,0,lamp*(.3+.7*eye),.10*u+.35*ch]}
 const cw=mix3(W(R0.core),W(CORE),die?1-cr:smooth(.1,.9,op)),wk=X.wk>0?1:0,hot=die?Math.max(X.fin?.4*(1-smooth(5.6,8,X.t)):0,1-cr*1.1)*(X.t<1.7?1.5:.5+.5*R()):1;loc.core={p:cw,s:lerp(1,1.22,op)*(1+.05*op*Math.sin(t*6)+.10*ch)*(1-.7*cr),q:qaxis(Z_,op*t*.45)};st.core=[fl*.55,0,(.55+1.5*op+2.0*ch+.8*wk+(X.act==='in'?1.4*(1-smooth(3.6,5.6,X.t)):0))*eye*hot,(.10+.30*op+.45*ch)*eye*hot];
 // 横の球は胴の揺れに遅れて振れる。外殻のへこみは体力が減るごとに1か所ずつ、最後は順に大きくつぶれる
 [['tankR',1,2.35],['tankL',-1,3.1]].forEach(([n,g,T])=>{const c=die?smooth(T,T+.14,X.t):0;loc[n]={q:qmul(qaxis(Z_,D.sp.v[5]*-.0012+g*.012*Math.sin(t*.8-.6)),qaxis(X_,D.sp.v[3]*.0012+.014*Math.sin(t*.7+g))),s:1-.5*c};st[n]=[fl*.05,0,lamp*(1-c),.35*c*(1-sat((X.t-4.3)*.6))]});
 R0.dn.forEach((v,k)=>{const a=8.5*smooth(.10+.14*k,.17+.14*k,dent)+(die?17*smooth(2.0+.42*k,2.12+.42*k,X.t):0);loc['dn'+k]={o:mul(v,a)};st['dn'+k]=[fl*.05,0,lamp,(.06*dent+.022*a*(die?1:.35))*(die?1-sat((X.t-4.3)*.6):1)]});
 // 触手と後ろの脚: 点の列へ骨を置く。伸びたぶんは少し太らせる
 const z=X.slap,up=qrot(q,Y_);R0.L.forEach((L,i)=>{const a=i<9?D.a[i]:D.r[i-9],P=a.P,e=i<9?X.arm[i]:null,cut=e?.cut||0,on=e?.on?1:0,th=i<9?Math.min(1.72,Math.max(1,Math.pow(a.seg/L.g,.6))):1,sl=z&&z.e===e?smooth(0,z.T*.7,z.t)*(1-smooth(z.T+.2,z.T+.7,z.t)):0,Q=along(P,up,qrot(q,L.T)),n=P.length;
  for(let k=1;k<n;k++){const near=e?Math.exp(-(((k-4)/.8)**2)):0,h=e?.flash||0,c=cut>0?Math.exp(-cut*1.6):0,u=k/(n-1);loc[L.nm+k]={p:P[k],w:qmul(Q[k],L.q[k]),s:lerp(1,th,smooth(0,.3,u))*(1+.10*near*on*(1+.5*Math.sin(t*5+i)))*lerp(1,bs,.6)};st[L.nm+k]=[h*(.06+.30*near),0,cut>0?(die&&X.t<1.7?lamp*.6:0):lamp,on*near*(.75+.25*Math.sin(t*5+i))+sl*.55*smooth(3,7,k)+c*near]}
  // 速く動く触手は泡を引く。外れた触手は付け根から泡を吐く
  if(dt>0&&e){const v=a.V[6],l=len(v);if(l>150&&R()<l/420)for(let j=0;j<2;j++){const k=3+R()*4|0;B.bub(add(P[k],mul(sph(),8)),mul(v,.10),.25+R()*.9,1+R()*1.3)}if(cut>0&&cut<3&&R()<.7)B.bub(add(P[3],mul(sph(),6)),mul(sph(),5),.3+R()*.8,1.6+R())}});
 if(dt>0)water(X,cx,B,W,sp,o,dt);big.put(N,big.pose(N,p,q,1,loc),1,all,st);return cw}
// 水と泥: 突っ込むと水が裂け、吠えると口から泡が噴き出し、沈むと壁と底の泥が巻き上がる
const MUD=[.40,.37,.31];
function water(X,cx,B,W,sp,o,dt){const f=cx.f,t=X.t,once=(k,c,fn)=>{if(c&&!o[k]){o[k]=1;fn()}else if(!c)o[k]=0},die=X.act==='die';
 if(sp>110&&!X.fin)for(let i=0;i<3;i++){const a=R()*6.283,b=W([Math.cos(a)*64,Math.sin(a)*60,-8+R()*30]);B.bub(b,mul(sph(),8),.3+R()*1.3,1.2+R()*1.6)}
 const roar=X.act==='in'&&t>3.5&&t<4.7||(X.act==='core'||X.act==='mix'||X.act==='arm'&&X.set===1)&&t>.8&&t<1.4;
 if(roar)for(let i=0;i<4;i++){const v=qrot(X.bd.q,[(R()-.5)*50,(R()-.3)*50,-90-R()*60]);B.bub(add(W([0,0,-70]),mul(sph(),18)),v,.3+R()*1.4,1.4+R()*1.4)}
 once('ro',roar,()=>{for(let i=0;i<7;i++)B.fizz(add(W([0,0,-60]),mul(sph(),30)),mul(sph(),16),16+R()*12,1.4+R(),[1,1,1],.22);cx.cam.sh=Math.min(1,(cx.cam.sh||0)+.7)});
 for(let k=0;k<8;k++)once('b'+k,X.act==='open'&&X.bl[k]>.3,()=>{const b=add(W([0,0,-62]),mul(sph(),16));for(let i=0;i<9;i++)B.bub(b,add(mul(sph(),16),qrot(X.bd.q,[0,0,-26])),.4+R()*1.4,1.4+R()*1.5);cx.cam.sh=Math.min(.6,(cx.cam.sh||0)+.14)});
 if(X.act==='in'&&t>3.1&&t<4&&R()<.7)B.fizz(W([(R()-.5)*150,-50+R()*30,40]),[0,4,0],24+R()*16,2.4+R()*1.5,MUD,.30,0,1.4);
 // 沈む: 尾を引く泡と、殻から落ちる泥。下の岩棚の泥が柱になって立ち上る
 if(die&&t>2.6&&t<8){if(R()<.8)B.bub(W([(R()-.5)*90,40+R()*30,(R()-.5)*90]),[0,14,0],.5+R()*2.2,2.4+R()*2);if(R()<.5)B.fizz(W([(R()-.5)*110,30+R()*30,(R()-.5)*110]),[0,5,0],18+R()*16,2.6+R()*1.6,MUD,.34,0,1.4)}
 if(die&&t>4.6&&t<8){const u=smooth(4.6,6.6,t);if(R()<.35+.6*u){const a=R()*6.283,r=30+R()*150;B.fizz([X.A[0]+Math.cos(a)*r,f.ry-168+R()*40,X.A[2]+Math.sin(a)*r],[Math.cos(a)*7,9+R()*22*u,Math.sin(a)*7],34+R()*34,3.2+R()*2.4,MUD,.42,0,1.4)}}
}
