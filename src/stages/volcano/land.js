// 火山の航路と地形。溶岩の高さ・幅・流れもここで決め、絵(lava.js)と遊び(vent.js)が同じ値を読む。描画から独立し、Nodeとワーカーでも読む
// 高さは「溶岩の面から何mか」(h)で書く。溶岩の面 = 飛ぶ線の高さ y − 余裕 c
import{makeCourse,trackField,at,DS}from'../track.js';import{n2,n3,fbm2,ridge2}from'../../noise.js';import{lerp,sat,smooth,clamp,rng}from'../../math.js';
// [長さ, 曲がり, 終わりの高さ, 半幅, 溶岩までの余裕, -, 区間]
const SEG=[
 [1300,0,70,150,44,0,0],[1300,22,86,130,44,0,0],
 [900,-38,98,72,45,0,1],[1000,52,110,60,45,0,1],[1000,-48,124,68,46,0,1],[900,30,136,66,47,0,1],
 [700,20,158,130,69,0,2],[900,-30,190,100,100,0,2],[500,-10,214,84,123,0,2],
 [800,34,252,50,41,0,3],[800,-20,318,54,42,0,3],
 [700,0,343,150,43,0,4],[1400,-36,346,240,46,0,4],[1400,40,348,260,48,0,4],[1300,-14,350,220,50,0,4],
 [900,20,426,82,44,0,5],[1000,-44,592,62,42,0,5],[1000,50,782,60,42,0,5],[900,-34,950,64,44,0,5],
 [900,24,1070,46,40,0,6],[900,-30,1172,44,42,0,6],[500,0,1230,66,46,0,6]];
export const NAMES=['黒い原','溶岩の川','滝の裏','溶岩洞','溶岩湖','灰の谷','火口への裂け目'];
const NZ=NAMES.length,cum=[0];for(const s of SEG)cum.push(cum.at(-1)+s[0]);
export const Z0=Array.from({length:NZ},(_,z)=>cum[SEG.findIndex(s=>s[6]===z)]).concat(cum.at(-1)); // 区間の始まり(最後は終点)
export const RL=1184,RY=1232,AR=290,AD=600,CR=352; // 火口: 溶岩の高さ・飛ぶ輪の高さと半径・終点から中心まで・溶岩の池の半径
export const FALL={a:7130,b:8120,u:62,gate:[[7190,0],[7690,12]]}; // 溶岩の幕: 始まり・終わり・航路からの横の距離・幕が航路を横切る所[道のり,切れ目の横位置]
export const zone=s=>{let z=0;while(z<NZ-1&&s>=Z0[z+1])z++;return z};
let CC=null;
export function course(){if(CC)return CC;const C=CC=makeCourse(SEG,62),e=at(C.main,C.L-1),A=[e.x+e.hx*AD,RL,e.z+e.hz*AD],N=64,o={N,x:[],z:[],L:2000,s0:C.L,s1:C.L+1,main:false};
 for(const r of[300,430])for(let i=0;i<N;i++){const a=i/N*6.2832;o.x.push(A[0]+Math.cos(a)*r);o.z.push(A[2]+Math.sin(a)*r)}o.N=N*2;C.lines.push(o);C.AC=A;return C}
// ---- 溶岩 ----
export const lavaOn=s=>{const z=zone(s);return z===5?false:true};
// 溶岩が見える半幅(岸の外まで含む。岸そのものは地形が決める)
export const MOUTH=u=>70*smooth(10,250,u); // 終点からu m先の、谷の広がり
const LW=[96,140,330,74,900,0,74];export const lavaW=s=>LW[zone(s)];
export const SPEED=[5,8.5,3,12,1.6,0,15]; // 流れる速さ m/s
export const wind=s=>18*Math.sin(s/390+.6)+9*Math.sin(s/171); // 黒い原の溶岩の川の蛇行
const hs=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
// ---- 六角の柱の束。崖と塔は「高さの違う六角柱が並んだ物」として作り、面と段の角を格子の粗さに負けずに出す ----
const RH=12,RV=RH*.866025;
function hexes(x,z,c){const r0=Math.round(z/RV),Q=c.Q;let a=0,b=0,e=0,da=1e9,db=1e9,de=1e9;for(let j=0;j<3;j++){const r=r0+j-1,o=(r&1)*.5,q0=Math.floor(x/RH-o),cz=r*RV,dz=(cz-z)*(cz-z);for(let i=0;i<2;i++){const cx=(q0+i+o)*RH,d=(cx-x)*(cx-x)+dz,k=j*2+i,q=c.H6[k];q.x=cx;q.z=cz;q.i=Math.round((q0+i+o)*2);q.r=r;if(d<da){e=b;de=db;b=a;db=da;a=k;da=d}else if(d<db){e=b;de=db;b=k;db=d}else if(d<de){e=k;de=d}}}Q[0]=c.H6[a];Q[1]=c.H6[b];Q[2]=c.H6[e];c.e1=(db-da)/(2*RH);c.e2=(de-da)/(2*RH)}
// 柱の高さ3つから、空き(正)と岩(負)のおおよその距離
const prism=(h,A,B,C,e1,e2)=>h<A?-Math.min(A-h,h>B?e1:60,h>C?e2:60):Math.min(h-A,h<B?e1:60,h<C?e2:60);
// 地層: 厚さthの硬い層が張り出し、下の軟らかい層がえぐれる。層ごとに塊が欠けている。正=奥へ下がる
function strata(h,a,sd,th){const q=h/th,i=Math.floor(q),f=q-i,L=16+17*hs(i,sd,3),b=a/L+hs(i,sd,4)*9,bi=Math.floor(b),bf=b-bi,v=k=>{const r=hs(k,i,sd);return r<.24?8.5:(r-.6)*7};return lerp(5,-3.6,smooth(0,.52,f))+8.6*smooth(.90,1,f)+lerp(v(bi),v(bi+1),smooth(.40,.60,bf))}
const pw=(T,x)=>{let i=1;while(i<T.length-1&&x>T[i][0])i++;const a=T[i-1],b=T[i],t=sat((x-a[0])/(b[0]-a[0]));return lerp(a[1],b[1],t*t*(3-2*t))};
// 火口からの距離 → 山の地表の高さ。台地の崖(18.9km)、溶岩湖の台地、火口への登り、外輪
const PROF=[[0,1322],[430,1322],[620,1306],[1100,1262],[3000,1075],[5000,720],[6900,455],[9200,432],[11600,436],[13300,352],[15400,300],[18450,246],[19050,74],[21700,26],[27000,-30]];
// 寄生火山 [前後s, 左右, 半径, 高さ]。遠景の形と、行き先までの目印になる
const CONES=[[2300,1500,620,300],[4600,-1700,700,360],[9400,1500,560,260],[12100,-1650,760,420],[13600,1750,600,330],[16500,-1500,640,420]];
export function field(C){const m=C.main,A=C.AC,E=C.L-1,EX=E+300,e1=at(m,E),CN=CONES.map(([s,l,r,h])=>{const a=at(m,s);return[a.x-a.hz*l,a.z+a.hx*l,r,h]});
 // 地表の自然な高さ
 function nat(x,z,near){const dx=x-A[0],dz=z-A[2],r=Math.hypot(dx,dz);let h=pw(PROF,r*(1+.05*n2(x/2600,z/2600)));
  const an=Math.atan2(dz,dx),bk=Math.exp(-(((dx-1500)/620)**2)-(dz/900)**2);h+=bk*430*(1+.35*n2(x/300,z/300));h+=Math.exp(-(((r-450)/170)**2))*(66*n2(an*3.1+2,4.4)+46*Math.abs(n2(an*8.3,1.7))-10+20*n2(an*23,8.1)); // 火口の奥にそびえる外輪の峰
  const sl=smooth(6800,5200,r)*smooth(420,1200,r);if(sl>0)h-=sl*(Math.abs(n2(an*16,r/1500))*90+Math.abs(n2(an*41+3,r/700))*34);
  if(r>17800)h=lerp(h,30+n2(x/500,z/500)*10,smooth(18600,19300,r)*.4);h+=fbm2(x/900,z/900,3)*lerp(70,16,smooth(18400,19200,r));
  for(const q of CN){const d=Math.hypot(x-q[0],z-q[1])/q[2];if(d<1.25){const k=d<.16?1-.9*(1-d/.16)*.35:Math.pow(sat((1.2-d)/1.04),1.35);h+=q[3]*k*(1+.12*n2(x/60,z/60))}}
  // 外海へ落ちる
  return h}
 // ---- 道に立つ柱と橋(玄武岩) ----
 const P=[],put=(s,l,r,top,k=0)=>{const a=at(m,s);let x=a.x-a.hz*l,z=a.z+a.hx*l;if(!k){const r0=Math.round(z/RV),o=(r0&1)*.5;x=(Math.round(x/RH-o)+o)*RH;z=r0*RV}P.push({s,l,x,z,y:a.y-a.c,hx:a.hx,hz:a.hz,r:k?k*.55:r,top,k,T:r,e:Math.sign(l)})},R=rng(7331);
 for(const[s,l,r,t]of[[3260,-34,9,66],[3880,30,10,84],[4480,-26,8,58],[4720,34,11,96],[5420,24,9,70],[5900,-33,10,88]])put(s,l,r,t);
 // 黒い原の玄武岩の塔。谷へ入る前の、最初の大きな形
 for(const[s,l,r,t]of[[430,-92,15,74],[800,104,19,100],[1190,-112,21,124],[1500,86,12,60],[1700,-80,13,70],[2080,122,22,128],[2330,-96,16,92],[620,-210,30,150],[900,-330,38,190],[1420,-240,28,120],[1750,-360,44,210],[1040,260,34,160],[1640,300,40,180]])put(s,l+wind(s)*.6,r,t);
 // 溶岩湖の石の帆と島
 // 帆: 溶岩から斜めに突き出た薄い岩の板。黒い原の塔とは違う、傾いた三角の並びにする
 for(let i=0,s=10480;s<14640;s+=205,i++){const e=i%2?1:-1,j=R();put(s+R()*60,e*(92+j*52),9+R()*6,70+R()*95,90+R()*70);if(R()<.75)put(s+90+R()*60,-e*(190+R()*130),13+R()*9,80+R()*120,130+R()*110)}
 for(const[s,l,r,t]of[[11240,-20,9,74],[12060,22,10,86],[12900,-24,10,80],[13840,20,9,92]])put(s,l,r,t);
 // 橋: 川の両岸をつなぐ天然の橋 [s, 穴の幅, 穴の高さ(溶岩から), 厚み, 上端]
 const B=[[1880,104,96,24,134],[3560,58,82,20,118],[5140,54,86,26,126],[11640,96,98,22,132]].map(([s,a,b,T,top])=>{const q=at(m,s);return{x:q.x,z:q.z,y:q.y-q.c,hx:q.hx,hz:q.hz,a,b,T,top,s}});
 const SKY=[[8960,24],[9420,30],[9840,26]].map(([s,r])=>{const a=at(m,s);return[a.x,a.z,r,s]}); // 溶岩洞の天井の穴
 const HC=64,HM=new Map(),no=[];for(const p of P){const q=p.k?p.k*.62+p.top*.35+30:p.r*2+40;for(let a=Math.floor((p.x-q)/HC);a<=(p.x+q)/HC;a++)for(let b=Math.floor((p.z-q)/HC);b<=(p.z+q)/HC;b++){const k=a*8192+b;(HM.get(k)||HM.set(k,[]).get(k)).push(p)}}
 // ---- 区間ごとの断面。正=空き(おおよその距離m)。u=横 h=溶岩からの高さ n=|u| un=六角の束の中心での横 ----
 // 段々の柱状節理: 下の柱の列・乱れた節理の張り出し・棚・上の柱の列
 const tier=(h,e)=>h<10?(10-h)*-1.15:h<62?.05*(h-10):h<88?2.6-6.5*smooth(62,74,h)+3*smooth(80,88,h):h<94?-.9+(h-88)*3:17+e*7+(h<142?(h-94)*.06:h<150?3+(h-142)*2.6:24+(h-150)*.16);
 const SEC=[
  (o,h,c)=>{const u=o.lat-wind(o.s),n=Math.abs(u),wl=54+c.a*22,k=n-wl;const H=k<0?-8+7*smooth(-9,0,k):-1+7*smooth(0,10,k)-3.5*smooth(16,40,k)+c.f*.55*smooth(14,60,k)+Math.max(0,c.b)*17*smooth(40,130,k)+.03*Math.max(0,k-70);return(h-H)*.86},
  (o,h,c)=>{const k=Math.abs(o.lat)-o.w-c.bay,tal=lerp(-14,13+22*Math.max(0,n2(o.s/41+(o.lat>0?5:0),6.1)),smooth(-15,9,k))+c.f*1.3;return smin(smin(prism(h,c.T0,c.T1,c.T2,c.e1,c.e2),(h+8)*.9,3),(h-tal)*.75,5)},
  (o,h,c)=>{const u=o.lat,s=o.s,n=Math.abs(u);// 大きな半円の崖。左は岩の壁、右は広い池。奥は庇(ひさし)の下
   const k=smooth(6500,6900,s),wl=lerp(72,54,smooth(6900,7200,s))+c.a*8+(c.e-.5)*4,wr=lerp(76,250,k)*lerp(1,.62,smooth(8060,8420,s))+c.a*14;const U=u<0?wl-Math.abs(c.un)-c.rn*5:wr-Math.abs(c.un)-c.rn*6;const hh=h>96?(h-96)*.12:0;let g=smin(U+(u>0?tier(h,c.e)*.6:hh*0),(h+8)*.9,12);
   if(s>FALL.a-40){const y0=o.c+64+c.f*.8+c.rn*5+4*Math.sin(u*.06),ed=FALL.u+3+c.a*5,edge=u<ed?0:(u-ed);const roof=y0-h;/* 庇: 上は岩、縁より外は空 */const r=edge>0?Math.max(roof,edge*.9):roof;const f=smooth(FALL.a-40,FALL.a+30,s);g=Math.min(g,lerp(Math.max(r,40*(1-f)),r,f))}return g},
  (o,h,c)=>{const v=h-o.c,w=o.w*(1+.10*Math.sin(o.s/63))+c.a*5,b=v>0?40+c.b*7:o.c+7,a=Math.hypot(o.lat/w,v/b);const rib=1.6*Math.sin(o.s/8.5+c.a*3)*sat(v/20),bench=h<14&&h>0?(Math.abs(o.lat)-(w-15)>0?-1:1)*0:0;let g=smin((1-a)*Math.min(w,b)-rib,h+8,10);
   for(let i=0;i<SKY.length;i++){const q=SKY[i],d=Math.hypot(c.x-q[0],c.z-q[1]);if(d<q[2]+40&&v>0)g=smax(g,q[2]+c.a*7+v*.05-d,9)}return g},
  (o,h,c)=>{const n=Math.abs(o.lat),W=o.w+80+c.a*60+c.b*50,k=n-W,b=k<0?0:Math.min(130+c.b*60,k*.62+9*smooth(0,20,k))+(9*n2(o.s/83,n/70)+5*n2(o.s/31+4,n/40))*smooth(0,60,k),q=Math.max(0,b)/19,i=Math.floor(q),f=q-i;return(h-(-8+19*(i+.30*f+.70*smooth(.62,.90,f))-(b<=0?0:c.f*.25)))*.8},
  (o,h,c)=>{const u=o.lat+10*Math.sin(o.s/210),n=Math.abs(u),k=Math.max(0,n-o.w*.55);const g=Math.abs(n2(o.s/58+(u>0?9:0),n/260+(u>0?4:0)))*2.2,g2=Math.abs(n2(o.s/23+(u>0?3:7),n/120));let H=2+c.f*.35+.0045*k*k*(1-smooth(60,140,k))+smooth(60,140,k)*(16+(k-60)*.92)-smooth(10,90,k)*(g*30+g2*11);const q=(H+c.b*16)/27,f=q-Math.floor(q);H+=smooth(26,70,k)*(.35+.65*smooth(-.2,.3,c.b))*27*(smooth(.52,.80,f)-f)*.85;return(h-Math.min(H,240))*.72},
  (o,h,c)=>{const sd=o.lat>0?3:5,n=Math.abs(o.lat+12*Math.sin(h/52+o.s/160)),W=o.w+10+c.a*5+c.bay*.4+strata(h+8+c.f*.4+7*Math.sin(o.s/310),o.s,sd,17)-12*smooth(74,130,h)+(h>150?(h-150)*.35:0),tal=lerp(-14,10+20*Math.max(0,n2(o.s/37+sd,2.2)),smooth(-14,8,n-o.w-3));return smin(smin(W-n,(h+8)*.9,5),(h-tal)*.75,5)}];
 const BW=[70,60,90,70,110,90,90];
 function sec(o,y,c){const s=o.s,h=y-(o.y-o.c),z=zone(s),f=SEC[z](o,h,c),W=BW[z];if(z<NZ-1&&s>Z0[z+1]-W)return lerp(f,SEC[z+1](o,h,c),.5*smooth(Z0[z+1]-W,Z0[z+1],s));if(z>0&&s<Z0[z]+W)return lerp(SEC[z-1](o,h,c),f,.5+.5*smooth(Z0[z],Z0[z]+W,s));return f}
 // 火口: 溶岩の池・段のある壁・外輪。中央に低い岩の栓
 function crater(x,y,z,c){const D=c.D,a=c.A,h=y-RL,w=CR+c.a*7+52*Math.max(0,n2(a*2.4+5,1.3)+.1)+13*Math.abs(n2(a*17,h/210))+(h>0?strata(h+c.f*.4,a*430,9,21)*1.25+h*.16:0);let g=smin(w-D,(h+9)*.9,10);const co=30+c.rn*6-h*.34+c.a*6;if(h<30)g=Math.min(g,Math.max(D-co,(h-(17-c.rn*9))*.9));return g}
 function g(o,y,c){const s=o.s,on=o.d<460&&s<EX;let q=-1e3;const sky=(y-c.N)*.8;
  if(on)q=sec(o,y,c);
  if(c.D<900){const k=crater(c.x,y,c.z,c);q=on?Math.max(q,k):k}
  if(!(on&&zone(s)===2&&s>FALL.a-60&&o.lat<FALL.u+20)||sky>0)q=smax(q,sky,8);
  for(let i=0;i<c.P.length;i++){const p=c.P[i],h=y-p.y,dx=c.x-p.x,dz=c.z-p.z;if(!p.k){const d=Math.hypot(dx,dz);if(d>p.r+34||h>p.top+30)continue;/* 根元に崩れて積もった岩 */q=smin(q,(h-(15+c.f*1.6)*(1-d/(p.r+17))-c.f*.5+1)*.7,4);continue}
   const u=dx*p.hx+dz*p.hz,v=(-dx*p.hz+dz*p.hx)*p.e;if(Math.abs(u)>p.k*.62+20||Math.abs(v)>p.top*.5+50||h>p.top+20)continue;/* 帆: 前は切り立ち、後ろへ低くなる。外側へ傾く */const U=(u+p.k*.5)/p.k,H=p.top*Math.min(1,.15+U*4.2)*Math.pow(sat(1.04-U),.62),w=v-h*.30-4*Math.sin(u/31+p.s),fo=h<14?(14-h)*.55:0;/* 3枚の板が重なって割れている。端は段に欠ける */for(let j=-1;j<=1;j++){const uj=u+j*8,bk=Math.floor(uj/13),hj=H*(1-.30*Math.abs(j)*(.55+.9*hs(p.s|0,j+4,2)))*(.74+.36*hs(bk,p.s|0,j+7)),tj=p.T*.56*(1.2-.6*sat(h/p.top))+fo+(hs(bk,p.s|0,j+3)-.5)*3.4;q=smin(q,Math.max((Math.abs(w-j*p.T*.95)-tj)*.9,(h-hj)*.62),1.5)}}
  if(c.Y0>-1e8||c.Y1>-1e8||c.Y2>-1e8){const k=prism(y,c.Y0,c.Y1,c.Y2,c.e1,c.e2);if(k<q)q=smin(q,k,1.5)}
  for(let i=0;i<B.length;i++){const b=B[i],x=c.x-b.x,z=c.z-b.z;if(x*x+z*z>62500)continue;const u=x*b.hx+z*b.hz,v=-x*b.hz+z*b.hx,h=y-b.y,e=(Math.hypot(v/b.a,Math.max(0,h)/b.b)-1)*b.a*.9;const d=Math.max(Math.abs(u+6*Math.sin(v*.05))-b.T*(.62+.5*Math.abs(v)/b.a)+c.rn*4,-e,h-b.top+c.rn*9+10*sat(Math.abs(v)/b.a),Math.abs(v)-b.a-60);q=smin(q,d,6)}
  // 岩の細かい凹凸。区間で性質を変える
  if(q<16&&q>-16){const x=c.x,z=c.z,T=c.T;if(T>0){let e=n3(x/21,y/26,z/21)*3.4*T;if(q<6&&q>-6)e+=n3(x/9,y/8,z/9)*1.5*T;q-=e*sat(1.2-Math.abs(q)/16)}}
  return q}
 const bayAt=(s,sd)=>{let b=Math.max(0,n2(s/250+sd*11.3,2.1)+.05)*88+Math.max(0,n2(s/78+sd*5.7,8.3))*26;for(const q of B)if(Math.abs(s-q.s)<90)b*=smooth(30,90,Math.abs(s-q.s));return b};
 // その六角柱の上端: 川の崖(溶岩からの高さ)
 function cliffT(q,o,c,top){const dx=q.x-c.x,dz=q.z-c.z,lat=o.lat-dx*o.hz+dz*o.hx,s=o.s+dx*o.hx+dz*o.hz,sd=lat>0?1:-1,e=hs(q.i,q.r,2),k=Math.abs(lat)-o.w-bayAt(s,sd)+(hs(q.i,q.r,5)-.62)*17;if(k<0)return-40;const st=smooth(-.30,.16,n2(s/150+sd*9.1,1.7));return Math.min(lerp(12+k*1.7,74+k*5.2,st)*(.52+.95*e),top+(hs(q.i,q.r,7)-.5)*30)}
 // 塔の柱の上端(絶対の高さ)。中心ほど高く、外の柱は折れて低い
 function towerT(q,c){let Y=-1e9;for(const p of c.P){if(p.k)continue;const d=Math.hypot(q.x-p.x,q.z-p.z);const r=Math.max(p.r,RH+.6);if(d>r)continue;const e=hs(q.i,q.r,2),u=d/r;Y=Math.max(Y,p.y+p.top*(d<1?1:(1-.55*u*u)*(.50+.55*e)))}return Y}
 // 裂け目は航路の終わりで止めず、広がりながら火口の壁を割って溶岩の池へ抜ける
 const mouth=(o,x,z)=>{if(!(o.d<980)||o.s<E-1)return 0;const u=(x-e1.x)*e1.hx+(z-e1.z)*e1.hz;if(u<=0)return 0;o.s=E+u;if(u<300){o.d=Math.abs(o.lat);o.w+=MOUTH(u)}return u};
 const col=(c,o)=>{const x=c.x,z=c.z,mu=mouth(o,x,z),s=o.s;c.a=n2(x/62,z/62);c.b=n2(x/150+3,z/150);c.f=n2(x/44,z/44)*6+n2(x/17,z/17)*2.4;
  const near=o.d<460,z_=zone(s);c.P=HM.get(Math.floor(x/HC)*8192+Math.floor(z/HC))||no;
  // 六角柱は、崖か塔に関わる所だけで求める
  const wall_=near&&s>Z0[1]-80&&s<Z0[2]+100;if(!wall_&&!c.P.length&&z_!==2){const a=Math.round(x/9),b=Math.round(z/9);c.hx0=x;c.hz0=z;c.rn=hs(a,b,1);c.e=hs(a,b,2)}else{hexes(x+3.2*n2(x/47,z/39),z+3.2*n2(z/43,x/51),c);const q=c.Q[0];c.hx0=q.x;c.hz0=q.z;c.rn=hs(q.i,q.r,1);c.e=hs(q.i,q.r,2)}c.un=near?o.lat-(c.hx0-x)*o.hz+(c.hz0-z)*o.hx:1e3;
  c.bay=near&&(wall_||z_===6)?bayAt(s,o.lat>0?1:-1):0;
  c.D=Math.hypot(x-A[0],z-A[2]);c.A=Math.atan2(z-A[2],x-A[0]);c.N=nat(x,z,near);
  if(wall_){const top=Math.max(c.N-(o.y-o.c),o.c+72+c.b*30);c.T0=cliffT(c.Q[0],o,c,top);c.T1=cliffT(c.Q[1],o,c,top);c.T2=cliffT(c.Q[2],o,c,top)}else c.T0=c.T1=c.T2=-40;
  if(near&&s<EX&&z_!==5){const k=o.d-(z_===4?420:260);if(z_!==0&&z_!==4)c.N=Math.max(c.N,-mu*1.1+o.y+[0,72,150,96,0,0,150][z_]+c.rn*8+c.b*30-Math.max(0,k)*.2)+(z_===1?17:0);if(z_===4||z_===0)c.N=1e4}
  c.Y0=c.Y1=c.Y2=-1e9;if(c.P.length){c.Y0=towerT(c.Q[0],c);c.Y1=towerT(c.Q[1],c);c.Y2=towerT(c.Q[2],c)}
  c.T=c.D<900&&s>=EX?.5:[.40,.24,.45,.5,.45,.30,.42][z_]};
 const span=c=>{const o=c.L[0];let a=1e9,b=-1e9;if(o.d<460){const z=zone(o.s),fl=o.y-o.c;a=fl-22;b=z===0?fl+46:z===4?fl+150:z===5?Math.min(c.N+20,fl+262):Math.max(c.N+22,fl+60);if(z===4&&c.P.length)b=fl+170}
  if(c.D<900){a=Math.min(a,RL-22);b=Math.max(b,Math.min(c.N+20,RL+330))}return[a,b]};
 // 遠景の地表の高さ
 function top(o,c){const x=c.x,z=c.z;let h=nat(x,z);const D=c.D;if(D<620){const w=D-CR-8;h=w<0?RL-9:Math.min(h,RL+w*1.9)}
  if(o.d<900&&o.s<EX){const s=o.s,z_=zone(s),fl=o.y-o.c,n=o.d;if(z_===4){const k=n-(o.w+80+c.a*60+c.b*50+n2(x/420,z/420)*150),H=k<0?fl-8:fl-8+Math.min(130+c.b*60,k*.55);h=lerp(H,h,smooth(520,900,n))}else if(z_===0){h=lerp(fl+3+Math.max(0,c.b)*17,h,smooth(320,900,n));if(Math.abs(o.lat-wind(s))<60)h=fl-8}
   else if(z_===5){const k=Math.max(0,n-o.w*.55),H=fl+2+.0045*k*k*(1-smooth(60,140,k))+smooth(60,140,k)*(16+(k-60)*.92)-smooth(10,90,k)*22;h=Math.min(h,H)}
   else if(z_===2){const W=o.lat<0?54:lerp(76,250,smooth(6500,6900,s));if(n<W&&!(s>FALL.a&&o.lat<FALL.u))h=fl-8}else if(z_===1||z_===6){if(n<o.w)h=fl-8;else if(n<o.w+34)h=Math.min(h,fl+96)}
   for(const p of c.P)if(Math.hypot(x-p.x,z-p.z)<(p.k?p.T*1.6:p.r))h=Math.max(h,p.y+p.top*.7)}
  return h}
 const F=trackField(C,{reach:980,g,span,top,farD:15000,low:-60,floor:-60,out:-1e3,col});
 // 火口の奥は航路の終点から980mより遠い。そのままでは全部が岩の塊になるので、火口の中だけは距離に関係なく形を計算する
 const cl=F.column,ds=F.density;F.column=(x,z,c)=>{cl(x,z,c);const o=c.L[0];c.far=0;if(!(o.d<980)&&Math.hypot(x-A[0],z-A[2])<1500){c.far=1;if(!(o.d<2e3))Object.assign(o,{d:2e3,lat:2e3,hx:1,hz:0,y:RY,c:RY-RL,w:60});o.s=E+1e3;col(c,o)}else if(!(o.d<980))c.D=1e9;return c};F.density=(x,y,z,c)=>c.far?g(c.L[0],y,c):ds(x,y,z,c);
 // 航路から遠い所は nearest が無限遠になるので、自然の地表だけを使う
 F.top=(x,z,c)=>{cl(x,z,c);if(!(c.L[0].d<980))col(c,Object.assign(c.L[0],{d:1e9,s:1e9,lat:1e9,hx:1,hz:0}));return top(c.L[0],c)};
 const nc=F.newCol;F.newCol=()=>{const c=nc();c.P=no;c.a=c.b=c.f=c.rn=c.e=c.bay=0;c.un=1e3;c.D=1e9;c.A=0;c.N=0;c.T=.5;c.hx0=c.hz0=0;c.e1=c.e2=0;c.T0=c.T1=c.T2=-40;c.Y0=c.Y1=c.Y2=-1e9;c.H6=Array.from({length:6},()=>({x:0,z:0,i:0,r:0}));c.Q=c.H6.slice(0,3);return c};
 F.pillars=P;F.bridges=B;F.sky=SKY;F.nat=nat;F.cones=CN;return F}
export{at,DS};
