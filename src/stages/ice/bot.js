// 検査と見本の自動の手に、跳ね返しと雪庇の使い方を足す。ICE_BOT=ignore で「跳ね返りも雪崩も使わない」手にする
import{sub,dist,clamp}from'../../math.js';import{at,faceAt}from'./plan.js';import{trace,pick}from'./bounce.js';
const IG=globalThis.process?.env?.ICE_BOT==='ignore';
export function bot(b,f,dt,O){const G=f.g_,k=b.k,r=b.r,X=f.X;b.ox??=b.x;b.oy??=b.y;
 const use=k.sp<1.1?.38:k.sp<1.5?.58:k.sp<2.2?.88:1,see=p=>{const s=f.proj(p);return s&&s[2]>25&&Math.abs(s[0])<.97&&Math.abs(s[1])<.94?s:null},dodge=(T,x,y)=>{if(b.av>0)return;b.av=T;b.ax=x;b.ay=y};
 // 折れ光: 線が出たら、その場所から離れる
 b.rn||=new Set();const Z=[];for(const e of f.E){if(e.ray&&!e.ray.safe)Z.push(e.ray);if(e.wj)Z.push(e.wj)}if(X?.pl)for(const e of X.pl)if(e.ray)Z.push(e.ray);
 for(const q of Z){if(b.rn.has(q)||q.T-q.t>1.0-k.rt*.7)continue;b.rn.add(q);if(r()>k.av+.15)continue;if(r()<k.ro&&f.rcd<=0){b.rw=Math.max(0,q.T-q.t-.10);continue}const g=f.lim(),T=q.T-q.t+(q.on||.3)+.08;// 弾を避けている最中でも、線のある側にいれば逃げ直す
  if(b.av<T){const dl=f.l-(q.l??f.l);b.av=0;dodge(T,Math.abs(dl)>4&&Math.abs(f.l)<g[1]*.7?Math.sign(dl)*.85:f.l>0?-.8:.8,f.h>g[3]*.4?-.6:.6)}}
 // 雪崩: 右へ寄りすぎない
 if(G.av.length&&f.l>14&&k.av>.2&&r()<k.av*.2)dodge(.5,-.4,.3);
 b.aw=(b.aw||0)-dt;const bad=e=>e.k==='aegis'||e.k==='heart'&&!(X?.wk>0)||!IG&&e.k==='mirror'&&!e.al;
 if(IG){if(b.g&&(bad(b.g)||b.g.k==='lip')){b.g=null;let m=1e9;for(const e of f.targets()){if(bad(e)||e.k==='lip')continue;const s=see(e.p);if(s&&Math.hypot(s[0]-b.x,s[1]-b.y)<m){m=Math.hypot(s[0]-b.x,s[1]-b.y);b.g=e}}O.fire=!!b.g}return O}
 if(b.aw<=0){b.aw=.12+k.th*.6;const old=b.mt_;b.mt_=null;
  if(X?.pl){if(X.act==='fight'&&!(X.wk>0)){let m=1e9;for(const e of X.pl){if(!e.al)continue;const s=see(e.p);if(!s)continue;const d=Math.hypot(s[0]-b.ox,s[1]-b.oy)-(old?.e===e?.4:0);if(d<m){m=d;b.mt_={e,p:()=>e.p}}}if(b.mt_&&b.mt_.e!==old?.e&&r()>use)b.mt_=null,b.aw=.7}}
  else if(f.mode==='rail'){let m=1e9;// 盾の機械の鏡像を狙う: 壁の向こうの、同じ距離だけ離れた点
   for(const e of f.E){if(e.k!=='aegis'||e.hp<=0||!e.rc||e.t<1.6)continue;const[ds,l,v]=e.rc,sd=e.sw,w=at(f.C.main,clamp(f.s+ds,0,f.end)).w,u=(w-sd*f.l)/((2*w-sd*l)-sd*f.l),s0=f.s+ds*u;if(!faceAt(s0,sd,-8))continue;const P=()=>{const q=e.rc,W=at(f.C.main,clamp(f.s+q[0],0,f.end)).w;return f.P(f.s+q[0],sd*(2*W-sd*q[1]),q[2])},s=see(P());if(!s)continue;const d=Math.hypot(s[0]-b.ox,s[1]-b.oy)+ds*.0008-(old?.e===e?.5:0);if(d<m){m=d;b.mt_={e,p:P}}}
   if(b.mt_&&b.mt_.e!==old?.e&&r()>use){b.mt_=null;b.aw=.9}
   // 雪庇: 下に砲台がいる時に撃つ
   if(!b.mt_&&f.E.filter(e=>e.k==='crawl').length>=3&&!G.av.length)for(const e of f.E)if(e.k==='lip'&&e.on&&e.rc[0]>110&&e.rc[0]<430&&see(e.p)&&r()<use){b.mt_={e,p:()=>e.p};break}}}
 const q=b.mt_;if(q&&(q.e.hp<=0||q.e.gone)||q&&X?.pl&&!q.e.al)b.mt_=null;
 if(b.mt_&&b.av<=0&&!(f.beam&&b.bk?.go)){const s=f.proj(b.mt_.p());if(s){const ex=k.er*.55*Math.sin(f.t*1.7+b.rn.size),dx=(s[0]+ex-b.ox)*1.78,dy=s[1]+ex*.5-b.oy,d=Math.hypot(dx,dy),m=Math.min(d,k.sp*dt*2);b.x=b.ox+(d>1e-4?dx/d*m/1.78:0);b.y=b.oy+(d>1e-4?dy/d*m:0);O.x=b.x;O.y=b.y;O.fire=true;O.ms=false;if(!f.beam)O.sp=O.sp&&f.lz?true:false;const near=d<.10+k.er;if(f.ch>=1&&near&&r()<k.ch*.25)O.fire=false}}
 else if(b.g&&bad(b.g)&&!(f.beam&&b.bk?.go)){// 使える板や面がない間は、盾を撃たずにほかを狙う(下手な手はそのまま撃ってしまう)
  if((b.hw=(b.hw||0)-dt)<=0){b.hw=.5+k.th*1.5;b.hs=r()<use}
  if(b.hs){let m=1e9,g=null;for(const e of f.targets()){if(bad(e)||e.k==='lip'||e.k==='mirror')continue;const s=see(e.p);if(s&&Math.hypot(s[0]-b.x,s[1]-b.y)<m){m=Math.hypot(s[0]-b.x,s[1]-b.y);g=e}}if(g)b.g=g;else if(b.g.k==='mirror')O.fire=false}}
 b.ox=b.x;b.oy=b.y;return O}
