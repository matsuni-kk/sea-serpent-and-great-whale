// 巨大空母「リヴァイアサン」740m。形は Tripo で1体作り、部品に分けた物(assets/boss/storm_carrier.bin。組み方は tripo/storm/組み方.json)
// ここには、その形の上の位置(炉・砲塔・甲板の縁・折れる所)と、折れた断面だけを置く。x=船首の向き, y=0が喫水線, z=右舷
import{M,C}from'../../seakit.js';import{lerp,clamp}from'../../math.js';
export const CUT=59.3,H=63,MO=[17,63,0]; // 折れる所 甲板の高さ 立体の原点が艦のどこか
// 弱点=舷側の炉の口 [x,y,|z|]。船体を横に貫く3本の両端なので、どちらの舷からも同じ3つが見える。前・後ろ・真ん中(最後)
export const EYES=[[294,-13,46],[205,-13,51],[249,-13,49]];
// 砲塔の台の真ん中。前から。4つ目は遠すぎて届かないので、撃つ姿だけ
export const GUNS=[[191,H,8],[100.4,H,-9.2],[-167,H,9.5],[-246,H,-12.7]];
// 甲板の縁 [x, 半幅]
const D=[[-350,45],[-330,56],[-290,61],[-210,68],[-110,69],[10,66],[90,63],[190,59],[250,57],[310,54],[330,48],[350,43],[371,28]];
export const edge=x=>{for(let i=1;i<D.length;i++)if(x<=D[i][0]||i===D.length-1){const a=D[i-1],b=D[i];return lerp(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1))}};
// 折れた断面の輪郭 [y, 半幅]。立体の切り口に合わせる
const P=[[-44,24],[-36.6,36],[-29,41.6],[-21,44.4],[-13.6,45.8],[-6,47],[1.8,48],[9.4,48.6],[17,49.4],[36,56],[55,63],[62.4,63.5]];
const wAt=y=>{for(let i=1;i<P.length;i++)if(y<=P[i][0]){const a=P[i-1],b=P[i];return lerp(a[1],b[1],(y-a[0])/(b[0]-a[0]))}return 60};
// 中の甲板・隔壁・ちぎれた梁・火の灯り。dir=断面から見て、ちぎれた側
const wound=(G,dir)=>{const x=CUT-dir*1.5;for(let i=1;i<P.length;i++){const[a,p]=P[i-1],[b,q]=P[i],A=[x,a,p],B=[x,b,q],A_=[x,a,-p],B_=[x,b,-q];dir>0?G.quad(A_,A,B,B_,M.paint,C.black):G.quad(A,A_,B_,B,M.paint,C.black)}
 for(let k=0;k<9;k++){const y=-36+k*11.6,w=wAt(y)-1.5;G.box(x+dir*(2+(k*5%3)),y,0,3+(k*7%3),.8,w,M.rust,0);for(let j=-6;j<=6;j++){const z=j*w/6.4,h=(j*5+k*3+30)%4;if(h){G.box(x+dir*(.6+((j*7+k+70)%3)),y+5.8,z,.8+((j+k+20)%3),5.4,.6,M.paint,(j+k)%3?C.hazeD:C.rust);if((j+k+20)%3===0)G.box(x+dir*1.2,y+3.4,z+w/13,.3,1.5,2.4,M.lite,1)}}}
 for(let j=0;j<26;j++){const z=-60+j*4.8,y=60-(j*13%9)-(j%3)*30;if(Math.abs(z)>wAt(y))continue;G.beam([x-dir*2,y,z],[x+dir*(7+(j*37%15)),y-3-(j*29%13),z+(j*17%9)-4],.45,.75,M.rust,0)}};
export const cutF=G=>wound(G,-1),cutA=G=>wound(G,1);
