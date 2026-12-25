// 道中だけの敵3種類の動き(描画なし)。fish=砂から並んで跳ねる群れ / scorp=尾で撃つサソリ / cobra=柱に巻きつき、回り込んで首を伸ばす。絵と音は mobs_look.js
// nw=まだ姿を見せていない hd=通常弾をはじく op=開き具合(fish:ひれ scorp:尾の上がり cobra:えり) ch=撃つ前の溜め b=絵を置く場所{p,q}(e.p は狙われる所) kv=壊れた時の記録
import{add,sub,mul,mad,norm,lerp,clamp,sat,smooth,damp,dist,dot,qrot,qmul,qaxis,qlook}from'../../math.js';import{near}from'./pillars.js';
const X=[1,0,0],UP=[0,1,0],bye=(f,e)=>{if(!e.gone){e.gone=1;f.lost(e)}},calm=f=>f.tp!=='谷'&&f.B.length<6&&f.phase==='play';
export const UNITS={fish:{hp:2,rad:8.5,pt:150},scorp:{hp:18,rad:10,pt:700},cobra:{hp:17,rad:10,pt:500}};
export const SIZE={fish:1.45,scorp:1.35,cobra:1.25};
// 魚: 1回の跳ね = 空中 AIR秒 + 砂の中 SUB秒。3回で横切る
export const F={air:1.75,sub:.6,n:3};
// サソリ: 尾を上げる → 溜める(この間だけ節が開いて通常弾が通る) → 振り下ろして撃つ → 戻る
export const T={wait:1.7,up:.45,hold:.95,hit:.12,back:.75};
// コブラ: 回り込んで立つ → えりを広げて止まる → 引く → 噛みつくように撃つ → 引っ込む
export const C={out:.6,see:1.0,pull:.42,hit:.12,rest:.8,in:.5};
const Cx=C.out+C.see,Cs=Cx+C.pull,Ce=Cs+C.hit+C.rest;
// 尾の3つの節を a ずつ曲げた時の、光る節の場所(サソリの座標)
const node=a=>[0,3.54*Math.sin(a)+2.66*Math.sin(2*a)+1.1*Math.sin(3*a),1+3.54*Math.cos(a)+2.66*Math.cos(2*a)+1.1*Math.cos(3*a)];
export const bend=e=>.13+.29*(e.op||0)-.09*(e.ch||0)+.30*(e.wh||0);
// 柱に巻く時の半径。角のある柱は角の外を通る
export const wrapR=P=>P.r*({pier:1.62,ob:1.28}[P.ty]||1.10)+2.4;
export const think={
 // 群れ: 横一列が、少しずつ遅れて砂から跳ね、弧を描いて前を横切る。砂の中にいる間は動く砂の山しか見えず、当たらない
 leap(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,k=i-(n-1)/2,CY=F.air+F.sub,u=e.t-.9-i*.13;
  if(e.op===undefined){e.nw=1;e.on=false;e.op=0;e.ap=lerp(37,50,(i*.618)%1)}
  const c=Math.max(0,Math.floor(u/CY)),w=u-c*CY,q=u<0?0:sat(w/F.air),up=u>=0&&w<F.air&&c<F.n;if(c>=F.n)return bye(f,e);
  const ds=lerp(300,112,smooth(-.9,.7,u))-c*9+(i%2)*13+(c===F.n-1?70*q*q:0),l=sd*(56-34*(c+q))+k*9.5,at=(x,z)=>{const p=f.P(f.s+x,z,0);return[p[0],f.d_.g(p[0],p[2]),p[2]]},g=at(ds,l);
  e.gy=damp(e.gy??g[1],g[1],14,dt);const h=up?e.ap*4*q*(1-q):-5,vy=up?e.ap*4*(1-2*q)/F.air:0,rt=norm(sub(at(ds,l+4),at(ds,l-4)));
  e.p=[g[0],e.gy+h,g[2]];e.rc=[ds,l,0];e.dp=h;e.nw=u<-.75?1:0;e.on=up&&h>3;e.hid=!e.on;
  // 弧に沿って頭を向ける。横へ20m/秒で流れ、道の先へも進む
  e.f=norm(add(add(mul([rt[0],0,rt[2]],-sd*20),mul(f.dir(f.s+ds),16)),[0,vy*.62,0]));e.roll=-sd*.35*(1-2*q);e.op=damp(e.op,up&&q>.06&&q<.88?1:0,up?9:14,dt);
  if(up&&e.j_!==c){e.j_=c;f.emit('fs_out',{p:g,i})}if(!up&&u>0&&e.d_!==c){e.d_=c;f.emit('fs_in',{p:g,i})}
  if(i%3===0&&up&&q>.5&&e.s_!==c&&c<2){e.s_=c;if(calm(f)&&f.r()<f.st.heat(f)+.15)f.shoot(e.p,1.7,(f.r()-.5)*6,(f.r()-.5)*5)}},
 // サソリ: 砂を割って飛び出し、こちらを向いたまま後ずさる。甲は通常弾をはじく。尾が上がっている間に節を撃つと止まり、全身に通るようになる
 sting(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,u=e.t-i*1.5;
  if(e.op===undefined){Object.assign(e,{nw:1,on:false,op:0,ch:0,wh:0,st:0,lv:0,gn:.5+i*.8,a:0,pl:2});e.p=[0,-999,0]}
  if(u<0)return;const hid=f.tp==='谷'||u>15;if(hid)e.lv+=dt;if(e.lv>1.1)return bye(f,e);
  const ds=lerp(215,124+i*30,smooth(0,2.2,u)),l=sd*(n>1?(i?-19:19):9)+9*Math.sin(u*.55+e.ph),at=x=>{const p=f.P(f.s+ds+x,l,0);return[p[0],f.d_.g(p[0],p[2]),p[2]]},g=at(0),ga=at(-12),gb=at(12),S=SIZE.scorp;
  if(e.nw){e.nw=0;e.on=true;e.hd=1;e.hl=e.hp;f.emit('sc_in',{p:g.slice()})}
  // 倒れた柱の上は乗り越える
  let hi=0;for(const q of f.d_.W)if(q.st==='down'&&near(q,[g[0],g[1]+4,g[2]],f.d_.g,5)){hi=q.P.r*1.75;break}e.hi=damp(e.hi||0,hi,7,dt);
  e.y_=damp(e.y_??g[1],g[1],16,dt);const jump=u<1.1?-13*(1-smooth(0,.4,u))+15*Math.sin(3.1416*sat((u-.12)/.8)):0,y=e.y_+3.9*S+e.hi+jump-13*smooth(0,1,e.lv);
  // 溜めて撃つ周期
  e.st=Math.max(0,e.st-dt);if(u>1.3&&!e.st&&!e.lv){if(!e.a){if((e.gn-=dt)<=0){e.a=1e-3;f.emit('sc_up',{p:[g[0],y,g[2]]})}}
   else{e.a+=dt;const t=e.a-T.up;if(t>T.hold&&!e.sh_){e.sh_=1;if(calm(f)){f.fan(e.b?add(e.b.p,qrot(e.b.q,mul([0,8,-5],S))):e.p,1.65,3,17,5);f.emit('sc_shot',{p:e.p.slice()})}}if(t>T.hold+T.hit+T.back){e.a=e.sh_=0;e.gn=T.wait*(.85+.4*f.r())}}}
  else{e.a=e.sh_=0}
  const t=e.a-T.up,open=e.a>.18&&t<T.hold;e.op=damp(e.op,e.st>0?-.35:e.a&&t<T.hold+T.hit+.3?1:0,e.st>0?12:7,dt);e.ch=open?sat(t/T.hold):damp(e.ch,0,20,dt);e.wh=damp(e.wh,t>T.hold&&t<T.hold+T.hit+.12?1:0,t>T.hold?26:6,dt);
  const nd=open&&e.op>.35?1:0,h=!nd&&!(e.st>0)?1:0;if(h&&!e.hd)e.hl=e.hp;e.hd=h;e.nd=nd;e.tk=damp(e.tk||0,0,7,dt);
  const fd=norm([f.p[0]-g[0],0,f.p[2]-g[2]]),pt=clamp(Math.atan2(ga[1]-gb[1],24),-.45,.45),q=qmul(qlook(fd,0),qaxis(X,pt+.5*(jump>0&&u<.9?Math.cos(3.1416*sat((u-.12)/.8)):0)));
  e.b={p:[g[0],y,g[2]],q};e.f=fd;e.rc=[ds,l,0];e.gy=g[1];e.rad=nd?8:10;e.k_n=damp(e.k_n||0,nd,12,dt);e.p=add(e.b.p,qrot(q,mul(node(bend(e)),S*e.k_n)))},
 // コブラ: 先の柱に巻きついて待つ。近づくと内側へ回り込んで首を伸ばし、えりを広げる。出ている間だけ狙える。巻いた柱が倒れると一緒に潰れる
 coil(f,e,dt){if(f.mode!=='rail')return bye(f,e);const D=f.d_;
  if(!e.hq){e.nw=1;e.on=false;e.p=[0,-999,0];const used=f.E.filter(o=>o.k==='cobra'&&o.hq).map(o=>o.hq),want=(e.i%2?-1:1)*e.sd,lo=f.s+455+e.i*105,L=D.O.filter(q=>q.st==='up'&&q.P.full&&!q.P.crk&&q.P.s>lo&&q.P.s<lo+900&&!used.includes(q));const q=L.find(q=>q.P.sd===want)||L[0];if(!q)return bye(f,e);
   e.hq=q;e.a=0;e.op=e.ch=e.sk=0;e.vy=-6+((e.i*.618+.2)%1)*17;e.Y=f.P(q.P.s,0,0)[1]+e.vy;e.sg=-q.P.sd}
  const q=e.hq,P=q.P,ds=P.s-f.s,S=SIZE.cobra;if(q.st!=='up'){if(q.st==='fall'&&q.t>.16){e.nw=0;f.damage(e,99,q.V,e.p.slice(),1);if(!e.gone)bye(f,e)}else if(q.st==='down')bye(f,e);if(e.gone)return}
  if(ds<18)return bye(f,e);if(ds<505||e.a>0){if(!e.a)f.emit('cb_out',{p:[P.x,e.Y,P.z]});e.a+=dt}const a=e.a;e.nw=a>0?0:1;
  const k=smooth(0,C.out,a)*(1-smooth(Ce,Ce+C.in,a)),ph=lerp(3.0,1.12,k),W=wrapR(P),fr=mul(P.F,-1),inn=mul(P.R,e.sg),o=add(mul(fr,Math.cos(ph)),mul(inn,Math.sin(ph)));
  e.on=a>.5&&a<Ce+.12;e.hid=!e.on;e.op=a>C.out*.55&&a<Ce?1:0;e.ch=a>Cx&&a<Cs?sat((a-Cx)/C.pull):0;
  // 引いて止まる → 0.12秒で突き出す → ゆっくり戻る
  e.sk=a<Cx||a>Ce?0:a<Cs?smooth(0,.26,a-Cx):a<Cs+C.hit?lerp(1,-1.5,(a-Cs)/C.hit):-1.5*(1-smooth(.16,C.hit+C.rest,a-Cs));
  if(a>Cs+C.hit*.7&&!e.sh_){e.sh_=1;if(calm(f)){f.fan(add(e.p,mul(e.f,5)),1.5,2,9,0);f.emit('cb_shot',{p:e.p.slice()})}}
  const nk=[P.x+o[0]*(W+2+11*k),e.Y-9,P.z+o[2]*(W+2+11*k)],fd=norm(sub(f.p,[nk[0],e.Y+6,nk[2]])),sw=Math.sin(e.t*2.1+e.ph)*k,q0=qmul(qlook(fd,-e.sg*.16*k+.07*sw),qaxis(X,.10+.34*e.sk)),c=add(nk,add(qrot(q0,[0,11*S,0]),mul(fd,-4*e.sk)));
  e.b={p:c,q:q0,k,ph,W};e.f=fd;e.rc=[ds,P.l+e.sg*(W+2+11*k),e.vy];e.p=add(c,qrot(q0,[0,2.2*S,-2.5*S]))}};
// 倒れてから爆発するまでの秒。力の抜けた残骸を描く
export const HD={fish:.3,scorp:.55,cobra:.5};
export function late(f){for(const v of f.ev){const e=v.e;if(!e||!UNITS[e.k])continue;
  if(v.t==='kill'){if(!e.kv&&!e.nw){v.hd=HD[e.k];e.kv=v}continue}if(v.t!=='hit'||v.mz)continue;v.mz=1;
  const x=dot(sub(v.p||e.p,e.b?.p||e.p),f.rt);e.hz=(e.hz||0)+1;e.hx=Math.abs(x)>.4?Math.sign(x):e.id&1?1:-1;if(e.k!=='scorp'||e.hp<=0||e.gone)continue;
  const k=v.k_;if(k===0&&e.hd){e.hp=e.hl;e.flash=.2;e.tk=1;f.emit('tink',{p:v.p||e.p.slice()});continue}
  // 節に当たった、または強い攻撃(1=溜め撃ち・柱 3=ビーム 4=ミサイル2発)で甲が割れて止まる
  if(!(e.st>0)&&(e.nd||k===1||k===3||k===4&&--e.pl<=0)){e.st=2.2;e.hd=0;e.a=e.sh_=0;e.gn=1.4;e.hp=Math.min(e.hp,10);f.emit('sc_stop',{p:e.p.slice(),nd:e.nd})}}}
export function killed(f,e){if(e.k==='fish')f.emit('fs_down',{p:e.p.slice()});else if(e.k==='scorp')f.emit('sc_down',{p:e.b.p.slice()});else if(e.k==='cobra')f.emit('cb_down',{p:e.p.slice()})}
