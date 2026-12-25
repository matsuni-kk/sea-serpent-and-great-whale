// 検査と見本の自動の手に、瓦礫の使い方を足す。腕が立つほど、溜め撃ちを瓦礫に重ね、陰に入り、投石を撃ち返す
// MOON_BOT=ignore で「瓦礫を使わない」手にする(壊せる物を狙わず、溜め撃ちも瓦礫へ向けない)。約束2を測るため
import{sat}from'../../math.js';
const IG=globalThis.process?.env?.MOON_BOT==='ignore';
const near=(f,b,no)=>{let g=null,m=1e9;for(const e of f.targets()){if(no(e))continue;const s=f.proj(e.p);if(!s||s[2]<30||Math.abs(s[0])>.97||Math.abs(s[1])>.95)continue;const d=Math.hypot((s[0]-b.x)*1.78,s[1]-b.y)+s[2]*.0006;if(d<m){m=d;g=e}}return g};
export function bot(b,f,dt,O){const k=b.k,G=f.g_;
 const u=k.ch,av=k.av,fly=G.K.filter(c=>c.st==='fly'&&c.t>.6);b.wz=(b.wz||0)-dt;
 // 砲撃の輪・落ちて来る柱・貨物の灯り: 気づいたら外へ動く
  if(b.zk===undefined)b.zk=new Set();for(const z of G.Z){if(b.zk.has(z.id)||z.T-z.t>(z.col?1.5:1.0)-k.rt*.4)continue;b.zk.add(z.id);if(b.r()>av+.12)continue;const g=f.lim();if(z.col){// すき間を探す
    const C=G.Z.filter(o=>o.col&&Math.abs(o.T-o.t-(z.T-z.t))<.6);let bl=f.l,m=-1e9;for(let l=-g[0]+2;l<g[1]-1;l+=4){const s=Math.min(...C.map(o=>Math.abs(o.l-l)-o.r))*1-Math.abs(l-f.l)*.12;if(s>m){m=s;bl=l}}b.ax=bl/(bl>0?g[1]:g[0])/1.2;b.ay=b.y;b.av=z.T-z.t+.05} // 着弾まですき間に居続ける
   else if(Math.hypot(f.l-z.l,f.h-z.v)<z.r+7&&b.av<=0){b.ax=f.l>=z.l?(f.l>g[1]*.6?-.9:.95):(f.l<-g[0]*.6?.9:-.95);b.ay=f.h>4?-.5:.7;b.av=.7}}
 for(let i=0;i<3;i++)if(G.ln[i]>0&&G.ln[i]<1.15-k.rt*.5&&b.av<=0){const L=[[-21,-2],[0,3],[21,-2]][i];if(Math.hypot(f.l-L[0],f.h-L[1])<12){const K=i+'|'+(G.ri);if(b.lk===K)continue;b.lk=K;if(b.r()<av+.1){b.ax=i===0?.15:i===2?-.15:(f.l>0?.75:-.75);b.ay=.7;b.av=.75}}}
 if(IG){if(b.g?.src||b.g?.k==='pod'){b.g=near(f,b,e=>e.src||e.k==='pod');if(!b.g)O.fire=false}
  // 瓦礫が前にあれば溜め撃ちを放さない(弾を瓦礫に当てない)
  if(!O.fire&&f.ch>=1&&G.K.some(c=>c.st==='fly'))O.fire=true;return O}
 // 溜め撃ちを瓦礫に重ねる: 溜まっていて、前に瓦礫があり、撃つ相手(まとまった群れ・装甲・ボス)がいる
 const X=f.X,big=b.g&&(b.g.own||b.g.heavy||b.g.k==='dozer'),want=big||b.near>=4;if(f.ch>=1&&fly.length&&want&&b.wz<=0&&b.g&&!b.g.src){b.wz=.35+k.th*1.5;if(b.r()<u*(big?1:.7)+.05)O.fire=false}
 // ボスが溜めている間は、溜め撃ちを優先してビームを控える
 if(X?.m==='chg'&&fly.length&&u>.3&&!f.lz)O.sp=false;
 return O}
