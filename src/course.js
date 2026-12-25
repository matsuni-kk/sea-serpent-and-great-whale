// コース線形。曲率で設計し、道路設計と同じように曲がりの強さを直接決める。
import{lerp,sat,smooth,clamp}from'./math.js';
export const DS=8;
// [長さm, 曲がり角度(右+), 終端の飛行高度, 半幅w, 床までの余裕clr, 壁の傾き, 種別]  種別 0=渓谷 1=坑道 2=海上
const SEG=[
 [1700,0,46,400,60,.3,2],[900,20,46,400,60,.3,2],[900,-35,52,220,60,.3,2],
 [500,0,56,82,64,.22,0],[900,70,58,74,66,.2,0],[300,0,58,66,66,.2,0],[1000,-95,60,82,68,.22,0],[500,0,56,58,64,.18,0],
 [700,60,56,66,64,.2,0],[600,-80,58,70,66,.22,0],[700,0,58,60,66,.18,0],[800,90,60,86,68,.2,0],[900,-60,60,70,68,.2,0],[600,0,62,74,62,.2,0],
 [800,0,62,46,40,0,1],[800,45,54,46,40,0,1],[600,0,56,46,40,0,1],[800,-40,112,46,40,0,1],
 [900,0,132,120,62,.75,0],[1000,-50,150,130,70,.8,0],[900,85,158,110,70,.7,0],[700,-75,150,104,66,.65,0],[800,0,140,96,62,.6,0],[800,100,136,96,62,.6,0],[900,-60,128,104,64,.65,0],[700,0,118,80,62,.5,0],
 [600,30,98,50,60,.16,0],[700,-60,76,56,60,.14,0],[600,45,58,56,62,.14,0],[600,0,50,70,62,.2,0],
 [1000,-20,48,420,62,.3,2],[2400,0,60,420,70,.3,2]];
// 加速の上限が伸びる、見通しのよい区間(外洋と、断裂峡の出口から先)のSEG番号
const OPEN=new Set([0,1,2,29,30,31]);
export const START=260;
export function buildCourse(){
 let n=0;for(const s of SEG)n+=s[0]/DS;n=n|0;const N=n+1,k=new Float32Array(N),a={y:46,w:400,c:60,sl:.3};
 const arr=()=>new Float32Array(N),Y=arr(),W=arr(),C=arr(),SL=arr(),O=arr(),T=new Uint8Array(N),bounds=[0];
 let i=0,py=46;for(const[g,s]of SEG.entries()){const m=s[0]/DS;for(let j=0;j<m&&i<N;j++,i++){k[i]=s[1]*Math.PI/180/s[0];Y[i]=lerp(py,s[2],smooth(0,1,j/m));W[i]=s[3];C[i]=s[4];SL[i]=s[5];O[i]=OPEN.has(g)?1:0;T[i]=s[6]}py=s[2];bounds.push(i*DS)}
 for(;i<N;i++){k[i]=0;Y[i]=py;W[i]=W[i-1];C[i]=C[i-1];SL[i]=SL[i-1];O[i]=O[i-1];T[i]=T[i-1]}
 const blur=(A,r)=>{for(let p=0;p<2;p++){const o=A.slice();let s=0;for(let j=-r;j<=r;j++)s+=o[clamp(j,0,N-1)];for(let j=0;j<N;j++){A[j]=s/(2*r+1);s+=o[Math.min(N-1,j+r+1)]-o[Math.max(0,j-r)]}}};
 blur(k,14);blur(Y,16);blur(W,9);blur(C,9);blur(SL,9);blur(O,9);
 const x=arr(),z=arr(),hx=arr(),hz=arr();let h=0,X=0,Z=0;
 for(let j=0;j<N;j++){hx[j]=Math.cos(h);hz[j]=Math.sin(h);x[j]=X;z[j]=Z;h+=k[j]*DS;X+=Math.cos(h)*DS;Z+=Math.sin(h)*DS}
 const main={N,x,y:Y,z,hx,hz,w:W,c:C,sl:SL,o:O,t:T,k,s0:0,s1:(N-1)*DS,L:(N-1)*DS,main:true};
 const course={main,lines:[main],bounds,L:(N-1)*DS};
 // 近道。主線から分かれて内側を直線で抜ける。
 course.lines.push(branch(main,bounds[8]-60,bounds[10]+200,25,46,.05,0),branch(main,bounds[23]+330,bounds[25]+420,30,30,0,1));
 course.finish=course.L-330;return course}
function branch(m,s0,s1,w,c,sl,type){const a=at(m,s0),b=at(m,s1),D=Math.hypot(b.x-a.x,b.z-a.z),q=D*.55,N0=Math.ceil(D/DS),P=[];
 for(let i=0;i<=N0*4;i++){const t=i/(N0*4),t2=t*t,t3=t2*t,h1=2*t3-3*t2+1,h2=t3-2*t2+t,h3=1-h1,h4=t3-t2;P.push([a.x*h1+a.hx*q*h2+b.x*h3+b.hx*q*h4,a.z*h1+a.hz*q*h2+b.z*h3+b.hz*q*h4])}
 const pts=[P[0]];let acc=0;for(let i=1;i<P.length;i++){let d=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);while(acc+d>=DS){const f=(DS-acc)/d;const p=[lerp(P[i-1][0],P[i][0],f),lerp(P[i-1][1],P[i][1],f)];pts.push(p);P[i-1]=p;d=Math.hypot(P[i][0]-p[0],P[i][1]-p[1]);acc=0}acc+=d}
 const N=pts.length,f=()=>new Float32Array(N),L={N,x:f(),y:f(),z:f(),hx:f(),hz:f(),w:f(),c:f(),sl:f(),t:new Uint8Array(N),k:f(),s0,s1,L:(N-1)*DS,main:false};
 for(let i=0;i<N;i++){const t=i/(N-1),e=Math.min(t,1-t);L.x[i]=pts[i][0];L.z[i]=pts[i][1];L.y[i]=lerp(a.y,b.y,smooth(0,1,t));const p=pts[Math.max(0,i-1)],n=pts[Math.min(N-1,i+1)],l=Math.hypot(n[0]-p[0],n[1]-p[1]);L.hx[i]=(n[0]-p[0])/l;L.hz[i]=(n[1]-p[1])/l;L.w[i]=w+16*(1-smooth(0,.12,e));L.c[i]=c;L.sl[i]=sl;L.t[i]=type}
 for(let i=1;i<N-1;i++)L.k[i]=(L.hx[i-1]*L.hz[i+1]-L.hz[i-1]*L.hx[i+1])/(2*DS);
 return L}
export function at(m,s){const f=clamp(s/DS,0,m.N-1.001),i=f|0,t=f-i,j=i+1,g=A=>A[i]+(A[j]-A[i])*t;return{x:g(m.x),y:g(m.y),z:g(m.z),hx:g(m.hx),hz:g(m.hz),w:g(m.w),c:g(m.c),k:g(m.k),o:m.o?g(m.o):0,t:m.t[i],s}}
// 線形上の座標(前後u, 左右l, 高さv)→世界
export function place(m,s,l=0,v=0){const p=at(m,s);return[p.x-p.hz*l,p.y+v,p.z+p.hx*l]}
export function dirAt(m,s){const a=at(m,s-6),b=at(m,s+6),d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);return[(b.x-a.x)/d,(b.y-a.y)/d,(b.z-a.z)/d]}
