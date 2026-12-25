// 岸壁と遊歩道の種類。低空で横を通るとき、区画ごとに壁の作りと岸の使われ方が変わる。
// 岸壁: 1石積みとアーチの窪み 2鋼矢板 3緑の垂れる壁 4木の防舷と桁。水路側への出は0.5m以内
import{PID as C,MT}from'./citystyle.js';import{card,shrub,shrubFar}from'./citytree.js';import{rng}from'./math.js';
// k={pt,w0,wall,plane,loc,N,F,sc,TOP,back}
export function quayFace(k,s0,s1,l,sty){const{pt,w0,wall,plane,loc,N,F,sc,TOP,back}=k,r=rng(Math.floor(s0*3)+sty),W=MT.quay;
 // hint(進行方向,横)の側を向く四角
 const q=(G,a,uv,m,at,hint)=>{const p=a.map(v=>pt(v[0],v[1],v[2])),o=pt(a[0][0]+hint[0],a[0][1]+hint[1],a[0][2]+(hint[2]||0)),u=[0,1,2].map(i=>p[2][i]-p[0][i]),v=[0,1,2].map(i=>p[3][i]-p[1][i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],L=Math.hypot(...n);if(L<1e-6)return;let I=[0,1,2,3];if(n[0]*(o[0]-p[0][0])+n[1]*(o[1]-p[0][1])+n[2]*(o[2]-p[0][2])<0){I=[1,0,3,2];L=-L}G.room(4,6);const b=G.n;for(const i of I)G.v(p[i],n[0]/L,n[1]/L,n[2]/L,m,at,uv[i][0],uv[i][1]);for(const z of[0,1,2,0,2,3])G.ix[G.k++]=b+z};
 const uvw=a=>a.map(v=>[v[0]-sc,v[2]]),out=[0,-1];w0(F);w0(N);
 if(sty===1){wall(F,s0,s1,l,-3,TOP,W,0);const n=Math.max(1,Math.round((s1-s0)/8.4)),P=(s1-s0)/n,hw=1.25,y0=.25,ys=2.15,d=.85,M=8,arc=i=>{const a=Math.PI*i/M;return[-Math.cos(a)*hw,ys+Math.sin(a)*hw]};
  for(let b=0;b<n;b++){const a=s0+P*b,c=a+P/2;w0(N);wall(N,a,c-hw,l,-3,TOP,W,0);wall(N,c+hw,a+P,l,-3,TOP,W,0);wall(N,c-hw,c+hw,l,-3,y0,W,0);wall(N,c-hw,c+hw,l+d,y0,ys+hw,W,4);q(N,[[c-hw,l,y0],[c+hw,l,y0],[c+hw,l+d,y0],[c-hw,l+d,y0]],[[0,0],[2.5,0],[2.5,d],[0,d]],MT.conc,9,[0,0,1]);
   for(const e of[-1,1])q(N,[[c+e*hw,l,y0],[c+e*hw,l+d,y0],[c+e*hw,l+d,ys],[c+e*hw,l,ys]],[[0,y0],[d,y0],[d,ys],[0,ys]],W,4,[-e,0]);
   for(let i=0;i<M;i++){const[x0,b0]=arc(i),[x1,b1]=arc(i+1),A=[[c+x0,l,b0],[c+x1,l,b1],[c+x1,l,TOP],[c+x0,l,TOP]];q(N,A,uvw(A),W,0,out);q(N,[[c+x0,l,b0],[c+x1,l,b1],[c+x1,l+d,b1],[c+x0,l+d,b0]],[[i*.5,0],[i*.5+.5,0],[i*.5+.5,d],[i*.5,d]],W,4,[-(x0+x1),0,-1]);
    const g=1.17,o=.09,R=(x,y,k)=>[c+x*k,l-o,ys+(y-ys)*k],V=[R(x0*.985,b0,1),R(x1*.985,b1,1),R(x1,b1,g+.1),R(x0,b0,g+.1)];q(N,V,[[0,0],[.5,0],[.5,.6],[0,.6]],MT.conc,9,out);const e0=R(x0,b0,g+.1),e1=R(x1,b1,g+.1);q(N,[e0,e1,[e1[0],l,e1[2]],[e0[0],l,e0[2]]],[[0,0],[.5,0],[.5,.1],[0,.1]],MT.conc,9,[(x0+x1)*2,0,1])}
   // 係船環。鎖座は石に留める
   {const s=a+.02+1.0;loc(N,s,l,2.75,back);N.box(0,.18,-.04,.16,.16,.04,MT.paint,C.dark);for(let i=0;i<8;i++){const t=i*.7854,u=t+.7854;N.beam([Math.sin(t)*.24,-.10+Math.cos(t)*.24,-.12],[Math.sin(u)*.24,-.10+Math.cos(u)*.24,-.12],.03,.03,MT.paint,C.rust)}}
   if(b%2===0){loc(N,a+P-1.1,l,1.75,back);N.tube([0,0,.1],[0,0,-.22],.30,.30,12,MT.conc,8,2);N.tube([0,0,-.223],[0,0,-.225],.22,.22,12,MT.paint,C.black,2)}}
  w0(N);wall(N,s0,s1,l-.10,TOP-1.02,TOP-.72,MT.conc,9);plane(N,s0,s1,l-.10,l,TOP-.72,MT.conc,9);plane(N,s0,s1,l-.10,l,TOP-1.02,MT.conc,9,sc,-1)}
 else if(sty===2){wall(F,s0,s1,l-.2,-3,TOP-.8,W,1);wall(F,s0,s1,l,TOP-.8,TOP,MT.conc,8);const n=Math.max(1,Math.round((s1-s0)/1.4)),P=(s1-s0)/n,Q=[[0,0],[.25,0],[.39,-.40],[.75,-.40],[.89,0],[1,0]],yt=TOP-.8;for(let b=0;b<n;b++)for(let i=0;i<5;i++){const A=[s0+P*(b+Q[i][0]),l+Q[i][1]],B=[s0+P*(b+Q[i+1][0]),l+Q[i+1][1]],p=[[A[0],A[1],-3],[B[0],B[1],-3],[B[0],B[1],yt],[A[0],A[1],yt]];q(N,p,uvw(p),W,1,[i===1?-1:i===3?1:0,-1])}
  wall(N,s0,s1,l-.46,yt,TOP,MT.conc,8);plane(N,s0,s1,l-.46,l,TOP,MT.conc,8);plane(N,s0,s1,l-.46,l,yt,MT.conc,8,sc,-1);
  // 腹起こしと、そこへ留めた古い防舷材
  for(const y of[2.9])for(const o of[-.14,.14]){wall(N,s0,s1,l-.50,y+o-.07,y+o+.07,MT.paint,C.rust);plane(N,s0,s1,l-.50,l-.36,y+o+.07,MT.paint,C.rust);plane(N,s0,s1,l-.50,l-.36,y+o-.07,MT.paint,C.rust,sc,-1)}
  for(let s=s0+3;s<s1-2;s+=7){loc(N,s,l,0,back);for(const x of[-.9,.9])N.beam([x,TOP-.55,-.46],[x*.6,3.1,-.62],.025,.025,MT.paint,C.dark);N.tube([-1.0,2.75,-.86],[1.0,2.75,-.86],.36,.36,10,MT.rub,0,3)}}
 else if(sty===3){wall(F,s0,s1,l,-3,TOP,MT.conc,8);wall(N,s0,s1,l,-3,TOP,MT.conc,8);const n=Math.max(1,Math.round((s1-s0)/6)),P=(s1-s0)/n;for(let b=0;b<=n;b++){loc(N,Math.min(s1-.4,Math.max(s0+.4,s0+P*b)),l,0,back);N.cbox(0,1.2,-.16,.34,3.1,.20,.06,MT.conc,8)}
  w0(N);w0(F);const id=N.id;for(let s=s0+.3;s<s1-.3;s+=.42){const v=.5+.5*Math.sin(s*.55+s0)+.35*Math.sin(s*1.7),L=.5+Math.max(0,v)*1.9;for(let y=0;y<L;y+=.50){const p=pt(s+(r()-.5)*.4,l-.16-.12*r()-.10*(1-y/L),TOP+.10-y),o=pt(s,l-1.2,TOP+.5-y),c=pt(s,l,TOP-y),f=[o[0]-c[0],o[1]-c[1]+.2,o[2]-c[2]],h=Math.hypot(...f);const nn=f.map(x=>x/h);card(N,p,.36+.12*r(),[nn[0]+(r()-.5)*.6,nn[1]+(r()-.5)*.5,nn[2]+(r()-.5)*.6],nn,Math.round(6-3.5*y/Math.max(1,L)-r()),1+(y>.6?8:0),r)}}
  for(let s=s0+1;s<s1-1;s+=2.2){const v=.5+.5*Math.sin(s*.55+s0)+.35*Math.sin(s*1.7);if(v>.45)for(let y=0;y<v*1.4;y+=1.1){const p=pt(s,l-.15,TOP-.3-y),c=pt(s,l,TOP-.3-y),h=Math.hypot(p[0]-c[0],p[2]-c[2])||1,nn=[(p[0]-c[0])/h,.2,(p[2]-c[2])/h];card(F,p,.95,nn,nn,4,1+4+8,r)}}
  for(let s=s0+4.6;s<s1-3;s+=12){loc(N,s,l,1.7,back);N.tube([0,0,.1],[0,0,-.25],.26,.26,12,MT.paint,C.dark,2);N.box(0,.32,-.2,.34,.05,.16,MT.paint,C.dark)}}
 else{wall(F,s0,s1,l,-3,TOP,W,2);wall(N,s0,s1,l+.05,-3,TOP,MT.conc,8);for(const[y,h]of[[4.1,.17],[3.45,.17],[2.2,.17],[1.0,.17]]){wall(N,s0,s1,l-.20,y-h,y+h,W,2);plane(N,s0,s1,l-.20,l+.05,y+h,W,2);plane(N,s0,s1,l-.20,l+.05,y-h,W,2,sc,-1)}
  for(let s=s0+.8;s<s1-.4;s+=1.9){const p=pt(s,l-.33,0),t=TOP+.35+.25*r();N.tube([p[0],-3,p[2]],[p[0],t,p[2]],.17,.155,8,W,2,2);N.tube([p[0],t-.22,p[2]],[p[0],t-.12,p[2]],.168,.168,8,MT.paint,C.rust)}
  for(let s=s0+5;s<s1-3;s+=11)for(let j=0;j<3;j++){loc(N,s+j*.75,l,2.75-.12*(j&1),back);for(let i=0;i<10;i++){const t=i*.6283,u=t+.6283;N.tube([Math.sin(t)*.30,Math.cos(t)*.30,-.56],[Math.sin(u)*.30,Math.cos(u)*.30,-.56],.105,.105,6,MT.rub)}N.beam([0,.35,-.56],[0,1.5,-.32],.02,.02,MT.paint,C.dark)}}
 // 水位の目盛り板
 {loc(N,s0+(s1-s0)*.31,l,0,back);const z=sty===2?-.52:sty===4?-.50:-.05;N.box(0,1.9,z,.20,1.75,.03,MT.paint,C.white);for(let i=0;i<17;i++)N.box(i%5===0?0:.09,.25+i*.2,z-.035,i%5===0?.18:.09,.035,.01,MT.paint,C.black)}
 w0(N);w0(F)}
// 遊歩道の使われ方。pv: 0木とベンチだけ 1植え桝と旗 2屋外の席と売店 3日よけの棚
export function prom(k,s0,s1,l,pv,seed){const{N,F,loc,TOP,back}=k,r=rng(seed*13+pv);
 if(pv===1){const n=Math.floor((s1-s0-6)/9);for(let i=0;i<n;i++){const s=s0+8.5+i*9;for(const G of[N,F]){loc(G,s,l+4.6,TOP,back);G.cbox(0,.28,0,2.6,.28,.62,.05,MT.conc,1)}for(let j=-2;j<=2;j++){loc(N,s+j*.98,l+4.6,TOP+.72,back);shrub(N,0,0,0,.68,.52,i*7+j+seed,(i+seed)%3===0?3:1,9);loc(F,s+j*.98,l+4.6,TOP+.72,back);shrubFar(F,0,0,0,.72,.55,i*7+j+seed,(i+seed)%3===0?3:1)}
   if(i%2===0){const c=[C.navy,C.brred,C.teal,C.cream][seed%4];for(const G of[N,F]){loc(G,s+4.2,l+1.6,TOP,back);G.tube([0,0,0],[0,8.2,0],.075,.05,G===N?8:4,MT.paint,C.galv,2)}N.tube([0,0,0],[0,.35,0],.16,.14,8,MT.paint,C.dark,2);loc(N,s+4.2,l+1.6,TOP,back);
    // 旗は竿と上の腕に留まり、下端が風で少し流れる
    const f=(u,v)=>[.08+u*1.05,7.9-v*3.1,.12*Math.sin(u*2.4+v*2.2+i)*v*(1.2)];for(const G of[N,F]){G.beam([0,7.95,0],[1.2,7.95,0],.025,.025,MT.paint,C.galv);const a=G===N?3:1,b=G===N?6:2;for(let x=0;x<a;x++)for(let y=0;y<b;y++){const A=f(x/a,(y+1)/b),B=f((x+1)/a,(y+1)/b),D=f((x+1)/a,y/b),E=f(x/a,y/b);G.quad(A,B,D,E,MT.paint,c);G.quad(B,A,E,D,MT.paint,c)}}}}}
 else if(pv===2){const c=[C.cream,C.brred,C.white,C.teal][seed%4],n=Math.floor((s1-s0-5)/4.4);for(let i=0;i<n;i++){const s=s0+4+i*4.4,m=l+5.4+(i&1)*1.0;if(i===(n>>1)){ // 売店
    for(const G of[N,F]){loc(G,s,l+5.8,TOP,back);G.cbox(0,1.35,0,1.7,1.35,1.05,.05,MT.paint,C.dark);G.cbox(0,2.78,-.25,2.0,.09,1.55,.04,MT.paint,c,true)}N.box(0,1.65,-1.06,1.35,.55,.03,MT.paint,C.glassd);N.box(0,1.05,-1.22,1.45,.04,.20,MT.pave,1);N.box(0,2.36,-1.09,1.2,.16,.03,MT.paint,c);for(const x of[-1,0,1])N.box(x,2.66,-1.1,.07,.02,.07,MT.lamp,0,'Y');continue}
   for(const G of[N,F]){loc(G,s,m,TOP,r()*3);const e=G===N?8:6,R=1.55;for(let j=0;j<e;j++){const a=j/e*6.2832,b=(j+1)/e*6.2832,A=[Math.cos(a)*R,2.35,Math.sin(a)*R],B=[Math.cos(b)*R,2.35,Math.sin(b)*R],t=[0,2.95,0],cc=(j&1&&seed%2)?C.white:c;G.tri(B,A,t,MT.paint,cc);G.tri(A,B,t,MT.paint,cc);G.quad([B[0],2.17,B[2]],[A[0],2.17,A[2]],A,B,MT.paint,cc)}G.tube([0,0,0],[0,3.05,0],.035,.03,G===N?6:4,MT.paint,C.white)}
   N.tube([0,.70,0],[0,.74,0],.42,.42,12,MT.paint,C.white,3);N.tube([0,0,0],[0,.06,0],.32,.28,10,MT.paint,C.dark,2);for(let j=0;j<3;j++){const a=j*2.09+i,x=Math.cos(a)*.85,z=Math.sin(a)*.85;N.box(x,.45,z,.20,.025,.20,MT.pave,1);N.beam([x+Math.cos(a)*.19,.45,z+Math.sin(a)*.19],[x+Math.cos(a)*.25,.88,z+Math.sin(a)*.25],.19,.02,MT.pave,1,false,[-Math.sin(a),0,Math.cos(a)]);for(const u of[-.16,.16])for(const v of[-.16,.16])N.beam([x+u,0,z+v],[x+u,.44,z+v],.014,.014,MT.paint,C.dark)}}}
 else if(pv===3){const L=s1-s0-10;if(L<8)return;const n=Math.max(2,Math.round(L/4.2)),P=L/n;for(let i=0;i<=n;i++)for(const G of[N,F]){loc(G,s0+5+i*P,l+5.6,TOP,back);for(const z of[-1.5,1.5])G.beam([0,0,z],[0,3.0,z],.09,.09,MT.paint,C.dark);G.beam([0,3.08,-1.95],[0,3.08,1.95],.07,.13,MT.paint,C.dark,true)}
  for(let i=0;i<n;i++){for(let x=.2;x<P;x+=.42){loc(N,s0+5+i*P+x,l+5.6,TOP,back);N.beam([0,3.26,-2.15],[0,3.26,2.15],.035,.09,MT.pave,1,true)}loc(F,s0+5+(i+.5)*P,l+5.6,TOP,back);F.box(0,3.26,0,P/2,.05,2.1,MT.pave,1);loc(N,s0+5+(i+.5)*P,l+6.3,TOP,back);N.box(0,.44,0,P*.40,.05,.27,MT.pave,1);for(const e of[-1,1])N.box(e*P*.32,.2,0,.06,.2,.22,MT.conc,1)}}}
// 低層部の柱。棟ごとに1種類。a=足元 上端は高さy。u=壁に沿う向き n=外向き
export function column(G,near,kind,x,z,y,ux,uz,c){const nx=-uz,nz=ux,p=(a,b,h)=>[x+ux*a+nx*b,h,z+uz*a+nz*b],up=[ux,0,uz];
 if(kind===1){G.beam(p(0,0,0),p(0,0,y),.46,.55,MT.conc,1,false,up);if(near){G.beam(p(0,0,0),p(0,0,.75),.54,.63,MT.conc,2,true,up);G.beam(p(0,0,y-.55),p(0,0,y-.15),.54,.63,MT.conc,1,true,up)}}
 else if(kind===2){for(const e of[-.34,.34])G.tube(p(e,0,0),p(e,0,y),.17,.17,near?10:5,MT.paint,C.dark);if(near){G.beam(p(-.34,0,y*.5),p(.34,0,y*.5),.06,.12,MT.paint,C.dark);G.cbox(x,.12,z,.62,.12,.62,.05,MT.conc,2)}}
 else if(kind===3){for(const e of[-1,1])G.beam(p(e*.18,0,.35),p(e*1.75,0,y),.20,.26,MT.paint,C.white,false,[nx,0,nz]);G.tube(p(0,0,0),p(0,0,.55),.52,.34,near?10:6,MT.conc,2,2)}
 else if(kind===4){G.beam(p(0,-.15,0),p(0,-.15,y),.62,.20,MT.conc,3,false,up);if(near)G.beam(p(0,.52,0),p(0,.52,y),.05,.12,MT.frame,c,false,up)}
 else G.tube(p(0,0,0),p(0,0,y),.48,.48,near?12:6,MT.conc,c)}
