// 密林の機械の形。前は -Z、上は +Y、1=1m。古代の虫を真似た機械: 殻・関節・枯れ葉の羽・琥珀の目
import{Kit,rx,ry,rz}from'../../kit.js';import{rng,add,sub,mul,mad,norm,cross,lerp,len,dot}from'../../math.js';
export const SHELL=120,STEEL=121,EYE=122,BARK=123,LEAF=124,BRASS=125,CORE=126,FLUFF=127;const I=v=>v;
// だ円体の一部。u=軸(Z)まわりの角度 v=前(0)から後ろ(π)。T=置き方
const ell=(K,c,r,m,[u0,u1],[v0,v1],nu,nv,T=I,rib=null)=>{const P=[];for(let j=0;j<=nv;j++){const v=lerp(v0,v1,j/nv),R=[];for(let i=0;i<=nu;i++){const u=lerp(u0,u1,i/nu),k=rib?rib(u,v):1,q=T([r[0]*k*Math.sin(v)*Math.cos(u),r[1]*k*Math.sin(v)*Math.sin(u),-r[2]*Math.cos(v)]);R.push(add(q,c))}P.push(R)}K.grid(P,m,(j,i)=>[lerp(u0,u1,i/nu)*r[0],lerp(v0,v1,j/nv)*r[2]],true)};
const bone=(K,a,b,r0,r1,m)=>{const d=sub(b,a),L=len(d);K.lathe(a,d,[[0,r0*.7],[L*.08,r0],[L*.8,(r0+r1)/2],[L,r1]],m,8)},ball=(K,c,r,m)=>K.lathe(c,[0,1,0],[[-r,0],[-r*.7,r*.7],[0,r],[r*.7,r*.7],[r,0]],m,9);
const leg=(K,P,r,m,tip=BRASS)=>{for(let i=1;i<P.length;i++){const k=1-(i-1)/P.length*.62;bone(K,P[i-1],P[i],r*k,r*k*.62,i===P.length-1?tip:m);ball(K,P[i-1],r*k*1.18,STEEL)}};
// 枯れ葉の羽。a=付け根 d=伸びる向き s=幅の向き
const wing=(K,a,d,s,l,w,m=LEAF,n=7,cur=.12)=>{const P=[];for(let j=0;j<=n;j++){const t=j/n,k=Math.pow(Math.sin(Math.PI*Math.pow(t*.94+.03,.72)),.8),c=mad(a,d,l*t),u=cross(d,s);P.push([-1,-.5,0,.5,1].map(x=>add(add(c,mul(s,x*w*k)),mul(u,-Math.abs(x)*w*k*.22-cur*l*t*t))))}K.grid(P,m,(j,i)=>[[-1,-.5,0,.5,1][i],j/n],true)};
export function forms(){const o={};let K;
 {// 種子機: 真鍮の芯のまわりに、枯れ葉の羽が3枚。綿毛の冠
  K=new Kit();ell(K,[0,0,0],[1.5,1.5,2.5],BRASS,[0,6.2832],[.18,2.96],14,9,I,(u,v)=>1+.10*Math.cos(u*6));K.lathe([0,0,-2.45],[0,0,-1],[[0,.95],[.25,1.05],[.55,.62],[.55,0]],STEEL,14);for(let i=0;i<6;i++){const a=i*1.0472;K.cb([Math.cos(a)*1.42,Math.sin(a)*1.42,.1],[.12,.12,1.6],STEEL,.03)}o.jg_seed=K.out();
  K=new Kit();K.lathe([0,0,-2.6],[0,0,-1],[[0,0],[0,.80],[.22,.62],[.34,0]],EYE,14);o.jg_seedE=K.out();
  K=new Kit();for(let i=0;i<3;i++){const a=i*2.0944,d=norm([Math.cos(a),Math.sin(a),.50]);wing(K,mul(d,1.2),d,norm(cross(d,[Math.sin(a),-Math.cos(a),.8])),6.6,1.55)}const r=rng(5);for(let i=0;i<46;i++){const a=r()*6.283,q=.25+.55*r(),d=norm([Math.cos(a)*q,Math.sin(a)*q,1]);wing(K,[d[0]*.6,d[1]*.6,2.1],d,norm(cross(d,[r()-.5,r()-.5,.1])),2.2+1.6*r(),.10,FLUFF,2,0)}o.jg_seedW=K.out()}
 {// 甲虫: 割れて開いた殻・角・六本の脚
  K=new Kit();ell(K,[0,-.3,1.4],[2.9,2.1,5.0],STEEL,[0,6.2832],[.2,3.0],18,10,I,(u,v)=>1+.05*Math.cos(v*16));ell(K,[0,.25,-3.4],[3.0,2.1,2.6],SHELL,[-.35,3.49],[.15,2.6],18,10);ell(K,[0,-.2,-3.4],[2.5,1.7,2.3],STEEL,[3.2,6.2],[.3,2.6],10,6);
  ell(K,[0,.1,-6.2],[1.55,1.25,1.7],SHELL,[0,6.2832],[.1,3.0],14,8);// 角
  const h=[[0,1.0,-6.9],[0,2.6,-8.8],[0,4.7,-9.6],[0,6.3,-9.0]];for(let i=1;i<4;i++)bone(K,h[i-1],h[i],.78-.2*i,.62-.2*i+.12,SHELL);for(const e of[-1,1]){bone(K,[0,4.4,-9.55],[e*1.3,5.6,-10.2],.30,.08,SHELL);bone(K,[e*.8,-.6,-7.3],[e*1.5,-.9,-9.2],.32,.10,BRASS)}
  for(const e of[-1,1])for(let i=0;i<3;i++){const z=-3.6+i*2.6;leg(K,[[e*2.2,-1.1,z],[e*4.6,-.2,z-.5+i*.4],[e*6.0,-2.6,z-.3+i*1.1],[e*6.7,-4.2,z+.4+i*1.2]],.42,STEEL)}o.jg_beetle=K.out();
  K=new Kit();for(const e of[-1,1])ell(K,[e*.95,.15,-7.0],[.52,.52,.52],EYE,[0,6.2832],[.1,3.0],8,6);o.jg_beetleE=K.out();
  // 右の殻と右の羽。左は裏返して使う
  K=new Kit();ell(K,[0,0,3.6],[3.0,2.0,4.9],SHELL,[.02,1.72],[.32,2.92],11,14,I,(u,v)=>1+.035*Math.cos(u*13));ell(K,[0,0,3.6],[2.8,1.8,4.7],STEEL,[.05,1.68],[.4,2.8],6,8);o.jg_ely=K.out();K=new Kit();ell(K,[0,0,3.6],[3.0,2.0,4.9],SHELL,[1.42,3.12],[.32,2.92],11,14,I,(u,v)=>1+.035*Math.cos(u*13));ell(K,[0,0,3.6],[2.8,1.8,4.7],STEEL,[1.46,3.09],[.4,2.8],6,8);o.jg_elyL=K.out();
  K=new Kit();for(const e of[-1,1]){wing(K,[e*1.2,1.0,-1.6],norm([e,.18,.42]),norm([-.42*e,0,1]),9.4,1.7);wing(K,[e*1.2,.8,-.2],norm([e,.05,.95]),norm([-.95*e,0,1]),7.4,1.35)}o.jg_wing=K.out()}
 {// 織り手: 樹皮の甲に枯れ葉を背負い、長い脚で蔓をつかむ
  K=new Kit();ell(K,[0,0,1.2],[2.5,1.5,3.7],BARK,[0,6.2832],[.15,3.0],18,12,I,(u,v)=>1+.16*Math.sin(u*5+v*4)*Math.sin(v*7));ell(K,[0,.1,-2.8],[1.7,1.2,1.6],BARK,[0,6.2832],[.1,3.0],12,8,I,(u,v)=>1+.1*Math.sin(u*4+v*5));for(let i=0;i<9;i++){const e=i%2?1:-1,z=-1.6+i*.72,d=norm([e*(.55+.1*(i%3)),.75,.55]);wing(K,[e*.5,1.0,z],d,norm(cross(d,[0,.2,1])),3.3+.5*(i%3),1.15,LEAF,5,.18)}
  for(const e of[-1,1]){for(let i=0;i<3;i++){const z=-.8+i*1.9;leg(K,[[e*1.9,-.2,z],[e*5.4,3.2-i*.4,z-1.2+i*1.3],[e*8.4,.4,z-1.6+i*2.2],[e*9.2,-2.8,z-1.2+i*2.6]],.40,BARK)}
   // 鎌の前脚
   leg(K,[[e*1.2,-.1,-3.4],[e*3.6,1.8,-5.4],[e*2.6,-.8,-8.4]],.55,STEEL);for(let j=0;j<5;j++)bone(K,[e*(3.4-.16*j),1.2-.5*j,-5.9-.56*j],[e*(2.7-.16*j),.7-.5*j,-6.5-.56*j],.18,.03,BRASS)}o.jg_weave=K.out();
  K=new Kit();for(const[x,y,z,r]of[[.62,.45,-4.15,.50],[-.62,.45,-4.15,.50],[1.2,.15,-3.7,.32],[-1.2,.15,-3.7,.32],[0,.95,-4.0,.30]])ell(K,[x,y,z],[r,r,r],EYE,[0,6.2832],[.1,3.0],9,6);o.jg_weaveE=K.out()}
 {// 鍬形: 大あごの間に砲。背は枯れ蔓に覆われる
  K=new Kit();ell(K,[0,-2,6],[13,8,21],STEEL,[0,6.2832],[.2,2.95],26,14,I,(u,v)=>1+.04*Math.cos(v*20));ell(K,[0,.5,-13],[13.5,8.5,8.5],SHELL,[-.35,3.49],[.15,2.6],26,12);ell(K,[0,-.5,-13],[11.5,7.2,8],STEEL,[3.2,6.2],[.3,2.6],14,8);ell(K,[0,-1,-22.5],[8.2,5,5.4],SHELL,[0,6.2832],[.1,3.0],22,12);
  for(const e of[-1,1]){const P=[[e*5,-.5,-26],[e*10.5,0,-32],[e*11.5,.8,-39],[e*7.5,1.2,-46],[e*2.6,1.0,-50]];for(let i=1;i<P.length;i++){bone(K,P[i-1],P[i],2.3-.36*i,1.95-.36*i,SHELL);ball(K,P[i-1],2.35-.36*i,BRASS)}for(const[t,l]of[[1,4.5],[2,5.5],[3,3]])bone(K,P[t],add(P[t],[-e*l,-.2,-1.4]),1.0,.15,SHELL);
   for(let i=0;i<3;i++){const z=-14+i*13;leg(K,[[e*10,-5,z],[e*21,-1,z-3+i*2],[e*29,-13,z-2+i*5],[e*33,-22,z+2+i*6]],2.1,STEEL)}K.lathe([e*8,-7,-8],[0,0,-1],[[0,0],[0,1.9],[9,1.9],[9.5,1.2],[17,1.05],[17,0]],BRASS,12)}
  K.lathe([0,-2.5,-26],[0,0,-1],[[0,0],[0,3.4],[5,3.0],[5.5,2.2],[11,2.0],[11,1.3]],BRASS,16);o.jg_stag=K.out();
  K=new Kit();for(const e of[-1,1])ell(K,[e*6.4,.6,-24.5],[1.6,1.6,1.6],EYE,[0,6.2832],[.1,3.0],10,8);K.lathe([0,-2.5,-36.4],[0,0,-1],[[0,1.25],[.1,0]],EYE,14);o.jg_stagE=K.out();
  K=new Kit();ell(K,[0,0,8],[14,9.6,22],SHELL,[.03,3.11],[.30,2.94],30,18,I,(u,v)=>1+.03*Math.cos(u*18));for(let i=0;i<7;i++){const z=-8+i*6;K.cb([0,9.4*Math.sqrt(Math.max(.05,1-((z-8)/22)**2)),z],[.5,.6,2.4],BRASS,.2)}o.jg_stagB=K.out();
  // 背の枯れ蔓。火がつくと燃え、装甲が外れる
  K=new Kit();const r=rng(77);for(let i=0;i<24;i++){const a=.15+2.84*r(),b=a+(r()-.5)*1.4,z0=-10+r()*10,z1=14+r()*14,P=[];for(let j=0;j<=7;j++){const t=j/7,u=lerp(a,b,t)+.2*Math.sin(t*9+i),z=lerp(z0,z1,t),q=Math.sqrt(Math.max(.03,1-((z-8)/23)**2));P.push([Math.cos(u)*14.6*q,Math.sin(u)*10.3*q,z])}for(let j=1;j<8;j++)bone(K,P[j-1],P[j],.55,.50,BARK);for(let j=0;j<8;j++){const p=P[j],n=norm([p[0],p[1]*1.6,0]),d=norm(add(n,[(r()-.5)*1.6,(r()-.5)*.6,(r()-.5)*1.6]));wing(K,p,d,norm(cross(d,[r()-.5,.2,1])),3.6+2.4*r(),1.2,LEAF,3,.2)}}o.jg_stagV=K.out()}
 {// 根の機械の胴: 樹皮と石に覆われた釜。真鍮のたがと、花びらのような扉
  K=new Kit();ell(K,[0,0,0],[25,27,25],BARK,[0,6.2832],[.50,3.05],44,24,I,(u,v)=>1+.07*Math.sin(u*7+v*3)+.04*Math.sin(u*17+v*9));for(let i=0;i<9;i++){const a=i/9*6.2832+.2,P=[];for(let j=0;j<=9;j++){const v=lerp(.52,2.9,j/9);P.push([26.6*Math.sin(v)*Math.cos(a+.25*Math.sin(v*2)),28.6*Math.sin(v)*Math.sin(a+.25*Math.sin(v*2)),-26.6*Math.cos(v)])}for(let j=1;j<10;j++)bone(K,P[j-1],P[j],2.0,1.9,BARK)}
  for(const[z,r]of[[-21.6,14.4],[-9,24.3],[9,24.3]])K.lathe([0,0,z],[0,0,-1],[[-1.3,r],[-1.3,r+1.5],[1.3,r+1.5],[1.3,r]],BRASS,40);for(let i=0;i<14;i++){const a=i/14*6.2832;K.lathe([Math.cos(a)*25.6,Math.sin(a)*25.6,-9],[Math.cos(a),Math.sin(a),0],[[0,1.2],[.9,1.0],[.9,0]],STEEL,7)}
  K.lathe([0,0,-20],[0,0,-1],[[-4,0],[-4,9.5],[0,12.4],[2.4,13.2],[2.4,14.6],[-1,15.2]],STEEL,36);o.jg_body=K.out();
  K=new Kit();ell(K,[0,0,-21.5],[9.4,9.4,5.2],CORE,[0,6.2832],[.02,1.7],28,10);o.jg_core=K.out();
  // 扉の花びら1枚(付け根が原点、+Yへ伸びて中心を覆う)
  K=new Kit();ell(K,[0,0,0],[6.6,14.5,3.0],BRASS,[.35,2.79],[.0+.02,1.62],12,6);for(const x of[-2.6,0,2.6])K.cb([x,7.0,-2.4],[.28,4.6,.4],STEEL,.1);o.jg_petal=K.out();
  K=new Kit();K.lathe([0,0,2],[0,0,-1],[[0,0],[0,6.0],[2,6.8],[4.2,6.2],[4.6,5.0]],BARK,18);K.lathe([0,0,-2.2],[0,0,-1],[[0,5.4],[1.0,5.2],[1.4,4.2]],BRASS,18);o.jg_eyeB=K.out();K=new Kit();ell(K,[0,0,-2.4],[4.3,4.3,2.2],EYE,[0,6.2832],[.02,1.6],18,7);o.jg_eyeE=K.out()}
 {// 大きさの比べ物になる鳥
  K=new Kit();const w=(e,y)=>K.face([[0,0,-.5],[e*1.1,y,-.1],[e*2.1,y*1.5,.55],[e*.9,y*.8,.45],[0,0,.5]],STEEL,[[0,0],[1,0],[2,0],[1,1],[0,1]]);w(1,.35);w(-1,.35);K.face([[0,0,-1],[.18,.05,0],[0,0,1.1],[-.18,.05,0]],STEEL,[[0,0],[1,0],[1,1],[0,1]]);o.jg_bird=K.out();K=new Kit();w(1,-.35);w(-1,-.35);K.face([[0,0,-1],[.18,.05,0],[0,0,1.1],[-.18,.05,0]],STEEL,[[0,0],[1,0],[1,1],[0,1]]);o.jg_bird2=K.out()}
 {// 食虫植物の茎: 口の下から、ねじれながら茂みの中へ落ちる / 炉の奥の壁: 扉の中が空洞に見えないように、暗い鋼のおわんを置く
  K=new Kit();const at_=t=>[7*Math.sin(t*.055+.3)*Math.min(1,t/16)-1.9*Math.min(1,t/16),-t,6*Math.sin(t*.043)*Math.min(1,t/20)];for(let j=0;j<16;j++){const a=at_(j*6),b=at_(j*6+6.3);bone(K,a,b,2.2+.07*j,2.3+.07*j,BARK);if(j&&j<12){const q=j*2.4;wing(K,b,norm([Math.cos(q),.5,Math.sin(q)]),[-Math.sin(q),0,Math.cos(q)],11+(j%3)*2.4,2.6,LEAF,5)}}o.jg_stem=K.out();
  K=new Kit();ell(K,[0,0,-32],[25,25,25],STEEL,[0,6.2832],[1.35,3.12],40,12,I,(u,v)=>1-.05*Math.pow(Math.abs(Math.cos(u*6)),8));for(let i=0;i<12;i++){const a=i/12*6.2832+.13,P=[];for(let j=0;j<=6;j++){const v=lerp(1.4,2.9,j/6);P.push([23.6*Math.sin(v)*Math.cos(a),23.6*Math.sin(v)*Math.sin(a),-32-23.6*Math.cos(v)])}for(let j=1;j<7;j++)bone(K,P[j-1],P[j],1.0,.9,BRASS)}o.jg_bowl=K.out()}
 return o}
