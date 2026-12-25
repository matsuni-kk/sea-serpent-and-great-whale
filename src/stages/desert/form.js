// 砂漠の形: 前もって計算した立体(forms.bin)を読み、道のりに沿って置く表と、動かないメッシュを作る
import{course,field,spill,hs,WIND,HALL,WALL,TER}from'./terrain.js';import{A,GATES,GAP}from'./plan.js';import{HOLE}from'./shade.js';import{at}from'../track.js';import{MB}from'../../meshes.js';import{norm,cross,sub,add,mul,mad,qlook,qmul,qaxis,qrot,dot,len,lerp,smooth,clamp}from'../../math.js';
const url=n=>new URL(n,import.meta.url),[IX,BIN]=await Promise.all([fetch(url('./forms.json')).then(r=>r.json()),fetch(url('./forms.bin')).then(r=>r.arrayBuffer())]);
export const has=n=>!!IX[n];
const pick=n=>{const q=IX[n];return{v:new Uint8Array(BIN,q.o,q.n*24),i:new Uint32Array(BIN.slice(q.o+q.n*24,q.o+q.n*24+q.i*4)),n:q.n}};
const UP=[0,1,0];
// 自分で頂点を書く小さい形。面ごとに uv=(隅の明るさ, 角の擦れ)
export const face=(M,P,m,uv,n)=>{n=n||norm(cross(sub(P[1],P[0]),sub(P[2],P[0])));const b=M.n;P.forEach((p,k)=>M.vert(p,n,m,uv[k][0],uv[k][1]));for(let k=2;k<P.length;k++)M.tri(b,b+k-1,b+k)};
const boxAt=(M,f,h,m,ao=1,lo=ao)=>{for(let a=0;a<3;a++)for(const s of[-1,1]){const u=(a+1)%3,v=(a+2)%3,Q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const p=[0,0,0];p[a]=s*h[a];p[u]=x*h[u];p[v]=y*h[v];return p}),o=[0,0,0];o[a]=s;const O=f([0,0,0]),n=norm(sub(f(o),O));face(M,Q.map(f),m,Q.map(p=>[p[1]>0?ao:lo,0]),n)}};
export function meshes(){const o={};for(const n in IX)o['d_'+n]=pick(n);
 // 砂に潜る機械の動く砂山: 後ろへ尾を引く
 {const M=new MB(),J=22,I=17,P=[];for(let j=0;j<=J;j++){const z=-1+j/J*3.6,L=[];for(let i=0;i<=I;i++){const x=-1+i/I*2,w=z<0?Math.sqrt(Math.max(0,1-z*z)):1-.16*z,q=Math.max(0,1-(x/Math.max(w,.02))**2),h=z<0?w:Math.exp(-z*1.05);L.push([x,h*q*q*.62-.05,z])}P.push(L)}M.grid(P,34,(j,i,p)=>[p[0]*8,p[2]*8],true);o.d_mound=M.out()}
 // 砂の波(まっすぐな畝。x=-1..1 長さ、前が -Z)
 {const M=new MB(),P=[];for(let j=0;j<=12;j++){const t=j/12,z=lerp(-.55,1.6,t),h=t<.28?Math.sin(t/.28*1.5708)**1.4:(1-(t-.28)/.72)**1.7,L=[];for(let i=0;i<=28;i++){const x=-1+i/14,e=Math.sqrt(Math.max(0,1-x*x*x*x)),r=1+.22*Math.sin(i*1.9)+.14*Math.sin(i*4.3+1);L.push([x,h*e*r-.02,z-.18*h*r+(1-e)*.6])}P.push(L)}M.grid(P,34,(j,i,p)=>[p[0]*40,p[2]*12],true);o.d_ridge=M.out()}
 // 神殿の火皿: 石の台と青銅の皿。炎は高さ1の筒を面のシェーダーで揺らす
 {const M=new MB(),la=(pr,m,n,ao)=>{const P=pr.map(([r,y])=>{const L=[];for(let i=0;i<=n;i++){const a=i/n*6.28319;L.push([Math.cos(a)*r,y,-Math.sin(a)*r])}return L});M.grid(P,m,(j,i)=>[ao(j/(pr.length-1)),j===1||j===3?.5:0],false,true)};
  la([[3.7,-3],[3.7,1.0],[3.4,1.3],[2.4,1.6],[1.65,3.0],[1.45,6.2],[1.9,7.8],[2.7,8.4],[2.7,8.9],[.6,9.0]],122,20,t=>.5+.5*t);la([[.9,8.8],[3.0,9.3],[4.4,10.5],[5.1,12.0],[5.5,12.2],[5.4,12.6],[4.7,12.3],[3.7,11.3],[.05,10.9]],124,26,t=>t<.7?.55+.5*t:.5);o.d_fire=M.out();
  const T=new MB(),P=[];for(let j=0;j<=14;j++){const t=j/14,r=.36*Math.pow(Math.sin(Math.min(1,t*.93+.10)*3.14159),.75)*(1-.45*t)+.004,L=[];for(let i=0;i<=18;i++){const a=i/18*6.28319;L.push([Math.cos(a)*r+.05*Math.sin(t*5)*t,t,-Math.sin(a)*r+.04*Math.cos(t*4+1)*t])}P.push(L)}T.grid(P,126,(j,i)=>[i/18*6.28319,j/14],false,true);o.d_flame=T.out()}
 // 輪の砂の波(半径1)
 {const M=new MB(),P=[],n=240;for(let j=0;j<=14;j++){const t=j/14,h=t<.57?(t/.57)**1.7:(1+Math.cos((t-.57)/.43*3.14159))/2,L=[];for(let i=0;i<=n;i++){const a=i/n*6.28319,k=1+.09*Math.sin(a*5+.7)+.06*Math.sin(a*11+2)+.035*Math.sin(a*23+1)+.02*Math.sin(a*53),r=(t<.57?lerp(.70,.985,t/.57):lerp(.985,1.15,(t-.57)/.43))+(.016*Math.sin(a*9+1)+.012*Math.sin(a*17)+.007*Math.sin(a*37))*t*t;L.push([Math.cos(a)*r,h*k-.01,-Math.sin(a)*r])}P.push(L)}M.grid(P,34,(j,i)=>[i*2.4,j*3],true);o.d_ring=M.out()}
 // 高い砂の波。1つの輪を拡大すると坂の幅まで広がって缶に見えるので、半径50〜446mの13段を作り、坂の幅(内45m・外58m)をそろえる
 for(let k=0;k<13;k++){const M=new MB(),P=[],R=50*1.2**k,n=288,nx=22;for(let j=0;j<=nx;j++){const u=j/nx,x=u<.4?lerp(-45,0,u/.4):lerp(0,58,(u-.4)/.6),b=x<0?((x+45)/45)**1.5:(1+Math.cos((x/58)**.80*3.14159))/2,g=x>0?b*(1.3-b)*1.6:0,L=[];
  for(let i=0;i<=n;i++){const a=i/n*6.28319,s1=Math.sin(a*9+1+Math.sin(a*2)*1.2),s2=Math.sin(a*19+x*.030+Math.sin(a*5)*.9),s3=Math.sin(a*43-x*.045+Math.sin(a*11)),hk=1+.085*Math.sin(a*5+.7)+.055*Math.sin(a*11+2)+.035*s2+.018*s3,r=R+x+5*Math.sin(a*7+2)+g*(8*s1+5*s2+2.4*s3);L.push([Math.cos(a)*Math.max(3,r)/R,b*hk+.02*g*s3-.012,-Math.sin(a)*Math.max(3,r)/R])}P.push(L)}M.grid(P,34,(j,i)=>[i/n*1000,j*4.6],true);o['d_wv'+k]=M.out()}
 // ひびの貼り紙: 円い胴用と平らな面用。uv=(横m, 高さm)
 {const M=new MB(),P=[];for(let j=0;j<=12;j++){const y=3.7+j/12*28,L=[];for(let i=0;i<=18;i++){const a=(-1+i/9)*1.5,r=lerp(8.62,8.75,Math.min(1,j/4));L.push([Math.sin(a)*r,y,-Math.cos(a)*r])}P.push(L)}M.grid(P,38,(j,i)=>[(-1+i/9)*12.9,j/12*28],true);o.d_crk=M.out()}
 {const M=new MB();face(M,[[-8.3,2.2,-9.0],[8.3,2.2,-9.0],[8.1,31,-8.75],[-8.1,31,-8.75]],38,[[-8.3,0],[8.3,0],[8.1,28],[-8.1,28]],[0,0,-1]);o.d_crkf=M.out()}
 // 砂の竜巻: 高さ1の筒。細い足元から上へ開き、芯がゆるく曲がる。uv=(まわる角度, 高さm)
 {const M=new MB(),P=[],n=30;for(let j=0;j<=26;j++){const t=j/26,r=.035+.030*Math.exp(-t*16)+.17*t**1.7+.012*Math.sin(t*17),cx=.10*Math.sin(t*3.6)*t,cz=.07*Math.sin(t*5.1+1)*t,L=[];for(let i=0;i<=n;i++){const a=i/n*6.28319;L.push([cx+Math.cos(a)*r,t,cz-Math.sin(a)*r])}P.push(L)}M.grid(P,126,(j,i)=>[i/n*6.28319,j/26*400]);o.d_twist=M.out()}
 // 吹き流しの1節と竿
 {const M=new MB();for(const s of[-1,1])face(M,[[-.03*s,-.5,0],[-.03*s,-.5,1],[-.03*s,.5,1],[-.03*s,.5,0]],36,[[-.5,0],[-.5,1],[.5,1],[.5,0]],[-s,0,0]);o.d_flag=M.out();const K=new MB();K.cyl([0,0,0],[0,1,0],1,.7,32,8,true);o.d_pole=K.out();/* 蛇の胴の1節: 先へ細る青銅の筒と、金の縁 */const J=new MB();J.cyl([0,0,0],[0,1,0],1.02,.84,32,14,false);J.cyl([0,0,0],[0,.13,0],1.10,1.06,124,14,true);o.d_snk=J.out();const V=new MB();for(const s of[-1,1])face(V,s>0?[[0,0,-.45],[.55,.10,-.62],[1.15,-.02,-.05],[.5,.06,.30],[0,0,.5]]:[[0,-.02,.5],[.5,.04,.30],[1.15,-.04,-.05],[.55,.08,-.62],[0,-.02,-.45]],32,[[.5,0],[.5,0],[.5,0],[.5,0],[.5,0]],[0,s,0]);o.d_wing=V.out()}
 /* 足場: 青銅の柱と渡し板。角と出入口だけに寄せて置く。幅22 奥7 高さ30 */{const M=new MB(),y1=30;for(const x of[-11,0,11])for(const z of[-3.5,3.5])M.cyl([x,-6,z],[x,y1+2*Math.abs(x)/11,z],.42,.36,32,6,true);for(const y of[8,16.5,25]){for(const z of[-3.5,3.5])M.cyl([-12.5,y,z],[12.5,y,z],.30,.30,32,6,true);boxAt(M,p=>[p[0],y+.55+p[1],p[2]],[12,.28,3.4],35,.55,.8)}for(const[a,b,y]of[[-11,0,0],[11,0,8],[-11,0,16.5]])M.cyl([a,y,-3.6],[b,y+8.4,-3.6],.24,.24,32,6,true);o.d_scaf=M.out()}
 return o}
// ---- 置く表 ----
// {m:[近い形,遠い形], sw:切り替えm, far:消えるm, p,q,s,t, S:道のり}
// [道のり, 塔門を立てる側, 道の中心からの距離, 倍率, 沈める深さ]
const FRAME=[[250,-1,66,.82,26],[1240,1,62,.90,30],[1960,-1,64,.84,22],[2590,1,66,.92,34],[3230,-1,62,.86,20],[10370,-1,60,.86,24],[10930,1,60,.92,34],[11480,-1,60,.84,22],[12010,1,60,.90,30],[12960,-1,60,.92,20],[17190,-1,60,.86,28],[17640,1,60,.92,34],[18090,-1,60,.84,22],[18520,1,60,.90,30],[18930,-1,60,.86,26],[19240,1,62,.96,20]];
export function place(C,F){const m=C.main,R=[],g=(x,z)=>F.height(x,z);
 const W=(s,l,y)=>{const a=at(m,s),x=a.x-a.hz*l,z=a.z+a.hx*l;return{p:[x,y===undefined?g(x,z):a.y-a.c+y,z],F:[a.hx,0,a.hz],R:[-a.hz,0,a.hx],a}};
 const put=(o)=>R.push({sw:260,far:2600,s:1,t:[1,hs(R.length,3,8),0,0],...o});
 const face_=(w,sd)=>qlook(mul(w.R,-sd),0);
 // 大通りの擁壁
 // 8枚(224m)で1区切り。4枚は高さと色をそろえた広い壁、両端は高い角の塔、残り2枚は崩れた口。飾りと足場は塔と口だけに置く
 const scaf=(s,sd,l,y,k=1)=>{const w=W(s,sd*l,y);put({S:s,m:['d_scaf'],far:900,p:w.p,q:face_(w,sd),s:k,t:[1,hs(s|0,sd,31),0,0]})};
 for(let s=A[1]+14,k=0;s<A[2]-10;s+=28,k++)for(const sd of[-1,1]){const i=k+(sd>0?5:0),c=i%8,b=i>>3,tw=c===0||c===5,br=c>5,r=hs(k,sd,3),w=W(s,sd*(WALL-3-(tw?4:0)),br?-(c===6?15+7*r:5+7*r):0);
  put({S:s,m:['d_wall','d_wallL'],sw:210,far:2300,p:w.p,q:br?qmul(face_(w,sd),qaxis([0,0,1],(r-.5)*.22)):face_(w,sd),s:tw?[1.04,c?1.30:1.46,1.35]:[1,.98,1],t:[(tw?.98:.90)+.14*hs(b,sd,5),tw||br?hs(k,sd,6):hs(b,sd,6),0,-1.7]});
  if(tw){const u=W(s,sd*(WALL+12),TER-1);put({S:s,m:['d_shrine'],far:1300,p:u.p,q:face_(u,sd),s:1.9,t:[1,hs(s,sd,9),0,0]});if(hs(b,sd,c+11)>.4)scaf(s+(c?20:-20),sd,WALL-13,0)}
  if(br)for(let j=0;j<7;j++){const h=n=>hs(k*8+j,sd,n),z=1.6+5.2*h(12)**2,u=W(s+(h(13)-.5)*34,sd*(WALL-8-22*h(14)));put({S:s,m:['d_rk'+(k+j)%3],far:420+z*110,p:[u.p[0],u.p[1]+z*.15,u.p[2]],q:qmul(qaxis(UP,j*2.1+k),qaxis([1,0,0],h(15)*5)),s:[z*1.4,z*.8,z],t:[1,h(16),0,0]})}
  if(c===6){const u=W(s-10,sd*(WALL-15));put({S:s,m:['d_beam'],far:900,p:[u.p[0],u.p[1]+2,u.p[2]],q:qmul(qaxis(UP,r*6),qaxis([0,0,1],.30)),s:[1.2,1,1],t:[1,r,0,-1.6]})}}
 // 都の三段の家並み
 for(let s=A[2]+30,k=0;s<A[3]-60;s+=28,k++)for(const sd of[-1,1])for(let j=0;j<3;j++){/* 5軒(140m)で1区切り: 高さのそろった長い壁 / 高さの違う家 / 大きな1棟 / 空き地。切れ目は路地にして足場と瓦礫を寄せる */const i=k+(sd>0?2:0)+j*3,c=i%5,b=i/5|0,T=hs(b*3+j,sd,47),r=hs(k*3+j,sd,41),al=c===4;if(al&&(T<.70||r<.5)){if(r>.35&&j<2)scaf(s,sd,70+40*j,20*j-1);continue}
   if(T<.36){const w=W(s,sd*(77+40*j),20*j-2);put({S:s,m:['d_wall','d_wallL'],sw:200,far:1900,p:w.p,q:face_(w,sd),s:[1,.80+.30*hs(b*3+j,sd,48),1],t:[.92+.12*hs(b*3+j,sd,44),hs(b*3+j,sd,45),0,-1.7]});if((c===0||c===3)&&j<2){const u=W(s,sd*(92+40*j),20*(j+1)-1);put({S:s,m:['d_shrine'],far:900,p:u.p,q:face_(u,sd),s:1.7,t:[1,r,0,0]})}continue}
   if(T>.88){if(c===2){const u=W(s,sd*(92+40*j),20*j-1);put({S:s,m:['d_ob0','d_ob1'],far:2300,p:u.p,q:qmul(face_(u,sd),qaxis([0,0,1],(r-.5)*.12)),s:.72,t:[1,r,14,14]})}continue}
   const w=W(s,sd*(75+40*j),20*j-1),h=T>.70?(c===0?.80:1.55+.25*hs(b*3+j,sd,43)):c===0?1.45:.70+.60*hs(k*3+j,sd,43);put({S:s,m:r<.55?['d_house0','d_houseL0']:['d_house1','d_houseL1'],sw:200,far:1900,p:w.p,q:face_(w,sd),s:[1,h,1],t:[.88+.28*hs(k*3+j,sd,44),hs(k*3+j,sd,45),0,0]});
   if(hs(k*3+j,sd,46)>.80&&j<2){const u=W(s+6,sd*(94+40*j),20*(j+1)-1);put({S:s,m:['d_shrine'],far:900,p:u.p,q:face_(u,sd),s:1.25,t:[1,r,0,0]})}}
 // 神殿の壁
 for(let s=A[4]+14,k=0;s<A[5]-4;s+=28,k++)for(const sd of[-1,1]){const w=W(s,sd*HALL.w,0);put({S:s,m:['d_hwall','d_hwallL'],sw:190,far:1500,p:w.p,q:face_(w,sd),t:[.95+.15*hs(k,sd,3),hs(k,sd,6),62,8.2]})}
 // 神殿の火皿: 柱と柱の間、壁の像の前。112mおきに左右
 for(let s=A[4]+182,k=0;s<A[5]-90;s+=112,k++)for(const sd of[-1,1]){const w=W(s,sd*46.5,0);w.p[1]=Math.max(w.p[1],g(w.p[0],w.p[2]))-.4;put({S:s,m:['d_fire'],fire:1+k*2+(sd>0?1:0),far:1700,p:w.p,q:face_(w,sd),s:1,t:[1,hs(k,sd,98),0,0]})}
 // 門
 for(const[s,k]of GATES){const pyl=(dx,sc,tH=31)=>{for(const sd of[-1,1]){const w=W(s,sd*dx,-2);put({S:s,m:['d_pylon'],far:5200,p:w.p,q:qlook(mul(w.F,-1),0),s:[-sd*sc,sc,sc],t:[1,hs(s,sd,2),5,tH]});
    // 旗竿と吹き流し
    for(const x of[18,38,60]){const u=W(s-24*sc,sd*(dx+x*sc),0);R.push({S:s,pole:1,far:2200,p:u.p,h:150*sc,L:44+26*hs(s,x,sd),id:s*7+x*sd})}}};
  const lin=(sc)=>{const w=W(s,0,-2);put({S:s,m:['d_pylonL'],far:5200,p:w.p,q:qlook(mul(w.F,-1),0),s:[1.02*sc,sc,sc],t:[1,.4,99,-3.4]})};
  if(k==='pylon'){pyl(40,1);lin(1)}else if(k==='facade'){pyl(41,1.12,35);lin(1.06)}
  else if(k==='breach'){for(const sd of[-1,1]){const w=W(s,sd*47,-6);put({S:s,m:['d_pylon'],far:3000,p:w.p,q:qlook(w.F,0),s:[sd*.95,.98,.9],t:[1,.3+sd*.1,5,31]})}}
  else for(let i=-2;i<=2;i++){const w=W(s,i*56*1.62,-3);put({S:s,m:['d_arch'],far:4200,p:w.p,q:qlook(mul(w.F,-1),0),s:[1.62,1.5,1.5],t:[1,hs(s,i,4),0,0]})}}
 // 目印になる大きな像と遺跡。[道のり, 左右m, 形, 倍率, 向き(0=道 1=こちら 2=前), 沈める割合]
 const BIG=[[-60,-150,'hand',1.5,0,.30],[300,210,'seatB',1.5,0,.28],[770,-132,'arch',1.22,1,.17],[905,168,'seat',1.4,0,.2],[1080,-205,'head',4.1,1,.34],[1500,330,'pylon',1.1,1,.35],[2050,-250,'seat',1.7,0,.36],[2560,235,'head',2.6,0,.40],[3180,-200,'hand',2.3,0,.25],[3160,190,'seatB',1.3,1,.22],
   /* 大通りの後半: 両脇に向かい合う座像の列 */ [5480,-146,'seat',1.5,0,.04],[5489,146,'seat',1.5,0,.04],[5710,-146,'seat',1.5,0,.04],[5719,146,'seatB',1.62,0,.06],[5940,-146,'seat',1.5,0,.04],[5949,146,'seat',1.5,0,.04],[6170,-146,'seatB',1.62,0,.06],[6179,146,'seat',1.5,0,.04],[6400,-146,'seat',1.5,0,.04],[6409,146,'seatB',1.62,0,.06],[6630,-146,'seat',1.5,0,.04],[6639,146,'seat',1.5,0,.04],
  [10560,-150,'seat',1.5,0,.22],[10900,175,'head',3.4,0,.36],[11250,-120,'pylon',.9,1,.28],[11600,-190,'seatB',2.0,0,.2],[12050,170,'arch',1.5,1,.12],[12360,150,'hand',2.4,0,.2],[12700,-170,'head',3.0,0,.3],[13000,190,'seat',1.6,0,.25],
  [17250,190,'head',2.8,0,.45],[17650,-220,'seat',1.9,0,.40],[18150,240,'seatB',1.9,0,.35],[18600,-210,'hand',2.6,0,.25],[19050,220,'head',3.2,0,.42],[19440,-120,'seat',1.5,1,.08],[19440,120,'seatB',1.62,1,.08],[19720,-124,'seatB',1.5,1,.12],[19720,124,'seat',1.42,1,.10]];
 const HH={head:42,seat:84,seatB:56,hand:60,pylon:120,arch:98};
 for(const[s,l,k,sc,fc,dn]of BIG){const w=W(s,l),sd=Math.sign(l),q=qmul(qlook(norm(fc===1?mad(mul(w.F,-1),w.R,-sd*.45):mad(mul(w.R,-sd),w.F,-.55)),0),qaxis([0,0,1],(hs(s,l,4)-.5)*.22)),h=HH[k]*sc;put({S:s,m:k==='seat'?['d_seat','d_seat1']:['d_'+k],sw:520,far:5200,p:[w.p[0],w.p[1]-h*dn,w.p[2]],q,s:sc,t:k==='pylon'?[1,.5,5,31]:k==='arch'?[1,.5,0,0]:[1,hs(s,l,5),0,k==='seat'||k==='seatB'?6:0]})}
 // 地平のピラミッド
 for(const[s,l,sc]of[[1500,-1700,1.5],[2300,2100,1.25],[2900,-2600,1.9],[5200,1500,1.0],[8000,-1900,1.5],[17600,1500,1.2],[18400,-1650,1.6],[19400,2300,1.9]]){const a=at(m,clamp(s,0,C.L-1)),x=a.x-a.hz*l,z=a.z+a.hx*l;put({S:s,m:['d_pyr'],far:9000,p:[x,F.top(x,z)-22*sc,z],q:qaxis(UP,hs(s,3,3)*3),s:sc,t:[1,.5,0,0]})}
 // 大通りの塀の上に並ぶ小さな祠と、砂から出た小さな石
 // 手前の額縁: 開けた区間に、崩れた塔門と太い折れ柱を道のすぐ脇へ立てる。日を背にするので暗く抜け、奥の明るい砂煙をかこむ。柱の列がある側には置かない
 for(const[s,sd,dx,sc,dn]of FRAME){const w=W(s,sd*dx),r=hs(s,sd,33);put({S:s,m:['d_pylon'],far:3200,p:[w.p[0],w.p[1]-dn,w.p[2]],q:qmul(qlook(mul(w.F,-1),0),qaxis([0,0,1],sd*(.02+.05*r))),s:[-sd*sc,sc,sc*1.15],t:[1,r,5,31]});
  const u=W(s-26,-sd*(dx+12+10*r));put({S:s,m:r<.5?['d_col0','d_col1']:['d_stub','d_stubL'],sw:260,far:2600,p:[u.p[0],u.p[1]-(r<.5?22+20*r:4),u.p[2]],q:qmul(qlook(u.F,0),qaxis([0,0,1],(r-.5)*.16)),s:[1.5,1.15,1.5],t:[1,r,0,0]});scaf(s-16*sc,sd,dx+14,w.p[1]-(w.a.y-w.a.c),1.15);
  for(let j=0;j<9;j++){const h=n=>hs(s+j,sd,n),z=1.8+6*h(12)**2.2,v=W(s-20-50*h(13),sd*(dx-10+60*h(14)));put({S:s,m:['d_rk'+j%3],far:500+z*110,p:[v.p[0],v.p[1]+z*.12,v.p[2]],q:qmul(qaxis(UP,j*2.4),qaxis([1,0,0],h(15)*5)),s:[z*1.4,z*.85,z],t:[1,h(16),0,0]})}}
 // 足元に散った石・折れた胴・落ちた梁。半分は砂に埋もれる(比べる物と、床の間延びを防ぐ)
 {const Z=[[60,A[1]-60,46,34,190,.5],[A[1],A[2],17,33,80,.9],[A[2],A[3]-60,19,30,70,.85],[A[3],A[4]-60,24,32,150,.85],[A[4]+20,A[5]-20,21,24,38,.8],[A[5]+40,C.L-40,34,30,190,.7]];let n=0;for(const[s0,s1,st,l0,l1,pr]of Z)for(let s=s0;s<s1;s+=st)for(const sd of[-1,1]){n++;if(hs(n,1,91)>pr)continue;const l=sd*lerp(l0,l1,hs(n,2,91)**1.4),w=W(s+st*hs(n,3,91),l),a=hs(n,4,91)*6.283,b=(hs(n,5,91)-.5)*.5,h=hs(n,6,91),big=hs(n,7,91);
   if(big>.86)put({S:s,m:['d_beam'],far:520,p:[w.p[0],w.p[1]-1.5-2*h,w.p[2]],q:qmul(qaxis(UP,a),qaxis([0,0,1],b*.7)),s:[.7,.62,.62],t:[1,h,0,-1.6]});
   else if(big>.74){const u=qmul(qaxis(UP,a),qaxis([1,0,0],1.42+b*.5)),o=qrot(u,[0,46+14,0]);put({S:s,m:['d_colC'],far:560,p:[w.p[0]-o[0],w.p[1]+2.6-o[1],w.p[2]-o[2]],q:u,s:.92,t:[1,h,0,0]})}
   else for(let j=0,m=1+(h*4|0);j<m;j++){const c=2.2*(.25+hs(n,8+j,91)**2*1.5),d=5*j*hs(n,20+j,91);const x=w.p[0]+Math.cos(a+j*2.1)*d,z=w.p[2]+Math.sin(a+j*2.1)*d;put({S:s,m:['d_rk'+(n+j)%3],far:300+c*90,p:[x,g(x,z)+c*.18,z],q:qmul(qaxis(UP,a*j+h*9),qaxis([1,0,0],h*5+j)),s:[c*1.25,c*.85,c],t:[1,hs(n,30+j,91),0,0]})}}}
 // 遺跡のかたまり: 砂丘の海・砂嵐・王の尾根の両脇。5つの型を続けて同じにしない。壁の角・門・折れた柱の列・家・旗
 {let last=[-1,-1],n=0;for(const[s0,s1,st,L0=100,L1=95]of[[150,A[1]-160,205],[A[3]+120,A[4]-200,132],[A[5]+330,19200,150],/* 2列目: 砂丘の中ほど */[330,A[1]-240,310,300,280],[A[5]+260,19500,205,270,330],/* 砂嵐の中の2列目: 霞んだ影絵になる */[A[3]+70,A[4]-240,205,235,210]])for(let s=s0;s<s1;s+=st)for(const sd of[-1,1]){n++;const h=j=>hs(n,j,57),S_=s+(h(0)-.5)*st*.7;if(h(1)<.14||BIG.some(b=>Math.sign(b[1])===sd&&Math.abs(b[0]-S_)<105)||GATES.some(b=>Math.abs(b[0]-S_)<120)||FRAME.some(b=>Math.abs(b[0]-S_)<85))continue;
   let k=h(2)*5|0;if(k===last[sd>0?1:0])k=(k+1+(h(3)*3|0))%5;last[sd>0?1:0]=k;const w=W(S_,sd*(L0+L1*h(4)**1.5)),yaw=(h(5)-.5)*1.5,sc=1.15+.85*h(6),b0=norm(add(mul(w.R,-sd*Math.cos(yaw)),mul(w.F,-.35+Math.sin(yaw)))),bx=[-b0[2],0,b0[0]];
   // かたまりの中の1つ。u=横 v=手前(道の側) dn=沈める高さ a=足す向き tl=傾き
   const it=(m,u,v,dn,a,s_,t,o={})=>{const x=w.p[0]+bx[0]*u+b0[0]*v,z=w.p[2]+bx[2]*u+b0[2]*v;put({S:S_,m,sw:230,far:2300,p:[x,g(x,z)-dn,z],q:qmul(qmul(qlook(b0,0),qaxis(UP,a)),qaxis([0,0,1],(o.tl||0)+(hs(n,m[0].length+(u|0),58)-.5)*.10)),s:s_,t:t||[.9+.2*h(7),hs(n,u|0,59),0,0],...o.o})},pole=(u,v,H)=>{const x=w.p[0]+bx[0]*u+b0[0]*v,z=w.p[2]+bx[2]*u+b0[2]*v;R.push({S:S_,pole:1,far:1800,p:[x,g(x,z)-3,z],h:H,L:26+20*h(8),id:n*13.7+u})},wt=[1,h(9),0,-1.7];
   if(k===0){for(let j=0;j<3;j++)it(['d_wall','d_wallL'],(j-1)*27*sc,0,(3+13*hs(n,j,60))*sc,0,[sc,sc,sc],wt);it(['d_wall','d_wallL'],41*sc,-15*sc,9*sc,1.5708,[sc,sc,sc],wt);it(['d_stub','d_stubL'],-30*sc,34,9,h(10)*6,[.9,.75,.9]);pole(16,22,74+30*h(11));pole(-9,24,60+30*h(12))}
   else if(k===1){it(['d_arch'],0,0,16*sc,0,.62*sc,[1,h(13),0,0]);it(['d_stub','d_stubL'],36*sc,9,18+20*h(14),1,[.9,.8,.9]);it(['d_beam'],-26*sc,16,1,.7,[1.1,.8,.8],[1,h(15),0,-1.6],{tl:.38});it(['d_wall','d_wallL'],-44*sc,-6,12*sc,.25,[sc,sc,sc],wt);pole(24*sc,26,82)}
   else if(k===2){const m=4+(h(16)*2|0);for(let j=0;j<m;j++){const q=hs(n,j,61);it(q<.45?['d_stub','d_stubL']:['d_col0','d_col1'],(j-m/2+.5)*25,6*(q-.5),q<.45?8+22*q:14+46*hs(n,j,62),q*6,q<.45?[.85,.8,.85]:[.82,.72,.82],[1,q,0,0],{tl:(q-.5)*.12})}it(['d_beam'],8,17,0,h(17)*3,[1,.8,.8],[1,.3,0,-1.6],{tl:.12})}
   else if(k===3){for(let j=0;j<4;j++){const q=hs(n,j,63);it(['d_house'+(j&1),'d_houseL'+(j&1)],(j-1.5)*31+8*q,-26*(j%2)-10*q,1+9*q,(q-.5)*.9,[1.05,.9+.7*q,1.05])}it(['d_shrine'],-6,30,1,.3,1.7);pole(30,20,58)}
   else{it(['d_seatB'],0,0,8+10*h(18),0,.95+.35*h(19),[1,h(9),0,6]);it(['d_wall','d_wallL'],-46,-22,8,.12,[1.5,1.35,1.5],wt);it(['d_wall','d_wallL'],44,-24,17,-.2,[1.5,1.35,1.5],wt);it(['d_ob0','d_ob1'],-34,20,22+18*h(20),0,.62,[1,.5,14,14],{tl:(h(21)-.5)*.3});pole(33,18,70)}
   for(let j=0;j<15;j++){const u=(hs(n,j,64)-.5)*150,v=-16+70*hs(n,j,65)**1.3,c=1.3+5.4*hs(n,j,66)**2.6,x=w.p[0]+bx[0]*u+b0[0]*v,z=w.p[2]+bx[2]*u+b0[2]*v;put({S:S_,m:['d_rk'+(n+j)%3],far:380+c*110,p:[x,g(x,z)+c*.15,z],q:qmul(qaxis(UP,j*2.3+n),qaxis([1,0,0],h(22)*5+j)),s:[c*1.3,c*.85,c],t:[1,hs(n,j,67),0,0]})}
   for(let j=0;j<4;j++){const u=(j-1.5)*36+(hs(n,j,68)-.5)*20,z_=5+7*hs(n,j,69);it(['d_mound'],u,z_,1.2,(hs(n,j,70)-.5)*.8,[17+9*hs(n,j,71),4+6*hs(n,j,72),12+6*hs(n,j,73)],[1,hs(n,j,74),0,0],{o:{far:900}})}
   if(h(23)>.35){const u=(h(24)-.5)*70,qd=qmul(qaxis(UP,h(25)*6),qaxis([1,0,0],1.46)),o=qrot(qd,[0,60,0]),x=w.p[0]+bx[0]*u+b0[0]*40,z=w.p[2]+bx[2]*u+b0[2]*40;put({S:S_,m:['d_colC'],far:800,p:[x-o[0],g(x,z)+3-o[1],z-o[2]],q:qd,s:.95,t:[1,h(26),0,0]})}}
  // 巨像へ続く参道: 砂に見え隠れする塀と、間をあけて立つ折れた柱・方尖柱・小さな祠
  for(let s=A[5]+2040,k=0;s<C.L-24;s+=32,k++)for(const sd of[-1,1]){const r=hs(k,sd,81);if(r>.13){const w=W(s,sd*(92+4*hs(k,sd,82)));put({S:s,m:['d_wall','d_wallL'],sw:230,far:2600,p:[w.p[0],w.p[1]-33*(.12+.62*r*r),w.p[2]],q:qmul(face_(w,sd),qaxis([0,0,1],(hs(k,sd,83)-.5)*.10)),s:1.18,t:[.9+.2*r,hs(k,sd,84),0,-1.7]})}
   for(let j=0;j<3;j++){const c=1.4+4.2*hs(k*3+j,sd,85)**2.4,w=W(s+32*hs(k*3+j,sd,86),sd*(70+44*hs(k*3+j,sd,87)));put({S:s,m:['d_rk'+(k+j)%3],far:380+c*110,p:[w.p[0],w.p[1]+c*.15,w.p[2]],q:qmul(qaxis(UP,k*1.7+j),qaxis([1,0,0],j*2+k)),s:[c*1.3,c*.85,c],t:[1,hs(k,j,88),0,0]})}
   if(k%4===(sd>0?1:3)){const w=W(s+10,sd*78),q_=hs(k,sd,89),t=(hs(k,sd,90)-.5)*.16,Y=(m,dn,sc,tt)=>put({S:s,m,sw:260,far:2600,p:[w.p[0],w.p[1]-dn,w.p[2]],q:qmul(face_(w,sd),qaxis([0,0,1],t)),s:sc,t:tt});if((k>>2)%3===0)Y(['d_ob0','d_ob1'],8+26*q_,.72,[1,q_,14,14]);else if((k>>2)%3===1){Y(['d_stub','d_stubL'],3+16*q_,[1,1,1],[1,q_,0,0]);const o=W(s-22,sd*84);put({S:s,m:['d_beam'],far:900,p:[o.p[0],o.p[1]+1,o.p[2]],q:qmul(qaxis(UP,q_*6),qaxis([0,0,1],.34)),s:[1.2,.9,.9],t:[1,q_,0,-1.6]})}else{Y(['d_shrine'],1,2.1,[1,q_,0,0]);const o=W(s+2,sd*70);R.push({S:s,pole:1,far:1900,p:[o.p[0],o.p[1]-2,o.p[2]],h:66+16*q_,L:26+12*q_,id:s*3+sd})}}}
  // 胴のない巨像の足と、砂に落ちた胸と腕 (この先で歩いている巨像と同じ石)
  for(const[s,l,sc,yw]of[[2380,-176,1.15,.5],[11920,-168,1.35,.4],[17480,176,1.3,-.5],[18880,-190,1.5,.35]]){const w=W(s,l),sd=Math.sign(l),b0=norm(add(mul(w.R,-sd),mul(w.F,-.8+yw))),bx=[-b0[2],0,b0[0]],q=qlook(b0,0),y=g(w.p[0],w.p[2])+4*sc,o={S:s,sw:9e3,far:3200,s:sc};
   for(const e of[-1,1]){const x=w.p[0]+bx[0]*e*20*sc,z=w.p[2]+bx[2]*e*20*sc;put({...o,m:['d_foot'],p:[x,y,z],q,t:[1,.4+.2*e,0,0]});put({...o,m:['d_shin'],p:[x,y+(e>0?52:40)*sc,z],q:qmul(q,qaxis([1,0,0],e>0?.03:-.05)),t:[1,.5+.2*e,0,0]})}
   const c=W(s+92*sc,l-sd*16);put({...o,m:['d_farm'],p:[c.p[0],c.p[1]+3*sc,c.p[2]],q:qmul(qlook(c.R,0),qaxis([1,0,0],1.42)),t:[1,.7,0,0]});if(sc>1.2){const e=W(s-96*sc,l+sd*34);put({...o,m:['d_chest'],p:[e.p[0],e.p[1]-20*sc,e.p[2]],q:qmul(qlook(norm(add(mul(e.R,-sd),mul(e.F,-.4))),0),qmul(qaxis([1,0,0],-.35),qaxis([0,0,1],.42))),t:[1,.61,0,0]})}}}
 // 円形戦の窪地をかこむ遺跡
 {const A_=C.AC;for(let i=0;i<14;i++){const a=i/14*6.2832+.2,r=520+90*hs(i,5,5),x=A_[0]+Math.cos(a)*r,z=A_[2]+Math.sin(a)*r,k=['seat','pylon','head','ob0','seatB','arch','hand'][i%7],sc=[1.7,.95,3.4,1.5,1.7,1.4,2.4][i%7],h=(HH[k]||100)*sc;R.push({S:1e9,m:k==='seat'?['d_seat','d_seat1']:['d_'+k],sw:300,far:3000,p:[x,g(x,z)-h*.28,z],q:qmul(qlook([-Math.cos(a),0,-Math.sin(a)],0),qaxis([0,0,1],(hs(i,2,2)-.5)*.2)),s:sc,t:k==='pylon'?[1,.5,5,31]:k==='ob0'?[1,.5,14,14]:[1,hs(i,6,6),0,k==='seat'||k==='seatB'?6:0]})}}
 // 窪地の外から地平まで: 列柱・水道橋・門と壁・家並み・方尖柱と像、その奥に3つのピラミッド。参道の向きは空ける
 {const A_=C.AC,e=at(m,C.L-2),a0=Math.atan2(e.z-A_[2],e.x-A_[0]),ty=(x,z)=>F.top(x,z);for(let i=0;i<34;i++){const a=a0+(i+.5)/34*6.2832+(hs(i,1,95)-.5)*.12,da=Math.abs(Math.atan2(Math.sin(a-a0),Math.cos(a-a0)));if(da<.34)continue;const r=770+1250*hs(i,2,95)**1.2,cx=A_[0]+Math.cos(a)*r,cz=A_[2]+Math.sin(a)*r,yw=a+1.5708+(hs(i,3,95)-.5)*1.1,ux=[Math.cos(yw),0,Math.sin(yw)],vx=[-ux[2],0,ux[0]],it=(m,u,v,dn,s_,t,ry=0)=>{const x=cx+ux[0]*u+vx[0]*v,z=cz+ux[2]*u+vx[2]*v;put({S:1e9,m,sw:0,far:5200,p:[x,ty(x,z)-dn,z],q:qmul(qmul(qlook(vx,0),qaxis(UP,ry)),qaxis([0,0,1],(hs(i,u|0,96)-.5)*.10)),s:s_,t})},h=j=>hs(i,j,97),k=i%5;
   if(k===0)for(let j=0;j<8;j++){const q=h(j);it([q<.3?'d_stubL':'d_col1'],(j-3.5)*29,0,q<.3?6+20*q:10+40*q*q,[1.1,1,1.1],[1,q,0,0],q*6);if(j<7&&h(j+20)>.55)it(['d_wallL'],(j-3)*29,16,8+16*h(j+30),[1,1.1,1],[1,q,0,-1.7])}
   else if(k===1)for(let j=0;j<6;j++){if(h(j)<.16)continue;it(['d_arch'],(j-2.5)*56*1.35,0,8+14*h(j+9),1.35,[1,h(j),0,0])}
   else if(k===2){for(const o of[-1,1])it(['d_pylonL'],o*52,0,14+20*h(o+4),[.62,.72,.8],[1,h(3),99,-3.4]);for(let j=0;j<7;j++)it(['d_wallL'],(j-3)*42+(j<3?-60:60),-22,4+20*h(j+9),[1.5,1.4,1.5],[1,h(j),0,-1.7])}
   else if(k===3)for(let j=0;j<12;j++)it(['d_houseL'+(j&1)],((j%6)-2.5)*35+9*h(j),(j>5?40:0)+12*h(j+12),1+12*h(j+24),[1.15,.9+.9*h(j+30),1.15],[1,h(j+3),0,0],(h(j+6)-.5)*.7);
   else{for(const o of[-1,1])it(['d_ob1'],o*34,0,6+26*h(o+5),.95,[1,h(o+6),14,14]);it(['d_seat1'],0,-46,14+16*h(9),1.7,[1,h(8),0,6]);for(let j=0;j<4;j++)it(['d_wallL'],(j-1.5)*44,-80,8+14*h(j+9),[1.55,1.5,1.5],[1,h(j),0,-1.7])}}
  for(const[da,r,sc]of[[2.72,2700,2.0],[2.46,3350,1.5],[-2.66,2950,1.75],[1.5,2500,1.3],[-1.35,2700,1.6]]){const x=A_[0]+Math.cos(a0+da)*r,z=A_[2]+Math.sin(a0+da)*r;put({S:1e9,m:['d_pyr'],sw:0,far:9000,p:[x,ty(x,z)-20*sc,z],q:qaxis(UP,da*3+.4),s:sc,t:[1,.5,0,0]})}}
 R.sort((a,b)=>a.S-b.S);return R}
// ---- 動かないメッシュ ----
export function statics(F,lay){const C=course(),m=C.main,out=[],g=(x,z)=>F.height(x,z),pt=(s,l,y)=>{const a=at(m,s);return[a.x-a.hz*l,a.y-a.c+y,a.z+a.hx*l]};
 const emit=(M,far,o={})=>{if(!M.n)return;const q=M.out();out.push({...q,far,...o})};
 // 参道: 砂に見え隠れする敷石
 for(const[s0,s1,y]of[[A[1]-120,A[2],1.05],[A[4],A[5],.95],[A[5]+1560,C.L-8,1.0]])for(let s=s0;s<s1;s+=280){const M=new MB(),P=[];for(let j=0;j<=20;j++){const q=Math.min(s+j*14,s1),L=[];for(let i=0;i<=6;i++)L.push(pt(q,-17+i*34/6,y));P.push(L)}M.grid(P,37,(j,i)=>[Math.min(s+j*14,s1),-17+i*34/6]);emit(M,1300,{ns:1})}
 // 流れ落ちる砂。塀の上から垂れ、下の砂山の面に沿って広がる
 const river=(P,w,M)=>{const T=P.length,G=[];let L=0;const D=[];for(let j=0;j<T;j++){L+=j?len(sub(P[j].p,P[j-1].p)):0;D.push(L);const a=P[j],row=[];for(let i=0;i<=8;i++){const u=-1+i/4;row.push(add(mad(a.p,a.x,u*w*a.w),mul(a.n,(1-u*u)*1.1)))}G.push(row)}M.grid(G,126,(j,i)=>[(-1+i/4)*8,D[j]])};
 for(const[a0,a1,W,H,off]of[[A[1]+60,A[2]-60,WALL,TER,0],[A[2]+80,A[3]-120,150,44,37]])for(let k=Math.floor(a0/112);k<a1/112;k++)for(const sd of[-1,1]){const q=spill(k,sd);if(!q)continue;const s=q[0]-off;if(s<a0||s>a1)continue;const M=new MB(),wd=5+5*hs(k,sd,71),n=hs(k,sd,72)>.6?2:1;
   for(let e=0;e<n;e++){const S=s+(e?wd*2.6:0),a=at(m,S),X=[a.hx*sd,0,a.hz*sd],O=[-a.hz*-sd,0,a.hx*-sd],top=W===WALL?TER+3.2:62,P=[],lip=W===WALL?W-6:W-2;
    for(let j=0;j<=6;j++){const l=lip+16-j*16/6;P.push({p:pt(S,sd*l,top+(W===WALL?1.4*(1-j/6):2*(1-j/6))),x:X,n:UP,w:.75+.25*(1-j/6)})}
    let x=lip,y=top,v=0;for(let j=0;j<40;j++){v+=.55;x-=.42;y-=v;const w=pt(S,sd*x,0),h=g(w[0],w[2])-w[1]+.5;if(y<=h){y=h;P.push({p:pt(S,sd*x,y),x:X,n:norm(add(UP,O)),w:.85+.02*j});break}P.push({p:pt(S,sd*x,y),x:X,n:O,w:.78+.012*j})}
    for(let j=1;j<=9;j++){x-=4.4;const w=pt(S,sd*x,0);P.push({p:[w[0],g(w[0],w[2])+.55*(1-j/10),w[2]],x:X,n:UP,w:1+.16*j})}
    river(P,wd,M)}emit(M,1500,{c:pt(s,sd*W,TER)})}
 // 神殿の天井: 太い梁の格子。ところどころ抜けて空が見える
 {const s0=A[4],s1=A[5]-6,H=HALL.h,hole=(s,l)=>{const k=Math.round((s-s0-HOLE.first)/HOLE.step);if(k<0||HOLE.first+k*HOLE.step>s1-s0-330)return false;const c=k&1?-14:14,dx=(s-s0-HOLE.first-k*HOLE.step)/(HOLE.l*.5),dz=(l-c)/(HOLE.w*.5),a=Math.atan2(dz,dx);return Math.hypot(dx,dz)<1+.22*Math.sin(a*3+k)+.14*Math.sin(a*7+k*2)};
  for(let s=s0;s<s1;s+=196){const M=new MB(),E=Math.min(s1,s+196);const at_=(S,l,y)=>p=>pt(S+p[2],l+p[0],y+p[1]);
   for(const l of[-40,40])for(let q=s;q<E;q+=28)boxAt(M,at_(q+14,l,H-2.6),[5.4,3.6,14.02],35,.62,.80);
   for(let q=s+(s===s0?0:14);q<E;q+=28)for(const[a,b]of[[-60,-45],[-45,-15],[-15,15],[15,45],[45,60]]){if(hole(q,(a+b)/2)&&hs(q|0,a,5)<.8)continue;boxAt(M,at_(q,(a+b)/2,H+.8),[(b-a)/2+.02,2.6,2.8],35,.50,.72)}
   for(let q=s;q<E;q+=7)for(let l=-60;l<60;l+=7.5){if(hole(q+3.5,l+3.75))continue;const j=hs(q|0,l|0,9)*.9,ed=[[7,0],[-7,0],[0,7.5],[0,-7.5]].some(([a,b])=>hole(q+3.5+a,l+3.75+b));boxAt(M,at_(q+3.5,l+3.75,H+6+j*.4),[3.8,2.4+j*.5+(ed?1.2*hs(q|0,l|0,12):0),3.55],ed?121:35,.42,.55)}
   emit(M,2400)}
  // 屋根の上の砂。外から見た時に溝に見えないように覆う
  for(let s=s0-8;s<s1;s+=280){const M=new MB(),P=[];for(let j=0;j<=20;j++){const q=Math.min(s1,s+j*14),L=[];for(let i=0;i<=16;i++){const l=-70+i*8.75,w=pt(q,l,0),h=hole(q,l)||hole(q+7,l);L.push(h?null:pt(q,l,H+9.4+2*hs(j,i,2)))}P.push(L)}
   for(let j=0;j<20;j++)for(let i=0;i<16;i++){const Q=[P[j][i],P[j][i+1],P[j+1][i+1],P[j+1][i]];if(Q.some(p=>!p))continue;face(M,Q,34,[[i*8,j*14],[i*8+8,j*14],[i*8+8,j*14+14],[i*8,j*14+14]],UP)}emit(M,3000,{ns:0})}
  // 穴から落ちる砂の帯
  for(let k=0;HOLE.first+k*HOLE.step<s1-s0-330;k++){const M=new MB(),S=s0+HOLE.first+k*HOLE.step,l0=(k&1?-14:14);for(let e=0;e<3;e++){const a=at(m,S),an=(k&1?-1:1)*(.35+2.44*hs(k,e,3)),l=l0+Math.sin(an)*HOLE.w*.52,q=S+Math.cos(an)*HOLE.l*.5,P=[],X=norm([a.hx*Math.sin(an)+a.hz*Math.cos(an)*-1,0,a.hz*Math.sin(an)+a.hx*Math.cos(an)]),N=norm(cross(X,UP));let y=H+8,v=0;const w=pt(q,l,0),fl=g(w[0],w[2])-w[1];for(let j=0;j<60&&y>fl;j++){P.push({p:pt(q,l,y),x:X,n:N,w:.55+.018*j});v+=.42;y-=v}P.push({p:pt(q,l,fl-.5),x:X,n:N,w:1.3});river(P,2.6+3*hs(k,e,4),M)}emit(M,1200)}}
 return out}
export{WIND};
