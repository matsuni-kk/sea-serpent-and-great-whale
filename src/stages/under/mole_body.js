// 土竜の体。行動(mole.js)は「頭をどこへ・どちらへ向けて置くか」と「胴をどれだけたわませるか」だけを決め、力は穴の根元から頭、爪の順に遅れて伝わる
//  pose=穴から出ている体を、根元と頭を結ぶ曲線で作る。頭を引くと胴が余って大きくたわみ(溜め)、突き出すと胴が伸び切る(振り)
//  lead=先頭の通った跡をたどる(突進・飛び込み)  free=力が抜けて、重さだけで垂れ、柱に当たり、抜け落ちる
// 当たり判定も絵も、ここで決めた X.p(頭) と X.nd(胴の節) を使う
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,mix3}from'../../math.js';import{Springs,Past,Trail}from'../../motion.js';
const W=[0,1,0],RAD=Math.PI/180;
// 形の数。h=穴から見た頭の場所[自機の方へ,右へ,上へ]m  face=自機を見る向きからのずれ[上へ,右へ]度  a=根元の張り b=首の張り(大きいほど胴が丸くたわむ) g=胴の真ん中のずれ[前,右,上]m
//  arm=爪(-1 胴に沿わせて閉じる / 1 いっぱいに開く)  jaw=口  tilt=頭をかしげる度  fat=胴の縮み(1 縮んで太い / -1 伸びて細い)
const K=['h','face','a','b','g','arm','jaw','tilt','fat'],AT={h:0,face:3,a:5,b:6,g:7,arm:10,jaw:11,tilt:12,fat:13},NP=14;
export const form=(o,q)=>{const a=q?q.slice():[60,0,20,0,0,34,34,0,0,0,0,.1,0,0];for(const k of K)if(k in o){const v=o[k];if(v.length)v.forEach((x,i)=>a[AT[k]+i]=x);else a[AT[k]]=v}return a};
export const ix=AT;
const DL=[.05,.05,.05,.065,.065,0,.02,0,0,0,.05,.04,.075,.02]; // 遅れ[秒]。根元の張りとたわみが先、首、頭、爪の順
const SC=[1.15,1.15,1.15,1.15,1.15,1.2,1,1.2,1.2,1.2,1,1.3,.8,.9]; // 速さの割合。力は根元と胴の真ん中から始まる
export class MoleBody{
 constructor(N,SEG){this.N=N;this.G=SEG;this.S=new Springs(NP,14,.62);this.H=new Past(.4);this.T=new Trail(1.2);this.mode='';this.t=0;this.L=[];this.kick=0;this.bl=1}
 // 穴を決める。e=穴の口 nr=穴の向き。頭は穴の奥から始まる
 hole(e,nr,P){this.e=e.slice();this.nr=norm(nr);this.mode='pose';this.S.set(form({h:[0,0,0],a:8,b:12,arm:-1,jaw:0},P));this.H=new Past(.4);this.in_=-34;this.bl=1;this.kp=null}
 axes(p){const F=norm([p[0]-this.e[0],0,p[2]-this.e[2]]);return[F,[-F[2],0,F[0]]]}
 // 穴の奥の道。すぐ下へ曲がり、柱(床)の中を通る
 inner(o){const n=this.nr,e=this.e;for(let i=1;i<9;i++){const u=i/8,d=u*26;o.push(add(e,add(mul(n,-d*(1-.35*u)),[0,-16*u*u,0])))}const l=o[o.length-1];for(let i=1;i<9;i++)o.push([l[0],l[1]-i*22,l[2]]);return o}
 // 線の上の、頭からの長さ d の場所
 lay(P,X,hf){const o=this.nd||[],N=this.N,G=this.G,nd=[];let j=0,s=0,l=dist(P[0],P[1]);const at=d=>{while(d>s+l&&j<P.length-2){s+=l;j++;l=dist(P[j],P[j+1])}return mix3(P[j],P[j+1],(d-s)/(l||1))};
  for(let i=0;i<N;i++)nd.push({p:at((i+.9)*G)});if(this.mode==='lead'){/* 節ひとつで曲がれるのは28度まで。首が急に折れず、胴が外へ振れてから跡へ戻る */let a=P[0],u=mul(hf,-1);for(let i=0;i<N;i++){const L=i?G:.9*G;let v=norm(sub(nd[i].p,a));const c=dot(u,v),C=i?.883:.80;if(c<C){const q=mad(v,u,-c),l=len(q);v=l>1e-3?add(mul(u,C),mul(q,Math.sqrt(1-C*C)/l)):u}a=nd[i].p=mad(a,v,L);u=v}}if(this.bl<1&&this.old){const k=smooth(0,1,this.bl);nd.forEach((n,i)=>n.p=mix3(this.old[i],n.p,k))}
  for(let i=0;i<N;i++){const a=i?nd[i-1].p:P[0],b=nd[Math.min(N-1,i+1)].p;nd[i].f=norm(sub(a,b));nd[i].pp=o[i]?.p}this.nd=X.nd=nd;X.pp=X.p;X.p=P[0].slice();this.L=P;
  this.hf=this.hf&&this.bl<1?norm(mix3(this.hf,hf,.25)):hf;X.f=this.hf}
 fade(){this.old=this.nd?.map(n=>n.p.slice());this.bl=0}
 // M={P:形, w:速さ, z:粘り, eye:見る点, wob:待つ間の揺れ, dt}
 pose(X,M,dt){this.t+=dt;this.bl=Math.min(1,this.bl+dt/.28);if(this.mode==='lead'||this.mode==='free'){this.fade();this.mode='pose'}
  const t=this.t,A=M.P.slice(),w=M.w||12,wb=M.wob??1;/* 息と、周期の違う3つの揺れ。機械なので小さく、胴だけ */A[9]+=2.6*wb*Math.sin(t*2.3);A[8]+=4.2*wb*Math.sin(t*1.31+1);A[1]+=2.4*wb*Math.sin(t*1.31-.4);A[2]+=1.5*wb*Math.sin(t*2.3-.7);
  this.S.step(A,dt,SC.map(k=>k*w),M.z||.62);this.H.add(this.S.x,dt);const x=DL.map((d,i)=>this.H.at(d*(M.lag??1),i)),e=this.e,[F,R]=this.axes(M.eye),v=(a,b,c)=>add(add(mul(F,a),mul(R,b)),[0,c,0]);this.x=x;
  this.in_=damp(this.in_,M.in??0,M.win||16,dt);let h=add(add(e,mul(this.nr,this.in_)),v(x[0],x[1],x[2]));const q=norm(sub(M.eye,h)),py=Math.asin(clamp(q[1],-1,1))+x[3]*RAD,yw=Math.atan2(q[2],q[0])+x[4]*RAD,c=Math.cos(py),f=[Math.cos(yw)*c,Math.sin(py),Math.sin(yw)*c],g=v(x[7],x[8],x[9]);if(M.j)h=mad(h,f,M.j);
  const p1=add(mad(e,this.nr,Math.max(4,x[5])),g),p2=add(mad(h,f,-Math.max(6,x[6])),mul(g,.55)),P=[];for(let i=0;i<=34;i++){const u=1-i/34,k=1-u;P.push([0,1,2].map(j=>k*k*k*e[j]+3*k*k*u*p1[j]+3*k*u*u*p2[j]+u*u*u*h[j]))}
  let s=0;for(let i=1;i<P.length;i++)s+=dist(P[i],P[i-1]);this.out=this.in_<-14?0:s;this.inner(P);this.lay(P,X,f);this.put(X,x)}
 put(X,x){X.arm=x[10];X.jaw=sat(x[11]*.8)*1.25*(x[11]>0);X.tilt=x[12];X.fat=x[13]}
 // 先頭の場所 h と向き f。S は形(爪・口など)だけを使う
 lead(X,h,f,P,w,dt){this.t+=dt;if(this.mode!=='lead'){this.mode='lead';this.T=new Trail(1.2).from(this.L);this.bl=1}this.S.step(P,dt,w,.6);this.put(X,this.S.x);const o=this.T.L;this.T.lead(h);if(o.length>260)o.length=260;const e=o[o.length-1];this.lay([...o,mad(e,norm(sub(e,o[o.length-2])),200)],X,f)}
 // 力が抜けた体。pin=穴の中に残っている長さの目安 col(p)=押し出した場所
 free(X,P,dt,{rel=0,col,g=52,stiff=.25,drag=.35,push=0}){this.t+=dt;const N=this.N,G=this.G;if(this.mode!=='free'){this.mode='free';this.q=[X.p,...this.nd.map(n=>n.p)].map(p=>p.slice());this.qv=this.q.map((p,i)=>{const a=i?this.nd[i-1].pp:X.pp;return a?mul(sub(p,a),1/Math.max(dt,1e-4)):[0,0,0]});this.qv.forEach((v,i)=>{const l=len(v);if(l>90)this.qv[i]=mul(v,90/l);/* 力が抜けた瞬間に、頭ほど強く穴の外へ倒れ始める */if(push)this.qv[i]=mad(this.qv[i],add(this.nr,[0,-.35,0]),push*Math.max(0,1-i*G/(this.out||60)))});this.sl=0;this.ro=this.out||60;this.L0=[...this.L]}
  this.S.step(P,dt,9,.5);this.put(X,this.S.x);const q=this.q,L=[G*.9,...Array(N-1).fill(G)],n=2,h=dt/n;this.sl+=rel*dt;let hit=0;
  for(let k=0;k<n;k++){const o=q.map(p=>p.slice()),tc=[];for(let i=0;i<=N;i++){this.qv[i]=mul(add(this.qv[i],[0,-g*h,0]),1-drag*h);q[i]=mad(q[i],this.qv[i],h)}
   for(let r=0;r<9;r++){for(let i=0;i<N;i++){const d=sub(q[i+1],q[i]),l=len(d)||1,m=mul(d,.5*(l-L[i])/l);q[i]=add(q[i],m);q[i+1]=sub(q[i+1],m)}for(let i=1;i<N;i++){/* 節ひとつで曲がれるのは約36度まで。それより浅い間は重さのまま垂れる */const u=norm(sub(q[i],q[i-1])),v=norm(sub(q[i+1],q[i]));if(dot(u,v)<.81&&i*G<this.ro+this.sl-G*1.6){const m=mul(add(q[i-1],q[i+1]),.5);q[i]=mix3(q[i],m,stiff)}}
    let s=0;for(let i=0;i<=N;i++){if(s>this.ro+this.sl){q[i]=this.deep(s-this.ro-this.sl)}s+=L[i]||0}for(let i=0;i<=N;i++){const c=col?.(q[i],i);if(c){const w=sub(c,q[i]),l=len(w);q[i]=l>1.2?mad(q[i],w,1.2/l):c;if(l>1e-4)tc[i]=mul(w,1/l)}}}
   for(let i=0;i<=N;i++){let v=mul(sub(q[i],o[i]),1/h);if(tc[i]){/* 岩に当たった所は跳ね返らず、擦れて遅くなる */const w=dot(v,tc[i]);if(w>0)v=mad(v,tc[i],-w);v=mul(v,Math.exp(-7*h))}{const l=len(v);if(l>120)v=mul(v,120/l)}const dv=len(sub(v,this.qv[i]));if(i<6&&dv>46)hit=Math.max(hit,dv);this.qv[i]=v}}
  const nd=[];for(let i=1;i<=N;i++)nd.push({p:q[i].slice(),f:norm(sub(q[i-1],q[Math.min(N,i+1)])),pp:this.nd[i-1]?.p});this.nd=X.nd=nd;X.pp=X.p;X.p=q[0].slice();const f=norm(sub(q[0],q[2]));this.hf=X.f=norm(mix3(this.hf||f,f,1-Math.exp(-9*dt)));this.L=[X.p,...nd.map(n=>n.p)];return hit}
 deep(d){const n=this.nr,e=this.e,u=Math.min(1,d/22);return add(e,add(mul(n,-Math.min(d,22)*.8),[0,-Math.max(0,d-22)-6*u*u,0]))}
 // 撃たれた・刺さった時の揺れ
 hit(k){const s=(this.kick=-this.kick||1);this.S.push(4,s*170*k);this.S.push(3,120*k);this.S.push(8,s*110*k);this.S.push(12,-s*60*k);this.S.push(10,2*k)}
}
// 場所の並び Q を、秒の並び T どおりに通る道。両端の速さは v0,v1(無ければ隣へ向かう速さ)
export function route(Q,T,t,v0,v1){const n=Q.length-1;let i=0;while(i<n-1&&t>=T[i+1])i++;const h=T[i+1]-T[i],u=sat((t-T[i])/h),v=j=>j===0?v0||mul(sub(Q[1],Q[0]),1/(T[1]-T[0])):j===n?v1||mul(sub(Q[n],Q[n-1]),1/(T[n]-T[n-1])):mul(sub(Q[j+1],Q[j-1]),1/(T[j+1]-T[j-1])),a=v(i),b=v(i+1),u2=u*u,u3=u2*u;return[0,1,2].map(k=>(2*u3-3*u2+1)*Q[i][k]+(u3-2*u2+u)*h*a[k]+(3*u2-2*u3)*Q[i+1][k]+(u3-u2)*h*b[k])}
