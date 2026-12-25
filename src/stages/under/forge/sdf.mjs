// 距離の式から立体を作る道具(砂漠の面の sdf.mjs を写した物)。粗いますで表面の近くだけを拾い、表面をますの中の1点でつなぐ。頂点ごとに 隅の暗さ(AO) と 角の擦れ を付ける
const{min,max,abs,hypot,sqrt,floor,cos,sin,PI,atan2}=Math;
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,sat=x=>x<0?0:x>1?1:x,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{x=sat((x-a)/(b-a));return x*x*(3-2*x)};
const hs=(a,b,c)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};export{hs};
export const n3=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z),u=x-i,v=y-j,w=z-k,a=u*u*(3-2*u),b=v*v*(3-2*v),c=w*w*(3-2*w),h=(p,q,r)=>hs(i+p,j+q*57,k+r*113);return mix(mix(mix(h(0,0,0),h(1,0,0),a),mix(h(0,1,0),h(1,1,0),a),b),mix(mix(h(0,0,1),h(1,0,1),a),mix(h(0,1,1),h(1,1,1),a),b),c)-.5};
export const fbm=(x,y,z,o=3)=>{let s=0,a=1;for(let i=0;i<o;i++){s+=a*n3(x,y,z);x=x*2.03+7.1;y=y*2.03+3.7;z=z*2.03+9.2;a*=.5}return s};
// 形
export const sph=(x,y,z,r)=>hypot(x,y,z)-r;
export const ell=(x,y,z,a,b,c)=>{const k=hypot(x/a,y/b,z/c),g=hypot(x/a/a,y/b/b,z/c/c);return g<1e-6?-min(a,b,c):k*(k-1)/g};
export const box=(x,y,z,a,b,c,r=0)=>{x=abs(x)-a+r;y=abs(y)-b+r;z=abs(z)-c+r;return hypot(max(x,0),max(y,0),max(z,0))+min(max(x,y,z),0)-r};
export const cap=(x,y,z,a,b,r,q=r)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],t=sat((px*dx+py*dy+pz*dz)/(dx*dx+dy*dy+dz*dz));return hypot(px-dx*t,py-dy*t,pz-dz*t)-mix(r,q,t)};
// 面取り付きの角柱(上へ細くなる)。y0..y1、下の半幅 a,c 上の半幅 a2,c2
export const fru=(x,y,z,y0,y1,a,c,a2,c2,r=0)=>{const t=sat((y-y0)/(y1-y0)),k=1/hypot(1,(a-a2)/(y1-y0));return box(x,y-(y0+y1)/2,z,mix(a,a2,t),(y1-y0)/2,mix(c,c2,t),r)*k};
export const un=(a,b,k)=>{if(!k)return min(a,b);const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25},cut=(a,b,k)=>-un(-a,b,k),isc=(a,b,k=0)=>-un(-a,-b,k);
export const rot=(a,x,y)=>{const c=cos(a),s=sin(a);return[x*c-y*s,x*s+y*c]};
// f(x,y,z)=距離。B=[x0,y0,z0,x1,y1,z1] h=ますの大きさ o.mat(x,y,z,n)=材質 o.ao=隅の暗さを見る距離
export function net(f,B,h,o={}){const nx=Math.ceil((B[3]-B[0])/h)+1,ny=Math.ceil((B[4]-B[1])/h)+1,nz=Math.ceil((B[5]-B[2])/h)+1,G=new Float32Array(nx*ny*nz).fill(9e9),C=o.coarse||4,I=(i,j,k)=>(k*ny+j)*nx+i;
 // 粗いますの角で遠いと分かった所は飛ばす
 const X=i=>B[0]+i*h,Y=j=>B[1]+j*h,Z=k=>B[2]+k*h,R=h*C*.88*(o.lip||1.25);let ev=0;for(let k=0;k<nz;k+=C)for(let j=0;j<ny;j+=C)for(let i=0;i<nx;i+=C){const d=f(X(i+C/2),Y(j+C/2),Z(k+C/2));ev++;if(abs(d)>R){const s=d>0?h*4:-h*4;for(let c=k;c<=min(nz-1,k+C);c++)for(let b=j;b<=min(ny-1,j+C);b++)for(let a=i;a<=min(nx-1,i+C);a++){const q=I(a,b,c);if(G[q]>8e9)G[q]=s}continue}
  for(let c=k;c<=min(nz-1,k+C);c++)for(let b=j;b<=min(ny-1,j+C);b++)for(let a=i;a<=min(nx-1,i+C);a++){const q=I(a,b,c);if(G[q]>8e9||abs(G[q])===h*4){G[q]=f(X(a),Y(b),Z(c));ev++}}}
 const V=[],id=new Int32Array(nx*ny*nz).fill(-1),T=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const g=[];let m=0;for(let c=0;c<8;c++){const v=G[I(i+(c&1),j+(c>>1&1),k+(c>>2))];g.push(v);if(v<0)m|=1<<c}if(m===0||m===255)continue;let x=0,y=0,z=0,n=0;for(const[a,b]of E)if((g[a]<0)!==(g[b]<0)){const t=g[a]/(g[a]-g[b]);x+=(a&1)+((b&1)-(a&1))*t;y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;z+=(a>>2)+((b>>2)-(a>>2))*t;n++}id[I(i,j,k)]=V.length;V.push([X(i+x/n),Y(j+y/n),Z(k+z/n)])}
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=G[I(i,j,k)]<0;const q=(p,r,s,t,fl)=>{if(p<0||r<0||s<0||t<0)return;fl?T.push(p,r,s,p,s,t):T.push(p,s,r,p,t,s)};
  if(j&&k&&a!==G[I(i+1,j,k)]<0)q(id[I(i,j-1,k-1)],id[I(i,j,k-1)],id[I(i,j,k)],id[I(i,j-1,k)],a);if(i&&k&&a!==G[I(i,j+1,k)]<0)q(id[I(i-1,j,k-1)],id[I(i-1,j,k)],id[I(i,j,k)],id[I(i,j,k-1)],a);if(i&&j&&a!==G[I(i,j,k+1)]<0)q(id[I(i-1,j-1,k)],id[I(i,j-1,k)],id[I(i,j,k)],id[I(i-1,j,k)],a)}
 // 角をはっきりさせる: 表面へ寄せ直し、向きは式の傾きから取る
 const e=h*.30,N=[],gr=(x,y,z,e)=>{const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e),l=hypot(a,b,c)||1;return[a/l,b/l,c/l]};const A=o.ao||h*9;
 const out=new ArrayBuffer(V.length*24),F=new Float32Array(out),S=new Int8Array(out);V.forEach((p,i)=>{for(let q=0;q<2;q++){const d=f(...p),n=gr(...p,e);const s=clamp(d,-h*.5,h*.5)*.8;p[0]-=n[0]*s;p[1]-=n[1]*s;p[2]-=n[2]*s}const n=gr(...p,e*.8);
  let oc=0,w=0;for(let q=1;q<=4;q++){const t=A*q*q/16,d=f(p[0]+n[0]*t,p[1]+n[1]*t,p[2]+n[2]*t),k=1/q;oc+=k*sat(1-d/t);w+=k}const cv=sat((f(p[0]-n[0]*h*1.1,p[1]-n[1]*h*1.1,p[2]-n[2]*h*1.1)+h*1.1)/(h*1.1)*1.6);
  F[i*6]=p[0];F[i*6+1]=p[1];F[i*6+2]=p[2];S[i*24+12]=n[0]*127;S[i*24+13]=n[1]*127;S[i*24+14]=n[2]*127;S[i*24+15]=typeof o.mat==='function'?o.mat(p[0],p[1],p[2],n):o.mat||120;F[i*6+4]=Math.pow(1-oc/w,1.15);F[i*6+5]=cv});
 return{v:new Uint8Array(out),i:new Uint32Array(T),n:V.length,ev}}
