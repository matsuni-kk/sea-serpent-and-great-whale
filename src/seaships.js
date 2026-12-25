// 船の形。どれも x=船首の向き, z=右舷, y=0が喫水線。near=近景(手すり・配管・小物つき), 遠景は大きな面だけ。
import{M,C}from'./seakit.js';import{rng}from'./math.js';import{rect,ring}from'./geo.js';
const X=[1,0,0],Y=[0,1,0];
const side=(G,s,x,y,z,h,col,lean=0)=>G.text(s,[x,y,z],z>0?[1,0,0]:[-1,0,0],[0,Math.cos(lean),(z>0?1:-1)*Math.sin(lean)],h,col);
// レーダーつきの柱
function mast(G,x,y,h,near,col=C.haze,w=.5){if(near)G.lattice([x,y,0],[x,y+h*.72,0],w*1.6,w*.7,5,.07,col,true);else G.beam([x,y,0],[x,y+h*.72,0],w*.8,w*.8,M.paint,col);G.beam([x,y+h*.72,0],[x,y+h,0],.12,.12,M.paint,col);G.beam([x,y+h*.55,-w*6],[x,y+h*.55,w*6],.10,.10,M.paint,col);G.box(x+.5,y+h*.74,0,.18,.28,w*4.2,M.paint,C.white);if(near){G.beam([x,y+h*.40,-w*4],[x,y+h*.40,w*4],.08,.08,M.paint,col);G.lamp(x,y+h,0,.22,1);for(const e of[-1,1])G.beam([x,y+h*.55,e*w*6],[x,y+h*.55+2.4,e*w*6],.04,.04,M.paint,col)}}
const sphere=(G,x,y,z,r,m,at,n=8)=>{let p=null;for(let j=0;j<=n;j++){const a=-Math.PI/2+j/n*Math.PI,q=[y+Math.sin(a)*r,Math.cos(a)*r];if(p)G.tube([x,p[0],z],[x,q[0],z],p[1],q[1],n*2,m,at);p=q}};
function boatlet(G,x,y,z){const S=[];for(let j=0;j<=5;j++){const t=j/5,w=1.15*Math.sqrt(Math.max(.01,1-t**3));S.push([[x-3.4+t*6.8,y+.9,z+w],[x-3.4+t*6.6,y,z+w*.6],[x-3.4+t*6.6,y,z-w*.6],[x-3.4+t*6.8,y+.9,z-w]])}G.loft(S,M.paint,C.orange,false);for(let j=0;j<5;j++)G.quad(S[j][0],S[j+1][0],S[j+1][3],S[j][3],M.paint,C.orange);G.box(x-.8,y+1.4,z,1.6,.6,.8,M.paint,C.orange)}
export function fighter(G,x,y,z,a,col=C.haze){const c=Math.cos(a),s=Math.sin(a),p=(u,v,w)=>[x+u*c+w*s,y+v,z-u*s+w*c],T=[[8.2,.05,.0,1.9],[6,.42,.45,1.9],[3.4,.62,.85,2.0],[1,1.35,.70,1.9],[-4,1.45,.62,1.9],[-7.4,1.1,.5,1.95]],R=T.map(([u,w,h,m])=>[p(u,m-h*.7,0),p(u,m-h*.35,-w),p(u,m+h*.1,-w),p(u,m+h,0),p(u,m+h*.1,w),p(u,m-h*.35,w),p(u,m-h*.7,0)]);
 G.loft(R.map(r=>r.slice().reverse()),M.paint,col);const wing=(A,t=.07)=>{for(const e of[1,-1]){const P=A.map(([u,w,h])=>p(u,(h||1.85)+t,w*e)),Q=A.map(([u,w,h])=>p(u,(h||1.85)-t,w*e));const o=e>0?[0,1,2,3]:[1,0,3,2];G.quad(...o.map(i=>P[i]),M.paint,col);G.quad(...o.map(i=>Q[3-i]),M.paint,col)}};
 wing([[-3.6,1.2],[-3.8,6.2],[-2.2,6.2],[2.6,1.2]]);wing([[-7.6,1.0],[-8.2,3.4],[-7,3.4],[-5,1.0]]);for(const e of[-1,1]){const A=[p(-4.2,2.2,e*1.1),p(-6.9,2.2,e*1.1),p(-7.8,4.9,e*2.1),p(-6.4,4.9,e*2.1)];G.quad(A[0],A[1],A[2],A[3],M.paint,col);G.quad(A[1],A[0],A[3],A[2],M.paint,col);G.box(...p(-1.6,.55,e*1.5),.3,.55,.12,M.paint,C.black)}G.box(...p(4.6,.5,0),.25,.6,.1,M.paint,C.black);sphere(G,...p(4.3,2.5,0),.52,M.glass,0,4)}
// 超大型空母。甲板はコースの真下を通り、ここから射出される
export const DECK=28;
export function carrier(G,near){const H=DECK,L=412,D=[[206,15],[196,19],[150,22],[118,27],[92,38],[-150,38],[-196,33],[-206,27],[-206,-27],[-198,-36],[-70,-43],[62,-43],[112,-31],[150,-22],[196,-18],[206,-14]];
 const HT=G.hull({L:L-10,B:42,fb:18,T:11,bow:2,rake:12,tb:.70,ts:.10,tr:.95,bulb:5},C.haze,C.hazeD,near?30:14,true);
 const P=D,n=P.length;
 // 甲板の縁、その下の張り出し、甲板面
 G.walls(P,H-2.4,P,H,M.paint,C.hazeD);// 船体の上端から甲板の縁へ、船首まで切れ目なく広がる外板
 {const zd=(x,s)=>{const A=P.filter(p=>Math.sign(p[1])===s).sort((a,b)=>a[0]-b[0]);for(let k=1;k<A.length;k++)if(x<=A[k][0]){const t=(x-A[k-1][0])/Math.max(1e-6,A[k][0]-A[k-1][0]);return A[k-1][1]+(A[k][1]-A[k-1][1])*Math.max(0,t)}return A[A.length-1][1]},x0=HT[0][0],x1=HT[HT.length-1][0],xd=x=>-206+(x-x0)/(x1-x0)*412;
  for(const s of[1,-1])for(let j=1;j<HT.length;j++){let a=HT[j-1],b=HT[j];if(s<0)[a,b]=[b,a];const A=[a[0],a[1]-.4,a[2]*s],B=[b[0],b[1]-.4,b[2]*s],C1=[xd(b[0]),H-2.4,zd(xd(b[0]),s)],D1=[xd(a[0]),H-2.4,zd(xd(a[0]),s)];G.quad(A,B,C1,D1,M.hull,C.haze,s*a[0],a[1],s*b[0],H)}
  const e=HT[HT.length-1];G.quad([e[0],e[1]-.4,.3],[e[0],e[1]-.4,-.3],[206,H-2.4,-14],[206,H-2.4,15],M.hull,C.haze);const f=HT[0];G.quad([f[0],f[1]-.4,-f[2]],[f[0],f[1]-.4,f[2]],[-206,H-2.4,27],[-206,H-2.4,-27],M.hull,C.haze)}
 for(const[a,b]of[[0,15],[1,14],[2,13],[3,12]]){const c=a+1,d=b-1;if(c<=8&&d>=0&&P[c]&&P[d])G.quad([P[c][0],H,P[c][1]],[P[a][0],H,P[a][1]],[P[b][0],H,P[b][1]],[P[d][0],H,P[d][1]],M.fdeck,0,P[c][0],P[c][1],P[a][0],P[b][1])}
 G.quad([P[5][0],H,P[5][1]],[P[4][0],H,P[4][1]],[P[12][0],H,P[12][1]],[P[10][0],H,P[10][1]],M.fdeck,0);G.tri([P[12][0],H,P[12][1]],[P[11][0],H,P[11][1]],[P[10][0],H,P[10][1]],M.fdeck,0);G.quad([P[6][0],H,P[6][1]],[P[5][0],H,P[5][1]],[P[10][0],H,P[10][1]],[P[9][0],H,P[9][1]],M.fdeck,0);G.quad([P[7][0],H,P[7][1]],[P[6][0],H,P[6][1]],[P[9][0],H,P[9][1]],[P[8][0],H,P[8][1]],M.fdeck,0);
 // 格納庫の開口と昇降機
 for(const[x,e]of[[60,1],[-40,1],[-120,1],[-90,-1]]){G.box(x,20.5,e*(e>0?27:29),14,4.6,1.0,M.paint,C.black,'y');G.box(x,H-.45,e*(e>0?41.5:46),12.5,.45,e>0?6:5.5,M.paint,C.hazeD);for(const q of[-9,9])G.beam([x+q,H-1,e*(e>0?44:49)],[x+q,16,e*22],.4,.4,M.paint,C.haze)}
 // 艦橋。段ごとに引っ込み、窓の帯とレーダーの面が付く
 const iz=31.5;G.tap(-44,8,5.6,H,H+11,[1,1,.4],M.win,4,iz);G.tap(-38,5,5.4,H+11,H+18,[2.2,1.4,.7],M.win,4,iz);G.tap(-34,2.4,6.0,H+18,H+22.4,[1.4,1,.5],M.win,2,iz);G.tap(-32,-1,5.2,H+22.4,H+27,[1.4,1,.5],M.win,2,iz);G.tap(-30,-6,3.8,H+27,H+36,[4,4,1.8],M.paint,C.haze,iz);
 for(const[x,nx]of[[8.1,1],[-44.1,-1]])for(const y of[H+6.6])G.quad(...(nx>0?[[x-.5,y-3,iz+3],[x-.5,y-3,iz-3],[x-1.0,y+3,iz-3],[x-1.0,y+3,iz+3]]:[[x+.5,y-3,iz-3],[x+.5,y-3,iz+3],[x+1.0,y+3,iz+3],[x+1.0,y+3,iz-3]]),M.paint,C.grey);
 G.beam([-18,H+36,iz],[-18,H+58,iz],.8,.8,M.paint,C.haze);for(const[y,w]of[[41,7],[47,5],[52,3]])G.beam([-18,H+y,iz-w],[-18,H+y,iz+w],.22,.22,M.paint,C.haze);G.box(-18,H+38.5,iz,.5,1.5,6.5,M.paint,C.hazeD);G.lamp(-18,H+58.4,iz,.5,1);sphere(G,-34,H+20,iz,2.4,M.paint,C.white,6);sphere(G,-6,H+30,iz+3,1.7,M.paint,C.white,6);
 for(const e of[-1,1])side(G,'07',-12,H+8.4,iz+e*5.35,6.2,1,.035);
 if(near){for(const[x0,x1,y,z0]of[[-43,7,11,5.3],[-37,4.4,18,4.8],[-33,1.4,22.4,5.6],[-31,-2,27,4.8]])for(const e of[-1,1]){G.box((x0+x1)/2,H+y-.1,iz+e*(z0+.7),(x1-x0)/2,.12,.8,M.deck,C.hazeD);G.railing([[x0,H+y,iz+e*(z0+1.45)],[x1,H+y,iz+e*(z0+1.45)]],1.15)}
  for(let k=0;k<11;k++){const x=-41+k*4.4;G.tube([x,H,iz-6.0],[x,H+10.6,iz-5.7],.16,.16,6,M.paint,k%3?C.haze:C.hazeD);G.box(x+1.7,H+2.0+(k%4)*1.9,iz-5.75,.9,.7,.28,M.paint,k%4===1?C.red:C.hazeD)}
  for(const[x,y,z,h]of[[-27,36,-1.6,9],[-9,36,1.6,11],[-31,27,3,7],[-4,27,-3,8],[-36,22,-3.5,6]])G.beam([x,H+y-.5,iz+z],[x-.4,H+y+h,iz+z*1.15],.07,.04,M.paint,C.white);for(const e of[-1,1]){G.box(-22,H+31,iz+e*3.3,3.0,2.6,.2,M.paint,C.grey);G.tube([-12,H+22.4,iz+e*5.2],[-12,H+24.6,iz+e*5.2],.9,.7,10,M.paint,C.white,2)}
  for(let k=0;k<5;k++)G.beam([-18-.3,H+37+k*4.2,iz-.9],[-18-.3,H+37+k*4.2,iz+.9],.09,.09,M.paint,C.hazeD);G.lattice([-26,H+36,iz],[-26,H+47,iz],1.1,.6,5,.09,C.haze,true);G.box(-26,H+48.2,iz,.4,1.3,3.6,M.lat,C.haze)}
 G.tube([-40,H+11,iz],[-44,H+24,iz],2.6,2.2,near?14:7,M.paint,C.hazeD,2);
 // 射出の軌条の横の灯・甲板縁の灯
 for(let x=-150;x<=200;x+=near?10:25)for(const e of[-1,1])G.box(x,H+.06,e*10.5,.55,.10,.22,M.lite,x>150?1:0);
 // 射出後に起きている噴流よけ
 for(const z of[-3.6,3.6])for(let k=0;k<2;k++)G.quad([-128+k*.0,H,z+3.2],[-128,H,z-3.2],[-131.6,H+4.2,z-3.2],[-131.6,H+4.2,z+3.2],M.paint,C.dark);G.quad([-131.8,H+4.2,6.8],[-131.8,H+4.2,-6.8],[-128.2,H,-6.8],[-128.2,H,6.8],M.paint,C.hazeD);
 const r=rng(7);if(near){// 駐機
  for(let k=0;k<8;k++)fighter(G,132-k*1.5-(k*13),H,29-(k<3?6:0)+(k>3?3:0)-(k<1?2:0),Math.PI*.5+.35+Math.PI);for(let k=0;k<7;k++)fighter(G,-62-k*13.5,H,28.5,-Math.PI*.5+2.8+Math.PI);for(let k=0;k<9;k++)fighter(G,40-k*14,H,-33.5,-Math.PI/2-.4+Math.PI);
  // 甲板作業員(色つきの上着)・牽引車
  for(let k=0;k<44;k++){const e=k&1?1:-1,x=-120+k*7.2+r()*4,z=e*(12.6+r()*6);if(x<8&&x>-44&&e>0&&z>25)continue;const c=[C.yellow,C.green,C.red,C.blue,C.white,C.yellow][k%6];G.tube([x,H,z],[x,H+.85,z],.17,.20,5,M.paint,C.dark);G.tube([x,H+.85,z],[x,H+1.5,z],.27,.22,5,M.paint,c,2);G.box(x,H+1.68,z,.13,.15,.13,M.paint,c)}
  for(let k=0;k<7;k++){const x=[104,70,18,-54,-96,-140,-20][k],z=[-20,19,-22,18,-21,20,-24][k];G.box(x,H+.75,z,2.1,.45,1.05,M.paint,C.yellow);G.box(x-1,H+1.4,z,.6,.35,.8,M.paint,C.black)}
  // 縁の通路と網
  for(const e of[-1,1]){const z=e>0?39.2:-44;G.box(-30,H-1.6,z,e>0?112:88,.12,1.1,M.deck,C.hazeD);G.railing([[-140,H-1.5,z+e*1],[82,H-1.5,z+e*1]],1.1)}
  for(let k=0;k<26;k++){const x=-190+k*15;for(const e of[-1,1]){const y=9.5+((k*7)%3)*2.2;G.box(x,y,e*20.9,.7,.9,.35,M.paint,C.black)}}
  for(const[x,z]of[[-188,34],[186,20],[-186,-37],[120,-33]]){G.tube([x,H-2,z],[x,H+1.6,z],1.5,1.3,10,M.paint,C.white,2);G.tube([x,H+1.6,z],[x,H+3.4,z],1.0,.6,10,M.paint,C.white,2);G.beam([x,H+1.5,z],[x+(x>0?3:-3),H+2.2,z],.16,.16,M.paint,C.dark)}}
 G.text('07',[176,H+.07,0],[0,0,1],[1,0,0],20,1);G.text('07',[-182,H+.07,-4],[0,0,-1],[-1,0,0],17,1)}
// 護衛艦。折り面の低反射の船体
// 護衛艦の小物: 四面のレーダー面・測距儀・近接火器・衛星通信・斜めの発射筒・縁の溝・錨
function ddgKit(G,z,top){const f=(x,y,s,hx,hy,k)=>{const o=s*k;G.quad(...(s>0?[[x-hx,y-hy,o],[x+hx,y-hy,o],[x+hx,y+hy,o-.5*s],[x-hx,y+hy,o-.5*s]]:[[x+hx,y-hy,o],[x-hx,y-hy,o],[x-hx,y+hy,o-.5*s],[x+hx,y+hy,o-.5*s]]),M.paint,C.hazeD)};
 for(const s of[-1,1]){G.box(20,20.4,s*(z-4.2),2.0,.12,.7,M.deck,C.hazeD);G.railing([[12,18.4,s*(z-3.4)],[33,18.4,s*(z-3.4)]],1.1);G.railing([[-52,13.4,s*(z*.86-1.2)],[-38,13.4,s*(z*.86-1.2)]],1.1);
  // 近接火器と測距儀
  G.tube([10,18.4,s*3.4],[10,19.9,s*3.4],1.1,.9,12,M.paint,C.haze,2);G.box(10.4,20.7,s*3.4,.9,.8,.7,M.paint,C.white);G.beam([11.2,20.7,s*3.4],[13.4,20.9,s*3.4],.12,.12,M.paint,C.dark);
  G.tube([27,21.8,s*3.0],[27,23.1,s*3.0],.5,.4,8,M.paint,C.haze);sphere(G,27,23.6,s*3.0,.75,M.paint,C.white,5);
  // 船体中央の発射筒(左右へ交差して傾く)
  for(let k=0;k<4;k++){const x=-15.6+k*.0+(k&1)*1.1-(s>0?0:3),y=8.8+(k>>1)*1.0;G.tube([x,y,s*-2.6],[x,y+2.2,s*4.2],.42,.42,9,M.paint,C.grey,3)}
  // 救命筏・舷側のくぼみ・通風口・係船の柱
  for(let k=0;k<4;k++)f(4-k*13,5.2,s,2.2,1.0,10.24);for(let k=0;k<6;k++)G.box(38+k*4.2,8.0+k*.28,s*(8.2-k*.72),.34,.5,.34,M.paint,C.hazeD);for(let k=0;k<5;k++)G.tube([-60-k*4,6.3,s*9.0],[-60-k*4,7.0,s*9.0],.22,.28,7,M.paint,C.dark,2);
  G.beam([30,21.8,s*1.6],[29,33,s*3.4],.05,.03,M.paint,C.haze);G.beam([14,21.8,s*3.2],[12.6,34,s*5.4],.05,.03,M.paint,C.haze);G.box(66,7.4,s*6.0,.8,1.0,.24,M.paint,C.dark);G.beam([66,6.6,s*6.2],[65.4,4.4,s*5.7],.14,.14,M.paint,C.dark)}
 // 煙突の上の格子・甲板の機器箱
 for(const x of[-6,-28])for(let k=0;k<4;k++)G.tube([x-2.6+k*1.6,17.6,0],[x-2.8+k*1.6,18.5,0],.55,.5,9,M.paint,C.dark,2);for(let k=0;k<9;k++)G.box(-1+k*.9-(k%3)*17,7.7,(k&1?1:-1)*(7.4+(k%3)*.3),.7,.8,.5,M.paint,C.haze);
 G.tap(-20,-13,1.7,8.9,11.6,[1.4,.8,.6],M.paint,C.haze,0);sphere(G,-17,12.6,0,1.35,M.paint,C.white,6)}
export function ddg(G,near,num='171',v=0){const L=158,B=20.5,T=G.hull({L,B,fb:7.2,T:6.5,bow:4.2,rake:11,tb:.52,ts:.18,tr:.92,stern:-1.0},C.haze,C.hazeD,near?26:12);const z=B/2*.93;
 G.tap(6,40,z,6.8,13,[3.5,1,1.8],M.win,4);G.tap(9,36.5,z-2,13,18.4,[3.2,1.5,1.9],M.win,4);G.tap(12,33,z-3.6,18.4,21.8,[1.8,1.2,.9],M.win,2);G.tap(16,29,3.4,21.8,28,[3,3,1.6],M.paint,C.haze);
 for(const e of[-1,1]){G.quad(...(e>0?[[30,14,z-2.9],[36,14,z-5.6],[33.8,18,z-6.6],[28.6,18,z-4.3]]:[[36,14,-z+5.6],[30,14,-z+2.9],[28.6,18,-z+4.3],[33.8,18,-z+6.6]]),M.paint,C.grey)}
 mast(G,21,27,24,near);sphere(G,21,29.5,0,2.0,M.paint,C.white,6);
 // 煙突2本・格納庫
 for(const x of[-6,-28]){G.tap(x-6.5,x+6.5,z*.62,6.8,15.8,[2.4,1.6,1.2],M.paint,C.haze);G.tap(x-4,x+3.2,z*.40,15.8,17.6,[.8,.2,.4],M.paint,C.black);if(near)for(const e of[-1,1])for(const q of[-3,0,3])G.box(x+q,11.6,e*(z*.62-.62),1.1,1.3,.12,M.paint,C.black)}
 G.tap(-54,-37,z*.86,6.6,13.4,[1.2,.6,1.2],M.win,4);for(const e of[-1,1])G.box(-54.05,9.6,e*3.8,.1,2.7,2.6,M.paint,C.hazeD);G.tube([-41,13.4,0],[-41,15.4,0],1.4,1.2,near?10:6,M.paint,C.white,2);sphere(G,-41,16,0,1.2,M.paint,C.white,5);
 G.box(-66,6.28,0,10.8,.05,z*.90,M.fdeck,1);
 // 主砲と発射口
 G.tap(47.5,53,2.1,9.0,12.2,[2.4,.6,.9],M.paint,C.haze);G.tube([51.5,10.8,0],[59.5,11.8,0],.20,.15,near?8:5,M.paint,C.hazeD,2);const vls=(x,y)=>{G.box(x,y,0,4,.35,4,M.paint,C.grey);if(near)for(let i=0;i<4;i++)for(let j=0;j<8;j++)G.box(x-3+i*2,y+.38,-3.4+j*.97,.8,.05,.38,M.paint,C.hazeD)};vls(43.8,9.1);vls(-20,8.6);
 if(near){ddgKit(G,z,T);G.railing(T.slice(1,-2).map(p=>[p[0],p[1],p[2]-.3]),1.0);G.railing(T.slice(1,-2).map(p=>[p[0],p[1],-p[2]+.3]),1.0);for(const e of[-1,1]){boatlet(G,-15,8.4,e*7.7);G.beam([-17,8,e*7],[-17,11.5,e*8.6],.12,.12,M.paint,C.haze);G.beam([-13,8,e*7],[-13,11.5,e*8.6],.12,.12,M.paint,C.haze);for(let k=0;k<5;k++)G.tube([-33+k*1.6,7.8,e*8.3],[-33+k*1.6+.9,7.8,e*8.3],.35,.35,7,M.paint,C.white,3)}
  G.tube([70,9.4,0],[70,12.6,0],.06,.04,5,M.paint,C.haze);for(const e of[-1,1])G.tube([66,8.1,e*3.4],[64,8.3,e*3.6],.30,.30,7,M.rust,0,3);G.box(-71,8,0,3,1,2.0,M.paint,C.hazeD)}
 for(const e of[-1,1])side(G,num,60,6.0,e*6.35,4.2,1,-.42);G.text(num,[-79.6-.4,3.6,0],[0,0,1],[0,1,0],2.2,1)}
// コンテナの山を1段ずつ高さを変えて置く。cols=列数(z), bays=前後の数
export function stack(G,x0,z0,y,bays,cols,hf,seed,near,bl=14.6,cw=2.52){const r=rng(seed);for(let b=0;b<bays;b++)for(let c=0;c<cols;c++){const t=hf(b,c,r);if(t<=0)continue;G.id=(seed*7+b*13+c*5)%120;const x=x0+b*bl,z=z0+(c-(cols-1)/2)*cw,h=t*2.6,wL=6.1,wW=1.22,y1=y+h;const zl=c>0?hfm(b,c-1):0,q=(a,m)=>G.quad(a[0],a[1],a[2],a[3],M.cont,m,m===2?0:0,0,m===1?2.44:12.2,m===2?2.44:h);
  q([[x-wL,y,z+wW],[x+wL,y,z+wW],[x+wL,y1,z+wW],[x-wL,y1,z+wW]],0);q([[x+wL,y,z-wW],[x-wL,y,z-wW],[x-wL,y1,z-wW],[x+wL,y1,z-wW]],0);q([[x+wL,y,z+wW],[x+wL,y,z-wW],[x+wL,y1,z-wW],[x+wL,y1,z+wW]],1);q([[x-wL,y,z-wW],[x-wL,y,z+wW],[x-wL,y1,z+wW],[x-wL,y1,z-wW]],1);q([[x-wL,y1,z+wW],[x+wL,y1,z+wW],[x+wL,y1,z-wW],[x-wL,y1,z-wW]],2)}
 G.id=0}
const hfm=()=>0;
// 400m級のコンテナ船。船橋が前寄り、煙突が後ろ寄り
export function boxship(G,near,col=C.navy,name='MACHLINE',v=0){const L=v===1?300:398,B=v===1?43:59,cols=v===1?15:21,fb=v===1?13:17,h=L/2;const T=G.hull({L,B,fb,T:13,bow:8,rake:15,tb:.80,ts:.12,tr:.9,bulb:7},col,C.deckR,near?30:14);
 const bx=h*.36,fx=-h*.52;const tower=(x,w,d,H,m,at)=>{G.tap(x-d,x+d,w,fb-.2,H,[.4,.2,.4],m,at)};
 tower(bx,B*.36,6.5,fb+38,M.win,0);G.tap(bx-6.5,bx+7.6,B*.505,fb+38,fb+42,[1.2,.4,.3],M.win,2);G.box(bx,fb+42.2,0,5,.3,B*.30,M.deck,C.deckG);mast(G,bx,fb+42,15,near,C.white,.7);
 tower(fx,B*.20,8.5,fb+27,M.win,0);G.tap(fx-6,fx+5,B*.13,fb+27,fb+41,[1.2,.2,.6],M.paint,col);G.tap(fx-4.4,fx+3.4,B*.09,fb+41,fb+43.4,[.6,0,.3],M.paint,C.black);
 const prof=(n,m)=>(b,c,r)=>Math.round(m-(Math.abs(c-(cols-1)/2)>cols*.42?1.4:0)-r()*2.1-(n?b*.0:0));
 const deck=fb+2.2;const sect=(xa,xb,mh,sd,taper)=>{const n=Math.floor((xb-xa)/14.6);for(let b=0;b<=n;b++)G.box(xa+b*14.6-7.3,deck+4.2,0,.35,6.4,B*.475,near?M.paint:M.paint,C.grey,'y');for(let b=0;b<n;b++){const x=xa+b*14.6,w=taper?Math.max(9,cols-2*Math.floor(b*taper)):cols;G.box(x,fb+1,0,6.6,1.15,w*1.26,M.paint,C.maroon,'y');stack(G,x,0,deck,1,w,(q,c,r)=>Math.round(mh-(Math.abs(c-(w-1)/2)>w*.42?1.3:0)-r()*2.2-(taper?b*.55:0)),sd+b*3,near)}};
 sect(-h+17,fx-14,8,11+v*50,0);sect(fx+17,bx-13,9,60+v*50,0);sect(bx+16,h*.90,7.2,130+v*50,.95);
 for(const e of[-1,1])side(G,name,-h*.08,fb*.55,e*(B/2+.12),fb*.42,col===C.white?2:1,0);
 if(near){for(const s of[1,-1])G.railing(T.slice(1,-1).map(p=>[p[0],p[1],s*(p[2]-.35)]),1.1);for(const e of[-1,1]){boatlet(G,fx-1,fb+13,e*(B*.20+1.6));for(let k=0;k<10;k++){const x=-h*.8+k*h*.15;G.box(x,fb+.6,e*(B/2-1.2),.5,.6,.5,M.rust,0)}
   // 舷梯
   G.beam([fx+30,fb,e*(B/2+.7)],[fx+10,3,e*(B/2+.7)],.4,.12,M.paint,C.galv)}for(const e of[-1,1]){G.box(h*.93,fb*.72,e*B*.13,1.1,1.5,.5,M.rust,0);G.tube([h*.95,fb+7,e*4],[h*.95,fb+8.6,e*4],.9,.9,8,M.paint,C.green,2)}}
 G.text(name,[-h-.25,fb*.62,0],[0,0,1],[0,1,0],2.4,1)}
// 液化ガス船。球形の槽が4つ並ぶ
export function lng(G,near){const L=288,B=48,fb=15,h=144;const T=G.hull({L,B,fb,T:11,bow:6,rake:12,tb:.78,ts:.14,tr:.88,bulb:6},C.maroon,C.deckR,near?28:13);for(let k=0;k<4;k++){const x=h*.56-k*47;const n=near?20:12;let p=null;for(let j=0;j<=n/2;j++){const a=j/(n/2)*Math.PI/2,q=[fb+1.5+Math.sin(a)*21,Math.cos(a)*21];if(p)G.tube([x,p[0],0],[x,q[0],0],p[1],q[1],n*2,M.tank,C.lng);p=q}G.tube([x,fb,0],[x,fb+2.4,0],21.6,21.4,n*2,M.paint,C.cream,2);G.box(x,fb+23.4,0,2.6,1.4,2.6,M.paint,C.galv)}
 G.beam([-h*.36,fb+25.2,0],[h*.70,fb+25.2,0],1.6,.25,M.paint,C.galv);for(let k=0;k<3;k++)for(const e of[-1,1])G.beam([h*.56-23.5-k*47,fb,e*3],[h*.56-23.5-k*47,fb+25,e*1],.4,.4,M.paint,C.cream);
 G.tap(-h*.88,-h*.66,B*.36,fb-.2,fb+23,[.3,.3,.3],M.win,0);G.tap(-h*.84,-h*.655,B*.51,fb+23,fb+27,[1,.4,.3],M.win,2);G.tap(-h*.93,-h*.84,5,fb,fb+30,[1.4,.4,.7],M.paint,C.maroon);G.tap(-h*.92,-h*.85,3.4,fb+30,fb+32,[.4,.2,.3],M.paint,C.black);mast(G,-h*.74,fb+27,13,near,C.white,.6);
 for(const e of[-1,1])side(G,'LNG',10,fb*.52,e*(B/2+.12),7,1);if(near){for(const s of[1,-1]){G.railing(T.slice(1,-1).map(p=>[p[0],p[1],s*(p[2]-.35)]),1.1);G.railing([[-h*.36,fb+25.4,s*1.6],[h*.70,fb+25.4,s*1.6]],1.1)}for(const e of[-1,1]){boatlet(G,-h*.78,fb+9,e*(B*.36+1.6));for(let k=0;k<5;k++)G.tube([8+k*2.2,fb,e*20],[8+k*2.2,fb+3.2,e*22.6],.45,.45,8,M.paint,C.galv,2)}for(let k=0;k<3;k++)G.tube([-h*.6,fb+1.4,-22.6+k*.9],[h*.75,fb+1.4,-22.6+k*.9],.32,.32,7,M.paint,C.galv)}}
// 原油船
export function tanker(G,near,col=C.black){const L=330,B=58,fb=11,h=165;const T=G.hull({L,B,fb,T:14,bow:5,rake:9,tb:.84,ts:.13,tr:.88,bulb:7},col,C.deckR,near?26:12);G.tap(-h*.90,-h*.74,B*.34,fb-.2,fb+24,[.3,.3,.3],M.win,0);G.tap(-h*.88,-h*.735,B*.50,fb+24,fb+28,[1,.4,.3],M.win,2);G.tap(-h*.97,-h*.90,5.5,fb,fb+30,[1.2,.3,.7],M.paint,C.orange);G.tap(-h*.96,-h*.91,4,fb+30,fb+32,[.4,.2,.3],M.paint,C.black);mast(G,-h*.80,fb+28,14,near,C.white,.6);
 for(let k=0;k<(near?5:2);k++)G.tube([-h*.68,fb+1.8,-3+k*1.5],[h*.74,fb+1.8,-3+k*1.5],.5,.5,near?8:5,M.paint,k&1?C.galv:C.maroon);for(let k=0;k<4;k++)G.tube([6,fb+2.2,-B*.46+0],[6,fb+2.2,B*.46],.45,.45,6,M.paint,C.galv);for(const e of[-1,1]){G.tube([14,fb,e*9],[14,fb+17,e*9],.8,.6,near?9:5,M.paint,C.cream);G.beam([14,fb+16,e*9],[34,fb+7,e*9],.45,.45,M.paint,C.cream)}for(let k=0;k<10;k++)G.box(-h*.6+k*24,fb+.5,(k&1?1:-1)*14,2,.6,2,M.paint,C.maroon);G.tube([h*.70,fb,0],[h*.70,fb+15,0],.6,.4,6,M.paint,C.cream);
 for(const e of[-1,1])side(G,'MARU 03',h*.60,fb*.55,e*(B/2+.1),4,1);if(near)for(const s of[1,-1])G.railing(T.slice(1,-1).map(p=>[p[0],p[1],s*(p[2]-.35)]),1.1)}
// 客船。段の重なったバルコニーと滑り台・煙突
export function cruise(G,near){const L=342,B=47,fb=13,h=171;const T=G.hull({L,B,fb,T:9,bow:7,rake:20,tb:.66,ts:.10,tr:.92,bulb:5},C.white,C.wood,near?28:14);for(let k=0;k<4;k++)G.tap(-h*.95+k*5,h*(.66-k*.035),B*.475-k*.9,fb-.3+k*8.6,fb+8.3+k*8.6,[2.6,1.4,.35],M.win,1);G.tap(h*.36,h*.60,B*.53,fb+34,fb+37.8,[2,.6,.3],M.win,2);G.tap(-h*.85,h*.42,B*.30,fb+34.2,fb+38,[2,2,.8],M.win,2);
 G.tap(-h*.46,-h*.30,8,fb+34,fb+53,[-3.5,7,2],M.paint,C.navy);G.tap(-h*.44,-h*.36,5.5,fb+53,fb+56,[-.5,2,.8],M.paint,C.black);mast(G,h*.36,fb+38,18,near,C.white,.8);for(const x of[-h*.12,h*.1])G.box(x,fb+38.3,0,12,.3,7,M.glass,1);
 if(near){let p=null;for(let k=0;k<=46;k++){const t=k/46,a=t*18,q=[-h*.62+Math.cos(a)*7,fb+52-t*13,Math.sin(a)*8];if(p)G.tube(p,q,.75,.75,7,M.paint,C.red);p=q}G.beam([-h*.62,fb+34,0],[-h*.62,fb+52,0],.6,.6,M.paint,C.white);for(const e of[-1,1]){for(let k=0;k<11;k++)boatlet(G,-h*.62+k*18,fb+1.4,e*(B*.475+1.6));G.railing(T.slice(16,-1).map(q=>[q[0],q[1],e*(q[2]-.3)]),1.1)}for(let k=0;k<20;k++)G.box(-20+k*4.5,fb+38.6,(k&1?1:-1)*10,1,.18,.4,M.paint,C.blue)}
 for(const e of[-1,1]){side(G,'AURORA',h*.52,fb*.72,e*(B/2+.1),5,2);G.box(-10,fb*.42,e*(B/2+.02),h*.74,.45,.06,M.paint,C.navy)}}
// 双胴の高速船・渡し船
export function ferry(G,near,v=0){const L=96,B=24,h=48;for(const e of[-1,1]){const S=[];const n=near?14:7;for(let j=0;j<=n;j++){const t=j/n,q=Math.max(0,(t-.55)/.45),w=3.4*(1-q**2)+.05,x=-h+t*L*.97;S.push([[x+q*3,5.6,e*9.2+w],[x+q*2,1,e*9.2+w*.8],[x,-2.6,e*9.2+w*.15],[x,-2.6,e*9.2-w*.15],[x+q*2,1,e*9.2-w*.8],[x+q*3,5.6,e*9.2-w]])}G.loft(S,M.hull,v?C.teal:C.navy);const s=S[0];G.quad(s[3],s[2],s[1],s[4],M.hull,v?C.teal:C.navy);G.quad(s[4],s[1],s[0],s[5],M.hull,v?C.teal:C.navy)}
 G.tap(-h,h*.88,B*.5,5.2,12.4,[13,.8,.8],M.win,1);G.tap(-h*.88,h*.42,B*.42,12.4,16,[6,2,.8],M.win,2);G.tap(h*.02,h*.24,B*.26,16,19.2,[2.4,1,.8],M.win,2);for(const e of[-1,1])G.tap(-h*.8,-h*.62,1.6,16,21,[-1.4,2.4,.4],M.paint,v?C.orange:C.navy,e*7.4);mast(G,h*.08,19,9,near,C.white,.4);for(const e of[-1,1])side(G,v?'FERRY 2':'SEA JET',-8,8.6,e*(B*.5-.3),3,2,.1);if(near)for(const e of[-1,1])G.railing([[-h*.86,16,e*9],[-h*.1,16,e*9]],1.1)}
// 帆走艇。帆は風をはらむ
export function sail(G,near,v=0){const L=17+v*3,h=L/2;G.hull({L,B:4.6,fb:1.35,T:1.1,bow:.5,rake:1.6,tb:.35,ts:.3,tr:.62},[C.white,C.navy,C.red][v%3],C.wood,near?14:7);G.tap(-h*.15,h*.42,1.2,1.3,2.1,[1.3,.3,.3],M.win,2);const H=L*1.42,mx=h*.18;G.tube([mx,1.3,0],[mx,H,0],.13,.07,near?7:4,M.paint,C.galv);G.beam([mx,2.7,0],[-h*.8,2.6,1.0],.10,.10,M.paint,C.galv);
 const cl=(A,B_,c,bel,at)=>{const n=near?8:4,S=[];for(let j=0;j<=n;j++){const t=j/n,R=[];for(let i=0;i<=n;i++){const u=i/n,p=[0,1,2].map(k=>(A[k]*(1-u)+B_[k]*u)*(1-t)+c[k]*t);p[2]+=Math.sin(u*Math.PI)*bel*(1-t*.8);R.push(p)}S.push(R)}G.loft(S,M.cloth,at);G.loft(S.map(r=>r.slice().reverse()),M.cloth,at)};cl([mx-.1,2.9,0],[-h*.78,2.8,1.0],[mx-.1,H*.98,0],1.1,v);cl([h*.98,1.8,0],[mx-1.2,2.3,.9],[mx+.2,H*.88,0],.9,v+4);if(near){for(const z of[-1,1])G.beam([mx,1.4,z*2.1],[mx,H*.97,0],.02,.02,M.cable);for(let k=0;k<3;k++)G.box(-h*.35-k*1.1,2.1,(k&1?.7:-.7),.2,.5,.2,M.paint,[C.red,C.white,C.yellow][k])}}
// 大型の遊覧艇
export function yacht(G,near,v=0){const L=v===1?62:38,h=L/2,B=L*.2,k=L/38;const col=[C.white,C.navy,C.dark][v%3];G.hull({L,B,fb:3*k,T:1.8*k,bow:1.3*k,rake:4*k,tb:.5,ts:.1,tr:.86},col,C.wood,near?18:9);G.tap(-h*.62,h*.42,B*.42,2.9*k,5.4*k,[5*k,.4,.4],M.win,2);G.tap(-h*.5,h*.20,B*.36,5.4*k,7.7*k,[4*k,1*k,.4],M.win,2);if(v===1)G.tap(-h*.42,h*.05,B*.28,7.7*k,9.8*k,[3*k,1*k,.4],M.win,2);const top=(v===1?9.8:7.7)*k;G.beam([-h*.2,top,-B*.2],[-h*.3,top+2*k,0],.25,.25,M.paint,C.white);G.beam([-h*.2,top,B*.2],[-h*.3,top+2*k,0],.25,.25,M.paint,C.white);sphere(G,-h*.3,top+2.3*k,0,.6*k,M.paint,C.white,5);if(near){for(const e of[-1,1])G.railing([[h*.1,3.2*k,e*B*.40],[h*.55,3.5*k,e*B*.32],[h*.9,4.1*k,e*B*.08]],1);const r=rng(v+3);for(let q=0;q<9;q++){const x=-h*.45+r()*h*.5,z=(r()-.5)*B*.5;G.box(x,top+.75,z,.2,.75,.22,M.paint,[C.red,C.white,C.yellow,C.blue,C.black][q%5])}G.beam([-h*.95,3*k,0],[-h*1.02,5.4*k,0],.05,.05,M.paint,C.galv);G.quad([-h*1.02,5.4*k,0],[-h*1.15,5.2*k,.4],[-h*1.13,4.2*k,.4],[-h*1.0,4.4*k,0],M.cloth,5)}}
// 引き船・消防艇
export function tug(G,near,fire=false){const L=34,h=17;const T=G.hull({L,B:12,fb:2.3,T:3,bow:2.2,rake:1.5,tb:.6,ts:.2,tr:.8},fire?C.red:C.navy,fire?C.deckR:C.deckG,near?18:9);G.tap(-2,9,4.1,2.2,5.8,[.6,.3,.4],M.win,0);G.tap(.4,8,3.2,5.8,9,[1.2,.6,.6],M.win,2);for(const e of[-1,1])G.tube([-3.4,2.4,e*2.9],[-4.2,9.5,e*2.9],.7,.6,near?10:6,M.paint,fire?C.white:C.orange,2);mast(G,3.6,9,9,near,C.white,.25);for(const e of[-1,1]){G.tube([3+e*0,9,e*2.2],[4.2,10.4,e*2.4],.22,.28,6,M.paint,C.red,2)}G.box(-10,2.9,0,1.2,.8,1.6,M.paint,C.dark);for(let k=0;k<T.length;k+=near?1:2)for(const e of[-1,1])G.tube([T[k][0],T[k][1]-.7,e*(T[k][2]-.05)],[T[k][0]+.02,T[k][1]-.7,e*(T[k][2]+.4)],.62,.62,near?9:5,M.paint,C.rubber,2);if(near)for(const e of[-1,1])G.railing([[-h*.8,2.5,e*4.6],[0,2.5,e*5.6]],1)}
// 警備艇・小型艇
export function patrol(G,near,v=0){const L=v?12:46,h=L/2,k=L/46;G.hull({L,B:L*.19,fb:3.4*k,T:2*k,bow:1.6*k,rake:4*k,tb:.45,ts:.1,tr:.88},v?[C.white,C.orange,C.navy][v%3]:C.white,C.grey,near?16:8);G.tap(-h*.3,h*.34,L*.07,3.3*k,6.6*k,[3*k,.6*k,.4*k],M.win,2);if(!v){G.tap(-h*.12,h*.2,2.2,6.6,9,[1.6,.6,.4],M.win,2);mast(G,0,9,8,near,C.white,.3);for(const e of[-1,1])for(let q=0;q<2;q++){const x=h*.38-q*2.4;G.quad(...(e>0?[[x,.8,L*.093],[x+1.4,.8,L*.092],[x+2.6,3.0,L*.093],[x+1.2,3.0,L*.0945]]:[[x+1.4,.8,-L*.092],[x,.8,-L*.093],[x+1.2,3.0,-L*.0945],[x+2.6,3.0,-L*.093]]),M.paint,q?C.orange:C.blue)}}}
