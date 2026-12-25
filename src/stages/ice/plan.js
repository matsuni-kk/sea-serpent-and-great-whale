// 氷の面の航路と、弾が跳ねる磨かれた青い氷(鏡面)の場所。地形・遊び・絵・影の地図が、すべてここの同じ表を読む
import{makeCourse,at,place,DS}from'../track.js';import{smooth,clamp,sat,rng,lerp}from'../../math.js';
const D=Math.PI/180;
// 低い太陽。向きは変えず、航路の曲がりで光の当たり方を変える: 流氷原=左前 谷=左の壁ごし 斜面=真後ろ 割れ目=縁だけ 湖=正面
export const AZ=-25,EL=11.5,SUN=[Math.cos(EL*D)*Math.cos(AZ*D),Math.sin(EL*D),Math.cos(EL*D)*Math.sin(AZ*D)];
// [長さ, 曲がり(右+), 終わりの高さ, 半幅, 床まで, -, 区間]
const SEG=[
 [900,0,30,76,30,0,0],[900,8,28,64,28,0,0],[900,-10,28,60,28,0,0],[900,10,36,60,34,0,0],
 [700,24,62,56,36,0,1],[1000,54,96,58,38,0,1],[900,-20,120,56,38,0,1],[1000,52,150,58,40,0,1],[900,32,178,58,40,0,1],
 [700,10,196,66,42,0,2],[1000,2,190,66,42,0,2],[1000,-4,182,66,42,0,2],[900,2,176,62,42,0,2],
 [600,-34,150,48,60,0,3],[900,-46,112,42,58,0,3],[900,34,90,42,58,0,3],[700,-34,84,66,62,0,3],[900,-52,78,43,56,0,3],[800,-30,82,43,54,0,3],
 [700,-20,84,58,48,0,4],[1100,-16,56,64,32,0,4],[1000,10,54,66,30,0,4],[1000,0,54,70,30,0,4]];
export const NAMES=['流氷原','氷河の谷','雪崩の斜面','氷の割れ目','凍った湖'];
const cum=[0];for(const s of SEG)cum.push(cum.at(-1)+s[0]);
export const Z0=NAMES.map((_,z)=>cum[SEG.findIndex(s=>s[6]===z)]).concat(cum.at(-1));
export const LAKE=24,RY=60,AR=290,AD=600,LX=-60;
// 鏡面 [始まり, 終わり, 側(-1左 1右), 上の端(飛ぶ高さから), 厚み(0=崖そのもの、正=立っている氷の板)]
export const FACES=[
 [860,1430,1,24,110],[1690,2260,-1,28,120],[2700,3370,-1,34,120],[2740,3370,1,28,120],
 [3900,4490,-1,46,0],[4640,5270,1,46,0],[5420,6010,-1,48,0],[6130,6720,1,48,0],[6900,7520,-1,46,0],[6960,7580,1,46,0],
 [8380,8970,-1,40,0],[9260,9910,-1,40,0],[10140,10790,-1,40,0],[11000,11490,-1,38,0],
 [12060,12710,1,46,0],[12570,13250,-1,46,0],[13360,13990,1,48,0],[13400,13990,-1,48,0],[14640,15270,-1,46,0],[15080,15730,1,46,0],[15840,16390,-1,44,0],[15880,16390,1,44,0],
 [16900,17450,1,40,46],[17570,18110,-1,42,46],[18300,18880,1,38,40],[18340,18880,-1,40,40],[19060,19560,1,40,44]
].map(([s0,s1,sd,v1,th],i)=>({i,s0,s1,sd,v1,th}));
// 磨かれている度合い 0..1。端の14mでぼける
export const pol=(s,sd)=>{let m=0;for(const q of FACES)if(q.sd===sd&&s>q.s0-14&&s<q.s1+14)m=Math.max(m,smooth(q.s0-14,q.s0+4,s)*(1-smooth(q.s1-4,q.s1+14,s)));return m};
export const faceAt=(s,sd,pad=0)=>FACES.find(q=>q.sd===sd&&s>q.s0-pad&&s<q.s1+pad);
// 頭の上を氷が覆う所 [始まり, 終わり]。長い2つは青い光の氷の洞、短い物は谷に架かる氷の橋
export const ROOF=[[12240,13180],[14860,15610],[5285,5345],[7735,7815],[13700,13745],[16030,16080],[16245,16300]];
export const roof=s=>{let k=0;for(const[a,b]of ROOF)if(s>a-16&&s<b+16)k=Math.max(k,smooth(a-14,a+6,s)*(1-smooth(b-6,b+14,s)));return k};
// 洞の天窓。1=抜けている
export const hole=(s,l)=>{let h=0;for(const[a,b]of ROOF){if(b-a<200||s<a||s>b)continue;for(let c=a+190,i=0;c<b-90;c+=236,i++){const u=(s-c)/(30+8*(i%2)),v=(l-(i%2?9:-11))/15;h=Math.max(h,1-smooth(.75,1.25,Math.sqrt(u*u+v*v)))}}return h};
// 谷の床を流れる融け水の川。c=横の位置 k=あるか f=まわりの床の高さ(床の基準から) 水面は f-WATER
export const WATER=1.7;
export const river=s=>{const k=smooth(3660,3800,s)*(1-smooth(7840,7960,s));if(k<=0)return{k:0,c:0,f:0};const b=smooth(4040,4180,s)*(1-smooth(4430,4600,s));return{k,c:lerp(24*Math.sin(s/230)+10*Math.sin(s/97+1),-31,b),f:2.2*Math.sin(s/140)+1.4*Math.sin(s/61+2)}};
let CC=null;
export function course(){if(CC)return CC;const C=makeCourse(SEG,30),e=at(C.main,C.L-1);C.AC=[e.x+e.hx*AD-e.hz*LX,LAKE,e.z+e.hz*AD+e.hx*LX];
 // 城の円周も細かい地形で作るための線(飛ぶ道ではない)
 const n=228,A=()=>new Float32Array(n),l={N:n,x:A(),y:A(),z:A(),hx:A(),hz:A(),w:A(),c:A(),sl:A(),t:new Uint8Array(n),k:A(),s0:C.L-1,s1:C.L+800,L:(n-1)*DS,main:false};
 for(let i=0;i<n;i++){const a=i/n*6.28319;l.x[i]=C.AC[0]+Math.cos(a)*AR;l.z[i]=C.AC[2]+Math.sin(a)*AR;l.y[i]=RY;l.hx[i]=-Math.sin(a);l.hz[i]=Math.cos(a);l.w[i]=200;l.c[i]=RY-LAKE}C.lines.push(l);
 // 凍った湖の広がり: 区間の始まりから城まで
 const p=place(C.main,Z0[4]+900,0,0);C.lake=[p[0],p[2],C.AC[0],C.AC[2],980];return CC=C}
export const zone=s=>{let z=0;while(z<NAMES.length-1&&s>=Z0[z+1])z++;return z};
// 流氷原の氷山 {x,z,a,b(半分の幅),c,n(向き),t(高さ),k(0=台 1=峰 2=門),far=遠くの大きな物}。鏡面の板とは別の、跳ねない白い氷山
let BG=null;
export function bergs(){if(BG)return BG;const C=course(),m=C.main,r=rng(77),L=[];const put=(s,l,a,b,t,k,far=0)=>{const p=place(m,s,l,0),q=r()*3.14;L.push({x:p[0],z:p[2],a,b,c:Math.cos(q),n:Math.sin(q),t,k,far})},kd=()=>{const q=r();return q<.42?1:q<.60?2:0};
 for(let s=260;s<Z0[1]-240;s+=150)for(const sd of[-1,1]){const f=faceAt(s,sd,110),j=r();if(!f&&j<.62)put(s+(r()-.5)*70,sd*(100+r()*40),12+r()*20,10+r()*14,11+r()*24,kd());if(j>.25)put(s+(r()-.5)*90,sd*(220+r()*130),28+r()*48,24+r()*34,22+r()*40,kd())}
 for(let s=-300;s<Z0[1];s+=310)for(const sd of[-1,1])for(let j=0;j<3;j++)if(r()<.72)put(s+(r()-.5)*260,sd*(470+j*560+r()*420),60+r()*110,48+r()*70,(34+r()*60)*(1+j*.25),kd(),1);
 return BG=L}
export{at,place,DS};
