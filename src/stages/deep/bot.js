// 検査と題名画面の自動の手に、海の中だけの判断を足す: 捕まえてから深さを変えて放す・危険な層から離れる
import{clamp}from'../../math.js';import{depth,need}from'./pressure.js';import{threats}from'./foes.js';
const USE={初めて:.10,下手:.45,普通:.88,上手:1},OFF=(globalThis.process?.env||{}).GIM==='0';
const lv=k=>k.sp<1.1?'初めて':k.sp<1.5?'下手':k.sp<2.2?'普通':'上手';
export function hand(b,f,dt,O){const k=b.k,r=b.r,use=OFF?0:USE[lv(k)];if(f.phase!=='play')return O;
 // 危険: 気づいた物だけ、いちばん近い空きへ逃げる
 if(b.av<=0){const L=threats(f);let hit=null;for(const q of L){if(q[3]||b.sn.has(q[2])||q[0]>1.25-k.rt*.55||q[0]<.12)continue;if(!q[1](f.l,f.h)){continue}b.sn.add(q[2]);if(r()>k.av+.06)continue;hit=q;break}
  if(hit){if(r()<k.ro*.8&&f.rcd<=0){b.rw=Math.max(0,hit[0]-.2)}else{const g=f.lim();let m=1e9,bx=0,by=0;for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){const l=i<0?i/3*g[0]*.95:i/3*g[1]*.95,h=j<0?j/2*g[2]*.8:j/2*g[3]*.8;let c=Math.hypot(l-f.l,(h-f.h)*1.1);for(const q of L)if(q[1](l,h))c+=q===hit?400:90;if(c<m){m=c;bx=l<0?l/g[0]:l/g[1];by=h<0?h/g[2]:h/g[3]}}b.ax=bx/1.2;b.ay=by/1.25;b.av=Math.max(.25,hit[0]+.06)}}}
 // 深さの持ち替え: 捕まえたまま必要な深さまで動いて放す
 const L=f.lks;b.sw=(b.sw||0)-dt;
 if(!b.dp&&f.mh&&L.length>=Math.min(3,Math.floor(f.tb+.01)||1)&&b.sw<=0&&!f.beam?.cl){let w=0;for(const e of L)w+=need(e)||(e.k==='fish'?1:0);const n=w>0?1:w<0?-1:0;b.sw=.9+k.th;if(n&&r()<use&&depth(f)*n<.7)b.dp={n,t:0}}
 if(b.g?.arm&&b.mt<=0&&b.mw<=0&&!f.lz&&f.tb>=3){b.mw=.4+k.th;if(r()<k.ms)b.mt=.45+k.th}
 if(b.dp){const D=b.dp;D.t+=dt;if(!L.length||D.t>1.5||b.av>0&&D.t>.8){b.dp=null;b.mt=0;O.ms=false}else if(depth(f)*D.n>.82){b.dp=null;b.mt=0;O.ms=false}else{O.ms=true;b.mt=Math.max(b.mt,.05);if(b.av<=0){const ox=b.ox??b.x,oy=b.oy??b.y,ty=D.n*.82,m=k.sp*dt*2,d=ty-oy;b.x=ox;b.y=oy+Math.sign(d)*Math.min(Math.abs(d),m);O.x=b.x;O.y=b.y}O.sp=false}}
 // 溜め弾: 深さが合わない相手には放さず、撃ち続ける
 if(use&&!O.fire&&f.ch>=1&&b.g){const n=need(b.g)||(b.g.k==='fish'?1:0);if(n&&depth(f)*n<.15&&r()<use){O.fire=true;b.sh=0}}
 // 熱水の柱: 3秒前から見えている止まった物なので、気づいた柱の中へは照準を持って行かない。気づく割合は腕前で変える
 if(f.mode==='rail'){b.vk||=new Map();const g=f.lim(),lo=l=>l<0?l/g[0]:l/g[1],lt=clamp(O.x*1.2,-1,1)*(O.x<0?g[0]:g[1]),V=[];for(const q of threats(f)){if(!q[3]||q[0]>2.4-k.rt)continue;if(!b.vk.has(q[2]))b.vk.set(q[2],r()<.62+.38*k.av);if(b.vk.get(q[2]))V.push(q)}
  if(V.some(q=>q[1](lt,0)||q[1](f.l,0)||q[0]<.5&&(lt-q[4])*(f.l-q[4])<0)){let m=1e9,B=0;for(let i=-8;i<=8;i++){const l=i<0?i/8*g[0]*.97:i/8*g[1]*.97;let c=Math.abs(l-lt)*.6+Math.abs(l-f.l)*.5;for(const q of V)c+=(q[1](l,0)?420/(.6+q[0]):0)+(q[0]<.6&&(l-q[4])*(f.l-q[4])<0?260:0);if(c<m){m=c;B=l}}O.x=clamp(lo(B)/1.2,-1,1);b.x=O.x}}
 if(b.sn.size>4000)b.sn.clear();b.ox=b.x;b.oy=b.y;return O}
