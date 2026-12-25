// 道中だけの敵3種類の動き(描画なし)。seal=斜面を滑って来るアザラシ型の爆雷 / wolf=氷の鎧の狼 / bat=つららを落とすコウモリ(落ちたつららは icicle)
// 共通の約束: 谷の間と、近くの弾が7発以上ある時は攻めない。跳ぶ・撃つ・落とす前は0.6秒以上の合図を出す。e.wj=当たる場所と時刻(折れ光と同じ形)
import{clamp,lerp,sat,smooth,damp,dist}from'../../math.js';import{at}from'./plan.js';import{slopeV}from'./foes.js';
export const UNITS={seal:{hp:2,rad:7.5,pt:100},wolf:{hp:8,rad:9,pt:500},bat:{hp:5,rad:8.5,pt:200},icicle:{hp:2,rad:6,pt:50}};
const calm=f=>f.tp!=='谷'&&f.B.length<7&&f.phase==='play',bye=(f,e)=>{if(!e.gone){e.gone=1;e.wj=null;f.lost(e)}},go=(f,e,ds,l,v,dt)=>{f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt)};
const w_=(f,s)=>at(f.C.main,clamp(s,0,f.end)).w,ground=(f,ds,l)=>slopeV(f,f.s+ds,l);
const aimed=f=>{let n=0;for(const e of f.E)if(e.wj&&!e.wj.did)n++;return n};
// 自機のいる場所へ跳ぶ。W=しゃがむ秒 T=飛んでいる秒 H=山の高さ。当たるのは着く瞬間だけ
const crouch=(f,e,W,T,why)=>{const g=f.lim();e.jp={u:0,W,T,why};e.wj={t:0,T:W+T,on:.12,l:clamp(f.l+f.vl*.45,-g[0],g[1]),h:clamp(f.h+f.vh*.3,-g[2],g[3])};f.emit('mb_warn',{p:e.p.slice(),k:e.k})};
const jump=(f,e,dt,H,rest)=>{const j=e.jp,w=e.wj;j.u+=dt;if(w)w.t=j.u;if(j.u<j.W){e.cr=sat(j.u/(j.W*.55));const[ds,l,v]=rest();j.r=[ds,l,v];go(f,e,ds,l,v,dt);return}
 e.cr=0;const k=(j.u-j.W)/j.T;e.fly=k;if(!j.go){j.go=1;f.emit('mb_jump',{p:e.p.slice(),k:e.k})}
 const r=j.r,L=j.l??=w.l,h=j.h??=w.h,q=Math.min(k,1.8);go(f,e,lerp(r[0],0,q),lerp(r[1],L,q),lerp(r[2],h,q)+H*4*q*(1-q),dt);
 if(k>=1&&!j.did){j.did=1;e.wj=null;if(f.phase==='play'&&Math.hypot(f.l-L,f.h-h)<6.4){f.why=j.why;f.hurt(1,f.p);f.why=null;if(e.k==='seal'){f.emit('sl_boom',{p:e.p.slice()});bye(f,e)}}}
 if(k>1.5)bye(f,e)};
export const think={
 // 群れ: 右の斜面(無ければ右の氷の上)から一列で滑り降り、蛇行しながら縮む・伸びるを繰り返す。縮んだ時に1体を撃つと、全部が続けて爆発する
 slide(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=Math.max(0,e.t-i*.09);e.on=u>.5;
  const x=Math.max(0,e.t-10),tight=.5+.5*Math.cos((e.t-4.2)/3.2*6.28319);e.tw=tight;
  const rest=()=>{const gap=lerp(23,11.5,tight),ds=lerp(560,150+(i-(n-1)/2)*gap+38,smooth(0,2.0,u))+x*x*170,W=w_(f,f.s+ds),l=lerp(sd*Math.min(150,W*2.1),0,smooth(0,2.1,u))+Math.min(21,W*.42)*Math.sin(e.t*1.35-i*lerp(.42,.16,tight));return[ds,l,ground(f,ds,l)+2.9]};
  if(e.jp)return jump(f,e,dt,15,rest);const[ds,l,v]=rest();go(f,e,ds,l,v,dt);
  if(i%2===1&&!e.jd&&u>3.0+i*.62){e.jd=1;if(calm(f)&&!f.g_.av.length&&aimed(f)<1)crouch(f,e,.62,.92,'爆雷')}if(x>1.6)bye(f,e)},
 // 狼: 自機の少し先を走る。氷の鎧がある間は主砲がほとんど通らず、遠くから氷のつぶてを吐くだけ。鎧が割れると足をもつれさせ、そのあと速くなって跳びかかる
 run(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=Math.max(0,e.t-i*.25);if(e.ar===undefined){e.ar=e.am=9;e.gn=1.5+i*1.3;e.gt=9;e.on=false;if(!i)f.emit('wf_in',{p:f.P(f.s+420,0,0)})}
  e.on=u>.6;e.gt+=dt;if(e.ar<=0&&e.br===undefined){e.br=0;e.wd=null}if(e.br!==undefined)e.br+=dt;
  const b=e.br??-1,x=Math.max(0,e.t-12),slip=b<0?0:smooth(0,.25,b)*(1-smooth(.55,1.1,b)),fast=b<0?0:smooth(.5,1.1,b);e.slip=slip;e.fast=fast;
  e.ru=(e.ru||0)+dt*lerp(1,1.9,fast);const base=(i-(n-1)/2)*30+(n===1?sd*12:0);
  const rest=()=>{const ds=lerp(600,158+i%2*26,smooth(0,2.1,u))-34*slip-26*fast+x*x*200+6*Math.sin(e.ru*1.1+i),l=base*(1-.5*fast)+lerp(7,20,fast)*Math.sin(e.ru*1.25+i*2.1);return[ds,l,ground(f,ds,l)+5.9]};
  if(e.jp)return jump(f,e,dt,13,rest);const[ds,l,v]=rest();go(f,e,ds,l,v,dt);
  if(b>1.5&&!e.jd&&f.phase==='play'&&f.tp!=='谷'&&aimed(f)<1){e.jd=1;crouch(f,e,.66,.80,'狼')}
  // 鎧がある間の攻め: 0.55秒、頭を引いて口に息をためてから、つぶてを扇に吐く
  if(b<0&&u>1.8&&u<11&&!e.wd&&f.tp!=='谷'&&(e.gn-=dt)<=0)e.wd={t:0};if(e.wd&&b<0){e.wd.t+=dt;if(e.wd.t>=.55){e.wd=null;e.gn=f.tp==='山'?2.5:3.3;if(calm(f)){e.gt=0;f.fan(e.p,1.75,e.c%2?2:3,e.c%2?18:11,0);e.c=(e.c||0)+1}}}
  if(x>1.5)bye(f,e)},
 // コウモリ: 天井からつららを抱えて降り、1体ずつ前の上へ出て落とす。落としたら軽くなって、上へ逃げる。抱えている間に倒すと、つららは真下へ落ちて、下の敵に刺さる
 hang(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=Math.max(0,e.t-i*.16),k=i-(n-1)/2;if(e.ic===undefined){e.ic=1;e.on=false;if(!i)f.emit('ib_in',{p:f.P(f.s+420,0,40)})}
  e.on=u>.5;const t0=2.1+i*.85,x=e.lv?(e.lv+=dt):0;
  if(e.ic&&!e.wd&&u>t0){if(calm(f)&&aimed(f)<2)e.wd={t:0};else if(u>t0+3)e.lv||=1e-3}
  if(e.wd){e.wd.t+=dt;if(e.wd.t>=.62){e.wd=null;e.ic=0;e.lv=1e-3;const g=f.lim(),q=f.unit('icicle',{m:'fall',p:e.p.slice(),r0:e.rc.slice()});q.r0[2]-=11;q.wj={t:0,T:1.05,on:.1,l:clamp(f.l+f.vl*.5,-g[0],g[1]),h:clamp(f.h+f.vh*.3,-g[2],g[3])};f.emit('ib_drop',{p:e.p.slice()})}}
  const g=f.lim(),L0=k*23+7*Math.sin(e.t*.9+i*1.7);e.ll=damp(e.ll??L0,e.wd?clamp(f.l,-g[0],g[1])*.6+L0*.4:L0,3,dt);
  go(f,e,lerp(520,158+i%2*24,smooth(0,2.1,u))+x*x*70,e.ll+x*x*sd*12,lerp(62,30,smooth(.3,2.3,u))+i%2*6+2.6*Math.sin(e.t*2.1+i*1.3)+x*x*30,dt);if(x>2||e.t>13)bye(f,e)},
 // 落ちて来るつらら: 自機の少し先へ、上から突き立つ。撃てば砕ける
 fall(f,e,dt){if(f.mode!=='rail'){e.gone=1;return}const w=e.wj;if(!w){e.gone=1;return}w.t+=dt;const k=w.t/w.T,q=k*(.55+.45*k);go(f,e,lerp(e.r0[0],0,k),lerp(e.r0[1],w.l,k),lerp(e.r0[2],w.h,q)+9*Math.sin(k*3.14),dt);
  if(k>=1){if(f.phase==='play'&&Math.hypot(f.l-w.l,f.h-w.h)<5.6){f.why='つらら';f.hurt(1,f.p);f.why=null}f.emit('ib_land',{p:e.p.slice()});e.gone=1}}};
// 狼の鎧: 主砲は少しずつ削り、溜め撃ちとビームは1発で割る。氷で跳ねた弾と雪崩は、鎧のない脇腹へ入る。返り値=通った量(-1なら全部通す)
export function armor(f,e,n,bn,k,p){if(!(e.ar>0)||bn||k===6||k===9)return-1;e.ar-=k===1||k===3?99:n*(k===4?.5:1);e.ah=1;if(e.ar<=0){f.stop(.045,.12,'glass');f.emit('wf_break',{p:e.p.slice(),v:e.v})}else f.emit('clink',{p:p||e.p,k});return 0}
// 倒れた時
const CH=17; // 爆雷の火が移る距離
export function killed(f,e,V){
 if(e.k==='seal'){const c=e.cc||0;f.emit('sl_boom',{p:e.p.slice(),c});for(const o of f.E)if((o.k==='seal'||o.k==='crawl')&&o!==e&&o.hp>0&&!o.gone&&o.on&&!o.bn_){const d=dist(o.p,e.p);if(d<CH){o.bn_=1;o.cc=c+1;f.Q.push({t:.06+d*.006,f:()=>f.damage(o,9,V,o.p,6)})}}}
 else if(e.k==='wolf')f.emit('wf_down',{p:e.p.slice(),v:e.v});
 else if(e.k==='bat'){f.emit('ib_down',{p:e.p.slice(),v:e.v,ic:e.ic});if(e.ic&&e.rc){const[ds,l,v]=e.rc,s=f.s+ds,g=slopeV(f,s,l),T=.42;f.emit('ib_spear',{p:e.p.slice(),q:f.P(s+(f.vs||150)*T*.55,l,g),T});f.Q.push({t:T,f:()=>{for(const o of f.E)if(['crawl','wolf','seal','aegis'].includes(o.k)&&o.hp>0&&!o.gone&&o.rc&&Math.abs(o.rc[0]-ds)<48&&Math.abs(o.rc[1]-l)<22&&o.rc[2]<v)f.damage(o,30,V,o.p,6)}})}}
 else if(e.k==='icicle')f.emit('ib_break',{p:e.p.slice(),v:e.v})}
