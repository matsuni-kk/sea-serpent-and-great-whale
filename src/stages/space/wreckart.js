// 沈んだ艦の絵。中の筒は plan.js の板(wreck)から作るので、抜けた板の穴・差す光・当たり判定と必ず一致する
// 外形(左と下の船体・断面の甲板・艦橋・砲塔)は、恒星の反対側に寄せる。筒の中へ余計な影を落とさないため
// 形は世界の向きのまま、150mごとの塊に分ける
import{course,wreck,ring8,SEC,WR,RIB}from'./plan.js';import{place,at}from'../track.js';
import{add,sub,mul,mad,norm,cross,dot,len,lerp,rng,smooth}from'../../math.js';import{Hull,M}from'./ships.js';
const mid=P=>mul(P.reduce((a,b)=>add(a,b)),1/P.length),CK=5,lerp3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)],rest=()=>new Promise(r=>setTimeout(r,0));
// 外形の輪郭 [右+, 上+]。筒の左上の角から、左と下を回って右下の角へ
const outer=s=>{const[w,c]=SEC(s),a=w*.42,u=(s-WR[0])/(WR[1]-WR[0]),k=1-.30*smooth(.55,1,u);return[[-w+a,c+3.4],[-w-26*k,c+24*k],[-w-82*k,c+13*k],[-w-102*k,-6],[-w-76*k,-c-46*k],[-w+6,-c-70*k],[w*.35,-c-50*k],[w-a,-c-3.4]]};
// 高さyで、折れ線が横切る位置(小さい順)
const cutY=(P,y)=>{const X=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];if((a[1]>y)!==(b[1]>y))X.push(lerp(a[0],b[0],(y-a[1])/(b[1]-a[1])))}return X.sort((a,b)=>a-b)};
export async function wreckArt(O){const C=course(),m=C.main,W=wreck(C),N=Math.round((WR[1]-WR[0])/RIB),set=[],hole=new Map();for(const p of W)hole.set(p.i+'_'+p.k+'_'+p.j,p.hole);
 const reg=(k,K,o,s,far)=>{O[k]=K.out();set.push({k,p:o,s,far})};
 for(let c=0;c*CK<N;c++){const K=new Hull(300+c),r=rng(700+c),sc=WR[0]+(c*CK+CK/2)*RIB,o=place(m,sc,0,0),L=p=>sub(p,o),pt=(s,q)=>L(place(m,s,q[0],q[1])),ax=s=>L(place(m,s,0,0));
  for(const p of W){if((p.i/CK|0)!==c)continue;const Q=p.w.map(L),q=mid(Q),cen=ax(p.s+RIB/2),out=norm(sub(q,cen));
   if(!p.hole){
    // 内側の板。外を向いた点を「内側」として渡すと、面は艦の中を向く
    K.skin(Q,mad(q,out,30),{m:M.hull,min:5.2,max:13,h:.42,g:.24,b:.18,skip:.10});
    if(p.k<3||p.k===7)K.skin(Q.map(v=>mad(v,out,3.4)),cen,{m:M.hull,min:12,max:27,h:.8,g:.35,b:.4,skip:0});
    // 船室の窓の列。大きさの比べ物
    if((p.k===0||p.k===4)&&r()<.6){const a=lerp3(Q[0],Q[1],.62),b=lerp3(Q[3],Q[2],.62),u=norm(sub(b,a)),v=norm(cross(out,u)),A=mad(mad(a,u,4),out,-.7),B=mad(mad(b,u,-4),out,-.7),w=len(sub(B,A));K.face([A,B,mad(B,v,1.7),mad(A,v,1.7)],M.win,[[0,0],[w,0],[w,1],[0,1]],mul(out,-1))}
   }else for(let e=0;e<4;e++){ // 穴の縁: 外へめくれた破片
    const a=Q[e],b=Q[(e+1)%4],n=2+(r()*2|0);for(let t=0;t<n;t++){if(r()<.35)continue;const u=(t+r()*.6)/n,p0=lerp3(a,b,u),p1=lerp3(a,b,Math.min(1,u+.2+r()*.2)),in_=norm(sub(q,mid([p0,p1]))),l=2+r()*5.5,tip=add(mad(mid([p0,p1]),in_,l),mul(out,(r()<.75?1:-.35)*l*.7)),T=[p0,p1,tip];K.out_(T,M.hull,[[0,0],[2,0],[1,l]],mad(q,out,-20));K.out_(T.map(v=>mad(v,out,.25)),M.raw,[[0,0],[2,0],[1,l]],mad(q,out,20))}}
  }
  // 骨の輪。両どなりとも抜けている所は、折れて途中で終わる
  for(let i=c*CK;i<Math.min(N+1,(c+1)*CK+(c*CK+CK>=N?1:0));i++){const s=WR[0]+i*RIB,A=ring8(s),h=at(m,s),fw=[h.hx,0,h.hz],cen=ax(s),big=i%3===0?1.5:1;for(let k=0;k<8;k++){const n=(k+1)%8,a=pt(s,A[k]),b=pt(s,A[n]),g=[i-1,i].filter(x=>x>=0&&x<N).every(x=>hole.get(x+'_'+k+'_0')),e=g?.25+.3*r():1,B=lerp3(a,b,e),d=norm(sub(B,a)),nn=norm(sub(cen,mid([a,B]))),up=norm(sub(nn,mul(d,dot(nn,d)))),c0=mad(mid([a,B]),up,1.1*big),hl=len(sub(B,a))/2,R=q=>add(add(mul(d,q[0]),mul(up,q[1])),mul(fw,q[2]));
    K.cb(c0,[hl,1.1*big,.8*big],M.hull,.18,R);K.cb(mad(c0,up,1.2*big),[hl,.22,1.5*big],M.steel,.06,R);
    if(!g){K.cb(mad(a,up,2.2*big),[.6,.4,.6],M.amber,.08);if(hl>9)for(const t of[-.5,.5])K.cb(add(mad(c0,d,hl*t),mul(up,-.5)),[.5,1.6*big,1.1*big],M.raw,.1,R)}}}
  // 管と電線。壁から2〜4mの所を前後に走る。ちぎれた所は垂れる
  for(let t=0;t<9;t++){const k=[1,2,3,2,1,3,5,7,2][t],u=.12+.76*r(),R=.22+.7*r()*r(),cut=r()<.4?r()*CK|0:-1;let P=null;for(let i=0;i<=CK;i++){const s=WR[0]+(c*CK+i)*RIB;if(s>WR[1])break;const A=ring8(s),n=(k+1)%8,v=[lerp(A[k][0],A[n][0],u)*.955,lerp(A[k][1],A[n][1],u)*.945],q=pt(s,v);if(P&&i-1!==cut)K.rod(P,q,R,R>.4?M.steel:M.raw,R>.4?7:4);else if(P){const d=mul(sub(q,P),.3),z=[0,-3-4*r(),0];K.rod(P,add(add(P,d),z),R,M.raw,5);K.rod(add(add(P,d),z),add(add(P,mul(d,1.25)),mul(z,1.9)),R*.9,M.raw,5)}P=q}}
  // くびれた所=炉のまわり: 太い円筒と、まだ熱い継ぎ目が並ぶ
  for(let i=c*CK;i<(c+1)*CK&&i<N;i++){const s=WR[0]+(i+.5)*RIB,u=(s-WR[0])/(WR[1]-WR[0]);if(u<.37||u>.66)continue;const A=ring8(s),h=at(m,s),fw=[h.hx,0,h.hz];for(let k=0;k<8;k++){if(hole.get(i+'_'+k+'_0'))continue;const n=(k+1)%8,q=pt(s,[(A[k][0]+A[n][0])/2,(A[k][1]+A[n][1])/2]),o2=norm(sub(q,ax(s))),c1=mad(q,o2,-1.2),R=Math.min(5.2,len(sub(pt(s,A[k]),pt(s,A[n])))*.24);K.lathe(mad(c1,fw,-11.5),fw,[[0,0],[0,R*.7],[1.4,R],[9,R],[9.6,R*1.12],[10.4,R*1.12],[10.4,R*.92],[12.6,R*.92],[12.6,R*1.12],[13.4,R*1.12],[14,R],[21.6,R],[23,R*.7],[23,0]],M.hull,12);K.lathe(mad(c1,fw,-.9),fw,[[0,R*.95],[1.8,R*.95]],M.amber,12)}}
  // 炉の前後の区画: 側面に回廊と扉、上の斜面にタンクと風洞、下の斜面に固縛した荷。どれも壁から6m以内に収める
  for(let i=c*CK;i<(c+1)*CK&&i<N;i++){const s=WR[0]+(i+.5)*RIB,u=(s-WR[0])/(WR[1]-WR[0]);if(u>.37&&u<.66||i<1||i>N-2)continue;const A=ring8(s),h=at(m,s),fw=[h.hx,0,h.hz];for(let k=0;k<8;k++){if(hole.get(i+'_'+k+'_0')||hole.get(i+'_'+k+'_1'))continue;const n=(k+1)%8,a=pt(s,A[k]),b=pt(s,A[n]),q=mid([a,b]),o2=norm(sub(q,ax(s)));let t=norm(sub(b,a));if(t[1]<0)t=mul(t,-1);const nn=norm(sub(o2,mul(t,dot(o2,t)))),hl=len(sub(b,a))/2,T=(x,y,z)=>add(q,add(add(mul(t,x),mul(nn,-y)),mul(fw,z))),R=v=>add(add(mul(t,v[0]),mul(nn,-v[1])),mul(fw,v[2])),bx=(x,y,z,e,mt,bb=.12)=>K.cb(T(x,y,z),e,mt,bb,R);
    if(k===0||k===4){for(const[f,ok]of[[-.42,1],[.36,r()<.72]]){if(!ok)continue;const x=hl*f,cutz=r()<.22?r()*9:14.2,zl=(cutz-14.2)/2,hz=(cutz+14.2)/2;bx(x,2.5,zl,[.22,2.4,hz],M.steel,.06);bx(x-.5,.9,zl,[.35,.35,hz],M.raw,.08);for(const y of[1.0,1.9])K.rod(T(x+y,4.75,-14.2),T(x+y,4.75,cutz),.09,M.steel,4);for(let z=-13;z<cutz;z+=3.4)K.rod(T(x,4.75,z),T(x+1.9,4.75,z),.08,M.steel,4);for(let z=-12;z<cutz;z+=8)K.rod(T(x-.2,4.4,z),T(x-3.4,.4,z),.22,M.raw,5);
      // 扉と、足もとの灯り
      for(let z=-11;z<cutz-1;z+=5.5){if(r()<.42)continue;const lit=r()<.55;bx(x+1.75,.55,z,[1.6,.25,1.15],M.hull,.12);const F=(xx,zz)=>T(x+xx,.86,z+zz);K.face([F(.35,-.8),F(.35,.8),F(3.0,.8),F(3.0,-.8)],lit?M.win:M.dark,[[0,0],[1,0],[1,2],[0,2]],mul(nn,-1))}for(let z=-12;z<cutz;z+=6)if(r()<.7)bx(x-.34,3.4,z,[.10,.35,1.5],M.win,.03)}
     // 壁の縦通材と、束ねた管
     for(const f of[-.8,-.05,.74])bx(hl*f,.75,0,[.32,.6,14.4],M.raw,.1);for(let j=0;j<3;j++)K.rod(T(hl*.12+j*1.15,1.0,-15),T(hl*.12+j*1.15,1.0,15),.42,j?M.steel:M.raw,7)}
    else if(k===1||k===3){const w=hl*.5,m2=r()<.5?M.white:M.hull;if(r()<.62)for(const x of[-w,w]){const R0=Math.min(3.1,hl*.36);K.lathe(T(x,2.7,-12.6),fw,[[0,0],[.4,R0*.55],[1.6,R0*.92],[3,R0],[11.4,R0],[11.6,R0*1.10],[13.2,R0*1.10],[13.4,R0],[22,R0],[23.4,R0*.92],[24.6,R0*.55],[25,0]],m2,14);for(const z of[-8,8])bx(x,1.6,z,[R0*1.12,1.6,.5],M.raw,.12);K.lathe(T(x,2.7,-6.4),fw,[[0,R0*1.03],[.7,R0*1.03]],M.amber,14)}
     else{bx(0,2.2,0,[hl*.44,2.0,14.6],M.steel,.5);for(let z=-12;z<14;z+=4){bx(0,2.2,z,[hl*.47,2.15,.3],M.raw,.08);if(r()<.6)for(let j=0;j<4;j++)bx(-hl*.24+j*hl*.16,4.28,z+2,[hl*.055,.10,1.2],M.dark,.03)}}}
    else if(k===5||k===7){for(let z=-11.5;z<12;z+=6.1)for(let x=-hl*.62;x<hl*.7;x+=5.6){if(r()<.36)continue;const m2=r()<.34?M.white:r()<.5?M.foe:M.hull,H=1.6+r()*.9;bx(x,H+.2,z,[2.55,H,2.75],m2,.16);for(const e of[-1.5,1.5])bx(x+e,H+.2,z,[.14,H+.10,2.86],M.raw,.04);if(r()<.35)bx(x+(r()-.5),H*2+1.1,z+(r()-.5)*.8,[1.4,.8,1.7],M.raw,.14)}for(const f of[-.86,.86])bx(hl*f,.7,0,[.35,.7,14.4],M.steel,.1)}
    else for(let j=-2;j<=2;j++)bx(hl*.36*j,.8,0,[.4,.7,14.4],j%2?M.raw:M.hull,.12)}}
  reg('w_'+c,K,o,sc,3200);await rest();
  // 外形: 左と下の船体。ところどころ装甲が抜けて骨が見える
  const H=new Hull(500+c),S0=WR[0]+c*CK*RIB,S1=Math.min(WR[1],S0+CK*RIB);for(let j=0;j<2;j++){const a=lerp(S0,S1,j/2),b=lerp(S0,S1,(j+1)/2),A=outer(a),B=outer(b),cc=lerp3(pt(a,[A[3][0]*.5,-10]),pt(b,[B[3][0]*.5,-10]),.5);for(let k=0;k<7;k++){const Q=[pt(a,A[k]),pt(a,A[k+1]),pt(b,B[k+1]),pt(b,B[k])];if(r()<.10+.18*(c>8)){for(let t=0;t<=4;t++)H.rod(lerp3(Q[0],Q[3],t/4),lerp3(Q[1],Q[2],t/4),.9,M.raw,5);H.out_(Q.map(v=>lerp3(v,cc,.10)),M.dark,[[0,0],[60,0],[60,75],[0,75]],cc);continue}H.skin(Q,cc,{m:M.hull,min:11,max:30,h:1.1,g:.5,b:.5,skip:.03});
    // 喫水の帯のような窓の列
    if(k===2||k===3)for(const v of[.3,.62]){if(r()<.4)continue;const p0=lerp3(Q[0],Q[1],v),p1=lerp3(Q[3],Q[2],v),p2=lerp3(Q[0],Q[1],v+.028),p3=lerp3(Q[3],Q[2],v+.028),nn=norm(sub(mid(Q),cc)),w=len(sub(p1,p0));H.face([p0,p1,p3,p2].map(x=>mad(x,nn,1.7)),M.win,[[0,0],[w*.7,0],[w*.7,1],[0,1]],nn)}}}
  // 甲板の上の箱・管・小砲
  for(let t=0;t<9;t++){const s=lerp(S0+8,S1-8,r()),A=outer(s),u=r(),p=pt(s,[lerp(A[1][0],A[2][0],u),lerp(A[1][1],A[2][1],u)]),h=at(m,s),R=q=>add(add(mul([-h.hz,0,h.hx],q[0]),[0,q[1],0]),mul([h.hx,0,h.hz],q[2])),z=[3+r()*8,2+r()*7,4+r()*12];H.cb(add(p,[0,z[1]*.6,0]),z,r()<.3?M.raw:M.hull,.5,R);if(r()<.5)H.cb(add(p,[0,z[1]*1.7,0]),[z[0]*.6,z[1]*.4,z[2]*.6],M.raw,.3,R)}
  reg('w_o'+c,H,o,sc,9000);await rest()}
 // 艦橋: 口の左上にそびえる塔。段ごとに細くなり、上に横長の見張り所と柱
 {const s0=16420,K=new Hull(601),r=rng(61),o=place(m,s0,0,0),h=at(m,s0),X=[-h.hz,0,h.hx],Z=[h.hx,0,h.hz],T=q=>add(add(mul(X,q[0]),[0,q[1],0]),mul(Z,q[2])),A=outer(s0),bx=(A[1][0]+A[2][0])/2-4,by=(A[1][1]+A[2][1])/2-8;
  const box=(x,z,w,d,y0,y1,t=.9,P={})=>{const c0=[[-w,-d*.8],[-w*.7,-d],[w*.7,-d],[w,-d*.8],[w,d],[-w,d]],n=6,lo=c0.map(p=>T([bx+x+p[0],by+y0,z+p[1]])),hi=c0.map(p=>T([bx+x+p[0]*t,by+y1,z+p[1]*t])),c=mid([...lo,...hi]);for(let k=0;k<n;k++){const j=(k+1)%n,Q=[lo[k],lo[j],hi[j],hi[k]];K.skin(Q,c,{m:M.hull,min:4.5,max:13,h:.6,g:.3,b:.3,skip:.05,...P});const e=norm(sub(mid(Q),c)),ln=len(sub(lo[j],lo[k]));if(ln>14)for(let y=.22;y<.9;y+=9/(y1-y0)){if(r()<.3)continue;const q=v=>[lerp3(lerp3(lo[k],hi[k],v),lerp3(lo[j],hi[j],v),.1),lerp3(lerp3(lo[k],hi[k],v),lerp3(lo[j],hi[j],v),.9)],[a,b]=q(y),[a2,b2]=q(y+1.3/(y1-y0));K.face([a,b,b2,a2].map(v=>mad(v,e,1.0)),M.win,[[0,0],[ln*.8,0],[ln*.8,1],[0,1]],e)}}K.out_(hi,M.raw,hi.map((_,i)=>[i*9,i%2*9]),c)};
  box(0,0,34,72,0,34);box(-3,10,26,48,34,66);box(-4,16,19,32,66,104);box(-4,8,34,15,104,117,1.05,{m:M.dark,max:9});box(-4,14,13,20,117,132);box(-4,20,7,9,132,150);
  const mast=(x,z,y0,y1,w)=>{K.truss(T([bx+x,by+y0,z]),T([bx+x,by+y1,z]),w,10,.07);K.cb(T([bx+x,by+y1+1.5,z]),[1.3,1.3,1.3],M.amber,.2)};mast(-4,22,150,214,5);mast(20,4,117,158,3);mast(-26,4,117,146,3);K.rod(T([bx-30,by+186,22]),T([bx+22,by+190,22]),1.0,M.steel,6);K.rod(T([bx-22,by+172,22]),T([bx+14,by+170,22]),.8,M.steel,6);
  K.lathe(T([bx-4,by+140,-2]),norm(T([.3,.5,-1])),[[-1,0],[0,4],[5,13],[5.6,13],[1.6,4],[1,0]],M.white,22);for(const e of[-1,1])K.lathe(T([bx-4+e*22,by+66,34]),norm(T([e*.2,.2,1])),[[-8,9],[0,9],[1,8],[1,6],[-6,5]],M.steel,16);
  // 折れた煙突のような放熱塔
  for(const[x,z,y,q]of[[8,58,34,46],[-14,66,34,36]]){K.lathe(T([bx+x,by+y-2,z]),norm(T([.05,1,.14])),[[0,9],[q*.7,8],[q*.72,9.4],[q*.8,9.4],[q*.8,8],[q,7.6],[q,6],[q*.6,6]],M.hull,18)}
  reg('w_tw',K,o,s0,9000);await rest()}
 // 主砲塔: 左の甲板に3基。砲身は折れたり、あらぬ方を向いたりしている
 for(const[i,s0,yaw,el]of[[0,16655,.35,.10],[1,16800,-.18,.30],[2,17330,.9,.02]]){const K=new Hull(620+i),r=rng(90+i),o=place(m,s0,0,0),h=at(m,s0),X=[-h.hz,0,h.hx],Z=[h.hx,0,h.hz],A=outer(s0),c0=[(A[1][0]+A[2][0])/2-6,(A[1][1]+A[2][1])/2-2],cy=Math.cos(yaw),sy=Math.sin(yaw),T=q=>{const x=q[0]*cy+q[2]*sy,z=-q[0]*sy+q[2]*cy;return add(add(mul(X,c0[0]+x),[0,c0[1]+q[1],0]),mul(Z,z))};
  K.lathe(T([0,0,0]),[0,1,0],[[-6,27],[5,27],[6,25.5],[6,23]],M.raw,26);const lo=[[-24,6,20],[-15,6,-30],[15,6,-30],[24,6,20],[14,6,30],[-14,6,30]].map(T),hi=[[-19,23,14],[-12,19,-22],[12,19,-22],[19,23,14],[11,22,24],[-11,22,24]].map(T),c=mid([...lo,...hi]);for(let k=0;k<6;k++)K.skin([lo[k],lo[(k+1)%6],hi[(k+1)%6],hi[k]],c,{m:M.hull,min:4,max:12,h:.8,g:.3,b:.35,skip:.03});K.out_(hi.slice(0,4),M.hull,[[0,0],[30,0],[30,40],[0,40]],c);K.out_([hi[3],hi[4],hi[5],hi[0]],M.hull,[[0,0],[20,0],[20,20],[0,20]],c);
  for(const x of[-9,0,9]){const L_=x===0&&i<2||x===9&&i===2?34+r()*16:84,d=norm(sub(T([x,14+Math.sin(el)*50,-22-Math.cos(el)*50]),T([x,14,-22])));K.lathe(T([x,13,-20]),d,[[0,4.4],[10,4.0],[11,3.1],[30,2.7],[30,3.3],[34,3.3],[34,2.5],[L_-6,2.1],...(L_>80?[[L_-6,3.1],[L_,3.1],[L_,1.5],[L_-5,1.4]]:[[L_,2.6],[L_-2,1.5]])],M.steel,14)}reg('w_g'+i,K,o,s0,7000)}await rest();
 // 口: 断面。何層もの甲板と隔壁がちぎれて前へ突き出し、奥の部屋に灯りが残る
 {const s0=WR[0],K=new Hull(640),r=rng(64),o=place(m,s0,0,0),pt=(ds,x,y)=>sub(place(m,s0+ds,x,y),o),P=outer(s0),T8=ring8(s0),h=at(m,s0),X=[-h.hz,0,h.hx],Z=[h.hx,0,h.hz],R=q=>add(add(mul(X,q[0]),[0,q[1],0]),mul(Z,q[2])),full=[...P,...[...T8].slice(0,1)];
  const poly=[...P,[SEC(s0)[0],-SEC(s0)[1]+20],[SEC(s0)[0],20],[SEC(s0)[0]*.58,SEC(s0)[1]+3.4]],Y=[];for(let y=-112;y<72;y+=11.5)Y.push(y);
  const seg=y=>{const a=cutY(poly,y);if(a.length<2)return[];const t=cutY(T8,y),L=a[0],E=a[a.length-1];return t.length<2?[[L,E]]:[[L,t[0]-1.5]]};
  Y.forEach((y,i)=>{for(const[a,b]of seg(y)){if(b-a<6)continue;let x=a;while(x<b-3){const w=Math.min(b-x,9+r()*15),R_=6+30*r()*r()+(r()<.18?22:0),tl=(r()-.5)*.10;K.cb(pt(-R_/2+7,x+w/2,y),[w/2-.3,.75,R_/2+7],r()<.3?M.raw:M.hull,.2,q=>R([q[0],q[1]+q[2]*tl,q[2]]));if(r()<.6)K.cb(pt(-R_+1,x+w*r(),y-.4),[.5,.5,2.5],M.raw,.1,R);const yn=y+11.5,H_=5.7;
     // 隔壁と、奥の壁・灯り
     K.cb(pt(-R_*.25+7,x,y+H_),[.55,H_,R_*.25+7],M.raw,.1,R);if(seg(yn).some(q=>q[0]<x+w/2&&q[1]>x+w/2)){const lit=r()<.38;K.face([pt(8+r()*6,x,y),pt(9,x+w,y),pt(9,x+w,yn),pt(9,x,yn)],lit?M.win:M.dark,[[0,0],[w*.8,0],[w*.8,1],[0,1]],mul(Z,-1));for(let t=0;t<2;t++)if(r()<.6)K.cb(pt(3-r()*6,x+w*r(),y+1.8+r()*2),[1+r()*1.6,1+r()*1.6,1.5+r()*2],r()<.3?M.steel:M.raw,.2,R);if(r()<.4)K.rod(pt(-4-r()*8,x+w*.3,y+9.6),pt(9,x+w*.3,y+9.6),.4,M.steel,6)}x+=w}}});
  // 筒の縁を囲む太い枠と、花のように裂けた骨
  for(let i=0;i<30;i++){const k=i/30*8|0,u=i/30*8-k,n=(k+1)%8,b=[lerp(T8[k][0],T8[n][0],u),lerp(T8[k][1],T8[n][1],u)],l=Math.hypot(...b),d=[b[0]/l,b[1]/l],L_=16+50*r()*r(),V=[0,.35,.7,1].map(t=>[pt(-L_*t,b[0]+d[0]*(2.5+L_*.36*t*t),b[1]+d[1]*(2.5+L_*.36*t*t)),lerp(6,.8,t)*(.7+.6*r()),lerp(1.5,.25,t)]);K.blade(V,norm(R([d[0],d[1],0])),{m:M.hull,min:3,max:9,h:.3,skip:.03})}
  for(let k=0;k<8;k++){const a=pt(1,...T8[k].map(v=>v*1.03)),b=pt(1,...T8[(k+1)%8].map(v=>v*1.03));K.rod(a,b,2.4,M.steel,8);for(let t=0;t<5;t++)K.cb(lerp3(a,b,(t+.5)/5),[1.1,1.1,2.9],t%2?M.amber:M.raw,.2,R)}
  reg('w_m0',K,o,s0,9000)}
 // 出口の裂け目
 {const s0=WR[1],K=new Hull(641),r=rng(65),o=place(m,s0,0,0),A=ring8(s0);for(let i=0;i<20;i++){const k=i/20*8|0,u=i/20*8-k,n=(k+1)%8,b=[lerp(A[k][0],A[n][0],u),lerp(A[k][1],A[n][1],u)],l=Math.hypot(...b),d=[b[0]/l,b[1]/l],R=18+44*r(),V=[0,.35,.7,1].map(t=>[sub(place(m,s0+R*t,b[0]+d[0]*(2+R*.42*t*t),b[1]+d[1]*(2+R*.42*t*t)),o),lerp(6,.8,t)*(.7+.6*r()),lerp(1.3,.2,t)]);K.blade(V,norm(sub(place(m,s0,b[0],b[1]),o)),{m:M.hull,min:4,max:9,h:.3,skip:.03})}reg('w_m1',K,o,s0,2600)}
 return set}
