// 土竜の絵(Tripoで1体丸ごと作り、19本の骨に分けた assets/boss/under_mole)。動きの計算は mole.js、ここは骨の置き方だけ
// 骨: head=頭 core=喉の炉 jU jD=上下のあご mR mL=左右の小さいあご ring=刃の輪 neck s0..s7 tail=胴(1つ前の骨から遅れて曲がる) cU cD=爪(弱点。胴を90度ひねって左右へ出す)
import{add,sub,mul,mad,dot,cross,norm,len,lerp,sat,clamp,damp,smooth,mix3,qaxis,qmul,qrot}from'../../math.js';import{SEG}from'./mole.js';
const NM='under_mole',X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],PI=Math.PI,HX=.45; // HX=爪の大きさの足し分
// 前(-z)を f、上を u へ向ける
const bas=(f,u)=>{const z=mul(f,-1),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];if(t>0){const s=Math.sqrt(t+1)*2;return[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;return[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;return[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;return[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]};
const strike=t=>t<0?0:t<.13?(t/.13)**2:t<.24?1:1-smooth(.24,.95,t); // 一気に突き出し、止まり、0.7秒かけて戻る
const flat=(u,f)=>{const v=mad(u,f,-dot(u,f)),l=len(v);return l>.05?mul(v,1/l):norm(cross(f,Math.abs(f[0])>.8?Z_:X_))};
export class MoleBig{
 constructor(){this.tr=[];this.u=Y_;this.rl=0;this.rg=0;this.j=.05;this.m=.05;this.fl=0;this.act=''}
 // 掘っている間の通り道。頭は表面から半分出し、胴は後ろほど深く岩の中へ入る
 trail(p,o){const T=this.tr;if(!T.length||len(sub(T[0].p,p))>40)T.length=0;if(!T.length||len(sub(T[0].p,p))>1.6)T.unshift({p:p.slice(),o});if(T.length>110)T.pop()}
 onTrail(d,v){const T=this.tr;let a=0,q=T[0];for(let i=1;i<T.length;i++){const l=len(sub(T[i].p,T[i-1].p));if(a+l>=d){const u=(d-a)/(l||1);return[mix3(T[i-1].p,T[i].p,u),T[i].o]}a+=l;q=T[i]}return[mad(q.p,v,-(d-a)),q.o]}
 draw(X,cx,MK){const{f,R,time,dt}=cx,B=R.big;if(!B?.has(NM))return false;const S=B.S[NM],o=n=>S.h.bones[S.ix[n]].o,H=o('head')[2],hp=X.maw.hp/X.maw.max,die=X.act==='die',digs=X.act==='dig'||X.act==='back';if(digs&&!MK)return true;
  if(this.act!==X.act){this.act=X.act;if(X.act==='dig'||X.act==='back')this.tr.length=0;this.ks=9}
  // 撃つ時の溜めと突き出し。mole.js の撃つ時刻(顔を出してから0.80 / 1.55 / 2.10秒)に合わせる
  let A=0,ks=9;if(X.act==='peek'&&!(X.wk>0))for(const[t,c]of[[.80,1],[1.55,hp<.8],[2.1,X.T>120]]){if(!c)continue;const d=t-X.t;if(d>0&&d<.42)A=Math.max(A,smooth(0,.6,1-d/.42));if(d<=0)ks=-d}
  if(X.act==='beam'){A=X.m==='chg'?smooth(0,.5,X.charge||0):0;this.bt=X.m==='beam'?(this.bt||0)+dt:0;if(this.bt>0)ks=Math.min(this.bt,.2)}
  if(X.act==='ram'){A=X.t<1.15?smooth(.3,.75,X.t):0;if(X.t>=1.15)ks=X.t-1.15}
  this.A=damp(this.A||0,A,A>(this.A||0)?13:24,dt);A=this.A;const K=l=>strike(ks-l),ch=X.charge||0,wk=X.wk>0;
  // 胴の通り道: 距離 d の所の位置
  let P,U=null;const nd=X.nd,N=nd.length;
  if(digs){this.trail(MK.p,MK.o);const v=MK.v,dp=d=>4-Math.pow(Math.max(0,d-6),1.12)*.42;P=d=>{const[p,q]=this.onTrail(Math.max(0,d),v);return mad(d<0?mad(p,v,-d):p,q,dp(d))};U=MK.o}
  else{const g=k=>k<0?X.p:nd[Math.min(N-1,k)].p;P=d=>{const k=d/SEG-.9;if(k<=0)return mix3(X.p,nd[0].p,Math.max(0,d)/(SEG*.9));if(k>=N-1){const a=g(N-1),v=norm(sub(a,g(N-2)));return mad(a,v,(k-N+1)*SEG)}const i=Math.floor(k);return mix3(g(i),g(i+1),k-i)}}
  // 突き出しは頭から尾へ、節ごとに0.045秒ずつ遅れて伝わる
  const W=['neck','s0','s1','s2','s3','s4','s5','s6','s7','tail'],D=W.map(n=>o(n)[2]-H),pt=[],h0=digs?P(0):X.p,hf=digs?MK.v:X.f,wob=digs||die?0:1;
  const mv=i=>digs?0:(-6*A+6.5*K(i*.045))*Math.exp(-i*.30);D.forEach((d,i)=>{let p=P(d);p=mad(p,hf,mv(i+1));if(wob)p=add(p,[0,(.9+.5*A)*Math.sin(time*3.7-i*.62),0]);pt.push(p)});const end=P(D[9]+24);
  // 頭の向き: 体の向きに、自機を見る動きを足す
  let F=hf;if(!digs&&X.act!=='ram'&&X.act!=='in'&&!die){const a=norm(sub(f.p,X.p));F=norm(mix3(hf,a,.42*sat(dot(hf,a)*1.4)))}this.hf=this.hf&&dt>0&&len(sub(this.hf,F))<1.2?norm(mix3(this.hf,F,1-Math.exp(-dt*(digs?20:7)))):F;F=this.hf;
  this.u=flat(U||this.u,F);if(!U){const w=flat(Y_,F);if(Math.abs(F[1])<.86)this.u=norm(mix3(this.u,w,1-Math.exp(-dt*3)));this.u=flat(this.u,F)}
  // 撃たれた時の揺れ
  if((X.maw.flash||0)>.92&&!this.f0&&dt>0)this.hv=(this.hv||0)+((this.hn=(this.hn||0)+1)%2?1:-1)*1.7;this.f0=(X.maw.flash||0)>.92;this.hv=(this.hv||0)+(-(this.hx||0)*300-(this.hv||0)*10)*Math.min(dt,.033);this.hx=(this.hx||0)+this.hv*Math.min(dt,.033);
  // 掘る間は頭ごと回る。顔を出したら、上下のあごがそろう向きで止まる
  const drill=digs||X.act==='ram'||X.act==='in'&&X.jaw<.25||X.act==='peek'&&X.t<.30&&!wk;if(drill)this.rl+=(X.spn||0)*.42*dt;else{const g=Math.round(this.rl/PI)*PI;this.rl=damp(this.rl,g,11,dt)}this.rg+=(X.spn||0)*.55*dt;
  this.j=damp(this.j,X.jaw,16,dt);this.m=damp(this.m,X.jaw,8,dt);const jw=clamp(this.j+.35*A*(X.act==='peek')-.35*K(.0)*(X.act==='peek'),0,1.15),op=v=>lerp(-.33,.36,v),dead=die?sat(X.t/3.5):0;
  const Hq=qmul(bas(F,this.u),qmul(qaxis(Z_,this.rl+(this.hx||0)+(wk?.05*Math.sin(time*31):0)),qaxis(X_,.10*A-.12*K(.02)+(wk?-.10:0)))),hpos=add(mad(h0,hf,mv(0)),wob?[0,.5*Math.sin(time*3.7+.6),0]:[0,0,0]),loc={},st={};
  loc.head={p:hpos,w:Hq};loc.jU={q:qaxis(X_,op(jw)+(wk?.05*Math.sin(time*13):0))};loc.jD={q:qaxis(X_,-op(jw)*1.05-(wk?.05*Math.sin(time*11+1):0))};const mm=lerp(-.20,.62,clamp(this.m,0,1.1));loc.mR={q:qaxis(Y_,-mm)};loc.mL={q:qaxis(Y_,mm)};loc.ring={q:qaxis(Z_,this.rg-this.rl)};
  // 胴: 前の節の終わりと次の節の始まりを結ぶ向きに置く。ひねりは頭から尾へ遅れる
  let u=this.u,pf=F;W.forEach((n,i)=>{const a=pt[i],b=pt[i+1]||end,d=norm(sub(a,b));u=flat(u,d);pf=d;const tw=-PI/2+(drill&&!digs?0:.10*Math.sin(time*1.5-i*.55));loc[n]={p:a,w:qmul(bas(d,u),qaxis(Z_,tw)),s:1+(digs?0:.016*Math.sin(time*3.7-i*.62-.5))}});void pf;
  // 爪: 掘る時は後ろへ寝かせ、待つ間は左右で違う間合いで土をかく。壊れたら焦げて折れ下がる
  /* 撃たれた光は口の中と刃の縁だけ。全身に掛けると、撃ち続ける間ずっと橙に光って地の黒い鉄が消える */const fl=X.maw.flash||0,ex=die?.4+1.3*Math.random():1;for(const c of X.cl){const R_=c.sd>0,n=R_?'cU':'cD',s=R_?1:-1,br=c.hp<=0;c.dr=lerp(c.dr||0,br?1:0,1-Math.exp(-3*dt));const ww=time*(wk?12:2.6)+c.sd*1.4,sw=X.act==='ram'||digs?.75:-.12+.30*Math.sin(ww+.5*Math.sin(ww))-.30*A+.45*K(.06);loc[n]={q:qaxis(X_,s*lerp(sw,1.15,c.dr)),s:1+HX+.5*(1-c.dr)};st[n]=[(c.flash||0)*.4,br?.90:0,br?0:1.2,0]}
  // 灯: 胴の窓は尾から頭へ流れる。溜めの熱も尾から頭へ走り、喉で光る。傷むほど焦げが広がる
  const brn=die?.35+.5*dead:hp<.33?.34:hp<.66?.18:0;W.forEach((n,i)=>{const w=Math.pow(.5+.5*Math.sin(time*(ch>0?14:4.2)+i*.8),4),h=sat((ch*1.5-i/10)*2.5);st[n]=[0,brn*(i%3===1?1.25:.7),(1.4+2.6*w+3*h+(X.act==='ram'?1.2:0))*ex,.35*h+dead*.3]});
  const gl=Math.max(jw,ch)*(X.maw.on||ch>0||X.act==='in'?1:.35);st.head=[fl*.05,brn*.8,(1.2+1.6*gl+2*ch)*ex,.25*ch+dead*.3];st.core=[fl*.8,0,(1.2+6.5*gl+9*ch+(wk?5+2*Math.sin(time*17):0))*ex,0];for(const n of['jU','jD','mR','mL'])st[n]=[fl*.10,brn*.6,(1+2.0*gl+3*ch)*ex,.30*ch+dead*.2];st.ring=[fl*.05,brn*.5,1,drill?.10+.25*(X.hot||0):.04];
  B.put(NM,B.pose(NM,hpos,Hq,1,loc),1,[0,0,1,0],st);this.hq=Hq;this.hp=hpos;return true}}
