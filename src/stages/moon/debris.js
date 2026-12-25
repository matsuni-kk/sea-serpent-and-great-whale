// 瓦礫: 壊した物のかけらが、減速せずに自機と並んで飛ぶ。前に浮いていれば敵弾を受け、通常弾で押し出せ、溜め撃ちを当てると砲弾になって通り道の敵をまとめて倒す。
// 守りと攻めで同じ物を使うので、撃ち出せば盾が減る。残り数や溜まりの表示は足さない(見えている岩がそのまま残り)
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,norm,len,dist,mix3}from'../../math.js';
export const CH={max:6,life:[4.6,6.4],hp:6,push:5.2,ram:24,go:118,shell:460,dmg:60,cover:3.6,grab:9};
// 自機の基準から見た [前後,左右,上下] ⇔ 世界。円形戦でも同じ書き方で扱う
export const rel=(f,q)=>f.mode==='rail'?f.P(f.s+q[0],q[1],q[2]):add(add(mad(f.o,f.f,q[0]),mul(f.rt,q[1])),[0,q[2],0]);
export const back=(f,p)=>{if(f.mode==='rail')return f.inv_(p);const d=sub(p,f.o);return[dot(d,f.f),dot(d,f.rt),d[1]]};
// 世界の速さ → 並走の座標での速さ
const relv=(f,v)=>[dot(v,f.f),dot(v,f.rt),v[1]];
// 線分 a→b と点 p の近さ
export const seg=(a,b,p)=>{const d=sub(b,a),q=dot(d,d)||1,w=sub(p,a),u=sat(dot(w,d)/q);return len(mad(w,d,-u))};
const live=c=>c.st==='fly'&&c.t>.35;
// p から n 個。o.kind=形 o.sz=大きさの倍率 o.v=はじける速さ
export function burstOut(f,p,n,o={}){const G=f.g_,q=back(f,p),L=o.life||CH.life;for(let i=0;i<n;i++){const on=G.K.filter(c=>c.st==='fly');if(on.length>=CH.max){const x=on.reduce((a,b)=>a.T-a.t<b.T-b.t?a:b);x.st='off';x.t=0}
  const j=G.n++,a=j*2.39996+f.r()*.5,r=lerp(3.1,5.1,f.r())*(o.sz||1),e=(o.v||26)*(.6+.8*f.r()),b=f.r()*6.283,c=j%4;
  G.K.push({id:f.id++,st:'fly',k:o.kind||'rock',q:[q[0]+(f.r()-.5)*10,q[1]+(f.r()-.5)*9,q[2]+(f.r()-.5)*9],v:[-(f.vs||0)*.55+(f.r()-.5)*30,Math.cos(b)*e,Math.abs(Math.sin(b))*e+6],p:p.slice(),pp:p.slice(),r,hp:CH.hp,a,R:lerp(5.2,9.4,f.r())*(c===3?1.5:1),ds:lerp(24,44,(j*.618)%1),c:[f.l,f.h],t:0,T:lerp(L[0],L[1],f.r()),ax:norm([f.r()-.5,f.r()-.5,f.r()-.5]),an:f.r()*6.28,w:(f.r()-.5)*3+(f.r()<.5?-1:1)*.7,fl:0,sd:f.r()})}
 f.emit('cborn',{p:p.slice(),n,k:o.kind||'rock'});return n}
export function shatter(f,c,why){if(c.st==='gone')return;c.st='gone';if(c.V)c.V.w=Math.min(c.V.w,.15);f.emit('cbreak',{p:c.p.slice(),r:c.r,why,k:c.k})}
// 溜め撃ちが当たった: 砲弾になって飛んで行く
export function fire(f,c,V,tg,dir){f.g_.sh=(f.g_.sh||0)+1;c.st='shell';c.t=0;c.V=V;V.w=2.2;c.hs=[];c.tg=tg;c.wv=add(mul(dir,CH.shell),mul(f.f,f.vs||0));c.w*=5;c.fl=1;c.hp=CH.hp;f.stop(.045,.18,'shell');f.emit('cshell',{p:c.p.slice(),r:c.r,d:dir})}
const front=(f,p,d,cs,own)=>{let b=null,m=1e9;for(const e of f.targets()){if(e.src)continue;const w=sub(e.p,p),l=len(w);if(l>620||dot(w,d)<l*cs)continue;const s=l*(1.05-dot(w,d)/l)*(e.own||e.heavy?.35:1);if(s<m){m=s;b=e}}return b};
export function step(f,dt){const G=f.g_;for(const c of G.K){c.t+=dt;c.pp=c.p;c.an+=c.w*dt;c.fl=damp(c.fl,0,8,dt);
  if(c.st==='fly'||c.st==='off'){// 並んで飛ぶ: はじけた勢いのまま流れ、やがて自機の前の輪へ寄る。輪は自機の動きをゆっくり追う
   c.c[0]=damp(c.c[0],f.l,.95,dt);c.c[1]=damp(c.c[1],f.h,.95,dt);c.a+=dt*.16*(c.sd<.5?-1:1);const w=2.5*smooth(.1,.9,c.t),out=c.st==='off'?1:0,g=out?[Math.hypot(c.q[1]-f.l,c.q[2]-f.h)>24?-120:c.ds+10,c.c[0]+(Math.cos(c.a)<0?-1:1)*62,c.c[1]+Math.sin(c.a)*34+6]:[c.ds,c.c[0]+Math.cos(c.a)*c.R*1.12,c.c[1]+Math.sin(c.a)*c.R*.82+1];
   for(let k=0;k<3;k++){const wk=out?1.7:w*(k?.8:1);c.v[k]+=(wk*wk*(g[k]-c.q[k])-2*wk*c.v[k]*(k===0&&c.v[0]>8?.35:1))*dt;c.q[k]+=c.v[k]*dt}
   c.p=rel(f,c.q);if(c.st==='fly'&&c.t>c.T){c.st='off';c.t=0}else if(c.st==='off'&&(c.q[0]<-45||c.t>3))c.st='gone'}
  else if(c.st==='push'){// 押し出された: 減速しない。近くの敵へ少しだけ寄る
   const e=c.tg?.hp>0&&!c.tg.gone?c.tg:(c.sk=(c.sk||0)-dt)<=0?(c.sk=.1,c.t2=front(f,c.p,f.f,.93)):c.t2;if(e&&e.hp>0&&!e.gone){const r=back(f,e.p),T=Math.max(.12,(r[0]-c.q[0])/Math.max(40,c.v[0]));if(r[0]>c.q[0]-4)for(let k=1;k<3;k++)c.v[k]=damp(c.v[k],clamp((r[k]-c.q[k])/T,-70,70),c.tg?9:4,dt)}
   for(let k=0;k<3;k++)c.q[k]+=c.v[k]*dt;c.p=rel(f,c.q);sweep(f,c,c.back?CH.dmg:10+c.v[0]*.12,c.back);if(c.q[0]>430||c.t>5)c.st='gone'}
  else if(c.st==='shell'){const D=norm(c.wv);if(!(c.tg?.hp>0&&!c.tg.gone&&c.tg.on))c.tg=front(f,c.p,D,.955);if(c.tg){const s=len(c.wv);c.wv=mul(norm(mix3(D,norm(sub(c.tg.p,c.p)),1-Math.exp(-7*dt))),s)}
   c.p=mad(c.p,c.wv,dt);c.q=null;sweep(f,c,CH.dmg,1);for(const b of f.B)if(!b.gone&&seg(c.pp,c.p,b.p)<c.r+9){b.gone=1;f.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}if(c.st==='shell'&&c.t>1.35)shatter(f,c,'far')}
  if(c.V&&c.st!=='gone')c.V.w=Math.max(c.V.w,.4)}
 G.K=G.K.filter(c=>c.st!=='gone')}
// 通り道の敵に当てる。小物は貫き、装甲・大型・ボスには大きく効いて砕ける
function sweep(f,c,n,hard){for(const e of f.E){if(!e.on||e.hp<=0||e.gone||e.hid||c.hs.includes(e)||e.k==='stone'||e.src&&!hard)continue;if(seg(c.pp,c.p,e.p)>e.rad+c.r+(hard?4:1.5))continue;c.hs.push(e);const big=e.own||e.heavy,m=big?(hard?e.sh||1.5:.6):1;f.emit('chit',{p:e.p.slice(),r:c.r,big,hard});f.damage(e,n*m,c.V,c.p.slice(),1);if(big){if(e.own)e.own.hitc?.(f,e,hard);shatter(f,c,'hit');return}if(!hard&&(c.hp-=3)<=0){shatter(f,c,'hit');return}}}
// 敵弾を受ける
export function cover(f,b){for(const c of f.g_.K)if(live(c)&&c.q[0]>4&&dist(b.p,c.p)<c.r+CH.cover){c.fl=1;c.hp--;f.g_.sv++;f.emit('cguard',{p:b.p.slice(),c:c.p.slice(),hp:c.hp});if(c.hp<=0)shatter(f,c,'guard');return true}return false}
// 自分の弾が当たる
export function block(f,b){if(b.w||b.k===2)return false;let h=null,m=1e9;for(const c of f.g_.K){if(c.st!=='fly'||c.t<.25)continue;const x=seg(b.pp,b.p,c.p);if(x<c.r+(b.k===1?CH.grab:.5)&&x<m){m=x;h=c}}if(!h)return false;const d=norm(sub(b.v,mul(f.f,f.vs||0)));
 if(b.k===1){b.gone=1;fire(f,h,b.V,b.tg,b.tg?norm(sub(b.tg.p,h.p)):d);return false}
 if(b.k===3){shatter(f,h,'mis');return true}
 const v=relv(f,d);h.v[0]+=CH.push*b.d;h.v[1]+=v[1]*CH.push*b.d*.5;h.v[2]+=v[2]*CH.push*b.d*.5;h.fl=.6;f.emit('cpush',{p:b.p.slice(),v:h.v[0]});
 // 弾みがついたら、並びを離れて前へ飛び出す
 if(h.v[0]>CH.ram){h.st='push';h.t=0;h.V=f.vol();h.V.w=3;h.hs=[];h.v[0]=CH.go;h.w*=3;h.fl=1;f.emit('cgo',{p:h.p.slice(),r:h.r})}return true}
export function laser(f,z,at,dt){for(const c of f.g_.K)if((c.st==='fly'||c.st==='push')&&at(c.p,c.r+4)){c.fl=1;if((c.hp-=20*dt)<=0)shatter(f,c,'beam')}}
export function blow(f,p,r){for(const c of f.g_.K)if(c.st==='fly'){const x=dist(c.p,p);if(x<r&&c.t>.5){const d=relv(f,norm(sub(c.p,p)));for(let k=0;k<3;k++)c.v[k]+=d[k]*18*(1-x/r)}}}
// 影に隠れているか(光の元 a から点 b まで)
export const shade=(f,a,b)=>f.g_.K.some(c=>live(c)&&seg(a,b,c.p)<c.r+4.2);
// 砲口の太い光も、前の岩が受け止める: 岩は砕け、光は横へそれて、また寄って来る。1つで1秒足らずしのげる
export function ward(f,dt){const b=f.beam;if(!b||b.cl)return;if(b.dv){b.l+=b.dv*dt;b.dv*=Math.exp(-6*dt)}if(f.phase!=='play'||b.t<b.W-dt*2||(b.sg||0)>0||dist(b.e||f.p,f.p)>9)return;
 const c=f.g_.K.filter(c=>live(c)&&c.q[0]>0&&Math.hypot(c.q[1]-f.l,c.q[2]-f.h)<c.r+8).sort((a,b)=>a.t-b.t)[0];if(!c)return;b.sg=.30;b.dv=(b.md==='sweep'?-b.sd:b.l>=f.l?1:-1)*95;f.g_.sv++;f.stop(.070,.12,'guard');f.emit('bigguard',{p:c.p.slice(),beam:1});shatter(f,c,'guard')}
