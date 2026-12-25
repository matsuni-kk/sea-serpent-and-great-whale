// 地下の航路と岩の形。区間ごとに断面の形そのものを変える: 割れ目 → 柱の広間 → 低い暗がり → 縦穴 → 採掘場 → 崩れる坑道 → 大空洞
import{makeCourse,trackField,at,DS}from'../track.js';import{n2,n3}from'../../noise.js';import{lerp,sat,smooth,clamp,rng}from'../../math.js';import{DAY,HOLES,AH,slit,slitU,BOX,MW}from'./mood.js';
export const RY=300,AR=235,AD=390,RC=415,CORE=70; // 大空洞: 飛ぶ輪の高さ・半径、航路の終点から中心まで、空洞の半径、中央の柱の太さ
// [長さ, 曲がり, 終わりの高さ, 半幅, 床まで, -, 区間番号]
const SEG=[
 [1200,0,1150,44,52,0,0],[1100,38,1134,40,54,0,0],
 [1300,-44,1122,112,48,0,1],[1300,30,1112,126,50,0,1],[1300,-52,1100,108,46,0,1],
 [1200,34,1086,62,36,0,2],[1100,-40,1070,56,34,0,2],[1100,26,1060,60,36,0,2],
 [560,0,1046,92,72,0,3],[840,14,430,96,128,0,3],[360,0,392,120,92,0,3],
 [1500,-40,384,158,72,0,4],[1500,46,396,170,76,0,4],[1500,-30,384,150,70,0,4],
 [1300,28,372,60,42,0,5],[1300,-36,352,56,40,0,5],
 [900,20,322,48,38,0,6],[900,0,304,56,40,0,6]];
export const NAMES=['割れ目','柱の広間','暗がり','縦穴','採掘場','崩れる坑道','大空洞の口'];
const NZ=NAMES.length,cum=[0];for(const s of SEG)cum.push(cum.at(-1)+s[0]);
export const Z0=Array.from({length:NZ},(_,z)=>cum[SEG.findIndex(s=>s[6]===z)]).concat(cum.at(-1)); // 区間の始まり
export function course(){const C=makeCourse(SEG,1166),e=at(C.main,C.L-1),c=[e.x+e.hx*AD,RY,e.z+e.hz*AD],N=64,o={N,x:[],z:[],L:2000,s0:C.L,s1:C.L+1,main:false};
 // 大空洞の岩を作る範囲を知らせるための輪(飛ぶ道ではない)
 for(let i=0;i<N;i++){const a=i/N*6.2832;o.x.push(c[0]+Math.cos(a)*290);o.z.push(c[2]+Math.sin(a)*290)}C.lines.push(o);C.AC=c;return C}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const hs=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
// 中央の柱の太さ。くびれから上下へ広がる
export const coreR=v=>{const q=(v-14)/120;return CORE+58*Math.pow(Math.abs(q),1.7)*(v>14?1:.9)};
// 地上へ抜ける天窓。日差しと同じ傾きの筒でくり抜く [x,z,高さ,半径,飛ぶ線の高さ]
export const holes=C=>HOLES.map(([s,l,r,v])=>{const a=at(C.main,s);return[a.x-a.hz*l,a.z+a.hx*l,a.y+v,r,a.y]}).concat(AH.map(([x,z,r])=>[C.AC[0]+x,C.AC[2]+z,RY+190,r,RY+60]));
export function field(C){const m=C.main,B=Z0,E=C.L-1,A=C.AC,HL=holes(C),HX=DAY[0]/DAY[1],HZ=DAY[2]/DAY[1];
 // ---- 柱。広間=鍾乳石と石筍がつながった柱 採掘場=掘り残した四角い柱
 const P=[],put=(s,l,r,k)=>{const a=at(m,s);P.push({x:a.x-a.hz*l,z:a.z+a.hx*l,y:a.y,hx:a.hx,hz:a.hz,r,k,s,l})},R=rng(4107);
 for(let s=B[1]+150;s<B[2]-90;s+=96)for(const sd of[-1,1]){const j=R();put(s+(R()-.5)*50,sd*(54+j*22),7+R()*7,0);if(R()<.75)put(s+48+(R()-.5)*40,sd*(88+R()*30),9+R()*9,0)}
 for(let i=0,s=B[1]+420;s<B[2]-240;s+=430,i++)put(s,(i%2?1:-1)*(39+R()*6),8+R()*2,0); // 正面に立つ柱。通り道がよける
 for(let s=B[4]+190;s<B[5]-160;s+=210)for(const sd of[-1,1])put(s+(R()-.5)*60,sd*(66+R()*40),15+R()*7,1);
 const HC=64,H=new Map(),no=[];for(const p of P){const q=p.r+46;for(let a=Math.floor((p.x-q)/HC);a<=(p.x+q)/HC;a++)for(let b=Math.floor((p.z-q)/HC);b<=(p.z+q)/HC;b++){const k=a*8192+b;(H.get(k)||H.set(k,[]).get(k)).push(p)}}
 // ---- 区間ごとの断面。正=空き(おおよその距離m) u=横 v=飛ぶ線からの高さ n=|u|
 const SEC=[
  (o,u,v,n,c)=>{const t=.24*Math.sin(o.s/330+.6)+.10,U=u-t*(v-6),h=v+o.c,w=o.w*(.52+.62*Math.exp(-(((v-6)/62)**2)))+c.a*7;return smin(smin(w-Math.abs(U),h-c.f,16),(104+c.a*16-v)*.8,30)},
  (o,u,v,n,c)=>{const h=v+o.c;return smin(smin(o.w+c.b*22-n,h-c.f-Math.max(0,n-o.w*.55)*.22,30),(58+c.a*17+c.b*9-v-Math.max(0,n-30)*.10)*.9,34)},
  (o,u,v,n,c)=>{const q=Math.sin(o.s/47+(u>0?0:2.4)),w=o.w+26*smooth(.45,.95,q)+c.a*6;return smin(smin(w-n,v+o.c-c.f*.7,14),(30+c.b*7-v)*.95,16)},
  (o,u,v,n,c)=>smin(o.w+c.b*8-n,smin((v+o.c)*.72-c.f*.5,(126+c.a*10-v)*.72,20),46),
  (o,u,v,n,c)=>{const st=Math.floor(Math.max(0,n-66)/24),h=v+o.c-Math.min(6,st)*13;return smin(Math.min(o.w+c.a*6-n,h),(98+c.b*12-v-Math.max(0,n-70)*.25)*.95,8)},
  (o,u,v,n,c)=>{const w=o.w+c.a*9,e=v>0?44+c.b*7:o.c;return smin((1-Math.hypot(u/w,v/e))*e,v+o.c-4-c.f*.8,8)},
  (o,u,v,n,c)=>{const w=o.w+c.a*7,e=v>0?42+c.b*5:o.c+2;return smin((1-Math.hypot(u/w,v/e))*e,v+o.c-2-c.f*.6,10)}];
 const zone=s=>{let z=0;while(z<NZ-1&&s>=B[z+1])z++;return z};
 function cavern(x,y,z){const v=y-RY,D=Math.hypot(x-A[0],z-A[2]),e=v>0?230:190,a=Math.atan2(z-A[2],x-A[0]),ov=(1-Math.hypot(D/(RC+n2(a*3+7,v/90)*34),v/e))*e*1.15,fl=v+112-n2(x/80,z/80)*13-Math.max(0,D-230)*.22;let g=smin(ov,fl,40);
  const cr=coreR(v)+9*n2(a*2.2+3,v/46)+4*n2(a*7,v/19+9);return smin(g,D-cr,24)}
 function open(o,y,c){const s=o.s,u=o.lat,v=y-o.y,n=Math.abs(u);let z=zone(s),g;const f=SEC[z](o,u,v,n,c),W=z===3||z===2?60:80;
  if(z<NZ-1&&s>B[z+1]-W)g=lerp(f,SEC[z+1](o,u,v,n,c),.5*smooth(B[z+1]-W,B[z+1],s));else if(z>0&&s<B[z]+W)g=lerp(SEC[z-1](o,u,v,n,c),f,.5+.5*smooth(B[z],B[z]+W,s));else g=f;return g}
 function g(o,y,c){let q=-1e3;
  if(o.d<300)q=open(o,y,c);
  // 地層と割れ目。深い所ほど四角く割れ、広間は水で溶けた丸い面になる
  if(o.s>E-700){const al=o.s>=E-2?(c.x-o.cx)*o.hx+(c.z-o.cz)*o.hz:0;q=Math.min(q,30-al);const k=cavern(c.x,y,c.z);q=k>q+16?k:q>k+16?q:smax(q,k,16)}
  for(let i=0;i<c.P.length;i++){const p=c.P[i],x=c.x-p.x,z=c.z-p.z;if(x*x+z*z>(p.r+46)**2)continue;const v=y-p.y;let d;
   if(p.k===0){const t=(v-5)/52,r=p.r*(.72+1.05*t*t)+1.8*Math.sin(v*.21+p.s);d=Math.hypot(x,z)-r}
   else{const a=Math.abs(x*p.hx+z*p.hz)-p.r,b=Math.abs(-x*p.hz+z*p.hx)-p.r*(1+.10*Math.sin(p.s));d=Math.max(a,b)}q=smin(q,d,p.k?4:13)}
  // 天井の裂け目と天窓
  if(o.d<300&&o.s<2240){const v=y-o.y;if(v>50){const e=slit(o.s)*.5*(1+(v-66)*.006)+c.b*5-Math.abs(o.lat-slitU(o.s,v));if(e>-14)q=smax(q,e,9)}}
  for(let i=0;i<c.K.length;i++){const h=c.K[i],k=y-h[2];if(y<h[4]+26)continue;const e=h[3]+c.a*4-Math.hypot(c.x-h[0]-k*HX,c.z-h[1]-k*HZ);if(e>-14)q=smax(q,e,9)}
  if(q<22&&q>-22){const x=c.x,z=c.z,T=c.T;let e=0;
   {const yy=y+c.w*1.2+x*.03,k=Math.floor(yy/11),f=yy/11-k,a=hs(k,7,3),Bk=13+a*12,uu=x+a*97,vv=z+a*61,bx=Math.floor(uu/Bk),bz=Math.floor(vv/Bk),fx=uu/Bk-bx,fz=vv/Bk-bz,b=hs(bx,bz,k),d=Math.min(fx,1-fx,fz,1-fz)*Bk;e+=T*((a-.52)*6.5+(b-.5)*4.6-(d<1.7?(1.7-d)*1.1:0)-(f>.84?(f-.84)*13:0))}
   if(T<1){const w=n3(x/70,y/70,z/70)*1.2,t=v=>Math.abs(v-Math.floor(v)-.5)*2-.5;e+=(1-T)*(t((x*.8+y*.5+z*.3)/41+w)*7+t((z*.86-y*.42+x*.28)/23-w*1.3)*4.5)}
   q-=e*sat(1.2-Math.abs(q)/22);if(q<5&&q>-5)q-=n3(x/9,y/8,z/9)*1.2}
  return q}
 const span=c=>{const o=c.L[0];let a=1e9,b=-1e9;if(o.d<300){const z=zone(o.s),d=o.d;if(d<o.w+60||z===4&&d<260){a=o.y-o.c-26;b=o.y+[150,112,52,176,122,66,66][z]+(z===2?20:0);if(z===2||z===3&&o.s<Z0[3]+420){a-=30;b+=60}}}
  if(o.s>E-700){const D=Math.hypot(c.x-A[0],c.z-A[2]);if(D<RC+70){a=Math.min(a,RY-160);b=Math.max(b,RY+262)}}for(const h of c.K)b=Math.max(b,h[2]+(h[3]>20?62:44));return[a,b]};
 const F=trackField(C,{reach:980,out:-300,g,span,map:{box:BOX,w:MW},top:()=>0,col(c,o){c.K=HL.filter(h=>(c.x-h[0])**2+(c.z-h[1])**2<(h[3]+95)**2);const x=c.x,z=c.z;c.a=n2(x/62,z/62);c.b=n2(x/140+3,z/140);c.w=n2(x/70,z/70)*9;c.f=n2(x/44,z/44)*6+n2(x/17,z/17)*2.2;c.P=H.get(Math.floor(x/HC)*8192+Math.floor(z/HC))||no;c.T=[.55,.25,.6,.85,1,.75,.6][zone(o.s)]}});
 const nc=F.newCol;F.newCol=()=>{const c=nc();c.P=c.K=no;c.a=c.b=c.w=c.f=0;c.T=.5;return c};F.pillars=P;F.zone=zone;return F}
