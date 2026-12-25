// 月面の航路と地形。空気がないので、低い太陽・くっきりした影・灰色の砂だけで奥行きを出す。描画から独立し、Nodeとワーカーでも読む
import{makeCourse,trackField,at,DS}from'../track.js';import{n2,fbm2,ridge2}from'../../noise.js';import{smooth,lerp,sat,clamp}from'../../math.js';import{SITE,SZ}from'./plan.js';
// [長さm, 曲がり角度(右+), 終わりの高さ, 半幅w, 床までの余裕c, 壁の傾き, 種別]  種別 0=平原 1=採掘場(段々の縁) 2=射出レール 3=永久影の谷 4=基地外縁
const SEG=[
 [1500,0,58,120,34,.10,0],[1100,24,62,100,33,.14,0],[900,-18,70,84,34,.22,0],
 [700,-26,96,66,34,.55,1],[900,48,120,62,36,.62,1],[900,-62,92,64,38,.60,1],[900,30,66,70,34,.55,1],[500,0,60,90,32,.30,1],
 [700,-10,58,120,32,.08,2],[3000,0,58,120,32,.06,2],[700,12,62,100,33,.12,2],
 [700,40,70,72,36,.95,3],[900,-44,62,60,40,1.55,3],[900,38,58,58,40,1.70,3],[900,-30,60,60,40,1.55,3],[700,14,70,72,38,1.0,3],
 [900,-24,74,96,34,.18,4],[1000,46,66,92,33,.18,4],[1100,-34,64,96,33,.16,4],[900,10,78,90,34,.24,4],
 [700,0,92,70,36,.50,4],[500,0,70,80,38,.40,4]];
export const RY=48,FLOOR=6,AR=290,AD=600,LX=-60; // 円形戦の飛ぶ高さと、火口の底の高さ。中心は終点の先(fight.js の K と同じ値)
// 種別ごとの縁の高さ [左,右]
const CAP=[[26,30],[44,236],[12,12],[300,240],[44,52]];
let CC=null;
export function course(){if(CC)return CC;const C=CC=makeCourse(SEG,58),m=C.main,N=m.N,L=new Float32Array(N),R=new Float32Array(N);for(let i=0;i<N;i++){L[i]=CAP[m.t[i]][0];R[i]=CAP[m.t[i]][1]}
 const blur=(A,r)=>{for(let p=0;p<2;p++){const o=A.slice();let s=0;for(let j=-r;j<=r;j++)s+=o[clamp(j,0,N-1)];for(let j=0;j<N;j++){A[j]=s/(2*r+1);s+=o[Math.min(N-1,j+r+1)]-o[Math.max(0,j-r)]}}};const T=Float32Array.from(m.t,t=>t===1?1:0),V=Float32Array.from(m.t,t=>t===3?1:0);blur(L,30);blur(R,30);blur(T,40);blur(V,34);m.cl=L;m.cr=R;m.tr=T;m.va=V; // tr=段々の強さ(境目で急に変わらない)
 const e=at(m,C.L-1);C.AC=[e.x+e.hx*AD-e.hz*LX,FLOOR,e.z+e.hz*AD+e.hx*LX];
 // 火口の円周も細かい地形で作るための2本目の線(飛ぶ道ではない)
 const n=Math.ceil(2*Math.PI*AR/DS),A=()=>new Float32Array(n),l={N:n,x:A(),y:A(),z:A(),hx:A(),hz:A(),w:A(),c:A(),sl:A(),t:new Uint8Array(n),k:A(),s0:C.L-1,s1:C.L+800,L:(n-1)*DS,main:false};
 for(let i=0;i<n;i++){const a=i/n*6.28319;l.x[i]=C.AC[0]+Math.cos(a)*AR;l.z[i]=C.AC[2]+Math.sin(a)*AR;l.y[i]=RY;l.hx[i]=-Math.sin(a);l.hz[i]=Math.cos(a);l.w[i]=200;l.c[i]=RY-FLOOR}C.lines.push(l);return C}
const hs=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
// クレーター: ます目ごとに1つ。底は丸く、縁が盛り上がり、外へなだらかに下がる。返り値=[くぼみ(負), 盛り上がり(正)]
const O=[0,0];
export function crater(x,z,S,k,p,o=O){let dn=0,up=0;const a=Math.floor(x/S),b=Math.floor(z/S);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const A=a+i,B=b+j,h=hs(A,B,k);if(h>p)continue;const r=S*(.13+.30*Math.pow(hs(A,B,k+1),2.2)),u=(A+.5+(hs(A,B,k+2)-.5)*.7)*S-x,v=(B+.5+(hs(A,B,k+3)-.5)*.7)*S-z,d=Math.sqrt(u*u+v*v)/r;if(d>2.1)continue;const D=r*.30*(1-.45*hs(A,B,k+4));
  if(d<1)dn-=D*(1-d*d*(1.6-.6*d*d));const q=d<1?smooth(.62,1,d):Math.pow(sat((2.1-d)/1.1),2.6);up+=D*.26*q}o[0]=dn;o[1]=up;return o}
// 航路の両わきの山なみ。[道のり, 左右m, すその半径, 高さ]。日は左から低く差すので、左の山は影が航路へ届かない高さにとどめる(谷だけは、わざと影で埋める)
export function peaks(m){const A=[],q=(i,k)=>hs(i,k,977),add=(s,l,R,H)=>{const o=at(m,clamp(s,0,m.L-1)),x=s<0?s:s>m.L-1?s-m.L+1:0;A.push([o.x+o.hx*x-o.hz*l,o.z+o.hz*x+o.hx*l,R,H])},run=(a,b,st,l,dl,R,H,k)=>{for(let s=a,i=0;s<b;s+=st,i++)add(s+(q(i,k)-.5)*st*.6,l+(q(i,k+1)-.5)*dl,R*(.8+.4*q(i,k+2)),H*(.62+.62*q(i,k+3)))};
 run(-900,3700,560,900,300,640,400,1);run(-400,3700,900,-1180,240,560,230,5);run(3600,7300,620,900,260,600,380,9);run(3800,7300,900,-1200,200,560,250,13);
 run(7500,11600,560,860,240,660,500,17);run(7600,11500,820,-1250,240,600,270,21);
 run(11750,15850,250,-400,110,330,400,25);run(11750,15850,250,390,110,320,310,29);run(11700,15900,520,-820,160,520,520,33);run(11700,15900,520,820,160,520,470,37);
 run(16100,19800,560,840,220,640,470,41);run(16200,19700,820,-1180,200,560,250,45);return A}
// 遠くの高地: 丸くなだらかな山
const massif=(x,z,d)=>{const f=fbm2(x/3400+7.7,z/3400+1.3,4);return smooth(700,3600,d)*(Math.max(0,f+.10)*2300+90*fbm2(x/600,z/600,3))};
const c1=[0,0],c2=[0,0],c3=[0,0],c4=[0,0];
export function field(C){const m=C.main,F=trackField(C,{reach:1250,g:()=>1,floor:-140,farD:9000,extra:null}),near=F.nearest,AC=C.AC;delete F.extra;
 // 航路から遠い所の距離。共通の「近い線」は約1.6km先で無限大になり、そこに崖が立つので、粗い折れ線で測り直す
 const PX=[];for(let i=0;i<m.N;i+=48)PX.push([m.x[i],m.z[i]]);PX.push([m.x[m.N-1],m.z[m.N-1]]);const away=(x,z)=>{let b=1e12;for(let i=1;i<PX.length;i++){const p=PX[i-1],q=PX[i],u=q[0]-p[0],v=q[1]-p[1],k=sat(((x-p[0])*u+(z-p[1])*v)/(u*u+v*v||1)),a=x-p[0]-u*k,c=z-p[1]-v*k,D=a*a+c*c;if(D<b)b=D}return Math.max(1300,Math.sqrt(b))};
 // 山: すそはゆるく、上は丸い。尾根と沢で崩し、重なりはなめらかにつなぐ
 const PG=new Map(),GS=512;m.L=C.L;for(const p of peaks(m))for(let a=Math.floor((p[0]-p[2]*1.3)/GS);a<=(p[0]+p[2]*1.3)/GS;a++)for(let b=Math.floor((p[1]-p[2]*1.3)/GS);b<=(p[1]+p[2]*1.3)/GS;b++){const K=a*4096+b;(PG.get(K)||PG.set(K,[]).get(K)).push(p)}
 const range=(x,z)=>{const L=PG.get(Math.floor(x/GS)*4096+Math.floor(z/GS));if(!L)return 0;let S=0;const wx=n2(x/260+4.1,z/260)*.20+n2(x/95,z/95+9.2)*.07;for(const p of L){const u=Math.hypot(x-p[0],z-p[1])/p[2]*(1+wx);if(u<1){const h=p[3]*Math.pow(1-u*u*(3-2*u),1.12);S+=h*h*h}}if(S<=0)return 0;const h=Math.cbrt(S);return h*(.74+.46*ridge2(x/520+2.2,z/520,4))+Math.min(1,h/90)*(n2(x/64,z/64)*7+n2(x/23,z/23)*2)};
 // 谷の建物を置く場所は、壁を切り開いて平らにする。[x,z,半径,高さ]
 const PD=new Map();for(const[s,l,k,,z=1]of SITE){if(s<11800||s>15850||k==='flood'||k==='rack'||k==='tube'||k==='portal')continue;const i=clamp(s/DS,0,m.N-1)|0,o=at(m,s),R=SZ[k][0]*z*.92+4,p=[o.x-o.hz*l,o.z+o.hx*l,R,m.y[i]-m.c[i]+(Math.abs(l)>104?50:1.5)];for(let a=Math.floor((p[0]-R-26)/128);a<=(p[0]+R+26)/128;a++)for(let b=Math.floor((p[1]-R-26)/128);b<=(p[1]+R+26)/128;b++){const K=a*4096+b;(PD.get(K)||PD.set(K,[]).get(K)).push(p)}}
 const pads=(x,z,h)=>{const L=PD.get(Math.floor(x/128)*4096+Math.floor(z/128));if(L)for(const p of L){const d=Math.hypot(x-p[0],z-p[1]);if(d<p[2]+22)h=lerp(p[3]+n2(x/9,z/9)*.4,h,smooth(p[2],p[2]+(h>p[3]?13:22),d))}return h};
 // その柱の地表の高さ
 function H(x,z,o){const d=o.d,e=Math.max(0,Math.abs(o.lat)-o.w),on=d<1200,w=on?1-smooth(o.w+60,o.w+520,d):0,ax=x-AC[0],az=z-AC[2],ra=Math.hypot(ax,az);
  crater(x,z,900,11,.55,c1);crater(x,z,330,23,.6,c2);crater(x,z,120,37,.62,c3);crater(x,z,46,51,.55,c4);
  const roll=n2(x/210,z/210)*9+n2(x/73,z/73)*3.2+n2(x/27,z/27)*.8;
  // 自然の地表
  let far=c1[0]+c1[1]*1.6+c2[0]+c2[1]+c3[0]+c3[1]+c4[0]*.8+c4[1]+roll*1.5+22;if(d>600)far+=massif(x,z,d<1300?d:away(x,z));const iv=clamp(o.s/DS||0,0,m.N-1)|0,va=on?m.va[iv]:0;far+=range(x,z)*(d<1200?smooth(o.w+lerp(90,6,va),o.w+lerp(420,190,va),d):1);
  // 航路が高い所を通る区間は、周りの地面ごと持ち上げ、遠くへ行くほど元へ戻す
  if(d<1300)far+=Math.max(0,o.y-o.c-22)*(1-smooth(480,1280,d));let h=far;
  if(w>0){const i=clamp(o.s/DS,0,m.N-1)|0,cap=(o.lat<0?m.cl:m.cr)[i],ty=o.t,fl=o.y-o.c;
   // 縁: 内側はゆるく始まり、途中で急になり、上で丸く収まる。採掘場は段々に削られている
   let e1=e;if(va>.01&&e>0)e1=Math.max(0,e+(n2(x/105,z/105)*30+n2(x/41,z/41)*11)*va*smooth(0,46,e));let r=o.sl*e1,q=cap*(1-Math.exp(-r*1.25/cap));if(m.tr[i]>.01){/* 段の壁は、掘削機の輪がえぐった弧の連なり。ところどころ崩れて、扇形の土が段に広がる */const st=27,k=q/st+n2(x/240,z/240)*.35*smooth(4,30,q),b=Math.floor(k),f=k-b,sg=o.lat<0?7:0,sc=Math.abs(Math.sin(3.1416*(o.s/52+hs(b,sg,71)*7))),u=o.s/88+hs(b,sg,73)*5,c=Math.floor(u),fan=hs(c,b+sg,79)<.62?Math.max(0,1-Math.abs(u-c-.3-.4*hs(c,b+sg,81))*88/(15+13*hs(c,b+sg,83))):0,a0=.38+.33*sc;q=lerp(q,Math.max(0,(b+smooth(Math.max(.02,a0-.62*fan),a0+.24,f)-(k-q/st))*st),.95*m.tr[i])}
   if(va>.01){/* 谷の壁は、縦の割れ目で切れた岩の角柱。柱ごとに出入りが違う */const k=q/44+n2(x/130,z/130)*.55,b=Math.floor(k),f=k-b,sg=o.lat<0?5:0,jt=(S,n)=>{const u=o.s/S+hs(b,sg,n)*9+n2(x/60,z/60)*.25,c=Math.floor(u);return lerp(hs(c,b+sg,n+1),hs(c+1,b+sg,n+1),smooth(.84,1,u-c))},j=.65*jt(47,91)+.35*jt(17,95),a0=.06+.56*j;q=lerp(q,Math.max(0,(b+smooth(a0,a0+.34,f)-(k-q/44))*44),.80*va*smooth(4,30,q))}
   const edge=smooth(0,90,e),gr=ty===2||ty===4?.35:1,near_=Math.min(3.5,c3[1]*.35+c4[1]*.5)+(c3[0]*.55+c4[0]*.8)*gr+roll*(.28+.5*edge)*gr+(c2[0]*.25+c2[1]*.12)*gr;
   h=lerp(far,fl+q+near_+edge*(c2[0]*.6+c2[1]*.7)*(1-.75*va),w);if(va>.01)h=pads(x,z,h)}
  // 最後の火口: 平らな底、段のある縁、航路の入口だけ切れ込み
  if(ra<1500){/* 縁は、崩れ落ちた段が不ぞろいに重なる。半径そのものをゆがめ、同じ間隔の筋を作らない */const aw=ra+n2(x/310+3.1,z/310)*58+n2(x/118,z/118+7.7)*22,q0=smooth(505,800,aw),k3=q0*3.2,kf=k3-Math.floor(k3),q1=(Math.floor(k3)+smooth(.10,.92,kf))/3.2,rim=(205+175*smooth(-.30,.55,az/Math.max(ra,1))+n2(x/420,z/420)*46)*lerp(q0,Math.min(1,q1),.55)*(1-smooth(880,1480,ra)*.75),st=rim+(n2(x/90,z/90)*7+(c3[0]+c3[1])*.7)*smooth(480,620,ra),bowl=FLOOR+st+(c3[0]*.35+c4[0]*.6+roll*.22)*(1-.4*smooth(170,60,ra))+7*smooth(150,70,ra),k=1-smooth(900,1480,ra),notch=on&&o.s<C.L-4?1-smooth(o.w-8,o.w+92,Math.abs(o.lat)):0;h=lerp(h,lerp(bowl,Math.min(bowl,h),notch),k)}
  return h}
 // 高さは4mのます目で覚えておき、間は直線でつなぐ(当たり判定が同じ場所を何度も聞くため。地形の細かい方の形と同じ間隔)
 const TL=new Map(),TS=64,oo={};const node=(i,k)=>{const a=i>>6,b=k>>6,K=a*65536+b;let t=TL.get(K);if(!t)TL.set(K,t=new Float32Array(TS*TS).fill(NaN));const q=(k&63)*TS+(i&63),v=t[q];if(v===v)return v;const x=i*4,z=k*4;return t[q]=H(x,z,near(0,x,z,oo))};
 F.height=(x,z)=>{const u=x/4,v=z/4,i=Math.floor(u),k=Math.floor(v),a=u-i,b=v-k;if(!a&&!b)return node(i,k);const p=node(i,k),q=node(i+1,k),r=node(i,k+1),s=node(i+1,k+1);return(p*(1-a)+q*a)*(1-b)+(r*(1-a)+s*a)*b};
 F.column=(x,z,c)=>{c.x=x;c.z=z;c.H=F.height(x,z);c.d=c.L[0].d=100;c.L[0].s=0;return c};
 F.density=(x,y,z,c)=>(y-c.H)*.74;F.top=(x,z,c)=>{const o=near(0,x,z,oo),d=Math.min(9000,o.d<1300?o.d:away(x,z));return H(x,z,o)-d*d/3.5e6};F.span=c=>[c.H-14,c.H+14];F.AC=AC;return F}
export{at,DS};
