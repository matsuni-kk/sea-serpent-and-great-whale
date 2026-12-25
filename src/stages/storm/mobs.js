// 道中だけの敵3種類の動き(描画なし)。ffish=波から跳ねるトビウオ型の飛翔体 / bmine=気球で吊られた機雷の連なり / msub=波の谷から浮く潜水艇
// 共通の約束: 谷の間と、近くの弾が7発以上ある時は攻めない。飛び込む・撃つ前は0.55秒以上の合図を出す。e.wj=当たる場所と時刻
import{clamp,lerp,sat,smooth,dist}from'../../math.js';import{height}from'./wave.js';
export const UNITS={ffish:{hp:2,rad:8.5,pt:100},bmine:{hp:3,rad:8.5,pt:150},msub:{hp:24,rad:13,pt:800}};
const calm=f=>f.tp!=='谷'&&f.B.length<7&&f.phase==='play',bye=(f,e)=>{if(!e.gone){e.gone=1;e.wj=null;f.lost(e)}},go=(f,e,ds,l,v,dt)=>{f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt)};
// 航路の高さから測った、その場所の水面
export const sea=(f,ds,l)=>{const p=f.P(f.s+ds,l,0);return height(p[0],p[2],f.g_.G)-p[1]};
const back=k=>{const q=k-1;return 1+2.4*q*q*q+1.4*q*q}; // 行き過ぎて戻る
const CY=2.5,PRE=.42,FL=1.55; // 1回跳ねる周期 水面が盛り上がる時間 飛んでいる時間
export const think={
 // 飛翔体: 横に並んで、端から順に波を破って跳ねる。飛んでいる間だけ撃てる。山の頂上で一列にそろうので、そこを薙ぐと全部落ちる。3回目は何体かが自機へ飛び込む
 leap(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=e.t-(sd>0?i:n-1-i)*.13-.15,c=Math.floor(u/CY),a=u-c*CY,k0=i-(n-1)/2;e.on=false;
  if(e.jp){const j=e.jp,w=e.wj;j.u+=dt;if(j.u<j.W){e.pre=j.u/j.W;const v=sea(f,j.ds,j.l);j.v=v;go(f,e,j.ds,j.l,v-3,dt);if(w)w.t=j.u;return}
   const k=(j.u-j.W)/j.T,q=Math.min(k,1.7);if(!j.go){j.go=1;e.pre=0;f.emit('ff_leap',{p:f.P(f.s+j.ds,j.l,j.v),big:1})}e.fly=Math.max(.01,Math.min(k*.62,1));e.dive=1;e.on=k>.04;if(w)w.t=j.u;go(f,e,lerp(j.ds,0,q),lerp(j.l,j.tl,q),lerp(j.v,j.th,q)+22*4*q*(1-q),dt);
   if(k>=1&&!j.did){j.did=1;e.wj=null;if(f.phase==='play'&&Math.hypot(f.l-j.tl,f.h-j.th)<6.2){f.why='飛翔体';f.hurt(1,f.p);f.why=null}}if(k>1.35)bye(f,e);return}
  if(u<0){e.fly=0;e.pre=0;go(f,e,190,k0*12.5,-60,dt);return}
  if(c>2){bye(f,e);return}const ds=168+(i%2)*13+14*sat((a-PRE)/FL)+(1-smooth(0,1,u/1.2))*70,l=k0*12.5+sd*(c-1)*9+4*Math.sin(u*1.1+i),vs=sea(f,ds,l);
  if(c===2&&!e.jd&&i%3===1&&a<.1){e.jd=1;let m=0;for(const o of f.E)if(o.wj)m++;if(calm(f)&&m<2){const g=f.lim();e.jp={u:0,W:.62,T:.95,ds,l,v:vs,tl:clamp(f.l+f.vl*.45,-g[0],g[1]),th:clamp(f.h+f.vh*.3,-g[2],g[3])};e.wj={t:0,T:1.57,on:.12,l:e.jp.tl,h:e.jp.th};e.fly=0;f.emit('ff_warn',{p:f.P(f.s+ds,l,vs)});return}}
  if(a<PRE){if(e.st!==c){e.st=c;f.emit('ff_rise',{p:f.P(f.s+ds,l,vs)})}e.pre=a/PRE;e.fly=0;e.v0=vs;go(f,e,ds,l,vs-3,dt);return}
  e.pre=0;const k=(a-PRE)/FL;if(k>=1){if(e.fly>0){e.fly=0;f.emit('ff_in',{p:f.P(f.s+ds,l,vs)})}go(f,e,ds,l,vs-8,dt);return}
  if(!(e.fly>0))f.emit('ff_leap',{p:f.P(f.s+ds,l,vs)});e.fly=Math.max(.01,k);e.on=k>.03&&k<.97;go(f,e,ds,l,Math.max(vs+1-6*smooth(.93,1,k),lerp(e.v0,vs,smooth(.5,1,k))+(31+3*(i%3))*4*k*(1-k)),dt)},
 // 機雷: 海からふくらみながら上がり、綱でつながった列になって行く手に掛かる。端を撃つと火が綱を伝って全部へ、真ん中を撃つと両側へ割れて早く道が空く
 hang(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e;if(e.s0===undefined){e.s0=f.s+660+i*9;e.on=false}const u=e.t-i*.11,k0=i-(n-1)/2,ds=e.s0-f.s,l=k0*12*sd+2.2*Math.sin(e.t*.8+i*.7);
  const up=u<0?0:back(sat(u/.95));if(u>0&&!e.up){e.up=1;f.emit('bm_up',{p:f.P(f.s+ds,l,sea(f,ds,l)),i})}e.gr=up;e.on=u>.7&&ds>12;const v0=4+k0*3.4+1.7*Math.sin(e.t*1.55+i*.9),v=Math.max(sea(f,ds,l)+10,v0);e.hv=e.hv===undefined?v:e.hv+(v-e.hv)*(1-Math.exp(-5*dt));go(f,e,ds,l,lerp(sea(f,ds,l)-9,e.hv,up),dt);if(ds<-26)bye(f,e)},
 // 潜水艇: 深さをほぼ保って走る。波の谷では司令塔が水から出て、山が来ると沈む。出ている間だけ弾が通る。撃つのも出ている間だけで、0.6秒前から塔が灯る
 surf(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=Math.max(0,e.t-i*.55),x=Math.max(0,e.t-13),ds=lerp(470,172+i*34,smooth(0,2.2,u))+x*x*40,l=(i-(n-1)/2)*42+sd*9*Math.sin(u*.45+i*2),w=sea(f,ds,l);
  if(e.y===undefined){e.y=w-22;e.w=w;e.gw=1.3+i*.9;e.ex=0;e.gt=9}const tg=w-(u<1?20*(1-u):0)-x*14+1.5;e.y+=(tg-e.y)*(1-Math.exp(-(tg<e.y?3.4:1.25)*dt));if(dt>0){e.dw=(w-e.w)/dt;e.w=w}
  const T=e.y+9.5-w,out=T>2.5;if(out&&!e.out)f.emit('ms_up',{p:f.P(f.s+ds,l,w),n:e.no=(e.no||0)+1});else if(!out&&e.out)f.emit('ms_in',{p:f.P(f.s+ds,l,w)});e.out=out;e.T=T;e.ot=out?(e.ot||0)+dt:0;e.on=out&&u>.5;e.gt+=dt;go(f,e,ds,l,e.y,dt);
  if(!out){e.wd=null}else if(!e.wd&&(e.gw-=dt)<=0&&u>2&&x<=0&&calm(f))e.wd={t:0};
  if(e.wd){e.wd.t+=dt;if(e.wd.t>=.6){e.wd=null;e.gw=f.tp==='山'?3.0:3.8;e.gt=0;if(calm(f)){f.fan([e.p[0],e.p[1]+9,e.p[2]],1.85,3,15,0);f.emit('ms_fire',{p:[e.p[0],e.p[1]+9,e.p[2]]})}}}if(x>1.6)bye(f,e)}};
// 倒れた時。機雷の火は、綱でつながった隣へ0.17秒ずつ遅れて移る。続くほど大きく、近くの敵と敵弾も巻き込む
export function killed(f,e,V){
 if(e.k==='bmine'){const c=e.cc||0;f.emit('bm_boom',{p:e.p.slice(),c});f.score+=60*c;f.gain(.012+.006*Math.min(c,6));if(c>=5&&!e.dn_){f.gain(.10);f.emit('bm_all',{p:e.p.slice()})}
  for(const o of f.E){if(o===e||o.gone||o.hp<=0||o.own)continue;if(o.k==='bmine'){if(o.g===e.g&&Math.abs(o.i-e.i)===1&&!o.bn_){o.bn_=f.t;o.cc=c+1;f.Q.push({t:.17,f:()=>f.damage(o,99,V,o.p,6)})}}else if(o.on&&dist(o.p,e.p)<34)f.Q.push({t:.06,f:()=>f.damage(o,14,V,o.p,6)})}
  for(const b of f.B)if(!b.gone&&dist(b.p,e.p)<30){b.gone=1;f.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}}
 else if(e.k==='ffish')f.emit('ff_down',{p:e.p.slice(),v:e.v});else if(e.k==='msub')f.emit('ms_down',{p:e.p.slice(),v:e.v})}
// 自動の手: 飛び込みの印が出たら、気づく遅れのあとで横へ逃げるか回避する
export function mobBot(b,f,dt,O){const k=b.k;b.wjs||=new Set();for(const e of f.E){const w=e.wj;if(!w||b.wjs.has(w)||w.T-w.t>1.0-k.rt*.7)continue;b.wjs.add(w);if(b.r()>k.av+.15)continue;const g=f.lim(),T=w.T-w.t+.2;if(b.av<T&&b.hw<=0){const d=f.l-w.l;b.av=T;b.ax=Math.abs(d)>4&&Math.abs(f.l)<g[1]*.7?Math.sign(d)*.85:f.l>0?-.8:.8;b.ay=f.h>g[3]*.4?-.6:.6}}return O}
