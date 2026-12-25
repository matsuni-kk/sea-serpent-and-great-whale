// 棟の壁に付ける大きな出っ張り。窓枠の細かい凹凸は飛ぶ速さでは読めないので、1〜2mの帯・柱・配管・室外機で階と部屋の大きさを見せる
// 原型に付けるので、同じ型の棟すべてに効く。near=近くだけの細かい物まで付ける
import{MT,SID,STY}from'../../citystyle.js';import{rng}from'../../math.js';import{QY}from'../../citytower.js';
const MA={steel:107,line:111,pipe:112};
// [壁の様式2種, 柱の間隔(窓いくつ分), 柱の半幅, 柱の出, 帯の間隔(階), 帯の半分の高さ, 帯の出, 室外機の割合, 縦の配管]
const K={
 low:   [['blade','conc'],4,.42,.55,3,.40,.95,.16,1],
 brick: [['brick','stone'],3,.62,.60,5,.46,1.05,.34,2],
 notch: [['neutral','blue'],5,.24,1.05,9,.95,.50,0,0],
 stack: [['neutral','blue'],6,.22,.80,6,.30,.70,0,0],
 setback:[['stone','bronze'],3,.40,1.00,8,.50,.70,.10,0]};
const bodies=B=>{const m=new Map();for(const b of B){if(b.hu<8||b.hl<8||b.hv<5)continue;const k=[b.x,b.y,b.z,b.hv].map(v=>v.toFixed(1)).join();const q=m.get(k);if(q){q.hu=Math.max(q.hu,b.hu);q.hl=Math.max(q.hl,b.hl)}else m.set(k,{...b})}return[...m.values()]};
export function dress(T,F,M,B){const k=K[T.type];if(!k)return;const[st,np,pw,po,nb,bh,bo,ac,duct]=k,S=STY[st[T.v]],frame=T.type==='notch'||T.type==='stack',m=frame?MT.frame:MT.conc,at=frame?SID[st[T.v]]:1;
 bodies(B).slice(0,5).forEach((b,bi)=>{const y0=b.y-b.hv,y1=b.y+b.hv,H=y1-y0;for(const[G,near]of[[F,0],[M,1]]){const r=rng(977+T.i*31+bi);G.at(b.x,0,b.z,b.yaw);G.id=T.id;
  // 帯: 数階ごとに棟を一周する
  const fl=S.fl,n0=Math.ceil((y0-QY)/fl)+nb;for(let j=n0;QY+j*fl<y1-fl*1.2;j+=nb){const y=QY+j*fl,ho=bo;if(T.type==='notch'){for(const e of[-1,1]){G.box(0,y,e*(b.hl+ho/2),b.hu+ho,bh,ho/2,MT.louv,SID.neutral);G.box(e*(b.hu+ho/2),y,0,ho/2,bh,b.hl,MT.louv,SID.neutral)}continue}
   for(const e of[-1,1]){G.box(0,y,e*(b.hl+ho/2),b.hu+ho,bh,ho/2,m,at);G.box(e*(b.hu+ho/2),y,0,ho/2,bh,b.hl,m,at);if(near&&!frame){G.box(0,y-bh-.16,e*(b.hl+ho*.28),b.hu+ho*.5,.17,ho*.28,m,at);G.box(e*(b.hu+ho*.28),y-bh-.16,0,ho*.28,.17,b.hl,m,at)}}}
  // 柱: 窓の割りに合わせて縦に通す
  for(const[L,W,ax]of[[b.hu*2,b.hl,0],[b.hl*2,b.hu,1]]){const n=Math.max(1,Math.round(L/S.bay)),w=L/n;for(let j=0;j<=n;j+=np){const u=Math.min(L/2-pw,Math.max(-L/2+pw,-L/2+j*w));for(const e of[-1,1])ax?G.box(e*(W+po/2),(y0+y1)/2,u,po/2,H/2-.1,pw,m,at,'yY'):G.box(u,(y0+y1)/2,e*(W+po/2),pw,H/2-.1,po/2,m,at,'yY')}
   // 室外機と、窓の下の小さな張り出し
   if(near&&ac)for(const e of[-1,1])for(let j=0;j<n;j++){if(j%np===0&&r()<.5)continue;const u=-L/2+(j+.5)*w;for(let q=1;q*fl<Math.min(H,92);q++){if(r()>ac)continue;const y=Math.ceil((y0-QY)/fl)*fl+QY+q*fl+.28,o=W+.42,big=r()<.3;if(y>y1-3)break;const hx=big?.95:.58,hy=big?.62:.40;ax?(G.box(e*o,y,u,.42,hy,hx,MA.steel,big?1:7),G.box(e*(o+.43),y,u,.02,hy*.74,hx*.56,MA.steel,1)):(G.box(u,y,e*o,hx,hy,.42,MA.steel,big?1:7),G.box(u,y,e*(o+.43),hx*.56,hy*.74,.02,MA.steel,1))}}}
  // 縦の配管: 進む向きから見える側の壁を屋上まで上がる
  for(let j=0;j<duct;j++)for(const e of[-1,1]){const u=(j?-.62:.34)*b.hl*e,R=j?.34:.62,o=b.hu+bo+R+.1;G.tube([e*o,y0,u],[e*o,y1-1,u],R,R,near?10:6,MA.pipe,0);if(near)for(let y=y0+4;y<y1-3;y+=7.6)G.box(e*(o-R*.4),y,u,R*1.1,.16,R*1.25,MA.steel,1)}
  // 頂部の蛇腹
  if(!frame){for(const[h,o]of[[.55,bo+.55],[.30,bo+.15]]){const y=y1-(o>bo+.3?.55:1.5);for(const e of[-1,1]){G.box(0,y,e*(b.hl+o/2),b.hu+o,h,o/2,m,at);G.box(e*(b.hu+o/2),y,0,o/2,h,b.hl,m,at)}}}
 }})}
// 飛行船: 屋上の空に浮く広告船。胴は下からの投光で読め、横腹に光る看板
export function airship(G,P,x,y,z,yaw,k,N,signQ,beacon){G.at(x,y,z,yaw);G.id=70+k;const L=43,R=11.2,n=18,m=22,rr=t=>R*Math.pow(Math.max(0,1-Math.abs(t)**2.3),.56),pt=(i,j)=>{const t=-1+2*i/n,a=j/m*6.28319;return[t*L,Math.sin(a)*rr(t),Math.cos(a)*rr(t)]};
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);G.quad(a,b,c,d,N.steel,8,i*4.8,j*3.2,i*4.8+4.8,j*3.2+3.2)}
 // 骨の輪と、胴の下を走る光の線
 for(const t of[-.72,-.36,0,.36,.72]){for(let j=0;j<m;j++){const s=(t+1)/2*n,a=pt(s,j),b=pt(s,j+1),q=1.012;G.beam([a[0],a[1]*q,a[2]*q],[b[0],b[1]*q,b[2]*q],.16,.16,N.steel,1)}}
 for(let i=1;i<n-1;i++){const a=pt(i,m*.75),b=pt(i+1,m*.75);G.beam([a[0],a[1]-.3,0],[b[0],b[1]-.3,0],.16,.16,N.line,k&1)}
 for(const e of[-1,1]){const w=24,h=2.86,o=R+.35;G.box(0,.6,e*(o-.2),w+.5,h+.45,.2,N.steel,1);e<0?signQ(G,[w,.6-h,-o-.05],[-w,.6-h,-o-.05],[-w,.6+h,-o-.05],[w,.6+h,-o-.05],'h',P):signQ(G,[-w,.6-h,o+.05],[w,.6-h,o+.05],[w,.6+h,o+.05],[-w,.6+h,o+.05],'h',P)}
 // 尾翼・吊り籠・推進機
 for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])G.quad([-L*.62,a*7.6,b*7.6],[-L*.98,a*4,b*4],[-L*1.10,a*13.5,b*13.5],[-L*.80,a*14.5,b*14.5],N.steel,8),G.quad([-L*.80,a*14.5,b*14.5],[-L*1.10,a*13.5,b*13.5],[-L*.98,a*4,b*4],[-L*.62,a*7.6,b*7.6],N.steel,8);
 G.cbox(3,-R-2.2,0,8.5,1.6,2.1,.5,N.steel,7);for(const e of[-1,1])e>0?G.quad([-4.6,-R-2.6,2.13],[10.4,-R-2.6,2.13],[10.4,-R-1.3,2.13],[-4.6,-R-1.3,2.13],MT.glass,SID.lobby,0,.6,15,4.6):G.quad([10.4,-R-2.6,-2.13],[-4.6,-R-2.6,-2.13],[-4.6,-R-1.3,-2.13],[10.4,-R-1.3,-2.13],MT.glass,SID.lobby,0,.6,15,4.6);
 for(const e of[-1,1]){G.beam([-10,-R+2.5,e*4],[-10,-R-1,e*9],.3,.3,N.steel,1);G.tube([-13,-R-1,e*9],[-7.5,-R-1,e*9],1.0,1.25,10,N.steel,7,3)}
 beacon(G,-L*1.05,14,0,.7);beacon(G,L*.2,-R-4.4,0,.6);G.at(0,0,0,0)}
