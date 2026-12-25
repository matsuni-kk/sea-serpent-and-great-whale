// ベクトル・行列・四元数。行列は列優先(WGSLと同じ並び)。深度は反転Z・無限遠。
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sat=x=>x<0?0:x>1?1:x;
export const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s], mad=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=a=>Math.hypot(a[0],a[1],a[2]), norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export const mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const qaxis=(ax,an)=>{const s=Math.sin(an/2);return[ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(an/2)]};
export const qnorm=q=>{const l=Math.hypot(...q)||1;return[q[0]/l,q[1]/l,q[2]/l,q[3]/l]};
export const qrot=(q,v)=>{const t=mul(cross(q,v),2);return add(add(v,mul(t,q[3])),cross(q,t))};
export const qslerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=d<0?-1:1;return qnorm([0,1,2,3].map(i=>a[i]*(1-t)+b[i]*s*t))};
// 基底(右x,上y,前-z) → 四元数
export function qbasis(r,u,b){const m00=r[0],m10=r[1],m20=r[2],m01=u[0],m11=u[1],m21=u[2],m02=b[0],m12=b[1],m22=b[2],t=m00+m11+m22;let s,q;
 if(t>0){s=Math.sqrt(t+1)*2;q=[(m21-m12)/s,(m02-m20)/s,(m10-m01)/s,s/4]}
 else if(m00>m11&&m00>m22){s=Math.sqrt(1+m00-m11-m22)*2;q=[s/4,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s]}
 else if(m11>m22){s=Math.sqrt(1+m11-m00-m22)*2;q=[(m01+m10)/s,s/4,(m12+m21)/s,(m02-m20)/s]}
 else{s=Math.sqrt(1+m22-m00-m11)*2;q=[(m02+m20)/s,(m12+m21)/s,s/4,(m10-m01)/s]}
 return qnorm(q)}
// 前方向とロール角から姿勢
export function qlook(f,roll=0,up=[0,1,0]){f=norm(f);let r=norm(cross(f,up)),u=cross(r,f);const c=Math.cos(roll),s=Math.sin(roll);
 const r2=add(mul(r,c),mul(u,-s)),u2=add(mul(u,c),mul(r,s));return qbasis(r2,u2,mul(f,-1))}
export function trs(p,q,s=1){const[x,y,z,w]=q,sx=s.length?s[0]:s,sy=s.length?s[1]:s,sz=s.length?s[2]:s;
 return new Float32Array([(1-2*(y*y+z*z))*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0,2*(x*y-z*w)*sy,(1-2*(x*x+z*z))*sy,2*(y*z+x*w)*sy,0,2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*(x*x+y*y))*sz,0,p[0],p[1],p[2],1])}
export function mmul(a,b,o=new Float32Array(16)){for(let c=0;c<4;c++)for(let r=0;r<4;r++){let v=0;for(let k=0;k<4;k++)v+=a[k*4+r]*b[c*4+k];o[c*4+r]=v}return o}
export function viewM(p,q){const r=qrot(q,[1,0,0]),u=qrot(q,[0,1,0]),b=qrot(q,[0,0,1]);return new Float32Array([r[0],u[0],b[0],0,r[1],u[1],b[1],0,r[2],u[2],b[2],0,-dot(r,p),-dot(u,p),-dot(b,p),1])}
export function projRev(fovy,asp,near,jx=0,jy=0){const f=1/Math.tan(fovy/2);return new Float32Array([f/asp,0,0,0,0,f,0,0,jx,jy,0,-1,0,0,near,0])}
export function ortho(l,r,b,t,n,f){return new Float32Array([2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,1/(n-f),0,(l+r)/(l-r),(b+t)/(b-t),n/(n-f),1])}
export function minv(m){const o=new Float32Array(16),[a,b,c,d,e,f,g,h,i,j,k,l,M,n,q,p]=m,b0=a*f-b*e,b1=a*g-c*e,b2=a*h-d*e,b3=b*g-c*f,b4=b*h-d*f,b5=c*h-d*g,b6=i*n-j*M,b7=i*q-k*M,b8=i*p-l*M,b9=j*q-k*n,ba=j*p-l*n,bb=k*p-l*q;let D=1/(b0*bb-b1*ba+b2*b9+b3*b8-b4*b7+b5*b6);
 o[0]=(f*bb-g*ba+h*b9)*D;o[1]=(c*ba-b*bb-d*b9)*D;o[2]=(n*b5-q*b4+p*b3)*D;o[3]=(k*b4-j*b5-l*b3)*D;o[4]=(g*b8-e*bb-h*b7)*D;o[5]=(a*bb-c*b8+d*b7)*D;o[6]=(q*b2-M*b5-p*b1)*D;o[7]=(i*b5-k*b2+l*b1)*D;o[8]=(e*ba-f*b8+h*b6)*D;o[9]=(b*b8-a*ba-d*b6)*D;o[10]=(M*b4-n*b2+p*b0)*D;o[11]=(j*b2-i*b4-l*b0)*D;o[12]=(f*b7-e*b9-g*b6)*D;o[13]=(a*b9-b*b7+c*b6)*D;o[14]=(n*b1-M*b3-q*b0)*D;o[15]=(i*b3-j*b1+k*b0)*D;return o}
export const xform=(m,p)=>{const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w,(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w,(m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14])/w,w]};
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
