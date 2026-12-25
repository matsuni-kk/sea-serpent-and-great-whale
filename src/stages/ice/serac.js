// 氷の割れ方。平らな割れ面を刃で切り出して、崩れ落ちる氷の塔(stack)と、切り立った氷山(crag)を作る
import{norm,cross,sub,add,mul,dot,lerp}from'../../math.js';import{M,cry}from'./form.js';
export const clip=(P,A,B,C)=>{const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],x=A*p[0]+B*p[1]+C,y=A*q[0]+B*q[1]+C;if(x>=0)o.push(p);if(x*y<0){const t=x/(x-y);o.push([lerp(p[0],q[0],t),lerp(p[1],q[1],t)])}}return o};
const clip3=(P,n,d)=>{const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],x=d-dot(n,p),y=d-dot(n,q);if(x>=0)o.push(p);if(x*y<0){const t=x/(x-y);o.push([0,1,2].map(k=>lerp(p[k],q[k],t)))}}return o};
const mid=P=>{const c=[0,0,0];for(const p of P)for(let k=0;k<3;k++)c[k]+=p[k]/P.length;return c};
const nrm=P=>{let n=[0,0,0];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}return norm(n)};
// 割れ面を1枚張る。中心から縁へ uv.x が 0→1 になり、縁ほど薄く光る。E(i)=その辺が谷へ出た稜線か(1) 奥まった谷線か(0)
function facet(K,P,mt,g,y,ml,E){const c=mid(P);let n=nrm(P);if(dot(n,g)<0)n=mul(n,-1);for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],e=E?E(i):1,o=e===.99?.28:0,x=e===.99?1:e;K.face([c,a,b],mt,[[.02*ml,y+.18+o],[x*ml,y+.12+o],[x*ml,y+.20+o]],n)}}
// 壁の1区画を、割れ面の集まりで張る。Q=(s,v)の凸多角形 L=面の式[a,b,c](横の位置=a+b*s+c*v) hollow=えぐれた割れ跡
// f={pt(s,l,v),N(s)} o={mt,back,min,milk,tier,top:上の面の作り方}
export function cell(K,f,Q,L,hollow,o){const sg=hollow?-1:1,ed=Q.map((p,i)=>{const q=Q[(i+1)%Q.length],x=q[0]-p[0],y=q[1]-p[1],r=Math.hypot(x,y)||1;return[y/r,-x/r,-(y*p[0]-x*p[1])/r]}),on=(p,q)=>{for(let i=0;i<ed.length;i++){const e=ed[i];if(Math.abs(e[0]*p[0]+e[1]*p[1]+e[2])<.02&&Math.abs(e[0]*q[0]+e[1]*q[1]+e[2])<.02)return i}return-1};
 const cs=Q.reduce((a,p)=>a+p[0],0)/Q.length,cv=Q.reduce((a,p)=>a+p[1],0)/Q.length,N=f.N(cs),bk=mul(N,-1),mn=o.min??.3;
 L.forEach((A,i)=>{let P=Q;for(let j=0;j<L.length&&P.length>2;j++)if(j!==i){const B=L[j];P=clip(P,sg*(A[1]-B[1]),sg*(A[2]-B[2]),sg*(A[0]-B[0]))}if(P.length<3)return;let ar=0;for(let k=0;k<P.length;k++){const p=P[k],q=P[(k+1)%P.length];ar+=p[0]*q[1]-q[0]*p[1]}if(Math.abs(ar)<.5)return;
  const W=P.map(([s,v])=>f.pt(s,Math.max(mn,A[0]+A[1]*s+A[2]*v),v)),K_=P.map((p,k)=>on(p,P[(k+1)%P.length]));facet(K,W,o.mt,N,o.tier,o.milk,k=>K_[k]<0?(hollow?.35:.99):1);
  for(let k=0;k<P.length;k++){if(K_[k]<0)continue;const a=W[k],b=W[(k+1)%P.length];
   if(ed[K_[k]][1]*o.cw>.35){o.top&&o.top(a,b,N);continue}
   const d=mul(bk,o.back),A2=add(a,d),B2=add(b,d);let g=nrm([a,b,B2,A2]);const c0=f.pt(cs,0,cv);if(dot(g,sub(mid([a,b]),add(c0,mul(bk,3))))<0)g=mul(g,-1);K.face([a,b,B2,A2],o.mt,[[o.milk,o.tier+.60],[o.milk,o.tier+.76],[.02*o.milk,o.tier+.76],[.02*o.milk,o.tier+.60]],g)}})}
// 縁に積もった雪。丸くふくらんで縁から少しはみ出し、奥へ寄せる。p,q=縁の両端 N=谷の向き h=厚さ rows=奥の[下がり,高さ,高さ(q側)]
export function drift(K,p,q,N,h,rows,R,bl=0){const L=Math.hypot(...sub(q,p));let n=Math.max(1,Math.min(9,Math.round(L/2.1))),F=[[.05,-.28,-.28],[.34,.02,.02],[.38,h*.45,h*.45],[-.10,h*.92,h*.92],...rows],P=[];for(let i=0;i<=n;i++){const t=i/n,e=.45+.55*Math.pow(Math.sin(Math.PI*Math.min(.93,Math.max(.07,t))),.6)*(.75+R()*.5),o=.6+R()*.7,b=[0,1,2].map(k=>lerp(p[k],q[k],t));P.push(F.map(([x,y0,y1],j)=>{const y=lerp(y0,y1,t)*(j<4?e:1)+(j>=4&&j<F.length-1?(R()-.5)*.8*h:0),u=x>0?x*o*(.6+.5*h):x;return[b[0]+N[0]*u,b[1]+y,b[2]+N[2]*u]}))}
 // 両端と奥は下へ折り返す。端の面が無いと、紙の板が突き出したように見える
 const D=mul(sub(q,p),1/(L||1)),E=(r,s,k,y)=>r.map((v,j)=>[v[0]+D[0]*s*k,v[1]-(j<2?0:y),v[2]+D[2]*s*k]),z0=P[0],z1=P[n];P.unshift(E(z0,-1,h*.5,h*1.1+1.6),E(z0,-1,h*.36,h*.42));P.push(E(z1,1,h*.36,h*.42),E(z1,1,h*.5,h*1.1+1.6));n+=4;for(const r of P){const v=r.at(-1);r.push([v[0]-N[0]*.6,v[1]-3,v[2]-N[2]*.6])}
 const m=F.length+1,b0=K.n;for(let i=0;i<=n;i++)for(let j=0;j<m;j++){let g=norm(cross(sub(P[Math.min(n,i+1)][j],P[Math.max(0,i-1)][j]),sub(P[i][Math.min(m-1,j+1)],P[i][Math.max(0,j-1)])));if(dot(g,[N[0]*.6,1,N[2]*.6])<0)g=mul(g,-1);K.vert(P[i][j],g,M.snow,bl,0)}
 for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const o=b0+i*m+j;K.tri(o,o+m,o+1);K.tri(o+1,o+m,o+m+1)}}
// 氷の塔を1本。o={s0,s1 左右の端(v=vm での位置) k0,k1 端の傾き v0,v1 下と上 off 面の位置 vm mt milk back rim 上の奥の高さ ice foot 根元をえぐる高さ hollow えぐれる割合}
export function stack(K,f,R,o){const{s0,s1,k0=0,k1=0,v0,v1,vm=(v0+v1)/2,off,mt,back=16}=o,w=s1-s0,H=v1-v0,cs=(s0+s1)/2;
 // 上の端: 尖るか、斜めに切れる
 const pk=lerp(s0,s1,.15+.7*R())+(k0+k1)/2*(v1-vm),a=R()<.55?.25+R()*1.3:.05+R()*.3,b=R()<.55?.25+R()*1.3:.05+R()*.3;
 const fi=mt===M.firn,n=Math.max(1,Math.round(H/(o.cut?10+R()*15:fi?17+R()*22:18+R()*22))),B=[v0];for(let i=1;i<n;i++)B.push(v0+H*(i+(R()-.5)*.62)/n);B.push(v1+40);const T=B.map((_,i)=>i&&i<n?(R()-.5)*(fi?3.2:o.cut?2.4:1.1):0);const O=[off];for(let i=1;i<n;i++)O.push(Math.max(o.near??.6,Math.min(off+5.5,O[i-1]+(R()<.5?1.2+R()*3.4:-1.4-R()*1.8))));
 for(let i=0;i<n;i++){const last=i===n-1;let Q=[[s0-60,B[0]-1],[s1+60,B[0]-1],[s1+60,v1+1],[s0-60,v1+1]];Q=clip(Q,1,-k0,-s0+k0*vm);Q=clip(Q,-1,k1,s1-k1*vm);if(i)Q=clip(Q,-T[i],1,T[i]*cs-B[i]);if(!last)Q=clip(Q,T[i+1],-1,-T[i+1]*cs+B[i+1]+.05);Q=clip(Q,a,-1,v1-a*pk);Q=clip(Q,-b,-1,v1+b*pk);if(Q.length<3)continue;
  const lo=Math.min(...Q.map(p=>p[1])),hi=Math.max(...Q.map(p=>p[1])),l=Math.min(...Q.map(p=>p[0])),r=Math.max(...Q.map(p=>p[0])),sc=(l+r)/2,vc=(lo+hi)/2,h=hi-lo,W=r-l;if(h<.6||W<.5)continue;
  const of=O[i],dp=last?9:O[i+1]-of,bl=mt===M.wall?1:0; // dp=上の塊より張り出している幅
  const L=[],P=(g,th,q)=>{const x=Math.cos(th)*g,y=Math.sin(th)*g;L.push([of-g*q-x*sc-y*vc,x,y])},hol=R()<(o.hollow??.22)&&W>5;
  if(hol){const m=3+(R()*3|0),t0=R()*6.28,D=1.5+R()*Math.min(4,W*.25);for(let j=0;j<m;j++){const th=t0+j/m*6.283+(R()-.5)*.7,g=D/(Math.min(W,h)*.5)*(.6+R()*.8),x=Math.cos(th)*g,y=Math.sin(th)*g;L.push([of+D+x*sc+y*vc,-x,-y])}}
  else{P(.03+R()*.13,R()*6.28,0);P(.45+R()*.9,3.14+(R()-.5)*.5,W*(.18+.22*R()));P(.45+R()*.9,(R()-.5)*.5,W*(.18+.22*R()));const c=(fi?4:2)+(R()*3|0);for(let j=0;j<c;j++){const th=R()*6.28;P((fi?.42:.28)+R()*(fi?.95:.62),th,(Math.abs(Math.cos(th))*W+Math.abs(Math.sin(th))*h)*(.14+.20*R()))}
   if(last)P(.4+R()*.6,1.57+(R()-.5)*.6,h*(.22+.2*R()));if(!i&&o.foot)L.push([of+(v0+o.foot)*.75,0,-.75])}
  const milk=R()<.36?-1:1,tier=Math.min(5,Math.floor((vc-v0)/H*6)),yb=o.rim;
  const top=(p,q,N)=>{const bk=mul(N,-1),len=Math.hypot(...sub(q,p));if(len<.15)return;if(!last&&dp<.8)return;const F=(P,mm,e)=>{let g=nrm(P);if(g[1]<0)g=mul(g,-1);K.face(P,mm,[[e,tier+.1],[e,tier+.2],[.2,tier+.2],[.2,tier+.1]],g)};
   const sl=Math.abs(q[1]-p[1])/len,sn=sl<.62,d1=1.2+R()*1.2,lf=sn?.5+R()*.5:0;
   if(!last){// 段の棚: 雪が積もって奥の面へ寄せる
    if(sn&&dp>1&&(R()<.45||bl)){drift(K.d||K,p,q,N,.6+lf*Math.min(1.3,dp*.45),[[-dp*.5,.6+lf*dp*.4,.6+lf*dp*.4],[-dp-2.5,1.2+dp*.55,1.2+dp*.55]],R,bl)}else{const P=x=>add(x,mul(N,.12)),A=P(p),C=P(q),A1=add(A,[0,lf*.8,0]),C1=add(C,[0,lf*.8,0]),e=mul(bk,7),A2=add(add(A,e),[0,3,0]),C2=add(add(C,e),[0,3,0]);F([A1,C1,C2,A2],mt,.8)}}
   else{const drop=x=>yb===undefined?1.6:Math.min(1.6,(f.y(cs)+yb)-x[1]),fl=Math.abs(drop(p))/back<1;
    if(sn&&fl)drift(K.d||K,p,q,N,.6+lf*1.3,[[-d1-.6,1+lf*1.5,1+lf*1.5],[-(back+4),drop(p)+lf,drop(q)+lf]],R,bl);
    else{const E=add(p,add(mul(bk,d1),[0,.5,0])),G=add(q,add(mul(bk,d1),[0,.5,0]));F([p,q,G,E],sn?M.snow:mt,.9);F([E,G,add(q,add(mul(bk,back+4),[0,drop(q),0])),add(p,add(mul(bk,back+4),[0,drop(p),0]))],mt,.7)}}
   if(o.ice!==0&&R()<(o.ice??.34))for(let x=.3+R();x<len;x+=.6+R()*1.6){const t=x/len,c=[0,1,2].map(j=>lerp(p[j],q[j],t)+N[j]*.15),l_=(.7+R()*R()*(last?7:4));cry(K.d||K,add(c,[0,.2,0]),[0,-1,0],l_,.09+l_*.045,M.ice,R,4,.25)}};
  // Q の回りの向き(上の辺の見分けに使う)
  let ar=0;for(let k=0;k<Q.length;k++){const p=Q[k],q=Q[(k+1)%Q.length];ar+=p[0]*q[1]-q[0]*p[1]}
  cell(K,f,Q,L,hol,{mt,back,min:o.min,milk,tier,top,cw:ar>0?1:-1})}
 const T_=x=>v1-(x<pk?a*(pk-x):b*(x-pk));T_.o=O[n-1];return T_}
// 凸の岩塊。pl=[[法線,距離]…](中心 c から) 面ごとに張る
export function hull3(K,c,pl,mt,milk=1,y=0,lo=0){for(let i=0;i<pl.length;i++){const[n,d]=pl[i];if(n[1]<-.97)continue;const x=norm(cross(n,Math.abs(n[1])>.8?[1,0,0]:[0,1,0])),z=cross(n,x),o=mul(n,d);let P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>add(o,add(mul(x,a*900),mul(z,b*900))));for(let j=0;j<pl.length&&P.length>2;j++)if(j!==i)P=clip3(P,pl[j][0],pl[j][1]);if(P.length<3)continue;P=P.map(p=>add(p,c));const q=n[1]>.80?M.snow:mt;if(lo)K.face(P,q,P.map((_,k)=>[.62*milk,y+.93]),n);else facet(K,P,q,n,y,milk)}}
// 氷山の塊を1つ。a,b=半分の幅 t=高さ an=向き tl=上の傾き
export function crag(K,p,a,b,t,an,R,o={}){const pl=[],n=o.n??6+(R()*4|0),t0=R()*6.28,C=Math.cos(an),S=Math.sin(an),mt=o.mt??M.firn;for(let i=0;i<n;i++){const th=t0+(i+(R()-.5)*.7)/n*6.283,x=Math.cos(th),z=Math.sin(th),d=Math.hypot(x*a,z*b)*(.78+.30*R()),e=(o.lean??.16)*(R()*1.7-.35);pl.push([norm([x*C-z*S,e,x*S+z*C]),d*Math.cos(Math.atan(e))+0])}
 const q=R()*6.28,k=(o.tilt??.10)*(.4+R());pl.push([norm([Math.cos(q)*k,1,Math.sin(q)*k]),t]);pl.push([[0,-1,0],o.dn??7]);
 const c=o.cut??2+(R()*3|0);for(let i=0;i<c;i++){const th=R()*6.28,x=Math.cos(th),z=Math.sin(th),u=.5+R()*1.3,v=norm([x,u,z]),r=Math.hypot(x*a,z*b);pl.push([[v[0]*C-v[2]*S,v[1],v[0]*S+v[2]*C],(r*(.42+.4*R())*Math.hypot(v[0],v[2])+t*(.55+.35*R())*v[1])])}
 hull3(K,p,pl,mt,R()<.4?-1:1,Math.min(5,R()*5|0),Math.max(a,b,t)<4.2)}
