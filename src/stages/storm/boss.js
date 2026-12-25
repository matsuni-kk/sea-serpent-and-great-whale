// 巨大空母: 大波が自機を越えた直後に一斉射が来る(低く居れば、越えたばかりの波が受ける)。その波が船首へ当たると艦が持ち上がり、水の下の炉が数秒だけ出る。落ちた船首が立てる波は、上へかわす
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,norm,dist,qmul,qaxis,qrot}from'../../math.js';import{height,hOf,near,crestX,flow,CW}from'./wave.js';import{EYES,GUNS as G4,CUT,H,edge}from'./mega.js';import{foam}from'./gimmick.js';
export const U0=130,PIV=-90,BOW=371,AR=300,OFF=[560,-240]; // 水の流れる速さ 縦揺れの支点 船首の先 円の半径 艦の位置(円の中心から船体の真ん中まで): 現れた時→戦う時
const DUD=8.5; // 水面からこの高さより低ければ、一斉射は波に落ちる
const wrap=a=>a-Math.round(a/6.2831853)*6.2831853;
// 艦の座標 → 世界
export const on=(X,a)=>add(X.o,qrot(X.q,[a[0]-PIV,a[1],a[2]]));
// 遠くに姿が見えている間から使う、艦の置き場と揺れ
export function hull(f,X,dt){const G=f.g_.G,A=f.AC,x=A[0]+X.off,bx=x+BOW-30;
 // 船首に掛かっている大波を探す。d=波の頭が船首のどれだけ前か
 let tg=0,D=1e9;const bs=X.bst||0;const n0=near(bx,G);for(let n=n0-3;n<=n0+4;n++){if(n<0||hOf(n)<38)continue;const d=crestX(n,A[2],G)-bx;tg=Math.max(tg,smooth(70,-90,d)*(1-smooth(-330-bs*170,-440-bs*170,d)));if(d>-60&&d<D){D=d;X.bn=n}}X.bd=D;
 const k=f.mode==='rail'?.45:1;let T=.006+(.152+.030*bs)*tg*k,w=T>X.pt?3.1:4.3,z=.72;if(X.act==='die'){T=X.t<1.7?.235:.05;w=2.6}
 if(dt){X.pv+=(w*w*(T-X.pt)-2*z*w*X.pv)*dt;X.pt+=X.pv*dt;const hv=(height(x+60,A[2],G)+height(x-220,A[2],G))*.5-14;X.y=damp(X.y,hv*.35-1,1.4,dt);X.rl=damp(X.rl,.030*Math.sin(X.T*.61)+.018*Math.sin(X.T*1.13+1),2,dt)}else{X.pt=T;X.pv=0}
 X.lf=sat(X.pt/.15);X.p=[x+230,30,A[2]];/* 自機のいる舷の炉が正面から見えるよう、船首を反対へ少し振る */if(dt)X.yw=damp(X.yw||0,X.act==='arm'||X.act==='core'?.20*(X.sd||1):X.act==='die'?X.yw||0:0,.7,dt);X.q=qmul(qaxis([0,1,0],X.yw||0),qmul(qaxis([0,0,1],X.pt),qaxis([1,0,0],X.rl)));X.o=[x+PIV,X.y,A[2]];
 // 持ち上がり始め。船体が軋む
 if(X.pv>.10&&!X.lg&&X.act!=='die'){X.lg=1;f.emit('lift',{p:X.p.slice()})}else if(X.pv<0)X.lg=0;
 // 船首が水へ落ちた瞬間
 if(X.pv<-.09)X.fall=Math.max(X.fall||0,X.lf);if(X.act!=='die'&&X.fall>.35&&X.pt<.030){X.fall=0;X.sn=(X.sn||0)+1;const p=on(X,[BOW-22,0,0]);p[1]=height(p[0],p[2],G);f.emit('bslam',{p,k});if(k===1&&X.act!=='in'&&X.act!=='die')X.sg={t:0,x:p[0]+8,z:p[2],n:X.sn}}}
export const newHull=f=>({off:OFF[0],pt:0,pv:0,y:0,rl:0,T:0,t:0,act:'far',lf:0,bn:-1});
export function bossIn(f){const g=f.g_,h=g.far||newHull(f);g.far=null;const X=f.boss_({...h,k:'carrier',name:'巨大空母リヴァイアサン',en:'LEVIATHAN',act:'in',t:0,T:0,sv:null,vn:-1,cy:0,add:4,ez0:Math.max(sat((f.took-10.5)/4),sat(((g.mr||1)-1)*.35)),wk:0,op:false,fc:0,du:[],dn:{},bst:0,db:0});X.fp=f.p;hull(f,X,0);
 X.eyes=EYES.map((a,i)=>f.unit('eye',{own:X,m:'x',on:false,hp:i<2?92:268-22*X.ez0/* 何度も被弾した人には、少し早く終わる */,rad:i<2?16:18,sh:1.7,a:a.slice(),i}));X.core=X.eyes[2];X.tur=G4.slice(0,3).map((a,i)=>f.unit('btur',{own:X,m:'x',on:false,hp:[100,80,72][i],rad:15,a,ti:i,heavy:1}));X.parts=[...X.eyes,...X.tur];X.mouth=X.core;
 X.bars=()=>[[X.eyes[0].hp/X.eyes[0].max,.6],[X.eyes[1].hp/X.eyes[1].max,.6],[X.core.hp/X.core.max,1.7,X.act==='in'||X.act==='arm']];X.label=()=>X.act==='core'||X.act==='die'?['中央炉','']:[String(X.eyes.slice(0,2).filter(e=>e.hp>0).length),'脇の炉'];if(f.shield<=2)f.drop({p:on(X,[200,60,0])},'S');return X}
// 円形戦の座標での砲弾。重力で落ちる。飛ぶ間の65%までは、弾の壁ごと自機の回る動きに付いて行く(弾どうしの間隔は変えない)
const land=(f,o)=>{const T=Math.max(.05,o.T-o.t),[c,d]=f.orb(f.th-f.w*T),r=[-d[2],0,d[0]],to=mad(c,r,o.lv[0]);/* 着く時の水面からの高さで狙う。水面に張り付いた機体の上は、必ず通り過ぎる */to[1]=height(to[0]+(CW+U0)*T,to[2],f.g_.G)+o.lv[1];o.v=mul(sub(to,o.p),1/T);o.v[1]+=.5*o.gr*T};
function lob(f,p,l,v,T,gr,sc){const o={id:f.id++,k:'bullet',p:p.slice(),t:0,T,hp:1,sh:1,gr,lv:[l,v],hv:(f.X.vs_||0)<2||f.X.ez>.35?1:2,sc};land(f,o);f.B.push(o)}
export const lobs=(f,dt)=>{for(const o of f.B)if(o.gr){o.v[1]-=o.gr*dt;if(o.t<o.T*.65)land(f,o)}};
// 砲口。砲塔は自機の方へ回っているので、その向きの38m先
export const muzzle=(X,i)=>{const b=on(X,[G4[i][0],G4[i][1]+12,G4[i][2]]),t=X.fp;return t?mad(b,norm([t[0]-b[0],0,t[2]-b[2]]),38):b};
const ROW=[[23,43],[33],[13]]; // 砲塔ごとに受け持つ段の高さ
// 一斉射: 砲塔1つが高さ1段を受け持ち、横いっぱいに並べて撃つ。波の陰より上の空が埋まる。壊した砲塔の段だけ、すき間が空く
function volley(f,X,k){const L=X.tur.filter(e=>e.hp>0);if(!L.length)return;const ez=(X.vs_||0)<1||X.ez>.5,l0=(f.l+f.vl*.3)*.22+[0,4.4,-2.2][k],v0=[0,5,2.5][k];X.vt=X.T;for(const e of L)for(const row of ROW[e.ti])for(let c=-4;c<=4;c++)if(!ez||(c+k+(row/10|0))%2===0)lob(f,muzzle(X,e.ti),l0+c*8.8,v0+row,1.9+Math.abs(c)*.05,16);/* 波の腹へ落ちる弾。手前に水柱の列が立つ。当たらない */for(let c=-4;c<=4;c+=2)lob(f,muzzle(X,3),l0+c*8.8+4,4,1.9,16,1);X.du.push({t:1.9,n:X.vn});f.emit('volleyS',{p:muzzle(X,L[0].ti),L:[...L.map(e=>e.ti),3].map(i=>muzzle(X,i)),id:'B',big:1})}
// 巡航弾: 甲板から高く上がり、真上寄りから落ちて来る
export function csm(f,e,dt){const X=f.X;if(!X||f.mode!=='ring'){e.gone=1;return null}const u=e.t/e.T;if(u<.76){const k=1-Math.exp(-2.8*dt);e.to=e.to.map((x,i)=>x+(f.p[i]-x)*k)}const w=Math.min(u,1.2),s=Math.pow(w,1.35),a=4*Math.max(0,s*(1-s)),r=[-f.f[2],0,f.f[0]],p=add(add(mul(e.p0,1-s),mul(e.to,s)),add([0,a*92*(1-s*.3),0],mul(r,e.sd*30*Math.sin(3.14*sat(w)))));if(dt>0&&e.lp)e.f=norm(sub(p,e.lp));e.p=p;e.on=e.t>.35;
 if(u>.92&&!e.hitd&&f.phase==='play'&&dist(p,f.p)<6.5){e.hitd=1;f.why='誘導弾';f.hurt(1,p);f.why=null;e.gone=1;f.emit('samhit',{p:p.slice()})}if(u>1.08){e.gone=1;f.emit('samhit',{p:p.slice(),w:1})}return null}
const salvo=(f,X,n)=>{for(let i=0;i<n;i++)f.Q.push({t:.8+i*.24,f:()=>{if(f.X===X&&X.act!=='die'&&f.phase==='play'){const p=on(X,[20+i*12,H+3,-30+i*9]);f.unit('sam',{m:'csm',T:3.0+i*.3,p:p.slice(),p0:p,to:f.p.slice(),sd:i-(n-1)/2});f.emit('samup',{p})}}});f.emit('samwarn',{p:on(X,[30,H+4,-20])})};
export function ring(f,dt){const g=f.g_;
 // 円の動き: 船首の側だけを、左右の舷の炉が見える所まで飛ぶ。端まで来たら折り返す
 const X=f.X;if(!X)return;if(X.act!=='in'){const a=wrap(f.th),m=.95;if(Math.abs(a)>m){const s=Math.sign(a);f.th-=s*(Math.abs(a)-m)*Math.min(1,dt*3);if(f.w*s<0)f.w=damp(f.w,0,7,dt);if(f.dir_*s<0)f.dir_=-f.dir_;f.place_()}}}
export function boss(f,dt){const X=f.X,g=f.g_,G=g.G;if(!X)return;X.t+=dt;X.T+=dt;X.fp=f.p;{const z=f.p[2]-f.AC[2];if(!X.sd||Math.abs(z)>22)X.sd=z<0?-1:1}const P=f.phase==='play',go=a=>{X.act=a;X.t=0};
 /* 76秒を過ぎると攻めが激しくなる。波を使えば、その前に終わる */const ez=X.ez=X.ez0*(1-sat((X.T-76)/30)),rg=sat((X.T-76)/30);if(rg>0&&!X.rage){X.rage=1;f.emit('rage',{p:on(X,[0,90,50])})}
 if(X.act==='in'){// 船尾から追いつき、舷側をなめて船首へ回り込む。艦の大きさを見せる
  if(f.mode==='ring'){X.rt_=(X.rt_||0)+dt;const u=X.rt_,o=f.th;f.th=Math.PI*(1-smooth(.5,8.2,u));f.w=dt?(o-f.th)/dt:0;X.off=lerp(OFF[0],OFF[1],smooth(0,8.6,u));f.place_();if(P){if(u>.3&&!X.j0){X.j0=1;f.squad('gull',6,'sky',f.dir_)}if(u>3.4&&!X.j1){X.j1=1;f.squad('jet',4,'sky',-f.dir_,'B')}if((X.fc-=dt)<=0&&u>3&&u<7){X.fc=1.15;const e=X.tur[u<5?2:1];f.shoot(muzzle(X,e.ti),1.7,(f.r()-.5)*8,(f.r()-.5)*8);f.emit('muz',{p:muzzle(X,e.ti),d:norm(sub(f.p,on(X,e.a)))})}}if(u>8.6){f.dir_=1;f.w=0;go('arm');X.fc=.8}}else X.t=0}
 hull(f,X,dt);if(f.mode!=='ring')return;
 // 低く隠れて外させた砲弾は、波に落ちて不発のまま運ばれる。その波が船首の下へ着いた時に爆ぜて、艦を高く持ち上げ、炉を傷める
 X.bst=Math.max(0,X.bst-dt/4.2);for(const q of X.du)if((q.t-=dt)<=0&&P&&f.p[1]-height(f.p[0],f.p[2],G)<DUD){X.dn[q.n]=(X.dn[q.n]||0)+1;const x=crestX(q.n,f.p[2],G);f.emit('dud',{p:[x,height(x,f.p[2],G),f.p[2]],n:X.dn[q.n]})}X.du=X.du.filter(q=>q.t>0);
 for(const n in X.dn){const d=crestX(+n,f.AC[2],G)-(f.AC[0]+X.off+BOW-30);if(d<-70&&!X.du.some(q=>q.n==n)){const c=X.dn[n];delete X.dn[n];if(X.act!=='arm'&&X.act!=='core'||!P)continue;X.db++;X.bst=c/3;const p=on(X,[300,-24,0]);f.emit('dudblow',{p,k:c/3});for(const e of X.eyes)if(e.hp>0&&(e.i<2?X.act==='arm':X.act==='core'))f.damage(e,c*(e.i<2?5:8),null,e.p.slice(),2)}}
 const L=X.eyes.slice(0,2).filter(e=>e.hp>0),fight=X.act==='arm'||X.act==='core';
 if(X.act==='arm'&&!L.length&&X.t>.5){go('core');f.aid(X,X.core);f.emit('stun',{p:X.core.p});/* 次の砲が昇降機で上がって来る */for(const e of X.tur)if(e.hp<=0){e.hp=e.max*.8;e.dead=0;e.up=1}}
 if(fight&&P){
  // 一斉射: 大波が着く2.9秒前から予告し、波の頭が自機を越えた0.3〜1.1秒後に着弾する。越えたばかりの波の背に張り付けば、弾は波の頭が受ける
  const c=X.nb=nextBig(f);X.hd=(X.hd||0)-dt;if(X.sv===null&&c[0]<450&&c[0]>340&&X.vn!==c[1]&&X.tur.some(e=>e.hp>0)&&X.t>.4){X.vn=c[1];X.sv=0;X.vk=0;X.hd=4.1;f.emit('aimS',{p:muzzle(X,0),id:'B',T:1.3})}
  if(X.sv!==null){X.sv+=dt;for(const e of X.tur)e.glow=e.hp>0?sat(X.sv/1.3):0;while(X.vk<3&&X.sv>=1.34+X.vk*.38){volley(f,X,X.vk);X.vk++}if(X.vk>=3&&X.sv>2.2){X.sv=null;X.vs_=(X.vs_||0)+1;for(const e of X.tur)e.glow=0}}
  // 船首が上がっている間は、舷側の銃座が散発で撃つ。落ちた後は扇を2回
  if((X.fc-=dt)<=0&&X.sv===null){const up=X.lf>.45,x=up?170+f.r()*90:300,p=on(X,[x,H-7,X.sd*(edge(x)+3)]);X.fn=(X.fn||0)+1;if(up){X.fc=(X.act==='core'?.7:1.0)*(1+.83*ez);f.shoot(p,1.55,(f.r()-.5)*7,(f.r()-.5)*7)}else{X.fc=lerp(1.3,.7,rg)*(1+.73*ez);f.fan(p,1.75,X.act==='core'?6:5,X.fn%2?26:17,X.fn%2?0:9)}f.emit('muz',{p,d:norm(sub(f.p,p))})}
  // 中央炉だけになったら、船首が上がるたびに巡航弾
  if(X.lf>.4&&X.sln!==X.bn){X.sln=X.bn;X.cy++;if(X.act==='core'||X.cy%2===0)salvo(f,X,X.act==='core'?((X.core.hp<X.core.max*.5||rg>0)&&ez<.4?3:2):2)}
  if((X.add-=dt*(f.shield<=2?1.6:1))<=0){X.add=rg>0?9:13;/* 回復は、波で砲弾をかわして不発弾を作った回数ぶんだけ(最大1)。やり直した人には足す */const s=f.shield<=3&&(X.sp||0)<Math.min(1,X.db||0)+Math.floor(3*ez+.2);if(s)X.sp=(X.sp||0)+1;f.squad(X.act==='core'?'jet':'gull',X.act==='core'?4:7,'sky',f.dir_,s?'S':'B');f.emit('launch',{p:on(X,[330,H+2,8])})}}
 // 弱点は水から出ている間だけ
 for(const e of X.eyes){e.a[2]=X.sd*Math.abs(e.a[2]);e.p=on(X,e.a);e.f=qrot(X.q,[0,0,X.sd]);const w=height(e.p[0],e.p[2]+8*X.sd,G),out=e.p[1]>w-2&&dot(e.f,norm(sub(f.p,e.p)))>.10;e.out=out;e.on=fight&&e.hp>0&&out&&X.lf>.30&&(e.i<2?X.act==='arm':X.act==='core');if(e.on&&!e.was){f.emit('bare',{p:e.p.slice(),id:'E'+e.i});f.emit('open',{})}e.was=e.on}
 for(const e of X.tur){e.p=add(on(X,e.a),[0,11,0]);e.f=[1,0,0];e.up=damp(e.up||0,0,1.6,dt);e.on=fight&&e.hp>0&&X.sv!==null&&X.sv<1.75/* 砲塔の装甲は、撃つ間だけ開く */}
 X.op=X.eyes.some(e=>e.on);X.charge=X.sv!==null?sat(X.sv/1.3):0;
 // 落ちた船首が立てる波。水面を走って来る。上へ逃げるか宙返り
 const S=X.sg;if(S){S.t+=dt;S.r=28+232*S.t;S.h=27*Math.min(1,S.t*4)*Math.exp(-Math.max(0,S.t-.9)*.8);const d=Math.hypot(f.p[0]-S.x,f.p[2]-S.z);if(!S.hit&&Math.abs(S.r-d)<9&&P){const y=height(f.p[0],f.p[2],G);if(f.p[1]<y+S.h*.86){S.hit=1;f.why='船首の波';f.hurt(1,[f.p[0],y,f.p[2]]);f.why=null;f.kv=46;f.emit('surge',{p:f.p.slice()})}}if(S.t>1.9)X.sg=null}
 if(P&&X.core.hp<=0&&fight){f.kill_(X.core.p.slice(),20000);X.dt=0;X.sg=null;X.sv=null;for(const e of X.tur)e.glow=0;f.E=f.E.filter(e=>e.own);X.F=[0,0];X.A=[0,0]}
 if(X.act==='die'){// 最後の大波に乗り上げ、真ん中から折れて、前後が別々に沈む
  if((X.dt-=dt)<=0&&X.t<5.6){X.dt=X.t<1.7?.16:.13;const s=f.r()<.5?1:-1,u=X.t<1.7?lerp(330,CUT,X.t/1.7):CUT+(f.r()-.5)*(70+X.t*70);f.emit('bblow',{p:on(X,[u,8+f.r()*40,s*44*f.r()]),k:.8+f.r()*1.1,b:X.t>1.7})}
  if(X.t>1.7&&!X.crk){X.crk=1;f.emit('crack',{p:on(X,[CUT,30,0])})}if(X.t>1.7){const u=X.t-1.7;X.brk=.30*(1-Math.exp(-u*.9))+.05*u;X.snk=1.2*u*u*(1+.25*u)-12*Math.exp(-2*(u-.8)*(u-.8))}
  if(X.t>7){f.X=null;f.win_()}}}
// 自機へ向かって来る次の大波 [自機までの距離, 番号]
export function nextBig(f){const G=f.g_.G,x=f.p[0],n0=near(x,G);for(let n=Math.max(0,n0-1);n<n0+7;n++)if(hOf(n)>=38){const d=crestX(n,f.p[2],G)-x;if(d>-10)return[d,n]}return[1e9,-1]}
export function bkilled(f,e){const X=f.X;if(!X)return;if(e.k==='btur')f.emit('turdie',{p:e.p.slice(),big:1});else if(e.k==='eye'){f.emit('eyedie',{p:e.p.slice(),i:e.i});if(e.i<2){X.wk=Math.max(X.wk,.8);f.aid(X,e)}}}
// 自動の手: 予告で低く、船首の波で高く
export function bossBot(b,f,dt,O,IG){const k=b.k,X=f.X;if(!X||X.act==='in'||X.act==='die')return O;
 const S=X.sg;if(S&&S.n!==b.sgn&&S.t>k.rt*.6){b.sgn=S.n;if(b.r()<k.av+.15)b.up=1.3}if((b.up=(b.up||0)-dt)>0){const ty=.35;b.y+=clamp(ty-b.y,-k.sp*dt*2,k.sp*dt*2);O.y=b.y;return O}
 if(IG)return O;if(X.sv!==null&&X.sv>1.1+k.rt&&b.vn!==X.vn){b.vn=X.vn;if(b.r()<k.av+.10)b.hw=4.15-X.sv}
 if(b.hw>0&&!f.beam){/* 陰に居る間は撃っても波に当たる。溜めたまま待つ */if(!f.lz)O.sp=false;if(!O.fire&&f.ch>=.5)O.fire=true;b.y+=clamp(-.9-b.y,-k.sp*dt*2,k.sp*dt*2);O.y=b.y}return O}
