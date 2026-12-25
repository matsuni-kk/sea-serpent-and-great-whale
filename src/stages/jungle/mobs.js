// 道中だけの敵3種類の動き(描画なし)。hornet=花から湧く蜂の群れ / mantis=鎌を閉じて身を守り、開いた時だけ胸の芯が空くカマキリ / trap=つるに化けて通り道で待つ食虫植物
// 共通の約束: 近くの弾が6発以上ある時と、谷の間は撃たない。痛い手の前は0.6秒以上光る
import{sub,mul,dot,norm,dist,clamp,lerp,sat,smooth,damp}from'../../math.js';
export const UNITS={hornet:{hp:3,rad:9,pt:110},mantis:{hp:28,rad:12,pt:500},trap:{hp:13,rad:11,pt:350}};
export const GUARD=1.35,OPEN=.78,HOLD=.95; // カマキリ: 身を守る秒・鎌を開いて狙う秒(ここから撃てる)・振った後のすきの秒
export const SNAP=1.55; // 食虫植物が口を開け始める、届くまでの秒
const bye=(f,e)=>{if(!e.gone){e.gone=1;f.lost(e)}},calm=f=>f.tp!=='谷'&&f.B.length<6,go=(f,e,ds,l,v,dt)=>{f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt)};
// 硬い間は体力をk倍にして、開いたら戻す。硬い所に当たった時は火花だけ返す
const hard=(f,e,h,k)=>{h=h?1:0;if(e.hd_&&e.hl_-e.hp>.01&&f.t>(e.tk||0)){e.tk=f.t+.08;f.emit('tink',{p:e.p.slice()})}if((e.hd_||0)!==h){const m=h?k:1/k;e.hp*=m;e.max*=m;e.hd_=h}e.hl_=e.hp};
export const think={
 // 蜂: 1輪の花から噴き出し、縦長の渦になって前を漂う。3匹に1匹が、渦を離れて腹を曲げ、針を1発撃つ
 hive(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=e.t-i*.07,a0=i*2.399,L=f.lim();
  if(u<0){e.on=false;e.nw=1;go(f,e,330,sd*L[1]*.95,-16,0);return}
  if(!e.in_){e.in_=1;e.nw=0;if(!i)f.emit('hv_in',{p:f.P(f.s+330,sd*L[1]*.95,-16)})}e.on=u>.6;
  const w=u*(2.1+.12*(i%4))*sd+a0,rr=(9+3.4*(i%3))*lerp(.25,1,smooth(.1,1.3,u))*(1+.16*Math.sin(u*1.9+i)),x=Math.max(0,u-6.4),k=smooth(0,1.45,u),cx=sd*(L[1]*.95*(1-k)+k*18*Math.sin(u*.62+1.1)),cy=lerp(-16,9+7*Math.sin(u*.9),k);
  // 刺す: 渦の外へ出て、自機に向いて止まる
  const T0=1.5+i*.36,q=i%3===1?u-T0:-1,st=q>0&&q<1.5?smooth(0,.32,q)*(1-smooth(1.05,1.5,q)):0;e.cu=st;if(q>.80&&!e.sh_&&q<1.4){e.sh_=1;if(calm(f)&&!e.hid&&f.r()<.28+f.st.heat(f)){f.shoot(e.p,1.5,(f.r()-.5)*7,(f.r()-.5)*6);f.emit('hv_shot',{p:e.p.slice()})}}
  const jt=1-st;go(f,e,lerp(330,92+Math.sin(w)*rr*.9+(i%4)*5,k)-14*st+x*x*150,lerp(cx+Math.cos(w)*rr*1.35,cx*.6+(i%2?1:-1)*20,st)+1.6*jt*Math.sin(u*9+i*2),lerp(cy+Math.sin(w*1.0+a0*.3)*rr*.75,cy+8,st)+1.3*jt*Math.sin(u*11+i)+x*x*60,dt);
  if(x>1.6||f.tp==='谷'&&x>.8)bye(f,e)},
 // カマキリ: 鎌で胸を隠して揺れる(4分の1しか通らない) → 鎌を開いて狙う → 一気に振って3発 → 開いたまま0.95秒のすき。火が付いた時も開く
 duel(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n}=e,s2=n>1?(i%2?-1:1)*e.sd:e.sd,u=e.t-i*.5;
  if(u<0){e.on=false;e.nw=1;go(f,e,520,s2*26,70,0);return}
  if(e.nw!==0){e.nw=0;e.on=true;e.st='in';e.at=0;e.c=0;f.emit('mt_in',{p:e.p.slice()})}
  if(f.tp==='谷'||u>12.8)e.lv=(e.lv||0)+dt;const x=e.lv||0;if(x>1.7)return bye(f,e);
  e.at+=dt;const A=k=>{e.st=k;e.at=0};if(e.fb?.size&&!e.bo_){e.bo_=1;A('burn');f.emit('mt_open',{p:e.p.slice()})}
  if(e.st==='in'&&e.at>1.7)A('guard');else if(e.st==='guard'&&e.at>GUARD+i*.55&&!x&&f.tp!=='谷'){A('aim');f.emit('mt_open',{p:e.p.slice()})}else if(e.st==='aim'&&e.at>OPEN){A('cut');if(calm(f)&&!e.hid){f.fan(e.p,1.5,3,e.c++%2?13:16,0);f.emit('mt_cut',{p:e.p.slice()})}}else if((e.st==='cut'&&e.at>HOLD)||e.st==='burn'&&e.at>2.4)A('guard');
  // 揺れ: カマキリは左右へ体を振って間合いを測る。狙う時は止まる
  const still=e.st==='aim'||e.st==='cut'?1:0;e.sw=damp(e.sw??0,still,7,dt);e.ph_=(e.ph_||0)+dt*(1-.92*e.sw);const L=f.lim(),w=e.ph_;
  go(f,e,lerp(520,112+i*20,smooth(0,1.7,u))-(e.st==='cut'?16*(1-smooth(.05,.7,e.at)):0)+x*x*170,s2*(n>1?22:8)+Math.min(15,L[1]*.4)*Math.sin(w*1.15+i*2),lerp(70,11+i*5,smooth(.1,1.6,u))+4*Math.sin(w*1.9+i)+x*x*55,dt);
  e.op=e.st==='aim'||e.st==='cut'||e.st==='burn'?1:0;hard(f,e,!e.op,4)},
 // 食虫植物: 通り道に3つ、互い違いに待つ。閉じた口は硬い。近づくと口を開けて芯を見せ、横を通ると噛む。撃つか、離れて通るか
 snap(f,e,dt){const{i,n,sd}=e;if(f.mode!=='rail')return bye(f,e);
  if(e.s===undefined){const s=f.s+640+i*92,L=f.lim(s);e.s=s;e.l=(i%2?-1:1)*sd*L[1]*(i===n-1&&n>2?.08:.46);e.y0=[-3,8,2,12][i%4];e.st='shut';e.at=0;e.on=true;e.op=0;e.tn=f.r()*6.28}
  const ds=e.s-f.s,T=ds/Math.max(70,f.vs);e.at+=dt;const sw=[1.6*Math.sin(e.t*1.1+e.tn),1.1*Math.sin(e.t*1.7+e.tn)];e.p=f.P(e.s,e.l+sw[0],e.y0+sw[1]);e.rc=[ds,e.l,e.y0];e.f=mul(f.dir(e.s),-1);
  if(ds<-46)return bye(f,e);
  if(e.st==='shut'&&(T<SNAP||e.fb?.size)&&ds>0){e.st='open';e.at=0;f.emit('tp_open',{p:e.p.slice()})}
  if(e.st==='open'&&ds<16&&ds>-6){const d=Math.hypot(e.l+sw[0]-f.l,e.y0+sw[1]-f.h);if(d<24||ds<2){e.st='bite';e.at=0;f.emit('tp_bite',{p:e.p.slice(),hit:d<13.5});if(d<13.5&&f.phase==='play'){f.why='顎';f.hurt(1,e.p);f.why=null}}}
  e.op=e.st==='open'?1:0;hard(f,e,e.st!=='open',4)}};
// 倒れてから爆ぜるまでの秒。その間は、力の抜けた体を描く
export const DOWN={hornet:.38,mantis:.62,trap:.55};
export const late=f=>{for(const v of f.ev)if(v.t==='kill'&&v.e&&DOWN[v.k]&&!v.e.kv){v.hd=DOWN[v.k];v.e.kv=v}};
// 蜂は、近くの仲間へ爆発がうつる。群れの真ん中を撃つほど得
export function killed(f,e,V){if(e.k==='hornet'){let o=null,m=22;for(const q of f.E)if(q!==e&&q.k==='hornet'&&q.on&&q.hp>0&&!q.gone){const d=dist(q.p,e.p);if(d<m){m=d;o=q}}if(o&&(e.cc||0)<3){const c=(e.cc||0)+1;f.Q.push({t:.12,f:()=>{if(o.hp>0&&!o.gone){o.cc=c;f.damage(o,2,V,o.p)}}})}}
 if(UNITS[e.k])f.emit('mob_down',{u:e,k_:e.k,p:e.p.slice(),v:(e.v||[0,0,0]).slice(),f:(e.f||[0,0,1]).slice()})}
