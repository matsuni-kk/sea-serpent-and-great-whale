// 月の岩の形と、面で使う形の一覧
import{Kit}from'../../kit.js';import{rng,norm,add}from'../../math.js';import{mechMeshes}from'./mech.js';
export const M={rock:126,dark:86,steel:82,white:85,paint:80,stripe:81,red:90,lamp:115};
// 欠けた岩: 正二十面体を割り、方向ごとに削る
export function rockMesh(seed,m,sq=[1,.86,1.1],sub=2){const r=rng(seed),K=new Kit(),t=(1+Math.sqrt(5))/2;let V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),F=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 for(let k=0;k<sub;k++){const C=new Map(),mid=(a,b)=>{const q=a<b?a+'_'+b:b+'_'+a;if(!C.has(q)){C.set(q,V.length);V.push(norm(add(V[a],V[b])))}return C.get(q)},G=[];for(const[a,b,c]of F){const x=mid(a,b),y=mid(b,c),z=mid(c,a);G.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}F=G}
 const cut=Array.from({length:15},()=>[norm([r()-.5,r()-.5,r()-.5]),.66+.30*r()]);V=V.map(v=>{let k=1;for(const[n,d]of cut){const x=v[0]*n[0]+v[1]*n[1]+v[2]*n[2];if(x>d)k=Math.min(k,d/x)}return[v[0]*k*sq[0],v[1]*k*sq[1],v[2]*k*sq[2]]});for(const f of F){const P=f.map(i=>V[i]);K.face(P,m,P.map(p=>[p[0]*3+p[2],p[1]*3]))}return K.out()}
export function meshes(){return mechMeshes()}
