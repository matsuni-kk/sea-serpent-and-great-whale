// 人の大きさで作る小物。手すり・はしご・扉・階段・運搬車・荷の箱。Kitに描き足す
import{Kit}from'../../kit.js';
// ---- 人の大きさの物 ----
export const rail=(K,x0,x1,y,z,st=2.4)=>{for(const h of[1.1,.6])K.rod([x0,y+h,z],[x1,y+h,z],.05,82,5);for(let x=x0;x<=x1+.01;x+=st)K.rod([x,y,z],[x,y+1.1,z],.045,82,4)};
export const railz=(K,x,y,z0,z1)=>{for(const h of[1.1,.6])K.rod([x,y+h,z0],[x,y+h,z1],.05,82,5);for(let z=z0;z<=z1+.01;z+=2.4)K.rod([x,y,z],[x,y+1.1,z],.045,82,4)};
export const ladder=(K,x,y0,y1,z)=>{for(const d of[-.28,.28])K.rod([x+d,y0,z],[x+d,y1,z],.05,82,4);for(let y=y0+.3;y<y1;y+=.42)K.rod([x-.28,y,z],[x+.28,y,z],.035,82,4)};
export const gate=(K,x,y,z)=>{K.cb([x,y+1.05,z],[.62,1.08,.10],85,.02);K.cb([x,y+1.05,z+.06],[.82,1.25,.08],121,.03);K.cb([x+.4,y+1.0,z-.14],[.05,.16,.05],82,.01);K.cb([x,y+2.55,z-.12],[.55,.09,.12],123,.01)};
export const stair=(K,x0,y0,z,h,d)=>{const n=Math.round(h/.5),run=h*1.25,x1=x0+d*run;for(let i=0;i<n;i++)K.cb([x0+d*(i+.5)/n*run,y0+(i+1)/n*h-.06,z],[run/n*.62,.05,.62],96,.01);for(const s of[-.66,.66]){K.rod([x0,y0,z+s],[x1,y0+h,z+s],.12,121,5);K.rod([x0,y0+1.05,z+s],[x1,y0+h+1.05,z+s],.05,82,4);for(let i=0;i<=n;i+=3)K.rod([x0+d*i/n*run,y0+i/n*h,z+s],[x0+d*i/n*run,y0+i/n*h+1.05,z+s],.04,82,4)}return x1};
export const wheel=(K,x,y,z,r=.62)=>K.lathe([x,y,z],[0,0,1],[[-.24,0],[-.24,r*.55],[-.20,r],[.20,r],[.24,r*.55],[.24,0]],118,12);
// 運搬車(長さ9m)。前は +x
export const truck=(K,p,d=1,load=0)=>{const T=(x,y,z)=>[p[0]+x*d,p[1]+y,p[2]+z];K.cb(T(0,1.0,0),[4.4,.28,1.15],121,.06);K.cb(T(3.4,2.0,0),[1.0,.95,1.2],85,.18);K.cb(T(4.42,2.25,0),[.06,.42,1.0],86,.02);for(const z of[-1.21,1.21])K.cb(T(3.5,2.3,z),[.55,.36,.04],86,.01);for(const z of[-.8,.8]){K.cb(T(4.45,1.25,z),[.06,.14,.22],38,.01);wheel(K,...T(3.2,.62,z*1.25));wheel(K,...T(-2.6,.62,z*1.25));wheel(K,...T(-3.9,.62,z*1.25))}K.cb(T(3.3,3.05,0),[.12,.10,.5],123,.01);
  if(load===0)K.cb(T(-1.1,2.35,0),[3.1,1.05,1.2],12,.05);else if(load===1){K.lathe(T(-1.1,2.35,0),[1,0,0],[[-3.1,0],[-3.1,.9],[-2.8,1.15],[2.8,1.15],[3.1,.9],[3.1,0]],32,14);K.cb(T(-1.1,3.55,0),[2.4,.05,.3],96,.01)}else for(const[x,h]of[[-3,.7],[-1.3,1.0],[.6,.6]])K.cb(T(x,1.3+h,0),[.75,h,1.0],37,.05)};
// 荷の箱(12.2×2.6m)。波板と色はシェーダーの11番が作る。面のuvを12.2と2.6の升にそろえる
export const cont=(K,x,y,z,o,dz=1.22)=>{const x1=x+12.0,y1=y+2.55,u=o*12.2,w=((o*7)%11)*2.6;for(const s of[-1,1])K.face([[x,y,z+s*dz],[x1,y,z+s*dz],[x1,y1,z+s*dz],[x,y1,z+s*dz]],11,[[u,w],[u+12.2,w],[u+12.2,w+2.6],[u,w+2.6]],[0,0,s]);K.face([[x,y1,z-dz],[x1,y1,z-dz],[x1,y1,z+dz],[x,y1,z+dz]],11,[[u,w+.3],[u+12.2,w+.3],[u+12.2,w+2.3],[u,w+2.3]],[0,1,0]);for(const[X,n]of[[x,-1],[x1,1]])K.face([[X,y,z-dz],[X,y,z+dz],[X,y1,z+dz],[X,y1,z-dz]],11,[[u,w],[u+2.44,w],[u+2.44,w+2.6],[u,w+2.6]],[n,0,0])};
