// 地形の密度関数(負=岩の中, 正=空気)。メッシュ生成・当たり判定・自動操縦が同じ関数を読む。
import{n2,n3,fbm2,ridge2}from'./noise.js';
import{DS,at,place}from'./course.js';
import{smooth,lerp,sat,rng}from'./math.js';
export const RANGE=460, BLEND0=170, BLEND1=280;
const smax=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k*.25}, smin=(a,b,k)=>-smax(-a,-b,k);
const hs=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
export function makeField(course){
 const m=course.main,B=course.bounds,px=s=>at(m,s).x;
 // 地域の境目(コース進行方向xで切り替わる)
 const xCoast=px(B[3])-40,xMount=px(B[12]),xHigh=px(B[18]),xGorge=px(B[26]),xBay=px(B[30])-120;
 // 最近点グリッド
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<m.N;i++){x0=Math.min(x0,m.x[i]);x1=Math.max(x1,m.x[i]);z0=Math.min(z0,m.z[i]);z1=Math.max(z1,m.z[i])}
 const CG=64,P=RANGE+200;x0-=P;z0-=P;const gw=Math.ceil((x1+P-x0)/CG),gh=Math.ceil((z1+P-z0)/CG);
 const grids=course.lines.map(l=>{const g=new Int32Array(gw*gh).fill(-1),d=new Float32Array(gw*gh).fill(1e12),R=Math.ceil(P/CG);
  for(let i=0;i<l.N;i+=3){const cx=(l.x[i]-x0)/CG,cz=(l.z[i]-z0)/CG,a=Math.max(0,cx-R|0),b=Math.min(gw-1,cx+R|0),e=Math.max(0,cz-R|0),f=Math.min(gh-1,cz+R|0);
   for(let q=e;q<=f;q++)for(let p=a;p<=b;p++){const u=p+.5-cx,v=q+.5-cz,D=u*u+v*v,k=q*gw+p;if(D<d[k]){d[k]=D;g[k]=i}}}return g});
 const near={d:0,s:0,i:0,l:0,y:0,w:0,c:0,sl:0,t:0};
 function nearest(li,x,z,o){const l=course.lines[li],gx=(x-x0)/CG|0,gz=(z-z0)/CG|0;o.d=1e9;if(x<x0||z<z0||gx>=gw||gz>=gh)return o;let i=grids[li][gz*gw+gx];if(i<0)return o;
  let best=1e12;for(let j=Math.max(0,i-14),e=Math.min(l.N-1,i+14);j<=e;j++){const u=x-l.x[j],v=z-l.z[j],D=u*u+v*v;if(D<best){best=D;i=j}}
  const u=x-l.x[i],v=z-l.z[i],al=u*l.hx[i]+v*l.hz[i],f=Math.max(-.5,Math.min(.5,al/DS)),j=f<0?Math.max(0,i-1):Math.min(l.N-1,i+1),t=Math.abs(f),g=A=>A[i]+(A[j]-A[i])*t;
  o.lat=-u*l.hz[i]+v*l.hx[i];o.d=(i===0||i===l.N-1)&&Math.abs(al)>DS?Math.sqrt(best):Math.abs(o.lat);o.s=(i+f)*DS;o.y=g(l.y);o.w=g(l.w);o.c=g(l.c);o.sl=g(l.sl);o.t=l.t[i];o.hx=l.hx[i];o.hz=l.hz[i];o.cx=g(l.x);o.cz=g(l.z);o.li=li;return o}
 // 進行方向xごとの中心z。地形の荒れ具合を滑らかに変えるための概算距離に使う。
 const zt=new Float32Array(512),zx=(x1-x0)/511;{let j=0;for(let i=0;i<512;i++){const X=x0+i*zx;while(j<m.N-1&&m.x[j]<X)j++;zt[i]=m.z[j]}}
 const axis=(x,z)=>{const f=Math.max(0,Math.min(510.999,(x-x0)/zx)),i=f|0;return Math.abs(z-zt[i]-(zt[i+1]-zt[i])*(f-i))};
 // 天然の地表高さ
 function natural(x,z){const d=axis(x,z);const wild=Math.min(1,d/1500),wx=x+n2(x/900,z/900)*(90+900*wild)+n2(z/5200,3.3)*2600*wild;
  const coast=smooth(xCoast-60,xCoast+110,wx),high=smooth(xMount-1500,xMount+700,wx),low=1-smooth(xGorge-900,xBay+500,wx),bay=1-smooth(xBay-60,xBay+160,wx);
  let h=-70;
  if(coast>0&&bay>0){
   const ql=fbm2(x/760,z/760,4),mesa=smooth(-.12,.1,n2(x/1300+5,z/1300))*70;
   let plateau=205+ql*95+mesa; plateau=lerp(plateau,Math.round(plateau/34)*34,.55);
   if(high>0){const r=ridge2(x/2900+2.1,z/2900,6),mt=330+r*1500+fbm2(x/420,z/420,3)*60;const cap=300+d*.66+n2(x/260,z/260)*50;let M=lerp(230+ql*80,mt,.25+.75*low);if(M>cap-60)M=M<cap+60?M-(M-cap+60)**2/240:cap;if(d>2600)M=lerp(M,mt,smooth(2600,4200,d));plateau=lerp(plateau,M,high)}
   h=lerp(-70,plateau,Math.min(coast,bay))}
  // 沖の小島
  const isl=fbm2(x/2100+31,z/2100,4);if(d>1500&&isl>.24)h=Math.max(h,(isl-.24)*1500*smooth(1500,2600,d)-40);
  return h}
 // 岩の造形物
 const F=[];const R=rng(771);
 const add=(s,r,f,l=0)=>{const p=place(m,s,l),a=at(m,s);F.push({x:p[0],z:p[2],y:a.y,hx:a.hx,hz:a.hz,r,f,s})};
 // 天然橋: 穴の幅a, 高さb, 厚みT
 const arch=(s,a,b,T,top,l=0,cy=0)=>add(s,340,(u,v,y)=>{const e=(Math.hypot(v/a,(y-cy)/b)-1)*Math.min(a,b);return Math.max(Math.abs(u)-T*(1+.35*Math.abs(v)/a),-e,y-top-14*Math.cos(v/60),Math.abs(v)-(m.w[s/DS|0]>200?a+58:260))},l);
 const pillar=(s,l,r,top)=>add(s,r+60,(u,v,y)=>Math.max(Math.hypot(u,v)-r*(1.12-.0018*(y+60))-5*Math.sin(y*.055+r),y-top),l);
 // 片側から張り出す岩壁
 const fin=(s,side,edge,T,top)=>add(s,300,(u,v,y)=>Math.max(Math.abs(u)-T*(1+.012*Math.max(0,top-y)),edge-v*side-Math.max(0,y-top+40)*-.4,y-top,Math.abs(v)-240));
 arch(1500,62,48,26,78);arch(2420,54,46,24,72,20);arch(3050,60,50,30,96,-10);
 for(const[s,l,r,t]of[[900,150,26,70],[1120,-130,34,95],[1720,-120,22,60],[1900,110,30,88],[2150,-150,40,120],[2700,130,30,104],[2850,-140,36,90],[640,-260,46,130],[1300,300,60,150],[2300,260,50,140]])pillar(s,l,r,t);
 arch(4180,46,40,20,70);fin(5150,1,8,14,30);fin(5560,1,24,14,44);arch(6250,44,38,26,74);arch(8620,42,40,18,64);arch(8900,64,46,22,84,22);
 pillar(9560,32,15,140);fin(10130,1,16,12,40);fin(10560,-1,24,12,36);
 pillar(14700,30,20,60);pillar(15250,50,24,70);fin(16100,-1,14,18,40);arch(18150,60,44,24,60);pillar(17000,34,20,70);pillar(19400,44,22,60);
 arch(21500,52,40,16,58,-14);arch(22350,52,40,18,60,14);
 const FC=128,fm=new Map();for(const f of F){for(let a=Math.floor((f.x-f.r)/FC);a<=(f.x+f.r)/FC;a++)for(let b=Math.floor((f.z-f.r)/FC);b<=(f.z+f.r)/FC;b++){const k=a*4096+b;(fm.get(k)||fm.set(k,[]).get(k)).push(f)}}
 const no=[];
 const newCol=()=>({H:0,d:1e9,n:0,L:course.lines.map(()=>({d:1e9})),F:no,x:0,z:0,amp:0,fl:0,st:0,near:0});
 function column(x,z,c){c.x=x;c.z=z;let d=1e9,n=0;for(let i=0;i<course.lines.length;i++){const o=nearest(i,x,z,c.L[i]);if(o.d<d){d=o.d;n=i}}
  c.d=d;c.near=n;c.H=natural(x,z);c.F=fm.get(Math.floor(x/FC)*4096+Math.floor(z/FC))||no;
  c.st=1-smooth(xMount-900,xMount+500,x)+smooth(xGorge-300,xGorge+300,x);if(c.st>1)c.st=1; // 堆積層の強さ
  c.amp=1-smooth(BLEND0,BLEND1,d);c.fl=d<RANGE?n2(x/46,z/46)*7+n2(x/17,z/17)*2.6:0;c.sw=d<RANGE?n2(x/70,z/70)*9:0;c.gu=d<RANGE?(Math.abs(n2(x/170,z/170))*2.2-.45)*70+n2(x/60,z/60)*20:0;return c}
 // 渓谷の幅(高さyで段状に広がる)
 function width(o,c,y){const h=y-(o.y-o.c),k=(y+c.sw)/36,f=k-Math.floor(k);return o.w+(h>0?h:0)*o.sl+(o.sl>.4?c.gu*Math.min(1,h>0?h/90:0)*(o.sl-.4)*2.5:0)+c.st*7*(smooth(.72,.98,f)+f*.3-.6)}
 function open(o,c,y){ // 正=空洞の内側
  if(o.d>RANGE)return-1e3;
  if(o.t===2)return -1e3;
  if(o.t===1){const r=o.li===0?58:o.w,v=y-o.y;return r-Math.hypot(o.d,v*(o.li===0?1.05:.95))}
  return smin(width(o,c,y)-o.d,(y-(o.y-o.c)-c.fl)*.85,22)}
 function density(x,y,z,c){
  let g=(y-c.H)*.62;
  if(c.d<RANGE){let o=-1e3;for(let i=0;i<c.L.length;i++)if(c.L[i].d<RANGE){const v=open(c.L[i],c,y);if(v>o)o=v}
   g=g>o+10?g:o>g+10?o:smax(g,o,10)}
  const F=c.F;for(let i=0;i<F.length;i++){const f=F[i],u=x-f.x,v=z-f.z;if(u*u+v*v<f.r*f.r){const q=f.f(u*f.hx+v*f.hz,-u*f.hz+v*f.hx,y-f.y);if(q<g+8)g=smin(g,q,8)}}
  if(c.amp>0&&g<24&&g>-24){const T=c.st;let q=(.36-Math.abs(n3(x/64,y/70,z/64)))*11-1.5;
   if(T>0){ // 地層: 層ごとに引っ込みが違い、層の中は縦の割れ目で塊に分かれる
    const yy=y+c.sw*1.3+x*.035,k=Math.floor(yy/10.5),f=yy/10.5-k,a=hs(k,7,3),B=15+a*12,u=x+a*97+c.gu*.05,v=z+a*61,bx=Math.floor(u/B),bz=Math.floor(v/B),fx=u/B-bx,fz=v/B-bz;
    const b=hs(bx,bz,k),e=Math.min(fx,1-fx,fz,1-fz)*B;q+=T*((a-.52)*8.5+(b-.5)*5.4*(.35+a)-(e<1.8?(1.8-e)*1.1:0)-(f>.84?(f-.84)*15:0))}
   if(T<1){ // 岩稜: 斜めの折れ面を重ねて角張らせる
    const w=n3(x/96,y/96,z/96)*1.1,t=(v)=>Math.abs(v-Math.floor(v)-.5)*2-.5;
    q+=(1-T)*(t((x*.82+y*.44+z*.36)/47+w)*10+t((z*.88-y*.40+x*.24)/31-w*1.3)*6.5+t((x*.5-z*.6+y*.62)/17+w*2)*3)}
   g-=c.amp*q; if(g<6&&g>-6)g-=c.amp*n3(x/9,y/8,z/9)*1.5}
  return g}
 // 3D細部を除いた地表高さ(遠景・影・植生用)
 function top(x,z,c){column(x,z,c);let h=c.H;for(let i=0;i<c.L.length;i++){const o=c.L[i];if(o.d<RANGE&&o.t===0){const f=o.y-o.c+c.fl,e=o.d-o.w;const v=e<=0?f:f+(o.sl>.4?Math.max(0,e-c.gu*(o.sl-.4)*2.5*Math.min(1,e/90)):e)/Math.max(o.sl,.12);if(v<h)h=v}}return h}
 return{axis,column,newCol,density,top,natural,nearest,course,xCoast,xMount,xHigh,xGorge,xBay,features:F,box:[x0,z0,x0+gw*CG,z0+gh*CG]}}
