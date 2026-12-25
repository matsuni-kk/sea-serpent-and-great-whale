// 斜面から突き出す岩の棚。割れ目で切れた岩の塊を立体で作り、斜面の等高線に沿って並べる(面の模様では、近くで布のように見えるため)
import{Kit}from'../../kit.js';import{rng,norm,add,sub,mul,dot,cross,smooth,sat}from'../../math.js';import{n3}from'../../noise.js';import{at}from'../track.js';import{K as KF}from'./plan.js';
const T_=(1+Math.sqrt(5))/2,V0=[[-1,T_,0],[1,T_,0],[-1,-T_,0],[1,-T_,0],[0,-1,T_],[0,1,T_],[0,-1,-T_],[0,1,-T_],[T_,0,-1],[T_,0,1],[-T_,0,-1],[-T_,0,1]].map(norm),F0=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const ball=sub_=>{let V=V0,F=F0;for(let k=0;k<sub_;k++){const C=new Map();V=V.slice();const mid=(a,b)=>{const q=a<b?a*65536+b:b*65536+a;if(!C.has(q)){C.set(q,V.length);V.push(norm(add(V[a],V[b])))}return C.get(q)},G=[];for(const[a,b,c]of F){const x=mid(a,b),y=mid(b,c),z=mid(c,a);G.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}F=G}return[V,F]};
// 1つの岩棚: 同じ向きの割れ目で切れた角ばった塊を、横に長く寄せ集める。x=横(等高線) y=上 z=谷側
export function cragMesh(seed,kind,lod){const r=rng(seed),S=()=>r()*2-1,B=[],tl=.10+.16*r(),ty=S()*.3,bx=norm([Math.cos(ty),S()*.10,Math.sin(ty)]),by=norm(sub([tl*S(),1,tl*.7],mul(bx,dot([tl*S(),1,tl],bx)*.2))),bz=norm(cross(bx,by)),n=[9,8,7][kind],W=[1.0,.72,.92][kind],H=[.42,.92,.60][kind];
 for(let i=0;i<n;i++){const u=i?((i-.5)/(n-1)*2-1)*W+S()*.10:0,hy=H*(i?.42+.62*r():.8)*(1-.35*Math.abs(u)),hx=(.17+.17*r())*(kind===1?.8:1.1),hz=.26+.20*r(),c=[u,hy*.30-.12,S()*.20],P=[];for(const[a,h]of[[bx,hx],[by,hy],[bz,hz]])for(const e of[-1,1]){const q=norm(add(mul(a,e),[S()*.13,S()*.10,S()*.13]));P.push([q,h+dot(q,c)])}
  for(let j=0;j<4;j++){const q=norm([S(),.15+r()*.9,S()]),h=(Math.abs(dot(q,bx))*hx+Math.abs(dot(q,by))*hy+Math.abs(dot(q,bz))*hz)*(.66+.26*r());P.push([q,h+dot(q,c)])}B.push(P)}
 const[V,F]=ball(lod),bd=2.6+r()*1.6,R=d=>{let m=.10;for(const P of B){let a=0,b=9;for(const[q,h]of P){const k=dot(q,d);if(k>1e-6)b=Math.min(b,h/k);else if(k<-1e-6)a=Math.max(a,h/k);else if(h<0)a=9}if(b>a&&b<9)m=Math.max(m,b)}return m},D=V.map(v=>norm([v[0]*1.35,v[1],v[2]*.9])),A=D.map(d=>{let m=R(d);const p=mul(d,m),t=dot(p,by)*bd*2+n3(p[0]*2+seed,p[1]*2,p[2]*2)*.5,f=t-Math.floor(t);m*=1-.055*(1-smooth(.0,.16,f))-.02*smooth(.5,1,f);return m*(1+.050*n3(p[0]*3.1+seed,p[1]*3.1,p[2]*3.1)+.030*n3(p[0]*8.7,p[1]*8.7+seed,p[2]*8.7))});
 const nb=V.map(()=>new Set());for(const[a,b,c]of F){nb[a].add(b).add(c);nb[b].add(a).add(c);nb[c].add(a).add(b)}
 {/* 稜のぎざぎざをならす */const o=A.slice();for(let i=0;i<o.length;i++){let q=0;for(const j of nb[i])q+=o[j];A[i]=o[i]*.66+q/nb[i].size*.34}}const Q=D.map((d,i)=>mul(d,A[i]));
 // くぼみの暗さ: 周りの頂点より引っ込んでいるほど暗い
 let av=A;for(let k=0;k<Math.max(1,lod-1);k++)av=av.map((v,i)=>{let s=v;for(const j of nb[i])s+=av[j];return s/(nb[i].size+1)});const ao=A.map((v,i)=>sat(1-3.4*(av[i]-v)/av[i]));
 // 角は立て、同じ面の中だけなめらかにつなぐ
 const fn=F.map(([a,b,c])=>cross(sub(Q[b],Q[a]),sub(Q[c],Q[a]))),un=fn.map(norm),inc=V.map(()=>[]);F.forEach((f,i)=>f.forEach(v=>inc[v].push(i)));const K=new Kit(),lim=lod>3?.80:.70;
 F.forEach((f,i)=>{if(f.every(v=>Q[v][1]<-.30))return;const b=K.n;for(const v of f){let s=[0,0,0];for(const j of inc[v])if(dot(un[i],un[j])>lim)s=add(s,fn[j]);K.vert(Q[v],norm(s),126,ao[v],0)}K.tri(b,b+1,b+2)});return K.out()}
export const CRAGS=6;
export const cragSet=()=>Array.from({length:CRAGS},(_,k)=>[4,3,2,1].map(l=>cragMesh(907+k*31,k%3,l)));
// 並べる場所を決める(重いので 岩の棚を並べる.mjs が1度だけ計算し、crag_data.js へ書き出す。地形か配置表を変えたら作り直す)
// 1つ=[x,y,z,大きさ,形(-1=転がる石),谷の向き,上の傾き,横の振れ]。塊の区切りは配列で分ける
export function cragPlan(F){const C=F.course,m=C.main,r=rng(20817),out=[],g=(x,z,e=10)=>[(F.height(x+e,z)-F.height(x-e,z))/(2*e),(F.height(x,z+e)-F.height(x,z-e))/(2*e)];
 const P=(s,l)=>{const o=at(m,Math.max(0,Math.min(C.L-1,s))),x=Math.min(0,s)+Math.max(0,s-C.L+1);return[o.x+o.hx*x-o.hz*l,o.z+o.hz*x+o.hx*l,o]};
 const near=(x,z)=>{const q=F.nearest(0,x,z,{});return q.d<430||Math.hypot(x-C.AC[0],z-C.AC[2])<800};
 // 等高線に沿って歩き、岩棚を1列置く。下には崩れた石を散らす
 const run=(L,x,z,z0,n,ok)=>{let e=r()<.5?-1:1;for(let i=0;i<n;i++){const G=g(x,z,Math.max(6,z0*.5)),q=Math.hypot(G[0],G[1]);if(q<.03)break;const dn=[-G[0]/q,0,-G[1]/q],t=[-dn[2]*e,0,dn[0]*e],k=z0*(.62+.62*r())*(1-.45*Math.abs(i/(n-1||1)*2-1)),u=x+dn[0]*S1(r)*z0*.35,v=z+dn[2]*S1(r)*z0*.35;
   if(ok(u,v,k)){L.push([u-dn[0]*k*.12,F.height(u,v)-k*(.02+.16*r()),v-dn[2]*k*.12,k,((L.q??=r()*CRAGS|0)+(r()<.5?0:1))%CRAGS,Math.atan2(dn[2],dn[0]),Math.min(.8,q*.55),S1(r)*.42]);
    if(near(u,v))for(let j=0;j<3;j++){const w=k*(.6+2.6*r()*r()),b=S1(r)*k,X=u+dn[0]*w+t[0]*b,Z=v+dn[2]*w+t[2]*b,c=k*(.035+.13*r()*r());if(ok(X,Z,c))L.push([X,F.height(X,Z)-c*.25,Z,c,-1,0,0,0])}}
   const st=k*(.95+.55*r());x+=t[0]*st;z+=t[2]*st}};
 const S1=r=>r()*2-1;
 const DS=144,N=Math.ceil(C.L/DS);
 for(let i=-1;i<N+3;i++)for(const sd of[-1,1]){const s0=i*DS,o=at(m,Math.max(0,Math.min(C.L-1,s0+70))),zn=s0<3450?0:s0<7350?1:s0<11750?2:s0<15900?3:4,w=o.w,ok=(x,z,k)=>{const q=F.nearest(0,x,z,{});if(Math.abs(q.lat)<46+k*1.7)return false;return!KF.busy(q.s,q.lat,k*.9)};
  // [列の数, 左右の範囲, 大きさの範囲, 要る傾き]
  const G=[[[6,[90,330],[7,16],.07],[6,[150,480],[9,24],.28],[6,[300,700],[12,30],.32],[12,[330,1000],[24,66],.30],[7,[720,1420],[26,66],.34]],[[9,[56,130],[6,11],.75],[10,[80,300],[8,18],.55],[7,[230,620],[12,30],.36],[7,[230,1050],[20,50],.36],[7,[720,1420],[26,66],.34]],[[6,[100,340],[7,16],.07],[9,[140,430],[9,24],.28],[9,[260,700],[12,30],.32],[15,[340,960],[24,68],.28],[7,[720,1420],[26,66],.34]],[[13,[w-2,w+46],[4,8.5],.85],[9,[w,w+110],[8,18],.75],[6,[w+90,520],[14,34],.45],[4,[400,1050],[24,58],.36]],[[2,[190,340],[8,16],.1],[5,[300,700],[12,30],.32],[6,[330,1050],[20,54],.34],[7,[720,1420],[26,66],.34]]][zn];
  for(const[n,la,za,th]of G){const L=[];for(let k=0;k<n;k++){let b=null,bs=-1;for(let j=0;j<9;j++){const l=la[0]+(la[1]-la[0])*Math.pow(r(),1.25),[x,z]=P(s0+r()*DS,sd*l),q=g(x,z,14),sl=Math.hypot(q[0],q[1]);if(sl<th)continue;const y=F.height(x,z),cv=(y-(F.height(x+26,z)+F.height(x-26,z)+F.height(x,z+26)+F.height(x,z-26))/4)/9,sc=Math.min(1.4,sl)+cv+r()*.3;if(sc>bs){bs=sc;b=[x,z,l]}}if(!b)continue;run(L,b[0],b[1],za[0]+(za[1]-za[0])*r()*r()*.9+(za[1]-za[0])*.1*r(),3+r()*7|0,ok)}if(L.length)out.push(L)}}
 // 火口の縁
 const A=C.AC;for(let i=0;i<36;i++){const L=[];for(let k=0;k<21;k++){let b=null,bs=-1;for(let j=0;j<8;j++){const a=(i+r())/36*6.2832,R=545+760*Math.pow(r(),1.15),x=A[0]+Math.cos(a)*R,z=A[2]+Math.sin(a)*R,q=g(x,z,14),sl=Math.hypot(q[0],q[1]);if(sl<.22)continue;const sc=sl+r()*.4;if(sc>bs){bs=sc;b=[x,z,R]}}if(!b)continue;run(L,b[0],b[1],10+r()*r()*(b[2]>700?38:24),3+r()*7|0,(x,z,k)=>{if(Math.hypot(x-A[0],z-A[2])<520+k)return false;const q=F.nearest(0,x,z,{});return!(q.d<1200&&Math.abs(q.lat)<62+k*1.7&&q.s<C.L-1)})}if(L.length)out.push(L)}
 return out}
// 書き出しと読み戻し。16ビットの整数8つで1つ
export function pack(O){const all=O.flat(),lo=[0,1,2].map(a=>all.reduce((m,q)=>Math.min(m,q[a]),1e9)),hi=[0,1,2].map(a=>all.reduce((m,q)=>Math.max(m,q[a]),-1e9)),k=[0,1,2].map(a=>65535/(hi[a]-lo[a])),U=new Uint16Array(all.length*8);let i=0;for(const q of all){for(let a=0;a<3;a++)U[i++]=Math.round((q[a]-lo[a])*k[a]);U[i++]=Math.round(q[3]*200);U[i++]=q[4]+1;U[i++]=Math.round((q[5]/6.283185+1)%1*65535);U[i++]=Math.round(q[6]*60000);U[i++]=Math.round((q[7]+1)*30000)}return{lo,st:k.map(v=>1/v),n:O.map(L=>L.length),U}}
export function cragField(D){const b=atob(D.b),B=new Uint8Array(b.length);for(let i=0;i<b.length;i++)B[i]=b.charCodeAt(i);const U=new Uint16Array(B.buffer),O=[];let i=0;for(const n of D.n){const L=[];for(let j=0;j<n;j++,i+=8){const p=[0,1,2].map(a=>D.lo[a]+U[i+a]*D.st[a]),k=U[i+4]-1,s=U[i+3]/200;if(k<0){L.q=L.length%4;L.push([...p,s,-1]);continue}const h=U[i+5]/65535*6.283185,dn=[Math.cos(h),0,Math.sin(h)],a=U[i+7]/30000-1,up=norm(add([0,1,0],mul(dn,U[i+6]/60000))),f0=add(mul(dn,Math.cos(a)),mul([-dn[2],0,dn[0]],Math.sin(a))),f=norm(sub(f0,mul(up,dot(f0,up))));L.push([...p,s,k,cross(up,f),up,f])}O.push(L)}return O}
