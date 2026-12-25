// 道中だけの敵3種類の動き(描画なし)。bat=火の燃え移るコウモリの群れ / turtle=溶岩に浮く亀 / carrier=火山弾を割れ目へ落とす運び屋(抱えた弾は magma)
// 共通の約束: 谷の間と、近くの弾が7発以上ある時は撃たない。撃つ前は0.8秒光る
import{sub,add,mul,norm,dist,clamp,lerp,sat,smooth,damp}from'../../math.js';import{at}from'./land.js';import{open}from'./vent.js';
export const UNITS={bat:{hp:3,rad:6,pt:100},turtle:{hp:15,rad:10,pt:500},carrier:{hp:11,rad:9.5,pt:300},magma:{hp:5,rad:7,pt:100}};
const calm=f=>f.tp!=='谷'&&f.B.length<7,bye=(f,e)=>{if(!e.gone){e.gone=1;f.lost(e)}},go=(f,e,ds,l,v,dt)=>{f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt)};
// 溶岩の面の上の点と、そこの溶岩までの深さ
const lava=(f,s,l,h)=>{const a=at(f.C.main,clamp(s,0,f.end));return[a.x-a.hz*l,a.y-a.c+h,a.z+a.hx*l]};
// 撃つ前の0.5秒を見せてから撃つ。e.ga=引いて止めた量 0..1 e.gt=撃ってからの秒。撃つ割合は f.gun と同じ
const aim=(f,e,u,T,dt)=>{e.gt=(e.gt??9)+dt;const n=T[e.shot];if(n===undefined){e.ga=0;return}const m=f.tp==='山',r=n*(m?.52:.76)-u;if(r<.5&&e.gw===undefined)e.gw=!e.hid&&f.tp!=='谷'&&f.r()*(m?.6:1)<(f.st.heat?f.st.heat(f):.6);e.ga=e.gw&&r<.5?sat((.5-r)/.20):0;if(r<=0){e.shot++;if(e.gw&&f.tp!=='谷'){f.shoot(e.p,1.75+f.r()*.35,(f.r()-.5)*5,(f.r()-.5)*4);e.gt=0}e.gw=undefined;e.ga=0}};
let PL=[];export const init=F=>{PL=F?.pillars||[]};
// 甲羅: 首が出ている時と、柱で焼けた時だけ弾が通る
const shell=(f,e)=>{let h=e.hp;e.armor=1;e.hot=0;Object.defineProperty(e,'hp',{get:()=>h,set:v=>{const o=e.hot>0||e.op>.45;if(v<h&&!o)f.emit('tt_tink',{p:e.p.slice()});h=v<h?h-(h-v)*(o?1:.05):v},enumerable:true,configurable:true})};
export const BR=15,CYC=3.4,FALL_T=.6,BLAST=46,HANG=6.5; // 火の燃え移る距離 / 亀が首を出す周期 / 火山弾が落ちる秒 / 空中爆発の半径 / 運び屋の中心から火山弾までの下向きの距離
export const think={
 // 群れ: 上から翼をたたんで落ち、開いて渦になる。3秒ごとに縮む・広がるを繰り返し、9秒で頭の上を抜ける
 flock(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,sd}=e,u=e.t-i*.045,k=smooth(.1,1.7,u);if(!e.in){e.in=1;e.op=0;e.on=false;if(!i)f.emit('bt_in',{p:f.P(f.s+420,0,30)})}
  if(e.ou===undefined&&(e.t>9.2||f.tp==='谷'&&e.t>2.5))e.ou=e.t+i*.06;const x=Math.max(0,e.t-(e.ou??1e9));
  const w=.5+.5*Math.cos((e.t-3.7)/3*6.28319);e.tw=w*k*(x>0?0:1);const r=lerp(24,6.2,w)*lerp(.7,1,k),a=i*2.39996+e.t*2.1*sd,b=i*1.71+e.t*1.3,A=f.lim();
  const cl=sd*A[1]*.42*Math.sin(e.t*.95+.3),cv=9+5*Math.sin(e.t*1.3);
  go(f,e,lerp(560,142,k)+r*.7*Math.cos(b)-x*x*150-x*60,cl+r*1.2*Math.cos(a)*(.75+.25*Math.sin(i*5.1)),lerp(36,cv,k)+r*.62*Math.sin(a+i*.6)+x*24,dt);
  e.on=u>.45;e.op=damp(e.op,smooth(.5,1.2,u),12,dt);if(i%2===0&&!x)aim(f,e,u,[3.5+i*.1,6.4+i*.1],dt);else e.ga=0;if(x>1.5)bye(f,e)},
 // 亀: 溶岩に流されて近づく。閉じる1.5秒 → 首を出す → のどを0.8秒光らせて1発 → 少し開いたまま → 閉じる
 float(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,V=f.vs||150;if(!e.armor){shell(f,e);e.s=f.s+430+i*42;e.l=((i-(n-1)/2)*27+sd*5)*(n>1?1:1.6);e.op=e.ch=0;e.up=-14}
  if(e.hot>0&&(e.hot-=dt)<=0){e.hot=0;f.emit('chill',{p:e.p.slice(),e})}
  e.s+=V*.66*dt;const ds=e.s-f.s;/* 岩の柱をよけて流れる */for(const p of PL){const q=p.s-e.s;if(q>-20&&q<90&&Math.abs(p.l-e.l)<(p.r||12)+13)e.l+=(e.l>=p.l?1:-1)*30*dt}
  const out=ds<70||f.tp==='谷'&&e.t>3,u=e.t-1.2-i*.85,c=((u%CYC)+CYC)%CYC,act=u>0&&!out&&ds>95;e.up=damp(e.up,out?-15:0,out?2.4:3,dt);
  e.op=damp(e.op,act&&c>1.5&&c<3.3||e.hot>0?1:0,e.hot>0?14:9,dt);const k0=e.ch;e.ch=act&&c>1.75?sat((c-1.75)/.8)*(c<2.6?1:Math.max(0,1-(c-2.6)*5)):0;if(e.ch>0&&!(k0>0))f.emit('tt_open',{p:e.p.slice()});
  const h=Math.max(-14,e.up)+.8*Math.sin(e.t*1.5+e.ph),p=lava(f,e.s,e.l,h+1.2),co=f.co(e.s)[0];f.rc=[ds,e.l-co,-at(f.C.main,clamp(e.s,0,f.end)).c+h];f.put(e,p,dt);e.on=e.up>-8;const d=norm(sub(f.p,p));e.mo=add(p,[d[0]*12,1.5,d[2]*12]);
  const cy=Math.floor(u/CYC);e.gt=(e.gt??9)+dt;if(act&&c>2.55&&e.shot<=cy){e.shot=cy+1;if(calm(f)){e.gt=0;f.shoot(e.mo,1.7,(f.r()-.5)*5,(f.r()-.5)*4);f.emit('tt_shot',{p:e.mo})}}if(ds<20||e.up<-14)bye(f,e)},
 // 運び屋: 前の空に横一列で並び、先の割れ目を選んで真上から落とす。落としたら上へ逃げる
 bomb(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=e.t-i*.12,G=f.g_;if(!e.b){e.op=0;e.b=f.unit('magma',{m:'held',c:e,vt:null,st:0,on:false});if(!i)f.emit('cr_in',{p:f.P(f.s+500,0,30)})}
  const D=lerp(720,262+(i%2)*20,smooth(0,2.1,u)),x=e.lv?(e.lv+=dt):0,k=i-(n-1)/2,b=e.b,own=b.st===0&&!b.gone&&b.hp>0;
  if(own&&!x&&u>2.2+i*1.0&&!e.vt&&f.tp!=='谷')for(const q of G.L){const a=q.s-f.s-D;if(q.ring||a<95||a>300||G.c[q.i].st||G.c[q.i].cl||Math.abs(q.l-f.co(q.s)[0])>32)continue;e.vt=q;G.c[q.i].cl=1;f.emit('cr_aim',{p:q.p});break}
  const L0=k*25+6*Math.sin(e.t*.8+sd),q=own?e.vt:null,a=q?q.s-f.s-D:1e9;e.ll=damp(e.ll??L0,q?q.l-f.co(q.s)[0]:L0,q?4:1.6,dt);
  if(q&&a<(f.vs||150)*.45)e.op=damp(e.op,1,9,dt);else if(!own)e.op=damp(e.op,.8,5,dt);if(q&&a<=4){b.st=1;b.vt=q;e.lv=1e-3;f.emit('cr_drop',{p:e.p.slice()})}
  if(!e.lv&&(u>9.5||f.tp==='谷'&&u>2.5||!own&&u>3))e.lv=1e-3;
  go(f,e,D+x*x*85,e.ll+x*x*sd*10,lerp(56,23,smooth(.2,2.1,u))+2.4*Math.sin(e.t*1.6+e.ph)+x*x*38,dt);if(x>2.1){bye(f,e);if(b.st===0)b.gone=1}},
 // 火山弾: 抱えられている間はぶら下がり、放されたら割れ目(無ければ真下)へ落ちる
 held(f,e,dt){const c=e.c;if(e.st===0){if(c.gone||c.hp<=0){if(f.mode!=='rail'){e.gone=1;return}e.st=1}else{const p=add(c.p,[0,-HANG,0]);f.rc=[c.rc[0],c.rc[1],c.rc[2]-HANG];f.put(e,p,dt);e.on=c.t>2.1;return}}
  if(!e.p0){e.p0=e.p.slice();e.ft=0;if(!e.vt){const G=f.g_,s=f.s+(e.rc?.[0]??200);let m=44;for(const q of G.L){if(q.ring||G.c[q.i].st||Math.abs(q.s-s)>60)continue;const d=Math.hypot(q.p[0]-e.p[0],q.p[2]-e.p[2]);if(d<m){m=d;e.vt=q}}}e.p1=e.vt?e.vt.p:lava(f,f.s+(e.rc?.[0]??200),(e.rc?.[1]??0)+f.co(f.s+(e.rc?.[0]??200))[0],0)}
  e.ft+=dt;const k=e.ft/FALL_T,w=k*(.35+.65*k);f.rc=[(e.rc?.[0]??200)-(f.vs||150)*dt,e.rc?.[1]??0,(e.rc?.[2]??0)-60*dt];f.put(e,[lerp(e.p0[0],e.p1[0],k),lerp(e.p0[1],e.p1[1],w),lerp(e.p0[2],e.p1[2],k)],dt);
  if(k>=1){e.gone=1;f.emit('mg_land',{p:e.p1.slice()});if(e.vt)open(f,e.vt,null,3)}}};
// 倒れた時: コウモリは近い仲間へ火が移る。火山弾は空中で爆発し、周りを巻き込む
export function killed(f,e,V){
 if(e.k==='bat'){const c=e.cc||0;f.emit('bt_down',{p:e.p.slice(),v:e.v,f:e.f,c});for(const o of f.E)if(o.k==='bat'&&o!==e&&o.hp>0&&!o.gone&&o.on&&!o.bn){const d=dist(o.p,e.p);if(d<BR){o.bn=1;o.cc=c+1;f.emit('bt_fire',{a:e.p.slice(),p:o.p.slice()});f.Q.push({t:.09+d*.008,f:()=>f.damage(o,9,V,o.p)})}}}
 else if(e.k==='magma'){f.emit('mg_boom',{p:e.p.slice()});for(const o of f.E)if(o!==e&&!o.own&&o.hp>0&&!o.gone&&o.on!==false){const d=dist(o.p,e.p);if(d<BLAST+o.rad*.5)f.Q.push({t:.05+d*.003,f:()=>f.damage(o,30,V,o.p)})}}
 else if(e.k==='turtle')f.emit('tt_down',{p:e.p.slice()});else if(e.k==='carrier')f.emit('cr_down',{p:e.p.slice(),v:e.v})}
