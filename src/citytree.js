// 広葉樹と植込み。幹と枝を先に伸ばし、枝先ごとに葉の房(切り抜きの面)を付ける。房と房の間は空くので向こうが見える。
// 葉の面の uv: u=8*明るさの段(0〜7)+1〜5, v=1〜5。様式番号=樹種(0〜3)+4(遠景の大きな房)+8(影を落とさない面)
import{PID as C,MT}from'./citystyle.js';
const H=Math.hypot,PI2=6.28318531,rnd=s=>{let a=(s*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
// 樹種: r=樹冠の半径/高さ b=枝下/高さ env=高さごとの張り up=枝の立ち上がり lim=枝の数 st=株立ち
const SP=[
 {r:.36,b:.30,env:t=>.55+.62*Math.sin(Math.min(1,t*1.12)*2.35)*(t>.85?.8:1),up:.62,lim:9,st:1},  // けやき: 扇形に開く
 {r:.27,b:.26,env:t=>Math.sqrt(Math.max(0,1-((t-.42)/.62)**2)),up:.30,lim:10,st:1},             // しなのき: 卵形で密
 {r:.17,b:.20,env:t=>1.05-.72*t,up:.75,lim:11,st:1},                                            // 細く立つ木
 {r:.40,b:.34,env:t=>.72+.40*Math.sin(t*2.7),up:.42,lim:8,st:3}];                              // 株立ちで横へ広がる木
const nrm=v=>{const l=H(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// 葉の房1枚。p=中心 h=半分の大きさ n=陰影用の向き k=明るさの段
export function card(G,p,h,f,n,k,at,r){const a=r()*PI2;let ux,uy,uz;if(f[1]>.9||f[1]<-.9){ux=0;uy=f[2];uz=-f[1]}else{ux=f[2];uy=0;uz=-f[0]}const l=H(ux,uy,uz)||1;ux/=l;uy/=l;uz/=l;const vx=f[1]*uz-f[2]*uy,vy=f[2]*ux-f[0]*uz,vz=f[0]*uy-f[1]*ux,c=Math.cos(a)*h,s=Math.sin(a)*h,Ux=ux*c+vx*s,Uy=uy*c+vy*s,Uz=uz*c+vz*s,Vx=vx*c-ux*s,Vy=vy*c-uy*s,Vz=vz*c-uz*s,o=8*k+1;G.room(4,6);const q=G.n,I=G.ix,K=G.k,P=TMP;
 for(let i=0;i<4;i++){const e=i===0||i===3?-1:1,g=i<2?-1:1;P[0]=p[0]+Ux*e+Vx*g;P[1]=p[1]+Uy*e+Vy*g;P[2]=p[2]+Uz*e+Vz*g;G.v(P,n[0],n[1],n[2],MT.leaf,at,e<0?o:o+4,g<0?1:5)}I[K]=q;I[K+1]=q+1;I[K+2]=q+2;I[K+3]=q;I[K+4]=q+2;I[K+5]=q+3;G.k+=6}
const TMP=[0,0,0];
// 木1本。(x,y,z)=根元 h=高さ sp=樹種 q=密度(1=近景 .4=奥の街区)
export function tree(G,x,y,z,h,sp,seed,q=1){const S=SP[sp],r=rnd(seed+1),id=G.id,R=h*S.r,yb=h*S.b,ch=h-yb,lean=[(r()-.5)*h*.05,(r()-.5)*h*.05],P=(a,b,c)=>[x+a,y+b,z+c],hi=q>.6,w0=.016*h+.03,cl=[];
 const trunk=t=>[lean[0]*Math.sin(t*2.6),t*h,lean[1]*Math.sin(t*2.1)];
 for(let s=0;s<S.st;s++){const a=s*2.1+seed,f=S.st>1?R*.30:0,m=hi?4:2,T=S.st>1?.52:.80;let A=P(Math.cos(a)*f*.15,-.05,Math.sin(a)*f*.15);for(let i=1;i<=m;i++){const t=T*i/m,b=trunk(t),B=P(b[0]+Math.cos(a)*f*t*1.4,b[1],b[2]+Math.sin(a)*f*t*1.4),w=(S.st>1?.62:1)*w0;G.tube(A,B,w*(1-.72*(i-1)/m)*(i===1?1.25:1),w*(1-.72*i/m),hi?6:4,MT.paint,C.bark);A=B}}
 // 主枝→小枝。枝先と途中に房の中心を置く
 const n=hi?S.lim:5;for(let i=0;i<n;i++){const t=(i+.35+r()*.4)/n,az=i*2.399+seed*1.7+r()*.5,rr=R*S.env(t)*(.84+.26*r()),yt=yb+ch*(.05+.88*t),ya=Math.max(yb*.82,yt-rr*S.up*1.25),o=trunk(Math.min(.8,ya/h)),A=P(o[0],ya,o[2]),ca=Math.cos(az),sa=Math.sin(az),M=P(o[0]+ca*rr*.52,ya+(yt-ya)*.62,o[2]+sa*rr*.52),B=P(o[0]*.5+ca*rr,yt,o[2]*.5+sa*rr),wb=w0*.46*(1-.45*t);
  G.beam(A,M,wb,wb,MT.paint,C.bark);G.beam(M,B,wb*.62,wb*.62,MT.paint,C.bark);cl.push([B,.95+.2*r()],[M,.75]);
  if(hi)for(const e of[-1,1]){const g=az+e*(.55+.3*r()),L=rr*(.42+.2*r()),D=[M[0]+Math.cos(g)*L,M[1]+rr*(.12+.30*r()),M[2]+Math.sin(g)*L];G.beam(M,D,wb*.45,wb*.45,MT.paint,C.bark);cl.push([D,.85+.2*r()])}}
 {const b=trunk(.8);cl.push([P(b[0],h*.93,b[2]),.95],[P(b[0],h*.84,b[2]),.95])}
 // 房。重心から外向きの法線で、樹冠全体が丸く陰る。内側と下側は暗く、日のあたる外側は明るい
 G.id=Math.floor(rnd(seed*3+7)()*300);const cy=yb+ch*.50,m=hi?6:3,cs=(hi?R*.235:R*.44)*(sp===2?1.35:1);for(const[c,k]of cl)for(let j=0;j<m;j++){const a=r()*PI2,b=r()*2-1,s=Math.sqrt(1-b*b),d=cs*1.15*k*Math.cbrt(r()),p=[c[0]+Math.cos(a)*s*d,c[1]+b*d*.62,c[2]+Math.sin(a)*s*d],o=[(p[0]-x)/R,(p[1]-y-cy)/(ch*.5),(p[2]-z)/R],dd=Math.min(1,H(...o)),N=nrm([o[0]*.9+Math.cos(a)*s*.35,o[1]*.75+.28+b*.30,o[2]*.9+Math.sin(a)*s*.35]),f=nrm([Math.cos(a)*s+o[0]*.5+(r()-.5),b*.7+.55+(r()-.5)*.6,Math.sin(a)*s+o[2]*.5+(r()-.5)]),L=Math.max(0,Math.min(1,dd*.62+.24*(o[1]+.4)+.18*b+.10));card(G,p,cs*(.80+.35*r()),f,N,Math.round(L*7),sp+(hi?0:4)+(j%2?8:0),r)}
 G.id=id}
// 遠景の木。中身のつまった芯(900m以遠はこれだけ)と、輪郭を崩す大きな房
export function treeFar(G,x,y,z,h,sp,seed,n=9){const S=SP[sp],r=rnd(seed+1),id=G.id,R=h*S.r,yb=h*S.b,ch=h-yb,cy=y+yb+ch*.52;G.beam([x,y,z],[x,y+yb+ch*.3,z],.016*h+.02,.016*h+.02,MT.paint,C.bark);G.id=Math.floor(rnd(seed*3+7)()*300);core(G,x,cy,z,R*.80,ch*.43,sp,r);for(let i=0;i<n;i++){const t=(i+.5)/n,a=i*2.399+seed,e=S.env(t)*R*.80,p=[x+Math.cos(a)*e,y+yb+ch*(.06+.88*t),z+Math.sin(a)*e],N=nrm([Math.cos(a),(t-.42)*1.5,Math.sin(a)]);card(G,p,R*.50,nrm([Math.cos(a)+(r()-.5),.4,Math.sin(a)+(r()-.5)]),N,Math.round(3+4*t),sp+4+8,r)}G.id=id}
const OC=(()=>{const V=[[0,1,0],[0,-1,0]],F=[];for(let i=0;i<6;i++){const a=i*PI2/6;V.push([Math.cos(a)*.90,.42,Math.sin(a)*.90],[Math.cos(a+.52)*.92,-.40,Math.sin(a+.52)*.92])}for(let i=0;i<6;i++){const j=(i+1)%6,u=2+i*2,d=3+i*2,U=2+j*2,D=3+j*2;F.push([0,U,u],[u,U,d],[U,D,d],[1,d,D])}return{V,F}})();
export function core(G,x,y,z,a,b,sp,r){const o=G.n;G.room(OC.V.length,OC.F.length*3);for(const v of OC.V){const k=.86+r()*.28,l=H(...v);G.v([x+v[0]*a*k,y+v[1]*b*k,z+v[2]*a*k],v[0]/l,v[1]/l,v[2]/l,MT.canopy,sp,v[0]*a,v[1]*b)}for(const f of OC.F)for(const i of f)G.ix[G.k++]=o+i}
// 植込み・生垣の株。箱からはみ出す房と、中の暗い芯
export function shrub(G,x,y,z,a,b,seed,sp=1,n=11){const r=rnd(seed+5),id=G.id;G.id=Math.floor(r()*300);core(G,x,y,z,a*.70,b*.72,sp,r);for(let i=0;i<n;i++){const t=(i+.5)/n,g=i*2.399+seed,s=Math.sqrt(Math.max(.05,1-(t*1.5-.55)**2)),N=nrm([Math.cos(g)*s,t*1.5-.45,Math.sin(g)*s]);card(G,[x+N[0]*a*.80,y+N[1]*b*.80,z+N[2]*a*.80],Math.max(a,b)*(.40+.14*r()),nrm([N[0]+(r()-.5)*.8,N[1]+.3,N[2]+(r()-.5)*.8]),N,Math.round(2+5*t),sp+(i%2?8:0),r)}G.id=id}
export const shrubFar=(G,x,y,z,a,b,seed,sp=1)=>core(G,x,y,z,a*.92,b*.92,sp,rnd(seed+5));
