// 道中だけの敵3種類の動き(描画なし)。sail=太陽帆の群れ / guard=六角の盾を持つ護衛 / mimic=岩に化けて影で待つ虫型機。絵と音は mobs_look.js
// nw=まだ姿を見せていない op=開き具合(sail:帆 guard:盾 mimic:殻) hd=閉じていて弾をはじく。共通の約束: 近くの弾が6発以上ある時・谷・フレアの間は撃たない
import{dist,clamp,dot,sub,lerp,sat,smooth,damp}from'../../math.js';
const bye=(f,e)=>{if(!e.gone){e.gone=1;f.lost(e)}},go=(f,e,ds,l,v,dt)=>{f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt)};
const calm=f=>f.tp!=='谷'&&f.B.length<6&&f.g_.fl.st!=='burn'&&f.phase==='play',heat=f=>f.st.heat(f)/(f.tp==='山'?.6:1);
export const UNITS={sail:{hp:2,rad:7,pt:100},guard:{hp:18,rad:8,pt:450},mimic:{hp:8,rad:8,pt:350}};
// 盾の開閉: 閉じて待つ → 開いて灯りが溜まる(AIM秒) → 3発 → 開いたまま OUT秒 → 閉じる
export const G={wait:2.1,aim:.85,out:.7};
// 岩虫: 起きる距離 → 殻を開いて脚を広げる(OPEN秒) → 飛びつく(LEAP秒)
export const M={near:350,open:.95,leap:.8};
export const think={
 // 群れ: 横から一列で滑り込み、先頭から順に帆を畳んで(0.65秒)急降下する。1機が通常弾で落ちると、残りも驚いて次々に畳む。奇数番だけが自機を狙い、ほかは脇を抜ける。撃たない
 glide(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,sd}=e,u=e.t-.1-i*.23;
  if(e.op===undefined){e.nw=1;e.on=false;e.op=1;e.fd=0;e.fr=3.3+(e.ph%1)*.9}
  if(u<0){go(f,e,190,sd*165,34,0);return}
  if(e.nw){e.nw=0;f.emit('sl_in',{p:e.p.slice(),i})}/* 列がそろって見えるまで0.7秒は当たらない */if(!e.on&&u>.7)e.on=true;
  if(!e.dq){const A=f.lim()[1]*.80,k=smooth(0,1.1,u),w=u*.95;
   go(f,e,lerp(190,98+i*3,smooth(0,1.2,u)),lerp(sd*165,sd*A*Math.cos(w),k),lerp(34,9+13*Math.sin(w*1.5+.6),k)+1.6*Math.sin(u*e.fr+e.ph),dt);
   if(!e.fd&&(e.t>2.7+i*.40||f.t>e.rx&&u>.5)&&f.g_.fl.st!=='burn'){e.fd=1e-3;f.emit('sl_fold',{p:e.p.slice(),i})}
   if(e.fd){e.fd+=dt;e.op=1-smooth(.08,.55,e.fd);e.rad=lerp(5,7,e.op);if(e.fd>.65){const o=i%2?[0,0]:[(f.r()<.5?-1:1)*(15+7*f.r()),(f.r()-.5)*14];e.dq={t:0,rc:e.rc.slice(),to:[f.l+f.vl*.35+o[0],f.h+f.vh*.35+o[1]]}}}return}
  const d=e.dq;d.t+=dt;const q=d.t/1.3,k=smooth(0,.94,q);e.op=damp(e.op,0,12,dt);
  go(f,e,d.rc[0]*(1-q*q*.35-q*.65)-46*q*q,lerp(d.rc[1],d.to[0],k),lerp(d.rc[2],d.to[1],k)+13*Math.sin(3.14*sat(q*1.15))*(1-q*.4),dt);if(q>1)bye(f,e)},
 // 盾持ち: 正面に居座る。閉じた盾は通常弾をはじく。溜め撃ち・ビーム・ミサイル3発で盾ごと割れる
 ward(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n}=e,sd=n>1?(i%2?-1:1)*e.sd:e.sd,u=e.t-i*1.1;
  if(e.op===undefined){e.nw=1;e.on=false;e.op=e.ch=e.st=e.lv=e.br=e.tk=e.rk=0;e.pl=3;e.gn=.35+i*1.5}
  if(u<0){go(f,e,540,sd*24,96,0);return}
  if(e.nw){e.nw=0;e.on=true;e.hd=1;e.hl=e.hp;f.emit('gd_in',{p:e.p.slice()})}
  if(f.tp==='谷'||u>14)e.lv+=dt;const x=e.lv;if(x>1.9)return bye(f,e);
  e.st=Math.max(0,e.st-dt);const w=u*.55+e.ph;
  go(f,e,lerp(540,106+i*16,smooth(0,2,u))+x*x*110,sd*(n>1?25:10)+(e.br?17:11)*Math.sin(w)+(e.st?3*Math.sin(e.st*31):0),lerp(96,11+i*6,smooth(.2,2,u))+4*Math.sin(u*1.2+e.ph)-5*Math.sin(3.14*sat(e.st))+x*x*46,dt);
  e.tk=damp(e.tk,0,7,dt);e.rk=damp(e.rk,0,6,dt);
  if(u>1.6&&!x&&!e.st){e.gn-=dt;if(e.gn<=0&&!e.ai){e.ai=1;e.go=calm(f)&&f.r()<.4+.6*heat(f);f.emit('gd_open',{p:e.p.slice()})}
   if(e.ai){e.ch=e.go?sat(-e.gn/G.aim):.25;if(e.gn<=-G.aim&&!e.sh_){e.sh_=1;if(e.go&&calm(f)){f.fan(e.p,1.6,3,13,3);e.rk=1;e.ft=e.t;f.emit('gd_shot',{p:e.p.slice()})}e.go=0;e.ch=0}if(e.gn<=-G.aim-G.out){e.ai=e.sh_=0;e.gn=G.wait*(.85+.3*f.r())}}}
  else if(e.st||x)e.ch=e.ai=e.sh_=0;
  e.op=damp(e.op,e.ai?1:0,e.ai?11:8,dt);const h=!e.br&&e.op<.45?1:0;if(h&&!e.hd)e.hl=e.hp;e.hd=h},
 // 岩虫: 影に浮かぶ岩。近づくと自機の速さに合わせて起き上がり、狙いを決めて飛びつく。眠っている間は印が付かない
 perch(f,e,dt){if(f.mode!=='rail')return bye(f,e);
  if(e.op===undefined){e.op=e.lg=e.ch=e.st=e.tk=0;e.hd=1;e.hl=e.hp;e.s0=e.s}
  const ds=e.s-f.s;e.tk=damp(e.tk,0,7,dt);
  if(!e.wk){e.hid=1;e.p=f.P(e.s,e.l+2.4*Math.sin(e.t*.5+e.j),e.y0+2*Math.sin(e.t*.62+e.j));e.rc=[ds,e.l,e.y0];if(ds<M.near&&f.phase==='play'&&ds>60)wake(f,e,0);if(ds<-40)e.gone=1;return}
  if(e.st>0){e.st-=dt;e.wt=Math.max(0,e.wt-dt);e.op=damp(e.op,1,16,dt);e.s+=f.vs*.85*dt;go(f,e,e.s-f.s,e.l+2*Math.sin(e.st*33),e.y0,dt);e.hd=0;return}
  e.hid=0;if(!e.lp_){e.wt+=dt;const k=sat(e.wt/M.open);e.op=smooth(.12,.8,k);e.lg=smooth(.3,1,k);e.ch=k;e.hd=e.op<.4?1:0;
   /* 目の前 100m ほどで並ぶように速さを合わせる */e.s+=f.vs*clamp(1+(98-ds)*.014,-.2,1.6)*smooth(.1,.75,k)*dt;go(f,e,e.s-f.s,e.l,e.y0+5*Math.sin(3.14*k),dt);
   if(k>=1&&(calm(f)||e.wt>M.open+2.5)){const g=f.lim();e.lp_={t:0,rc:e.rc.slice(),to:[clamp(f.l+f.vl*.4,-g[0],g[1]),clamp(f.h+f.vh*.4,-g[2],g[3])]};f.emit('mm_leap',{p:e.p.slice()})}return}
  const d=e.lp_;d.t+=dt;const q=d.t/M.leap,k=smooth(0,.95,q);e.ch=1;/* 出だしはゆっくり、すぐに速くなる */go(f,e,d.rc[0]*(1-q*(.4+.6*q))-40*q*q,lerp(d.rc[1],d.to[0],k),lerp(d.rc[2],d.to[1],k)+9*Math.sin(3.14*sat(q)),dt);if(q>1.05)bye(f,e)}};
const wake=(f,e,hit)=>{e.wk=1;e.wt=0;if(hit){e.st=1.2;e.hd=0;e.op=.6;e.hp=Math.min(e.hp,4)}f.emit(hit?'mm_crack':'mm_wake',{p:e.p.slice()})};
// 弾が当たったあと: 閉じた盾と岩の殻は通常弾をはじく。強い攻撃(1=溜め撃ち 3=ビーム 4=ミサイル)だけが割る
// 倒れてから爆発するまでの秒。この間、力が抜けて傾いた残骸を描く(当たりはもう無い)
export const HD={sail:.32,guard:.5,mimic:.42};
export function late(f){for(const v of f.ev){if(v.t==='kill'&&HD[v.k]&&v.e&&!v.e.kv&&!v.e.nw){v.hd=HD[v.k];v.e.kv=v;continue}
  if(v.t==='hit'&&UNITS[v.e?.k]&&!v.mz){/* 当たった側。見た目の傾きに使う */const e=v.e,x=dot(sub(v.p||e.p,e.p),f.rt);e.hz=(e.hz||0)+1;e.hx=Math.abs(x)>.4?Math.sign(x):e.id&1?1:-1}
  if(v.t!=='hit'||v.mz||!UNITS[v.e?.k])continue;v.mz=1;const e=v.e;if(!e.hd||e.hp<=0||e.gone)continue;const k=v.k_;
  if(k===1||k===3||k===4&&(e.pl=(e.pl||1)-1)<=0){if(e.k==='guard'){e.br=1;e.hd=0;e.st=1.2;e.ai=e.sh_=e.ch=0;e.gn=1.5;e.hp=Math.min(e.hl,12);f.emit('gd_break',{p:e.p.slice(),f:e.f.slice()})}else if(e.wk){e.hd=0;e.hp=Math.min(e.hp,4)}else wake(f,e,1)}
  else{e.hp=e.hl;e.flash=.22;e.tk=1;f.emit('tink',{p:v.p||e.p.slice()})}}}
// 群れを置く: s=置く道のり n=数。影の中の場所は world.js が選んで渡す
export const perchAt=(f,s,q,r)=>f.unit('mimic',{m:'perch',s,l:q[0],y0:q[1],j:r()*6.28,p:f.P(s,q[0],q[1])});
// 倒れた時。帆を広げた機体を溜め撃ちかビームで落とすと、火が隣の帆へ次々に移る。通常弾なら残りが急降下に移る
export function killed(f,e,V,k){
 if(e.k==='sail'){const c=e.cc||0,big=k===1||k===3||c;f.emit('sl_down',{p:e.p.slice(),v:e.v,op:e.op,c});if(e.op>.5&&big)for(const o of f.E)if(o!==e&&o.k==='sail'&&o.hp>0&&!o.gone&&!o.nw&&o.op>.5&&!o.lit&&dist(o.p,e.p)<34){o.lit=1;f.Q.push({t:.11+.05*f.r(),f:()=>{if(o.hp>0&&!o.gone){o.cc=c+1;f.damage(o,9,V,o.p)}}})}
  /* 通常弾で落とした時は、残りが近い順に帆を畳む */if(!big&&!e.fd){let n=0;for(const o of f.E)if(o!==e&&o.k==='sail'&&o.g===e.g&&o.hp>0&&!o.gone&&!o.fd&&!(o.rx>=0))o.rx=f.t+.12+.26*n++}}
 else if(e.k==='guard')f.emit('gd_down',{p:e.p.slice(),br:e.br});
 else if(e.k==='mimic')f.emit('mm_down',{p:e.p.slice(),op:e.op})}
