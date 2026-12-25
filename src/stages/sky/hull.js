// 船体を起こす道具。地金の上に、大きさのそろわない装甲板を1枚ずつ重ねて張る(宇宙の面の道具を写し、碍子と銅線の部品を足した)
import{Kit}from'../../kit.js';import{add,sub,mul,mad,norm,cross,dot,len,lerp,rng}from'../../math.js';
// 材質の番号。中身は mats.js
export const M={foe:120,white:121,ship:122,cop:123,cer:124,amber:125,cloth:126,win:127,coil:128,raw:129,steel:82,dark:86};
export const mid=P=>mul(P.reduce((a,b)=>add(a,b)),1/P.length);
export class Hull extends Kit{
 constructor(seed=1){super();this.r=rng(seed*7919+13);this.pid=0}
 // 向きを自分で決める1枚。c=内側の点
 out_(P,m,uv,c){let n=cross(sub(P[2],P[0]),sub(P[3]||P[1],P[1]===P[2]?P[0]:P[1]));if(len(n)<1e-7)n=cross(sub(P[1],P[0]),sub(P[2],P[0]));if(len(n)<1e-9)return[0,1,0];n=norm(n);if(dot(n,sub(mid(P),c))<0)n=mul(n,-1);this.face(P,m,uv,n);return n}
 // 四角い面を、下地と板で張る。Q=[A,B,C,D] c=内側の点。g=すき間 h=板の厚み b=縁の斜面 min/max=板の大きさ skip=板が無く機械が見える割合
 skin(Q,c,o={}){const{m=M.foe,g=.07,h=.12,b=.09,min=1,max=2.6,base=M.raw,skip=.06,gb=1}=o,r=this.r,[A,B,C,D]=Q,at=(u,v)=>add(mul(add(mul(A,1-u),mul(B,u)),1-v),mul(add(mul(D,1-u),mul(C,u)),v)),L=(a,b)=>len(sub(a,b)),lu=(L(A,B)+L(D,C))/2,lv=(L(A,D)+L(B,C))/2;if(lu<.02||lv<.02)return;
  const n=this.out_([A,B,C,D],base,[[0,0],[lu,0],[lu,lv],[0,lv]],c);
  const cut=(u0,u1,v0,v1)=>{const w=(u1-u0)*lu,q=(v1-v0)*lv;if(w>max||q>max||w*q>min*min*3&&r()<.72&&Math.max(w,q)>min*1.9){const t=lerp(.34,.66,r());if(w/q>lerp(.7,1.4,r())){const x=lerp(u0,u1,t);cut(u0,x,v0,v1);cut(x,u1,v0,v1)}else{const x=lerp(v0,v1,t);cut(u0,u1,v0,x);cut(u0,u1,x,v1)}return}
   if(w<g*3||q<g*3)return;if(r()<skip){if(gb&&w>.5&&q>.5)this.greeb(at,u0,u1,v0,v1,n,Math.min(w,q));return}
   const gu=g/w*(u1-u0),gv=g/q*(v1-v0),bu=b/w*(u1-u0),bv=b/q*(v1-v0),H=h*(.55+.75*r()),lo=[[u0+gu,v0+gv],[u1-gu,v0+gv],[u1-gu,v1-gv],[u0+gu,v1-gv]],hi=[[u0+gu+bu,v0+gv+bv],[u1-gu-bu,v0+gv+bv],[u1-gu-bu,v1-gv-bv],[u0+gu+bu,v1-gv-bv]],PL=lo.map(p=>at(...p)),PH=hi.map(p=>mad(at(...p),n,H)),id=(this.pid=(this.pid+1)%900)*64,cu=(u0+u1)/2,cv=(v0+v1)/2,uv=hi.map(p=>[id+(p[0]-cu)*lu,(p[1]-cv)*lv]),mt=typeof m==='function'?m(r):m;
   this.face(PH,mt,uv,n);const ct=mid(PL);for(let k=0;k<4;k++){const j=(k+1)%4;this.out_([PL[k],PL[j],PH[j],PH[k]],mt,[[id,-400],[id+1,-400],[id+1,-400],[id,-400]],mad(ct,n,-.5))}};
  cut(0,1,0,1);return n}
 // 板の抜けた所の機械: 箱と管
 greeb(at,u0,u1,v0,v1,n,s){const r=this.r;for(let i=0;i<3+r()*3;i++){const u=lerp(u0,u1,.2+.6*r()),v=lerp(v0,v1,.2+.6*r()),p=at(u,v),t=norm(sub(at(u1,v),at(u0,v))),w=cross(n,t),a=s*(.10+.16*r()),b=s*(.10+.2*r()),h=s*(.06+.10*r());this.cb(mad(p,n,h*.6),[a,h,b],r()<.3?M.steel:M.raw,.03,q=>add(add(mul(t,q[0]),mul(n,q[1])),mul(w,q[2])))}
  const v=lerp(v0,v1,.3+.4*r());this.rod(mad(at(lerp(u0,u1,.08),v),n,s*.06),mad(at(lerp(u0,u1,.92),v),n,s*.06),s*.035,M.steel,6)}
 // 輪切りをつないだ胴。R=[[z,[[x,y]…]]…] side(j,k)で面ごとに変える
 loft(R,o={},side,ax=2){const f=(z,p)=>ax===2?[p[0],p[1],z]:ax===0?[z,p[1],p[0]]:[p[0],z,p[1]];for(let j=0;j+1<R.length;j++){const[a,P]=R[j],[b,Q]=R[j+1],n=P.length,c=mid([...P.map(p=>f(a,p)),...Q.map(p=>f(b,p))]);for(let k=0;k<n;k++){const i=(k+1)%n;this.skin([f(a,P[k]),f(a,P[i]),f(b,Q[i]),f(b,Q[k])],c,{...o,...side?.(j,k)})}}
  for(const[e,d]of[[0,1],[R.length-1,-1]]){const[a,P]=R[e],[b]=R[e+d],c=f((a*3+b)/4,[0,0]);const ct=mid(P.map(p=>f(a,p)));const A=ct;for(let k=0;k<P.length;k++){const i=(k+1)%P.length,T=[f(a,P[k]),f(a,P[i]),A];if(len(cross(sub(T[1],T[0]),sub(T[2],T[0])))<1e-6)continue;let nn=norm(cross(sub(T[1],T[0]),sub(T[2],T[0])));if(dot(nn,sub(A,c))<0)nn=mul(nn,-1);this.face(T,o.cap??M.raw,[[P[k][0],P[k][1]],[P[i][0],P[i][1]],[0,0]],nn)}}}
 // 曲がった刃。W=[[点,前後の幅,厚み]…] up=厚みの向き。表と裏に板、縁は地金
 blade(W,up,o={}){const S=W.map(([p,c,t],i)=>{const T=norm(sub(W[Math.min(W.length-1,i+1)][0],W[Math.max(0,i-1)][0])),D=norm(cross(up,T)),U=norm(cross(T,D));return[[.5,0],[.22,.5],[-.30,.5],[-.5,.08],[-.5,-.08],[-.30,-.5],[.22,-.5]].map(([a,b])=>add(mad(p,D,a*c),mul(U,b*t)))});
  for(let j=0;j+1<S.length;j++){const c=mid([...S[j],...S[j+1]]);for(let k=0;k<7;k++){const i=(k+1)%7,Q=[S[j][k],S[j][i],S[j+1][i],S[j+1][k]];if(k===1||k===5)this.skin(Q,c,{...o,m:k===5?(o.under??o.m):o.m});else if(k===3){if(o.edge)this.out_(Q,o.edge,[[0,0],[1,0],[1,1],[0,1]],c);else this.out_(Q,M.raw,[[0,0],[1,0],[1,1],[0,1]],c)}else{const L=len(sub(Q[3],Q[0])),w=len(sub(Q[1],Q[0]));this.out_(Q,o.m??M.foe,[[0,-400],[w,-400],[w,-400],[0,-400]],c)}}}
  for(const e of[0,S.length-1]){const P=S[e],a=mid(P);for(let k=1;k+1<7;k++)this.out_([P[0],P[k],P[k+1]],M.steel,[[0,0],[1,0],[1,1]],mid(S[e?e-1:1]))}}
 // 噴射口: 鐘形の筒と、奥の光
 bell(c,d,r,L=r*1.3,m=M.steel){this.lathe(c,d,[[-L*.3,r*.55],[0,r*.6],[L*.35,r*.86],[L,r],[L,r*.88],[L*.35,r*.72],[L*.1,r*.5]],m,16);const x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x),o=mad(c,d,L*.18),n=12;for(let i=0;i<n;i++){const a=i/n*6.28318,b=(i+1)/n*6.28318;this.face([o,add(o,add(mul(x,Math.cos(a)*r*.62),mul(y,Math.sin(a)*r*.62))),add(o,add(mul(x,Math.cos(b)*r*.62),mul(y,Math.sin(b)*r*.62)))],M.jet,[[0,0],[Math.cos(a),Math.sin(a)],[Math.cos(b),Math.sin(b)]],d)}}
 // 一つ目: 奥まった琥珀の玉と、段のついた縁
 eye(c,d,r){this.lathe(c,d,[[-r*.6,r*1.62],[r*.25,r*1.62],[r*.42,r*1.42],[r*.42,r*1.18],[-r*.05,r*1.04]],M.steel,20);this.lathe(c,d,[[-r*.05,r*1.05],[r*.18,r*.92],[r*.42,r*.66],[r*.56,r*.34],[r*.60,0]],M.amber,16);for(let i=0;i<6;i++){const a=i/6*6.283,x=norm(cross(d,[0,1,0])),y=cross(d,x),q=add(mul(x,Math.cos(a)),mul(y,Math.sin(a)));this.bolt(add(mad(c,d,r*.42),mul(q,r*1.3)),d,r*.09,M.steel,r*.06)}}
 // 骨組みの柱。a→b、幅w。4本の弦材と斜め材
 truss(a,b,w,n,rd=.09,m=M.steel){const d=norm(sub(b,a)),L=len(sub(b,a)),x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x),q=(i,z)=>add(mad(a,d,z),add(mul(x,[1,-1,-1,1][i]*w/2),mul(y,[1,1,-1,-1][i]*w/2)));for(let i=0;i<4;i++)this.rod(q(i,0),q(i,L),w*rd,m,6);for(let j=0;j<n;j++){const z=j/n*L,z1=(j+1)/n*L;for(let i=0;i<4;i++){const k=(i+1)%4;this.rod(q(i,z),q(k,z),w*rd*.55,m,4);this.rod(q(j%2?i:k,z),q(j%2?k:i,z1),w*rd*.55,m,4)}}}
 // 碍子: 皿を重ねた白い磁器。先に銅の玉
 insul(a,b,n,r,tip=1){const d=norm(sub(b,a)),L=len(sub(b,a)),P=[[0,r*.5]];for(let i=0;i<n;i++){const z=(i+.2)/n*L,k=r*lerp(1,.72,i/n);P.push([z,k*.45],[z+L/n*.18,k],[z+L/n*.34,k*.96],[z+L/n*.44,k*.42])}P.push([L,r*.34]);this.lathe(a,d,P,M.cer,14);if(tip)this.lathe(b,d,[[-r*.2,r*.4],[0,r*.62],[r*.5,r*.7],[r*1.0,r*.5],[r*1.2,0]],M.cop,12)}
 // 銅線を巻いた輪(中心c、軸d、半径R、太さr)
 torus(c,d,R,r,m,n=28,k=8){const x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x),f=(i,j)=>{const a=i/n*6.28318,b=j/k*6.28318,e=add(mul(x,Math.cos(a)),mul(y,Math.sin(a)));return[mad(mad(c,e,R+Math.cos(b)*r),d,Math.sin(b)*r),add(mul(e,Math.cos(b)),mul(d,Math.sin(b)))]};const b0=this.n;for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){const[p,q]=f(i,j);this.vert(p,q,m,i/n*6.28318*R,j/k*6.28318*r)}for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=b0+i*(k+1)+j,b=a+k+1;this.i.push(a,b,a+1,a+1,b,b+1)}}
}
// 角を落とした四角の輪。w,h=半分の幅と高さ
export const oct=(w,h,c=.35,y=0,x=0)=>{const a=w*c,b=h*c;return[[w,-h+b],[w,h-b],[w-a,h],[-w+a,h],[-w,h-b],[-w,-h+b],[-w+a,-h],[w-a,-h]].map(p=>[p[0]+x,p[1]+y])};
export const both=f=>{f(1);f(-1)};
