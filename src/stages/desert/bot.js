// 検査と見本の自動の手に、柱の使い方を足す。腕が立つほど、溜め撃ちを敵ではなくひびへ当て、倒れて来る柱を避ける
// DESERT_BOT=ignore で「柱を使わない」手にする(ひびを狙わない)。約束2を測るため
import{sat}from'../../math.js';import{pieces,PL}from'./pillars.js';
const IG=globalThis.process?.env?.DESERT_BOT==='ignore';
const other=(f,b)=>{let g=null,m=1e9;for(const e of f.targets()){if(e.k==='post')continue;const s=f.proj(e.p);if(!s||s[2]<30||Math.abs(s[0])>.97||Math.abs(s[1])>.95)continue;const d=Math.hypot((s[0]-b.x)*1.78,s[1]-b.y)+s[2]*.0006;if(d<m){m=d;g=e}}return g};
export function bot(b,f,dt,O){const k=b.k,D=f.d_,X=f.X;b.pz=(b.pz||0)-dt;
 // 自分の前に倒れて来る柱・寄りかかった柱・砂の波
 if(b.av<=0){for(const q of D.W){if(q.st==='up')continue;const dead=q.st==='down'&&!q.lean;if(dead||b.pk===q.P.id)continue;const ds=q.P.s-f.s;if(f.mode==='rail'){if(ds<-70||ds>150)continue;for(const c of pieces(q,D.g))if(c.k){for(const u of[.2,.5,.8]){const p=[c.a[0]+(c.b[0]-c.a[0])*u,c.a[1]+(c.b[1]-c.a[1])*u,c.a[2]+(c.b[2]-c.a[2])*u],r=f.inv_(p);if(r[0]>2&&r[0]<95&&Math.hypot(r[1]-f.l,r[2]-f.h)<c.r+9){b.pk=q.P.id;if(b.r()<k.av+.1){b.ax=r[1]>f.l?-.95:.95;b.ay=q.lean?(q.P.sd*(b.ax>0?1:-1)<0?-.6:.7):.8;b.av=.7}break}}if(b.av>0)break}}if(b.av>0)break}
  if(X?.wv?.length)for(const w of X.wv)if(!w.sn&&w.r>120){w.sn=1;if(b.r()<k.av+.25){b.ax=b.x;b.ay=.95;b.av=1.1}}}
 if(IG){if(f.lks.length)f.lks=f.lks.filter(e=>e.k!=='post');if(b.g?.k==='post')b.g=other(f,b);if(!b.g)O.fire=false;return O}
 // ひびを狙うか: 溜まっていて、倒した先に相手がいる
 if(b.g?.k==='post'&&b.po!==b.g){b.g=b.po?.on?b.po:other(f,b)}
 if(f.ch>=1&&b.pz<=0&&!(b.po?.hp>0&&!b.po.gone&&b.po.on)){b.pz=.35+k.th;b.po=null;let m=-1e9;const crowd=b.near-f.E.filter(e=>e.k==='post'&&e.on).length,N=f.E.some(e=>e.k==='burrow'&&!(e.up>0)||e.k==='bull'),want=X?1:(crowd>=3||N?1:.25);
  if(b.r()<(.12+k.ch*1.15)*want)for(const e of f.E){if(e.k!=='post'||!e.on)continue;const s=f.proj(e.p);if(!s||Math.abs(s[0])>.93||Math.abs(s[1])>.93)continue;let v;if(X){v=e.hit?(e.hit(e)?5:-5):0;v-=Math.hypot(s[0]-b.x,s[1]-b.y)}else{const ds=e.q.P.s-f.s;if(ds<PL.T1*f.vs+30)continue;const bull=f.E.some(o=>o.k==='bull'&&Math.sign(o.rc?.[1]||0)===e.q.P.sd),inw=e.sd===e.q.P.sd;v=(inw?1:(bull&&crowd<4?1.6:.1))-Math.abs(ds-420)/200-Math.hypot(s[0]-b.x,s[1]-b.y)*.4}if(v>m){m=v;b.po=e}}if(X&&m<0)b.po=null}
 const o=b.po;if(o&&o.on&&o.hp>0&&!o.gone){b.g=o;b.th=Math.max(b.th,.05);const s=f.proj(o.p);b.pt=(b.pt||0)+dt;if(s&&f.ch>=1&&Math.hypot((s[0]-b.x)*1.78,s[1]-b.y)<.05+k.er*.5&&b.pt>.12){O.fire=false;b.pt=0;b.pz=1.1+k.th;b.po=null}else O.fire=true;if(b.pt>2.2){b.po=null;b.pt=0;b.pz=1.2}}else b.pt=0;
 return O}
