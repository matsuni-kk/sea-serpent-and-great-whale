// 密林の航路・地形・木の置き場所。描画から独立し、Node とワーカーでも読む
// 下の森(朝の霧) → 綿毛の谷 → 倒れかかった巨木の洞を上へ → 台地の林冠 → 滝の裏 → 根の谷 → 根の広間(円の戦い)
import{makeCourse,trackField,at,DS}from'../track.js';import{n2,n3}from'../../noise.js';import{smooth,lerp,sat,clamp,rng}from'../../math.js';
export{at,DS};
export const AR=215,AD=520,RY=88,ARENA=330; // 円の戦い: 飛ぶ輪の半径・終点から中心まで・高さ・広間の半径
// [長さ, 曲がり(右+), 終わりの高さ, 半幅, 床までの余裕, -, 区間番号]
const SEG=[
 [1100,0,70,58,54,0,0],[1200,22,64,60,52,0,0],[1200,-12,74,58,54,0,0],
 [1300,40,88,120,64,0,1],[1200,22,80,130,62,0,1],[1100,-16,62,92,50,0,1],
 [420,0,60,44,38,0,2],[900,0,392,40,38,0,2],[240,0,402,60,46,0,2],
 [1200,-46,404,112,50,0,3],[1300,-50,394,120,52,0,3],[1200,10,410,112,54,0,3],
 [700,30,366,96,60,0,4],[900,38,214,56,60,0,4],[700,6,186,46,60,0,4],[600,10,112,60,54,0,4],
 [1200,24,64,56,48,0,5],[1200,-30,60,54,46,0,5],[1200,34,68,58,48,0,5]];
export const NAMES=['朝霧の森','綿毛の谷','巨木の洞','林冠','滝の裏','根の谷'];
const NZ=NAMES.length,cum=[0];for(const s of SEG)cum.push(cum.at(-1)+s[0]);
export const Z0=Array.from({length:NZ},(_,z)=>cum[SEG.findIndex(s=>s[6]===z)]).concat(cum.at(-1));
const[,B1,B2,B3,B4,B5,B6]=Z0;
export const HOL=[B2+90,B2+1330]; // 洞の入口と出口
export const FALL=[B4+1180,B4+1960]; // 滝の幕の始まりと終わり
export const zone=s=>{let z=0;while(z<NZ-1&&s>=Z0[z+1])z++;return z};
// 日の向き(太陽のある方)。航路の始まり(+x)から右へ34度、上へ37度。森では斜め前から差し、林冠では後ろへ回る
const AZ=34*Math.PI/180,EL=37*Math.PI/180;export const SUN=[Math.cos(EL)*Math.cos(AZ),Math.sin(EL),Math.cos(EL)*Math.sin(AZ)];
let CC=null;
export function course(){if(CC)return CC;const C=CC=makeCourse(SEG,66),m=C.main,e=at(m,C.L-1),c=C.AC=[e.x+e.hx*AD,RY,e.z+e.hz*AD];
 // lines[2]=毎コマの値(風・区域など)を共通のシェーダーへ渡す入れ物。renderer が8か所を読む
 C.lines[1]=C.main;const V=()=>new Float32Array(801);C.lines[2]={N:801,x:V().fill(c[0]),y:V(),z:V().fill(c[2]),L:1,s0:C.L,s1:C.L+1,main:false};
 const N=48,o={N,x:[],y:[],z:[],L:2000,s0:C.L,s1:C.L+1,main:false};for(let i=0;i<N;i++){const a=i/N*6.2832;o.x.push(c[0]+Math.cos(a)*230);o.y.push(RY);o.z.push(c[2]+Math.sin(a)*230)}C.lines.push(o);return C}
export const slot=i=>Math.round((.09+.82*i/7)*800);
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
const hs=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
// 台地の縁までの距離(正=台地の中)。入口の崖は航路を横切り、出口の崖は左前から斜めに寄ってきて、滝の所で航路の右の壁になる
const EDGE=[[B4-620,-2100],[B4+760,30],[B4+1000,46],[B4+2050,46],[B5+500,900],[B5+1100,2400]];
const edge=s=>{if(s<=EDGE[0][0])return EDGE[0][1];for(let i=1;i<EDGE.length;i++)if(s<EDGE[i][0]){const a=EDGE[i-1],b=EDGE[i],t=(s-a[0])/(b[0]-a[0]);return lerp(a[1],b[1],i===1?t:smooth(0,1,t))}return EDGE.at(-1)[1]};
export const SC=B2+800;
export function plateau(s,lat){const a=s-SC-46*n2(lat/170,3.3)-Math.abs(lat)*.10;const b=(lat-edge(s))*(s<B4+760?.55:s>B4+2050?.75:1);return Math.min(a,b)}
// 滝の上の岩の張り出し。0=なし 1=全部。航路の上へ、右の壁から幕の手前まで伸びる
export const lipK=s=>smooth(FALL[0]-110,FALL[0]+20,s)*(1-smooth(FALL[1]-10,FALL[1]+90,s)),LIPW=98;
// 節穴。[道のり, 角度(0=右 90=上), 半径]
export const HOLES=[[B2+470,152,13],[B2+600,64,11],[B2+720,128,15],[B2+850,38,12],[B2+960,110,17],[B2+1080,160,13],[B2+1150,72,15]];
export function field(C){const m=C.main,AC=C.AC,F=trackField(C,{reach:1250,g:()=>1,floor:-30,farD:5200,flora:false});const nearF=F.nearest;
 // 航路から遠い所は、粗い折れ線で道のりと横ずれを出す(共通の「近い線」は1.4km先で無限大になる)
 const PX=[];for(let i=0;i<m.N;i+=24)PX.push([m.x[i],m.z[i],i*DS,m.hx[i],m.hz[i]]);
 const near=(x,z,o)=>{nearF(0,x,z,o);if(o.d<1240&&!(o.s<=1||o.s>=C.L-2))return o;let b=1e12,k=0;for(let i=0;i<PX.length;i++){const p=PX[i],D=(x-p[0])**2+(z-p[1])**2;if(D<b){b=D;k=i}}const p=PX[k],u=x-p[0],v=z-p[1],al=u*p[3]+v*p[4];o.s=clamp(p[2]+clamp(al,-DS*12,DS*12),0,C.L);o.lat=-u*p[4]+v*p[3];o.d=Math.sqrt(b);const i=clamp(Math.round(o.s/DS),0,m.N-1);o.y=m.y[i];o.w=m.w[i];o.c=m.c[i];o.t=m.t[i];o.al=al;return o};
 F.near=near;
 const slope=new Float32Array(m.N);for(let i=0;i<m.N;i++){const a=Math.max(0,i-2),b=Math.min(m.N-1,i+2);slope[i]=1/Math.hypot(1,(m.y[b]-m.y[a])/((b-a)*DS))}
 // ---- 地面の高さ
 // 根の広間: 平らな底と、まわりの盛り上がり
 const low=(x,z,o)=>{const e=Math.max(0,o.d-o.w*.55),r=n2(x/230,z/230)*13+n2(x/88,z/88)*6+n2(x/31,z/31)*2.1;let h=4+r*lerp(.35,1.2,smooth(0,90,e))+22*smooth(60,420,e)*(.6+.8*n2(x/330+5,z/330));
  // 流れ: 航路に沿って浅い水が溜まる
  const q=Math.abs(o.lat-26*Math.sin(o.s/310)-14*Math.sin(o.s/117));if(o.t<2||o.t===5)h=lerp(-3.2,h,smooth(9,38,q));
  const ax=x-AC[0],az=z-AC[2],ra=Math.hypot(ax,az);if(ra<900){const k=1-smooth(ARENA-20,ARENA+260,ra);h=lerp(h,3+n2(x/60,z/60)*2.4+n2(x/21,z/21)*.9-4.5*smooth(70,20,Math.abs(ra-AR*.62)),k)}
  // 滝つぼ
  if(o.s>B4+400&&o.s<B5+500){const wt=smooth(FALL[1]-60,FALL[1]+260,o.s);/* 滝つぼの先は、浅い水に草の島が散る湿地 */h=lerp(h,lerp(-6+n2(x/40,z/40)*3,-.9+n2(x/74+3,z/74)*7+n2(x/27,z/27)*2.4,wt),smooth(B4+400,B4+900,o.s)*(1-smooth(B5+100,B5+500,o.s))*(1-smooth(200,520,Math.abs(o.lat+60))))}return Math.max(h,-.4)}; // -.4=水面。浅い流れは平らにして、絵の側で水にする
 // 林冠: 樹の頭のまるい盛り上がり。航路の下は谷になる
 const crown=(x,z,S,k)=>{let b=0;const a=Math.floor(x/S),c=Math.floor(z/S);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const A=a+i,B=c+j,u=(A+.5+(hs(A,B,k)-.5)*.8)*S-x,v=(B+.5+(hs(A,B,k+1)-.5)*.8)*S-z,r=S*(.52+.30*hs(A,B,k+2)),d=(u*u+v*v)/(r*r);if(d<1)b=Math.max(b,Math.sqrt(1-d)*(.62+.6*hs(A,B,k+3)))}return b};
 const high=(x,z,o)=>{const e=Math.max(0,o.d-o.w*.62),base=318+n2(x/420,z/420)*26+n2(x/150,z/150)*12,hill=base+crown(x,z,64,5)*30+crown(x,z,27,9)*9+46*smooth(40,420,e)*(.55+n2(x/500+9,z/500)*1.1)+(o.d>1050?smooth(1050,2500,o.d)*(560*Math.pow(Math.max(0,.46+n2(x/820+2,z/820)*.95+n2(x/310+5,z/310)*.22),1.9)*(1.22-1.1*Math.abs(n2(x/360+7,z/360+3))-.45*Math.abs(n2(x/150,z/150+9)))+n2(x/90,z/90)*26):0);/* 遠くは森に覆われた山。林冠の先に何もない地平を見せない */const fl=o.y-o.c-8;return o.t>=2&&o.t<=4?lerp(Math.min(hill,fl-2+crown(x,z,27,9)*7),hill,Math.max(smooth(10,120,e),o.t===4?smooth(0,.35,lipK(o.s)):0)):hill};
 F.low=low;F.high=high;
 const newCol=F.newCol;F.newCol=()=>{const c=newCol();c.o={};c.hl=c.hh=c.D=0;return c};
 F.column=(x,z,c)=>{c.x=x;c.z=z;const o=near(x,z,c.o||(c.o={}));c.L[0]=o;c.d=o.d;c.hl=low(x,z,o);c.D=o.s>B2-400&&o.s<B5+1200?plateau(o.s,o.lat):-1e3;c.led=o.s>FALL[0]-120&&o.s<FALL[1]+100&&o.d<170?1:0;c.on=c.D>(c.led?-140:-80);c.hh=c.on?high(x,z,o):0;c.n=c.D>(c.led?-140:-90)&&c.D<90?1:0;c.hol=o.s>HOL[0]-70&&o.s<HOL[1]+70&&o.d<140?1:0;c.wv=n2(x/70,z/70)*8;c.root=o.t===5&&o.d<200||o.s>C.L-300?1:0;c.H=c.D>0?Math.max(c.hl,c.hh):c.hl;return c};
 // ---- 倒れかかった巨木。外の皮と中の空洞。返り値=[外の皮までの距離(負=中), 空洞までの距離(負=空洞の中)]
 const TR=[0,0];const trunk=(o,x,y,z)=>{const s=o.s,i=clamp(Math.round(s/DS),0,m.N-1),u=o.lat,v=(y-o.y)*slope[i],a=Math.atan2(v,u),r=Math.hypot(u,v);
  const g=n3(a*2.6+7,s/210,1.5)*7+n3(a*7.3,s/120,4.2)*3.2,fin=Math.pow(Math.abs(Math.sin(a*3.5+1.1+s*.0016)),3),base=smooth(HOL[0]+260,HOL[0]-30,s);
  let ri=lerp(43,39,smooth(HOL[0],HOL[0]+300,s))+g*.9+3*Math.sin(s/38+a*2)*.6+2.6*Math.pow(Math.abs(Math.sin(a*9+1.6*n2(s/130,a*1.5)+s*.0021)),1.5)-1.2,ro=ri+15+4*n2(s/60,a*2)+base*(7+20*fin*smooth(.75,-.35,Math.sin(a)));if(v<-ri*.55)ri=Math.min(ri,60);
  let hole=1e3;for(const[hs_,ha,hr]of HOLES){const ds=s-hs_;if(Math.abs(ds)>hr+14)continue;const A=ha*Math.PI/180,da=Math.atan2(Math.sin(a-A),Math.cos(a-A))*r,q=Math.hypot(ds*.8,da)-hr*(1+.18*Math.sin(a*9+ds*.2));if(Math.cos(a-A)>0&&q<hole)hole=q}
  const jag=HOL[1]-20+26*n2(a*3.1,2.2)+14*n2(a*9.7,6.1),rag=26*n2(a*1.7+3,5.1)+13*n2(a*5.3,1.7)+5*n2(a*14,8.2),end=Math.max(HOL[0]-6-rag-s,(HOL[0]+34-rag-s)*.72+(r-ri-7)*.72,s-jag);/* 入口は朽ちて欠け、縁が丸い */TR[0]=Math.max(r-ro,end,-hole);TR[1]=r-ri;return TR};
 F.density=(x,y,z,c)=>{const o=c.o;let q=(y-c.hl)*.78;
  if(c.on){// 台地: 上は林冠、縁は岩の崖。縁は地層で段になり、滝の所は上がせり出す
   let D=c.D;if(c.n){const yy=y+c.wv*1.2,k=Math.floor(yy/17),f=yy/17-k;D+=(hs(k,3,7)-.5)*11-(f>.8?(f-.8)*22:0)+n3(c.x/34,y/50,c.z/34)*13+n3(c.x/12,y/15,c.z/12)*3.5}
   if(c.led)D+=lipK(o.s)*smooth(38,64,y-o.y)*(LIPW+c.wv*.6)
   q=Math.min(q,Math.max((y-c.hh)*.72,-D))}
  if(c.hol){const t=trunk(o,c.x,y,c.z);const inS=o.s>HOL[0]-60&&o.s<HOL[1]+60;if(inS){q=smin(q,t[0],6);const open=o.s>HOL[0]-40&&o.s<HOL[1]+30?-t[1]:-1e3;q=smax(q,open,3)}}
  // 根の谷: 航路をまたぐ太い根
  if(c.root)for(const r of ARCH){const ds=o.s-r[0];if(Math.abs(ds)>r[2]+26||o.s>=C.L-2)continue;const u=o.lat-r[3],rx=r[1],h=r[4],k=Math.hypot(u/rx,(y+6)/h),gk=Math.max(1e-4,Math.hypot(u/(rx*rx),(y+6)/(h*h)));const d=Math.hypot(clamp((k-1)*k/gk,-60,60),ds+u*r[5])-r[2]*.50*(1+.35*smooth(40,0,y))*(1+.10*n3(u/14,y/14,ds/14));q=smin(q,d,7)}
  return q};
 F.top=(x,z,c)=>{const o=near(x,z,c.o||(c.o={}));const D=o.s>B2-400&&o.s<B5+1200?plateau(o.s,o.lat):-1e3;const l=low(x,z,o);return D>0?high(x,z,o):l};
 F.height=(x,z,c)=>F.top(x,z,c||(F.hc||(F.hc=F.newCol())));
 F.span=c=>{const o=c.o;let a=c.hl-12,b=c.hl+12;if(c.on){if(c.D>90&&!c.led)a=c.hh-16;b=Math.max(b,c.hh+14)}if(c.hol){a=Math.min(a,o.y-130);b=Math.max(b,o.y+150)}if(c.root)b=Math.max(b,130);return[a,b]};
 // 木の幹の当たり(形は look 側で描く)
 const T=trees(C,F),HC=64,H=new Map();for(const t of T){if(t.r<5)continue;const q=t.r*2.4+10;for(let a=Math.floor((t.x-q)/HC);a<=(t.x+q)/HC;a++)for(let b=Math.floor((t.z-q)/HC);b<=(t.z+q)/HC;b++){const k=a*8192+b;(H.get(k)||H.set(k,[]).get(k)).push(t)}}
 F.extra=(p,d)=>{const L=H.get(Math.floor(p[0]/HC)*8192+Math.floor(p[2]/HC));if(L)for(const t of L){const h=p[1]-t.y;if(h>t.h)continue;const q=Math.hypot(p[0]-t.x,p[2]-t.z)-rad(t,h);if(q<d)d=q}return d};
 F.trees=T;return F}
// 幹の太さ。根元へ向かって広がり、梢へ向かって細る(切り株に見せない)
export const taper=u=>1-.30*sat(u)-.42*smooth(.46,1,u);
export const rad=(t,h)=>t.r*(taper(h/t.h)+1.15*Math.exp(-Math.max(0,h)/(t.r*1.05)));
// 航路をまたぐ根 [道のり, 半幅, 太さ, 中心のずれ, 高さ, 斜め]
export const ARCH=[[B5+520,96,10,-8,150,.22],[B5+980,104,13,14,168,-.30],[B5+1420,88,9,-20,142,.12],[B5+1980,110,14,6,172,.28],[B5+2340,92,10,18,146,-.2],[B5+2900,108,15,-10,176,.1],[B6-240,120,16,0,190,-.12]];
let TC=null;
// 木: {x,z,y=根元,r=太さ,h=高さ,k=種類,seed,s,lat} k 0=巨木 1=中くらいの木 2=林冠から突き出た木 3=枯れ木
export function trees(C,F){if(TC)return TC;const m=C.main,T=[],o={},R=rng(20261),AC=C.AC;
 const put=(x,z,r,h,k,s,lat)=>{T.push({x,z,y:F.height(x,z)-2,r,h,k,seed:T.length*7+13,s,lat,a:R()*6.2832})};
 // 航路のすぐ脇に立つ主役の巨木
 const side=(s,sd,ex,r,h,k=0)=>{const a=at(m,s),l=sd*(a.w+r*1.9+ex);put(a.x-a.hz*l,a.z+a.hx*l,r,h,k,s,l)};
 for(let s=170,i=0;s<B1-60;s+=150+R()*40,i++){side(s,i%2?1:-1,2+R()*10,19+R()*9,290+R()*50);if(R()<.55)side(s+60,i%2?-1:1,26+R()*20,15+R()*8,270+R()*60)}
 for(let s=B1+260,i=0;s<B2-260;s+=300+R()*60,i++)side(s,i%2?1:-1,-14+R()*30,24+R()*10,310+R()*40);
 for(let s=B5+260,i=0;s<B6-60;s+=165+R()*50,i++)side(s,i%2?-1:1,4+R()*16,18+R()*10,270+R()*60,R()<.35?3:0);
 // 広間を囲む巨木
 for(let i=0;i<46;i++){const in_=i<19,a=in_?i/19*6.2832+.1+(R()-.5)*.17:i/27*6.2832+R()*.2,q=in_?ARENA+26+R()*62:ARENA+150+R()*170,x=AC[0]+Math.cos(a)*q,z=AC[2]+Math.sin(a)*q;F.near(x,z,o);const E=at(m,C.L-1),ex=x-AC[0],ez=z-AC[2];if(o.s<C.L-20&&Math.abs(o.lat)<100||ex*E.hx+ez*E.hz<0&&Math.abs(ez*E.hx-ex*E.hz)<118)continue;/* 広間へ入る道を空ける */const g=R();put(x,z,g<.25?15+R()*5:g<.8?21+R()*10:33+R()*8,g<.25?200+R()*50:g<.8?270+R()*60:345+R()*50,in_&&i%6===4?3:0,C.L,1e3)}
 // 広間のすき間をふさぐ若木の輪。幹の間から何もない地平が見えないように
 for(let i=0;i<84;i++){const a=i/84*6.2832+R()*.06,q=ARENA+44+R()*96,x=AC[0]+Math.cos(a)*q,z=AC[2]+Math.sin(a)*q;const E=at(m,C.L-1),ex=x-AC[0],ez=z-AC[2];F.near(x,z,o);if(o.s<C.L-20&&Math.abs(o.lat)<130||ex*E.hx+ez*E.hz<0&&Math.abs(ez*E.hx-ex*E.hz)<130)continue;if(T.some(t=>(t.x-x)**2+(t.z-z)**2<(t.r*1.7+4)**2))continue;put(x,z,2.4+R()*1.8,66+R()*62,1,C.L,1e3)}
 const gate=(x,z)=>{/* 航路の終わりから広間までの、まっすぐな通り道 */const E=at(m,C.L-1),ex=x-AC[0],ez=z-AC[2],k=ex*E.hx+ez*E.hz;return k<0&&k>-AD-80&&Math.abs(ez*E.hx-ex*E.hz)<96};
 const n0=T.length,close=(x,z,q)=>{for(let i=T.length-1;i>=0;i--){const t=T[i];if((t.x-x)**2+(t.z-z)**2<(q+t.r*2)**2)return true}return false};
 // まわりの森。ます目ごとに1本
 const S=118,b=F.box;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<m.N;i++){x0=Math.min(x0,m.x[i]);x1=Math.max(x1,m.x[i]);z0=Math.min(z0,m.z[i]);z1=Math.max(z1,m.z[i])}x0-=720;x1+=1500;z0-=720;z1+=1500;
 for(let a=Math.floor(x0/S);a<=x1/S;a++)for(let c=Math.floor(z0/S);c<=z1/S;c++){const x=(a+.5+(hs(a,c,21)-.5)*.75)*S,z=(c+.5+(hs(a,c,22)-.5)*.75)*S;F.near(x,z,o);const ra=Math.hypot(x-AC[0],z-AC[2]);if(ra<ARENA+110||gate(x,z))continue;if(ra>900&&o.d>700)continue;const D=o.s>B2-400&&o.s<B5+1200?plateau(o.s,o.lat):-1e3;if(D>-70&&D<80)continue;
  const r=13+hs(a,c,23)*12;if(o.d<o.w+r*2+24||o.s>HOL[0]-160&&o.s<SC+60&&o.d<190)continue;if(o.t===4&&D<0&&o.d<260)continue;if(o.t===1&&o.d<o.w+150&&hs(a,c,25)<.6)continue;
  if(D>0){if(hs(a,c,24)<.30&&o.d>o.w+40){if(!close(x,z,30)){/* 背の低い若木・ふつう・飛び抜けた老木・枯れ木を混ぜ、同じ傘が並ばないようにする */const g=hs(a,c,29),q=hs(a,c,27),big=g>.80,old=g<.04;put(x,z,old?6+q*3:big?14+q*4:7+hs(a,c,26)*4,old?96+q*50:big?205+q*45:g<.45?92+q*34:128+q*48,old?3:2,o.s,o.lat)}}continue}
  if(!close(x,z,22))put(x,z,r,250+hs(a,c,27)*80,o.t===5&&hs(a,c,28)<.3?3:0,o.s,o.lat)}
 // 下に茂る中くらいの木
 const S2=58;for(let a=Math.floor(x0/S2);a<=x1/S2;a++)for(let c=Math.floor(z0/S2);c<=z1/S2;c++){if(hs(a,c,31)>.62)continue;const x=(a+.5+(hs(a,c,32)-.5)*.8)*S2,z=(c+.5+(hs(a,c,33)-.5)*.8)*S2;F.near(x,z,o);const ra=Math.hypot(x-AC[0],z-AC[2]);if(ra<ARENA+30||gate(x,z)||o.d>430&&ra>620)continue;const D=o.s>B2-400&&o.s<B5+1200?plateau(o.s,o.lat):-1e3;if(D>-46||o.d<o.w+16||o.s>HOL[0]-90&&o.s<SC&&o.d<110||o.t===4&&o.s<FALL[1]+160)continue;if(close(x,z,5))continue;put(x,z,1.7+hs(a,c,34)*1.9,(o.t===1?34:46)+hs(a,c,35)*52,o.t===5&&hs(a,c,36)<.4?3:1,o.s,o.lat)}
 // 林冠のすだれは、両端に立つ木から吊る
 for(const s of[B3+560,B3+3440])for(const e of[-1,1]){const a=at(m,s-4),l=e*132;put(a.x-a.hz*l,a.z+a.hx*l,12,178,2,s,l)}
 // 林冠の目印: 葉の海から300m立ち上がる巨木を3本だけ。遠くから見え、近づくと大きさが分かる
 for(const[s,l,r,h]of[[B3+1980,205,27,305],[B3+2900,-235,31,330],[B4+260,-190,24,285]]){const a=at(m,s);put(a.x-a.hz*l,a.z+a.hx*l,r,h,0,s,l)}
 return TC=T}
