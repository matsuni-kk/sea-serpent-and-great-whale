// 門番の絵。Tripoで1体丸ごと作った assets/boss/deep_keeper を、骨で動かす(骨の名前は tripo/deep/骨組み.mjs)
// 当たりの場所(肘=触手の的、炉)は keeper.js が決め、骨をそこへ運ぶ。狙う所と絵がずれない
import{add,sub,mul,mad,dot,cross,norm,dist,lerp,sat,smooth,qaxis,qmul,qrot,qlook}from'../../math.js';import{ARMS,frame}from'./keeper.js';
const N='deep_keeper',K=8,TAU=6.2831853,X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],R=Math.random,sph=()=>[R()*2-1,R()*2-1,R()*2-1],inv=q=>[-q[0],-q[1],-q[2],q[3]],mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const bez=(A,B,D,E,t)=>{const u=1-t;return[0,1,2].map(k=>u*u*u*A[k]+3*u*u*t*B[k]+3*u*t*t*D[k]+t*t*t*E[k])};
const spr=(o,k,to,w,z,dt)=>{let x=o[k]??to,v=o[k+'v']||0;const n=Math.max(1,Math.ceil(dt*w/.4)),h=dt/n;for(let i=0;i<n;i++){v+=(w*w*(to-x)-2*z*w*v)*h;x+=v*h}o[k]=x;o[k+'v']=v;return x};
// 線に沿う向き。付け根から先へ、ねじれないように運ぶ
const along=(P,u)=>P.map((p,k)=>{const T=norm(sub(P[Math.min(P.length-1,k+1)],P[Math.max(0,k-1)]));u=norm(mad(u,T,-dot(u,T)));return qlook(T,0,u)});
let R0=null;const rest=s=>{const b=n=>s.h.bones[s.ix[n]].o,L=[];for(let i=0;i<14;i++){const nm=i<9?`a${i}_`:`r${i-9}_`,P=[];for(let k=1;k<(i<9?K:3);k++)P.push(b(nm+k));P.unshift(sub(mul(P[0],2),P[1]));let g=0;for(let k=1;k<P.length;k++)g+=dist(P[k],P[k-1]);L.push({nm,P,g,q:along(P,Y_).map(inv)})}const H=[];for(let k=0;k<8;k++){const o=b('bl'+k),l=Math.hypot(o[0],o[1]);H.push([-o[1]/l,o[0]/l,0])}return{L,H,dn:[0,1,2,3,4].map(k=>mul(norm(b('dn'+k)),-1)),core:b('core')}};
export function drawKeeper(X,cx,B){const big=cx.R.big,s=big.S[N],{f,time:t,dt}=cx;if(!s)return;R0||=rest(s);const o=X.nv||={P:[]},[d,rt]=frame(X),die=X.act==='die',cr=X.crush||0,op=X.open||0,ch=X.charge||0,fl=X.core.flash||0,dent=X.dent||0,loc={},st={};
 // 胴: ゆっくり上下に息をし、溜めで引き、撃つと押し返される。急に向きを変えると、横の球が遅れて揺れる
 if(X.c!==o.c){if(o.c!==undefined)o.rcv=(o.rcv||0)-26;o.c=X.c}if(X.m!==o.m){if(X.m==='beam')o.rcv=(o.rcv||0)+60;o.m=X.m}
 const rc=spr(o,'rc',-4.5*smooth(0,1,ch)*(X.m==='beam'?0:1),9,.34,dt),lg=spr(o,'lg',(X.yv||0)*.35,5,.22,dt),sh=die?.016*Math.sin(t*43)*sat(X.t*2)*(1-cr*.5):ch>.4?.003*Math.sin(t*59):0,bs=1-.24*cr;
 const q=qmul(qlook(d,0),qmul(qaxis(X_,.018*Math.sin(t*.55)-.006*rc+.10*cr),qaxis(Z_,.014*Math.sin(t*.6)-lg*.25+sh+.12*cr))),p=add(X.p,add(mul(d,rc),[0,X.dv-4+1.6*Math.sin(t*.8),0])),W=v=>add(p,qrot(q,mul(v,bs)));
 const flick=.88+.12*Math.sin(t*9)*Math.sin(t*4.3),dead=dent>.35?(Math.sin(t*31+Math.sin(t*7)*4)>.75-dent?1:.35):1,lamp=die?(R()<.5*(1-cr)?.9:.08):(.95-.35*dent)*flick*dead,all=[fl*.05,0,lamp,.06*dent+.22*cr];loc.body={s:bs};
 // 絞り羽根: 1枚ずつ少し遅れて、ふちのちょうつがいで外へ跳ね上がる
 for(let k=0;k<8;k++){const u=smooth(.05*k,.55+.055*k,op);loc['bl'+k]={q:qaxis(R0.H[k],-1.92*u-(ch>.3?.05*Math.sin(t*37+k*2):0)*op)};st['bl'+k]=[fl*.10,0,lamp,.10*op+.35*ch]}
 const cw=mix(W(R0.core),X.core.p,die?1-cr:smooth(.1,.9,op)),wk=X.wk>0?1:0;loc.core={p:cw,s:lerp(1,1.22,op)*(1+.05*op*Math.sin(t*6)+.10*ch)*(1-.7*cr),q:qaxis(Z_,op*t*.45)};st.core=[fl*.55,0,.55+1.5*op+2.0*ch+.8*wk,.10+.30*op+.45*ch];
 // 横の球と、外殻のへこみ。体力が減るごとに1か所ずつ、最後は順に大きくつぶれる
 [['tankR',1,1.3],['tankL',-1,2.25]].forEach(([n,g,T])=>{const c=die?smooth(T,T+.14,X.t):0;loc[n]={q:qmul(qaxis(Z_,-lg*.8+g*.012*Math.sin(t*.8-.6)),qaxis(X_,.014*Math.sin(t*.7+g))),s:1-.5*c};st[n]=[fl*.05,0,lamp*(1-c),.35*c]});
 R0.dn.forEach((v,k)=>{const a=8.5*smooth(.10+.14*k,.17+.14*k,dent)+(die?17*smooth(.25+.62*k,.40+.62*k,X.t):0);loc['dn'+k]={o:mul(v,a)};st['dn'+k]=[fl*.05,0,lamp,.06*dent+.022*a*(die?1:.35)]});
 // 腕
 R0.L.forEach((L,i)=>{const n=L.P.length,A=W(L.P[0]),P=L.P.map((v,k)=>{const u=k/(n-1),g=u*u*(i<9?6.5:9);return add(W(v),add(mul(rt,g*Math.sin(t*.75-u*1.4+i*1.9)),[0,g*.8*Math.sin(t*.95-u*1.7+i*2.7),0]))}),out=norm(sub(P[1],A));let e=null,w=0,cut=0,hot=0,sl=0,kj=4,th=1;
  if(i<9){e=X.arm[i];cut=e.cut||0;const a=ARMS[i],J=e.p,ph=e.ph,up=a[3]>0?1:-1,V=e.w_||0;w=smooth(0,1.6,V);hot=e.on?1:0;
   if(!cut&&V>0){const D=mad(J,norm(add(norm(sub(J,A)),[0,.5*up,0])),-30),tw=norm(sub(f.p,J)),side=norm(cross(tw,Y_));let T=add(J,add(mul(tw,34+16*w),add(mul(side,(a[2]>0?1:-1)*(20+10*Math.sin(t*.8+ph))),[0,up*(22+10*Math.sin(t*1.1+ph)),0])));
    // 薙ぎ払い: 高く構えて止まり、0.36秒で層を横切り、行き過ぎてから戻る
    const z=X.slap&&X.slap.e===e?X.slap:null;if(z){const u=z.t/z.T,h=add(f.p,add(mul(f.rt,lerp(-120,130,smooth(.86,1.22,u))),[0,z.b*13-f.h*.6+(1-smooth(0,.8,u))*z.b*46,0])),b=mad(h,f.f,14);sl=smooth(0,.75,u)*(1-smooth(1.25,1.55,u));T=mix(T,b,sl)}
    T=mad(T,norm(sub(T,J)),-18);const M=dist(J,T),C1=add(J,mul(norm(sub(J,D)),M*.38)),C2=add(T,add(mul(side,Math.sin(t*1.3+ph)*M*.10),[0,up*M*.16,0]));
    // 骨は、付け根から肘を通って爪までの線の上へ等しい間隔で置く(1か所だけ伸びて模様が流れないように)。伸びたぶんは少し太らせる
    const S=[A];for(let k=1;k<=12;k++)S.push(bez(A,mad(A,out,26),D,J,k/12));for(let k=1;k<=12;k++)S.push(bez(J,C1,C2,T,k/12));const l=[0];for(let k=1;k<S.length;k++)l.push(l[k-1]+dist(S[k],S[k-1]));const al=l.at(-1);kj=lerp(4,7*l[12]/al,w);th=lerp(1,Math.min(1.8,Math.max(1,Math.sqrt(al/L.g))),w);
    for(let k=1,m=1;k<n;k++){const y=al*k/7;while(m<S.length-1&&l[m]<y)m++;P[k]=mix(P[k],mix(S[m-1],S[m],sat((y-l[m-1])/(l[m]-l[m-1]||1))),smooth(0,1.35,V-k*.035))}}
   // 外れた腕: 撃たれた向きへ跳ね、力が抜けて、付け根から垂れ下がる
   if(cut>0||die){const c=cut||X.t-.12*i,Q=o.P[i]||P,h=norm([out[0],0,out[2]]),bk=norm(sub(X.p,f.p)),l=cross(h,Y_);if(c>0){for(let k=1;k<n;k++){const u=k/(n-1),g=smooth(0,1,(c-.10-.2*u)/1.15),m=add(A,add(mul(h,34*(1-Math.exp(-3*u))),add([0,-96*Math.pow(u,1.25)*bs,0],mul(l,8*u*Math.sin(t*.7-u*1.6+i)))));P[k]=add(mix(Q[k],m,g),mul(bk,13*u*Math.sin(Math.PI*sat(c/.42))))}if(dt>0&&c<3&&R()<.7)B.bub(add(P[4],mul(sph(),6)),mul(sph(),5),.3+R()*.8,1.6+R())}}
   else o.P[i]=P}
  const Q=along(P,qrot(q,Y_));for(let k=1;k<n;k++){const near=i<9?Math.exp(-(((k-kj)/.8)**2)):0,x=e?.flash||0,c=cut>0?Math.exp(-cut*1.6):0;loc[L.nm+k]={p:P[k],w:qmul(Q[k],L.q[k]),s:th*(1+.10*near*hot*(1+.5*Math.sin(t*5+i)))*bs};st[L.nm+k]=[x*(.06+.30*near),0,cut>0?0:lamp,hot*near*(.75+.25*Math.sin(t*5+i))+sl*.35*smooth(kj,7,k)+c*near]}});
 big.put(N,big.pose(N,p,q,1,loc),1,all,st);return cw}
