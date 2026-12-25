// 面を書くための土台。航路(曲がり・高さ)と、航路に沿った座標(s=道のり, lat=右+の横ずれ, v=飛行線からの高さ)で書く地形
import{lerp,smooth,clamp}from'../math.js';import{DS,at,place}from'../course.js';
// SEG=[[長さm, 曲がり角度(右+), 終わりの高さ, 半幅w, 床までの余裕c, 壁の傾きsl, 種別t], …] h0=始まりの高さ。区切りの道のりは course.bounds
export function makeCourse(SEG,h0=60){let n=0;for(const s of SEG)n+=s[0]/DS;n|=0;const N=n+1,arr=()=>new Float32Array(N),k=arr(),Y=arr(),W=arr(),C=arr(),SL=arr(),O=arr(),T=new Uint8Array(N),bounds=[0];
 let i=0,py=h0;for(const s of SEG){const m=s[0]/DS;for(let j=0;j<m&&i<N;j++,i++){k[i]=s[1]*Math.PI/180/s[0];Y[i]=lerp(py,s[2],smooth(0,1,j/m));W[i]=s[3];C[i]=s[4];SL[i]=s[5];T[i]=s[6]}py=s[2];bounds.push(i*DS)}
 for(;i<N;i++){Y[i]=py;W[i]=W[i-1];C[i]=C[i-1];SL[i]=SL[i-1];T[i]=T[i-1]}
 const blur=(A,r)=>{for(let p=0;p<2;p++){const o=A.slice();let s=0;for(let j=-r;j<=r;j++)s+=o[clamp(j,0,N-1)];for(let j=0;j<N;j++){A[j]=s/(2*r+1);s+=o[Math.min(N-1,j+r+1)]-o[Math.max(0,j-r)]}}};blur(k,14);blur(Y,16);blur(W,9);blur(C,9);blur(SL,9);
 const x=arr(),z=arr(),hx=arr(),hz=arr();let h=0,X=0,Z=0;for(let j=0;j<N;j++){hx[j]=Math.cos(h);hz[j]=Math.sin(h);x[j]=X;z[j]=Z;h+=k[j]*DS;X+=Math.cos(h)*DS;Z+=Math.sin(h)*DS}
 const main={N,x,y:Y,z,hx,hz,w:W,c:C,sl:SL,o:O,t:T,k,s0:0,s1:(N-1)*DS,L:(N-1)*DS,main:true};return{main,lines:[main],bounds,L:(N-1)*DS,finish:(N-1)*DS-330}}
// 地形。g(o,y,c)=密度(負=固い, 正=空いている, おおよその距離m)。o={s,lat,d=|lat|,y=飛行線の高さ,w,c,sl,t,hx,hz,cx,cz} c={x,z,…}(柱ごとの使い回し。col(c,o) で前もって計算できる)
// top(o,c)=遠景用の地表の高さ。reach=航路からこの距離までだけ g を呼ぶ(外は out を返す)
export function trackField(course,{g,top,col,reach=460,out=-1e3,low=-1e3,...opt}){const m=course.main,CG=64,P=reach+200;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<m.N;i++){x0=Math.min(x0,m.x[i]);x1=Math.max(x1,m.x[i]);z0=Math.min(z0,m.z[i]);z1=Math.max(z1,m.z[i])}x0-=P;z0-=P;
 const gw=Math.ceil((x1+P-x0)/CG),gh=Math.ceil((z1+P-z0)/CG),R=Math.ceil(P/CG),gi=new Int32Array(gw*gh).fill(-1),gd=new Float32Array(gw*gh).fill(1e12);
 for(let i=0;i<m.N;i+=3){const cx=(m.x[i]-x0)/CG,cz=(m.z[i]-z0)/CG,a=Math.max(0,cx-R|0),b=Math.min(gw-1,cx+R|0),e=Math.max(0,cz-R|0),f=Math.min(gh-1,cz+R|0);for(let q=e;q<=f;q++)for(let p=a;p<=b;p++){const u=p+.5-cx,v=q+.5-cz,D=u*u+v*v,k=q*gw+p;if(D<gd[k]){gd[k]=D;gi[k]=i}}}
 function nearest(li,x,z,o){const gx=(x-x0)/CG|0,gz=(z-z0)/CG|0;o.d=1e9;if(x<x0||z<z0||gx>=gw||gz>=gh)return o;let i=gi[gz*gw+gx];if(i<0)return o;let best=1e12;for(let j=Math.max(0,i-14),e=Math.min(m.N-1,i+14);j<=e;j++){const u=x-m.x[j],v=z-m.z[j],D=u*u+v*v;if(D<best){best=D;i=j}}
  const u=x-m.x[i],v=z-m.z[i],al=u*m.hx[i]+v*m.hz[i],f=Math.max(-.5,Math.min(.5,al/DS)),j=f<0?Math.max(0,i-1):Math.min(m.N-1,i+1),t=Math.abs(f),q=A=>A[i]+(A[j]-A[i])*t;o.lat=-u*m.hz[i]+v*m.hx[i];o.d=(i===0||i===m.N-1)&&Math.abs(al)>DS?Math.sqrt(best):Math.abs(o.lat);o.s=(i+f)*DS;o.y=q(m.y);o.w=q(m.w);o.c=q(m.c);o.sl=q(m.sl);o.t=m.t[i];o.hx=m.hx[i];o.hz=m.hz[i];o.cx=q(m.x);o.cz=q(m.z);o.li=li;return o}
 const newCol=()=>({H:0,d:1e9,L:[{d:1e9}],F:[],x:0,z:0}),column=(x,z,c)=>{c.x=x;c.z=z;const o=nearest(0,x,z,c.L[0]);c.d=o.d;c.H=low;if(o.d<reach&&col)col(c,o);return c},density=(x,y,z,c)=>c.L[0].d<reach?g(c.L[0],y,c):out;
 const T=(x,z,c)=>{column(x,z,c);return c.L[0].d<reach&&top?top(c.L[0],c):low};
 return{column,newCol,density,top:T,natural:()=>low,nearest,axis:()=>0,course,features:[],box:[x0,z0,x0+gw*CG,z0+gh*CG],floor:low,farD:0,flora:false,dry:true,...opt}}
export{at,place,DS};
