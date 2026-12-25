// 砂漠の航路と砂丘。風上はゆるく、風下は砂が崩れる角度(約32°)で落ち、間に鋭い稜線が立つ。谷に見えないよう、道の外を一方的に高くしない。描画から独立し、Nodeとワーカーでも読む
import{makeCourse,trackField,at,DS}from'../track.js';import{n2,fbm2}from'../../noise.js';import{smooth,lerp,sat,clamp}from'../../math.js';import{SEG,A,RY,FLOOR,AR,AD,LX}from'./plan.js';
export const WIND=[Math.cos(2.13),Math.sin(2.13)]; // 砂が進む向き(x,z)。日の当たる側から影の側へ
export const HALL={w:54,h:92}; // 神殿の中の半幅と天井の高さ(床から)
export const WALL=86,TER=26; // 大通りの両脇の擁壁: 道の中心からの距離と高さ
let CC=null;
export const hs=(a,b,c)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
export function course(){if(CC)return CC;const C=CC=makeCourse(SEG,60),m=C.main,N=m.N;
 const blur=(A,r)=>{for(let p=0;p<2;p++){const o=A.slice();let s=0;for(let j=-r;j<=r;j++)s+=o[clamp(j,0,N-1)];for(let j=0;j<N;j++){A[j]=s/(2*r+1);s+=o[Math.min(N-1,j+r+1)]-o[Math.max(0,j-r)]}}};
 const Z=t=>{const a=Float32Array.from(m.t,q=>q===t?1:0);blur(a,t===4?1:9);return a};m.av=Z(1);m.ci=Z(2);m.te=Z(4);m.ri=Z(5);
 const e=at(m,C.L-1);C.AC=[e.x+e.hx*AD-e.hz*LX,FLOOR,e.z+e.hz*AD+e.hx*LX];
 const n=Math.ceil(2*Math.PI*AR/DS),F=()=>new Float32Array(n),l={N:n,x:F(),y:F(),z:F(),hx:F(),hz:F(),w:F(),c:F(),sl:F(),t:new Uint8Array(n),k:F(),s0:C.L-1,s1:C.L+800,L:(n-1)*DS,main:false};
 for(let i=0;i<n;i++){const a=i/n*6.28319;l.x[i]=C.AC[0]+Math.cos(a)*AR;l.z[i]=C.AC[2]+Math.sin(a)*AR;l.y[i]=RY;l.hx[i]=-Math.sin(a);l.hz[i]=Math.cos(a);l.w[i]=200;l.c[i]=RY-FLOOR}C.lines.push(l);return C}
// 砂丘1層。L=間隔 a=高さ c=風上の割合(残りが滑落面) k=種 w=稜線のうねり
export function dune(x,z,L,a,c,k,w=.5){const U=x*WIND[0]+z*WIND[1],V=-x*WIND[1]+z*WIND[0];
 const q=(U+n2(x/(L*1.7)+k*3.1,z/(L*1.7)-k*1.7)*L*w+n2(V/(L*.62)+k*5.3,U/(L*2.6)+k)*L*w*.34)/L+k*.37,i=Math.floor(q),t=q-i;
 const g=(hs(i,k,7)-.5)*9,A=a*clamp(.62+.75*n2(V/(L*1.35)+g,i*3.71+k),.08,1.15);
 if(t<c){const s=t/c;return A*(s*(.52+.48*s*(3-2*s))*(1-.05*s*s*s))}const s=(1-t)/(1-c);return A*.95*(s<.22?s*s/.44/.89*1:(s-.11)/.89)}
// 擁壁の上から流れ落ちた砂の山(大通りと都)。側と 112m ごとの番地で決まる。[道のり, 高さの倍率, 広がり]
export const spill=(k,sd)=>{const h=hs(k,sd,31);return h<.30?null:[k*112+56+(hs(k,sd,32)-.5)*44,.62+.5*hs(k,sd,33),.8+.7*hs(k,sd,34)]};
const cone=(s,e,sd,H,W)=>{let b=0;const k=Math.floor(s/112);for(let i=k-1;i<=k+1;i++){const q=spill(i,sd);if(!q)continue;const d=Math.hypot(Math.max(0,W-e),(s-q[0])/q[2]),h=H*q[1]+3-d*.60;if(h>b)b=h}return b};
const sm=(a,b,k)=>{const h=sat(.5+.5*(a-b)/k);return lerp(b,a,h)+k*h*(1-h)}; // なめらかな大きい方
export function field(C){const m=C.main,F=trackField(C,{reach:1250,g:()=>1,floor:-140,farD:9000,extra:null}),near=F.nearest,AC=C.AC;delete F.extra;
 const PX=[];for(let i=0;i<m.N;i+=48)PX.push([m.x[i],m.z[i]]);PX.push([m.x[m.N-1],m.z[m.N-1]]);const away=(x,z)=>{let b=1e12;for(let i=1;i<PX.length;i++){const p=PX[i-1],q=PX[i],u=q[0]-p[0],v=q[1]-p[1],k=sat(((x-p[0])*u+(z-p[1])*v)/(u*u+v*v||1)),a=x-p[0]-u*k,c=z-p[1]-v*k,D=a*a+c*c;if(D<b)b=D}return Math.max(1300,Math.sqrt(b))};
 const E0=at(m,C.L-1),A0=Math.atan2(-E0.hz,-E0.hx);
 function H(x,z,o){const d=o.d,on=d<1240,al=Math.abs(o.lat),ax=x-AC[0],az=z-AC[2],ra=Math.hypot(ax,az);
  const big=dune(x,z,940,128,.80,1,.62),mid=dune(x,z,390,50,.79,2,.55),pt=smooth(-.25,.45,n2(x/310+5,z/310)),sml=dune(x,z,146,13,.76,3,.62)*(.35+.65*pt),fin=dune(x,z,53,2.6,.72,4,.5)*(1.05-.85*pt)*(.5+.5*smooth(-.3,.3,n2(x/120,z/120+9)));
  let far=8+big+mid*.72+sml*.8+fin;if(d>900)far+=smooth(1500,5200,d<1300?d:away(x,z))*90*Math.max(0,fbm2(x/2600+3,z/2600,3)+.2);
  let h=far;
  if(on){const i=clamp(o.s/DS,0,m.N-1)|0,fl=o.y-o.c,av=m.av[i],ci=m.ci[i],te=m.te[i],ri=m.ri[i],op=Math.max(0,1-av-ci-te-ri),e=al,sd=o.lat<0?0:1;let v=0;
   // 開けた砂丘: 道の真下は低い砂丘だけ。外へ行くほど大きな砂丘になる
   if(op>0){const g=smooth(30,430,e),lo=fl-4+mid*.10+sml*.62+fin,hi=fl*(1-smooth(260,1150,e))*.72+far*(.55+.45*g)-6;v+=op*lerp(lo,hi,g)}
   // 大通り: 平らな石畳に薄い砂。擁壁の上は砂丘が寄りかかり、すき間から流れ落ちる
   if(av>0){const top=fl+TER-3+(mid*.55+big*.62)*smooth(WALL+4,WALL+330,e)+sml*.6*smooth(WALL,WALL+60,e)+fin,bed=fl+sml*.16+fin*.55+1.6*n2(x/40,z/40)*smooth(20,70,e),c=fl+cone(o.s,e,sd,TER,WALL);let a=e>WALL?lerp(Math.max(top,c),lerp(top,8+far,smooth(420,1200,e)),smooth(WALL,WALL+40,e)):sm(bed,c,5);v+=av*a}
   // 沈んだ都: 両脇は段々。上の縁から砂が落ちる
   if(ci>0){const q=(e-74)/40,k=clamp(Math.floor(q)+1,0,3),st=k*20+(k>0&&k<3?3.5*smooth(.2,1,q-Math.floor(q)):0),bed=fl+sml*.18+fin*.6,c=fl+cone(o.s+37,Math.min(e,150),sd,44,150),up=fl+60+(mid*.6+big*.75)*smooth(160,420,e)+sml*.7+fin;const a=e<154?sm(bed+st,c,6):lerp(up,far+14,smooth(500,1200,e));v+=ci*a}
   // 埋もれた神殿: 中は平らな床。外は屋根まで砂に埋まっている
   if(te>0){const roof=fl+HALL.h+10+sml*.8+fin+(mid*.5+big*.5)*smooth(90,420,e);v+=te*(e<HALL.w+5?fl+sml*.12+fin*.4+4.5*smooth(30,52,e)*(.5+.5*n2(o.s/60,sd*7)):lerp(roof,far+20,smooth(420,1200,e)))}
   // 王の尾根: 道の下が一番高く、両側は低い砂丘へ落ちる
   if(ri>0){const n=smooth(0,1,sat((o.s-A[5])/600)),q=e-34+18*n2(o.s/170,sd*9),dn=fl-3-Math.max(0,q)*.52*smooth(-10,60,q)+fin+sml*.25,na=8+far*.8;const a=Math.max(dn,na*smooth(80,360,e)+(1-smooth(80,360,e))*Math.min(na,dn));v+=ri*lerp(fl-4+sml*.6+fin+(mid+big)*smooth(60,400,e),a,n)}
   const k=1-smooth(1120,1240,d);h=lerp(far,v,k)}
  // 円形戦の窪地: 平らな砂の底、外へ砂丘が立ち上がる。入口は道の高さでつなぐ
  if(ra<1500){const k=1-smooth(760,1420,ra),df=Math.abs(Math.atan2(az,ax)-A0),en=1-smooth(.12,.5,Math.min(df,6.2832-df)),up=smooth(400,820,ra)*(1-.9*en),bowl=FLOOR+sml*.42*(1-.5*smooth(200,60,ra))+fin+up*(26+mid*.9+big*.7),no=on?(1-smooth(o.w-10,o.w+160,al))*(1-smooth(C.L-700,C.L-60,o.s)):0;h=lerp(h,lerp(bowl,Math.min(bowl,h),no),k)}
  return h}
 const TL=new Map(),TS=64,oo={};const node=(i,k)=>{const a=i>>6,b=k>>6,K=a*65536+b;let t=TL.get(K);if(!t)TL.set(K,t=new Float32Array(TS*TS).fill(NaN));const q=(k&63)*TS+(i&63),v=t[q];if(v===v)return v;const x=i*4,z=k*4;return t[q]=H(x,z,near(0,x,z,oo))};
 F.height=(x,z)=>{const u=x/4,v=z/4,i=Math.floor(u),k=Math.floor(v),a=u-i,b=v-k;if(!a&&!b)return node(i,k);const p=node(i,k),q=node(i+1,k),r=node(i,k+1),s=node(i+1,k+1);return(p*(1-a)+q*a)*(1-b)+(r*(1-a)+s*a)*b};
 F.column=(x,z,c)=>{c.x=x;c.z=z;c.H=F.height(x,z);c.d=c.L[0].d=100;c.L[0].s=0;return c};
 F.density=(x,y,z,c)=>(y-c.H)*.74;F.top=(x,z,c)=>{const o=near(0,x,z,oo),d=Math.min(9000,o.d<1300?o.d:away(x,z));return H(x,z,o)-d*d/3.2e6};F.span=c=>[c.H-14,c.H+14];F.AC=AC;
 return F}
export{at,DS};
