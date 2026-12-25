// 大波の式。計算(弾をさえぎる・自機を持ち上げる・艦の揺れ)と絵(水面)が、同じ係数・同じ式を使う。式を変える時は JS と WGSL の両方がここで変わる
// 波は -x へ進む。波の状態 G={t:波の時計, D:水そのものが流れた距離, W:波の列が進んだ距離}。ξ=x+W の上では波の列は止まっている
export const SP=420,X0=900,CW=24,NH=96,NB=57; // 間隔m 最初の波の位置 波の速さm/s 高さの表の長さ ボス戦の繰り返しの始まり
// 高さの表。3つに1つが大波(谷から約40m)。道のり s≒772+360n の所で自機とすれ違う
export const HT=Array.from({length:NH},(_,n)=>{const h=((n*.7548776)%1),big=n%3===0;let v=big?42+5*h:15+8*h;if(n===18)v=56;if(n===30)v=52;if(n===42)v=52;if(n>=49&&n<NB)v=big?31:9;if(n>=NB)v=big?45:12+4*h;return Math.round(v*10)/10});
const XS=[[.0273,2.6,-.80,.60,.0],[.0419,1.6,-.55,-.835,1.9],[.0714,.9,-.94,.34,4.1],[.1208,.5,-.68,.73,2.7]]; // 横から来るうねり [波数, 高さ, 向きx, 向きz, ずれ]
export const BASE_H=5.4;
const E=Math.exp,Q=Math.sqrt,sin=Math.sin,cos=Math.cos,fr=x=>x-Math.floor(x);
export const ix=n=>n<0?-1:n<NH?n:NB+(n-NB)%(NH-NB);
export const hOf=n=>n<0?16:HT[ix(n)];
export const waves=()=>({t:0,D:0,W:0});
export const flow=(G,dt,U=0)=>{G.t+=dt;G.D+=U*dt;G.W=CW*G.t+G.D};
// 波の列の曲がりと、場所ごとの高さのむら
export const bend=(n,z)=>{const s=fr(n*.6180339);return 34*sin(.0061*z+s*19)+15*sin(.0157*z+s*47)};
export const amp=(n,z)=>{const s=fr(n*.6180339);return hOf(n)*(.80+.13*sin(.0093*z+s*31)+.07*sin(.0231*z+s*71))};
// 頭が砕けている割合 0〜1。水面の泡と、風に飛ぶしぶきが同じ値を使う
export const brk=(n,z,t)=>{const s=fr(n*.6180339),v=.5*sin(.0143*z+s*53+t*.21)+.38*sin(.0391*z+s*17-t*.33)+.3*sin(.0067*z+s*97),k=Math.max(0,Math.min(1,(v+.10)/.62));return k*k*(3-2*k)};
// n番の波の頭の x
export const crestX=(n,z,G)=>X0+n*SP-G.W+bend(n,z);
export const near=(x,G)=>Math.round((x+G.W-X0)/SP);
export function height(x,z,G){const q=x+G.W-X0,n0=Math.floor(q/SP);let h=BASE_H;for(let n=n0-2;n<=n0+2;n++){const H=hOf(n),u=q-n*SP-bend(n,z),r=.16*H+3,w=u<0?.9*H+18:2.6*H+60;h+=amp(n,z)*E(-(Q(u*u+r*r)-r)/w)}
 const X=x+G.D;for(const[k,a,dx,dz,ph]of XS)h+=a*sin(k*(X*dx+z*dz)-Q(9.81*k)*G.t+ph);return h}
// 2点の間に波が立ちはだかるか。返り値は余裕m(負=さえぎられている)
export function clear(a,b,G,step=42){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dz),n=Math.max(3,Math.min(40,Math.ceil(L/step)));let m=1e9;for(let i=1;i<n;i++){const u=i/n,q=a[1]+dy*u-height(a[0]+dx*u,a[2]+dz*u,G);if(q<m){m=q;if(m<-12)return m}}return m}
const f=v=>{const s=String(v);return/[.e]/.test(s)?s:s+'.'};
// WG=vec4f(波の時計, D, W, 0)。lo=遠くの粗さ(頭を丸める長さm)
export const WAVE=/*wgsl*/`
const HT=array<f32,${NH}>(${HT.map(f).join(',')});
struct Wv{h:f32,g:vec2f,u:f32,a:f32,n:i32};
fn hOf(n:i32)->f32{if(n<0){return 16.;}return HT[select(n,${NB}+(n-${NB})%${NH-NB},n>=${NH})];}
fn sw4(p:vec2f,WG:vec4f)->vec3f{var o=vec3f(0);let X=p.x+WG.y;${XS.map(([k,a,dx,dz,ph])=>`{let t=${f(k)}*(X*${f(dx)}+p.y*${f(dz)})-${f(Math.sqrt(9.81*k))}*WG.x+${f(ph)};o+=vec3f(sin(t)*${f(a)},cos(t)*${f(a*k)}*vec2f(${f(dx)},${f(dz)}));}`).join('')}return o;}
fn wave(p:vec2f,WG:vec4f,lo:f32)->Wv{var o:Wv;let q=p.x+WG.z-${f(X0)};let n0=i32(floor(q/${f(SP)}));var h=${f(BASE_H)};var g=vec2f(0);var best=-1.;
 for(var n=n0-2;n<=n0+2;n++){let H=hOf(n);let s=fract(f32(n)*.6180339);let a1=.0061*p.y+s*19.;let a2=.0157*p.y+s*47.;let b1=.0093*p.y+s*31.;let b2=.0231*p.y+s*71.;let u=q-f32(n)*${f(SP)}-34.*sin(a1)-15.*sin(a2);let db=34.*.0061*cos(a1)+15.*.0157*cos(a2);
  let A=H*(.80+.13*sin(b1)+.07*sin(b2));let dA=H*(.13*.0093*cos(b1)+.07*.0231*cos(b2));let r=.16*H+3.+lo;let w=select(2.6*H+60.,.9*H+18.,u<0.);let R=sqrt(u*u+r*r);let e=exp(-(R-r)/w);let P=A*e;h+=P;let du=-P*u/(w*R);g+=vec2f(du,dA*e-du*db);if(P>best){best=P;o.u=u;o.a=A;o.n=n;}}
 let s=sw4(p,WG);o.h=h+s.x;o.g=g+s.yz;return o;}
fn brk(n:i32,z:f32,t:f32)->f32{let s=fract(f32(n)*.6180339);return smoothstep(-.10,.52,.5*sin(.0143*z+s*53.+t*.21)+.38*sin(.0391*z+s*17.-t*.33)+.3*sin(.0067*z+s*97.));}
fn waveH(p:vec2f,WG:vec4f)->f32{let q=p.x+WG.z-${f(X0)};let n0=i32(floor(q/${f(SP)}));var h=${f(BASE_H)};for(var n=n0-1;n<=n0+1;n++){let H=hOf(n);let s=fract(f32(n)*.6180339);let u=q-f32(n)*${f(SP)}-34.*sin(.0061*p.y+s*19.)-15.*sin(.0157*p.y+s*47.);let r=.16*H+3.;let w=select(2.6*H+60.,.9*H+18.,u<0.);h+=H*(.80+.13*sin(.0093*p.y+s*31.)+.07*sin(.0231*p.y+s*71.))*exp(-(sqrt(u*u+r*r)-r)/w);}return h;}
`;
