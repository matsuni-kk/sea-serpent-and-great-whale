// 街・橋の形を、描画の塊(遠景/近景/小物)へまとめる。d0〜d1 は塊の箱までの距離で、この間だけ描く。
import{Geo}from'./geo.js';import{tower,backTower}from'./citytower.js';import{ground}from'./cityground.js';import{at}from'./course.js';import{bridge}from'./bridges.js';import{skyMesh}from'./skyway.js';
export const NEAR=225,GND=200,BRG=260;
export function cityMeshes(field,lay){const out=[],c=lay.city;
 const push=(G,d0,d1,cb)=>{if(!G.k)return;const o=G.b0?G.out(true):G.out();out.push({...o,d0,d1,cb:cb||[o.lo,o.hi]});return o};
 const pair=(F,N,d)=>{const n=N.out(true),cb=[n.lo,n.hi];push(F,d,1e9,cb);if(N.k)out.push({...n,d0:0,d1:d,cb})};
 // 作業用の入れ物は塊ごとに作らず使い回す(読み込み時間の大半が確保と写しだった)
 const SF=new Geo(1<<16),SN=new Geo(1<<18);SF.b0=SN.b0=true;const back=new Map();
 for(const T of c.towers){if(T.front){const F=SF.reset(),N=SN.reset();tower(T,F,N,null);pair(F,N,NEAR)}
  else{const k=Math.floor(T.s/420)+'_'+T.sd;if(!back.has(k))back.set(k,new Geo(16384));backTower(T,back.get(k),null)}}
 for(const G of back.values())push(G,0,1e9);
 // 地面。隣り合う区画の水際線を渡して段差を閉じる
 const m=field.course.main,yaw=(l,s)=>{const p=at(l,s);return Math.atan2(-p.hz,p.hx)},S=c.ground;S.forEach((g,i)=>{const p=S[i-1],n=S[i+1];g.pe=p&&p.sd===g.sd?p.edge:undefined;g.ne=n&&n.sd===g.sd?n.edge:undefined;g.bk=c.towers.filter(T=>!T.front&&T.sd===g.sd&&T.s>g.s0-60&&T.s<g.s1+60);g.lo=g.pe??g.edge;g.hi=g.ne??g.edge});
 for(const g of S){const F=SF.reset(),N=SN.reset();ground(m,g,F,N,yaw);pair(F,N,GND)}
 for(const q of lay.bridges){const F=SF.reset(),N=SN.reset();bridge(q,F,N,null);pair(F,N,BRG)}
 for(const q of c.sky){const F=SF.reset(),N=SN.reset();skyMesh(q,F,N);pair(F,N,BRG)}
 return out}
