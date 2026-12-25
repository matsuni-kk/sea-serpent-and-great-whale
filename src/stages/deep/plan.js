// 海の中: 航路・岩・沈んだ街の配置。描画から独立し、Nodeとワーカーでも読む
// 高さの約束: 水面 SURF=900。航路は 838m(水深62m) から 400m(水深500m) まで降りていく。躍層(明るい層と暗い層の境)は常に航路の高さ
import{makeCourse,trackField,at,place,DS}from'../track.js';import{n2,n3,fbm2}from'../../noise.js';import{lerp,sat,smooth,clamp,rng}from'../../math.js';
export const SURF=900,RY=392,AR=290,AD=600,LX=0,PIT=60; // RY=門番のまわりを飛ぶ高さ PIT=海溝の底
// [長さm, 曲がり角度(右+), 終わりの高さ, 半幅w, 床までの余裕c, 壁の傾き, 種別]  0=浅瀬 1=海上都市 2=船の墓場 3=熱水の谷 4=海溝
const SEG=[
 [1300,0,836,96,56,0,0],[1200,36,826,84,54,0,0],[1200,-42,806,88,60,0,0],
 [1400,20,776,80,72,0,1],[1600,-30,762,76,76,0,1],[1500,40,750,76,78,0,1],[900,-14,730,90,74,0,1],
 [1500,-30,686,120,78,0,2],[1500,34,640,120,76,0,2],
 [900,-10,602,92,64,0,3],[1400,-46,588,74,60,0,3],[1400,52,576,74,60,0,3],[900,-28,556,86,64,0,3],
 [1300,22,512,92,84,0,4],[1300,-26,446,86,100,0,4],[1100,0,400,104,120,0,4]];
export const NAMES=['光の浅瀬','沈んだ海上都市','船の墓場','熱水の谷','海溝の縁'];
const cum=[0];for(const s of SEG)cum.push(cum.at(-1)+s[0]);
export const Z0=NAMES.map((_,z)=>cum[SEG.findIndex(s=>s[6]===z)]).concat(cum.at(-1)); // 区間の始まり
let CC=null;
export function course(){if(CC)return CC;const C=CC=makeCourse(SEG,838),m=C.main,e=at(m,C.L-1);C.AC=[e.x+e.hx*AD-e.hz*LX,PIT,e.z+e.hz*AD+e.hx*LX];
 // 円の戦いの地形を細かく作るための線(飛ぶ道ではない)と、画面へ渡す値の置き場(look.js が毎コマ書く)
 const ln=(n,r,y)=>{const A=()=>new Float32Array(n),l={N:n,x:A(),y:A(),z:A(),hx:A(),hz:A(),w:A(),c:A(),sl:A(),t:new Uint8Array(n),k:A(),s0:C.L-1,s1:C.L+800,L:(n-1)*DS,main:false};for(let i=0;i<n;i++){const a=i/n*6.28319;l.x[i]=C.AC[0]+Math.cos(a)*r;l.z[i]=C.AC[2]+Math.sin(a)*r;l.y[i]=y;l.hx[i]=-Math.sin(a);l.hz[i]=Math.cos(a);l.w[i]=260;l.c[i]=200}return l};
 C.lines.push(ln(256,AR,RY),ln(64,AR,RY));return C}
const hs=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
// ---- 熱水の柱が噴く所 [道のり, 横]。遊びの判定・岩の煙突・湯気の3つが同じ表を読む
export const VENTS=(()=>{const r=rng(808),L=[],a=Z0[3]+700,b=Z0[4]-260;let i=0;for(let s=a;s<b;s+=175-45*sat((s-a)/2400)){const sd=i%2?1:-1,g=i%5===4;L.push({id:i,s,l:g?0:sd*(12+r()*20),r:10.5,ph:(i%3)*.33});if(!g&&i>5&&r()<.55)L.push({id:100+i,s:s+20,l:-sd*(26+r()*10),r:10.5,ph:(i%3)*.33+.5});i++}return L})();
// ---- 沈んだ街 [道のり, 横の近い縁, 型, 高さ, 変種, 前後の傾き(度), 横の傾き(度), 沈み込みm, 折れる高さ(0=折れない), 向き]
export const TOWERS=(()=>{const r=rng(4242),L=[],T=['fins','setback','round','resi','chamfer','taper','stack','lens','notch','brace','constr','wave','brick','low','gate','twist'],a=Z0[1]+260,b=Z0[2]+350;let id=2;
 // 前の列。航路の両脇に立ち、交互に高さを変える
 for(const sd of[-1,1])for(let s=a+(sd>0?70:0),i=0;s<b;i++){const k=(i*5+(sd>0?3:0))%14,low=T[k]==='low',h=low?52:[168,232,120,196,284,150,248,186][(i*3+(sd>0?1:0))%8]*(.85+.3*r()),lean=r()<.30?(8+r()*9)*(r()<.7?1:-1):(r()-.5)*5,brk=r()<.42&&!low?h*(.45+.4*r()):0;L.push({id:id+(sd>0?1:0),s,sd,in:(sd>0?64:62)+r()*16+(lean*sd>7?10:0),type:T[k],h,v:i%2,tz:(r()-.5)*7,tx:lean,sink:6+r()*22,brk,rot:(r()-.5)*.22,w:15+r()*7,d:17+r()*9,row:0});id+=2;s+=118+r()*46}
 // 奥の列
 for(const sd of[-1,1])for(let s=a-250;s<b+300;s+=92+r()*50){const far=r();L.push({id:id+(sd>0?1:0),s,sd,in:176+far*330,h:120+r()*230,v:r()*21|0,tz:(r()-.5)*8,tx:(r()-.5)*11,sink:8+r()*30,brk:r()<.4?80+r()*130:0,rot:(r()-.5)*.5,w:18+r()*13,d:18+r()*13,row:1,type:'back'});id+=2}
 return L})();
export function towerAt(C,T){const m=C.main,a=at(m,T.s),l=T.sd*(T.in+T.w),p=place(m,T.s,l);return{x:p[0],z:p[2],y:a.y-a.c,yaw:Math.atan2(-a.hz,a.hx)+T.rot,l}}
export function field(C){const m=C.main,B=Z0,E=C.L-1,A=C.AC;
 // 煙突: 熱水の谷の壁ぎわに立つ細い塔。噴く所の根元には低い口だけを置く
 const P=[],r=rng(3103),add=(s,l,h,R)=>{const a=at(m,s);P.push({x:a.x-a.hz*l,z:a.z+a.hx*l,y:a.y-a.c,h,r:R})};
 for(let s=B[3]+260;s<B[4]+500;s+=64)for(const sd of[-1,1]){if(r()<.25)continue;add(s+r()*40,sd*(60+r()*38),34+r()*82,6+r()*7);if(r()<.5)add(s+r()*50,sd*(74+r()*40),16+r()*40,5+r()*5)}
 for(const v of VENTS)add(v.s,v.l,13+(v.id%4)*2,8);
 // 浅瀬: 珊瑚の岩柱。水面の近くまで立ち上がる
 for(let s=160;s<B[1]-60;s+=104)for(const sd of[-1,1]){if(r()<.22)continue;add(s+r()*60,sd*(64+r()*34),46+r()*52,15+r()*13)}
 const HC=64,H=new Map(),no=[];for(const p of P){const q=p.r*2.2+30;for(let a=Math.floor((p.x-q)/HC);a<=(p.x+q)/HC;a++)for(let b=Math.floor((p.z-q)/HC);b<=(p.z+q)/HC;b++){const k=a*8192+b;(H.get(k)||H.set(k,[]).get(k)).push(p)}}
 const zone=s=>{let z=0;while(z<4&&s>=B[z+1])z++;return z};
 // 区間ごとの断面。正=空き(おおよその距離m) u=横 v=飛ぶ線からの高さ
 const SEC=[
  // 浅瀬: 白い砂の水路と、水面のすぐ下まで立ち上がる珊瑚の土手。土手には溝が刻まれている
  (o,u,v,n,c)=>{const fl=v+o.c-c.f*.7,rise=smooth(o.w-26,o.w+60,n+c.b*30+c.a*12)*(SURF-20-(o.y-o.c))*(.74+.22*c.b)*(1-.22*smooth(180,420,n)),gr=5*Math.sin(o.s/11+c.b*5)*smooth(o.w-10,o.w+30,n);return(v+o.c-rise-c.f*.6-gr)*.62>fl?fl:(v+o.c-rise-c.f*.6-gr)*.62},
  // 街: 泥の積もった平らな底。遠くはなだらかに上がる
  (o,u,v,n,c)=>(v+o.c-c.f*.35-smooth(60,150,n)*(4+c.a*5)-smooth(420,900,n)*70)*.9,
  // 墓場: 左が高い斜面、右が落ち込む
  (o,u,v,n,c)=>(v+o.c-c.f-u*(u<0?-.16:-.05)-c.a*16*smooth(50,140,n)-smooth(300,800,n)*90)*.85,
  // 熱水の谷: 柱状に割れた黒い岩の壁
  (o,u,v,n,c)=>{const h=v+o.c,st=Math.floor(Math.max(0,n-o.w-c.k*20)/17+c.k*1.5)*21,top=Math.min(170,st*(1+c.k*.9)+smooth(o.w,o.w+30,n)*26);return Math.min(h-c.f*.8-(n>o.w-14?top:0),999)*.55},
  // 海溝: 両側の切り立った崖。底は見えない
  (o,u,v,n,c)=>{const sg=u>0?1:-1,q=o.s/44+sg*9.3,bt=n2(q,v/130+sg)*13+n2(q*2.9,v/52+sg*3)*5,ck=Math.abs(n2(o.s/33+sg*5.1,v/230+2.5)),sh=Math.sin(v/33+c.b*4+n2(q*.7,3)*2.2),side=o.w+4+c.a*14+c.b*18-(u>0?0:8)-v*.12-15*smooth(.30,.62,sh)-4*smooth(.2,.5,Math.sin(v/9.5+c.a*5))+bt+20*(1-smooth(.015,.12,ck)),fl=v+o.c+70-c.f*2;return smin(fl,(side-n)*.68,18)}];
 function pit(x,y,z){const D=Math.hypot(x-A[0],z-A[2]),a=Math.atan2(z-A[2],x-A[0]),v=y-RY,R=500+n2(a*2.4+5,v/140)*56+n2(a*8,v/50+3)*17-v*.10;return smin(y-PIT-n2(x/60,z/60)*12-Math.max(0,D-330)*.5,(R-D)*.85,60)}
 function open(o,y,c){const s=o.s,u=o.lat,v=y-o.y,n=Math.abs(u),z=zone(s),W=130,f=SEC[z](o,u,v,n,c);if(z<4&&s>B[z+1]-W)return lerp(f,SEC[z+1](o,u,v,n,c),.5*smooth(B[z+1]-W,B[z+1],s));if(z>0&&s<B[z]+W)return lerp(SEC[z-1](o,u,v,n,c),f,.5+.5*smooth(B[z],B[z]+W,s));return f}
 function g(o,y,c){let q=open(o,y,c);const z=c.zn;
  if(o.s>E-900){const al=o.s>=E-2?(c.x-o.cx)*o.hx+(c.z-o.cz)*o.hz:0;if(al>0)q=Math.min(q,60-al);const k=pit(c.x,y,c.z);q=k>q+30?k:q>k+30?q:smax(q,k,30)}
  for(const p of c.P){const x=c.x-p.x,Z=c.z-p.z,v=y-p.y;if(v>p.h+14)continue;const d=Math.hypot(x,Z);let e;
   if(z===0){const t=v/p.h,R=p.r*(1.15-.35*t+.55*Math.exp(-(((t-.86)/.20)**2)))+(4.2*n2(v/8.5+p.x,p.z)+5.*n2(Math.atan2(Z,x)*1.3+p.z,v/21))*sat(1.15-t);e=smax(d-R,v-p.h,9)+n3(c.x/9,y/7,c.z/9)*3.2}
   else{const t=sat(v/p.h),R=p.r*(1.75-1.25*Math.pow(t,.6))+n2(v/7+p.z,p.x)*2.6+3.6*n2(Math.atan2(Z,x)*1.5+p.x,v/19)*sat(1.2-t)-1.6*smooth(.1,.0,Math.abs(n2(Math.atan2(Z,x)*2.2+p.z,v/40)));e=smax((d-R)*.86,v-p.h,4)}q=smin(q,e,z===0?9:7)}
  if(q<20&&q>-20){const x=c.x,Z=c.z;let e=0;
   if(z===3||z===4){const T=z===3?1:.75,yy=y+c.a*14,k=Math.floor(yy/15),a=hs(k,5,9),Bk=11+a*9,uu=x+a*77,vv=Z+a*41,bx=Math.floor(uu/Bk),bz=Math.floor(vv/Bk),fx=uu/Bk-bx,fz=vv/Bk-bz,b=hs(bx,bz,k),d=Math.min(fx,1-fx,fz,1-fz)*Bk;e=T*((a-.5)*5+(b-.5)*4.6-(d<1.5?(1.5-d)*1.2:0))}
   else if(z===0)e=n3(x/21,y/17,Z/21)*5.5*c.rk;
   else if(z===2)e=n3(x/26,y/20,Z/26)*4;
   q-=e*sat(1.2-Math.abs(q)/20);if(q<5&&q>-5&&z!==1)q-=n3(x/8,y/7,Z/8)*1.1}
  return q}
 const span=c=>{const o=c.L[0];let a=1e9,b=-1e9;if(o.d<430){a=o.y-o.c-30;b=o.y+[70,-40,30,150,170][zone(o.s)];if(zone(o.s)===4){a-=90;b+=30}if(o.s>B[3]-W0&&o.s<B[3]+W0||o.s>B[4]-W0&&o.s<B[4]+W0){a-=40;b+=90}}if(o.s>E-900){const D=Math.hypot(c.x-A[0],c.z-A[2]);if(D<680){a=Math.min(a,PIT-24);b=Math.max(b,RY+190)}}return[a,b]},W0=200;
 const top=(o,c)=>{const z=zone(o.s),y=o.y-o.c;if(o.s>E-900&&Math.hypot(c.x-A[0],c.z-A[2])<560)return PIT-60;let v=y+o.c+190;for(let i=0;i<44;i++){if(g(o,v,c)<0)break;v-=8}return v};
 const F=trackField(C,{reach:980,out:-300,g,span,top,low:-1e3,floor:PIT-200,map:false,col(c,o){const x=c.x,z=c.z;c.a=n2(x/62,z/62);c.b=n2(x/170+3,z/170);c.f=n2(x/44,z/44)*7+n2(x/17,z/17)*2;c.k=n2(x/34+7,z/34);c.P=H.get(Math.floor(x/HC)*8192+Math.floor(z/HC))||no;c.zn=zone(o.s);c.rk=smooth(o.w-30,o.w+10,o.d)}});
 const nc=F.newCol;F.newCol=()=>{const c=nc();c.P=no;c.a=c.b=c.f=c.k=c.rk=0;c.zn=0;return c};F.zone=zone;F.chim=P;return F}
export{at,place};
