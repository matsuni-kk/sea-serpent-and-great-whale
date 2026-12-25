// 地形メッシュ生成。近傍は4mボクセル(サーフェスネット)、遠景は距離に応じた高さ格子。
import{BLEND1}from'./density.js';import{n2}from'./noise.js';import{smooth,rng}from'./math.js';
export const CH=256;const PAD=1,SM=67;
const grow=(a,n)=>{const b=new a.constructor(Math.max(a.length*2,n));b.set(a);return b};
class Mesh{constructor(){this.v=new Float32Array(1<<17);this.i=new Uint32Array(1<<18);this.nv=0;this.ni=0;this.lo=1e9;this.hi=-1e9}
 vert(x,y,z,nx,ny,nz,ao){const o=this.nv*4;if(o+4>this.v.length){this.v=grow(this.v,o+4);this.b=null}if(!this.b)this.b=new Int8Array(this.v.buffer);const v=this.v;v[o]=x;v[o+1]=y;v[o+2]=z;const b=o*4+12;this.b[b]=nx*127;this.b[b+1]=ny*127;this.b[b+2]=nz*127;this.b[b+3]=ao*127;if(y<this.lo)this.lo=y;if(y>this.hi)this.hi=y;return this.nv++}
 quad(a,b,c,d){if(this.ni+6>this.i.length)this.i=grow(this.i,this.ni+6);const i=this.i;i[this.ni++]=a;i[this.ni++]=b;i[this.ni++]=c;i[this.ni++]=a;i[this.ni++]=c;i[this.ni++]=d}
 done(){return{v:this.v.slice(0,this.nv*4),i:this.i.slice(0,this.ni),lo:this.lo,hi:this.hi}}}
// 計画: どのマスをボクセルにするか、遠景タイルをどう割るか
// 面ごとの違い: F.floor=これより下は作らない高さ F.farD=遠景を作る距離(0で作らない) F.flora=false で木なし F.span(c)=その柱で調べる高さ[下,上]
export function plan(F){const m=F.course.main,FD=F.farD??17000,vox=new Map(),key=(a,b)=>a+','+b;
 for(const l of F.course.lines)for(let i=0;i<l.N;i+=4)for(let a=Math.floor((l.x[i]-BLEND1-20)/CH);a<=(l.x[i]+BLEND1+20)/CH;a++)for(let b=Math.floor((l.z[i]-BLEND1-20)/CH);b<=(l.z[i]+BLEND1+20)/CH;b++){
  const dx=Math.max(a*CH-l.x[i],0,l.x[i]-(a+1)*CH),dz=Math.max(b*CH-l.z[i],0,l.z[i]-(b+1)*CH);if(dx*dx+dz*dz<(BLEND1+20)**2){const k=key(a,b),s=l.main?i*8:l.s0+(l.s1-l.s0)*i/l.N;if(!vox.has(k)||vox.get(k).s>s)vox.set(k,{t:0,a,b,s})}}
 const far=[],D=(x,z,w)=>{let q=1e12;for(let i=0;i<m.N;i+=6){const dx=Math.max(x-m.x[i],0,m.x[i]-x-w),dz=Math.max(z-m.z[i],0,m.z[i]-z-w),d=dx*dx+dz*dz;if(d<q)q=d}return Math.sqrt(q)};
 const rec=(x,z,w)=>{const d=D(x,z,w);if(w>512&&d<w*.95){const h=w/2;rec(x,z,h);rec(x+h,z,h);rec(x,z+h,h);rec(x+h,z+h,h)}else if(d<FD){
   let full=w<=512;if(full){for(let a=x/CH;a<(x+w)/CH;a++)for(let b=z/CH;b<(z+w)/CH;b++)if(!vox.has(key(a,b)))full=false}if(!full)far.push({t:1,x,z,w,d})}};
 const W=16384;for(let x=-1;x<3;x++)for(let z=-2;z<2;z++)rec(x*W,z*W-0,W);
 return{vox:[...vox.values()],far,set:new Set(vox.keys())}}
const cols=[];const grid=new Float32Array(SM**3),vid=new Int32Array(SM**3);
// 樹木の候補
function flora(F,out,x,y,z,ny,r,far){const zone=smooth(F.xMount+300,F.xHigh-200,x)*(1-smooth(F.xBay-900,F.xBay-200,x));
 const cl=n2(x/210,z/210)+n2(x/60,z/60)*.45;if(ny>.72&&y>3&&y<560+n2(x/300,z/300)*120&&cl>-.12&&r()<zone*(far?.9:.13)*Math.min(1,(cl+.2)*2.2))out.push(x+(r()-.5)*4,y-.6,z+(r()-.5)*4,.75+r()*.75+(cl>.2?.25:0))}
export function genVoxel(F,a,b,treesOut,VX=4){const FL=F.floor??-34,sea=F.floor===undefined;if(F.flora===false)treesOut=null;const NC=CH/VX,S=NC+3;
 const x0=a*CH,z0=b*CH;let lo=1e9,hi=-1e9,feat=false;
 for(let k=0;k<S;k++)for(let i=0;i<S;i++){const c=cols[k*S+i]||(cols[k*S+i]=F.newCol());F.column(x0+(i-PAD)*VX,z0+(k-PAD)*VX,c);let t=c.H,q=c.H;for(const o of c.L)if(o.d<460&&o.t!==2)q=Math.min(q,o.y-o.c-12);if(c.F?.length){feat=true;for(const f of c.F)t=Math.max(t,f.y+150)}if(F.span){const s=F.span(c);q=s[0];t=s[1]}lo=Math.min(lo,q);hi=Math.max(hi,t)}
 if(sea&&hi<-28)return null;lo=Math.max(lo,FL);const M=new Mesh(),j0=Math.floor((lo-20)/CH),j1=Math.floor((hi+24)/CH),r=rng(a*7919+b*104729);
 for(let cy=j0;cy<=j1;cy++){const y0=cy*CH;let any=false,neg=false;
  for(let k=0;k<S;k++)for(let i=0;i<S;i++){const c=cols[k*S+i];for(let j=0;j<S;j++){const y=y0+(j-PAD)*VX;const v=y<(sea?-40:FL-40)?-20:F.density(c.x,y,c.z,c);grid[(k*S+j)*S+i]=v;if(v<0)neg=true;else any=true}}
  if(!any||!neg)continue;vid.fill(-1);const s2=S*S,G=grid;
  for(let k=0;k<S-1;k++)for(let j=0;j<S-1;j++)for(let i=0;i<S-1;i++){const p=(k*S+j)*S+i,v0=G[p],v1=G[p+1],v2=G[p+S],v3=G[p+S+1],v4=G[p+s2],v5=G[p+s2+1],v6=G[p+s2+S],v7=G[p+s2+S+1];
   const m=(v0<0)+(v1<0)+(v2<0)+(v3<0)+(v4<0)+(v5<0)+(v6<0)+(v7<0);if(m===0||m===8)continue;
   let X=0,Y=0,Z=0,n=0;const e=(A,B,ax,ay,az,d)=>{if((A<0)!==(B<0)){const t=A/(A-B);X+=ax+(d===0?t:0);Y+=ay+(d===1?t:0);Z+=az+(d===2?t:0);n++}};
   e(v0,v1,0,0,0,0);e(v2,v3,0,1,0,0);e(v4,v5,0,0,1,0);e(v6,v7,0,1,1,0);e(v0,v2,0,0,0,1);e(v1,v3,1,0,0,1);e(v4,v6,0,0,1,1);e(v5,v7,1,0,1,1);e(v0,v4,0,0,0,2);e(v1,v5,1,0,0,2);e(v2,v6,0,1,0,2);e(v3,v7,1,1,0,2);
   X/=n;Y/=n;Z/=n;const L=(q,w,t)=>q+(w-q)*t;
   let nx=L(L(v1-v0,v3-v2,Y),L(v5-v4,v7-v6,Y),Z),ny=L(L(v2-v0,v3-v1,X),L(v6-v4,v7-v5,X),Z),nz=L(L(v4-v0,v5-v1,X),L(v6-v2,v7-v3,X),Y);const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
   const x=x0+(i-PAD+X)*VX,y=y0+(j-PAD+Y)*VX,z=z0+(k-PAD+Z)*VX;
   // 近傍グリッドから遮蔽を見積もる
   let ao=1;for(const R of VX<6?[2.5,6]:[1.3,3]){const gi=Math.round(i+X+nx*R),gj=Math.round(j+Y+ny*R),gk=Math.round(k+Z+nz*R);if(gi>=0&&gj>=0&&gk>=0&&gi<S&&gj<S&&gk<S){const q=G[(gk*S+gj)*S+gi]/(R*VX*.8);ao*=.4+.6*Math.max(0,Math.min(1,q))}}
   vid[p]=M.vert(x,y,z,nx,ny,nz,ao);if(treesOut&&i>0&&k>0&&i<=NC&&k<=NC&&j>0&&j<=NC)flora(F,treesOut,x,y,z,ny,r,false)}
  for(let k=1;k<=NC;k++)for(let j=1;j<=NC;j++)for(let i=1;i<=NC;i++){const p=(k*S+j)*S+i,v=G[p]<0;
   if((G[p+1]<0)!==v){const A=vid[p],B=vid[p-S],C=vid[p-S-s2],D=vid[p-s2];v?M.quad(A,B,C,D):M.quad(A,D,C,B)}
   if((G[p+S]<0)!==v){const A=vid[p],B=vid[p-s2],C=vid[p-s2-1],D=vid[p-1];v?M.quad(A,B,C,D):M.quad(A,D,C,B)}
   if((G[p+s2]<0)!==v){const A=vid[p],B=vid[p-1],C=vid[p-1-S],D=vid[p-S];v?M.quad(A,B,C,D):M.quad(A,D,C,B)}}}
 if(!M.ni)return null;const o=M.done();return{...o,x:x0,z:z0,w:CH,near:VX<6?1:2}}
export function genFar(F,t,set,treesOut){if(F.flora===false)treesOut=null;const sea=F.floor===undefined;const N=32,c=t.w/N,M=new Mesh(),h=new Float32Array((N+3)**2),col=cols[0]||(cols[0]=F.newCol()),W=N+3;let hi=-1e9;
 for(let k=0;k<W;k++)for(let i=0;i<W;i++){const v=F.top(t.x+(i-1)*c,t.z+(k-1)*c,col);h[k*W+i]=v;if(v>hi)hi=v}
 if(sea&&hi<-20)return null;const id=new Int32Array(W*W).fill(-1),r=rng(t.x*31+t.z*17+t.w);
 const V=(i,k)=>{const p=k*W+i;if(id[p]>=0)return id[p];let nx=h[p-1]-h[p+1],nz=h[p-W]-h[p+W],ny=2*c;const l=Math.hypot(nx,ny,nz);const y=h[p],av=(h[p-1]+h[p+1]+h[p-W]+h[p+W])/4;return id[p]=M.vert(t.x+(i-1)*c,y-(c>20?2:0),t.z+(k-1)*c,nx/l,ny/l,nz/l,Math.max(.35,Math.min(1,1-(av-y)/c*1.2)))};
 for(let k=1;k<=N;k++)for(let i=1;i<=N;i++){const x=t.x+(i-1)*c,z=t.z+(k-1)*c;if(t.w<=512&&set.has(Math.floor((x+c/2)/CH)+','+Math.floor((z+c/2)/CH)))continue;const p=k*W+i;if(sea&&h[p]<-20&&h[p+1]<-20&&h[p+W]<-20&&h[p+W+1]<-20)continue;
  M.quad(V(i,k),V(i,k+1),V(i+1,k+1),V(i+1,k));
  if(treesOut&&t.w<=1024){const n=t.w<=512?3:7;for(let q=0;q<n;q++){const u=r(),v=r(),y=(h[p]*(1-u)+h[p+1]*u)*(1-v)+(h[p+W]*(1-u)+h[p+W+1]*u)*v,sx=(h[p+1]-h[p])/c,sz=(h[p+W]-h[p])/c;flora(F,treesOut,x+u*c,y,z+v*c,1/Math.sqrt(1+sx*sx+sz*sz),r,true)}}}
 // 段差隠しの裾
 const sk=c*.6,edge=(a,b)=>{if(a<0||b<0)return;const v=M.v,o=a*4,q=b*4,g=(o)=>{const n=M.b||new Int8Array(M.v.buffer);return[n[o*4+12]/127,n[o*4+13]/127,n[o*4+14]/127,n[o*4+15]/127]},ga=g(o),gb=g(q);const A=M.vert(v[o],v[o+1]-sk,v[o+2],...ga),B=M.vert(M.v[q],M.v[q+1]-sk,M.v[q+2],...gb);M.quad(a,A,B,b);M.quad(b,B,A,a)};
 for(let i=1;i<=N;i++){edge(id[W+i],id[W+i+1]);edge(id[(N+1)*W+i],id[(N+1)*W+i+1]);edge(id[i*W+1],id[(i+1)*W+1]);edge(id[i*W+N+1],id[(i+1)*W+N+1])}
 if(!M.ni)return null;return{...M.done(),x:t.x,z:t.z,w:t.w,near:0}}
// 太陽の遮蔽高さと空の開け具合を焼き込む地図(遠い影・霧の光・間接光に使う)
export function bakeRow(F,box,W,H,k0,k1){const o=new Float32Array((k1-k0)*W),c=cols[0]||(cols[0]=F.newCol());for(let k=k0;k<k1;k++)for(let i=0;i<W;i++)o[(k-k0)*W+i]=F.top(box[0]+(i+.5)*box[2]/W,box[1]+(k+.5)*box[3]/H,c);return o}
