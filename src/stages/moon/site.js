// 基地を並べて描く。建物は形を1つ持って何度も置き、見える距離の物だけを描く。車・皿・掘削機の輪・起重機は動く
import{SITE,RING,SZ,ROADS,roadL,K}from'./plan.js';import{baseMeshes}from'./base.js';import{tallMeshes}from'./tall.js';import{cityMeshes}from'./city.js';import{groundMeshes}from'./ground.js';import{gallery,galleryMeshes,inGallery}from'./gallery.js';import{SUNV,EARTH,PORT}from'./shade.js';import{LANE,PODS}from'./road.js';import{at}from'../track.js';import{Kit}from'../../kit.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook}from'../../math.js';
export{baseMeshes};
const h1=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)},flat=d=>norm([d[0],0,d[2]]),TS=[1,.3,1,1];
let E=null,VH=null,FL=null,GA=[];
export const blocked=(F,x,y,z,r)=>{plan(F);return inGallery(GA,x,y,z,r)};
const P=(C,s,l)=>{const o=at(C.main,clamp(s,0,C.L-1)),x=s<0?s:s>C.L-1?s-C.L+1:0;return{x:o.x+o.hx*x-o.hz*l,z:o.z+o.hz*x+o.hx*l,y:o.y,f:[o.hx,0,o.hz],r:[-o.hz,0,o.hx]}};
// 火口へ下りる坂の投光器。左の塔の影で真っ暗になる所を、道の両わきから照らす
const RIM=[];for(let s=19850,i=0;s<20720;s+=112,i++)for(const e of[-1,1])RIM.push([s+(e>0?56:0),e*(47+3*(i%2)),'flood',64]);
// 谷の床の荷と作業車。左右の壁ぎわに寄せ、灯りの下に置く(形だけ。地形には手を付けない)
for(let s=11880,i=0;s<15820;s+=58,i++)for(const e of[-1,1]){const k=['crates','gear','truck','tanks','drill','rover','gear','crates'][(i*3+(e>0?4:0))%8],l=e*(34+((i*17+(e>0?5:0))%13));if(!K.busy(s,l,k==='tanks'||k==='crates'?9:6))RIM.push([s,l,k,i*61,k==='tanks'?.62:k==='rover'||k==='truck'?1.15:.8])}
export function plan(F){if(E)return E;const C=F.course,A=F.AC||C.AC,O=[];
 for(const[s,l0,k,a=70,z=1]of[...SITE,...RIM]){let l=l0;if(s>3500&&s<7400&&l0>110&&k!=='slab'){/* 段の平らな所を探す */let b=1e9;for(let q=l0-28;q<=l0+28;q+=4){let lo=1e9,hi=-1e9;for(const e of[-9,-4,0,4,9]){const w=P(C,s,q+e),y=F.height(w.x,w.z);lo=Math.min(lo,y);hi=Math.max(hi,y)}if(hi-lo<b){b=hi-lo;l=q}}if(b>7)continue}
  const o=P(C,s,l),sd=l<0?1:-1,S=SZ[k],R=S[0]*z;let d;if(k==='solar')d=flat(SUNV);else{const t=a*Math.PI/180;d=add(mul(o.f,-Math.cos(t)),mul(o.r,sd*Math.sin(t)))}
  let y;if(k==='tube')y=o.y+60;else if(k==='portal'||k==='gate'){const q=[-64,64].map(e=>P(C,s,e));y=(F.height(q[0].x,q[0].z)+F.height(q[1].x,q[1].z))/2}else{const c=F.height(o.x,o.z),g=F.height(o.x+d[0]*R*.7,o.z+d[2]*R*.7);y=k==='crew'||k==='flag'||k==='rover'||k==='truck'||k==='gear'||k==='drill'?c:k==='pipe'?(F.height(o.x+o.f[0]*16,o.z+o.f[2]*16)+F.height(o.x-o.f[0]*16,o.z-o.f[2]*16))/2-.2:Math.min(c,g)+(k==='pad'?.6:k==='lander'?1.6:0);if(k==='cliff')y=g+1}
  O.push({k,p:[o.x,y,o.z],q:qlook(d,0),d,z,R,H:S[1]*z,V:S[2]*Math.sqrt(z),s,id:O.length,t:[.93+.14*h1(O.length),h1(O.length+.5),z,1]})}
 for(const[a,R,k,z]of RING){const p=[A[0]+Math.cos(a)*R,0,A[2]+Math.sin(a)*R],S=SZ[k],d=[(R>300?-1:1)*Math.cos(a),0,(R>300?-1:1)*Math.sin(a)];p[1]=Math.min(F.height(p[0],p[2]),F.height(p[0]+d[0]*S[0]*.7*z,p[2]+d[2]*S[0]*.7*z));O.push({k,p,q:qlook(d,0),d,z,R:S[0]*z,H:S[1]*z,V:S[2],s:C.L+400,id:O.length,t:[.93+.14*h1(O.length),h1(O.length+.5),z,1]})}
 // 谷の壁の回廊
 GA=gallery(F,P);for(const g of GA)O.push({k:g.k,p:g.p,q:qlook(g.d,0),d:g.d,z:g.z,R:28,H:20,V:2600,s:g.s,id:O.length,t:[.94+.12*h1(O.length),h1(O.length+.5),1,1]});
 // 灯りの場所(日の当たらない所だけで使う)
 FL=[];for(const e of O){const dk=e.s>11700&&e.s<16000||e.s>19700||e.s>3500&&e.s<7400||e.s>16000&&(e.k==='flood'||e.k==='gate'),u=(x,y,z)=>add(e.p,qrot(e.q,mul([x,y,z],e.z)));if(!dk)continue;if(e.k==='flood')FL.push([u(0,15,-13),95,[4600,4200,3500]]);else if(e.k==='gal'||e.k==='galb')FL.push([u(0,-9,-11),85,[4300,3100,1800]]);else if(e.k==='cliff')for(const[x,y,z]of[[-15,9,-9],[14,20,-4]])FL.push([u(x,y,z),70,[3000,2150,1300]]);else if(e.k==='plant'||e.k==='hall')FL.push([u(0,17,-22),85,[4200,3500,2600]]);else if(e.k==='tube')for(const x of[-46,46])FL.push([u(x,-14,-10),90,[3000,2300,1500]]);else if(e.k==='gate')for(const x of[-74,74])FL.push([u(x,14,-46),120,[9000,8000,6400]],[u(x*.55,82,-20),130,[8200,7400,6000]]);else if(e.k==='portal')FL.push([u(-40,58,-8),110,[5200,4600,3700]],[u(40,58,-8),110,[5200,4600,3700]]);else if(e.k==='derrick')FL.push([u(0,20,-26),85,[4200,3300,2100]],[u(0,58,-14),70,[2600,2000,1200]]);else if(e.k==='spire')FL.push([u(0,16,-24),80,[3600,2800,1900]]);else if(e.k==='rack')FL.push([u(-16,14,-7),55,[2200,1700,1100]]);else if(e.k==='green')FL.push([u(12,8,0),50,[1500,2100,900]]);else if(e.k==='slab'||e.k==='caps')FL.push([u(0,20,-26),85,[3800,2900,1900]],[u(4,72,-26),75,[2600,2000,1300]])}
 // 谷の壁を下から照らす投光器。暖かい灯りと冷たい灯りを交互に置き、岩の割れ目を浮かせる
 for(let s=11820,i=0;s<15850;s+=84,i++)for(const e of[-1,1]){const w=at(C.main,s).w||60,o=P(C,s+(e>0?42:0),e*(w-3));FL.push([[o.x,F.height(o.x,o.z)+13+7*(i%3),o.z],150,(i+(e>0?1:0))%3?[7000,6000,4700]:[4000,5600,8200]]);if(i%2===(e>0?0:1)){const q=P(C,s+20,e*(w+30));FL.push([[q.x-q.r[0]*e*16,F.height(q.x,q.z)+20,q.z-q.r[2]*e*16],130,i%4<2?[5600,4700,3500]:[3300,4500,6400]])}}
 // 街の足元: 歩道の灯り。塔の影に沈む1階まわりを照らす
 for(let s=16040,i=0;s<19660;s+=66,i++){const e=i%2?-1:1,o=P(C,s,e*47);FL.push([[o.x,F.height(o.x,o.z)+15,o.z],98,i%5===3?[2400,3200,4300]:[4300,3400,2300]])}
 // 道を走る車
 VH=[];ROADS.forEach((r,i)=>{const L=r[1]-r[0]-200;for(let s=0,j=0;s<L;s+=190+h1(i*9+j)*150,j++)VH.push({r,o:s,L,v:(h1(i*5+j*3)<.5?-1:1)*(15+8*h1(j*7+i)),k:h1(j*3.1+i)<.45?'truck':'rover',id:'v'+i+'_'+j})});
 return E=O}
// 動かない帯: 道と、射出レールの桁
export function statics(F){const C=F.course,m=C.main,out=[];plan(F);
 ROADS.forEach((r,ri)=>{const N=Math.ceil((r[1]-r[0])/4),W=[-11.5,-9,-4.5,0,4.5,9,11.5];for(let c=0;c<N;c+=128){const k=new Kit(),n=Math.min(128,N-c);for(let i=0;i<=n;i++){const s=r[0]+(c+i)*4,l=roadL(r,s),o=P(C,s,l);W.forEach((w,j)=>{const x=o.x+o.r[0]*w,z=o.z+o.r[2]*w,y=F.height(x,z)+(j===0||j===6?-1.6:.42),e=2,nx=(F.height(x-e,z)-F.height(x+e,z))/(2*e),nz=(F.height(x,z-e)-F.height(x,z+e))/(2*e);k.vert([x,y,z],norm([nx+(j===0?-1:j===6?1:0)*o.r[0]*.4,1,nz+(j===0?-1:j===6?1:0)*o.r[2]*.4]),127,s,w)});if(i)for(let j=0;j<6;j++){const b=(i-1)*7+j;k.i.push(b,b+1,b+7,b+1,b+8,b+7)}}out.push({...k.out(),far:3600})}});
 // 桁: 3本の通り道の下に、細い2本の軌条と枕材
 for(const L of LANE)for(let s=PODS.s0-300;s<PODS.s1+500;s+=280){const k=new Kit(),q=(u,l,v)=>{const o=P(C,u,L[0]+l);return[o.x,o.y+L[1]+v,o.z]};for(let i=0;i<8;i++){const a=s+i*35,b=a+35;for(const e of[-2.6,2.6])k.rod(q(a,e,-10.2),q(b,e,-10.2),.34,14,6);k.rod(q(a,0,-13),q(b,0,-13),.42,120,6);for(let j=0;j<4;j++){const u=a+j*8.75;k.rod(q(u,-2.6,-10.3),q(u,2.6,-10.3),.18,14,4);k.rod(q(u,-2.6,-10.3),q(u+4.4,0,-13),.13,14,4);k.rod(q(u,2.6,-10.3),q(u+4.4,0,-13),.13,14,4)}}out.push({...k.out(),far:1500})}
 return out}
let seen=0;const LOD={slab:620,caps:560,spire:620,ship:700,derrick:560};
export function draw(cx,put){const{f,cam,time}=cx,c=cam.p,fw=qrot(cam.q,[0,0,-1]);if(!E)plan(cx.F);seen=0;
 for(const e of E){const d=sub(e.p,c),D=len(d);if(D>e.V)continue;if(dot(d,fw)<-(e.R+e.H*3.4))continue;seen++;const{k,p,q,z,t}=e,up=y=>add(p,[0,y*z,0]);
  if(k==='dish'){put('s_dishB',p,q,z,t);put('s_dishH',up(15.4),qaxis([0,1,0],Math.atan2(-EARTH[0],-EARTH[2])+.55*Math.sin(time*.11+e.id)+(e.id%3)*.5),z,t,'dh'+e.id)}
  else if(k==='dig'){put('s_digB',p,q,z,t);put('s_digW',add(p,qrot(q,[0,21.4*z,-49*z])),qmul(q,qaxis([1,0,0],-time*.55+e.id)),z,t,'dw'+e.id)}
  else if(k==='crane'){put('s_craneB',p,q,z,t);put('s_craneT',add(p,qrot(q,[Math.sin(time*.16+e.id)*15*z,0,0])),q,z,t,'ct'+e.id)}
  else put('s_'+k+(LOD[k]&&D>LOD[k]*z?'_l':''),p,q,z,t)}
 if(f.mode==='rail'||cx.f.s<cx.C.L)for(const v of VH){const u=((v.o+v.v*time)%v.L+v.L)%v.L,s=v.r[0]+100+u;if(s<f.s-60||s>f.s+(v.k==='truck'?1300:850))continue;const l=roadL(v.r,s)+(v.v>0?4:-4),o=P(cx.C,s,l),y=cx.F.height(o.x,o.z)+.45;put('s_'+v.k,[o.x,y,o.z],qlook(mul(o.f,Math.sign(v.v)),0),1.15,TS,v.id)}
 // 道の杭: 灯りが道の先まで続く
 if(f.s<cx.C.L-10)for(const r of ROADS)for(let s=Math.max(r[0],Math.ceil((f.s-40)/52)*52);s<Math.min(r[1],f.s+680);s+=52)for(const e of[-10.6,10.6]){const o=P(cx.C,s,roadL(r,s)+e);put('s_post',[o.x,cx.F.height(o.x,o.z),o.z],[0,0,0,1],1.15,TS)}
 return seen}
const SKY=[1,.31,1,-1]; // 空の物の目印。shade.js の影の絵から外す(軌道上の物の影が山肌に落ちないように)
// 空の往来: 軌道上の港と、山より高い所を行き交う貨物船。敵と間違えないよう、遠く・高く・ゆっくり動かす
const FR=[[-300,235,62,1,1700],[390,300,48,-1,2300],[-540,390,80,1,2900],[190,430,55,-1,3100]],PQ=qmul(qlook(norm([-.62,.30,.72]),0),[0,0,0,1]);
export function traffic(cx,put){const{f,cam,time,fx,dt,C}=cx;/* 港は軌道を回っているので、進むにつれて空を横切る */const u=f.s,az=u<4000?lerp(-.46,-.66,u/4000):u<9000?lerp(-.66,.98,smooth(4000,9000,u)):u<13500?lerp(.98,.70,smooth(9000,13500,u)):lerp(.70,-.10,smooth(13500,18500,u)),el=u<4000?.38:u<9000?.38+.42*Math.sin(3.1416*sat((u-4000)/5000)):lerp(.34,.27,sat((u-9000)/7000)),PD=[Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)];put('s_port',mad(cam.p,PD,lerp(5600,3900,smooth(9000,17000,u))),qmul(PQ,qaxis([0,0,1],time*.012)),470,SKY,'port');if(f.mode!=='rail'&&!(f.s<C.L-1))return;
 FR.forEach(([l,h,v,e,G],i)=>{const u=(((v*e*time+i*430)%G)+G)%G;for(let s=Math.floor((f.s-300-u)/G)*G+u;s<f.s+3300;s+=G){if(s<f.s-160||s<0||s>C.L-900)continue;const o=P(C,s,l+30*Math.sin(s/900)),up=smooth(11300,12000,s)*(1-smooth(15800,16500,s)),p=[o.x,o.y+h+200*up,o.z],d=mul(o.f,e);put('s_freighter',p,qlook(d,0),2.1,SKY,'fr'+i+'_'+Math.round((s-u)/G));if(dt>0)for(const x of[-1,1])fx.p(8,add(mad(p,d,-74),mul(o.r,x*6.5)),[0,0,0],.03,9,0,[.55,.78,1],3.2)}})}
export function lights(Ls,cx){if(Ls[0]&&cx.f.phase==='play'&&Ls[0].c[2]>Ls[0].c[0]*1.2)Ls[0]={...Ls[0],c:mul(Ls[0].c,.38)};/* 自機の噴射の青い光が、近くの物を青一色に染めないように弱める */const c=cx.cam.p,fw=qrot(cx.cam.q,[0,0,-1]),A=[];if(!FL)return;for(const q of FL){const d=sub(q[0],c),D=len(d);if(D<620&&dot(d,fw)>-70)A.push([D,q])}A.sort((a,b)=>a[0]-b[0]);for(const[,q]of A.slice(0,38)){if(Ls.length>=60)break;Ls.push({p:q[0],r:q[1],c:q[2]})}}
export const resetMeshes=()=>{const o={},m={...baseMeshes(),...tallMeshes(),...cityMeshes(),...groundMeshes(),...galleryMeshes()};for(const k in m)o['s_'+k]=m[k];return o};
