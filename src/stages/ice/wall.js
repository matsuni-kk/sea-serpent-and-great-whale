// 弾が跳ねる磨かれた青い氷の壁。区間ごとに氷のでき方を変える: 流氷原・谷・湖=崩れ落ちる氷河の前面 / 斜面=凍った滝 / 洞の中=大きく割れて、貝殻のようにえぐれた面
import{Kit}from'../../kit.js';import{rng,norm,cross,sub,add,mul,dot,lerp,smooth,sat}from'../../math.js';import{M,cry}from'./form.js';import{at,place,zone,roof}from'./plan.js';import{stack,crag}from'./serac.js';
export const BACK=16; // 地形はこの分だけ奥に下がっている(terrain.js と同じ数)
export const inn=(m,sd,s)=>{const a=at(m,s);return[a.hz*sd,.18,-a.hx*sd]};
export const frame=(m,sd)=>({pt:(s,l,v)=>place(m,s,sd*(at(m,s).w+l),v),N:s=>inn(m,sd,s),y:s=>at(m,s).y});
// 高さと出入りのゆるい波。同じ高さの壁が続かないように、塔の集まりごとに山と切れ目を作る
const wave=(s,i)=>.55*Math.sin(s/37+i*2.1)+.30*Math.sin(s/16.3+i*4.7)+.25*Math.sin(s/83+i);
// 崩れ落ちる氷河の前面。幅も高さも傾きも違う氷の塔が、深い割れ目を挟んで並ぶ
function front(F,K,m,q,R,z){const sd=q.sd,f=frame(m,sd),end=s=>smooth(q.s0-12,q.s0+40,s)*(1-smooth(q.s1-40,q.s1+12,s)),T=[{lo:4.5,hi:15,big:.16,up:15,off:4.2,hol:.22,skew:.30,ice:.18},{lo:5,hi:17,big:.22,up:16,off:5.4,hol:.26,skew:.34,ice:.36},0,{lo:7,hi:20,big:.16,up:10,off:4.6,hol:.34,skew:.26,ice:.42},{lo:4.5,hi:14,big:.12,up:20,off:4.0,hol:.12,skew:.26,ice:.22},{lo:5.5,hi:18,big:.16,up:9,off:5.4,hol:.40,skew:.50,ice:.55}][z];
 let s=q.s0-8,k=(R()-.5)*T.skew;while(s<q.s1+8){const w=R()<T.big?T.hi*(1.1+R()*.7):T.lo+R()*(T.hi-T.lo)*R()+R()*2,sc=s+w/2,e=end(sc),c=at(m,sc).c,wv=wave(sc,q.i),low=R()<.16,k1=Math.max(k-.26,Math.min(k+.26,(R()-.5)*T.skew)),gp=R()<.34?1+R()*2.8:.15+R()*.5;
  const tp=lerp(q.v1*.30,q.v1+3+T.up*(.55*wv+.62*R()*R())+(low?-9-R()*6:0),.2+.8*e),off=Math.max(.7,T.off*(.75-.75*wv)*.8+R()*R()*3.4+(low?3:0))+(1-e)*8;
  const Tp=stack(K,f,R,{s0:s+gp/2,s1:s+w-gp/2,k0:k,k1,v0:-c-5,v1:tp,vm:q.v1*.2-c*.3,off,mt:M.wall,back:BACK,rim:q.v1+3,cut:z===5,ice:T.ice,hollow:T.hol,foot:R()<.6?8+R()*9:0});
  // 上に載った、落ちかけの塊
  if(e>.5)for(let i=0;i<2;i++){if(R()<.35)continue;const r=1.4+R()*R()*4,x=sc+(R()-.5)*w*.7;crag(K,f.pt(x,Tp.o+r*1.3+R()*3,Tp(x)-1),r*(.8+R()*.5),r*(.8+R()*.5),r*(1+R()*1.6),R()*3,R,{mt:R()<.6?M.wall:M.firn,dn:18,lean:.22,tilt:.5})}
  s+=w;k=k1}
 if(z<5)apron(F,K,m,q,R,z)}
// 前面から崩れ落ちて、裾に積もった氷。大きな塊は半分うまって傾く
function apron(F,K,m,q,R,z){const sd=q.sd,L=q.s1-q.s0,g=(s,l)=>{const p=place(m,s,sd*l,0);return[p[0],F.top(p[0],p[2]),p[2]]},P=[];for(let s=q.s0+10;s<q.s1;s+=34+R()*46)P.push([s,.45+.55*R()]);
 for(const[sc,h]of P){const w=at(m,sc).w,sp=13+R()*16,n=Math.round(20*h+6);
  for(let i=0;i<n;i++){const u=R(),ds=(R()+R()+R()-1.5)*sp*1.1,o=Math.pow(u,1.4)*17*h,near=1-o/17,c=1-Math.min(1,Math.abs(ds)/(sp*1.6)),r=(.7+R()*R()*3.6*(.35+near))*(.6+.5*h),p=g(sc+ds,w+3-o),y=near*c*7*h*R();crag(r<2?K.d||K:K,[p[0],p[1]+y,p[2]],r*(.7+R()*.8),r*(.7+R()*.8),r*(.5+R()*.9),R()*3,R,{mt:R()<.58?M.wall:M.firn,dn:r*.9+y,lean:.5,tilt:.9,n:5+(R()*2|0),cut:1+(R()*2|0)})}
  if(R()<.62){const r=4.5+R()*4.5,p=g(sc+(R()-.5)*sp,w-1-R()*6);crag(K,p,r*(.6+R()*.4),r*(.8+R()*.5),r*(.8+R()*1.0),R()*3,R,{mt:M.wall,dn:4,lean:.7,tilt:.9})}}}
// なめらかに波打つ氷の面。fn(s,v)=横の位置 cr(s,v)=0..1(1は薄く光る出っ張り)
function sheet(K,m,sd,s0,s1,v0,v1,fn,cr,ds,dv,tf=s=>3*Math.sin(s/19)+2*Math.sin(s/7.3),snow=1){const I=Math.ceil((s1-s0)/ds),Jn=Math.ceil((v1-v0)/dv),P=[],top=[];for(let j=0;j<=Jn;j++){const row=[];for(let i=0;i<=I;i++){const s=s0+(s1-s0)*i/I,t=j/Jn,v=lerp(v0,v1+tf(s),t);row.push([place(m,s,sd*(at(m,s).w+Math.max(.3,fn(s,v))),v),s,v,cr(s,v)])}P.push(row)}
 const nor=(j,i)=>{const a=P[j][Math.min(I,i+1)][0],b=P[j][Math.max(0,i-1)][0],c=P[Math.min(Jn,j+1)][i][0],d=P[Math.max(0,j-1)][i][0];let g=norm(cross(sub(a,b),sub(c,d)));return dot(g,inn(m,sd,P[j][i][1]))<0?mul(g,-1):g},NN=P.map((r,j)=>r.map((_,i)=>nor(j,i)));
 for(let j=0;j<Jn;j++){const u=Math.min(5,Math.floor(j/Jn*6)),b=K.n;for(let i=0;i<=I;i++)for(const k of[0,1]){const q=P[j+k][i];K.vert(q[0],NN[j+k][i],M.wall,.05+.93*q[3],u+.90+.08*k)}for(let i=0;i<I;i++){const o=b+i*2;K.tri(o,o+2,o+1);K.tri(o+1,o+2,o+3)}}
 // 上の縁に積もった雪
 if(snow)for(let i=0;i<I;i++){const e=mul(inn(m,sd,P[0][i][1]),-1),A=P[Jn][i][0],B=P[Jn][i+1][0],q=(p,b,h)=>add(p,[e[0]*b,h,e[2]*b]);for(const Q of[[A,B,q(B,2,1.3),q(A,2,1.3)],[q(A,2,1.3),q(B,2,1.3),q(B,BACK+6,3.4),q(A,BACK+6,3.4)]]){let g=norm(cross(sub(Q[1],Q[0]),sub(Q[2],Q[0])));if(g[1]<0)g=mul(g,-1);K.face(Q,M.snow,[[0,0],[1,0],[1,1],[0,1]],g)}}
 return P[Jn].map(q=>q[0])}
const h1=(a,b,c)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
// 凍った滝: 太さの違う氷の筋が、段ごとに膨らみながら折り重なる
function falls(K,m,q,R){const sd=q.sd,tier=21,cols=k=>{const A=[];let s=q.s0-14;while(s<q.s1+14){const w=3.2+R()*R()*10;A.push([s+w/2,w/2,R()]);s+=w*.86}return A},T=[cols(),cols(),cols()],ix=T.map(()=>0);
 const lobe=(A,s)=>{let lo=0,hi=A.length-1;while(lo<hi){const c=lo+hi>>1;if(A[c][0]+A[c][1]<s)lo=c+1;else hi=c}let b=0;for(let i=Math.max(0,lo-1);i<=Math.min(A.length-1,lo+1);i++){const x=(s-A[i][0])/(A[i][1]*1.12);if(x*x<1)b=Math.max(b,Math.sqrt(1-x*x)*(.55*A[i][1]+.5)*(.6+.7*A[i][2]))}return b};
 const ph=s=>4*Math.sin(s/31)+3*Math.sin(s/12.7+2),bul=(s,v)=>{const y=(v+80+ph(s))/tier,k=Math.floor(y),f=y-k,a=lobe(T[k%3],s),b=lobe(T[(k+1)%3],s);return[a*(.55+.75*Math.pow(1-f,.7))*smooth(1,.90,f)+b*.55*smooth(.72,1,f),1.9*Math.pow(1-f,1.6)]};
 const cell2=s=>{const k=Math.floor(s/29+.35*Math.sin(s/61)),r=h1(k,q.i,7);return r<.28?-9-8*h1(k,q.i,8):r>.66?6+15*h1(k,q.i,9):1},tf=s=>{let a=0;for(let d=-2;d<=2;d++)a+=cell2(s+d*2.4)/5;return a+3*Math.sin(s/9.7)+1.6*Math.sin(s/4.1)},big=s=>1.5+5.4*wave(s,q.i+3)+1.4*Math.sin(s/17.3),fn=(s,v)=>{const[b,t]=bul(s,v),u=sat((v+40)/(q.v1+40)),jg=9*Math.sin(v/7.3+q.i)+6*Math.sin(v/3.1+q.i*2)+5*Math.sin(v/15),e=smooth(q.s0-6,q.s0+15,s+jg)*(1-smooth(q.s1-15,q.s1+6,s+jg));return 6.4+big(s)*.7+3.2*u-b-t+(1-e)*8},cr=(s,v)=>.10+.88*Math.pow(sat(bul(s,v)[0]/4.6),1.3);
 const c=at(m,q.s0).c;sheet(K,m,sd,q.s0-8,q.s1+8,-c-5,q.v1+2,fn,cr,1.7,2.1,tf);
 // 縁の上に載った、割れかけの氷の塔
 for(let s=q.s0;s<q.s1;s+=5+R()*13){const h=tf(s),r=2+R()*R()*6;if(R()<.7)crag(K,place(m,s,sd*(at(m,s).w+fn(s,q.v1)+r*.7+R()*5),q.v1+h-1),r*(.6+R()*.5),r*(.6+R()*.5),r*(.8+R()*1.6),R()*3,R,{mt:R()<.45?M.wall:M.firn,dn:16,lean:.2,tilt:.5})}
 // 段の下と上の縁から垂れる太いつらら
 for(let s=q.s0;s<q.s1;s+=1.5+R()*3.4){const N=inn(m,sd,s);for(let k=0;k<2;k++){const v=k?q.v1+tf(s)-.5:-c+12+R()*(q.v1+c-26),L=k?3+R()*R()*13:1.5+R()*R()*7,l=Math.max(.5,fn(s,v)-.25);cry(K.d||K,place(m,s,sd*(at(m,s).w+l),v),norm([N[0]*.05,-1,N[2]*.05]),L,.22+L*.06,M.ice,R,5,.35)}}
 return fn}
export function wall(F,m,q){const R=rng(910+q.i*13),K=new Kit(),z=zone(q.s0+60),cv=z===3&&roof((q.s0+q.s1)/2)>.5;K.d=new Kit(); // K.d=近くでだけ描く細かい物(雪の縁・つらら・小さなかけら)
 if(z===2){falls(K,m,q,R);apron(F,K,m,q,R,z)}else if(cv)front(F,K,m,q,R,5);else front(F,K,m,q,R,z);
 return[{...K.out(),far:q.th?3000:cv?1000:1700},...(K.d.n?[{...K.d.out(),far:cv?420:800,ns:1}]:[])]}
