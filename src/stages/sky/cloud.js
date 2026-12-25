// 雲の形。見た目(gpu.js のシェーダー)と、帯電の判定(world.js)が同じ地図・同じ粒の素・同じ式を読む
// 地図は起動時にここで1回だけ作り、そのまま絵の側へ渡す。cd() が正=空, 負=雲(おおよその深さm)
import{rng,sat,smooth,lerp,clamp}from'../../math.js';import{n2}from'../../noise.js';import{place,at}from'../track.js';
import{SUN,TANE,SEA,DECK,FLOOR,CLEAR,BANKS,TOWERS,Z,SEG,key}from'./plan.js';
// 計算結果の控え(cloud.bin)。設計値か式が変わると印が合わなくなり、その時はその場で計算し直す。作り直しは node src/stages/sky/dev_焼く.mjs
let BIN=null;const url=new URL('./cloud.bin',import.meta.url),read=async()=>{if(typeof process!=='undefined'&&process.versions?.node)return(await import('node:fs/promises')).readFile(url).then(b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length));const r=await fetch(url);if(!r.ok)throw 0;return r.arrayBuffer()};
export const CELL=32,N=64,P1=940,P2=236,P3=61,MEAN=.47,TOP=2750;
// ---- 粒の素: もくもくした丸みを何段か重ねた、繰り返す立体の表(64^3)。r=大小の丸み g=細かい丸み b=なめらかな揺らぎ
let _v;export function volume(){if(_v)return _v;if(BIN)return _v=BIN.v;const V=new Uint8Array(N*N*N*4),r=rng(7717);
 const worley=(f,sd)=>{const R=rng(sd),C=new Float32Array(f*f*f*3);for(let i=0;i<C.length;i++)C[i]=R();const o=new Float32Array(N*N*N),q=N/f;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=(x+.5)/q,Y=(y+.5)/q,W=(z+.5)/q,a=X|0,b=Y|0,c=W|0;let m=9;const fx=X-a,fy=Y-b,fz=W-c;for(let k=-1;k<2;k++){const w0=((c+k+f)%f)*f,gz=k<0?fz*fz:k>0?(1-fz)*(1-fz):0;if(gz>=m)continue;for(let j=-1;j<2;j++){const gy=gz+(j<0?fy*fy:j>0?(1-fy)*(1-fy):0);if(gy>=m)continue;const v0=(w0+(b+j+f)%f)*f;for(let i=-1;i<2;i++){const u=(v0+(a+i+f)%f)*3,dx=i+C[u]-fx,dy=j+C[u+1]-fy,dz=k+C[u+2]-fz,d=dx*dx+dy*dy+dz*dz;if(d<m)m=d}}}o[(z*N+y)*N+x]=Math.max(0,1-Math.sqrt(m)*.92)}return o};
 const soft=(f,sd)=>{const R=rng(sd),C=new Float32Array(f*f*f);for(let i=0;i<C.length;i++)C[i]=R();const q=N/f,s=t=>t*t*(3-2*t),g=(a,b,c)=>C[((c%f)*f+b%f)*f+a%f],o=new Float32Array(N*N*N);for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=x/q,Y=y/q,W=z/q,a=X|0,b=Y|0,c=W|0,u=s(X-a),v=s(Y-b),w=s(W-c),L=(p,q,t)=>p+(q-p)*t;o[(z*N+y)*N+x]=L(L(L(g(a,b,c),g(a+1,b,c),u),L(g(a,b+1,c),g(a+1,b+1,c),u),v),L(L(g(a,b,c+1),g(a+1,b,c+1),u),L(g(a,b+1,c+1),g(a+1,b+1,c+1),u),v),w)}return o};
 const A=worley(4,11),B=worley(8,12),C=worley(16,13),E=worley(24,15),S=soft(4,21),T=soft(8,22),U=soft(16,23);
 for(let i=0;i<N*N*N;i++){const s=S[i]*.5+T[i]*.33+U[i]*.17,w=A[i]*.56+B[i]*.29+C[i]*.15,f=B[i]*.30+C[i]*.42+E[i]*.28;V[i*4]=255*sat((w-.10)*1.32*(.62+.76*s));V[i*4+1]=255*sat((f-.12)*1.45);V[i*4+2]=255*s;V[i*4+3]=255*sat((C[i]*.55+E[i]*.45-.12)*1.4)}
 return _v=V}
const fr=(p,c)=>{const V=_v||volume(),X=p[0]*N-.5,Y=p[1]*N-.5,W=p[2]*N-.5,a=Math.floor(X),b=Math.floor(Y),d=Math.floor(W),u=X-a,v=Y-b,w=W-d,M=N-1,x0=a&M,x1=a+1&M,y0=(b&M)*N,y1=(b+1&M)*N,z0=(d&M)*N*N,z1=(d+1&M)*N*N,g=i=>V[i*4+c],L=(p,q,t)=>p+(q-p)*t;return L(L(L(g(z0+y0+x0),g(z0+y0+x1),u),L(g(z0+y1+x0),g(z0+y1+x1),u),v),L(L(g(z1+y0+x0),g(z1+y0+x1),u),L(g(z1+y1+x0),g(z1+y1+x1),u),v),w)/255};
// ---- 地図。A=(雲の頂, 傾きの補正, 航路からの左右, 飛行線の高さ) B=(通り道の中心の左右, 上下, 半径, 影の高さ) C=(近くの頂の最大, 広い範囲の最大, ならした頂)
let _m;export function maps(C){if(_m)return _m;if(BIN)return _m=BIN.m;const m=C.main;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<m.N;i++){x0=Math.min(x0,m.x[i]);x1=Math.max(x1,m.x[i]);z0=Math.min(z0,m.z[i]);z1=Math.max(z1,m.z[i])}
 const P=3400;x0-=P;z0-=P;const w=Math.ceil((x1+P-x0)/CELL/8)*8,h=Math.ceil((z1+P-z0)/CELL/8)*8,n=w*h,T=new Float32Array(n),near=new Float32Array(n).fill(1e12),ni=new Int32Array(n).fill(-1),X=i=>x0+(i+.5)*CELL,Zz=j=>z0+(j+.5)*CELL;
 // 航路に最も近い番号(760m以内)。先に粗く塗り、近い所だけ詰める
 {const RR=760,k=Math.ceil(RR/CELL);for(let i=0;i<m.N;i+=8){const cx=(m.x[i]-x0)/CELL-.5,cz=(m.z[i]-z0)/CELL-.5,a=Math.max(0,cx-k|0),b=Math.min(w-1,cx+k|0),e=Math.max(0,cz-k|0),f=Math.min(h-1,cz+k|0);for(let j=e;j<=f;j++){const v=(j-cz)*CELL,vv=v*v;for(let q=a,o=j*w+a;q<=b;q++,o++){const u=(q-cx)*CELL,D=u*u+vv;if(D<near[o]){near[o]=D;ni[o]=i}}}}}
 // 下地: 揺らぎは4升おきに求めてならす。上の雲海(嵐の頂)は、航路の後半とボスの輪の内側に広がる
 const bc=(()=>{const a=at(m,Z.boss),R=24000/(290*Math.PI/180);return[a.x-a.hz*R,a.z+a.hx*R,R]})(),st=[];for(let s=Z.storm+350;s<Z.boss;s+=300){const a=at(m,s);st.push(a.x,a.z)}
 {const q=4,W=w/q+1,H=h/q+1,L=new Float32Array(W*H);for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=X(i*q),z=Zz(j*q),a=n2(x/2300+7,z/2300),b=n2(x/980,z/980+3);let d=1e12;for(let e=0;e<st.length;e+=2){const u=x-st[e],v=z-st[e+1],D=u*u+v*v;if(D<d)d=D}d=Math.min(Math.sqrt(d)-1500,Math.hypot(x-bc[0],z-bc[1])-bc[2]-1500)+a*520+b*200;L[j*W+i]=lerp(SEA+a*70+b*44,DECK+a*66+b*46,1-smooth(-260,330,d))}
  for(let j=0;j<h;j++){const y=j/q|0,v=j/q-y;for(let i=0;i<w;i++){const x=i/q|0,u=i/q-x,o=y*W+x;T[j*w+i]=(L[o]*(1-u)+L[o+1]*u)*(1-v)+(L[o+W]*(1-u)+L[o+W+1]*u)*v}}}
 // 大きな塔: 房を寄せ集めて盛り上げる
 const r=rng(4242),dome=(x,z,R,f)=>{const a=Math.max(0,((x-R-x0)/CELL|0)),b=Math.min(w-1,((x+R-x0)/CELL|0)+1),c=Math.max(0,((z-R-z0)/CELL|0)),d=Math.min(h-1,((z+R-z0)/CELL|0)+1);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const u=X(i)-x,v=Zz(j)-z,q=(u*u+v*v)/(R*R);if(q>=1)continue;const y=f(1-q),o=j*w+i;if(y>T[o])T[o]=y}},lobe=(x,z,R,H,b0)=>dome(x,z,R,q=>b0+H*Math.pow(q,.52));
 for(const[s,l,R,H,c]of TOWERS){const p=place(m,s,l,0),y=at(m,s).y,b0=y<1200?SEA-60:DECK-60;lobe(p[0],p[2],R*.62,y+H-b0,b0);for(let i=0;i<c;i++){const an=i/c*6.283+r()*.9,q=R*(.34+.34*r()),R1=R*(.30+.26*r()),H1=(y+H-b0)*(.34+.52*r());lobe(p[0]+Math.cos(an)*q,p[2]+Math.sin(an)*q,R1,H1,b0)}}
 // 航路のまわり: 床の高さを決め、脇の雲を張り出させ、通り道をくり抜く。道のりごとの値は先に表にする
 const A=new Float32Array(n*4),B=new Float32Array(n*4),tb=j=>{const o=new Float32Array(m.N);for(let i=0;i<m.N;i++)o[i]=key(CLEAR,i*8,j);return o},kl=tb(1),kv=tb(2),kr=tb(3),kf=new Float32Array(m.N);for(let i=0;i<m.N;i++)kf[i]=m.y[i]+key(FLOOR,i*8);
 for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o++){const c=ni[o];let lat=1500,Y=0,cl=0,cv=0,R=-500;if(c>=0){let q=c,bd=1e12;const x=X(i),z=Zz(j);for(let e=Math.max(0,c-9),E=Math.min(m.N-1,c+9);e<=E;e++){const u=x-m.x[e],v=z-m.z[e],D=u*u+v*v;if(D<bd){bd=D;q=e}}const u=x-m.x[q],v=z-m.z[q],al=u*m.hx[q]+v*m.hz[q],L=-u*m.hz[q]+v*m.hx[q],d=Math.abs(L),f=Math.max(-.5,Math.min(.5,al/8)),q2=Math.max(0,Math.min(m.N-1,q+(f<0?-1:1))),t=Math.abs(f),I=F=>F[q]+(F[q2]-F[q])*t;lat=L;Y=I(m.y);if(!((q===0||q===m.N-1)&&Math.abs(al)>16)&&d<720){const e=1-smooth(420,720,d),s=q*8;cl=I(kl);cv=I(kv);R=lerp(-500,I(kr),e);const fl=I(kf)+n2(x/210,z/210)*11;if(s<Z.storm-120)T[o]=lerp(fl,T[o],Math.max(smooth(130,480,d),.86*Math.pow(sat((s-(Z.storm-620))/500),2.2)));else if(s>17000)T[o]=lerp(fl,T[o],smooth(170,600,d))}}
  A[o*4+2]=lat;A[o*4+3]=Y;B[o*4]=cl;B[o*4+1]=cv;B[o*4+2]=R}
 {const r=rng(991);for(const[s0,s1,l,R,H]of BANKS)for(let s=s0;s<=s1;s+=58){const e=Math.min(1,(s-s0+70)/130,(s1-s+70)/130),p=place(m,s,l+(r()-.5)*16),y=at(m,s).y,h=H*(.62+.5*r())*e-8*(1-e),R1=R*(.62+.5*r())*(.7+.3*e);dome(p[0],p[2],R1,k=>y-46+(46+h)*Math.pow(k,.55))}}
 // 影の高さ: 太陽へ向かって最も高い雲が落とす影の上端。一方向へ1回なめるだけで求まる
 const S=new Float32Array(n),sx=SUN[0],sz=SUN[2],hl=Math.hypot(sx,sz),ax=Math.abs(sx)>Math.abs(sz),st1=CELL*hl/Math.abs(ax?sx:sz),dr=st1*TANE,sl=(ax?sz/Math.abs(sx):sx/Math.abs(sz)),W1=ax?w:h,W2=ax?h:w,dir=(ax?sx:sz)>0?-1:1,id=(a,b)=>ax?b*w+a:a*w+b;
 for(let q=0,a=dir<0?W1-1:0;q<W1;q++,a+=dir)for(let b=0;b<W2;b++){const o=id(a,b);if(q===0){S[o]=0;continue}const p=a-dir,f=Math.max(0,Math.min(W2-1.001,b+sl)),i=f|0,t=f-i,g=F=>F[id(p,i)]*(1-t)+F[id(p,i+1)]*t;S[o]=Math.max(g(T)+26,g(S))-dr}
 // 傾きの補正(急な斜面で高さの差を距離に直す)
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=j*w+i,a=T[j*w+Math.max(0,i-1)],b=T[j*w+Math.min(w-1,i+1)],c=T[Math.max(0,j-1)*w+i],d=T[Math.min(h-1,j+1)*w+i],gx=(b-a)/64,gz=(d-c)/64;A[o*4]=T[o];A[o*4+1]=Math.max(.20,1/Math.sqrt(1+gx*gx+gz*gz));B[o*4+3]=S[o]}
 // 近くの最大。空の広い所で大きく進むため
 const K=8,cw=w/K,ch=h/K,M=new Float32Array(cw*ch),G=new Float32Array(cw*ch*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j/K|0)*cw+(i/K|0);if(T[j*w+i]>M[o])M[o]=T[j*w+i]}
 const mx=(r)=>{const o=new Float32Array(cw*ch);for(let j=0;j<ch;j++)for(let i=0;i<cw;i++){let v=0;for(let b=Math.max(0,j-r);b<=Math.min(ch-1,j+r);b++)for(let a=Math.max(0,i-r);a<=Math.min(cw-1,i+r);a++)v=Math.max(v,M[b*cw+a]);o[j*cw+i]=v}return o},m1=mx(2),m2=mx(6);for(let i=0;i<cw*ch;i++){G[i*4]=m1[i];G[i*4+1]=m2[i];G[i*4+2]=M[i]}
 return _m={w,h,x0,z0,cw,ch,A,B,G}}
// ---- 同じ式の2つの書き方。JS(判定) と WGSL(絵)。数字は下の1組だけ
const Q={h0:84,h1:1.5,h2:190,a0:26,a1:150,b0:60,b1:74,c0:36,c1:38,e0:60,e1:380},n=x=>{const s=String(+(+x).toFixed(8));return/[.e]/.test(s)?s:s+'.'};
const bil=(F,M,x,z,c)=>{let u=(x-M.x0)/CELL-.5,v=(z-M.z0)/CELL-.5;u=Math.max(0,Math.min(M.w-1.001,u));v=Math.max(0,Math.min(M.h-1.001,v));const i=u|0,j=v|0,a=u-i,b=v-j,o=(j*M.w+i)*4+c,d=M.w*4;return(F[o]*(1-a)+F[o+4]*a)*(1-b)+(F[o+d]*(1-a)+F[o+d+4]*a)*b};
export function cd(C,p){const M=maps(C),[x,y,z]=p,g=(F,c)=>bil(F,M,x,z,c),lat=g(M.A,2),v=y-g(M.A,3),rc=g(M.B,2),carve=rc-Math.hypot(lat-g(M.B,0),v-g(M.B,1)),k=Math.max(smooth(Q.e0,Q.e1,Math.abs(lat)),smooth(Q.e0,Q.e1,v)),s=q=>[x/q,y*1.2/q,z/q];
 const w1=fr(s(P1),0)-MEAN;let m=(y-g(M.A,0))*g(M.A,1)-w1*lerp(Q.a0,Q.a1,k),d=Math.max(m,carve-w1*clamp((rc-Q.h0)*Q.h1,0,Q.h2));if(d>90)return d-40;d-=(fr(s(P2),0)-MEAN)*lerp(Q.b0,Q.b1,k);return d-(fr(s(P3),0)-MEAN)*lerp(Q.c0,Q.c1,k)}
// 雲の濃さ 0..1。0より大きければ雲の中
export const dens=(C,p)=>sat(-cd(C,p)/16);
export const CLOUD=C=>{const M=maps(C);return`
const MO=vec2f(${n(M.x0)},${n(M.z0)});const MI=vec2f(${n(1/(M.w*CELL))},${n(1/(M.h*CELL))});const CTOP=${n(TOP)};
fn cv3(p:vec3f,q:f32,l:f32)->f32{return textureSampleLevel(tC3,sR,vec3f(p.x,p.y*1.2,p.z)/q,l).r-${n(MEAN)};}
// 正=空 負=雲(深さm)。l=遠さによる粗さ(0=判定と同じ式)
// a,b=その場所の地図の値(1度読んだ値を、真上や近くの点で使い回す)
fn cdm(p:vec3f,l:f32,a:vec4f,b:vec4f)->f32{let v=p.y-a.w;let ca=b.z-length(vec2f(a.z-b.x,v-b.y));let k=max(smoothstep(${n(Q.e0)},${n(Q.e1)},abs(a.z)),smoothstep(${n(Q.e0)},${n(Q.e1)},v));
 let w1=cv3(p,${n(P1)},max(l-3.99,0.));var d=max((p.y-a.x)*a.y-w1*mix(${n(Q.a0)},${n(Q.a1)},k),ca-w1*clamp((b.z-${n(Q.h0)})*${n(Q.h1)},0.,${n(Q.h2)}));if(d>90.){return d-40.;}d-=cv3(p,${n(P2)},max(l-2.,0.))*mix(${n(Q.b0)},${n(Q.b1)},k);if(l<4.6){d-=cv3(p,${n(P3)},l)*mix(${n(Q.c0)},${n(Q.c1)},k)*(1-smoothstep(3.4,4.6,l));}return d;}
fn cd(p:vec3f,l:f32)->f32{let uv=(p.xz-MO)*MI;return cdm(p,l,textureSampleLevel(tCA,sC,uv,0.),textureSampleLevel(tCB,sC,uv,0.));}
`};

const sign=()=>{const s=volume.toString()+maps.toString()+JSON.stringify([SUN,SEA,DECK,FLOOR,CLEAR,BANKS,TOWERS,Z,SEG,CELL,N]);let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0};
const U16=[10,1e4,10,10,10,10,10,10];
export function pack(C){const v=volume(),m=maps(C),n=m.w*m.h,H=new Float64Array([sign(),m.w,m.h,m.x0,m.z0,m.cw,m.ch,0]),q=new Int16Array(n*8),c=(x,k)=>Math.max(-32767,Math.min(32767,Math.round(x*U16[k])));for(let i=0;i<n;i++)for(let k=0;k<4;k++){q[i*8+k]=c(m.A[i*4+k],k);q[i*8+4+k]=c(m.B[i*4+k],4+k)}return[H,q,m.G,v].map(a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength))}
try{const b=await read(),H=new Float64Array(b,0,8);if(H[0]===sign()){const[,w,h,x0,z0,cw,ch]=H,n=w*h,q=new Int16Array(b,64,n*8),A=new Float32Array(n*4),B=new Float32Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<4;k++){A[i*4+k]=q[i*8+k]/U16[k];B[i*4+k]=q[i*8+4+k]/U16[4+k]}const o=64+n*16;BIN={v:new Uint8Array(b.slice(o+cw*ch*16)),m:{w,h,x0,z0,cw,ch,A,B,G:new Float32Array(b.slice(o,o+cw*ch*16))}}}}catch{}
export const baked=()=>!!BIN;
