// 機械を組むための追加の道具: 断面をつないだ胴、油圧の筒、輪に並ぶボルト、表面の細かい機器
import{norm,cross,sub,add,mul,dot}from'../../math.js';
export const W=120,S=121,G=122,N=124,L=125,O=9,P=10,F=11,B=13,E=14,D=15,HOT=16,EYE=17,A=18,GS=19,ST=81,RD=8,TX=98,RK=126,PI2=6.28318,X=[1,0,0],Y=[0,1,0],Z=[0,0,1],FW=[0,0,-1];
const avg=P=>P.reduce((s,p)=>add(s,p),[0,0,0]).map(v=>v/P.length);
// 断面 [[位置,[[a,b]..]],..] を順につないだ胴。f(a,b,t)→点。面ごとに平らで、uvは実寸
export function loft(k,Q,m,f=(a,b,t)=>[a,b,t],caps=3){const n=Q[0][1].length,R=Q.map(([t,P])=>P.map(p=>f(p[0],p[1],t)));let v=0;
 const put=(P,uv,C)=>{let q=[0,0,0];for(let i=2;i<P.length;i++)q=add(q,cross(sub(P[i-1],P[0]),sub(P[i],P[0])));if(Math.hypot(...q)<1e-5)return;q=norm(q);if(dot(q,sub(avg(P),C))<0)q=mul(q,-1);k.face(P,m,uv,q)};
 for(let i=1;i<R.length;i++){const a=R[i-1],b=R[i],C=avg([...a,...b]),h=Math.hypot(...sub(avg([a[0],a[1]]),avg([b[0],b[1]])))||.01;let u=0;for(let j=0;j<n;j++){const l=(j+1)%n,w=Math.max(Math.hypot(...sub(a[l],a[j])),Math.hypot(...sub(b[l],b[j])));put([a[j],a[l],b[l],b[j]],[[u,v],[u+w,v],[u+w,v+h],[u,v+h]],C);u+=w}v+=h}
 const C=avg(R.flat());if(caps&1)put(R[0],Q[0][1],C);if(caps&2)put(R.at(-1),Q.at(-1)[1],C)}
// 角を落とした四角の断面
export const oct=(w,h,c,x=0,y=0)=>{const g=Math.min(c,w*.95,h*.95);return[[-w+g,-h],[w-g,-h],[w,-h+g],[w,h-g],[w-g,h],[-w+g,h],[-w,h-g],[-w,-h+g]].map(p=>[p[0]+x,p[1]+y])};
export const ram=(k,a,b,r,m=E,m2=E,u=.55)=>{const d=sub(b,a),q=add(a,mul(d,u));k.rod(a,q,r,m,12,true);k.lathe(q,d,[[-r*.5,r*1.18],[0,r*1.18],[r*.3,r*.7]],O,12);k.rod(q,b,r*.62,m2,10);k.lathe(b,X,[[-r*.8,0],[-r*.8,r],[r*.8,r],[r*.8,0]],m,10)};
export const bolts=(k,c,n,R,num,r,m=E,a0=0)=>{const d=norm(n),x=norm(cross(d,Math.abs(d[1])>.9?X:Y)),y=cross(d,x);for(let i=0;i<num;i++){const a=a0+i/num*PI2;k.bolt([0,1,2].map(j=>c[j]+(x[j]*Math.cos(a)+y[j]*Math.sin(a))*R),d,r,m)}};
// 平らな面に、点検蓋・配管・箱・通気口を散らす。o=面の中心 u,v=面の軸 n=外向き w,h=半分の大きさ
export function greeb(k,r,o,u,v,n,w,h,num,z=1,M=[E,A,O,F]){const at=(a,b,d)=>[0,1,2].map(i=>o[i]+u[i]*a+v[i]*b+n[i]*d),rot=q=>[0,1,2].map(i=>u[i]*q[0]+v[i]*q[1]+n[i]*q[2]);
 for(let i=0;i<num;i++){const t=r(),a=(r()*2-1)*w*.86,b=(r()*2-1)*h*.86;if(t<.46){const x=(.35+r()*1.3)*z,y=(.25+r()*.9)*z,d=(.10+r()*.45)*z;k.cb(at(a,b,d*.6),[Math.min(x,w*.4),Math.min(y,h*.4),d],M[(r()*M.length)|0],.06*z,rot)}
  else if(t<.72){const l=(1.5+r()*4)*z,e=r()<.5,q=(.10+r()*.16)*z,g=.32*z,c=[Math.max(-w,Math.min(w,a+(e?l:0))),Math.max(-h,Math.min(h,b+(e?0:l)))];k.pipe([at(a,b,0),at(a,b,g),at(c[0],c[1],g),at(c[0],c[1],0)],q,E,6)}
  else if(t<.88){for(let j=0;j<4;j++)k.cb(at(a,b+j*.42*z,.10*z),[.9*z,.09*z,.14*z],B,0,rot);k.cb(at(a,b+.63*z,.03*z),[1.1*z,.95*z,.06*z],E,0,rot)}
  else k.lathe(at(a,b,0),n,[[0,.55*z],[.32*z,.55*z],[.40*z,.42*z],[.40*z,0]],M[(r()*2)|0],10)}}
