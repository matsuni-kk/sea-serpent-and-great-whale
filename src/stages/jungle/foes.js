// 密林の敵の動き。織り手=蔓に隠れて待つ(焼けるまで狙いが付かない) / 種子機=風に乗って流れてくる群れ / 鍬形=枯れ蔓を背負った大型機(火をつけるまで装甲が効く)
import{lerp,clamp,sat,smooth,dist,add,mul,mad,norm,cross}from'../../math.js';
export const WAKE=.7; // 飛びかかる前に目が光る秒
export const think={
 // q0=蔓の節。燃えずに近づくと、目が光り、0.7秒後に飛びかかる
 weave(f,e,dt){const n=e.n0,W=f.g_.F,ds=n.s-f.s;e.rc=null;
  if(e.a==='leap'){e.at+=dt;const u=e.at/.95;if(!e.to){const o=f.off(21,14);e.to=[f.l+f.vl*.45+o[0],f.h+f.vh*.4+o[1]]}const k=smooth(0,.95,u),S=lerp(n.s,f.s-6-34*Math.max(0,u-1),Math.min(1,u)),l=lerp(n.l,e.to[0],k),v=lerp(e.v0,e.to[1],k)+13*Math.sin(3.14*sat(u));f.rc=[S-f.s,l,v];f.put(e,f.P(S,l,v),dt);if(u>1.25){e.gone=1;f.lost(e)}return}
  const p=f.P(n.s,n.l,e.v0);e.p=p;e.f=mul(f.dir(n.s),-1);if(e.bn){e.gone=e.t>(e.tb??=e.t+1.5)?1:0;return}
  if(ds<-30){e.gone=1;f.lost(e);return}
  if(e.a==='hide'&&ds<f.vs*(1.74-.12*(e.j||0))&&ds>f.vs*.9&&f.phase==='play'){e.a='wake';e.at=0;f.emit('wake',{p})}
  if(e.a==='wake'&&(e.at+=dt)>WAKE){e.a='leap';e.at=0;e.on=true;f.emit('leap',{p})}},
 // 風上から入って、風下へ流れながら群れる
 glide(f,e,dt){const W=f.g_.F,{i,n}=e,t=e.t-i*.10,u=Math.max(t,0);e.w0??=(Math.abs(W.wl||0)>.25?Math.sign(W.wl):e.sd||1);const k=i-(n-1)/2,s=e.w0,q=smooth(0,1.7,u),ds=lerp(210,104+Math.abs(k)*6,q)+12*Math.sin(u*.7+i*1.3),l=s*(-104+u*21)+k*9*s+7*Math.sin(u*1.4+i),v=12+13*Math.sin(u*.8+i*.9)+(1-q)*42+(i%3-1)*6;f.gun(e,u,i%2?[2.1+i*.12,4.4+i*.12]:[2.9+i*.12]);return[ds,l,v,8.4]}};
// 風下で待つ敵が隠れている蔓を、近づいたら置く
export function place(f){const G=f.g_,W=G.F;while(W.gi<W.L.G.length&&W.L.G[W.gi].s<f.s+760){const g=W.L.G[W.gi++];g.fo.forEach((o,j)=>{if(o.n.s>f.s+60)f.unit('weave',{m:'weave',n0:o.n,nd:o.n.i,v0:o.v,a:'hide',at:0,j,on:false,p:f.P(o.n.s,o.n.l,o.v)})})}}
// 鍬形の装甲: 火がつくまでは、与えた量の3割しか通らない。燃えている間は毎秒14減る
export function stag(f,dt){for(const e of f.E)if(e.k==='stag'){e.h_??=e.hp;if(e.fb?.size&&!e.fr){e.fr=4.5;f.emit('lit',{p:e.p.slice()})}if(e.fr>0){e.fr-=dt;f.damage(e,14*dt,null,e.p,1)}else if(e.fr===undefined&&e.hp<e.h_)e.hp+=(e.h_-e.hp)*.7;e.h_=e.hp}}
