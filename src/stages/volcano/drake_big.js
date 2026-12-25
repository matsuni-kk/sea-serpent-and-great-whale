// 火竜の絵(Tripoで1体丸ごと作った assets/boss/drake)。drake.js の30個の節に胴を沿わせ、頭・下あご・翼の指を1本ずつ動かす
// 立体の骨: s0..s29=背骨 head jaw armR foreR f0aR f0bR…f3bR(左は L)。寸法は 骨組み.mjs と同じ
import{add,sub,mul,mad,dot,cross,norm,len,lerp,sat,clamp,damp,smooth,mix3,qaxis,qmul,qrot,qnorm}from'../../math.js';import{N}from'./drake.js';
const inv=q=>[-q[0],-q[1],-q[2],q[3]],W=[0,1,0];
// 前(-z)を f、上を u へ向ける回転
const bas=(f,u)=>{const z=mul(f,-1),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];if(t>0){const s=Math.sqrt(t+1)*2;return[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;return[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;return[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;return[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]};
// 攻撃の時刻[秒]と、溜めの長さ。drake.js の撃つ時刻に合わせる
const TM={swim:[[2,4.6,6.6],.6],burn:[[3.1,5.2],.5],rain:[[1.1,1.88,2.66,3.44,4.22],.34],dive:[[1.25],1.05]};
const beat=a=>{const u=((a/6.28319)%1+1)%1;return u<.36?Math.cos(u/.36*Math.PI):-Math.cos((u-.36)/.64*Math.PI)}; // 1..-1 打ち下ろしは速く、引き上げはゆっくり
const strike=t=>t<0?0:t<.14?(t/.14)**2:t<.24?1:1-smooth(.24,1.0,t); // 一気に振って止まり、0.7秒かけて戻る
const PS=['arm','fore','f0a','f0b','f1a','f1b','f2a','f2b','f3a','f3b'],NX={arm:'fore',fore:null,f0a:'f0b',f1a:'f1b',f2a:'f2b',f3a:'f3b'};
// 骨の先(次の骨の無い所)の元の位置。[頭からの後ろ向き, 横]
const TIP={f0b:[.111,.489],f1b:[-.002,.430],f2b:[-.029,.298],f3b:[.012,.187]},S=273;
export class Drake{
 constructor(L){this.L=L;this.R=L.R}
 async load(){}
 rest(){const s=this.R.big.S.drake,b=n=>s.h.bones[s.ix[n]].o,o={};for(const e of['R','L'])for(const n of PS){const a=b(n+e),q=n==='fore'?b('f0a'+e):NX[n]?b(NX[n]+e):[(e==='R'?1:-1)*TIP[n][1]*S,a[1],-TIP[n][0]*S],d=norm(sub(q,a));o[n+e]={d,az:Math.atan2(d[2],Math.abs(d[0])),q0:inv(bas(d,W))}}return this.r0=o}
 pose(X,f,dt,time){if(!X||X.nd.length!==N){this.S=null;return}const B=this.R.big,s=B.S.drake;if(!s)return;const R0=this.r0||this.rest(),S=this.S||(this.S={u:null,j:.1,hf:X.f,fl:0}),nd=X.nd,loc={},st={},die=X.act==='die',dx=X.hv||0,front=1.45*dx+(X.heat>0?.3:0),lamp=die?.4+1.2*Math.random():.85+.25*Math.sin(time*2.1);
  // 溜め A(引いて止まる)と、振り K(秒の遅れ l を付けて読む)
  let A=0,ks=9;{const hp=X.head.hp/X.head.max,T=TM[X.act];if(T)for(const[i,t]of T[0].entries()){if(X.act==='swim'&&i===2&&hp>=.6||X.act==='rain'&&i===4&&hp>=.35)continue;const d=t-X.t;if(d>0&&d<T[1])A=Math.max(A,smooth(0,.55,1-d/T[1]));if(d<=0)ks=-d}if(X.act==='beam'){A=smooth(0,.55,X.charge||0)*(X.m==='beam'?0:1);S.bt=X.m==='beam'?(S.bt||0)+dt:0;if(S.bt>0)ks=S.bt}}const K=l=>strike(ks-l);S.A=damp(S.A||0,A,A>(S.A||0)?14:22,dt);A=S.A;
  // 撃たれた時の、頭の揺れ
  if((X.head.flash||0)>.92&&!S.f0&&dt>0){S.hv_=(S.hv_||0)+((S.hn=(S.hn||0)+1)%2?1:-1)*3.2}S.f0=(X.head.flash||0)>.92;S.hv_=(S.hv_||0)+(-(S.hx||0)*330-(S.hv_||0)*11)*Math.min(dt,.033);S.hx=(S.hx||0)+S.hv_*Math.min(dt,.033);
  let u=S.u||W,ff=nd[0].f;u=norm(mad(u,ff,-dot(u,ff)));const tw=mad(W,ff,-dot(W,ff)),k=Math.min(1,dt*3)*Math.min(1,len(tw)*1.2);if(len(tw)>.15)u=norm(mix3(u,norm(tw),k));S.u=u;const hu=u,U=[],Q=[];
  S.fl=Math.max(X.head.flash||0,S.fl-dt*6);
  // 胴: 息をして膨らみ、焼けは首から尾へ1秒ほどで広がる(冷える時は尾から戻る)
  for(let i=0;i<N;i++){const n=nd[i],f_=n.f;u=mad(u,f_,-dot(u,f_));const l=len(u);u=l>.05?mul(u,1/l):hu;const t=mad(W,f_,-dot(W,f_));if(len(t)>.3)u=norm(mix3(u,norm(t),.10));U.push(u);const q=bas(f_,u);Q.push(q);const h=die?.9:sat((front-i/N)*3.2)*Math.min(1,dx*2);/* 首: 溜めで上へ引き、振りで前へ突き出す */const nk=Math.exp(-((i/4.2)**2)),np=i<13?add(n.p,add(mul(u,nk*(7*A-3*K(i*.012))),mul(f_,nk*(-6*A+7*K(i*.012))))):n.p;if(!i)S.o=sub(np,n.p);loc['s'+i]={p:np,w:q,s:1+.035*Math.exp(-(((i-5)/3)**2))*Math.sin(time*1.9)};st['s'+i]=[S.fl*.55,0,lamp*(1+1.6*h),h*(die?.9:.58)]}
  // 頭: 体の向きに、自機を見る動きを足す。あごは遅れて閉じ、溜めと熱線の間は喉まで光る
  const at_=norm(sub(f.p,X.p)),lk=X.act==='beam'?.85:X.act==='swim'?.42:X.act==='burn'?.15:.3;let hf=norm(mix3(X.f,at_,lk*sat(dot(X.f,at_)*.8+.75)));S.hf=norm(mix3(S.hf,hf,1-Math.exp(-dt*7)));hf=S.hf;const r=norm(cross(hf,U[0])),HU=cross(r,hf),hq=bas(hf,HU);S.j=damp(S.j,X.jaw,14,dt);const gl=Math.max(X.charge||0,A*.7,X.m==='beam'||f.beam?.e===X.head?1:0),hh=die?1:Math.min(1,dx*1.6),rr=(X.roar_||0)*.05*Math.sin(time*46);
  const hp_=add(X.p,S.o||[0,0,0]);loc.head={p:hp_,w:qmul(hq,qmul(qaxis([0,0,1],rr+(S.hx||0)*1.6),qaxis([1,0,0],.22*A-.26*K(.02))))};loc.jaw={q:qaxis([1,0,0],lerp(.40,-.34,sat(S.j+.45*A+.6*K(0)))+rr)};st.head=[S.fl,0,lamp*(1+2.5*gl),Math.max(hh*.9,gl*.25)];st.jaw=[S.fl,0,lamp*(1+4*gl),Math.max(hh*.9,gl*.5)];this.hp=mad(hp_,hf,12);this.hf=hf;this.hu=HU;
  // 翼: 肩から指先へ、打つ動きが順に遅れて伝わる。fold=1で体の横へたたむ
  const o=n=>s.h.bones[s.ix[n]].o,F=X.fold*(1-.50*Math.max(A,K(0))),ph=X.flap,am=(1-.80*F)*(1-.85*Math.max(A,K(0))),sw=(l,k)=>beat(ph-l)*k*am+(.62*A-.85*K(l*.09))*(k/.62),h=die?.8:sat((front-.3)*3)*Math.min(1,dx*2);
  for(const e of['R','L']){const sg=e==='R'?1:-1,b=U[4],fr=nd[4].f,rt=norm(cross(fr,b)),bk=mul(fr,-1),dir=(az,el)=>add(mul(rt,sg*Math.cos(el)*Math.cos(az)),add(mul(bk,Math.cos(el)*Math.sin(az)),mul(b,Math.sin(el))));
   const put=(n,az1,el)=>{const q=R0[n+e],az=lerp(q.az,az1,F);loc[n+e]={w:qmul(bas(dir(az,el),dir(az,el+1.5708)),q.q0)};st[n+e]=[S.fl*.4,0,lamp*(1+h),h*(die?.55:.22)]};
   put('arm',1.15,lerp(.26,.62,F)+sw(0,.60));loc['arm'+e].p=add(nd[4].p,qrot(Q[4],sub(o('arm'+e),o('s4'))));put('fore',-1.05,lerp(.10,.10,F)+sw(.55,.66));
   [1.42,1.50,1.58,1.68].forEach((z,j)=>{put(`f${j}a`,z,lerp(.04,.16+.05*j,F)+sw(1+j*.16,.62));put(`f${j}b`,z+.10,lerp(-.06,0,F)+sw(1.65+j*.2,.80))})}
  B.put('drake',B.pose('drake',X.p,Q[0],1,loc),1,[0,0,lamp,0],st)}
}
