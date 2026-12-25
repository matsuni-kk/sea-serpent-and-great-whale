// 危険の先読み。3種類だけを、本当に間に合わなくなる手前で知らせる。
//  pull  このまま飛ぶと岩・建物・海面に当たる。dir=逃げる向き[右,上] t=当たるまでの秒 d=距離m p=当たる点
//  wall  行く手を塞ぐ壊せる壁に穴がない。dir=開いた所(なければ照準)の向き p=撃つ点 gap=通れる開口の中心(なければnull)
//  brake いまの速さでは、舵をいっぱいに切っても次の曲がりを抜けられない。dir=[曲がる向き,0]
// 出す条件を満たして2回続いたら始め、消える条件が続いたら終える(ちらつかせない)
import{at,DS}from'./course.js';import{clamp,add,sub,mul,mad,dot,cross,norm,sat}from'./math.js';
export const W={pull:.95,pullMin:.12,wall:2.1,brake:1.9,react:.3,slack:.28,edge:7}; // それぞれ何秒先まで見るか、人の反応の秒数、曲がりで壁に残す余裕(m)
// 開口を探す格子。照準に近い順に見て、見つかれば打ち切る
const GRID=[];for(let l=-54;l<=54;l+=3)for(let v=-42;v<=48;v+=3)GRID.push([Math.hypot(l,v),l,v]);GRID.sort((a,b)=>a[0]-b[0]);
export class Warn{
 constructor(S){this.S=S;this.reset()}
 reset(){this.on={};this.c={};this.T=0;this.k=0;this.turn=null;this.gapT=0;this.gap=null}
 set(k,w,dt){const c=this.c[k]||(this.c[k]={n:0,off:0});if(w){c.n++;c.off=0;if(this.on[k])Object.assign(this.on[k],w);else if(c.n>=2){this.on[k]={...w,age:0};this.S.emit('warn',{kind:k,dir:w.dir,sec:w.t})}}else{c.n=0;c.off+=dt;if(this.on[k]&&c.off>.16){delete this.on[k];this.S.emit('warnend',{kind:k})}}}
 clear(){for(const k in this.on)this.S.emit('warnend',{kind:k});this.reset()}
 step(dt){const S=this.S;if(S.phase!=='race'||S.dead>0||S.invul>0){if(Object.keys(this.on).length)this.clear();this.turn=null;return}
  for(const k in this.on)this.on[k].age+=dt;if((this.T-=dt)>0)return;const h=1/24;this.T+=h;this.set('pull',this.pull(),h);if((this.k^=1)){this.set('brake',this.bend(),h*2);this.set('wall',this.wall(),h*2)}}
 // いまの曲がり方のまま進んだ弧を、岩と建物にぶつかるまでたどる
 pull(){const S=this.S,v=S.v;let p=S.p,d=S.vd,yr=S.yr,pr=S.pr,t=0;const f=S.fwd(),w=.5;d=norm(add(mul(d,1-w),mul(f,w)));
  for(let i=0;i<24&&t<W.pull;i++){const c=S.full(p),st=clamp((c-3)*.8/v,.02,.09);t+=st;const c1=Math.cos(yr*st),s1=Math.sin(yr*st);d=norm([d[0]*c1-d[2]*s1,clamp(d[1]+pr*st,-.8,.8),d[2]*c1+d[0]*s1]);p=mad(p,d,v*st);
   if(S.full(p)<2.6){if(t>W.pull)return null;const n=S.normal(p),r=norm(cross(S.vd,[0,1,0])),hit=-dot(n,d);if(hit<.16&&t>.35)return null; // 浅くかすめるだけなら出さない(壁際は技)
    // 逃げる向きは、当たる点のまわりで実際に開いている側
    const u=cross(r,S.vd);let x=0,y=0;for(let k=0;k<8;k++){const a=k*.7854,q=add(mul(r,Math.cos(a)*30),mul(u,Math.sin(a)*30)),o=clamp(S.full(add(p,q)),-15,30);x+=Math.cos(a)*o;y+=Math.sin(a)*o*.8}
    const l=Math.hypot(x,y),L=l>8?[x/l,y/l]:[Math.sign(S.at.k)||1,0];
    // 反応してから舵いっぱいで逃げるのに要る時間と比べ、まだ余裕があるうちは黙っている
    let o=60;for(const z of[8,16,28,42])if(S.full(add(p,add(mul(r,L[0]*z),mul(u,L[1]*z))))>5){o=z;break}if(t>W.slack+Math.sqrt(2*o/(v*S.yawMax(v,S.braking))))return null;return{dir:L,t,d:Math.round(v*t),p}}}
  return null}
 // 谷の中心線に沿った座標で、舵いっぱいの曲がりを先に飛んでみる。壁に残す余裕を割るならブレーキが要る
 bend(){const S=this.S,ln=S.line,m=ln?S.C.lines[ln]:S.C.main,l=m,s0=ln?(S.s-l.s0)/(l.s1-l.s0)*l.L:S.s,a=at(m,s0),v=S.v,mx=S.yawMax(v,false);let lat=-(S.p[0]-a.x)*a.hz+(S.p[2]-a.z)*a.hx,s=s0,e=Math.asin(clamp(-S.vd[0]*a.hz+S.vd[2]*a.hx,-1,1)),t=0,K=0,yr=S.yr;const st=.07;
  for(;t<2.2;t+=st){const q=at(m,Math.min(m.L-1,s)),k=q.k;if(Math.abs(k*v)>Math.abs(K)){K=k*v;this.kt=t}if(t>W.react){const want=clamp(k*v+3.2*(clamp(-(lat+Math.sign(k)*-(q.w-30)*.45*sat(Math.abs(k)*600))/(v*.55),-.35,.35)-e),-mx,mx);yr+=(want-yr)*(1-Math.exp(-9*st))}
   s+=v*Math.cos(e)*st/Math.max(.4,1-k*lat);lat+=v*Math.sin(e)*st;e+=(yr-k*v)*st;const w=(q.t===1&&!ln?41:q.w)-W.edge;if(Math.abs(lat)>w&&t>.3&&Math.sign(lat)===-Math.sign(K)&&Math.abs(K)>mx*.75){this.turn={dir:Math.sign(K),need:2,t,k:K/mx,ln,s0};return S.braking?null:{dir:[Math.sign(K),0],t,d:Math.round(v*t),p:null}}
   if(t>W.brake)break}
  this.turn=Math.abs(K)>mx*.8&&this.kt>.35?{dir:Math.sign(K),need:1,t:this.kt,k:K/mx,ln,s0}:null;return null}
 // 行く手の壊せる壁。飛ぶ先が塞がっていれば撃つ点を、開いた所があればその位置も返す
 wall(){const S=this.S,f=S.vd;let O=null,T=W.wall;for(const o of S.lay.obs){if(!o.alive||o.kind==='mine')continue;const den=f[0]*o.hx+f[2]*o.hz;if(den<.3)continue;const t=((o.x-S.p[0])*o.hx+(o.z-S.p[2])*o.hz)/(den*S.v);if(t>.12&&t<T){const c=mad(S.p,f,t*S.v);if(Math.hypot(c[0]-o.x,c[2]-o.z)<o.R+25){T=t;O=o}}}
  if(!O){this.gap=null;return null}const o=O,p=mad(S.p,f,T*S.v),near=[];for(const q of o.pc)if(q.a)near.push([o,q]);const free=c=>{let d=1e9;for(const[,q]of near){const e=Math.hypot(-(c[0]-q.x)*o.hz+(c[2]-q.z)*o.hx,c[1]-q.y)-q.rad;if(e<d)d=e}return d};
  // 水平のまま通れるなら1、機体を立てれば通れる縦の隙間なら2
  const pass=(c,m)=>{const e=free(c);if(e>6.6+m)return 1;return e>2.8+m*.5&&free([c[0],c[1]+6.5,c[2]])>1.2&&free([c[0],c[1]-6.5,c[2]])>1.2?2:0};
  if(pass(p,0)){this.gap=null;return null}
  let g=this.gap;if(!g||g.o!==o||(this.gapT-=1/12)<=0||!pass(g.p,-.6)){this.gapT=.3;g=null;let b=1e9;for(const[D,l,v]of GRID){if(D>=b)break;const c=[p[0]-o.hz*l,p[1]+v,p[2]+o.hx*l];const k=pass(c,.3);if(!k||S.full(c)<5.5)continue;const e=D+(k===2?16:0);if(e>=b)continue;b=e;g={o,p:c,D,k}}this.gap=g}
  const r=norm(cross(f,[0,1,0])),w=g?sub(g.p,p):[0,0,0],x=dot(w,r),y=w[1],n=Math.hypot(x,y)||1;return{dir:g?[x/n,y/n]:[0,0],t:T,d:Math.round(S.v*T),p,o,gap:g?.p||null,slit:g?.k===2}}
}
