// 夜の艦隊戦: 遠くの艦が空へ探照灯を振り、曳光弾を撃ち上げる。どれも当たらない。敵弾と見分けるため、近くには出さず色は橙だけ
import{add,mul,sat,smooth,dist}from'../../math.js';
const R_=Math.random,Z=[0,0,0],HOT=[1,.42,.12],hs=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
// L=[{p:艦の上, i:番号, k:大きさ}] k=夜の深さ0〜1
export function night(cx,L,k){const{fx,time,dt,cam}=cx;if(k<.05)return;const Q=L.map(e=>({...e,D:dist(e.p,cam.p)})).filter(e=>e.D>240&&e.D<3400).sort((a,b)=>a.D-b.D).slice(0,6);
 for(const e of Q){const near=smooth(240,520,e.D),{i,p}=e;
  for(let j=0;j<(e.D<1500?2:1);j++){const a=hs(i,j)*6.28+.55*Math.sin(time*(.31+.12*hs(i,j+3))+i*2.1+j*2.6),el=.42+.26*Math.sin(time*.27+i+j*1.7)+.2*hs(i,j+7),d=[Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)],o=add(p,[(j*2-1)*16,-6,0]),P=[];for(let n=0;n<=10;n++)P.push(add(o,mul(d,n*n*11)));/* 光の幕(広く薄い)と芯(細い)の2枚。先へ行くほど広がって消える */const fa=n=>Math.pow(1-n/10.4,1.35)*sat(n*.8+.3);fx.strip(P,n=>1.6+n*n*.62,[1,.93,.80],n=>.20*k*near*fa(n),4,0);fx.strip(P,n=>.8+n*n*.20,[1,.95,.86],n=>.16*k*near*fa(n),4,0);fx.p(8,o,Z,.03,4.5+e.D*.004,0,[1,.93,.80],9*k*near)}
  if(dt<=0)continue;const b=Math.floor(time*.55+i*.37),u=time*.55+i*.37-b;if(hs(b,i)<.62&&u<.6&&R_()<dt*26){const a=hs(b,i+4)*6.28+(u-.3)*.5,v=300+60*R_();fx.p(0,add(p,[0,-10,0]),[Math.cos(a)*v*.62,v*.72,Math.sin(a)*v*.62],1.5,.34+e.D*.00022,0,HOT,42*k)}
  if(hs(b,i+9)<.5&&R_()<dt*1.3){const a=R_()*6.28,q=add(p,[Math.cos(a)*(140+R_()*260),170+R_()*230,Math.sin(a)*(140+R_()*260)]);fx.p(8,q,Z,.10,34,.5,HOT,9*k);fx.p(8,q,Z,.05,13,.3,[1,.8,.55],26*k);for(let n=0;n<3;n++)fx.p(2,add(q,[R_()*14-7,R_()*14-7,R_()*14-7]),[-9,2,2],3.4,9+R_()*6,2.2,[.05,.05,.056],.6)}}}
