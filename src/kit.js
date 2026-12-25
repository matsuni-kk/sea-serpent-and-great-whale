// 人工物を起こす道具箱。面取り箱・回転体・管・押し出し・文字板。MBと同じ頂点形式。
import{MB}from'./meshes.js';import{norm,cross,sub,add,mul,dot}from'./math.js';import{at}from'./course.js';
const I=v=>v;
export class Kit extends MB{
 // 面の1枚。nを省くと頂点から求める
 face(P,m,uv,n){n=n||norm(cross(sub(P[1],P[0]),sub(P[2],P[0])));const b=this.n;for(let k=0;k<P.length;k++)this.vert(P[k],n,m,uv[k][0],uv[k][1]);for(let k=2;k<P.length;k++)this.tri(b,b+k-1,b+k)}
 // 面取りした箱。uvは面ごとの実寸(m)
 cb(c,h,m,b=.06,rot=I,uo=0){b=Math.min(b,h[0]*.8,h[1]*.8,h[2]*.8);const sm=b<.045&&!this.fine;if(sm)b=0;const T=p=>{const q=rot(p);return[q[0]+c[0],q[1]+c[1],q[2]+c[2]]},A=[[0,2,1],[1,0,2],[2,0,1]];
  for(const[a,u,v]of A)for(const s of[-1,1]){const P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const p=[0,0,0];p[a]=s*h[a];p[u]=x*(h[u]-b);p[v]=y*(h[v]-b);return p}),n=[0,0,0];n[a]=s;this.face(P.map(T),m,P.map(p=>[p[u]+uo+c[a===0?2:0]*0,p[v]+h[v]]),rot(n))}
  if(sm)return; // 小さい部品は面取りを省く。稜の斜面12本
  for(let a=0;a<3;a++){const u=(a+1)%3,v=(a+2)%3;for(const s of[-1,1])for(const t of[-1,1]){const mk=(w,e)=>{const p=[0,0,0];p[a]=w*(h[a]-b);p[u]=s*(h[u]-(e?b:0));p[v]=t*(h[v]-(e?0:b));return p},P=[mk(-1,0),mk(1,0),mk(1,1),mk(-1,1)],n=[0,0,0];n[u]=s*.7071;n[v]=t*.7071;this.face(P.map(T),m,P.map((p,k)=>[p[a]+uo,k>1?.05:0]),rot(n))}}}
 // 回転体。prof=[[軸方向,半径],...] 折れ目ごとに法線を分ける
 lathe(c,ax,prof,m,seg=20,uvk=1,ph=0){const d=norm(ax),x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x);let L=0;for(let j=1;j<prof.length;j++){const[z0,r0]=prof[j-1],[z1,r1]=prof[j],l=Math.hypot(z1-z0,r1-r0);if(l<1e-6)continue;const nr=(z1-z0)/l,nz=-(r1-r0)/l,b=this.n;
   for(let i=0;i<=seg;i++){const t=ph+i/seg*6.28318,C=Math.cos(t),S=Math.sin(t),e=[0,1,2].map(k=>x[k]*C+y[k]*S),n=[0,1,2].map(k=>e[k]*nr+d[k]*nz);this.vert([0,1,2].map(k=>c[k]+d[k]*z0+e[k]*r0),n,m,i/seg*6.28318*Math.max(r0,r1)*uvk,L*uvk);this.vert([0,1,2].map(k=>c[k]+d[k]*z1+e[k]*r1),n,m,i/seg*6.28318*Math.max(r0,r1)*uvk,(L+l)*uvk)}
   for(let i=0;i<seg;i++){const q=b+i*2;this.i.push(q,q+2,q+1,q+1,q+2,q+3)}L+=l}}
 rod(a,b,r,m,seg=8,cap=false){const d=sub(b,a),L=Math.hypot(...d);this.lathe(a,d,cap?[[0,0],[0,r],[L,r],[L,0]]:[[0,r],[L,r]],m,seg)}
 // 折れ線に沿う管
 pipe(P,r,m,seg=8){for(let k=1;k<P.length;k++)this.rod(P[k-1],P[k],r,m,seg)}
 bolt(c,n,r,m,h=r*.7){this.lathe(c,n,[[0,r],[h*.8,r],[h,r*.75],[h,0]],m,6)}
 // 凸多角形の押し出し。poly=[[a,b]..] f(a,b,z)→点
 prism(poly,z0,z1,m,f){const n=poly.length;let L=0;const N=(P)=>norm(cross(sub(P[1],P[0]),sub(P[2],P[0]))),cen=[0,1].map(k=>poly.reduce((s,p)=>s+p[k],0)/n),C=f(cen[0],cen[1],(z0+z1)/2);
  const put=(P,uv)=>{let q=N(P);const c=P.reduce((s,p)=>add(s,p),[0,0,0]).map(v=>v/P.length);if(dot(q,sub(c,C))<0)q=mul(q,-1);this.face(P,m,uv,q)};
  for(let k=0;k<n;k++){const a=poly[k],b=poly[(k+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);put([f(...a,z0),f(...b,z0),f(...b,z1),f(...a,z1)],[[L,0],[L+l,0],[L+l,z1-z0],[L,z1-z0]]);L+=l}
  for(const z of[z0,z1])put(poly.map(p=>f(...p,z)),poly.map(p=>[p[0],p[1]]))}
 // 文字列。1文字1枚で uv.x=字の番号*2+横, uv.y=色番号*2+縦
 text(s,c,u,v,h,col=0,m=98){const w=h*.62,n=norm(cross(u,v)),W=s.length*w;for(let k=0;k<s.length;k++){const g=GL.indexOf(s[k]);if(g<0||s[k]===' ')continue;const x=-W/2+k*w+w*.06,P=[[x,-h/2],[x+w*.88,-h/2],[x+w*.88,h/2],[x,h/2]].map(([a,b])=>[0,1,2].map(i=>c[i]+u[i]*a+v[i]*b));const X=g*2,Y=col*2;this.face(P,m,[[X,Y],[X+1,Y],[X+1,Y+1],[X,Y+1]],n)}}
 // 局所座標(進行方向,上,右)で作った形を線形に沿わせて世界へ
 bend(m,s0=0){const v=this.v;for(let o=0;o<v.length;o+=9){const a=at(m,s0+v[o]),y=v[o+1],l=v[o+2],n0=v[o+3],n2=v[o+5];v[o]=a.x-a.hz*l;v[o+1]=a.y+y;v[o+2]=a.z+a.hx*l;v[o+3]=n0*a.hx-n2*a.hz;v[o+5]=n0*a.hz+n2*a.hx}return this}
 // 別の形を写して足す
 put(M,f,nf=f,mm){const b=this.n,v=M.v;for(let o=0;o<v.length;o+=9)this.vert(f([v[o],v[o+1],v[o+2]]),nf([v[o+3],v[o+4],v[o+5]]),mm??v[o+6],v[o+7],v[o+8]);for(const i of M.i)this.i.push(b+i)}
}
export const rx=a=>{const c=Math.cos(a),s=Math.sin(a);return v=>[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]};
export const ry=a=>{const c=Math.cos(a),s=Math.sin(a);return v=>[v[0]*c+v[2]*s,v[1],v[2]*c-v[0]*s]};
export const rz=a=>{const c=Math.cos(a),s=Math.sin(a);return v=>[v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]};
// 5x6の字形
export const GL='0123456789ABCDEFGHIKLMNOPRSTUVWXY->./';
const G5={0:'e/11/13/15/19/e',1:'4/c/4/4/4/e',2:'e/11/2/4/8/1f',3:'1e/1/e/1/11/e',4:'2/6/a/1f/2/2',5:'1f/10/1e/1/11/e',6:'6/8/1e/11/11/e',7:'1f/1/2/4/4/4',8:'e/11/e/11/11/e',9:'e/11/11/f/2/c',A:'4/a/11/1f/11/11',B:'1e/11/1e/11/11/1e',C:'e/11/10/10/11/e',D:'1e/11/11/11/11/1e',E:'1f/10/1e/10/10/1f',F:'1f/10/1e/10/10/10',G:'f/10/13/11/11/f',H:'11/11/1f/11/11/11',I:'e/4/4/4/4/e',K:'11/12/1c/12/11/11',L:'10/10/10/10/10/1f',M:'11/1b/15/11/11/11',N:'11/19/15/13/11/11',O:'e/11/11/11/11/e',P:'1e/11/11/1e/10/10',R:'1e/11/11/1e/12/11',S:'f/10/e/1/1/1e',T:'1f/4/4/4/4/4',U:'11/11/11/11/11/e',V:'11/11/11/a/a/4',W:'11/11/11/15/1b/11',X:'11/a/4/a/11/11',Y:'11/a/4/4/4/4','-':'0/0/e/0/0/0','>':'8/4/2/2/4/8','.':'0/0/0/0/c/c','/':'1/2/4/4/8/10'};
export const GBITS=[...GL].map(c=>G5[c].split('/').reduce((a,h,r)=>a+parseInt(h,16)*2**(r*5),0)>>>0);
