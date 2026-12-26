// 根の機械の体。胴は1つの重い箱、根は8本の鎖。roots.js が「いつ・どの形」を決め、ここが形を作る。当たり(rootQ)も絵(root_look.js)も同じ点を使う
//  胴の形: fw=自機の方へ up=上へ sd=右へ(m) pt=上を向く yw=右を向く rl=右へ傾く(ラジアン) fl=角と水の玉の開き kn=ひざを持ち上げる量
//  根の動き: plant=先を地面に固定し、胴が動いた分はひざの曲がりで受ける  free=付け根から先へ遅れて伝わる角度で動かす(振り上げ・叩きつけ・突き刺し)  limp=力が抜け、重さで落ちて引きずられる
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,qaxis,qmul,qrot,qlook}from'../../math.js';import{Springs,spread}from'../../motion.js';
export const NR=8,BODY=104,K=9;const X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],DEG=Math.PI/180;
export const ang=i=>i/NR*6.2832+.2;
export const bend=(i,u)=>.10*Math.sin(i*2.4)*u+.05*Math.sin(u*7+i);
// 立っている時の根の線 [胴の中心からの水平距離, 高さ]。胴の腹の中から出て、肩の高さまで持ち上がり、外側へ下りて地面をつかむ。u は長さで等分
const CV=(()=>{const P=[[24,64],[54,72],[86,87],[116,80],[137,50],[147,24],[151,5]],c=(a,b,d,e,t)=>.5*(2*b+(d-a)*t+(2*a-5*b+4*d-e)*t*t+(3*b-a-3*d+e)*t*t*t),Q=[];for(let i=0;i<P.length-1;i++)for(let k=0;k<24;k++){const g=j=>P[Math.max(0,Math.min(P.length-1,i+j))];Q.push([0,1].map(n=>c(g(-1)[n],g(0)[n],g(1)[n],g(2)[n],k/24)))}Q.push(P.at(-1));const L=[0];for(let i=1;i<Q.length;i++)L.push(L[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1]));const o=[];for(let k=0,i=1;k<=48;k++){const l=L.at(-1)*k/48;while(i<L.length-1&&L[i]<l)i++;const t=(l-L[i-1])/(L[i]-L[i-1]||1);o.push([0,1].map(n=>Q[i-1][n]+(Q[i][n]-Q[i-1][n])*t))}return o})();
export function rootP(C,i,u,lift=0,sw=0,o=[0,0,0]){const a=ang(i)+bend(i,u)+sw*u*u,k=u*(CV.length-1),j=Math.min(CV.length-2,k|0),c=k-j,A=CV[j],D=CV[j+1],r=lerp(A[0],D[0],c)+9*Math.sin(i*3.1)*u,y=lerp(A[1],D[1],c)+3*Math.sin(i*2.1)*Math.sin(3.14*u)+lift*u*u*(1.1-.1*u);o[0]=C[0]+Math.cos(a)*r;o[1]=y;o[2]=C[2]+Math.sin(a)*r;return o}
// ---- 形の表 [秒, つなぎ方, 形]。s=なめらか o=すっと動いてじりじり深くなる(溜め・止め) i=だんだん速くなって当たる(振り)
const E={s:u=>u*u*(3-2*u),o:u=>.84*(1-(1-sat(u/.55))**2.6)+.16*u,i:u=>u**2.3,l:u=>u},BK=['fw','up','sd','pt','yw','rl','fl','kn'];
export const kf=T=>T.map(([t,e,p])=>[t,E[e],Array.isArray(p)?p:BK.map(k=>p[k]||0)]);
export const at=(T,t)=>{const n=T.length-1;if(t<=T[0][0])return T[0][2].slice();if(t>=T[n][0])return T[n][2].slice();let j=0;while(T[j+1][0]<=t)j++;const u=T[j+1][1]((t-T[j][0])/(T[j+1][0]-T[j][0]));return T[j][2].map((v,i)=>v+(T[j+1][2][i]-v)*u)};
export const form=p=>BK.map(k=>p[k]||0);
export const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
// 右左を裏返す(s=-1 で左右が逆の形になる)
export const side=(p,s)=>{const o=p.slice();o[2]*=s;o[4]*=s;o[5]*=s;return o};
const inv=q=>[-q[0],-q[1],-q[2],q[3]],G=118,dirOf=(e,a)=>[Math.cos(e)*Math.cos(a),Math.sin(e),Math.cos(e)*Math.sin(a)];
// 向き a から b へ、同じ速さで回す。真逆の時は、根の面の中を回る
const turn=(a,b,t,az)=>{const c=clamp(dot(a,b),-1,1),th=Math.acos(c);if(th<1e-3)return b;let x=cross(a,b);const l=len(x);x=l<.12?[-Math.sin(az),0,Math.cos(az)]:mul(x,1/l);return norm(qrot(qaxis(x,th*t),a))};
export class RootBody{
 constructor(C){this.C=C;this.sp=new Springs(8,[17,18,15,16,13,14,11,14],.52);this.T=0;this.jo=0;this.jt=9;
  this.L=Array.from({length:NR},(_,i)=>{const R=[];for(let k=0;k<K;k++)R.push(rootP(C,i,k/(K-1),0,0,[]));const s=[];for(let k=0;k<K-1;k++)s.push(dist(R[k],R[k+1]));const d=sub(R[K-1],R[0]);return{i,R,s,len:s.reduce((a,b)=>a+b),h:sub(R[0],[C[0],BODY,C[2]]),az:Math.atan2(d[2],d[0]),P:R.map(p=>p.slice()),O:null,m:'plant',bl:1,br:2,D:null,w:0,sk:0,ext:1}})}
 set(p){this.sp.set(p);return this}
 // 衝撃。胴を一気に押し、速い揺れ戻しを残す
 kick(o,j=0){for(const k in o)this.sp.push(BK.indexOf(k),o[k]);if(j){this.jo=j;this.jt=0}}
 // 胴の場所と向き。q=絵の向き qa=根の付け根を運ぶ向き(胴の向き直りは含めない)
 frame(v,F){const rt=norm(cross(F,Y_)),p=add(add(this.C,mul(F,v[0])),mul(rt,v[2]));p[1]=BODY+v[1];const l=qmul(qmul(qaxis(Y_,-v[4]),qaxis(Z_,-v[5])),qaxis(X_,v[3])),b=qlook(F,0);return{p,q:qmul(b,l),qa:qmul(qmul(b,l),inv(b))}}
 hip(i,fr){return add(fr.p,qrot(fr.qa,this.L[i].h))}
 // 1コマ進める。pose=胴の行き先 cmd(i)=根の指示(無ければ地面をつかむ)
 step(dt,pose,F,cmd){if(!(dt>0))return this.fr;this.T+=dt;this.jt+=dt;const v=Array.from(this.sp.step(pose,dt)),e=this.jo*Math.exp(-this.jt*4.6);if(e>.02){v[3]+=.022*e*Math.sin(this.jt*41);v[5]+=.026*e*Math.sin(this.jt*34+1);v[1]+=1.5*e*Math.sin(this.jt*47)}this.v=v;const fr=this.fr=this.frame(v,F);
  for(const L of this.L){const c=cmd(L.i)||{m:'plant'},id=c.m+(c.id||'');if(id!==L.id){const lm=L.m;L.id=id;if(lm==='limp'||L.w>.03){if(c.m!=='limp'){L.D=L.s.map((_,k)=>norm(sub(L.P[k+1],L.P[k])));L.bl=0;L.br=1/(c.T||.5)}}if(c.m==='limp'&&lm!=='limp'){L.O=L.V||null;L.pn=dist(L.P[8],L.R[8])<16}L.m=c.m;if(c.m!=='free')L.w=0}
   const Q=L.P.map(p=>p.slice()),H=this.hip(L.i,fr);if(c.m==='limp')this.limp(L,H,dt,c.pin&&L.pn);else this.solve(L,H,c,v[7],dt);L.V=Q;L.dt=dt}
  return fr}
 // 地面をつかんだまま、胴の動きをひざで受ける。長さは変えない
 plant(L,H,sk,kn,ln_=1){const R=L.R,s=L.s,P=[],d=sub(H,R[0]);for(let k=0;k<K;k++){const u=k/(K-1);P.push(mad(R[k],d,Math.pow(1-u,1.3)));P[k][1]+=kn*Math.sin(3.1416*u)}P[7]=add(R[7],[0,-sk*.7,0]);P[8]=add(R[8],[0,-sk,0]);
  const far=dist(H,P[7]),ln=L.len-s[7],r=far/ln/ln_,/* 伸び切る手前から少しずつ伸ばし、急にまっすぐへ弾けないようにする */st=ln_*(r<.84?1:r<1.16?1+(r-.84)**2/.64:r);for(let n=0;n<7;n++){for(let k=6;k>=0;k--){const e=norm(sub(P[k],P[k+1]));P[k]=mad(P[k+1],e,s[k]*st)}P[0]=H.slice();for(let k=1;k<7;k++){P[k]=mad(P[k-1],norm(sub(P[k],P[k-1])),s[k-1]*st);if(H[1]>30&&P[k][1]<8)P[k][1]=8}}return P}
 solve(L,H,c,kn,dt){const P=this.plant(L,H,c.sk||0,kn+(c.kn||0),c.ln);L.sk=c.sk||0;let D=null,w=0;
  if(c.m==='free'){D=[];const lg=c.lag??.16;for(let k=0;k<K-1;k++){const u=k/(K-2),tt=c.t-lg*u,wk=c.w(tt),el=spread(c.e(tt),u)*DEG,az=c.az?c.az(tt):L.az,p=norm(sub(P[k+1],P[k])),f=dirOf(el,az);w=Math.max(w,wk);D.push(wk>=1?f:wk<=0?p:turn(p,f,wk,L.az))}}
  L.w=w;L.ext=c.ext??1;
  if(L.bl<1){L.bl=Math.min(1,L.bl+dt*L.br);const b=E.s(L.bl);D||=L.s.map((_,k)=>norm(sub(P[k+1],P[k])));D=D.map((d,k)=>turn(L.D[k],d,b,L.az))}
  if(D){P[0]=H.slice();const q=c.st||1;for(let k=0;k<K-1;k++){const f=w>=1||L.bl<1?L.s[k]:lerp(dist(P[k],P[k+1]),L.s[k],w);P[k+1]=mad(P[k],D[k],L.s[k]*q*L.ext)}}
  L.P=P}
 // 力が抜けた根。重さで落ち、地面に当たって止まる。pin=先が地面に残っている
 limp(L,H,dt,pin){const P=L.P,O=L.O||L.V||P,s=L.s,V=P.map((p,k)=>mul(sub(p,O[k]),1/(L.dt||dt)));L.O=null;const N=P.map((p,k)=>{const v=mul(V[k],Math.exp(-dt*.9));v[1]-=G*dt;const l=len(v);return mad(p,l>420?mul(v,420/l):v,dt)});
  for(let n=0;n<9;n++){N[0]=H.slice();if(pin){N[7]=L.R[7].slice();N[8]=L.R[8].slice()}for(let k=0;k<K-1;k++){const d=sub(N[k+1],N[k]),l=len(d)||1,e=(l-s[k])/l,a=k===0?0:.5;N[k]=mad(N[k],d,e*a);N[k+1]=mad(N[k+1],d,-e*(1-a))}
   // 折れ曲がりすぎない(木の硬さ)
   for(let k=0;k<K-2;k++){const d=sub(N[k+2],N[k]),l=len(d)||1,m=(s[k]+s[k+1])*.82;if(l<m){const e=(l-m)/l;N[k+2]=mad(N[k+2],d,-e*.5);if(k)N[k]=mad(N[k],d,e*.5)}}
   for(let k=1;k<K;k++)if(N[k][1]<6){N[k][1]=6;const q=P[k];N[k][0]=lerp(N[k][0],q[0],.35);N[k][2]=lerp(N[k][2],q[2],.35)}}
  N[0]=H.slice();if(pin){N[7]=L.R[7].slice();N[8]=L.R[8].slice()}L.V=P;L.P=N;L.w=1}
 // 先を狙った点 T へ届かせる形: 角度の足し分・向き・伸び
 fit(H,T,e){let x=0,y=0;const L=this.L[0];for(let k=0;k<K-1;k++){const a=spread(e,k/(K-2))*DEG;x+=Math.cos(a)*L.s[k];y+=Math.sin(a)*L.s[k]}const h=Math.hypot(T[0]-H[0],T[2]-H[2]),v=T[1]-H[1];return{d:(Math.atan2(v,h)-Math.atan2(y,x))/DEG,az:Math.atan2(T[2]-H[2],T[0]-H[0]),st:clamp(Math.hypot(h,v)/Math.hypot(x,y),.72,1.34)}}
}
// 今の姿勢での根の点。u=0 付け根 → 1 先
export function rootQ(X,i,u,o=[0,0,0]){const P=X.B.L[i].P,x=sat(u)*(K-1),k=Math.min(K-2,x|0),t=x-k,a=P[Math.max(0,k-1)],b=P[k],c=P[k+1],d=P[Math.min(K-1,k+2)];for(let j=0;j<3;j++)o[j]=b[j]+.5*t*(c[j]-a[j]+t*(2*a[j]-5*b[j]+4*c[j]-d[j]+t*(3*(b[j]-c[j])+d[j]-a[j])));return o}
