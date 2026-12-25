// 街・橋の形を速く書き出す頂点バッファ。並びは MB と同じ 24byte。
// uv の上位桁に「棟番号」と「様式番号」を入れて頂点シェーダへ渡す(頂点形式は変えない)。u=番号*512+256+u(±255m) v=様式*1024+64+v(-60〜950m)
const H=Math.hypot;
export class Geo{
 constructor(n=2048){this.N=n;this.b=new ArrayBuffer(n*24);this.f=new Float32Array(this.b);this.s=new Int8Array(this.b);this.n=0;this.ix=new Uint32Array(n*2);this.k=0;this.id=0;this.X=0;this.Y=0;this.Z=0;this.c=1;this.d=0;this.S=1}
 // 以後の座標をこの位置・向きへ置く。局所x=進行方向 z=横 y=上
 at(x,y,z,yaw=0,S=1){this.X=x;this.Y=y;this.Z=z;this.c=Math.cos(yaw);this.d=Math.sin(yaw);this.S=S;return this}
 room(v,i){if(this.n+v>this.N){while(this.n+v>this.N)this.N*=2;const b=new ArrayBuffer(this.N*24);new Uint8Array(b).set(new Uint8Array(this.b));this.b=b;this.f=new Float32Array(b);this.s=new Int8Array(b)}if(this.k+i>this.ix.length){const q=new Uint32Array(Math.max(this.ix.length*2,this.k+i));q.set(this.ix);this.ix=q}}
 v(p,nx,ny,nz,m,a,u,v){const o=this.n*6,f=this.f,S=this.S,x=p[0]*S,z=p[2]*S;f[o]=x*this.c+z*this.d+this.X;f[o+1]=p[1]*S+this.Y;f[o+2]=-x*this.d+z*this.c+this.Z;const q=o*4+12,s=this.s;s[q]=Math.round((nx*this.c+nz*this.d)*127);s[q+1]=Math.round(ny*127);s[q+2]=Math.round((-nx*this.d+nz*this.c)*127);s[q+3]=m;f[o+4]=this.id*512+256+(u<-255?-255:u>255?255:u);f[o+5]=a*1024+64+(v<-63?-63:v>955?955:v);return this.n++}
 // 外から見て 左下a 右下b 右上c 左上d
 quad(a,b,c,d,m,at,u0=0,v0=0,u1=1,v1=1){const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=d[0]-a[0]+c[0]-b[0],y2=d[1]-a[1]+c[1]-b[1],z2=d[2]-a[2]+c[2]-b[2];let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;let l=H(nx,ny,nz);if(l<1e-12){const X=c[0]-d[0],Y=c[1]-d[1],Z=c[2]-d[2];nx=Y*z2-Z*y2;ny=Z*x2-X*z2;nz=X*y2-Y*x2;l=H(nx,ny,nz);if(l<1e-12)return}nx/=l;ny/=l;nz/=l;
  this.room(4,6);const q=this.v(a,nx,ny,nz,m,at,u0,v0);this.v(b,nx,ny,nz,m,at,u1,v0);this.v(c,nx,ny,nz,m,at,u1,v1);this.v(d,nx,ny,nz,m,at,u0,v1);const i=this.ix,k=this.k;i[k]=q;i[k+1]=q+1;i[k+2]=q+2;i[k+3]=q;i[k+4]=q+2;i[k+5]=q+3;this.k+=6}
 // 法線を頂点ごとに渡す四角(曲面用)
 quadN(a,b,c,d,na,nb,nc,nd,m,at,u0=0,v0=0,u1=1,v1=1){this.room(4,6);const q=this.v(a,...na,m,at,u0,v0);this.v(b,...nb,m,at,u1,v0);this.v(c,...nc,m,at,u1,v1);this.v(d,...nd,m,at,u0,v1);const i=this.ix,k=this.k;i[k]=q;i[k+1]=q+1;i[k+2]=q+2;i[k+3]=q;i[k+4]=q+2;i[k+5]=q+3;this.k+=6}
 tri(a,b,c,m,at,ua=[0,0],ub=[1,0],uc=[0,1]){const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=c[0]-a[0],y2=c[1]-a[1],z2=c[2]-a[2];let nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;const l=H(nx,ny,nz);if(l<1e-12)return;nx/=l;ny/=l;nz/=l;this.room(3,3);const q=this.v(a,nx,ny,nz,m,at,ua[0],ua[1]);this.v(b,nx,ny,nz,m,at,ub[0],ub[1]);this.v(c,nx,ny,nz,m,at,uc[0],uc[1]);const i=this.ix,k=this.k;i[k]=q;i[k+1]=q+1;i[k+2]=q+2;this.k+=3}
 // 箱。skip: 省く面 x X y Y z Z (小文字=負側)
 box(cx,cy,cz,hx,hy,hz,m,at=0,skip=''){const x0=cx-hx,x1=cx+hx,y0=cy-hy,y1=cy+hy,z0=cz-hz,z1=cz+hz,s=c=>skip.includes(c);
  if(!s('Z'))this.quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],m,at,x0,y0,x1,y1);if(!s('z'))this.quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],m,at,-x1,y0,-x0,y1);
  if(!s('X'))this.quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],m,at,-z1,y0,-z0,y1);if(!s('x'))this.quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],m,at,z0,y0,z1,y1);
  if(!s('Y'))this.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],m,at,x0,-z1,x1,-z0);if(!s('y'))this.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],m,at,x0,z0,x1,z1)}
 // 縁を落とした箱(上と縦の角)
 cbox(cx,cy,cz,hx,hy,hz,ch,m,at=0,bot=false){const P=rect(hx,hz,ch).map(p=>[p[0]+cx,p[1]+cz]),Q=rect(hx-ch,hz-ch,ch*.6).map(p=>[p[0]+cx,p[1]+cz]);this.walls(P,cy-hy,P,cy+hy-ch,m,at);this.walls(P,cy+hy-ch,Q,cy+hy,m,at);this.cap(Q,cy+hy,1,m,at);if(bot)this.cap(P,cy-hy,-1,m,at)}
 // 多角形の側面。Pは rect()/ring() の向き
 walls(P,y0,Q,y1,m,at=0,U=null){const n=P.length;let u=U?U.u0:0;const vf=typeof y1==='function';for(let i=0;i<n;i++){const j=(i+1)%n,a=P[i],b=P[j],L=H(b[0]-a[0],b[1]-a[1]);if(L<1e-5&&H(Q[j][0]-Q[i][0],Q[j][1]-Q[i][1])<1e-5)continue;const w=U?U.w[i]:L;this.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[Q[j][0],y1,Q[j][1]],[Q[i][0],y1,Q[i][1]],m,at,u,y0,u+w,y1);u+=w}}
 cap(P,y,up,m,at=0){const n=P.length;let x=0,z=0;for(const p of P){x+=p[0];z+=p[1]}x/=n;z/=n;this.room(n+1,n*3);const o=this.v([x,y,z],0,up,0,m,at,x,z);for(const p of P)this.v([p[0],y,p[1]],0,up,0,m,at,p[0],p[1]);const I=this.ix;for(let i=0;i<n;i++){const j=(i+1)%n;I[this.k++]=o;I[this.k++]=up>0?o+1+i:o+1+j;I[this.k++]=up>0?o+1+j:o+1+i}}
 // 2点を結ぶ角材。w=横 h=縦
 beam(a,b,w,h,m,at=0,caps=false,up=[0,1,0]){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const L=H(dx,dy,dz);if(L<1e-6)return;dx/=L;dy/=L;dz/=L;if(Math.abs(dx*up[0]+dy*up[1]+dz*up[2])>.97)up=[1,0,0];let sx=dy*up[2]-dz*up[1],sy=dz*up[0]-dx*up[2],sz=dx*up[1]-dy*up[0];const l=H(sx,sy,sz);sx/=l;sy/=l;sz/=l;const tx=sy*dz-sz*dy,ty=sz*dx-sx*dz,tz=sx*dy-sy*dx;
  const q=(p,i,j)=>[p[0]+sx*i*w+tx*j*h,p[1]+sy*i*w+ty*j*h,p[2]+sz*i*w+tz*j*h],C=[[-1,-1],[-1,1],[1,1],[1,-1]];for(let i=0;i<4;i++){const s=C[i],t=C[(i+1)%4],W=(i&1?w:h)*2;this.quad(q(a,s[0],s[1]),q(a,t[0],t[1]),q(b,t[0],t[1]),q(b,s[0],s[1]),m,at,0,0,W,L)}
  if(caps){this.quad(q(a,1,-1),q(a,1,1),q(a,-1,1),q(a,-1,-1),m,at,0,0,h*2,w*2);this.quad(q(b,-1,-1),q(b,-1,1),q(b,1,1),q(b,1,-1),m,at,0,0,h*2,w*2)}}
 tube(a,b,ra,rb,seg,m,at=0,cap=0){let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const L=H(dx,dy,dz);if(L<1e-6)return;dx/=L;dy/=L;dz/=L;const up=Math.abs(dy)>.95?[1,0,0]:[0,1,0];let sx=dy*up[2]-dz*up[1],sy=dz*up[0]-dx*up[2],sz=dx*up[1]-dy*up[0];const l=H(sx,sy,sz);sx/=l;sy/=l;sz/=l;const tx=dy*sz-dz*sy,ty=dz*sx-dx*sz,tz=dx*sy-dy*sx,o=this.n,R=[];this.room(seg*2+2,seg*6);
  for(let i=0;i<=seg;i++){const t=i/seg*6.28318531,c=Math.cos(t),s=Math.sin(t),nx=sx*c+tx*s,ny=sy*c+ty*s,nz=sz*c+tz*s;R.push([nx,ny,nz]);this.v([a[0]+nx*ra,a[1]+ny*ra,a[2]+nz*ra],nx,ny,nz,m,at,t*ra,0);this.v([b[0]+nx*rb,b[1]+ny*rb,b[2]+nz*rb],nx,ny,nz,m,at,t*ra,L)}
  const I=this.ix;for(let i=0;i<seg;i++){const q=o+i*2;I[this.k++]=q;I[this.k++]=q+2;I[this.k++]=q+3;I[this.k++]=q;I[this.k++]=q+3;I[this.k++]=q+1}
  for(const[on,p,r,s]of[[cap&1,a,ra,-1],[cap&2,b,rb,1]])if(on&&r>.001){this.room(seg+2,seg*3);const c=this.v(p,dx*s,dy*s,dz*s,m,at,0,0);for(let i=0;i<=seg;i++)this.v([p[0]+R[i][0]*r,p[1]+R[i][1]*r,p[2]+R[i][2]*r],dx*s,dy*s,dz*s,m,at,Math.cos(i/seg*6.283)*r,Math.sin(i/seg*6.283)*r);for(let i=0;i<seg;i++){this.ix[this.k++]=c;this.ix[this.k++]=s>0?c+1+i:c+2+i;this.ix[this.k++]=s>0?c+2+i:c+1+i}}}
 // 断面の列をつなぐ(船体など)。secs[j][i]=[x,y,z] iは閉じない
 loft(S,m,at=0,smooth=true){const J=S.length,I=S[0].length,N=[];if(smooth)for(let j=0;j<J;j++)for(let i=0;i<I;i++){const a=S[j][Math.max(0,i-1)],b=S[j][Math.min(I-1,i+1)],c=S[Math.max(0,j-1)][i],d=S[Math.min(J-1,j+1)][i],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=H(...n)||1;N.push([n[0]/l,n[1]/l,n[2]/l])}
  for(let j=0;j<J-1;j++)for(let i=0;i<I-1;i++){const a=S[j][i],b=S[j][i+1],c=S[j+1][i+1],d=S[j+1][i];if(smooth){this.room(4,6);const q=this.n,K=this.ix;this.v(a,...N[j*I+i],m,at,a[0],a[1]);this.v(b,...N[j*I+i+1],m,at,b[0],b[1]);this.v(c,...N[(j+1)*I+i+1],m,at,c[0],c[1]);this.v(d,...N[(j+1)*I+i],m,at,d[0],d[1]);for(const z of[0,1,2,0,2,3])K[this.k++]=q+z}else this.quad(a,b,c,d,m,at,a[0],a[1],c[0],c[1])}}
 // 作業用の入れ物を使い回すとき、次の塊のために空にする
 reset(){this.n=0;this.k=0;this.id=0;return this.at(0,0,0)}
 // 書き出し。copy=true なら中身だけを写し取り、入れ物は使い回せる
 out(copy=false){const n=this.n,f=this.f,s=this.s,v=copy?new Uint8Array(this.b.slice(0,n*24)):new Uint8Array(this.b,0,n*24);let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let k=0,o=0;k<n;k++,o+=6){const x=f[o],y=f[o+1],z=f[o+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z}
  // 索引を 不透明・影を落とす葉・影のない葉と網と手すり の順に並べ替える(描く経路が違う)
  const I=this.ix,K=this.k,T=K/3,o=new Uint32Array(K),q=new Uint8Array(T);let c0=0,c1=0;for(let t=0,k=0;t<T;t++,k+=3){const a=I[k],m=s[a*24+15];if(m<64||m>66)c0+=3;else if(m===64&&f[a*6+5]<8192){q[t]=1;c1+=3}else q[t]=2}let w0=0,w1=c0,w2=c0+c1;for(let t=0,k=0;t<T;t++,k+=3){const g=q[t];let w;if(g===0){w=w0;w0+=3}else if(g===1){w=w1;w1+=3}else{w=w2;w2+=3}o[w]=I[k];o[w+1]=I[k+1];o[w+2]=I[k+2]}
  return{v,i:o,n,lo:[x0,y0,z0],hi:[x1,y1,z1],no:c0,nl:c1}}
}
// 上から見た外形。どれも walls() が外を向く回り順
export const rect=(hx,hz,ch=0)=>ch>0?[[-hx+ch,hz],[hx-ch,hz],[hx,hz-ch],[hx,-hz+ch],[hx-ch,-hz],[-hx+ch,-hz],[-hx,-hz+ch],[-hx,hz-ch]]:[[-hx,hz],[hx,hz],[hx,-hz],[-hx,-hz]];
export const ring=(rx,rz,n,ph=0,e=1)=>{const o=[];for(let i=0;i<n;i++){const a=ph-i/n*6.28318531,c=Math.cos(a),s=Math.sin(a);o.push([rx*Math.sign(c)*Math.abs(c)**e,rz*Math.sign(s)*Math.abs(s)**e])}return o};
export const rot=(P,a)=>{const c=Math.cos(a),s=Math.sin(a);return P.map(p=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c])};
export const sc=(P,k,k2=k)=>P.map(p=>[p[0]*k,p[1]*k2]);
export const mv=(P,x,z)=>P.map(p=>[p[0]+x,p[1]+z]);
export const mix=(P,Q,t)=>P.map((p,i)=>[p[0]+(Q[i][0]-p[0])*t,p[1]+(Q[i][1]-p[1])*t]);
// 外へdだけ広げる(角は留め継ぎ)
export const off=(P,d)=>{const n=P.length;return P.map((p,i)=>{const a=P[(i+n-1)%n],b=P[(i+1)%n];let ux=p[0]-a[0],uz=p[1]-a[1],vx=b[0]-p[0],vz=b[1]-p[1];const l=H(ux,uz)||1,k=H(vx,vz)||1;ux/=l;uz/=l;vx/=k;vz/=k;const nx=-uz-vz,nz=ux+vx,q=(nx*nx+nz*nz)/2||1;return[p[0]+nx/q*d,p[1]+nz/q*d]})};
