// 密林の草木の形と置き場所(描画から独立)。葉は1枚ずつ先のとがった本当の形を持ち、枝のかたまりごとに1つのメッシュにする
// 葉には順位が付いていて、遠い時は下位から間引き、残りを大きくする。段の切り替わりが見えない
import{rng,add,sub,mul,mad,dot,cross,norm,len,lerp,sat,smooth,clamp,qaxis,qmul,qrot,qlook}from'../../math.js';import{at,place}from'../track.js';import{Z0,HOL,FALL,HOLES,ARCH,ARENA,rad,taper,plateau,lipK,LIPW}from'./plan.js';import{n2}from'../../noise.js';
export const PAD=0,WHORL=1,PINN=2,BIG=3,FERN=4,VINE=5,COTTON=6,REED=7,FUNGI=8,NT=9;
// 色の組: 0濃い緑 1中くらい 2若葉 3青みの緑 4乾いた蔓 5綿毛 6葦と穂 7赤みの若葉 8羊歯 9枯れ葉
const UP=[0,1,0];
class Leaves{constructor(){this.L=[]}
 // a=付け根 d=伸びる向き n=表の向き l=長さ w=半幅 dr=垂れ ao=奥まり hue=色のずれ(0は小枝) keep=間引かない segs=長さ方向の段
 leaf(a,d,n,l,w,dr=.3,ao=1,hue=.5,segs=2,keep=0,pf=null){n=norm(sub(n,mul(d,dot(n,d))));const b=cross(d,n),T=segs===1?[.42]:segs===2?[.30,.66]:Array.from({length:segs},(_,i)=>(i+.75)/(segs+.55)),P=pf||(t=>segs===1?1:Math.pow(Math.sin(Math.PI*Math.pow(t,.80)),.85)),V=[],pt=(t,x,k)=>{const o=add(add(mul(d,l*t),mul(n,-dr*l*t*t+Math.abs(x)*w*k*.26)),mul(b,x*w*k)),N=norm(add(add(n,mul(d,2*dr*t)),mul(b,-x*.42)));V.push([o,N,x,t])};
  pt(0,0,0);for(const t of T){const k=P(t);pt(t,-1,k);pt(t,1,k)}pt(1,0,0);const I=[0,1,2];for(let i=0;i<T.length-1;i++){const q=1+i*2;I.push(q,q+2,q+3,q,q+3,q+1)}const q=1+(T.length-1)*2;I.push(q,q+2,q+1);this.L.push({a,V,I,ao,hue,keep});return this}
 twig(a,b,r,hue=0){const d=sub(b,a),l=len(d),u=norm(d),n=Math.abs(u[1])>.8?[1,0,0]:UP;this.leaf(a,u,n,l,r,0,.8,hue,1,1,()=>1);const s=cross(u,norm(sub(n,mul(u,dot(n,u)))));this.leaf(a,u,s,l,r,0,.8,hue,1,1,()=>1)}
 // 書き出し: 付け根 snorm16x4(xyz/2, 順位) ずれ snorm16x4(xyz/2, 種) 向き snorm8x4(xyz, 横位置) uv unorm8x4(縦位置, 奥まり, 色, 小枝か)
 out(sd){const r=rng(sd),L=this.L;for(const e of L)e.k=e.keep?-1:r();L.sort((a,b)=>a.k-b.k);let nv=0,ni=0;for(const e of L){nv+=e.V.length;ni+=e.I.length}const B=new ArrayBuffer(nv*24),s=new Int16Array(B),c=new Int8Array(B),u=new Uint8Array(B),X=new Uint32Array(ni),q=v=>Math.round(clamp(v,-1,1)*32767);let v=0,o=0;const K=L.filter(e=>e.k<0).length,M=L.length-K,cut=[];L.forEach((e,j)=>{const rk=e.k<0?0:(j-K+.5)/M,z=r();for(const[p,n,x,t]of e.V){const h=v*12,b=v*24;for(let i=0;i<3;i++){s[h+i]=q(e.a[i]/2);s[h+4+i]=q(p[i]/2);c[b+16+i]=Math.round(n[i]*127)}s[h+3]=q(rk);s[h+7]=q(z);c[b+19]=Math.round(x*127);u[b+20]=Math.round(t*255);u[b+21]=Math.round(sat(e.ao)*255);u[b+22]=Math.round(sat(e.hue)*255);u[b+23]=e.k<0?255:0;v++}const b0=v-e.V.length;for(const i of e.I)X[o++]=b0+i;cut.push(o)});
  // keep の割合 → 索引の数
  const n=f=>cut[Math.min(cut.length-1,K+Math.ceil(M*f)-1)]||cut[Math.max(0,K-1)]||0;return{v:new Uint8Array(B),i:X,nv,ni,count:n,leaves:M,wood:cut[K-1]||0/* 小枝の索引の数。遠くでは描かない */}}}
export function clumps(){const O=[],J=(r,k)=>[(r()-.5)*k,(r()-.5)*k,(r()-.5)*k];
 {// 平たい枝先: 芯の枝から左右へ小枝、葉は互い違い
  const M=new Leaves(),r=rng(11);M.twig([0,-.10,-.95],[0,.06,.85],.022);for(let i=0;i<20;i++){const e=i%2?1:-1,t=i/19,z=lerp(-.62,.80,t),y=-.05+.10*t+.10*(r()-.5),L=lerp(.86,.34,Math.pow(t,1.3))*(.8+.4*r()),yaw=lerp(1.25,.55,t)+.2*(r()-.5),d=norm([Math.sin(yaw)*e,.12+.25*(r()-.4),Math.cos(yaw)]),a=[0,y,z],b=add(mad(a,d,L),[0,-.16*L*L,0]);M.twig(a,b,.010);const n=Math.round(4+L*7);for(let j=0;j<n;j++){const u=(j+.7)/n,s=j%2?1:-1,p=add(mad(a,d,L*u),[0,-.16*L*L*u*u,0]),sd=cross(d,UP),q=j===n-1?d:norm(add(mul(d,.62),mul(sd,s*.85)));const D=norm(add(add(q,[0,-.12-.25*r(),0]),J(r,.35)));M.leaf(p,D,norm(add(UP,J(r,.75))),.155+.075*r(),.036+.016*r(),.18+.35*r(),lerp(.55,1,u)*lerp(.75,1,sat(.5+p[1]*2)),.25+.75*r())}}
  O.push(M.out(5))}
 {// 輪生: 枝先に細長い葉が輪になって付く
  const M=new Leaves(),r=rng(12);for(let i=0;i<15;i++){const u=(i+.5)/15,a=i*2.399,q=Math.sqrt(u)*.80,c=[Math.cos(a)*q,.42*(1-u*u)-.10+.14*(r()-.5),Math.sin(a)*q],o=norm(add([c[0]*.8,.75,c[2]*.8],J(r,.4)));M.twig([c[0]*.25,-.35,c[2]*.25],c,.013);const x=norm(cross(o,[.3,.2,1])),y=cross(o,x),n=9;for(let j=0;j<n;j++){const b=j/n*6.283+r()*.4,d=norm(add(add(mul(x,Math.cos(b)),mul(y,Math.sin(b))),mul(o,.18+.45*(j%2)+.15*r())));M.leaf(c,d,o,.27+.10*r(),.042+.014*r(),.30+.30*r(),.62+.38*sat(c[1]*1.6+.4),.3+.7*r())}}
  O.push(M.out(6))}
 {// 羽のような複葉: 軸の左右に小さな葉
  const M=new Leaves(),r=rng(13);for(let i=0;i<17;i++){const a=i*2.399,el=lerp(.95,-.05,i/16)+.2*(r()-.5),d=norm([Math.cos(a)*Math.cos(el),Math.sin(el)*.9+.1,Math.sin(a)*Math.cos(el)]),L=.78+.30*r(),s=norm(cross(d,UP)),n0=norm(cross(s,d)),dr=.42+.2*r(),pt=t=>add(mul(d,L*t),mul(n0,-dr*L*t*t));M.twig(pt(0),pt(.55),.008);M.twig(pt(.55),pt(1),.006);for(let j=0;j<10;j++){const t=.16+.84*j/9,p=pt(t),q=norm(sub(pt(Math.min(1.02,t+.06)),pt(t-.06))),w=(.17-.07*t)*(j<2?.8:1);for(const e of[-1,1])M.leaf(p,norm(add(add(mul(s,e),mul(q,.55)),[0,-.10,0])),norm(add(n0,J(r,.35))),w*(.9+.3*r()),w*.21,.25,lerp(.5,1,t),.35+.6*r(),1)}}
  O.push(M.out(7))}
 {// 大きな葉: 里芋・芭蕉の仲間。株元から弓なりに広がる
  const M=new Leaves(),r=rng(14);for(let i=0;i<13;i++){const a=i*2.399+r()*.3,k=i/12,el=lerp(1.25,.25,k),st=lerp(.55,.30,k),d=norm([Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)]),p=mad([0,-.30,0],d,st);M.twig([0,-.30,0],p,.016);const o=norm([Math.cos(a),lerp(.55,-.25,k)+.2*r(),Math.sin(a)]);M.leaf(p,o,norm(add(UP,mul([Math.cos(a),0,Math.sin(a)],.25))),.62+.30*r(),.15+.07*r(),.42+.25*r(),.6+.4*(1-k),.3+.7*r(),5,0,t=>Math.pow(Math.sin(Math.PI*Math.pow(sat(t),.62)),.72)*(1+.07*Math.sin(t*34)))}
  O.push(M.out(8))}
 {// 羊歯
  const M=new Leaves(),r=rng(15);for(let i=0;i<12;i++){const a=i*2.399,L=.85+.35*r(),el=.75+.35*r(),dr=.85+.25*r(),h=[Math.cos(a),0,Math.sin(a)],pt=t=>[h[0]*L*Math.cos(el)*t*(1+.25*t),-.22+L*Math.sin(el)*t-dr*.62*t*t*L,h[2]*L*Math.cos(el)*t*(1+.25*t)],s=[-h[2],0,h[0]];for(let j=0;j<3;j++)M.twig(pt(j/3),pt((j+1)/3),.008,.1);for(let j=0;j<13;j++){const t=.12+.88*j/12,p=pt(t),q=norm(sub(pt(t+.04),pt(t-.04))),n0=norm(cross(s,q)),w=.27*Math.sin(Math.PI*Math.pow(1-t*.94,.72))+.02;for(const e of[-1,1])M.leaf(p,norm(add(mul(s,e),mul(q,.45))),n0[1]<0?mul(n0,-1):n0,w,w*.17+.006,.30,lerp(.45,1,t),.3+.6*r(),1)}}
  O.push(M.out(9))}
 {// 垂れる蔓の1節ぶん(長さ1): 綱と、下向きに重なる乾いた葉
  const M=new Leaves(),r=rng(16),ax=y=>[.035*Math.sin(y*6.2832),y,.035*Math.cos(y*6.2832)-.035];for(let j=0;j<4;j++){M.twig(ax(-j/4),ax(-(j+1)/4),.030);}for(let i=0;i<54;i++){const y=-(i+r())/54,a=i*2.399+r(),h=[Math.cos(a),0,Math.sin(a)],p=mad(ax(y),h,.02+.05*r()),d=norm(add(mul(h,.55+.5*r()),[0,-.75-.4*r(),0]));M.leaf(p,d,norm(add(h,[0,.55,0])),.13+.10*r(),.030+.016*r(),.10+.45*r(),.55+.45*r(),.2+.8*r())}
  O.push(M.out(10))}
 {// 綿毛の房: いくつかの丸い綿が寄り、扇形の毛の束が四方へふくらむ。毛の1本ずつは描く側で切り抜く(leaf.js fsC)
  const M=new Leaves(),r=rng(17),fan=t=>.30+.95*Math.pow(t,.8),B=[[0,0,0,.62],[.40,.16,.10,.44],[-.34,.24,.20,.46],[.06,-.34,.30,.44],[-.10,.20,-.42,.46],[.24,-.26,-.30,.40]];
  for(const[x,y,z,q]of B){const n=Math.round(20+q*34);for(let i=0;i<n;i++){const v=1-2*(i+.5)/n,h=Math.sqrt(1-v*v),a=i*2.399,d=norm(add([Math.cos(a)*h,v,Math.sin(a)*h],J(r,.35))),c=[x,y,z],o=norm(add(d,mul(c,.9)));M.leaf(mad(c,d,q*.10),d,norm(add(cross(d,[.3,.9,.1]),J(r,1.2))),q*(.82+.36*r()),q*.30*(.8+.4*r()),.10*(r()-.5),lerp(.5,1,sat(.5+dot(o,d)*.6))*(.75+.25*r()),r(),2,0,fan)}}
  O.push(M.out(11))}
 {// 葦と綿の穂
  const M=new Leaves(),r=rng(18);for(let i=0;i<50;i++){const a=r()*6.283,q=Math.sqrt(r())*.62,b=[Math.cos(a)*q,-.45,Math.sin(a)*q],h=norm([Math.cos(a)*.35+(r()-.5)*.3,1,Math.sin(a)*.35+(r()-.5)*.3]),L=.75+.55*r();M.leaf(b,h,norm([Math.cos(a),.2,Math.sin(a)]),L,.012+.010*r(),.25+.45*r(),.7+.3*r(),.05+.60*r(),3);if(i%5===0){const t=add(b,mul(h,L*.98));M.twig(b,t,.006,.2);for(let j=0;j<4;j++)M.leaf(t,norm(add(h,J(r,.7))),norm(J(r,1)),.18+.10*r(),.028,.35,.95,.86+.14*r(),1)}}
  O.push(M.out(19))}
 {// 棚のように重なるきのこ。+Z が幹から外へ向く
  const M=new Leaves(),r=rng(19),pf=t=>Math.pow(Math.max(0,1-t*t),.42);for(let i=0;i<9;i++){const u=i/8,y=(u-.5)*1.5+.10*(r()-.5),x=(r()-.5)*(.85-.5*Math.abs(u-.5)),L=(.40+.42*r())*(1-.35*Math.abs(u-.4)),d=norm([(r()-.5)*.5+x*.5,.05+.10*r(),1]);M.leaf([x,y,-.12],d,UP,L,L*(.62+.2*r()),-.10-.10*r(),lerp(.55,1,u),r(),6,1+(i<1),pf);M.leaf([x,y-.045,-.12],d,UP,L*.96,L*.60,-.12,.5,.5+.5*r(),4,0,pf)}
  O.push(M.out(20))}
 return O}
// 空いた所から壁へ向けて探る。cast=当たった面の点(なければ null) nrm=面の向き
export const probe=F=>{const col=F.newCol(),den=p=>F.density(p[0],p[1],p[2],F.column(p[0],p[2],col)),cast=(p,d,mx)=>{let a=0;for(let t=6;t<mx;t+=6){if(den(mad(p,d,t))<0){let lo=a,hi=t;for(let i=0;i<4;i++){const h=(lo+hi)/2;if(den(mad(p,d,h))<0)hi=h;else lo=h}return mad(p,d,lo)}a=t}return null};return{den,cast,nrm:p=>norm([0,1,2].map(j=>{const a=p.slice(),b=p.slice();a[j]+=2;b[j]-=2;return den(a)-den(b)}))}};
// ---- 木の骨組み。幹と太枝の面(基準の太さ・高さで作り、木ごとに伸縮)と、葉のかたまりの置き場所
// 頂点: 位置3f 向き+奥まり snorm8x4 uv2f(まわりm, 長さm)
export class Tube{constructor(){this.f=[];this.i=[]}
 get n(){return this.f.length/9}
 // P=点 Rf(j,a)=半径 seg=周 u0=模様のずれ
 add(P,Rf,seg,ao=()=>1,u0=0){const b0=this.n,J=P.length,rm=Rf(J>>1,.3),nt=Math.max(1,Math.round(6.28318*rm/13)),tw=6.28318*rm/nt;let x=null,L=0;for(let j=0;j<J;j++){const t=norm(sub(P[Math.min(J-1,j+1)],P[Math.max(0,j-1)]));x=x?norm(sub(x,mul(t,dot(x,t)))):norm(cross(t,Math.abs(t[2])>.9?[1,0,0]:[0,0,1]));const y=cross(t,x);if(j)L+=len(sub(P[j],P[j-1]));for(let i=0;i<=seg;i++){const a=i/seg*6.28318,c=Math.cos(a),s=Math.sin(a),r=Rf(j,a),e=.02,dr=(Rf(j,a+e)-Rf(j,a-e))/(2*e),o=add(mul(x,c),mul(y,s)),tg=add(mul(x,-s),mul(y,c)),dl=j<J-1?(Rf(j+1,a)-r)/(len(sub(P[j+1],P[j]))||1):0,n=norm(add(add(mul(o,r),mul(tg,-dr)),mul(t,-dl*r))),p=add(P[j],mul(o,r));this.f.push(p[0],p[1],p[2],n[0],n[1],n[2],ao(j,a,r,p,P[j]),i/seg*nt,L/tw+u0)}}
  for(let j=0;j<J-1;j++)for(let i=0;i<seg;i++){const a=b0+j*(seg+1)+i;this.i.push(a,a+1,a+seg+1,a+1,a+seg+2,a+seg+1)}return this}
 out(){const n=this.n,B=new ArrayBuffer(n*24),f=new Float32Array(B),c=new Int8Array(B),F=this.f;for(let k=0;k<n;k++){const o=k*9;f[k*6]=F[o];f[k*6+1]=F[o+1];f[k*6+2]=F[o+2];for(let i=0;i<3;i++)c[k*24+12+i]=F[o+3+i]*127;c[k*24+15]=sat(F[o+6])*127;f[k*6+4]=F[o+7];f[k*6+5]=F[o+8]}return{v:new Uint8Array(B),i:new Uint32Array(this.i),nv:n,ni:this.i.length}}}
const spl=(A,B,C,t)=>add(add(mul(A,(1-t)*(1-t)),mul(B,2*t*(1-t))),mul(C,t*t));
export const NOM=[{r:24,h:300},{r:2.6,h:62},{r:10,h:150},{r:22,h:270}];
// 種類kの木。返り値 {lod:[面×3], C:[葉のかたまり {p,d,s,t,ao}], tw:[蔓の下がる所]}
export function species(k,v){const r=rng(100+k*17+v*5),{r:R,h:H}=NOM[k],C=[],hang=[],fins=5+v%3,ph=r()*6,tilt=[(r()-.5)*.08,(r()-.5)*.08],ax=y=>{const u=y/H,b=smooth(.35,1,u);return[H*b*tilt[0]+Math.sin(u*5+ph)*R*.10*b,y,H*b*tilt[1]+Math.cos(u*4.2+ph)*R*.10*b]};
 const rr=(y,a)=>{const e=Math.exp(-Math.max(0,y)/(R*1.05)),base=R*taper(y/H);if(k===1)return base*(1+.8*e);const f=Math.pow(Math.abs(Math.cos(a*fins/2+ph+.35*Math.sin(a*2+ph))),1.7),fl=.045*Math.cos(a*fins*2+ph*2+y*.018)+.030*Math.cos(a*fins*3+y*.031+ph);return base*(.90+fl)+R*1.15*e*lerp(.22,1.05,f)};
 const topY=k===3?H*.82:H*(k===2?.90:.93),limbs=[];
 const N=k===0?13:k===1?6:k===2?7:6;for(let i=0;i<N;i++){const um=k===0&&i>6,u=k===0?(um?.62+.38*(i-6.5)/6:.62*(i+.5)/7):(i+.5)/N,y=H*(k===0?(um?lerp(.80,.90,(i-7)/5):lerp(.36,.76,u/.62)):k===1?lerp(.34,.90,u):k===2?lerp([.66,.40,.55][v],.90,u):lerp(.34,.78,u)),a=i*2.399+ph+(r()-.5)*.5,L=(k===0?(um?62:lerp(74,50,u/.62)):k===1?lerp(17,9,u):k===2?lerp([50,40,58][v],[34,20,22][v],u):lerp(48,26,u))*(.8+.4*r()),up=k===2?[.55,.34,.78][v]:um?.62+.3*r():lerp(.15,.6,u),A=ax(y),d=[Math.cos(a),0,Math.sin(a)],B=add(mad(A,d,L*.52),[0,L*(up*.75),0]),E=add(mad(A,d,L),[0,L*(up*.62+(r()-.5)*.25),0]),r0=k===0?R*(um?.20:.25)*(1-u*.25):rr(y,0)*(k===1?.42:.34)*(1-u*.25);limbs.push({A,B,E,r0,L,a,u});
  const pad=(p,dir,s,ao)=>C.push({p,d:norm(dir),s,t:0,ao,sd:r()});
  if(k===3){if(i%2)hang.push(spl(A,B,E,.7));continue}
  const S=k===0?(um?23:17):k===1?8.2:15,q=k===1?1:3;pad(E,add(d,[0,.25,0]),S*(.95+.3*r()),1);pad(add(spl(A,B,E,.72),[0,S*.35,0]),add(d,[0,.7,0]),S*(.8+.25*r()),.75);hang.push(spl(A,B,E,.55),spl(A,B,E,.9));
  for(let j=0;j<q;j++){const e=j%2?1:-1,t=.42+.22*j,p=spl(A,B,E,t),b=a+e*(.75+.35*r()),dl=[Math.cos(b),.30+.3*r(),Math.sin(b)],l=L*(.42-.06*j),Q=mad(p,norm(dl),l);limbs.push({A:p,B:add(mul(add(p,Q),.5),[0,l*.10,0]),E:Q,r0:r0*.42,L:l,a:b,sub:1});pad(Q,dl,S*(.8+.35*r()),.92);if(k!==1)pad(add(mad(p,norm(dl),l*.6),[0,S*.30,0]),add(dl,[0,.8,0]),S*(.65+.3*r()),.62)}}
 // 梢
 if(k!==3){const T=ax(topY);for(let j=0;j<(k===0?11:k===1?3:5);j++){const a=j*2.399,q=(k===1?.05:k===0?.035*Math.sqrt(j):.075)*H*(j?1:0);C.push({p:add(T,[Math.cos(a)*q,H*(k===1?.05:k===0?.05:.03)*(1-j*(k===0?.09:.15))+4,Math.sin(a)*q]),d:norm([Math.cos(a)*.5,1,Math.sin(a)*.5]),s:(k===0?24:k===1?8.5:15)*(.85+.3*r()),t:0,ao:1,sd:r()})}}
 const lod=[0,1,2].map(l=>{const M=new Tube(),seg=k===1?[9,6,4][l]:[56,24,10][l],ys=[];if(k===1)for(const u of l<2?[-.03,.02,.10,.25,.45,.70,.93]:[-.03,.1,.5,.93])ys.push(u*H);else{const b=l===0?[-8,-2,4,9,15,22,30,40,52,66,84,104,126,150,176,204,232,258,280]:l===1?[-8,3,12,24,42,70,110,160,215,265]:[-8,10,34,90,180,270];for(const y of b)if(y<topY)ys.push(y);ys.push(topY)}
  const P=ys.map(ax);M.add(P,(j,a)=>{const y=ys[Math.min(j,ys.length-1)];return rr(y,a)*(j>=ys.length-1?(k===3?.62+.3*Math.sin(a*3+ph):.45):1)},seg,(j,a,q)=>k===1?.9:.45+.55*smooth(.75,1.35,q/(R*(1-.3*sat(ys[j]/H))*(.9+1.15*Math.exp(-Math.max(0,ys[j])/(R*1.05))*.55))),0);
  for(const b of limbs){if(l===2&&b.sub)continue;const J=b.sub?[4,2,1][l]:[8,4,2][l],Q=[];for(let j=0;j<=J;j++)Q.push(spl(b.A,b.B,b.E,j/J));M.add(Q,j=>Math.max(.12*(k===1?.5:1),b.r0*Math.pow(1-j/J*.9,.8)*(j===0&&!b.sub?1.55:1)),(b.sub?[6,4,3]:[10,6,3])[l],()=>.85,b.a*30)}
  return M.out()});C.sort((a,b)=>a.sd*7.31%1-b.sd*7.31%1);return{lod,C,hang,rr,ax,topY,limbs}}
// ---- 世界への配置。inst=[p3,s,q4,(色の組+種),燃える節の番号(-1),揺れの柔らかさ,奥まり] を種類ごと・まとまりごとに並べる
export const IF=12;
const qy=(up,a)=>{const u=norm(up),b=Math.abs(u[1])>.999?[Math.sin(a),0,Math.cos(a)]:norm(sub([Math.sin(a),0,Math.cos(a)],mul(u,dot(u,[Math.sin(a),0,Math.cos(a)]))));return qlook(b,0,u)};
export function plant(C,F,N){const T=F.trees,m=C.main,R=rng(777),B=[],G=[],trunks=[],hang=[],o={};let cur=null;
 // まとまりを始める・置く・閉じる
 const open=(ty,far)=>{cur={ty,far,A:[]}},put=(p,s,q,pal,node,st,ao)=>{cur.A.push(p[0],p[1],p[2],s,q[0],q[1],q[2],q[3],pal+R()*.98,node,st,ao)},close=()=>{const A=cur.A,n=A.length/IF;if(!n)return;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let sm=0;for(let i=0;i<n;i++){const s=A[i*IF+3];sm=Math.max(sm,s);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],A[i*IF+j]-s*1.2);hi[j]=Math.max(hi[j],A[i*IF+j]+s*1.2)}}cur.lo=lo;cur.hi=hi;cur.c=lo.map((v,j)=>(v+hi[j])/2);cur.R=len(sub(hi,lo))/2;cur.s=sm;cur.n=n;G.push(cur)};
 const SP=[0,1,2,3].map(k=>Array.from({length:k===0?4:k===3?2:3},(_,v)=>species(k,v)));
 // 木
 for(const t of T){const v=(t.seed/13|0)%SP[t.k].length,S=SP[t.k][v],nm=NOM[t.k],kx=t.r/nm.r,ky=t.h/nm.h,ca=Math.cos(t.a),sa=Math.sin(t.a),W=p=>[t.x+(p[0]*ca+p[2]*sa)*kx,t.y+p[1]*ky,t.z+(-p[0]*sa+p[2]*ca)*kx],Dv=d=>norm([d[0]*ca+d[2]*sa,d[1],-d[0]*sa+d[2]*ca]);trunks.push({t,k:t.k,v,kx,ky});
  const nearD=Math.abs(t.lat)<420&&t.s>1&&t.s<C.L-2||t.s>=C.L-2;
  if(t.k!==3){const ty=t.k===1?[WHORL,PINN,PAD][t.seed%3]:t.k===2?[PINN,PAD,PINN,WHORL][(t.seed/7|0)%4]:[PAD,WHORL,PAD,PINN][(t.seed/7|0)%4],pal=t.k===1?[1,2,3][(t.seed/3|0)%3]:t.k===2?[2,1,2,0,3][(t.seed/11|0)%5]:[0,1,3,0][(t.seed/11|0)%4],sk=t.k===1?ky:lerp(kx,ky,.5);
   open(ty,4200);const far=!nearD;for(const c of S.C){if(far&&c.sd<.45)continue;const p=W(c.p),d=Dv(c.d),s=c.s*sk*(far?1.36:1),u=norm(add(mul(d,.62),[0,.85,0])),q=qy(u,Math.atan2(d[0],d[2]));put(p,s,q,c.sd<.08&&t.k!==1?7:pal,-1,.55+.45*c.ao,c.ao)}cur.th=1;close()}
  if(!nearD)continue;const toP=t.s<C.L-2?(()=>{const a=at(m,t.s),l=t.lat;return norm([a.hz*l,0,-a.hx*l])})():norm([C.AC[0]-t.x,0,C.AC[2]-t.z]);
  if(t.k===0||t.k===3){// 着生した草・羊歯・垂れる蔓。通り道の側と、飛ぶ高さに多い
   const L={[FERN]:[],[BIG]:[],[VINE]:[],[PAD]:[]},n=t.k===3?9:20;for(let i=0;i<n;i++){const b=Math.atan2(toP[2],toP[0])+(R()+R()-1)*2.0,y=lerp(6,170,Math.pow(R(),.85)),h=[Math.cos(b),0,Math.sin(b)],loc=[(h[0]*ca-h[2]*sa),0,(h[0]*sa+h[2]*ca)],ra=S.rr(y/ky,Math.atan2(-loc[0]*0+loc[2],loc[0]))*kx*.93,p=[t.x+h[0]*ra,t.y+y,t.z+h[2]*ra],k=R();const ty=k<.42?FERN:k<.70?BIG:PAD,s=ty===FERN?4.5+R()*4:ty===BIG?4+R()*4.5:4.5+R()*3.5;L[ty].push([p,s,qy(norm(add(mul(h,.95),[0,.62,0])),R()*6.28),ty===FERN?8:ty===BIG?(R()<.5?1:3):2,.5,.85]);
    if(R()<.55){const q=1+(R()*3|0),sv=5+R()*3;for(let j=0;j<q;j++)L[VINE].push([add(add(p,mul(h,1.5)),[0,-j*sv*.94,0]),sv,qaxis([0,1,0],R()*6.28),t.k===3?9:1,.8,.8])}}
   for(const hp of S.hang)if(R()<(t.k===3?.9:.6)){const p=W(hp),q=2+(R()*(t.k===3?4:6)|0),sv=7+R()*4;for(let j=0;j<q;j++)L[VINE].push([add(p,[0,-j*sv*.94,0]),sv,qaxis([0,1,0],R()*6.28),t.k===3?9:R()<.5?1:3,1,.8]);hang.push([p,q*sv])}
   for(const k in L){if(!L[k].length)continue;open(+k,900);for(const a of L[k])put(a[0],a[1],a[2],a[3],-1,a[4],a[5]);close()}}}
 // 地面の草木。64mの升ごと
 const cell=new Map(),gp=(x,z,ty,far,...a)=>{const k=(Math.floor(x/72)*4096+Math.floor(z/72))*16+ty;let e=cell.get(k);if(!e)cell.set(k,e={ty,far,L:[]});e.L.push(a)};
 const ground=(s0,s1,st,w,f)=>{for(let s=s0;s<s1;s+=st)for(let l=-w;l<=w;l+=st){const S=s+(R()-.5)*st*1.1,Lt=l+(R()-.5)*st*1.1,a=at(m,clamp(S,0,C.L-1)),x=a.x-a.hz*Lt,z=a.z+a.hx*Lt;f(x,z,S,Lt,a)}};
 const forest=(s0,s1)=>ground(s0,s1,13.2,195,(x,z,S,l)=>{const sz=Math.abs(l)<110?.80:1/* 機体のそばの葉は小さく、数を多く */,q=Math.abs(l-26*Math.sin(S/310)-14*Math.sin(S/117)),k=R(),den=n2(x/70+3,z/70);if(q<13||k>.86+den*.3)return;const y=F.height(x,z);if(y<-.2)return;const g=R();if(g<.46)gp(x,z,FERN,760,[x,y+1,z],(5+R()*5.5)*sz,qy([(R()-.5)*.3,1,(R()-.5)*.3],R()*6.28),8,.5,.75);else if(g<.74)gp(x,z,BIG,900,[x,y+1.5,z],(6+R()*7.5)*sz,qy([(R()-.5)*.25,1,(R()-.5)*.25],R()*6.28),R()<.6?1:3,.5,.75);else gp(x,z,WHORL,900,[x,y+3.5*sz,z],(6+R()*5.5)*sz,qy(UP,R()*6.28),R()<.5?2:1,.6,.75)});
 forest(-60,Z0[1]+60);forest(Z0[5]-200,C.L-1);
 // 滝の先の湿地: 島の上に羊歯と大きな葉、水ぎわに葦
 ground(FALL[1]-40,Z0[5]-190,11,200,(x,z,S,l)=>{const y=F.height(x,z),g=R();if(y<-.38)return;const q=Math.abs(l)<110?.82:1;if(y<.55){if(g<.75)gp(x,z,REED,1100,[x,y+3.4*q,z],(7+R()*5)*q,qy([(R()-.5)*.2,1,(R()-.5)*.2],R()*6.28),g<.45?8:2,.9,.85);return}if(g<.42)gp(x,z,FERN,760,[x,y+1,z],(5+R()*5)*q,qy([(R()-.5)*.3,1,(R()-.5)*.3],R()*6.28),8,.5,.75);else if(g<.70)gp(x,z,BIG,900,[x,y+1.5,z],(6+R()*7)*q,qy([(R()-.5)*.25,1,(R()-.5)*.25],R()*6.28),R()<.5?1:3,.5,.75);else gp(x,z,WHORL,900,[x,y+3.5*q,z],(6+R()*5.5)*q,qy(UP,R()*6.28),R()<.5?2:1,.6,.75)});
 // 綿毛の谷: 白い穂の葦原。流れの縁と日なたに密
 ground(Z0[1]+40,Z0[2]-40,12,330,(x,z,S,l)=>{const sz=Math.abs(l)<130?.76:1,d=n2(x/90,z/90)+.5*n2(x/33,z/33);if(R()>(sz<1?.80:.56)+d*.9)return;const y=F.height(x,z);const g=R();if(g<.80)gp(x,z,REED,1100,[x,y+4*sz,z],(8.5+R()*6.5)*sz,qy([(R()-.5)*.2,1,(R()-.5)*.2],R()*6.28),6,1,.85);else if(g<.92)gp(x,z,FERN,700,[x,y+1,z],5+R()*4,qy(UP,R()*6.28),2,.5,.8);else gp(x,z,WHORL,1100,[x,y+4*sz,z],(8+R()*8)*sz,qy(UP,R()*6.28),2,.6,.8)});
 // 台地の林冠: 上から見る葉の海
 const o2={},top=(x,z)=>{/* 滝の上の張り出しも、台地の続きとして茂らせる */F.near(x,z,o2);const k=lipK(o2.s);return k>.5&&o2.lat<60&&plateau(o2.s,o2.lat)+k*LIPW>4?F.high(x,z,o2):F.height(x,z)};
 const hi=(s0,s1,st,l0,l1,sz)=>ground(s0,s1,st,l1,(x,z,S,l,a)=>{if(Math.abs(l)<l0)return;F.near(x,z,o);const lk=lipK(o.s);if(plateau(o.s,o.lat)+(lk>.5?lk*(LIPW-4):0)<14||o.s>HOL[0]-90&&o.s<HOL[1]+40&&o.d<74)return;const y=top(x,z),dx=(top(x+9,z)-top(x-9,z))/18,dz=(top(x,z+9)-top(x,z-9))/18,u=norm([-dx*.8,1,-dz*.8]),k=n2(x/140+7,z/140)+.35*(R()-.5),ty=k<-.12?PINN:k<.2?PAD:WHORL;gp(x,z,ty,1700,[x,y+1,z],(11.5+R()*6.5)*sz,qy(u,R()*6.28),k<-.12?2:k<.05?0:k<.22?1:R()<.35?7:3,.7,1)});
 /* 機体の近くは小さな葉を密に、遠くは大きな塊で */hi(HOL[0]+300,Z0[5],12,0,150,.78);hi(HOL[0]+300,Z0[5],18.5,150,400,1);
 // 崖・洞の壁・またぐ根に着く草と、縁から垂れる蔓。空いた所から壁へ向けて探り、当たった面に植える
 {const{cast,nrm}=probe(F),shelf=(h,n,s,k)=>{const o=norm([n[0],0,n[2]]);if(!isFinite(o[0]))return;for(let j=0;j<k;j++)gp(h[0],h[2],FUNGI,900,[h[0]+o[2]*(R()-.5)*s*1.6,h[1]+(j-(k-1)/2)*s*1.15,h[2]-o[0]*(R()-.5)*s*1.6],s*(.75+.5*R()),qlook(norm(add(o,[(R()-.5)*.5,0,(R()-.5)*.5])),0,UP),10,0,1)},
  wall=(p,h,s,g=R())=>{const n=nrm(h),u=norm(add(mul(n,.9),[0,.55,0])),q=qy(u,R()*6.28);if(g<.44)gp(h[0],h[2],FERN,900,mad(h,n,.6),s,q,8,.6,.85);else if(g<.66)gp(h[0],h[2],BIG,900,mad(h,n,.8),s*1.05,q,R()<.6?1:3,.6,.85);else gp(h[0],h[2],PAD,1200,mad(h,n,1.2),s*1.25,q,R()<.7?1:2,.7,.9);return n},
  drape=(h,k,sv,pal)=>{for(let j=0;j<k;j++)gp(h[0],h[2],VINE,1200,[h[0]+R()*.6,h[1]-j*sv*.94,h[2]+R()*.6],sv,qaxis([0,1,0],R()*6.28),pal,.9,.85)};
  // 崖: 航路の右の壁
  for(let s=Z0[4]-250;s<Z0[5]+60;s+=7){const a=at(m,clamp(s,0,C.L-1)),r=[-a.hz,0,a.hx];for(let k=0;k<4;k++){const y=a.y-95+R()*165,p=[a.x,y,a.z];if(y<4)continue;const h=cast(p,r,190);if(!h)continue;const n=wall(p,h,5+R()*7);if(R()<.30&&n[1]<.4)drape(add(h,mul(n,1.6)),2+(R()*4|0),6+R()*3,R()<.6?1:3)}
   // せり出しの縁と裏から垂れる蔓
   if(s>FALL[0]-60&&s<FALL[1]+60)for(let k=0;k<2;k++){const e=R()*1.5-.85,h=cast([a.x,a.y,a.z],norm(add(mul(r,e),[0,1,0])),130);if(h&&Math.abs(e)>.32)drape(h,1+(R()*4|0),6+R()*4,R()<.7?1:3)}}
  // 洞: 節穴のまわりだけ緑が入る。奥は木肌のまま
  for(const[s0,an,hr]of HOLES)for(let k=0;k<26;k++){const s=s0+(R()+R()-1)*(hr+34),a=at(m,clamp(s,0,C.L-1)),A=an*Math.PI/180+(R()+R()-1)*1.25,d=norm([-a.hz*Math.cos(A),Math.sin(A),a.hx*Math.cos(A)]),p=[a.x,a.y,a.z],h=cast(p,d,74);if(!h)continue;wall(p,h,3.4+R()*3.6,R()*.8);if(R()<.35&&d[1]>.2)drape(h,1+(R()*3|0),5+R()*2,1)}
  // 洞の壁: 棚のきのこ
  for(let s=HOL[0]+10;s<HOL[1]-20;s+=8){const a=at(m,s),A=(R()<.5?0:Math.PI)+(R()-.5)*1.5,d=norm([-a.hz*Math.cos(A),Math.sin(A)*.9+.05,a.hx*Math.cos(A)]),h=cast([a.x,a.y,a.z],d,74);if(h&&R()<.62)shelf(h,nrm(h),3.2+R()*4.2,1+(R()*3|0))}
  // 幹のきのこ。枯れ木に多い
  for(const q of trunks){const t=q.t;if(q.k!==0&&q.k!==3||Math.abs(t.lat)>300&&t.s<C.L-2)continue;const n=q.k===3?7:R()<.45?3:0,b0=R()*6.28;for(let i=0;i<n;i++){const y=6+R()*R()*110,b=b0+(R()-.5)*1.6,r=SP[q.k][q.v].rr(y/q.ky,b+t.a)*q.kx*.95;shelf([t.x+Math.cos(b)*r,t.y+y,t.z+Math.sin(b)*r],[Math.cos(b),0,Math.sin(b)],3+R()*4,1+(R()*3|0))}}
  // 入口の縁: 羊歯と垂れる蔓
  for(let k=0;k<70;k++){const s=HOL[0]-26+R()*52,a=at(m,s),A=R()*6.283,q=50+R()*22,p=[a.x-a.hz*Math.cos(A)*q,a.y+Math.sin(A)*q+(Math.sin(A)>0?30:0),a.z+a.hx*Math.cos(A)*q],h=cast(p,Math.sin(A)>0?[0,-1,0]:[a.hx,0,a.hz],60);if(!h)continue;wall(p,h,4+R()*5);if(Math.sin(A)>.2&&R()<.6)drape([h[0],h[1]-2,h[2]],2+(R()*4|0),6+R()*3,R()<.5?1:3)}
  // 床の両脇
  for(let s=HOL[0]+30;s<HOL[1];s+=11){const a=at(m,s);for(const e of[-1,1]){if(R()<.45)continue;const A=e*(1.15+R()*.45)-1.5708,d=norm([-a.hz*Math.cos(A),Math.sin(A),a.hx*Math.cos(A)]),p=[a.x,a.y,a.z],h=cast(p,d,80);if(h)wall(p,h,3+R()*3.5,R()*.6)}}
  // 航路をまたぐ根
  for(const g of ARCH)for(let k=0;k<58;k++){const an=.25+2.6*R(),rx=g[1],hh=g[4],l=g[3]+Math.cos(an)*rx,y=Math.sin(an)*hh-6,s=g[0]-l*g[5]*.5+(R()-.5)*g[2],a=at(m,clamp(s,0,C.L-1)),p=[a.x-a.hz*l,y+46,a.z+a.hx*l],h=cast(p,[0,-1,0],70);if(!h||h[1]<30)continue;wall(p,mad(h,nrm(h),g[2]*.42),4+R()*5);if(R()<.55){const u=cast([p[0],h[1]-52,p[2]],[0,1,0],50);if(u)drape(u,1+(R()*4|0),6+R()*3,R()<.6?9:1)}}}
 for(const e of cell.values()){open(e.ty,e.far);for(const a of e.L)put(a[0],a[1],a[2],a[3],-1,a[4],a[5]);close()}
 // 燃える物: すだれの蔓・綿毛の房・洞の根・ボスのつなぎ房
 for(const g of N.G){const V=[],P=[];for(const n of g.A){if(n.k===0){const sv=7.2,q=Math.max(1,Math.round(n.h/sv)),l=n.h/q;for(let j=0;j<q;j++)V.push([[n.a[0]+(R()-.5)*.6,n.a[1]-j*l,n.a[2]+(R()-.5)*.6],l*1.04,qaxis([0,1,0],R()*6.28),n.i])}else P.push([n.p,n.r*1.12,qnormR(R),n.i])}
  if(V.length){open(VINE,1500);for(const a of V)put(a[0],a[1],a[2],4,a[3],1,1);close()}if(P.length){open(COTTON,1500);for(const a of P)put(a[0],a[1],a[2],5,a[3],.6,1);close()}}
 {const P=N.R.filter(n=>n.k===1);open(COTTON,2000);for(const n of P)put(n.p,n.r*1.35,qnormR(R),5,n.i,.6,1);close()}
 // 房の下の若葉: 茎(lianas の最後)の先で房を受ける
 {const P=[...N.R,...N.G.filter(g=>g.k==='pods').flatMap(g=>g.A)].filter(n=>n.k===1);open(WHORL,1500);for(const n of P)for(const[d,k]of[[.72,1.25],[1.9,.9]])put(add(n.p,[0,-n.r*d,0]),n.r*k,qaxis([0,1,0],R()*6.28),d<1?2:1,-1,.5,.9);close()}
 // 並べて1本の配列に
 let tot=0;for(const g of G)tot+=g.n;const D=new Float32Array(tot*IF);let at_=0;for(const g of G){g.o=at_;D.set(g.A,at_*IF);at_+=g.n;delete g.A}
 return{D,G,n:tot,trunks,SP,hang}}
const qnormR=r=>{const a=r()*6.28,b=r()*2-1,c=Math.sqrt(1-b*b);return qaxis([Math.cos(a)*c,b,Math.sin(a)*c],r()*6.28)};
// 渡る蔓: すだれを吊る太い蔓と、巨木から巨木への蔓・垂れて地面へ届く蔓。[点列, 太さ, 種, 節(-1)]
export function lianas(C,F,N,P){const R=rng(4242),m=C.main,L=[],{cast}=probe(F),cat=(a,b,sag,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return add(add(mul(a,1-t),mul(b,t)),[Math.sin(t*9+a[0])*1.4*Math.sin(3.14*t),-sag*4*t*(1-t),Math.cos(t*7+a[2])*1.4*Math.sin(3.14*t)])});
 for(const g of N.G)if(g.k==='curt'){const s=g.A.filter(n=>n.k===0),a=s[0],b=s.at(-1),d=norm(sub(b.a,a.a)),Q=[add(mad(a.a,d,-46),[0,34,0]),add(mad(a.a,d,-20),[0,13,0]),...s.filter((_,i)=>i%2===0).map(n=>add(n.a,[0,.5,0])),add(mad(b.a,d,20),[0,13,0]),add(mad(b.a,d,46),[0,34,0])];L.push([Q,1.25,R(),-1]);L.push([Q.map((p,i)=>add(p,[Math.sin(i*1.9)*1.7,Math.cos(i*1.9)*1.7,Math.cos(i*1.3)*1.2])),.62,R(),-1])}
  else if(g.k==='chain')for(const e of[-1,1]){const q=g.A.filter(n=>Math.sign(n.l)===e);if(q.length>2)L.push([q.map(n=>add(n.p,[0,1.5,0])),.7,R(),-1])}
 const big=P.trunks.filter(q=>(q.k===0||q.k===3)&&Math.abs(q.t.lat)<330&&(q.t.s<Z0[2]||q.t.s>Z0[5]-100));for(const a of big){let n=0;for(const b of big){if(b===a||n>1)continue;const d=Math.hypot(a.t.x-b.t.x,a.t.z-b.t.z);if(d<70||d>230||R()<.55)continue;const cross_=Math.sign(a.t.lat)!==Math.sign(b.t.lat),y0=a.t.y+(cross_?150+R()*60:60+R()*90),y1=b.t.y+(cross_?150+R()*60:60+R()*90),A=[a.t.x,y0,a.t.z],B=[b.t.x,y1,b.t.z];L.push([cat(A,B,d*(.10+.16*R()),12),.55+R()*.9,R(),-1]);n++}
  // 幹に巻きつく太い蔓
  for(let j=0;j<3;j++){const S=P.SP[a.k][a.v],ph=R()*6.28,tw=(R()<.5?-1:1)*(.010+.016*R()),q=[],h=130+R()*90,rt=.9+R()*1.7;for(let y=-2;y<h;y+=11){const b=ph+y*tw+.35*Math.sin(y*.045+j),la=b+a.t.a,r=S.rr(y/a.ky,la)*a.kx*.985;q.push([a.t.x+Math.cos(b)*r,a.t.y+y,a.t.z+Math.sin(b)*r])}L.push([q,rt,R(),-1])}}

 // 航路をまたぐ根: 何本もの根が芯に巻きつき、足もとで広がる。裏からは細い気根が垂れる
 for(const g of ARCH){const[s0,rx,r0,l0,h,sk]=g,pt=(th,ph,k)=>{const y0=Math.sin(th)*h-6,R0=r0*k*(1+.35*smooth(40,0,y0)+1.1*Math.exp(-Math.max(0,y0)/16)),c=Math.cos(ph)*R0/.92,u=Math.cos(th)*(rx+c),y=Math.sin(th)*(h+c)-6,s=s0-u*sk+Math.sin(ph)*R0,l=l0+u,a=at(m,clamp(s,0,C.L-1));return[a.x-a.hz*l,y,a.z+a.hx*l]};
  const AX=[];for(let i=0;i<=52;i++)AX.push(pt(lerp(-.10,3.2416,i/52),0,0));
  // 太い根5本・中くらい3本・浮いて巻く細い根5本。芯の側は暗く沈め、根と根のあいだに溝を見せる
  for(let j=0;j<13;j++){const A=j<5,B=j<8,p0=(A?j/5:B?(j-5)/3:(j-8)/5)*6.283+R()*.6,tw=A?3.0+R()*.4:B?3.6+R()*.5:-(1.4+R()*1.8),k=A?.60+R()*.16:B?.92+R()*.10:1.12+R()*.24,q=[],r=r0*(A?.30+.16*R():B?.17+.07*R():.07+.05*R());for(let i=0;i<=52;i++){const th=lerp(-.10,3.2416,i/52);q.push(pt(th,p0+th*tw+.35*Math.sin(th*3.1+j*2),k*(1+.10*Math.sin(th*5+j*1.7))))}
   L.push([q,u=>r*(1+.7*Math.pow(Math.abs(2*u-1),5)+.13*Math.sin(u*37+j)+.07*Math.sin(u*83+j*3)),R(),-1,(i,_,rr,p,c)=>lerp(.10,1,smooth(-.45,.80,(len(sub(p,AX[i]))-len(sub(c,AX[i])))/rr))])}
  for(let j=0;j<11;j++){const th=.55+2.03*R(),p=pt(th,3.1416+(R()-.5),.9),n=3+(R()*3|0),ln=(14+R()*30)*(th>1&&th<2.14?.75:1.25),q=[];for(let i=0;i<=n;i++)q.push([p[0]+Math.sin(i*1.3+j)*1.1*i/n,p[1]+2-ln*i/n,p[2]+Math.cos(i*1.7+j)*1.1*i/n]);const r=.35+.55*R();L.push([q,u=>r*(1-.75*u),R(),-1])}}
 // 洞の入口: 倒れた時に土からはがれた太い根。縁から外へ放射状に伸び、先は折れて垂れる
 {const a=at(m,HOL[0]),fx=a.hx,fz=a.hz,sl=(at(m,HOL[0]+40).y-a.y)/40,K=17;for(let j=0;j<K;j++){const A=j/K*6.283+(R()-.5)*.24,up=Math.sin(A),big=j%3!==1,ln=(big?70+R()*60:34+R()*30)*(up<-.3?.8:1),r=(big?5.2+R()*3.6:2.2+R()*1.6),ph=R()*6,q=[],N_=11;for(let i=0;i<=N_;i++){const u=i/N_,s=44-u*ln*(.55+.35*Math.abs(Math.sin(ph))),rd=47+r*.4+ln*.86*Math.pow(u,1.35)+3*Math.sin(u*7+ph)*u,B=A+.30*Math.sin(ph)*u+.10*Math.sin(u*9+ph),l=Math.cos(B)*rd,x=a.x+fx*s-a.hz*l,z=a.z+fz*s+a.hx*l;let y=a.y+s*sl+Math.sin(B)*rd-(10+ln*.30)*u*u;y=Math.max(y,F.low(x,z,F.near(x,z,{}))+r*.35);q.push([x,y,z])}
  L.push([q,u=>r*(1.25*Math.pow(1-u*.93,.8))*(1+.12*Math.sin(u*23+ph)),R(),-1]);
  // 細い根と、ぶら下がる土つきのひげ根
  for(let k=0;k<(big?4:2);k++){const u0=.35+.6*R(),b=q[Math.min(N_,Math.round(u0*N_))],an=R()*6.283,l2=8+R()*20,q2=[];for(let i=0;i<=5;i++){const u=i/5;q2.push([b[0]+Math.cos(an)*l2*.5*u,b[1]-l2*u*(.35+.65*u),b[2]+Math.sin(an)*l2*.5*u])}const r2=.5+.8*R();L.push([q2,u=>r2*(1-.8*u),R(),-1])}}}
 // 洞の壁を走る根: 壁に半分うまり、ゆるく蛇行する
 for(let j=0;j<34;j++){let s=HOL[0]+R()*1080;const A0=R()*6.283,e=s+140+R()*330,r=1.0+R()*R()*3.4,ph=R()*6,w=.10+.25*R();let q=[],pd=0;const end=()=>{if(q.length>4)L.push([q,u=>r*(.35+.65*Math.pow(Math.sin(Math.PI*clamp(u,.04,.96)),.5))*(1+.10*Math.sin(u*40+ph)),R(),-1]);q=[]};for(;s<e&&s<HOL[1]-30;s+=9){const a=at(m,s),A=A0+w*Math.sin(s/47+ph)+.12*Math.sin(s/17+ph*2),d=norm([-a.hz*Math.cos(A),Math.sin(A),a.hx*Math.cos(A)]),p=[a.x,a.y,a.z],h=cast(p,d,70);if(!h){end();continue}const D=len(sub(h,p));if(q.length&&Math.abs(D-pd)>7)end();pd=D;q.push(mad(h,d,-r*.30))}end()}
 // 巨木の足もとから地を這う根
 for(const b of P.trunks){const t=b.t;if(b.k!==0&&b.k!==3||t.s<C.L-2&&Math.abs(t.lat)>300||t.s>Z0[2]-40&&t.s<Z0[5]-100)continue;const n=3+(R()*3|0),p0=R()*6.283;for(let j=0;j<n;j++){let an=p0+j/n*6.283+(R()-.5)*.5,x=t.x+Math.cos(an)*t.r*1.15,z=t.z+Math.sin(an)*t.r*1.15;const q=[],r=t.r*(.13+.09*R()),K=6+(R()*6|0),bd=(R()-.5)*.36;for(let i=0;i<=K;i++){const u=i/K;q.push([x,F.height(x,z)+r*(.9*(1-u)*(1-u)+.10)+(i?1.1*Math.sin(i*1.9+j)*(1-u)*r*.22:t.r*.30),z]);an+=bd+(R()-.5)*.35;x+=Math.cos(an)*7.5;z+=Math.sin(an)*7.5}L.push([q,u=>r*(1.25-1.05*u),R(),-1])}}
 // 綿毛の房を支える茎: 地面から房の下まで。先ほど細く、房の重さで少し傾く
 for(const n of[...N.R,...N.G.filter(g=>g.k==='pods').flatMap(g=>g.A)]){if(n.k!==1)continue;const[x,y,z]=n.p,g=F.height(x,z),h=y-n.r*.5-g;if(h<4||h>150)continue;const a=R()*6.283,w=h*(.04+.05*R()),q=[];for(let i=0;i<=8;i++){const u=i/8,e=w*(1-u)*(1-u*.4);q.push([x+Math.cos(a)*e+Math.sin(u*5+a)*.5,g-2+(h+2)*u,z+Math.sin(a)*e+Math.cos(u*4+a)*.5])}L.push([q,u=>(.40+h*.006)*(1.3-.7*u),R(),-1])}
 return L}
