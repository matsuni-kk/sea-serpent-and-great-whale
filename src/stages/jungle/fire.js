// 風と延焼。乾いた蔓(すだれのように垂れる)と綿毛の房に火がつくと、風下へ走る。風上から点ければ隠れた機械だけが焼け、
// 読み違えると、炎と煙が自分の通り道へ来る。葉・綿毛・煙・火は、すべてここの風を使う
import{add,sub,mul,mad,dot,cross,norm,len,dist,sat,clamp,lerp,smooth,rng}from'../../math.js';import{Z0,HOL}from'./plan.js';import{rootNodes}from'./roots.js';
export const FV=86,BURN=1.15,EMB=6,WARN=1.5; // 火の走る速さ m/s・炎の秒(触ると痛い)・炭が赤い秒・風が変わる前触れの秒
const[,B1,B2,B3,B4,B5,B6]=Z0;
// 風向き [自機がここへ来たら変わる, 前(+)後, 右(+)左, 上(+)下]
export const WINDS=[[-1e9,0,1,0],[B1+760,0,-1,0],[B2+20,1,0,.35],[B3-120,-.15,1,0],[B3+1720,1,.1,0],[B3+2560,-1,.1,0],[B3+3180,0,-1,0],[B4+240,0,0,-1],[B5-60,0,1,0],[B5+1080,0,-1,0],[B5+2140,0,1,0],[B5+3060,0,-1,0]];
// 燃える物の置き場所。k: curt=すだれ pods=綿毛の房のまとまり fuse=洞の壁を上へ走る根 chain=奥へ続く房
// [k, 道のり, 左端, 右端, 潜む数, 種]
export const SETS=[['curt',600,-66,66,5,1],['curt',1300,-72,70,4,2],['curt',2060,-70,74,5,3],['curt',2860,-74,68,5,4],
 ['pods',B1+420,-60,60,0,5],['curt',B1+1240,-86,84,6,6],['pods',B1+1900,-70,70,0,7],['curt',B1+2620,-84,88,6,8],['pods',B1+3120,-50,50,0,9],
 ['fuse',HOL[0]+150,0,1080,8,10],
 ['curt',B3+560,-82,80,5,11],['pods',B3+1080,-60,60,0,12],['chain',B3+1960,0,320,5,13],['chain',B3+2760,0,320,5,14],['curt',B3+3440,-80,80,5,15],
 ['curt',B5+330,-70,68,5,16],['curt',B5+780,-68,70,5,17],['curt',B5+1330,-72,70,5,18],['pods',B5+1700,-50,50,0,19],['curt',B5+1860,-70,72,5,20],['curt',B5+2460,-70,70,5,21],['curt',B5+2860,-72,72,6,22],['curt',B5+3260,-70,72,6,23]];
let LC=null;
// 節の一覧。面ごとに1回だけ作る。n={i,g,k(0蔓 1房 2ボスの根),s,l,v,p=真ん中,a=上の端,b=下の端,h=垂れる長さ,r}。g<0 は根の広間の物
export function build(f){if(LC)return LC;const N=[],G=[];
 SETS.forEach(([k,s0,a,b,nf,sd],g)=>{const R=rng(sd*977+5),A=[],put=(kd,s,l,v,h,r)=>{const top=f.P(s,l,v);const n={i:N.length,g,k:kd,s,l,v:v-h*.5,h,r,a:top,b:[top[0],top[1]-h,top[2]],p:[top[0],top[1]-h*.5,top[2]],nx:[],sd:R()};N.push(n);A.push(n);return n};
  if(k==='curt'){const c=(a+b)/2,w=(b-a)/2;for(let l=a;l<=b+.1;l+=6.6+R()*1.6){const u=(l-c)/w,mid=1-smooth(.16,.40,Math.abs(u)),v=46-12*(1-u*u)+R()*2;put(0,s0+Math.sin(l*.31)*4+R()*3,l,v,lerp(46+R()*30,13+R()*12,mid),2.6)}
   for(const e of[-1,1])for(let j=0;j<3;j++){const u=e*(.70+.13*j);put(1,s0-5-R()*4,c+u*w+R()*4,26-j*13+R()*9,0,6.2)}}
  else if(k==='pods'){const m=3+(R()*2|0);for(let q=0;q<m;q++){const cl=lerp(a,b,m>1?q/(m-1):.5),cv=-6+R()*26,cs=s0+(R()-.5)*90;for(let j=0;j<5;j++)put(1,cs+(R()-.5)*16,cl+(j-2)*15+R()*5,cv+(R()-.5)*16,0,6.6)}}
  else if(k==='fuse'){for(let d=0;d<=b;d+=17){const t=d*.0105+1.2,q=d/17|0;for(const e of[0,1]){const an=t+e*3.1416+(R()-.5)*.3;put(q%5===4?1:0,s0+d+e*7,Math.cos(an)*32,Math.sin(an)*27+(q%5===4?0:7),q%5===4?0:14,q%5===4?6.4:3.2)}}}
  else for(let d=0;d<=b;d+=20){for(const e of[-1,1])put(1,s0+d+R()*5,e*(31+9*Math.sin(d*.021+e))+R()*3,2+12*Math.sin(d*.03+e*2)+R()*5,0,6.4)}
  // つながり: 近い節どうし
  for(const n of A)for(const o of A)if(o!==n){const d=dist(o.p,n.p);if(d<(k==='curt'?19:k==='fuse'?31:34))n.nx.push([o.i,d,norm(sub(o.p,n.p))])}
  // 潜む場所: 左右の両方へ割り振る。中央は空ける
  const fo=[];if(nf){if(k==='curt')for(let j=0;j<nf;j++){const u=(j%2?1:-1)*(.36+.56*((j>>1)+.5)/Math.ceil(nf/2)),l=(a+b)/2+u*(b-a)/2;let q=null,m=1e9;for(const n of A)if(n.k===0){const d=Math.abs(n.l-l);if(d<m&&!fo.some(z=>z.n===n)){m=d;q=n}}fo.push({n:q,v:q.v+q.h*(.18-.34*(j%3)*.5)})}
   else for(let j=0;j<nf;j++){const n=A[Math.min(A.length-1,Math.round((j+.7)/nf*(A.length-1)))];fo.push({n,v:n.v})}}
  G.push({k,s:s0,a,b,e:k==='fuse'||k==='chain'?s0+b:s0,A,fo,dry:!(s0>B4&&s0<B5)})});
 const RN=rootNodes(f.C.AC,N.length);for(const n of RN)N.push(n);LC={N,G,R:RN};return LC}
export const fresh=(L,s)=>({L,t0:new Float32Array(L.N.length).fill(-1),ht:new Float32Array(L.N.length),ci:new Int32Array(L.N.length),cn:0,h0:new Float32Array(L.N.length),q:[],puff:[],gi:0,V:L.N.map(()=>null),n:0,burnt:0,wk:0,w:null,wt:0,flip:0,wo:null,ver:1,smk:0,fgi:L.G.findIndex(g=>g.e>s-40)});
// ---- 風。円の戦いでは広間を回る向きに吹く
export const at_=(f,p)=>{const W=f.g_.F;if(!W.ring)return W.w;const c=f.C.AC,x=p[0]-c[0],z=p[2]-c[2],l=Math.hypot(x,z)||1;return[-z/l*W.rs,0,x/l*W.rs]};
export function windAt(s){let k=0;while(k<WINDS.length-1&&s>=WINDS[k+1][0])k++;return k}
const wv=(f,k)=>{const w=WINDS[k],d=f.dir(f.s),r=norm(cross(d,[0,1,0]));return norm(add(add(mul(d,w[1]),mul(r,w[2])),[0,w[3],0]))};
export function wind(f,dt){const W=f.g_.F;if(W.ring){if(W.wt>0&&(W.wt-=dt)<=0){W.rt=-W.rt;f.emit('windc',{k:-1})}W.flip+=((W.wt>0?1:0)-W.flip)*Math.min(1,dt*(W.wt>0?4.5:2.2));W.rs+=(W.rt-W.rs)*Math.min(1,dt*3.2);W.w=at_(f,f.p);W.wl=dot(W.w,f.rt);W.wa=0;return}const k=windAt(f.s);if(!W.w||W.wk===undefined){W.wk=k;W.w=wv(f,k)}
 // 変わる1.5秒前に葉が裏返り、それから向きが変わる
 if(k!==W.wk&&W.wt<=0&&W.nk!==k){W.nk=k;W.wt=WARN;f.emit('windw',{w:wv(f,k),k})}
 if(W.wt>0&&(W.wt-=dt)<=0){W.wk=W.nk;W.nk=undefined;f.emit('windc',{k:W.wk})}
 W.flip+=((W.wt>0?1:0)-W.flip)*Math.min(1,dt*(W.wt>0?4.5:2.2));const t=wv(f,W.wk),m=Math.min(1,dt*3.2);W.w=norm([0,1,2].map(i=>W.w[i]+(t[i]-W.w[i])*m));W.wl=dot(W.w,f.rt);W.wa=dot(W.w,f.f)}
// ---- 火
export function near(f){const W=f.g_.F;if(W.nT!==f.t||!W.nr){W.nT=f.t;W.nr=[];if(!W.ring)for(const g of W.L.G)if(g.e>f.s-90&&g.s<f.s+680)for(const n of g.A)W.nr.push(n);if(W.ring)for(const n of W.L.R)W.nr.push(n)}return W.nr}
export const st=(W,n,t)=>W.t0[n.i]<0?0:t-W.t0[n.i]<BURN?1:2; // 0=乾いている 1=燃えている 2=燃え尽きた
export function ignite(f,n,V,h=0,why='',id=0){const W=f.g_.F;if(!n||W.t0[n.i]>=0||n.wet)return false;W.t0[n.i]=f.t;W.h0[n.i]=h;W.ci[n.i]=id=id||++W.cn;/* 同じ火から続いた物は同じ番号 */W.ver++;W.n++;V=V&&!V.done?V:f.vol();V.w=Math.max(V.w||0,1.1);W.V[n.i]=V;f.emit('ign',{p:n.p,n,first:why!=='run'});
 for(const[i,d,u]of n.nx)if(W.t0[i]<0&&!W.L.N[i].wet){const a=dot(u,at_(f,n.p));if(a<-.30)continue;/* 風上へは燃え移らない */W.q.push({t:d/(FV*Math.max(.30,Math.sqrt(sat(a)))),i,V,c:id})}
 // 房は、火の玉になって風下へ流れる
 if(n.k===1)W.puff.push({p:n.p.slice(),v:mul(at_(f,n.p),FV*.8),t:0,V,hit:new Set()});return true}
// 2本の線分のいちばん近い距離
const gap=(p,q,a,b)=>{const u=sub(q,p),v=sub(b,a),w=sub(p,a),A=dot(u,u)||1e-6,B=dot(u,v),C=dot(v,v)||1e-6,D=dot(u,w),E=dot(v,w),d=A*C-B*B;let s=d>1e-6?sat((B*E-C*D)/d):0,t=sat((B*s+E)/C);s=sat((B*t-D)/A);return dist(mad(p,u,s),mad(a,v,t))};
const seg=(p,a,b)=>{const d=sub(b,a),q=dot(d,d)||1,u=sat(dot(sub(p,a),d)/q);return dist(p,mad(a,d,u))};
const scorch=(f,p)=>{const W=f.g_.F;if(f.phase!=='play'||f.t-(W.sc??-9)<.7)return;W.sc=f.t;f.why='炎';f.hurt(1,p);f.why=null};
export function step(f,dt){const W=f.g_.F,A=near(f);
 if(W.q.length){for(const q of W.q)q.t-=dt;const D=W.q.filter(q=>q.t<=0);W.q=W.q.filter(q=>q.t>0);for(const q of D)ignite(f,W.L.N[q.i],q.V,0,'run',q.c)}
 let sm=0,hot=0;for(const n of A){const t=W.t0[n.i];if(W.ht[n.i]>0)W.ht[n.i]=Math.max(0,W.ht[n.i]-dt*1.6);if(t<0)continue;const a=f.t-t;if(a<BURN){hot++;const R=n.k===2?13:n.k?9:6;for(const e of f.E)if(!e.own&&e.hp>0&&!e.gone&&(e.nd===n.i?a>.10:e.on&&!e.fb?.has(n.g)&&seg(e.p,n.a,n.b)<R+e.rad*.7)){if(e.nd===n.i){if(e.bn)continue;e.bn=1;e.on=true;e.hid=0}else(e.fb||=new Set()).add(n.g);const V=W.V[n.i];if(V&&!V.done)V.w=Math.max(V.w||0,1);f.damage(e,e.heavy?26:12,V,e.p,1);W.burnt++}
   if(a>.06&&seg(f.p,n.a,n.b)<(n.k===2?11:n.k?9:6.2))scorch(f,n.p)}
  if(a>.5&&a<5){const c=add(mad(n.p,at_(f,n.p),a*19),[0,a*5,0]),r=9+a*7,d=dist(c,f.p);if(d<r)sm+=(1-d/r)*(1-a/5)}}
 for(const u of W.puff){u.t+=dt;u.p=mad(u.p,u.v,dt);const r=11+u.t*7;for(const e of f.E)if(!e.own&&e.on&&e.hp>0&&!e.gone&&!u.hit.has(e.id)&&dist(e.p,u.p)<r+e.rad*.6){u.hit.add(e.id);if(u.V&&!u.V.done)u.V.w=Math.max(u.V.w||0,.8);f.damage(e,e.heavy?22:12,u.V,e.p,1);W.burnt++}
  for(const b of f.B)if(!b.gone&&dist(b.p,u.p)<r){b.gone=1;f.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}
  if(u.t>.08&&dist(f.p,u.p)<r*.66)scorch(f,u.p);}W.puff=W.puff.filter(u=>u.t<1.15);
 W.smk+=(sat(sm*1.5)-W.smk)*Math.min(1,dt*(sm>W.smk?6:1.6));W.hot=hot}
// ---- 自機の弾が蔓・房に当たったか。主砲は房なら1発、蔓は続けて当てると火がつく。溜め撃ちは一発で火がつく
export function touch(f,b){if(b.w)return false;const W=f.g_.F,a=b.pp||b.p;for(const n of near(f)){if(W.t0[n.i]>=0||n.wet)continue;if(Math.abs(n.p[0]-b.p[0])>90||Math.abs(n.p[2]-b.p[2])>90)continue;const d=dist(n.p,f.p),g=Math.min(9,d*.026),q=gap(a,b.p,n.a,n.b);if(q>(n.k===1?n.r+g:n.k===2?n.r+3:1.6+(b.k?g:g*.3)))continue;
  const h=0;if(b.k===1&&b.tg?.nd!==undefined&&b.tg.nd!==n)continue;if(n.k===1){ignite(f,n,b.V,h);return b.k!==1}if(b.k===1||b.k===3){ignite(f,n,b.V,h);return n.k===2}
  if(n.k===2)return true;/* 根の生木は、連射では燃えない */if((W.ht[n.i]+=b.d||.92)>=8.5)ignite(f,n,null,h)}return false}
// 溜めた弾は、照準にいちばん近い蔓・房へ向かう。敵そのものを狙っている時は敵へ
export function steer(f){const W=f.g_.F;for(const b of f.A){if(b.k!==1||b.w||b.sk)continue;b.sk=1;const g=b.tg,as=f.asp||16/9,at=p=>{const s=f.proj(p);return s&&s[2]>30?Math.hypot((s[0]-f.cx)*as,s[1]-f.cy):9};let q=null,m=.17,P=null;for(const n of near(f)){if(W.t0[n.i]>=0||n.wet||f.mode==='rail'&&n.s-f.s<60||dist(n.p,f.p)>560)continue;const t=f.proj(n.a),u=f.proj(n.b);if(!t||!u||t[2]<30)continue;const x=(u[0]-t[0])*as,y=u[1]-t[1],k=sat((((f.cx-t[0])*as)*x+(f.cy-t[1])*y)/(x*x+y*y||1)),s=Math.hypot((t[0]-f.cx)*as+x*k,t[1]-f.cy+y*k)-(n.k===1?.05:0);if(s<m){m=s;q=n;P=mad(n.a,sub(n.b,n.a),k)}}
 if(!q||g&&g.on&&(!g.own||g.k==='core')&&at(g.p)<m+.02)continue;b.tg={p:P,v:[0,0,0],hp:1,on:1,rad:0,nd:q};b.T=clamp(dist(P,b.p)/360,.16,1.5)}}
// 爆発・ビーム
export function blow(f,p,r,V){for(const n of near(f))if(f.g_.F.t0[n.i]<0&&!n.wet&&seg(p,n.a,n.b)<Math.min(13,r*.4))ignite(f,n,V,0)}
export function beam(f,z,at){if(!z.on)return;for(const n of near(f))if(f.g_.F.t0[n.i]<0&&!n.wet&&(at(n.p,n.k===1?n.r:4)||n.k===2&&at(n.b,6))){if(n.k===2&&(f.g_.F.ht[n.i]+=1)<70)continue;ignite(f,n,z.V)}}
