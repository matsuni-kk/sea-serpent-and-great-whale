// 主役3棟の頂部。輪郭だけで見分けがつくよう、帆の羽根・針の目・割れた蕾の3つに分ける。
// どれも胴の外形をそのまま上へ続け、当たりの箱も同じ式から出す。頂部は地上270m以上にあり、近景用の細かい窓は要らない。
import{STY,SID,PID as C,MT}from'./citystyle.js';
const H=Math.hypot;
// 頂点ごとに uv を渡す四角。面の向きは a→b→c→d の右ねじ
function face(G,p,uv,m,at,alt){const[a,b,c,d]=p,x1=c[0]-a[0],y1=c[1]-a[1],z1=c[2]-a[2],x2=d[0]-b[0],y2=d[1]-b[1],z2=d[2]-b[2];let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;const l=H(nx,ny,nz);if(l<1e-6)return;nx/=l;ny/=l;nz/=l;G.room(4,6);const q=G.n;for(let i=0;i<4;i++)G.v(p[i],nx,ny,nz,m,at,uv[i][0],uv[i][1]);for(const z of alt?[0,1,3,1,2,3]:[0,1,2,0,2,3])G.ix[G.k++]=q+z}
// 板。out(i,j)/inn(i,j)=外面と内面の点(iは横, jは高さ)。外から見て i は左から右へ
function shell(G,I,J,out,inn,uv,mo,ao,mi,ai,me,ae,ew){for(let j=0;j<J;j++)for(let i=0;i<I;i++){face(G,[out(i,j),out(i+1,j),out(i+1,j+1),out(i,j+1)],[uv(i,j),uv(i+1,j),uv(i+1,j+1),uv(i,j+1)],mo,ao,true);face(G,[inn(i+1,j),inn(i,j),inn(i,j+1),inn(i+1,j+1)],[uv(i+1,j),uv(i,j),uv(i,j+1),uv(i+1,j+1)],mi,ai)}
 const mid=(i,j)=>{const a=out(i,j),b=inn(i,j);return[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2]};for(const i of[0,I])for(let j=0;j<J;j++)G.beam(mid(i,j),mid(i,j+1),ew,ew,me,ae,true);for(let i=0;i<I;i++)G.beam(mid(i,J),mid(i+1,J),ew,ew,me,ae,true)}
// ねじれの塔: 胴のねじれを続ける4枚の帆。高さが順に上がり、らせんに見える
export function twistCrown(c,P0,H1,rad,ang,rot,sc){const ht=[34,48,63,80],st=SID.champ;
 const pt=(s,u,y,k)=>{const q=s*7+u*7,i=Math.floor(q)%28,f=q-Math.floor(q),a=P0[i],b=P0[(i+1)%28],h=y-H1,r=rad(H1)*(1-.0042*h)*k,x=(a[0]+(b[0]-a[0])*f)*r,z=(a[1]+(b[1]-a[1])*f)*r,t=ang(H1)+h*.0075,co=Math.cos(t),si=Math.sin(t);return[x*co-z*si,y,x*si+z*co]};
 for(let s=0;s<4;s++){const h=ht[s],J=10,I=6,u=(i,j)=>{const t=j/J,a=.05+.50*t**1.7,b=.95-.05*t;return a+(b-a)*i/I},y=(i,j)=>H1+h*(j/J)*(1-.20*(1-i/I)*(j/J)),o=(i,j)=>pt(s,u(i,j),y(i,j),1.0),n=(i,j)=>pt(s,u(i,j),y(i,j),.955);
  c.both(G=>{shell(G,I,J,o,n,(i,j)=>[u(i,j)*26-13,y(i,j)],MT.louv,st,MT.paint,C.champ,MT.paint,C.champ,.42);for(let i=1;i<I;i++)for(let j=0;j<J;j++){const a=pt(s,u(i,j),y(i,j),1.012),b=pt(s,u(i,j+1),y(i,j+1),1.012);G.beam(a,b,.16,.30,MT.paint,C.champ)}});
  for(let j=0;j<J;j+=2){const a=o(0,j),b=o(I,j),d=o(I/2,j),e=o(I/2,j+2),L=H(b[0]-a[0],b[2]-a[2])/2,al=Math.atan2(b[2]-a[2],b[0]-a[0]);c.col((a[0]+b[0]+2*d[0])/4,y(3,j),j+2>=J?H1+h*.97:y(4,j+2),(a[2]+b[2]+2*d[2])/4,L,1.0,al)}
  const p=o(I,J);c.lamp(p[0],p[1],p[2],.3)}}
// 開口の塔: 胴の上部を、飛んでくる向きに抜けた針の目の形に割る。縁は厚い金属
export function eye(c,A,y0,y1,yt,st){const S=SID[st],fl=STY[st].fl,D=A[1][0],W=A[0][1],N=24,o0=W*.60,prof=t=>o0*Math.sin(Math.PI*Math.min(1,Math.max(0,t))**.86)**.72,Y=k=>y0+(y1-y0)*k/N,wo=y=>W*(1-.10*((y-y0)/(yt-y0))**2),dx=y=>D*(1-.05*(y-y0)/(yt-y0)),bay=STY[st].bay;
 const top=z=>yt+9*(1-(z/W)**2)-3.5; // 上端はゆるい弧
 c.both(G=>{for(let k=0;k<N;k++){const a=Y(k),b=Y(k+1),pa=prof(k/N),pb=prof((k+1)/N),wa=wo(a),wb=wo(b),da=dx(a),db=dx(b);for(const s of[-1,1]){ // 前後の面・外側の面・開口の内側
    for(const x of[-1,1]){const q=[[x*da,a,s*pa],[x*da,a,s*wa],[x*db,b,s*wb],[x*db,b,s*pb]],w=x*s,uv=[[pa*-w,a],[wa*-w,a],[wb*-w,b],[pb*-w,b]];w<0?face(G,q,uv,MT.fac,S):face(G,[q[1],q[0],q[3],q[2]],[uv[1],uv[0],uv[3],uv[2]],MT.fac,S)}
    const q=[[-da,a,s*wa],[da,a,s*wa],[db,b,s*wb],[-db,b,s*wb]],uv=[[-D*s,a],[D*s,a],[D*s,b],[-D*s,b]];s>0?face(G,q,uv,MT.fac,S):face(G,[q[1],q[0],q[3],q[2]],[uv[1],uv[0],uv[3],uv[2]],MT.fac,S);
    // 内張りは前後へ1.2m出て、厚い額縁になる
    const e=1.2,r=[[-da-e,a,s*pa],[da+e,a,s*pa],[db+e,b,s*pb],[-db-e,b,s*pb]],ov=[[-D,a],[D,a],[D,b],[-D,b]];s<0?face(G,r,ov,MT.louv,SID.champ):face(G,[r[1],r[0],r[3],r[2]],[ov[1],ov[0],ov[3],ov[2]],MT.louv,SID.champ);
    for(const x of[-1,1]){const A0=[x*(da+e),a,s*pa],B0=[x*(da+e),b,s*pb],A1=[x*(da+e),a+(k===0?-1.6:0),s*(pa+2.3)],B1=[x*(db+e),b+(k===N-1?1.6:0),s*(pb+2.3)];const f=[A0,A1,B1,B0],t=[[0,a],[1.5,a],[1.5,b],[0,b]];x*s<0?face(G,f,t,MT.paint,C.champ):face(G,[f[1],f[0],f[3],f[2]],t,MT.paint,C.champ);const g=[A1,[x*da,A1[1],A1[2]],[x*db,B1[1],B1[2]],B1];x*s<0?face(G,g,t,MT.paint,C.champ):face(G,[g[1],g[0],g[3],g[2]],t,MT.paint,C.champ)}}}
  // 開口より上の胴。上端の弧まで
  const M=12,d=dx(y1),dt=dx(yt),w=wo(y1),z=(k,q)=>q*(-1+2*k/M);for(let k=0;k<M;k++)for(const x of[-1,1]){const a=z(k,w),b=z(k+1,w),q=[[x*d,y1,a],[x*d,y1,b],[x*dt,top(b),b*.985],[x*dt,top(a),a*.985]],uv=[[-x*a,y1],[-x*b,y1],[-x*b,top(b)],[-x*a,top(a)]];x<0?face(G,q,uv,MT.fac,S):face(G,[q[1],q[0],q[3],q[2]],[uv[1],uv[0],uv[3],uv[2]],MT.fac,S);G.beam([x*dt,top(a),a*.985],[x*dt,top(b),b*.985],.45,.7,MT.paint,C.champ,true)}
  for(const s of[-1,1]){const q=[[-d,y1,s*w],[d,y1,s*w],[dt,top(w),s*w*.985],[-dt,top(w),s*w*.985]],uv=[[-D*s,y1],[D*s,y1],[D*s,top(w)],[-D*s,top(w)]];s>0?face(G,q,uv,MT.fac,S):face(G,[q[1],q[0],q[3],q[2]],[uv[1],uv[0],uv[3],uv[2]],MT.fac,S);G.beam([-dt,top(w),s*w*.985],[dt,top(w),s*w*.985],.45,.7,MT.paint,C.champ,true)}
  for(let k=0;k<M;k++){const a=z(k,w*.985),b=z(k+1,w*.985);face(G,[[-dt,top(b)-1.4,b],[dt,top(b)-1.4,b],[dt,top(a)-1.4,a],[-dt,top(a)-1.4,a]],[[-dt,b],[dt,b],[dt,a],[-dt,a]],MT.roof,2);if(k%3===1)G.cbox(0,top(a)-.2,a,dt*.55,1.2,1.3,.1,MT.louv,SID.neutral)}});
 for(let k=0;k<N;k+=2){const a=Y(k),b=Y(k+2),o=Math.min(prof(k/N),prof((k+2)/N)),w=wo(a);for(const s of[-1,1])c.col(0,a,b,s*(o+w)/2,dx(a),(w-o)/2)}c.col(0,y1,yt+5.6,0,dx(y1)+.3,wo(y1));for(const s of[-1,1])c.lamp(0,top(W*.96)-1.2,s*W*.93,.3)}
// 先細りの塔: 胴の丸みを保ったまま左右2枚の殻へ割れ、間から芯の針が抜ける
export function bud(c,d,w,k0,h,st){const S=SID[st],pw=v=>Math.sign(v)*Math.abs(v)**.72;
 for(const[s,ht]of[[1,104],[-1,82]]){const J=16,I=10,at=(i,j,q)=>{const t=j/J,A=(1.47*(1-t**2.1)+.05)*(i/I*2-1),K=k0*(1-.52*t**1.5)*q,y=h+ht*(t-.10*t*Math.abs(i/I*2-1)**2);return[-s*d*K*pw(Math.sin(A))*1.0,y,s*w*K*pw(Math.cos(A))]},o=(i,j)=>at(I-i,j,1),n=(i,j)=>at(I-i,j,.94);
  c.both(G=>{shell(G,I,J,o,n,(i,j)=>[(i/I-.5)*w*2.2*(1-.55*(j/J)**2),h+ht*j/J],MT.fac,S,MT.louv,SID.silver,MT.paint,C.white,.62);for(const i of[2,5,8])for(let j=0;j<J;j++)G.beam(at(I-i,j,1.012),at(I-i,j+1,1.012),.26,.42,MT.paint,C.white)});
  for(let j=0;j<J;j+=2){const a=o(0,j),b=o(I,j),m=o(I/2,j),z0=Math.min(Math.abs(a[2]),Math.abs(m[2])*.55),z1=Math.abs(m[2]);c.col(0,h+ht*j/J,h+ht*(j+2)/J-(j+2===J?1:0),s*(z0+z1)/2,Math.max(1,Math.abs(a[0]-b[0])/2),Math.max(.8,(z1-z0)/2))}
  const p=o(I/2,J);c.lamp(p[0],p[1],p[2],.3)}
 // 芯: 太い軸から鋼の針へ。根元は控えで支える
 c.both(G=>{const n=G===c.N?14:8;G.tube([0,h,0],[0,h+58,0],2.5,1.9,n,MT.paint,C.white,2);G.tube([0,h+58,0],[0,h+61,0],2.4,2.4,n,MT.paint,C.galv,3);G.tube([0,h+61,0],[0,h+112,0],1.25,.80,n,MT.paint,C.white);G.tube([0,h+112,0],[0,h+150,0],.62,.10,8,MT.paint,C.alu,0);for(const y of[18,38,56])for(const s of[-1,1]){const t=y/(s>0?104:82),K=k0*(1-.52*t**1.5)*.94;G.beam([0,h+y,0],[0,h+y,s*w*K],.32,.5,MT.paint,C.white);for(const e of[-1,1])G.beam([0,h+y-7,0],[0,h+y,s*w*K*.8],.18,.18,MT.paint,C.white)}});
 c.col(0,h,h+61,0,2.3,2.3);c.col(0,h+61,h+148,0,1,1);c.lamp(0,h+61,2.2,.3);c.lamp(0,h+112,.8,.26);c.lamp(0,h+150,0,.24)}
