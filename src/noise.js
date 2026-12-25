// 勾配ノイズ。地形メッシュと当たり判定で同じ値を使うためJS側を唯一の正とする。
import{rng}from'./math.js';
const P=new Uint8Array(512);{const r=rng(90417),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=(r()*(i+1))|0;[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)P[i]=a[i&255]}
const fl=Math.floor;
export function n2(x,y){const X=fl(x),Y=fl(y);x-=X;y-=Y;const a=P[X&255]+(Y&255),b=P[(X+1)&255]+(Y&255),u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10);
 const g=(h,x,y)=>{h&=7;return h<4?((h&1?-x:x)+(h&2?-y:y)):(h&1?-1:1)*1.414*(h&2?x:y)};
 const p=g(P[a],x,y),q=g(P[b],x-1,y),r=g(P[a+1],x,y-1),s=g(P[b+1],x-1,y-1);const t=p+u*(q-p);return t+v*(r+u*(s-r)-t)}
const GX=[1,-1,1,-1,1,-1,1,-1,0,0,0,0,1,0,-1,0],GY=[1,1,-1,-1,0,0,0,0,1,-1,1,-1,1,-1,1,-1],GZ=[0,0,0,0,1,1,-1,-1,1,1,-1,-1,0,1,0,-1];
export function n3(x,y,z){const X=fl(x),Y=fl(y),Z=fl(z);x-=X;y-=Y;z-=Z;const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10),yi=Y&255,zi=Z&255,
 A=P[X&255]+yi,B=P[(X+1)&255]+yi,AA=P[A]+zi,AB=P[A+1]+zi,BA=P[B]+zi,BB=P[B+1]+zi;
 let h=P[AA]&15;const a=GX[h]*x+GY[h]*y+GZ[h]*z;h=P[BA]&15;const b=GX[h]*(x-1)+GY[h]*y+GZ[h]*z;h=P[AB]&15;const c=GX[h]*x+GY[h]*(y-1)+GZ[h]*z;h=P[BB]&15;const d=GX[h]*(x-1)+GY[h]*(y-1)+GZ[h]*z;
 h=P[AA+1]&15;const e=GX[h]*x+GY[h]*y+GZ[h]*(z-1);h=P[BA+1]&15;const f=GX[h]*(x-1)+GY[h]*y+GZ[h]*(z-1);h=P[AB+1]&15;const g=GX[h]*x+GY[h]*(y-1)+GZ[h]*(z-1);h=P[BB+1]&15;const i=GX[h]*(x-1)+GY[h]*(y-1)+GZ[h]*(z-1);
 const p=a+u*(b-a),q=c+u*(d-c),r=e+u*(f-e),s=g+u*(i-g),t=p+v*(q-p);return t+w*(r+v*(s-r)-t)}
export function fbm2(x,y,o){let a=1,s=0,n=0;for(let i=0;i<o;i++){s+=a*n2(x,y);n+=a;a*=.5;const t=x*1.6-y*1.2;y=x*1.2+y*1.6+17.3;x=t}return s/n}
export function ridge2(x,y,o){let a=1,s=0,n=0,w=1;for(let i=0;i<o;i++){let r=1-Math.abs(n2(x,y))*1.35;r=r<0?0:r*r;s+=a*r*w;n+=a;w=r*1.6;if(w>1)w=1;a*=.5;const t=x*1.6-y*1.2;y=x*1.2+y*1.6+9.7;x=t}return s/n}
