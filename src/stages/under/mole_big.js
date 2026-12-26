// 土竜の絵(Tripoで1体丸ごと作り、19本の骨に分けた assets/boss/under_mole)。動きの計算は mole.js、ここは骨の置き方だけ
// 骨: head=頭 core=喉の炉 jU jD=上下のあご mR mL=左右の小さいあご ring=刃の輪 neck s0..s7 tail=胴(1つ前の骨から遅れて曲がる) cU cD=爪(弱点。胴を90度ひねって左右へ出す)
import{add,sub,mul,mad,dot,cross,norm,len,lerp,sat,clamp,damp,smooth,mix3,qaxis,qmul,qrot}from'../../math.js';import{SEG}from'./mole.js';
const NM='under_mole',X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],PI=Math.PI,HX=.45; // HX=爪の大きさの足し分
// 前(-z)を f、上を u へ向ける
const bas=(f,u)=>{const z=mul(f,-1),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];if(t>0){const s=Math.sqrt(t+1)*2;return[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;return[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;return[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;return[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]};
const flat=(u,f)=>{const v=mad(u,f,-dot(u,f)),l=len(v);return l>.05?mul(v,1/l):norm(cross(f,Math.abs(f[0])>.8?Z_:X_))};
export class MoleBig{
 constructor(){this.tr=[];this.u=Y_;this.rl=0;this.rg=0;this.j=.05;this.m=.05;this.fl=0;this.act=''}
 // 掘っている間の通り道。頭は表面から半分出し、胴は後ろほど深く岩の中へ入る
 trail(p,o){const T=this.tr;if(!T.length||len(sub(T[0].p,p))>40)T.length=0;if(!T.length||len(sub(T[0].p,p))>1.6)T.unshift({p:p.slice(),o});if(T.length>110)T.pop()}
 onTrail(d,v){const T=this.tr;let a=0,q=T[0];for(let i=1;i<T.length;i++){const l=len(sub(T[i].p,T[i-1].p));if(a+l>=d){const u=(d-a)/(l||1);return[mix3(T[i-1].p,T[i].p,u),T[i].o]}a+=l;q=T[i]}return[mad(q.p,v,-(d-a)),q.o]}
 draw(X,cx,MK){const{f,R,time,dt}=cx,B=R.big;if(!B?.has(NM))return false;const S=B.S[NM],o=n=>S.h.bones[S.ix[n]].o,H=o('head')[2],hp=X.maw.hp/X.maw.max,die=X.act==='die',digs=X.act==='dig'||X.act==='back';if(digs&&!MK)return true;
  if(this.act!==X.act){this.act=X.act;if(X.act==='dig'||X.act==='back')this.tr.length=0;this.ks=9}
  const ch=X.charge||0,wk=X.wk>0;
  // 胴の通り道: 距離 d の所の位置
  let P,U=null;const nd=X.nd,N=nd.length;
  if(digs){this.trail(MK.p,MK.o);const v=MK.v,dp=d=>4-Math.pow(Math.max(0,d-6),1.12)*.42;P=d=>{const[p,q]=this.onTrail(Math.max(0,d),v);return mad(d<0?mad(p,v,-d):p,q,dp(d))};U=MK.o}
  else{const g=k=>nd[Math.min(N-1,k)].p;P=d=>{const k=d/SEG-.9;if(k<=0)return mix3(X.p,nd[0].p,Math.max(0,d)/(SEG*.9));if(k>=N-1){const a=g(N-1),v=norm(sub(a,g(N-2)));return mad(a,v,(k-N+1)*SEG)}const i=Math.floor(k);return mix3(g(i),g(i+1),k-i)}}
  // 溜め・振り・遅れは mole_body.js が節の場所に入れてある。ここでは足さない
  const W=['neck','s0','s1','s2','s3','s4','s5','s6','s7','tail'],D=W.map(n=>o(n)[2]-H),h0=digs?P(0):X.p,hf=digs?MK.v:X.f,pt=D.map(d=>P(d)),end=P(D[9]+24);
  const F=this.hf=digs&&this.hf&&dt>0&&len(sub(this.hf,hf))<1.2?norm(mix3(this.hf,hf,1-Math.exp(-dt*20))):hf;
  this.u=flat(U||this.u,F);if(!U){const w=flat(Y_,F);if(Math.abs(F[1])<.86)this.u=norm(mix3(this.u,w,1-Math.exp(-dt*3)));this.u=flat(this.u,F)}
  // 撃たれた時の揺れ
  if((X.maw.flash||0)>.92&&!this.f0&&dt>0)this.hv=(this.hv||0)+((this.hn=(this.hn||0)+1)%2?1:-1)*1.7;this.f0=(X.maw.flash||0)>.92;this.hv=(this.hv||0)+(-(this.hx||0)*300-(this.hv||0)*10)*Math.min(dt,.033);this.hx=(this.hx||0)+this.hv*Math.min(dt,.033);
  // 掘る間は頭ごと回る。顔を出したら、上下のあごがそろう向きで止まる
  const drill=digs||!!X.drl;if(drill)this.rl+=(X.spn||0)*.42*dt;else{const g=Math.round(this.rl/PI)*PI;this.rl=damp(this.rl,g,15,dt)}this.rg+=(X.spn||0)*.55*dt;
  // 口は、上下のあごが先、左右の小さいあごが遅れて開く。閉じる時は一気に噛み合う
  this.j=damp(this.j,X.jaw,X.jaw<this.j?34:26,dt);this.m=damp(this.m,X.jaw,X.jaw<this.m?26:13,dt);const jw=clamp(this.j,0,1.3),op=v=>v<1?lerp(-.33,.40,v):.40+(v-1)*.75,dead=die?sat(X.t/3.5):0,arm=X.arm||0,sp_=Math.max(0,arm),tl=(X.tilt||0)*PI/180;
  const Hq=qmul(bas(F,this.u),qmul(qaxis(Z_,this.rl+tl+(this.hx||0)+(wk?.04*Math.sin(time*31):0)),qaxis(X_,wk?-.06:0))),hpos=h0,loc={},st={};
  loc.head={p:hpos,w:Hq};loc.jU={q:qaxis(X_,op(jw)+(wk?.05*Math.sin(time*13):0))};loc.jD={q:qaxis(X_,-op(jw)*1.05-(wk?.05*Math.sin(time*11+1):0))};const mm=lerp(-.20,.62,clamp(this.m,0,1.3));loc.mR={q:qaxis(Y_,-mm)};loc.mL={q:qaxis(Y_,mm)};/* 刃の輪は、吠える・噛みつく時にたてがみのように開く */loc.ring={q:qaxis(Z_,this.rg-this.rl),s:1+.16*sp_-.05*Math.max(0,-arm)};
  // 胴: 前の節の終わりと次の節の始まりを結ぶ向きに置く。ひねりは頭から尾へ遅れる
  let u=this.u,pf=F;W.forEach((n,i)=>{const a=pt[i],b=pt[i+1]||end,d=norm(sub(a,b));u=flat(u,d);pf=d;const tw=-PI/2+tl*Math.exp(-i*.45)+(drill&&!digs?0:.07*Math.sin(time*1.5-i*.55));loc[n]={p:a,w:qmul(bas(d,u),qaxis(Z_,tw)),s:1+(digs?0:.014*Math.sin(time*2.3-i*.62-.5)+.075*(X.fat||0)*Math.exp(-i*.10))}});void pf;
  // 爪: 掘る時は後ろへ寝かせ、待つ間は左右で違う間合いで土をかく。壊れたら焦げて折れ下がる
  /* 撃たれた光は口の中と刃の縁だけ。全身に掛けると、撃ち続ける間ずっと橙に光って地の黒い鉄が消える */const fl=X.maw.flash||0,ex=die?.4+1.3*Math.random():1;for(const c of X.cl){const R_=c.sd>0,n=R_?'cU':'cD',s=R_?1:-1,br=c.hp<=0;c.dr=lerp(c.dr||0,br?1:0,1-Math.exp(-3*dt));const ww=time*(wk?12:2.2)+c.sd*1.4,dg=X.stk===undefined?0:smooth(.05,.45,X.stk)-smooth(.55,.95,X.stk),sw=digs?.95-1.15*dg*(c.sd>0?1:.85):arm<0?lerp(-.02,-.42,-arm):lerp(-.02,1.18,Math.min(1.25,arm))+(drill?0:.10*(1-Math.min(1,sp_))*Math.sin(ww+.5*Math.sin(ww)));loc[n]={q:qaxis(X_,s*lerp(sw,1.15,c.dr)),o:br?[0,0,0]:[0,s*(4.2*sp_-1.2*Math.max(0,-arm)),-3.5*sp_],s:1+HX+.5*(1-c.dr)+.42*sp_*(1-c.dr)};st[n]=[(c.flash||0)*.4,br?.90:0,br?0:1.2,0]}
  // 灯: 胴の窓は尾から頭へ流れる。溜めの熱も尾から頭へ走り、喉で光る。傷むほど焦げが広がる
  const brn=die?.35+.5*dead:hp<.33?.34:hp<.66?.18:0;W.forEach((n,i)=>{const w=Math.pow(.5+.5*Math.sin(time*(ch>0?14:4.2)+i*.8),4),h=sat((ch*1.5-i/10)*2.5);st[n]=[0,brn*(i%3===1?1.25:.7),(1.4+2.6*w+3*h+(X.act==='ram'?1.2:0))*ex,.35*h+dead*.3]});
  const gl=Math.max(jw,ch)*(X.maw.on||ch>0||X.act==='in'?1:.35);st.head=[fl*.05,brn*.8,(1.2+1.6*gl+2*ch)*ex,.25*ch+dead*.3];st.core=[fl*.8,0,(1.2+6.5*gl+9*ch+(wk?5+2*Math.sin(time*17):0))*ex,0];for(const n of['jU','jD','mR','mL'])st[n]=[fl*.10,brn*.6,(1+2.0*gl+3*ch)*ex,.30*ch+dead*.2];st.ring=[fl*.05,brn*.5,1,drill?.10+.25*(X.hot||0):.04];
  if(!digs)this.rim(X,cx);
  B.put(NM,B.pose(NM,hpos,Hq,1,loc),1,[0,0,1,0],st);this.hq=Hq;this.hp=hpos;return true}
 // 縁の光。暗い洞窟で胴の丸みと曲がりを読ませる。胴の向こう側の上から、灯の琥珀色と縦穴の青を節2つへ当てる。岩の中の節には当てない
 rim(X,cx){const L=cx.fx?.li,c=cx.cam?.p;if(!L||!c||!X.C)return;const U=this.rl_||=[{r:120,max:.12},{r:135,max:.12},{r:120,max:.12}],h=X.act==='die'?Math.max(.25,1-X.t/5):1;
  [[1,1,[7600,5000,2300]],[5,-1,[3000,5400,9400]],[9,1,[6600,4300,2000]]].forEach(([k,s,q],i)=>{const n=X.nd[Math.min(k,X.nd.length-1)].p,l=U[i],d=Math.hypot(n[0]-X.C[0],n[2]-X.C[2]),v=norm(sub(n,c)),w=norm(cross(v,Y_)),o=sat((k*SEG<X.out-4?1:0)*(d-62)/24)*h;this.lk??=[0,0,0];this.lk[i]=damp(this.lk[i],o,14,cx.dt);if(this.lk[i]<.02)return;l.p=add(mad(mad(n,v,24),w,s*26),[0,30,0]);l.c=mul(q,this.lk[i]);l.life=l.max;if(!L.includes(l))L.push(l)})}}
