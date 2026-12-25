// 核: 水圧。撃った瞬間の自機の深さで、溜め弾とミサイルの爆発が変わる。浅い=広く弱い 深い=狭く強い
// 共通の Fight には手を入れず、この面で作られた1台にだけ上書きする
import{clamp,lerp,sat,dist}from'../../math.js';import{K}from'../../fight.js';
export const HD=13; // この高さ(m)だけ航路から離れると効き目が最大になる
export const depth=f=>clamp(f.h/HD,-1,1); // +1=いちばん浅い -1=いちばん深い
export const mk=t=>t>0?{t,R:lerp(1,1.7,t),S:lerp(1,.6,t)}:{t,R:lerp(1,.55,-t),S:lerp(1,2.4,-t)};
export const tune=f=>mk(depth(f));
// 装甲(潜水艦・炉)は鋭い爆発でないと通らない。やわらかい物(触手・群れ)は広い爆発で大きく揺すられる
const armK=t=>clamp(.16-1.05*t,.16,1),softK=t=>clamp(.34+.92*t,.24,1.22);
export function boom(f,p,t,V=f.vol(),h=null){V.tn=mk(t);f.burst(p,h,V)}
export function press(f){if(f.tnOn)return;f.tnOn=1;const{big,missile,damage}=f;
 f.big=(P,e,V)=>{V.tn=tune(f);big.call(f,P,e,V)};
 f.missile=(e,i,V,w)=>{V.tn??=tune(f);missile.call(f,e,i,V,w)};
 f.burst=(p,h,V=f.vol())=>{const q=V.tn||=mk(0),r=K.blastR*q.R;f.emit('cblast',{p,R:q.R,S:q.S,d:q.t});f.smash(p,r*.9,2);if(h)f.damage(h,10*q.S,V,p,1);for(const e of f.E)if(e!==h&&e.on&&e.hp>0&&!e.gone&&dist(e.p,p)<r+e.rad*.5)f.damage(e,5*q.S,V,e.p,1);wipe(f,p,r)};
 f.mhit=(b,p,h)=>{const q=b.V?.tn||mk(0),r=f.lo.ms*q.R;f.smash(p,r*.8,2);f.emit('mhit',{p,z:r,boss:!!h?.own,R:q.R,S:q.S,d:q.t});if(h)f.damage(h,b.d*q.S,b.V,p,4);for(const e of f.E)if(e!==h&&e.on&&e.hp>0&&!e.gone&&dist(e.p,p)<r+e.rad*.5)f.damage(e,b.d*.4*q.S,b.V,e.p,4);wipe(f,p,r)};
 f.damage=(e,n,V,p,k=0)=>{const t=V?.tn?.t??0;let m=1;if(e.arm)m=k===0?.24:k===3?.20:k===5?.34:k===1||k===4?armK(t):1;else if(e.soft)m=k===0?e.soft:k===3?.5:k===5?.6:k===1||k===4?softK(t):1;
  if(m<.5&&(k===1||k===4)&&f.t-(e.ck||-9)>.5){e.ck=f.t;f.emit('clang',{p:p||e.p,e})}damage.call(f,e,n*m,V,p,k)}}
const wipe=(f,p,r)=>{for(const b of f.B)if(dist(b.p,p)<r){b.gone=1;f.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}};
export const need=e=>e.arm?-1:e.soft?1:0;
