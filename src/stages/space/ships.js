// 宇宙の面の造形。敵は恒星の光を食べて動く機械。前は -z、上は +y、単位はm
// 面は暗い機械の下地に、大きさのそろわない装甲板を1枚ずつ重ねて作る(板の縁は別の面にして、擦れて光らせる)
import{Kit,rx,ry,rz}from'../../kit.js';import{add,sub,mul,mad,norm,cross,dot,len,lerp,rng,smooth}from'../../math.js';
export const M={foe:120,amber:121,white:122,win:123,hull:124,jet:125,fin:126,raw:127,steel:82,dark:86};
const mid=P=>mul(P.reduce((a,b)=>add(a,b)),1/P.length),sph=(a,b)=>[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];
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
}
// 角を落とした四角の輪
const oct=(w,h,c=.35,y=0,x=0)=>{const a=w*c,b=h*c;return[[w,-h+b],[w,h-b],[w-a,h],[-w+a,h],[-w,h-b],[-w,-h+b],[-w+a,-h],[w-a,-h]].map(p=>[p[0]+x,p[1]+y])};
// 半分の形を左右に写す
const both=f=>{f(1);f(-1)};
export function build(){const O={},put=(k,seed,f)=>{const K=new Hull(seed);f(K,K.r);O[k]=K.out()};
 // ---- 群れ: 三日月の刃を持つ一つ目 ----
 put('s_drone',3,(K,r)=>{const P={g:.05,h:.10,b:.06,min:.7,max:1.7};
  K.loft([[-3.6,oct(1.15,1.0)],[-2.7,oct(1.9,1.55)],[-.6,oct(2.35,1.8)],[1.9,oct(2.1,1.6)],[3.6,oct(1.25,1.0)]],P,(j,k)=>k===2||k===6?{m:M.foe}:j===1&&(k===0||k===4)?{skip:.6}:{});
  K.eye([0,0,-3.7],[0,0,-1],1.0);
  both(e=>{const W=[];for(let i=0;i<=9;i++){const t=i/9,a=lerp(-.35,2.35,t);W.push([[e*(1.9+6.6*Math.sin(Math.min(1.5708,a*.86+.32))+.7*t),.35+1.15*Math.sin(t*2.6),2.9-1.2*t-8.6*Math.pow(t,2.3)],lerp(4.1,.5,Math.pow(t,1.25)),lerp(.62,.10,t)])}K.blade(W,[0,1,0],{...P,h:.07,max:1.9,under:M.fin,edge:M.amber});
   K.cb([e*2.6,.3,1.5],[.95,.75,1.5],M.raw,.14);K.pipe([[e*1.6,1.2,-1.4],[e*2.9,1.25,-.2],[e*3.2,.9,1.6]],.13,M.steel,7);K.rod([e*1.35,-1.25,-1.8],[e*1.35,-1.3,-5.2],.20,M.steel,8,true);K.lathe([e*1.35,-1.3,-5.0],[0,0,-1],[[0,.30],[.7,.30],[.7,.16],[.3,.14]],M.dark,8);K.bell([e*1.0,.1,3.6],[0,0,1],.78,.9)});
  K.blade([[[0,1.4,1.4],3.0,.42],[[0,3.0,2.3],2.2,.3],[[0,4.6,3.5],1.1,.16],[[0,5.4,4.3],.3,.06]],[1,0,0],{...P,h:.06});K.blade([[[0,-1.4,1.2],2.4,.36],[[0,-2.7,2.0],1.5,.24],[[0,-3.6,2.9],.3,.06]],[1,0,0],{...P,h:.06})});
 // ---- 槍: 長い砲身2本と、光を集める4枚の羽 ----
 put('s_lance',5,(K,r)=>{const P={g:.06,h:.12,b:.07,min:.9,max:2.4};
  K.loft([[-11.5,oct(.5,.35,.3,.4)],[-8.2,oct(1.25,.85,.35,.35)],[-3.0,oct(1.9,1.45,.35,.3)],[2.6,oct(2.3,1.9,.35,.2)],[7.0,oct(2.0,1.7,.35,.1)],[8.8,oct(1.35,1.15)]],P,(j,k)=>j===2&&(k===0||k===4)?{skip:.55}:{});
  K.cb([0,1.62,-4.6],[.62,.34,1.5],M.raw,.12);K.cb([0,1.70,-6.1],[.50,.13,.10],M.amber,.03);K.cb([0,1.98,-4.2],[.72,.12,1.7],M.foe,.06,rx(.03));
  both(e=>{K.lathe([e*1.75,-1.35,1.5],[0,0,-1],[[-2.2,0],[-2.2,.72],[1.0,.78],[1.4,.5],[7.5,.40],[7.5,.62],[8.4,.62],[8.4,.42],[13.0,.32],[13.0,.52],[14.4,.52],[14.4,.26],[13.6,.22]],M.steel,14);for(const z of[-.5,-3.2,-6.0])K.cb([e*1.6,-1.05,z],[.55,.62,.22],M.raw,.08);K.lathe([e*1.75,-1.35,-11.5],[0,0,-1],[[0,.45],[.12,.45]],M.amber,12);
   for(const u of[1,-1]){const q=v=>[e*(1.5+v*.80),.3+u*(1.0+v*.62)];const W=[0,.33,.7,1].map(t=>{const v=7.6*t,[x,y]=q(v);return[[x,y,4.6+5.2*t-1.4*Math.sin(t*3.14)],lerp(4.6,1.0,t),lerp(.5,.10,t)]});K.blade(W,norm([-e*u*.62,.80,0]),{...P,h:.07,under:M.fin,edge:0});const T=W[3][0];K.rod([T[0],T[1],T[2]-1.8],[T[0],T[1],T[2]+1.6],.13,M.steel,6,true);K.cb([T[0],T[1],T[2]-1.9],[.13,.13,.22],M.amber,.03)}
   K.bell([e*.95,0,8.6],[0,0,1],.92,1.5)})});
 // ---- 影の待ち伏せ: 殻が4枚に割れて開く。芯と殻は別の形 ----
 put('s_core',7,(K,r)=>{K.lathe([0,0,0],[0,0,1],[[-3.0,0],[-2.8,1.6],[-1.4,2.5],[1.2,2.6],[2.8,1.8],[3.4,0]],M.raw,14);for(let i=0;i<8;i++){const a=(i+.5)/8*6.283,c=[Math.cos(a)*2.45,Math.sin(a)*2.45];K.cb([c[0],c[1],0],[.42,.34,1.5],i%2?M.steel:M.foe,.09,rz(a))}K.eye([0,0,-2.7],[0,0,-1],1.25);for(let i=0;i<4;i++){const a=(i+.5)/4*6.283,x=Math.cos(a)*1.9,y=Math.sin(a)*1.9;K.rod([x,y,-1.6],[x*.9,y*.9,-5.6],.24,M.steel,8,true);K.lathe([x*.9,y*.9,-5.3],[0,0,-1],[[0,.36],[.8,.36],[.8,.2],[.3,.18]],M.raw,8)}K.bell([0,0,3.2],[0,0,1],1.1,1.0)});
 // 殻: 外は装甲、内は恒星の光を受ける面。背骨と肋骨で面を区切り、先は二股に割れる
 put('s_shell',8,(K,r)=>{const N=9,A=4,AW=[.34,.74,1,1,.90,.98,1,.84,.62,.46],f=(i,j,k=1)=>{const t=i/N,z=lerp(-7.4,4.6,t),R=5.0*Math.pow(Math.sin(Math.PI*lerp(.05,.93,Math.pow(t,.8))),.62)*k,a=(j/A-.5)*1.50*AW[i];return[Math.sin(a)*R,Math.cos(a)*R,z]},gone=(i,j)=>i===0&&(j===1||j===2);
  for(let i=0;i<N;i++)for(let j=0;j<A;j++){if(gone(i,j))continue;const Q=[f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j)];K.skin(Q,[0,0,Q[0][2]],{g:.05,h:.18,b:.08,min:.9,max:2.3,skip:.05});const q=[f(i,j,.93),f(i,j+1,.93),f(i+1,j+1,.93),f(i+1,j,.93)];K.out_(q,M.fin,[[0,0],[1.6,0],[1.6,1.4],[0,1.4]],mul(mid(Q),2));
   // 縁のふち
   for(const[a,b,ok]of[[[i,j],[i+1,j],j===0||gone(i,j-1)],[[i,j+1],[i+1,j+1],j===A-1||gone(i,j+1)],[[i,j],[i,j+1],i===0||gone(i-1,j)],[[i+1,j],[i+1,j+1],i===N-1]])if(ok){K.out_([f(...a),f(...b),f(...b,.93),f(...a,.93)],M.foe,[[0,-400],[1,-400],[1,-400],[0,-400]],mid(q));K.rod(f(...a,.915),f(...b,.915),.13,M.steel,6)}}
  // 背骨は根元ほど太い。肋骨は左右で高さをずらす
  for(let i=1;i<N;i++){const a=f(i,2,.86),b=f(i+1,2,.86),w=lerp(.16,.42,i/N);K.rod(a,b,w,M.steel,8);if(i%2)K.lathe(a,norm(sub(b,a)),[[-.22,w*1.1],[-.22,w*1.55],[.22,w*1.55],[.22,w*1.1]],M.raw,10)}
  for(const i of[2,4,6,8])for(const e of[0,1]){const k=i-(e&&i>2?.0:0),P=[0,1,2].map(j=>f(k,e?4-j:j,.88));K.rod(P[0],P[1],.12,M.steel,6);K.rod(P[1],P[2],.17,M.steel,6);K.cb(P[1],[.26,.20,.30],M.raw,.06);if(i>2){const q=f(i-1,2,.80);K.rod(P[1],q,.075,M.steel,5)}}
  for(const e of[1,3])K.cb(f(5,e,.90),[.20,.16,.52],M.amber,.05);
  const h=f(N,2);K.cb([0,h[1]-.25,h[2]-.5],[.75,.45,.8],M.steel,.12);K.rod([-1.1,h[1]-.3,h[2]],[1.1,h[1]-.3,h[2]],.26,M.steel,8,true);for(const e of[-1,1]){const a=[e*.62,h[1]-.55,h[2]-.2],b=mad(f(6,2,.80),[1,0,0],e*.62);K.rod(a,b,.17,M.raw,8);K.rod(mad(a,sub(b,a),.45),b,.10,M.white,8)}});
 // ---- 重艦載機(70m): 胴・光を集める割れた輪・砲塔・窓 ----
 put('s_barge',11,(K,r)=>{const P={g:.14,h:.30,b:.16,min:1.9,max:5.6,skip:.05};
  K.loft([[-37,oct(2.2,1.4,.4,-1)],[-31,oct(5.2,3.2,.4,-.6)],[-20,oct(8.0,5.2,.38)],[-4,oct(9.6,6.2,.36)],[10,oct(9.6,6.6,.36)],[20,oct(8.0,5.8,.36)],[27,oct(6.2,4.6,.36)]],P,(j,k)=>j===3&&(k===0||k===4)?{skip:.5}:j===5?{m:M.fin,skip:0}:{});
  // 艦首の割れ目と灯り
  K.cb([0,-.8,-33.6],[4.4,.34,3.0],M.dark,.1);K.cb([0,-.8,-36.9],[1.6,.20,.4],M.amber,.05);both(e=>{K.cb([e*4.9,-.7,-30.2],[.30,.22,3.6],M.amber,.05,ry(e*.36));K.cb([e*3.6,-4.4,-22],[.9,1.6,9],M.raw,.3);
   // 側面の張り出しと砲
   K.loft([[-15,oct(1.6,1.5,.35,-1.2,e*13.4)],[-10,oct(2.9,2.6,.35,-1.0,e*13.8)],[8,oct(3.1,2.9,.35,-1.0,e*13.8)],[15,oct(2.1,2.0,.35,-1.0,e*13.4)]],{...P,min:1.5,max:3.8});for(const z of[-6,4])K.cb([e*10.6,-1.2,z],[2.6,1.0,1.7],M.raw,.25);for(const y of[-.2,-2.1])K.lathe([e*13.7,y,-13],[0,0,-1],[[0,.62],[3,.55],[3,.42],[9,.34],[9,.56],[10.4,.56],[10.4,.3],[9.6,.26]],M.steel,12);K.bell([e*13.6,-1,14.8],[0,0,1],1.7,2.4);
   // 窓の列: 大きさの手がかり
   for(const[y,z0,z1]of[[1.4,-17,-6],[-.2,-15,-7],[2.4,11,18]])K.face([[e*9.75,y-.42,z0],[e*9.75,y-.42,z1],[e*9.75,y+.42,z1],[e*9.75,y+.42,z0]],M.win,[[0,.1],[z1-z0,.1],[z1-z0,.9],[0,.9]],[e,0,0]);K.cb([e*9.62,.9,-11],[.10,1.6,6.6],M.raw,.05)});
  // 艦橋
  K.loft([[6.0,oct(5.2,7.5,.25)],[9.2,oct(4.3,6.4,.25)],[9.9,oct(4.7,6.9,.25)],[12.4,oct(3.9,5.4,.25)]].map(([y,Q])=>[y,Q.map(p=>[p[0],p[1]+6])]),{...P,min:1.2,max:3.2,h:.2},j=>j===1?{m:M.dark,skip:0}:{},1);
  for(const[y,x,z,w]of[[9.55,0,-.98,3.0],[11.2,0,.15,2.2]])K.face([[-w,y-.26,z-.04],[w,y-.26,z-.04],[w,y+.26,z-.04],[-w,y+.26,z-.04]],M.win,[[0,.15],[w*2,.15],[w*2,.85],[0,.85]],[0,0,-1]);both(e=>K.face([[e*4.75,9.3,1],[e*4.75,9.3,11],[e*4.75,9.8,11],[e*4.75,9.8,1]],M.win,[[0,.15],[10,.15],[10,.85],[0,.85]],[e,0,0]));
  K.truss([1.4,12.4,8],[1.4,20,8],.9,6);K.rod([-1.2,12.4,9],[-1.2,18.6,9.4],.10,M.steel,6);K.cb([1.4,20.3,8],[.3,.3,.3],M.amber,.06);K.lathe([-2.4,13.2,5],norm([0,.5,-1]),[[-.2,0],[0,1.0],[.8,2.1],[.9,2.1],[.2,.9],[.15,0]],M.white,18);
  // 背の砲塔
  for(const[z,y]of[[-22,5.0],[-11,6.0]]){K.lathe([0,y,z],[0,1,0],[[-.4,2.9],[.6,2.7],[.6,2.2],[1.0,2.2]],M.raw,18);K.cb([0,y+2.0,z+.4],[2.3,1.05,2.4],M.foe,.4);K.cb([0,y+3.1,z+1],[1.3,.2,1.3],M.raw,.08);both(e=>K.lathe([e*1.1,y+2.1,z-1.8],[0,0,-1],[[0,.55],[1.6,.5],[1.6,.36],[6.4,.28],[6.4,.46],[7.4,.46],[7.4,.24],[6.8,.2]],M.steel,12))}
  // 光を集める輪。上と左下が欠けている
  const RR=22;for(let i=0;i<18;i++){if(i===4||i===5||i===11)continue;const a0=(i+.04)/18*6.283,a1=(i+.96)/18*6.283,p=(a,R,z)=>[Math.cos(a)*R,Math.sin(a)*R,z],w=i%3===0?6.2:4.6,F=[p(a0,RR-w*.5,10),p(a1,RR-w*.5,10),p(a1,RR+w*.5,13),p(a0,RR+w*.5,13)],B=F.map(q=>[q[0],q[1],q[2]+1.1]),c=mid([...F,...B]);K.skin(F,c,{...P,m:M.fin,min:1.6,max:3.4,skip:0,h:.12});K.skin(B,c,{...P,min:1.6,max:4.4});for(let k=0;k<4;k++)K.out_([F[k],F[(k+1)%4],B[(k+1)%4],B[k]],k===2?M.amber:M.raw,[[0,0],[2,0],[2,1],[0,1]],c)}
  for(const a of[.35,2.8,3.9,5.6]){const q=[Math.cos(a),Math.sin(a)];K.truss([q[0]*7.5,q[1]*5.5,12],[q[0]*20,q[1]*20,11.8],1.3,8,.10)}
  for(const[x,y,s]of[[3.1,1.9,2.3],[-3.1,1.9,2.3],[3.1,-2.1,2.3],[-3.1,-2.1,2.3]])K.bell([x,y,27],[0,0,1],s,3.4);
  K.pipe([[6.5,-5.4,-14],[7.2,-6.4,-8],[7.2,-6.4,8],[5.4,-5.4,16]],.42,M.steel,8);K.pipe([[-6.0,-5.6,-12],[-6.4,-6.6,-6],[-6.4,-6.6,10],[-5,-5.4,17]],.3,M.steel,8)});
 // ---- 岩に建つ採掘基地(幅およそ120m) ----  y=0が岩肌
 put('s_base',17,(K,r)=>{const P={m:M.white,g:.10,h:.16,b:.10,min:1.6,max:4.4,skip:.04},win=(a,b,y0,y1,n)=>{const L=len(sub(b,a));K.face([[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]].map(p=>p),M.win,[[0,0],[L,0],[L,y1-y0],[0,y1-y0]],n)};
  const box=(x,z,w,d,h0,h1,o)=>{K.loft([[h0,oct(w,d,.14)],[h1-1.2,oct(w,d,.14)],[h1,oct(w-1,d-1,.14)]].map(([y,Q])=>[y,Q.map(p=>[p[0]+x,p[1]+z])]),{...P,...o},undefined,1);for(const e of[-1,1]){win([x+e*(w+.22),z-d*.76],[x+e*(w+.22),z+d*.76],h1-4.2,h1-3.0,[e,0,0]);win([x-w*.76,z+e*(d+.22)],[x+w*.76,z+e*(d+.22)],h1-4.2,h1-3.0,[0,0,e]);if(h1-h0>12)win([x-w*.7,z+e*(d+.22)],[x+w*.7,z+e*(d+.22)],h1-9.2,h1-8.0,[0,0,e])}};
  K.loft([[-14,oct(52,30,.2)],[-1,oct(50,28,.2)],[0,oct(48,26,.2)]],{...P,m:M.hull,min:4,max:11,h:.4,g:.25,b:.25},undefined,1);
  box(-22,-6,12,9,0,17);box(-2,8,9,7,0,24);box(-22,13,8,6,0,10);
  for(const x of[14,22,30]){K.lathe([x,0,13],[0,1,0],[[0,3.4],[9,3.4],[10.5,2.6],[11.2,1.2],[11.2,0]],M.white,18,1);K.lathe([x,0,13],[0,1,0],[[3,3.55],[3.6,3.55]],M.dark,18);K.pipe([[x,11,13],[x,13,13],[x,13,6],[x,2,5]],.32,M.steel,7)}
  // 掘削のやぐらと腕
  K.truss([-2,24,8],[-2,58,8],5,9,.05);K.truss([-2,52,8],[34,44,-4],3.2,11,.06);K.rod([34,43,-4],[34,16,-4],.22,M.steel,6);K.cb([34,13,-4],[2.4,3,2.4],M.hull,.4);K.cb([-2,59,8],[.9,.9,.9],M.amber,.15);K.rod([-2,59,8],[-2,72,8],.16,M.steel,6);K.cb([-2,72.4,8],[.45,.45,.45],M.amber,.1);
  // 発着場
  K.loft([[4,oct(13,13,.55)],[5.4,oct(14,14,.55)],[6,oct(13.6,13.6,.55)]].map(([y,Q])=>[y,Q.map(p=>[p[0]+30,p[1]-16])]),{...P,m:M.hull,max:6},undefined,1);for(let i=0;i<8;i++){const a=(i+.5)/8*6.283;K.cb([30+Math.cos(a)*13.4,6.5,-16+Math.sin(a)*13.4],[.42,.34,.42],M.amber,.06)}for(const[x,z]of[[22,-24],[38,-24],[22,-8],[38,-8]])K.truss([x,-6,z],[x,4,z],1.6,3,.09);
  K.lathe([-38,2,-14],norm([.35,.75,-.55]),[[0,.8],[5,.8],[5.4,2.4],[8.2,8.4],[8.6,8.4],[6.2,2.2],[6,0]],M.white,26);K.rod(mad([-38,2,-14],norm([.35,.75,-.55]),6),mad([-38,2,-14],norm([.35,.75,-.55]),12),.2,M.steel,6);
  for(let i=0;i<26;i++){const x=lerp(-46,44,r()),z=lerp(-24,24,r());K.cb([x,.9,z],[.8+r()*2.2,.9+r()*.9,.8+r()*1.8],r()<.4?M.steel:M.raw,.14)}for(const z of[-21,22])K.pipe([[-46,1.2,z],[-10,1.2,z],[-10,1.2,z+3],[44,1.2,z+3]],.55,M.steel,8);
  // 岩へ打ち込んだ足
  for(const[x,z]of[[-48,-26],[48,-26],[-48,26],[48,26],[0,-29],[0,29]]){K.truss([x*.94,-2,z*.94],[x*1.25,-30,z*1.35],2.4,7,.09)}});
 // ---- 採掘船(110m): 逃げていく船団 ----
 put('s_tug',19,(K,r)=>{const P={m:M.white,g:.10,h:.16,b:.10,min:1.3,max:3.8};K.loft([[-50,oct(3,2.6,.35)],[-46,oct(5,4.4,.32)],[-34,oct(5.6,5,.3)],[-31,oct(4.4,4,.3)]],P);for(const e of[-1,1])K.face([[e*5.75,1.2,-44],[e*5.75,1.2,-35],[e*5.75,2.2,-35],[e*5.75,2.2,-44]],M.win,[[0,0],[9,0],[9,1],[0,1]],[e,0,0]);K.face([[-3.4,1.0,-48.3],[3.4,1.0,-48.3],[3.4,2.2,-47.2],[-3.4,2.2,-47.2]],M.win,[[0,0],[6.8,0],[6.8,1.2],[0,1.2]],norm([0,.3,-1]));
  K.truss([0,0,-31],[0,0,34],4.4,16,.05);for(let i=0;i<6;i++)for(const[x,y]of[[5.4,0],[-5.4,0],[0,5.4],[0,-5.4]]){if(r()<.18)continue;const z=-25+i*10;K.cb([x,y,z],[2.6,2.6,4.4],r()<.35?M.white:M.hull,.2);for(const q of[-3.2,3.2])K.cb([x,y,z+q],[2.72,2.72,.22],M.raw,.05)}
  K.loft([[34,oct(4.4,4,.3)],[38,oct(7,5.4,.3)],[49,oct(6.4,5,.3)]],P);for(const x of[-4,0,4])K.bell([x,0,49],[0,0,1],2.1,3.4);both(e=>{K.cb([e*13,0,42],[6.4,.16,3.6],M.fin,.05);K.cb([e*20,0,42],[.3,.3,.3],M.amber,.05)});K.rod([0,5,-40],[0,12,-40],.12,M.steel,6);K.cb([0,12.3,-40],[.3,.3,.3],M.amber,.06)});
 // ---- 係留の輪の一切れ(半径150mの1/14) ---- 中心は原点、輪は xy の面
 put('s_bolt',3,K=>{K.lathe([0,0,0],[0,0,1],[[-1.5,0],[-1.25,.8],[-.5,1.42],[.5,1.42],[1.25,.8],[1.5,0]],M.jet,18);K.lathe([0,0,0],[0,0,1],[[-.5,1.75],[0,1.45],[.5,1.75],[.55,2.35],[0,2.6],[-.55,2.35],[-.5,1.75]],M.jet,24)});
 put('s_ring',23,(K,r)=>{const RR=150,A=6.28318/14,P={m:M.white,g:.16,h:.26,b:.16,min:2.4,max:7},p=(a,R,z)=>[Math.sin(a)*R,Math.cos(a)*R,z],n=4;for(let i=0;i<n;i++){const a=(i/n-.5)*A*.97,b=((i+1)/n-.5)*A*.97,S=t=>[[0,-6],[9,-6],[12,-3],[12,3],[9,6],[0,6]].map(([h,z])=>p(t,RR+h,z)),X=S(a),Y=S(b),c=mid([...X,...Y]);for(let k=0;k<6;k++){const q=(k+1)%6,Q=[X[k],X[q],Y[q],Y[k]];if(k===5){K.out_(Q,M.raw,[[0,0],[12,0],[12,17],[0,17]],c);continue}K.skin(Q,c,P)}
   for(const z of[-6.35,6.35]){const s=Math.sign(z),q=[p(a,RR+5,z),p(b,RR+5,z),p(b,RR+6.3,z),p(a,RR+6.3,z)];K.face(q,M.win,[[0,0],[16,0],[16,1.3],[0,1.3]],[0,0,s])}}
  for(const a of[-.40,-.13,.13,.40].map(t=>t*A)){K.truss(p(a,RR,0),p(a,RR-9,0),3,3,.07);K.cb(p(a,RR-9.6,0),[.8,.8,.8],M.amber,.12)}K.truss(p(-.46*A,RR+12,-4),p(-.46*A,RR+34,-4),3,7,.07);K.cb(p(-.46*A,RR+35,-4),[.8,.8,.8],M.amber,.12);for(let i=0;i<6;i++){const a=(r()-.5)*A*.8;K.cb(p(a,RR+13,(r()-.5)*7),[1+r()*2,1+r()*1.4,1+r()*2],r()<.5?M.raw:M.hull,.2,rz(-a))}
  const a=A*.5;K.lathe(p(a,RR+6,0),norm(sub(p(a+.01,RR,0),p(a-.01,RR,0))),[[-3.4,0],[-3.4,8.4],[3.4,8.4],[3.4,0]],M.hull,8)});
 // 荷揚げの大橋(520m): 両端に居住塔、桁の下に走行クレーンと吊られた氷塊のかご
 put('s_gantry',37,(K,r)=>{const P={m:M.white,g:.14,h:.24,b:.14,min:2,max:6.5,skip:.05};K.truss([-232,0,-9],[232,0,-9],15,26,.055);K.truss([-232,0,9],[232,0,9],15,26,.055);for(let i=0;i<=16;i++){const x=-232+i*29;K.cb([x,-7.6,0],[1,1,18],M.hull,.2);K.cb([x,7.6,0],[1,1,18],M.hull,.2);if(i%2)K.cb([x,9.4,-16],[.8,.8,.8],M.amber,.15)}
  for(let i=0;i<9;i++){const x=-205+i*50+r()*10;if(r()<.75)K.loft([[-15,oct(9+r()*7,5.4,.2,15.5,x)],[15,oct(9+r()*7,5.4,.2,15.5,x)]],{...P,m:r()<.5?M.white:M.hull})}
  for(const[x,h]of[[-118,34],[22,46],[131,26]]){K.cb([x,-11,0],[10,3.4,17],M.hull,.5);K.cb([x,-15.4,-8],[5.5,2.6,5],M.white,.4);K.face([[x-4.6,-16.4,-13.1],[x+4.6,-16.4,-13.1],[x+4.6,-14.8,-13.1],[x-4.6,-14.8,-13.1]],M.win,[[0,0],[9,0],[9,1],[0,1]],[0,0,-1]);for(const[a,b]of[[-6,-6],[6,-6],[-6,6],[6,6]])K.rod([x+a,-14,b],[x+a*.7,-14-h,b*.7],.34,M.steel,5);K.cb([x,-15-h,0],[6.4,1.2,6.4],M.steel,.3);for(const e of[-1,1])K.blade([[[x+e*7,-15-h,0],6,1.6],[[x+e*10,-23-h,0],5,1.2],[[x+e*5,-31-h,0],2,.5]],[0,0,1],{m:M.hull,g:.1,h:.2,b:.1,min:1.6,max:4});K.cb([x,-13-h,7],[.7,.7,.7],M.amber,.12)}
  for(const e of[-1,1]){K.loft([[-26,oct(18,40,.22,4,e*250)],[26,oct(18,40,.22,4,e*250)]],P);K.loft([[-17,oct(12,16,.2,60,e*250)],[17,oct(12,16,.2,60,e*250)]],{...P,m:M.hull});for(let k=0;k<7;k++){const y=-26+k*10;for(const s of[-1,1])K.face([[e*250-12,y,s*26.5],[e*250+12,y,s*26.5],[e*250+12,y+1.7,s*26.5],[e*250-12,y+1.7,s*26.5]],M.win,[[0,0],[24,0],[24,1],[0,1]],[0,0,s]);K.face([[e*231.6,y,-20],[e*231.6,y,20],[e*231.6,y+1.7,20],[e*231.6,y+1.7,-20]],M.win,[[0,0],[40,0],[40,1],[0,1]],[-e,0,0])}K.truss([e*250,76,0],[e*250,124,0],4.6,9,.06);K.cb([e*250,125,0],[1.2,1.2,1.2],M.amber,.2);for(const z of[-14,14])K.bell([e*250,-37,z],[0,-1,0],6,8);K.blade([[[e*268,10,0],50,2],[[e*300,16,0],44,1.4],[[e*338,24,0],34,.8]],[0,1,0],{m:M.fin,g:.12,h:.14,b:.08,min:3,max:9})}
  K.pipe([[-226,3,-17.5],[226,3,-17.5]],.9,M.steel,8);K.pipe([[-226,-3,17.5],[226,-3,17.5]],.9,M.steel,8)});
 // ---- 回る街(外の半径268m・幅116m)の1/24 ---- 中心は原点、軸はz。内側の床に街が建ち、頭が中心を向く。0=街 1=塔と荷揚げ場 2=壊れて骨組みが出た区画
 for(let v=0;v<3;v++)put('s_hab'+v,61+v*7,(K,r)=>{const A=6.28318/24,HW=58,p=(a,R,z)=>[Math.sin(a)*R,Math.cos(a)*R,z],P={m:M.white,g:.16,h:.30,b:.16,min:2.6,max:8.5,skip:v===2?.42:.05};
  // 床の上の1点を元にした向き: x=回る向き y=中心へ z=前後
  const fr=(a,R,z)=>{const c=Math.cos(a),s=Math.sin(a),o=p(a,R,z);return q=>[o[0]+c*q[0]-s*q[1],o[1]-s*q[0]-c*q[1],o[2]+q[2]]},dr=a=>{const c=Math.cos(a),s=Math.sin(a);return q=>[c*q[0]-s*q[1],-s*q[0]-c*q[1],q[2]]};
  const box=(F,R_,c,h,m,b=.1)=>K.cb(F(c),h,m,b,R_);
  // 窓の面: s=向き(0:+x 1:-x 2:+z 3:-z)
  const win=(F,R_,c,w,y0,y1,s)=>{const g=.06,Q=s<2?[[c[0]+(s?-1:1)*(c[3]+g),y0,c[2]-w],[c[0]+(s?-1:1)*(c[3]+g),y0,c[2]+w],[c[0]+(s?-1:1)*(c[3]+g),y1,c[2]+w],[c[0]+(s?-1:1)*(c[3]+g),y1,c[2]-w]]:[[c[0]-w,y0,c[2]+(s===2?1:-1)*(c[4]+g)],[c[0]+w,y0,c[2]+(s===2?1:-1)*(c[4]+g)],[c[0]+w,y1,c[2]+(s===2?1:-1)*(c[4]+g)],[c[0]-w,y1,c[2]+(s===2?1:-1)*(c[4]+g)]],u=(r()*40|0)*2;K.face(Q.map(F),M.win,[[u,0],[u+w*2,0],[u+w*2,Math.round((y1-y0)/1.7)],[u,Math.round((y1-y0)/1.7)]],R_([[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]][s]))};
  for(let i=0;i<2;i++){const a=(i/2-.5)*A*.985,b=((i+1)/2-.5)*A*.985,mm=(a+b)/2;
   // 外の殻: 台形の断面。床(半径250)と外板(268)の間に機械の層
   const O=[[-HW,-242],[-HW,-256],[-44,-268],[44,-268],[HW,-256],[HW,-242]];for(let k=0;k<5;k++){const n=k===2?3:1;for(let j=0;j<n;j++){const u0=j/n,u1=(j+1)/n,X=lerp(O[k][0],O[k+1][0],u0),Y=lerp(O[k][1],O[k+1][1],u0),X1=lerp(O[k][0],O[k+1][0],u1),Y1=lerp(O[k][1],O[k+1][1],u1);K.skin([p(a,-Y,X),p(b,-Y,X),p(b,-Y1,X1),p(a,-Y1,X1)],p(mm,254,0),{...P,m:k===2?M.hull:M.white})}}
   // 床と、縁の立ち上がり
   K.skin([p(a,250,-50),p(b,250,-50),p(b,250,50),p(a,250,50)],p(mm,262,0),{...P,m:M.dark,h:.1,max:14,skip:0});
   for(const e of[-1,1]){K.skin([p(a,250,e*50),p(b,250,e*50),p(b,236,e*50),p(a,236,e*50)],p(mm,243,e*56),{...P,m:M.hull});K.skin([p(a,236,e*50),p(b,236,e*50),p(b,236,e*56),p(a,236,e*56)],p(mm,243,e*53),{...P,max:5});K.skin([p(a,236,e*56),p(b,236,e*56),p(b,242,e*HW),p(a,242,e*HW)],p(mm,243,e*50),{...P,max:6});
    // 縁の外側に、3段の窓の帯
    for(let j=0;j<3;j++){const R0=243.6+j*3.7,L=Math.round(R0*(b-a));K.face([p(a,R0,e*(HW+.42)),p(b,R0,e*(HW+.42)),p(b,R0+1.7,e*(HW+.42)),p(a,R0+1.7,e*(HW+.42))],M.win,[[i*L,j],[i*L+L,j],[i*L+L,j+1],[i*L,j+1]],[0,0,e])}
    for(let j=0;j<3;j++){const t=lerp(a,b,(j+.5)/3);K.cb(p(t,249,e*(HW+.9)),[.9,7.6,1.0],M.hull,.2,rz(-t))}
    K.pipe([0,.33,.66,1].map(t=>p(lerp(a,b,t),234.6,e*53)),.7,M.steel,8)}
   // 床下の管と骨
   for(const z of[-30,-10,14,33])K.pipe([p(a,270.5,z),p(b,270.5,z)],1.1+r()*.6,M.steel,8)}
  // 街: 中央の大通り(z=-7〜7)を空け、両側に高さの違う建物。大通りぞいほど高い
  if(v<2){for(const e of[-1,1])for(let gx=0;gx<4;gx++)for(let gz=0;gz<4;gz++){if(r()<.10)continue;const a=((gx+.5)/4-.5)*A*.94,z=e*(12+gz*10.2),F=fr(a,250,z),R_=dr(a),w=5.0+r()*2.0,d=3.3+r()*1.1,h=(gz===0?17:gz===1?12:gz===2?8:5)*(.55+.9*r()),m=r()<.35?M.white:r()<.6?M.hull:M.dark,c=[0,0,0,w,d];box(F,R_,[0,h/2,0],[w,h/2,d],m,.35);
     for(let s=0;s<4;s++){const W=(s<2?d:w)-.7,n=Math.max(1,Math.floor((h-1.2)/3.4));for(let j=0;j<n;j++)if(r()<.88)win(F,R_,c,W,.9+j*3.4,2.6+j*3.4,s)}
     // 屋上: 段・箱・管・灯
     if(h>9&&r()<.7){const w2=w*.62,d2=d*.7,h2=2.5+r()*5;box(F,R_,[0,h+h2/2,0],[w2,h2/2,d2],M.hull,.25);for(let s=0;s<4;s++)win(F,R_,[0,0,0,w2,d2],(s<2?d2:w2)-.5,h+.7,h+2.3,s);K.rod(F([w2*.6,h+h2,0]),F([w2*.6,h+h2+5+r()*5,0]),.16,M.steel,5);if(r()<.5)K.cb(F([w2*.6,h+h2+6,0]),[.45,.45,.45],M.amber,.06,R_)}else for(let j=0;j<3;j++)box(F,R_,[(r()-.5)*w*1.4,h+.6,(r()-.5)*d*1.2],[.6+r()*1.2,.6,.5+r()*.8],r()<.5?M.steel:M.raw,.08)}
   // 大通り: 街灯の列と、走る軌道車
   for(let j=0;j<6;j++){const a=((j+.5)/6-.5)*A,F=fr(a,250,0),R_=dr(a);for(const e of[-1,1]){K.rod(F([0,0,e*6.6]),F([0,4.4,e*6.6]),.14,M.steel,5);box(F,R_,[0,4.5,e*5.9],[1.5,.14,.5],M.win,.03)}}for(const e of[-1,1])for(let i=0;i<2;i++)K.rod(p((i/2-.5)*A,248.4,e*2.2),p(((i+1)/2-.5)*A,248.4,e*2.2),.35,M.steel,6);{const a=(r()-.5)*A*.5,F=fr(a,248,2.2),R_=dr(a);box(F,R_,[0,1.7,0],[7.5,1.5,1.5],M.white,.5);for(const s of[2,3])win(F,R_,[0,0,0,7.5,1.5],6.6,1.2,2.6,s)}}
  // 塔と荷揚げ場: 縁から外へ伸びる腕、着いた船、光を受ける大きな板
  if(v===1){for(const e of[-1,1]){K.truss(p(0,250,e*58),p(0,250,e*118),7,8,.06);K.loft([[e*96,oct(9,6,.3,250,0)],[e*122,oct(9,6,.3,250,0)]],{...P,max:6});K.face([p(-.024,244.0,e*108),p(.024,244.0,e*108),p(.024,244.0,e*114),p(-.024,244.0,e*114)],M.win,[[0,0],[12,0],[12,4],[0,4]],[0,-1,0]);K.cb(p(0,250,e*124),[1.2,1.2,1.2],M.amber,.2);for(const x of[-13,13])K.lathe([x,252,e*100],[0,0,e],[[-14,0],[-13,2.2],[-9,3.4],[9,3.4],[12,2.4],[13,0]],M.white,12)}
   K.truss(p(0,268,0),p(0,330,0),8,8,.06);for(const e of[-1,1])K.blade([[p(0,322,e*6),26,1.2],[p(0,322,e*50),26,.9],[p(0,322,e*92),20,.5]],[0,1,0],{m:M.fin,g:.14,h:.14,b:.08,min:3,max:10});K.cb(p(0,331,0),[1.4,1.4,1.4],M.amber,.2);
   // 街から中心へ立つ高い塔
   const F=fr(0,250,-26),R_=dr(0);box(F,R_,[0,17,0],[4.4,17,4.4],M.white,.8);for(let j=0;j<9;j++)for(let s=0;s<4;s++)win(F,R_,[0,0,0,4.4,4.4],3.4,1.4+j*3.6,3.1+j*3.6,s);K.rod(F([0,34,0]),F([0,44,0]),.5,M.steel,6);K.cb(F([0,44.5,0]),[.9,.9,.9],M.amber,.1)}
  // 壊れた区画: 床が抜け、肋骨と垂れた管が見える
  if(v===2){for(let j=0;j<5;j++){const a=((j+.5)/5-.5)*A;for(const z of[-44,-22,0,22,44])K.rod(p(a,251,z),p(a,240-6*r(),z+(r()-.5)*8),.8,M.steel,6);K.truss(p(a,247,-48),p(a,247,48),4,10,.09)}for(let j=0;j<9;j++){const a=(r()-.5)*A*.8,z=(r()-.5)*90,L=6+r()*16;K.pipe([p(a,250,z),p(a+.01,250-L*.5,z+3*r()),p(a+.02,250-L,z+7*(r()-.5))],.35,M.raw,6)}for(let j=0;j<8;j++){const a=(r()-.5)*A*.8,F=fr(a,249,(r()-.5)*88),R_=dr(a);box(F,R_,[0,2,0],[2+r()*4,2+r()*3,2+r()*3],r()<.5?M.dark:M.raw,.3)}}
 });
 // 航路の灯: 細い柱と灯り
 put('s_buoy',29,K=>{K.lathe([0,0,0],[0,1,0],[[-3.4,0],[-3.0,.5],[-.8,.9],[.8,.9],[3.0,.5],[3.4,0]],M.white,10);for(let i=0;i<3;i++){const q=ry(i*2.094);K.cb(q([2.2,0,0]),[1.5,.8,.06],M.fin,.02,q)}K.lathe([0,3.4,0],[0,1,0],[[0,.42],[.6,.42],[.8,0]],M.amber,10)});
 // 飛び散る装甲板
 for(let i=0;i<3;i++)put('s_bit'+i,31+i,(K,r)=>{const Q=[[-1.2,-.7],[1.1,-.9+.4*r()],[.7,.9],[-.6,1.1]].map(p=>[p[0]+(r()-.5)*.5,p[1]+(r()-.5)*.5,0]);K.skin(Q,[0,0,1],{min:.9,max:3,h:.12});K.out_(Q.map(p=>[p[0],p[1],.08]),M.raw,[[0,0],[2,0],[2,2],[0,2]],[0,0,-1])});
 // ---- 旗艦の発着口の扉(1枚)。付け根=原点、板は下(-y)へ12.6m、幅20.6m(z)。外が+x。裏側に灯の帯 ----
 put('s_door',41,(K,r)=>{const W=10.3,H=12.6,P={g:.10,h:.30,b:.20,min:2.4,max:6.5,m:M.hull,skip:.05};
  K.skin([[.9,-.5,-W],[.9,-.5,W],[.9,-H,W],[.9,-H,-W]],[-1,-H/2,0],P);K.skin([[-.9,-.5,W],[-.9,-.5,-W],[-.9,-H,-W],[-.9,-H,W]],[1,-H/2,0],{...P,skip:.3});
  K.cb([0,-H/2,0],[.8,H/2-.4,W-.2],M.raw,.2);for(const e of[-1,1]){K.cb([0,-H/2,e*W],[1.15,H/2,.35],M.steel,.12);K.lathe([0,0,e*W*.55-1.6],[0,0,1],[[0,0],[0,1.15],[3.2,1.15],[3.2,0]],M.steel,10)}
  K.cb([0,-H,0],[1.2,.45,W],M.steel,.15);K.cb([-1.15,-H*.5,0],[.12,.30,W*.86],M.amber,.05);for(let i=0;i<4;i++)K.cb([1.35,-H*.8,(i-1.5)*5],[.25,.55,.9],M.steel,.1)});
 return O}
// 材質 120〜127。uv.x=板の番号*64+横(m) uv.y=縦(m)、縁の面は uv.y<-200。i.t=(明るさ, 種, 灯りの強さ, 焼け)
export const MAT=/*wgsl*/`
fn spMat(m:i32,i:VO,n0:vec3f)->Q2{var q:Q2;q.n=n0;q.r=.5;q.ao=1.;q.c=vec3f(.3);let uv=i.uv;let W=i.w;let tm=F.cam.w;let k=max(i.t.x,0.);let hot=i.t.w;
 switch m{
 case 120,122,124:{let id=floor(uv.x/64.+.5);let bv=step(uv.y,-200.);let p=vec2f(uv.x-id*64.,uv.y);let s=select(1.,.42,m==124);let h=h21(vec2f(id,3.7+floor(i.t.y*9.)*.0));let h2=h21(vec2f(id*1.7,11.3));let b=nz(p*.085*s+h2*7.+i.lp.zy*.01);let b2=nz(p*.37*s+h*5.);let b3=nz(p*1.7*s+h2);
  var c:vec3f;
  if(m==120){c=mix(vec3f(.044,.048,.055),vec3f(.098,.098,.097),h);c=mix(c,vec3f(.36,.125,.030),step(.87,h2));c=mix(c,vec3f(.21,.205,.195),step(h2,.09));}
  else if(m==122){c=mix(vec3f(.235,.245,.250),vec3f(.40,.395,.38),h);c=mix(c,vec3f(.46,.25,.040),step(.93,h2));c=mix(c,vec3f(.10,.105,.11),step(h2,.10));}
  else{c=mix(vec3f(.070,.078,.090),vec3f(.165,.166,.162),h);c=mix(c,vec3f(.27,.262,.245),step(.90,h2));}
  // 小割りの線・点検蓋・留め具
  let far=smoothstep(.05,.5,fwidth(p.x)+fwidth(p.y));let g=p*s/vec2f(1.35,.92)+h*3.;let on=step(.45,h21(vec2f(id,5.)));let l=max(line_(g.x,.012),line_(g.y,.016))*on*(1-far);let gi=h21(floor(g+.5)+id);c*=1+.22*(gi-.5)*on;
  let lid=step(.80,gi)*on;let e2=abs(fract(g)-.5);let bo=(1-smoothstep(.05,.10,length(vec2f(.5)-e2-vec2f(.10,.13))))*on*(1-far*1.0);
  c*=(.70+.62*b.g);let grime=smoothstep(.46,.72,b.r*.55+b2.g*.45);c=mix(c,vec3f(.030,.027,.025),grime*.55);let scr=smoothstep(.625,.67,b2.r*.45+b3.g*.55);c=mix(c,vec3f(.30,.295,.28),scr*.55);
  c*=1-.62*l;c*=1-.4*lid*.6;q.me=.42+.4*scr;q.r=mix(.34+.22*b2.b,.62,grime)-.08*bo;
  // 縁: 塗りがはげて地金が光る
  let wr=smoothstep(.38,.60,nz(W.xz*.31+W.y*.17).r);let ed=mix(c*1.5+.02,vec3f(.40,.385,.36),wr*.75);c=mix(c,ed,bv);q.me=mix(q.me,.85,bv*wr);q.r=mix(q.r,.30,bv);
  q.c=c;q.n=bump(n0,W,(-l*.012+bo*.010-lid*.006-scr*.002)*(1-bv));
  let fk=sat(k-1.)*.8;q.c=mix(q.c,vec3f(1.,.84,.62)*(.03+2.3*lum(q.c)),fk);q.em=fk*1.7;
  if(hot>.01){let hh=sat(hot*1.5-b2.g*.7);q.c=mix(q.c,vec3f(1.,.30,.06),hh);q.em=max(q.em,hh*6.);}}
 case 121:{ // 灯り。機首の真ん中にある物だけ、絞り羽根のある目にする
  let bl=.86+.14*sin(tm*9.+i.t.y*40.);q.c=vec3f(1.,.13,.006);q.em=(.30+1.9*i.t.z)*bl+max(k-1.,0.)*5.;q.r=.4;let e=i.lp.xy;let d=length(e)/1.12;
  if(d<1.2&&i.lp.z<-2.4){let a=atan2(e.y,e.x);let o=.20+.24*sat(i.t.z);let pu=1-smoothstep(o,o+.05,d);let sp=fract(a/6.2832*9.+d*1.1);let bd=smoothstep(.0,.05,sp)*(1-smoothstep(.93,1.,sp));let ir=smoothstep(o+.03,o+.07,d)*(1-smoothstep(.74,.78,d));let rg=smoothstep(.79,.82,d)*(1-smoothstep(.93,.97,d));
   q.c=mix(vec3f(1.,.15,.008),vec3f(.030,.018,.012),ir*(.35+.65*bd));q.em=(pu*(2.6+7.*i.t.z)+rg*(.9+2.6*i.t.z)+ir*(1-bd)*1.1+.02)*bl+max(k-1.,0.)*5.;q.r=mix(.12,.3,ir);q.me=.3*ir;}}
 case 123:{ // 窓の列。1.6mごとの枠。点いている窓と消えた窓
  let g=uv/vec2f(1.15,1.);let f=fract(g);let id=floor(g);let h=h21(id+floor(i.t.y*97.)+floor(W.y*.21));let fw=fwidth(g.x);let inw=smoothstep(.12,.12+fw+.02,f.x)*(1-smoothstep(.80-fw,.82,f.x));let on=step(.34,h);let av=smoothstep(.35,1.1,fw);let a=mix(inw*on,.42,av);q.c=mix(vec3f(.020,.022,.025),mix(vec3f(1.,.52,.19),vec3f(.62,.80,1.),step(.88,h)),a);q.em=a*(1.8+4.2*h)*(1-.0*k);q.r=.22;q.me=.2;}
 case 125:{if(i.t.y>5.){ // 敵弾: 赤紫の芯を黒い殻で囲む。恒星の光輪の中でも、影の中でも輪郭が残る
   let e=length(i.lp.xy);let o=smoothstep(1.42,1.62,e);q.c=mix(mix(vec3f(1.,.34,.62),vec3f(1.,.015,.27),smoothstep(.25,.95,e)),vec3f(.050,.001,.024),o);q.em=mix(5.2,1.,o);return q;}
  let d=length(uv);q.c=mix(vec3f(1.,.86,.62),vec3f(1.,.36,.08),smoothstep(.1,.95,d));q.em=(16.-8.*d)*(.35+1.1*i.t.z);q.r=.5;}
 case 126:{ // 光を受ける薄い板。濃い藍色のますと、光る筋
  let id=floor(uv.x/64.+.5);let bv=step(uv.y,-200.);let p=vec2f(uv.x-id*64.,uv.y);let far=smoothstep(.12,.7,fwidth(p.x)+fwidth(p.y));let g=p/vec2f(.46,.62);let l=max(line_(g.x,.05),line_(g.y,.05));let l2=line_(p.x/1.84+.5,.018);let h=h21(floor(g)+id);let b=nz(p*.2+id*.37);var c=mix(vec3f(.020,.030,.058),vec3f(.044,.060,.098),h)*(.7+.6*b.g);c=mix(c,vec3f(.33,.30,.25),max(l*.42,l2*.9)*(1-far*.6));c=mix(c,vec3f(.30,.29,.27),bv);let fk=sat(k-1.)*.8;q.c=mix(c,vec3f(1.,.84,.62)*(.018+1.7*lum(c)+.45*l*(1-far)),fk);q.em=fk*1.7;q.me=.55;q.r=mix(.16,.34,max(l,bv))+.12*b.r;if(hot>.01){q.c=mix(q.c,vec3f(1.,.34,.07),hot*.8);q.em=max(q.em,hot*5.);}}
 default:{ // 127 板の下の機械。大小の箱が詰まって見える
  let id=floor(uv.x/64.+.5);let p=vec2f(uv.x-id*64.,uv.y);let g1=p*.62;let g2=p*vec2f(1.9,1.3)+floor(g1)*.37;let h1=h21(floor(g1));let h2=h21(floor(g2)+7.);let far=smoothstep(.15,.9,fwidth(p.x)+fwidth(p.y));let hh=h1*.6+h2*.4;let l=max(line_(g2.x,.05),line_(g2.y,.05))*(1-far);let b=nz(p*.3+W.xz*.05);q.c=mix(vec3f(.016,.017,.019),vec3f(.068,.066,.063),mix(hh,.45,far))*(.7+.7*b.g);q.c*=1-.6*l;q.c=mix(q.c,vec3f(.20,.19,.175),smoothstep(.86,.90,h2)*(1-far)*.8);q.me=.7;q.r=.36+.25*h2;q.ao=mix(.45,.85,hh);q.n=bump(n0,W,(hh*.05-l*.03)*(1-far));let fk=sat(k-1.)*.8;q.c=mix(q.c,vec3f(1.,.84,.62)*(.03+2.3*lum(q.c)),fk);q.em=fk*1.7;}
 }return q;}
`;
