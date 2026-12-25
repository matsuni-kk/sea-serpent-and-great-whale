// 道中だけの敵3種類の動き(描画なし)。spider=糸で下がる小グモの群れ(糸を撃つと落ちる) / beetle=岩を背負った甲虫(羽を開いて腹が見えた時だけ通る) / lizard=水晶に化けたトカゲ(灯りが当たると正体を出し、灯った結晶を食べに走る)
import{add,sub,mul,mad,norm,cross,dist,lerp,clamp,sat,smooth,damp}from'../../math.js';import{lum,light}from'./crystal.js';
export const UNITS={spider:{hp:5,rad:7,pt:150},beetle:{hp:26,rad:9,pt:800},lizard:{hp:9,rad:9,pt:500}};
let FF=null;export const init=F=>{FF=F};
const bye=(f,e)=>{if(!e.gone){e.gone=1;f.lost(e)}};
// 飛ぶ線の(道のり s, 角度 a)から外へ進んで、岩の面に当たる所
const wall=(f,s,a,r0=8)=>{const c=FF.col_??=FF.newCol(),o=f.P(s),rt=norm(cross(f.dir(s),[0,1,0])),d=add(mul(rt,Math.cos(a)),[0,Math.sin(a),0]),D=p=>{FF.column(p[0],p[2],c);return FF.density(p[0],p[1],p[2],c)};let r=r0;while(r<150&&D(mad(o,d,r))>0)r+=2;r-=1.5;const p=mad(o,d,r),e=2,g=D(p),n=norm([D([p[0]+e,p[1],p[2]])-g,D([p[0],p[1]+e,p[2]])-g,D([p[0],p[1],p[2]+e])-g]);return{p,n,s,l:Math.cos(a)*r,v:Math.sin(a)*r}};
// トカゲの居場所 [鉱脈の番号, 何個目の結晶, 前後のずれm]。そこから結晶まで、壁の上の道を1度だけ調べて覚える
export const LIZ=[[3,2,44],[10,2,46],[16,4,46],[21,2,44]];let LP=null;
export function lizards(f){if(LP)return LP;const L=f.g_.L;return LP=LIZ.map(([g,k,d])=>{const q=L.find(o=>o.g===g&&o.k===k);if(!q)return null;const a=Math.atan2(q.v,q.l),T=[];for(let i=0;i<=6;i++){const u=i/6;T.push(i===6?{p:q.p,n:q.n,s:q.s,l:q.l,v:q.v}:wall(f,q.s+d*(1-u),a+.34*(1-u)*(k%2?1:-1)))}return{q,T,s:T[0].s}}).filter(Boolean).sort((a,b)=>a.s-b.s)}
const along=(T,u)=>{const x=clamp(u,0,1)*(T.length-1),i=Math.min(T.length-2,Math.floor(x)),t=x-i,A=T[i],B=T[i+1],m=(a,b)=>[0,1,2].map(k=>lerp(a[k],b[k],t));return{p:m(A.p,B.p),n:norm(m(A.n,B.n)),s:lerp(A.s,B.s,t),l:lerp(A.l,B.l,t),v:lerp(A.v,B.v,t),d:norm(sub(B.p,A.p))}};
// 甲虫の殻: 羽が開いている時だけ弾が通る。閉じている間は、溜め撃ちでも20分の1
const shell=(f,e)=>{let h=e.hp;e.armor=1;Object.defineProperty(e,'hp',{get:()=>h,set:v=>{const o=e.op>.45;if(v<h&&!o){e.tk=.12;f.emit('bt_tink',{p:e.p.slice()})}h=v<h?h-(h-v)*(o?1:.05):v},enumerable:true,configurable:true})};
export const CYC=3.5;
export const think={
 // 小グモ: 天井に畳んで待ち、近づくと糸で落ちてきて、止まる所で行き過ぎてから戻る。3匹に1匹は、前脚を上げて0.45秒ためてから飛びつく
 web(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,t=e.t;if(!e.w0){e.w0=1;/* 天井に畳んでいる間は流れ弾で倒れない。落ちてくる姿を必ず見せる */let hp=e.hp;Object.defineProperty(e,'hp',{get:()=>hp,set:v=>{if(e.a!=='fold'||v>hp)hp=v},enumerable:true,configurable:true});e.s0=f.s+520+i*21;e.l0=clamp((i-(n-1)/2)*15*sd+(i%2)*4,-34,34);let v=8;const o=f.P(e.s0,e.l0,0),co=FF.col_??=FF.newCol();FF.column(o[0],o[2],co);while(v<130&&FF.density(o[0],o[1]+v,o[2],co)>0)v+=2;e.top=Math.min(v,46);e.tp0=[o[0],o[1]+v,o[2]];e.v1=clamp(-2+(i*7%5)*4.6,-6,e.top-13);e.y=e.top-5;e.vy=0;e.a='fold';e.at=0}
  const ds=e.s0-f.s;e.at+=dt;if(e.a==='fold'&&ds<290-i*9){e.a='drop';e.at=0;f.emit('sp_drop',{p:e.p.slice()})}
  if(e.a==='cut'){e.vy-=105*dt;e.y+=e.vy*dt;const p=f.P(e.s0,e.l0,e.y);f.rc=[ds,e.l0,e.y];f.put(e,p,dt);if(!e.sq)for(const o of f.E)if(o!==e&&o.k==='spider'&&o.a!=='cut'&&o.hp>0&&!o.gone&&dist(o.p,p)<13)cut(f,o,e.V);if(e.at>.62||e.y<-34)f.damage(e,99,e.V,e.p,1);return}
  if(e.a==='leap'){const T=.95,u=e.at/T;if(!e.to){const o=f.off(12,9);e.to=[f.l+f.vl*.45+o[0],f.h+f.vh*.4+o[1]];e.b0=[e.s0,e.l0,e.y]}const k=smooth(0,.95,u),S=lerp(e.b0[0],f.s-6-34*Math.max(0,u-1),Math.min(1,u)),l=lerp(e.b0[1],e.to[0],k),v=lerp(e.b0[2],e.to[1],k)+9*Math.sin(3.14*sat(u));f.rc=[S-f.s,l,v];f.put(e,f.P(S,l,v),dt);if(u>1.25)bye(f,e);return}
  if(e.a!=='fold'){const g=e.v1-e.y;e.vy+=(g*46-e.vy*(4.6))*dt;e.y+=e.vy*dt}
  const sw=e.a==='fold'?0:Math.sin(t*1.5+e.ph)*2.2,p=f.P(e.s0,e.l0+sw,e.y);f.rc=[ds,e.l0+sw,e.y];f.put(e,p,dt);e.rz=damp(e.rz||0,e.a==='aim'?1:0,14,dt);
  if(e.a==='drop'&&i%3===1&&ds<190&&ds>85&&f.phase==='play'&&f.tp!=='谷'){e.a='aim';e.at=0;f.emit('sp_aim',{p:e.p.slice()})}if(e.a==='aim'&&e.at>.45){e.a='leap';e.at=0;f.emit('leap',{p:e.p.slice()})}
  if(ds<-28)bye(f,e)},
 // 甲虫: 背をこちらへ向けて前を飛ぶ。閉じる1.75秒 → 羽の間が光って震える → 一気に開いて腹が見える1.35秒の間に、3発の扇を1回 → 閉じる
 shell(f,e,dt){if(f.mode!=='rail')return bye(f,e);if(!e.armor){shell(f,e);e.op=0;e.pr=0;e.sf=0}const{i,sd}=e,t=e.t,u=t-2.0-i*1.1,g=f.lim(),x=Math.max(0,t-(e.ou??1e9));if(e.ou===undefined&&(t>11||(f.tp==='谷'||f.tp==='片付け')&&t>4))e.ou=t;
  const c=((u%CYC)+CYC)%CYC,act=u>0&&!x;const op=act&&c>1.75&&c<3.15?1:0;e.pr=act?sat((c-1.3)/.45)*(c<1.8?1:0):0;if(op&&!e.o0)f.emit('bt_open',{p:e.p.slice()});e.o0=op;e.op=damp(e.op,op,op?17:13,dt);e.gt=(e.gt??9)+dt;
  const cy=Math.floor(u/CYC);if(act&&c>2.30&&e.shot<=cy){e.shot=cy+1;if(f.tp!=='谷'&&f.B.length<7){e.gt=0;f.fan(e.p,1.9,3,13,0)}}
  const l=sd*Math.min(24,g[1]*.62)*Math.sin(t*.62+.5+i*2.6),v=lerp(48,9,smooth(.2,2.0,t))+4.5*Math.sin(t*.83+i)+x*x*46;f.rc=[lerp(520,98+i*24,smooth(0,2.0,t))+x*x*120,l,v];f.put(e,f.P(f.s+f.rc[0],l,v),dt);if(x>1.7)bye(f,e)},
 // トカゲ: 背の水晶だけを見せて壁に張り付く。灯りが当たると正体を出し、灯った結晶へ走って灯りを食べる。暗いまま近づくと飛びかかる
 crys(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{q,T}=e.z,G=f.g_,c=G.c[q.i];e.at+=dt;e.gl=damp(e.gl||0,e.a==='full'?1:0,5,dt);
  if(e.a==='leap'){const u=e.at/1.0;if(!e.to){const o=f.off(12,9);e.to=[f.l+f.vl*.45+o[0],f.h+f.vh*.4+o[1]];e.b0=[e.w.s,e.w.l,e.w.v]}const k=smooth(0,.95,u),S=lerp(e.b0[0],f.s-6-34*Math.max(0,u-1),Math.min(1,u)),l=lerp(e.b0[1],e.to[0],k),v=lerp(e.b0[2],e.to[1],k)+12*Math.sin(3.14*sat(u));f.rc=[S-f.s,l,v];f.put(e,f.P(S,l,v),dt);if(u>1.25)bye(f,e);return}
  if(e.a==='run')e.u=Math.min(1,e.u+dt/.95);const w=e.w=along(T,e.u),ds=w.s-f.s,p=mad(w.p,w.n,2.0);f.rc=[ds,w.l,w.v];f.put(e,p,0);e.p=p;e.wn=w.n;e.wd=w.d;const lit=lum(f,w.p)>.42||c.st===1;
  if(e.a==='hide'){if(lit&&ds<285&&c.st<2){e.a='show';e.at=0;f.emit('lz_show',{p})}else if(!lit&&ds<225&&ds>95&&f.phase==='play'&&f.tp!=='谷'){e.a='wake';e.at=0;f.emit('wake',{p})}}
  else if(e.a==='show'&&e.at>.32){e.a='run';e.at=0}
  else if(e.a==='run'&&e.u>=1){e.a='eat';e.at=0}
  else if(e.a==='eat'&&e.at>.55){e.a='full';e.at=0;if(c.st===1){c.st=0;c.T=0;e.ate=1;f.emit('lz_eat',{p:q.p.slice(),q})}}
  else if(e.a==='wake'){if(lit){e.a='show';e.at=0;f.emit('lz_show',{p})}else if(e.at>.5){e.a='leap';e.at=0;f.emit('leap',{p})}}
  if(ds<-30)bye(f,e)}};
// 糸を切る。落ちる途中で下の仲間の糸も切る
export function cut(f,e,V){if(e.a==='cut'||e.a==='leap')return;e.a='cut';e.at=0;e.V=V&&!V.done?V:null;e.vy=Math.min(e.vy,-14);f.score+=100;f.emit('sp_cut',{p:[e.p[0],e.p[1]+7,e.p[2]],e})}
// 自機の弾が糸を横切ったか
export function thread(f,b){if(b.w)return false;for(const e of f.E)if(e.k==='spider'&&(e.a==='drop'||e.a==='aim')&&e.hp>0&&!e.gone){const a=b.pp||b.p,z=b.p,dx=z[0]-a[0],dz=z[2]-a[2],x=e.p[0]-a[0],w=e.p[2]-a[2],u=sat((x*dx+w*dz)/(dx*dx+dz*dz||1)),y=lerp(a[1],z[1],u);if(Math.hypot(x-dx*u,w-dz*u)<(b.k?7:3.6)&&y>e.p[1]+5&&y<e.p[1]+(e.top-e.y)){cut(f,e,b.V);return true}}return false}
// 食べた灯りは、倒すと結晶へ返る
export function killed(f,e,V){if(e.k==='spider')f.emit('sp_down',{p:e.p.slice()});if(e.k==='beetle')f.emit('bt_down',{p:e.p.slice()});if(e.k==='lizard'){f.emit('lz_down',{p:e.p.slice()});const q=e.z.q;if(f.g_.c[q.i].st<2)light(f,q,4)}void V}
