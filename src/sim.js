// 飛行・当たり・兵装・レース進行。描画から独立し、Nodeでもそのまま走る。
// 人の操作は I={x,y,fire,brake} だけ。加速・傾き・狭い隙間での機体の立て方・ミサイルは機体が自動で行う。
import{at,START,DS}from'./course.js';import{TUN,setPiece}from'./layout.js';import{STAGE}from'./stage.js';import{PACE}from'./pace.js';import{curve}from'./input.js';import{pilot}from'./pilot.js';import{Warn}from'./warn.js';import{rotorDist}from'./sea.js';
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,cross,len,norm,dist,mix3,qlook,qrot}from'./math.js';
const TOP=STAGE.length-1;
export const V={
 // --- 速さ ---
 acc:1.15,over:.75,surge:5, // 目標速度への追いつき・目標を超えた分の抜け・点火と押し出しの最中の追いつき(1/秒)
 lift:1.05,surgeT:.6, // 段階が上がった瞬間に目標を超える割合と秒数
 bleed:.4, // 旋回で失う速さ
 // --- 段階の進み(1で次の段階) ---
 need:[5.5,10,28,32,4.5], // ただ無傷で飛ぶだけで次の段階へ進むまでの秒数
 topT:4, // 最高段階が続く秒数。壁際・ゲート・破壊で伸びる
 idle:4, // 舵もビームもブレーキもこの秒数だけ触らないと、壊した分のほかは進みが止まる(手放しで上の段階へ行かせない)
 skim:34,skimK:5, // 壁までこの距離(m)から効き、触れる寸前で進みが(1+skimK)倍
 gateR:11,miss:1, // ゲートの輪の外でも通過とみなす幅(m)と、外したときに足す秒数
 gate:.03,gateC:.09,brk:.08,mine:.02,breach:.4, // ゲート・その中央・塊1つを壊し切る・機雷1個・近道の岩壁を抜けるごと
 hard:270, // 面へ向かう速さがこれ(m/s)を超えると激突。遅い段階では滑って助かり、速い段階では浅い角度でも激突する
 scrape:1,hit:1,crash:3,safeT:1.1, // 擦る・部品に当たる・激突で下がる段階数と、続けて下がらない秒数
 // --- 旋回 ---
 yaw:.94,yawP:.74,yawG:1.62,yawGP:.32,pitch:.9, // 回頭の最大rad/s(270m/s時)と、速さで重くなる度合い。Gはブレーキ中
 // --- ブレーキ ---
 brV:.76,brHold:.46,brT:1.5, // 踏んでいる間の目標速度の割合。brT秒を過ぎるとbrHoldまで落ち、段階の進みも減る
 brTap:.035,brP:.05, // 踏むたびに失う速さの割合と、段階の進み
 brC:.82,relV:.05,relC:.13,relP:.75, // 曲がったrad→蓄え・押し出しの速さ(踏む前の速さに対して)・段階の進み
 cutUp:1, // 近道を無傷で抜け切った時、続けてもう何段点火するか
 exV:480, // この速さ(m/s)より遅いほど、衝突の間際の舵を助ける
 hole:14,mis:4,misR:1.8}; // ビームが照準の周りを削れる最小の半径m・ミサイルの数・1発の自動装填の秒数
export const yawMax=(v,brake)=>brake?V.yawG*Math.pow(270/Math.max(v,200),V.yawGP):V.yaw*Math.pow(270/Math.max(v,200),V.yawP);
export class Sim{
 constructor(field,lay){this.F=field;this.C=field.course;this.lay=lay;this.col=field.newCol();this.ev=[];this.yawMax=yawMax;this.wn=new Warn(this);
  this.bx=new Map();for(const b of lay.boxes){if(b.ghost)continue;const R=Math.hypot(b.hu,b.hl);for(let i=Math.floor((b.x-R-10)/64);i<=(b.x+R+10)/64;i++)(this.bx.get(i)||this.bx.set(i,[]).get(i)).push(b);b.c=Math.cos(b.yaw);b.s=Math.sin(b.yaw)}
  for(const o of lay.obs)if(o.line){const m=this.C.main;let D=1e12,w=0;for(let i=0;i<m.N;i++){const d=(m.x[i]-o.x)**2+(m.z[i]-o.z)**2;if(d<D){D=d;w=m.w[i]}}o.own=Math.sqrt(D)>w} // own=本線の谷の外。近道だけを塞ぐ岩壁
  this.reset()}
 reset(){const m=this.C.main,a=at(m,20);Object.assign(this,{p:[a.x,a.y,a.z],yaw:Math.atan2(-a.hz,a.hx),pitch:0,roll:0,yr:0,pr:0,v:150,vd:[a.hx,0,a.hz],s:20,line:0,off:0,
   stage:0,stageP:0,braking:false,charge:0,ready:false,topStage:0,topN:0,ups:0,downs:0, // stageP=次の段階までの進み。最高段階では残り時間
   phase:'count',cd:3.2,t:0,pen:0,gate:0,splits:[],dead:0,skim:0,safe:20,sd:99,perfect:0,crashes:0,scrapes:0,destroyed:0,miss:0,g:1,top:0,invul:0,src:{},
   kick:0,kv:0,brT:0,brV:0,ta:0,tp:0,guard:0,cool:0,knife:0,knT:0,back:0,idle:0,held:false,relT:-1,go:0,
   lt:0,lz:null,firing:0,missiles:[],mis:V.mis,misT:0,misC:0,aimT:0,cut:{q:0,n:0,bad:false,hit:false,end:false},cuts:0,pi:null,
   boost:false,hiG:false,strafe:0,owe:0,upW:0,outT:0,slowT:0,slowS:0,asT:0,asD:1,side:1,mid:0}); // 見た目の側が読む別名: boost=点火や押し出しの最中 hiG=ブレーキ中 strafe=廃止(常に0)
  for(const o of this.lay.obs){o.ang=0;o.thru=o.hit=false;o.alive=o.n;o.got=0;for(const q of o.pc){q.a=1;setPiece(o,q)}}this.ev.length=0;this.wn.reset();this.warn=this.wn.on}
 emit(t,d){this.ev.push({...d,t})} // tは出来事の種類。中身に t という名前を使わない
 fwd(){const c=Math.cos(this.pitch);return[Math.cos(this.yaw)*c,Math.sin(this.pitch),-Math.sin(this.yaw)*c]}
 quat(){return qlook(this.fwd(),this.roll)}
 // 固体までの距離(岩・坑道の内壁・建物)
 solid(p){const F=this.F,c=F.column(p[0],p[2],this.col);let d=F.density(p[0],p[1],p[2],c);const o=c.L[0],L=this.lay;
  if(o.d<90&&o.s>L.T0&&o.s<L.T1){const x=Math.abs(o.lat)-TUN.hw+TUN.r,y=Math.abs(p[1]-o.y-TUN.cy)-TUN.hh+TUN.r;const q=TUN.r-(Math.hypot(Math.max(x,0),Math.max(y,0))+Math.min(Math.max(x,y),0));if(q<d)d=q}
  const b=this.bx.get(Math.floor(p[0]/64));if(b)for(const k of b){const u=p[0]-k.x,w=p[2]-k.z,a=Math.abs(u*k.c-w*k.s)-k.hu,e=Math.abs(u*k.s+w*k.c)-k.hl,y=Math.abs(p[1]-k.y)-k.hv;const q=Math.hypot(Math.max(a,0),Math.max(e,0),Math.max(y,0))+Math.min(Math.max(a,e,y),0);if(q<d)d=q}
  if(F.extra)d=F.extra(p,d); // 面が足す固い物
  if(L.sea)d=rotorDist(L.sea,p,d); // 回る風車の羽根
  return d}
 full(p){return this.F.dry?this.solid(p):Math.min(this.solid(p),p[1]-0)} // 海面込み
 normal(p){const e=1.5,d=this.full(p);return norm([this.full([p[0]+e,p[1],p[2]])-d,this.full([p[0],p[1]+e,p[2]])-d,this.full([p[0],p[1],p[2]+e])-d])}
 track(){const o=this._o||(this._o={}),l=this.C.main;let i=clamp(Math.round(this.s/DS),0,l.N-1),b=1e12,bi=i;for(let j=Math.max(0,i-25);j<=Math.min(l.N-1,i+60);j++){const u=this.p[0]-l.x[j],w=this.p[2]-l.z[j],D=u*u+w*w;if(D<b){b=D;bi=j}}
  const u=this.p[0]-l.x[bi],w=this.p[2]-l.z[bi];let s=bi*DS+clamp(u*l.hx[bi]+w*l.hz[bi],-DS,DS),d=Math.sqrt(b),ln=0;
  for(let q=1;q<this.C.lines.length;q++){const L=this.C.lines[q];if(this.s>L.s0-60&&this.s<L.s1+60){this.F.nearest(q,this.p[0],this.p[2],o);if(o.d<d-4&&o.d<60){d=o.d;ln=q;s=L.s0+(L.s1-L.s0)*o.s/L.L}}}
  this.line=ln;this.off=d;this.s=s;return at(l,s)}
 // --- 段階 ---
 // k=進んだ理由(計測用)。撃っている間は、壊した分と近道のほかは進まない
 // その場所で出せる段階と速度の上限。障害物が見えてから届くまで1秒を切らせない
 pace(s,ln=this.line){const P=PACE[ln]||PACE[0];let i=0,j=P.length-1;while(i<j){const k=(i+j+1)>>1;if(P[k][0]<=s)i=k;else j=k-1}return P[i]}
 room(){const e=this.s+this.v*2.6;let c=TOP;for(let s=this.s;s<e;s+=100)c=Math.min(c,this.pace(s)[1]);return c} // この先2.6秒で出せる段階
 gain(x,k){if(this.phase!=='race'||this.dead>0||!(x>0))return;if((this.firing>0||this.idle>V.idle)&&k!=='壊す'&&k!=='近道')return;this.src[k]=(this.src[k]||0)+x;if(this.stage===TOP){this.stageP=Math.min(1,this.stageP+x*.6);return}this.stageP=Math.min(1,this.stageP+x)}
 up(){this.stage++;this.ups++;this.stageP=this.stage===TOP||this.owe>0?1:0;if(this.owe>0)this.owe--;this.upW=.5;if(this.stage>this.topStage)this.topStage=this.stage;if(this.stage===TOP)this.topN++;this.push(STAGE[this.stage].v*V.lift,V.surgeT);this.emit('stage',{n:this.stage})}
 down(k,why,p=0){const n=Math.max(0,this.stage-k);this.stageP=p;this.owe=why==='narrow'?this.owe+k-1:0;if(n===this.stage)return;this.stage=n;this.downs++;this.kick=0;this.emit('stagedown',{n,why})}
 push(v,t){this.kv=this.kick>0?Math.max(this.kv,v):v;this.kick=Math.max(this.kick,t)}
 step(dt,I){const L=this.lay,br=!!I.brake;
  for(const o of L.obs)if(o.spin&&Math.abs(o.s-this.s)<2600){o.ang+=o.spin*dt;for(const q of o.pc)if(q.a)setPiece(o,q)}
  if(this.phase==='count'){this.cd-=dt;const m=this.C.main;if(br){this.held=true;this.relT=-1}else if(this.held){this.held=false;this.relT=this.cd}this.braking=this.hiG=br;
   this.s+=this.v*dt*.42;const a=at(m,this.s);this.p=[a.x,a.y,a.z];this.sd=this.p[1];if(this.cd<=0){this.phase='race';this.t=0;this.v=250;this.push(STAGE[0].v,.6);this.emit('go',{});this.go=br?.3:this.relT>=0&&this.relT<.3?.01:0}
   this.stepMis(dt);return}
  if(this.phase==='done'){this.leave(dt);return} // コースはゴールの330m先で終わる。通り道を追わせると引き返して岩に当たるので、沖へ抜けさせる
  if(this.dead>0){this.wn.step(dt);this.warn=this.wn.on;this.dead-=dt;if(this.phase==='race')this.t+=dt;if(this.dead<=0)this.respawn();this.stepMis(dt);return}
  if(this.phase==='race')this.t+=dt;if(this.invul>0)this.invul-=dt;if(this.guard>0)this.guard-=dt;if(this.cool>0)this.cool-=dt;
  if(this.go>0){this.go-=dt;if(!br){this.go=0;this.perfect=1;this.gain(.6,'発進');this.push(STAGE[1].v*.92,.6);this.emit('perfect',{})}}
  if(Math.abs(I.x||0)>.03||Math.abs(I.y||0)>.03||I.fire||br)this.idle=0;else this.idle+=dt;
  const a=this.at=this.track();if(this.phase==='race'&&this.vd[0]*a.hx+this.vd[2]*a.hz<-.1){if((this.back+=dt)>.9){this.back=0;this.down(1,'back',0);this.respawn();return}}else this.back=0; // 逆走が続いたら本線へ戻す
  if(this.phase==='race'&&this.lost(a,dt)){this.down(1,'back',0);this.respawn();return}
  this.brake(dt,br&&this.phase==='race'||(br&&this.phase==='done'));
  // --- 旋回 --- 人の舵 + 弱い補助
  const g=this.braking,mt=yawMax(this.v,g),mp=V.pitch*Math.pow(270/Math.max(this.v,200),.3)*(g?1.3:1),hx=clamp(I.x||0,-1,1),hy=clamp(I.y||0,-1,1),as=this.assist(a,hx,hy,mt);
  const ex=as[0]*hx>0?1+.25*clamp((V.exV-this.v)/110,0,1):1; // 逃げる向きへ切っている時は限界を少し越えて助ける。速い段階では助けず、ブレーキが要る
  this.yr=damp(this.yr,clamp(curve(hx)*mt+as[0],-mt*ex,mt*ex),g?13:10,dt);this.pr=damp(this.pr,curve(hy)*mp+as[1],10,dt);
  this.yaw-=this.yr*dt;this.pitch=clamp(this.pitch+this.pr*dt,-.9,.9);
  // 天井: 谷を越えて近回りできない高さで、機首が上がらなくなる
  const ceil=a.y+(a.t===2?150:a.w>95?165:125),over=sat((this.p[1]-ceil+45)/45);if(over>0)this.pitch=Math.min(this.pitch,lerp(.9,-.16,over));
  if(g){this.ta+=this.yr*dt;this.tp+=this.pr*dt;this.charge=Math.min(1,Math.abs(this.ta)*V.brC+Math.abs(this.tp)*.3)} // 左右に振っても溜まらない。向きが変わった分だけ
  // --- 傾き --- 曲がる向きへ自然に傾き、狭い隙間では機体を立てる
  const f0=this.fwd();if((this.knT-=dt)<=0){this.knT=1/30;this.kn=this.narrow(f0)}
  this.knife=damp(this.knife,this.kn?1:0,this.kn?12:4.5,dt);const bank=clamp(this.yr/.8,-1,1)*1.18*(g?1.18:1);if(!(this.knife>.05))this.kd=Math.sign(this.yr||this.kd||1)||1;
  this.roll=damp(this.roll,lerp(bank,this.kd*1.5708,smooth(0,.7,this.knife)),lerp(7.5,14,this.knife),dt);
  // --- 速さ ---
  const P=this.pace(this.s);let vt=STAGE[this.stage].v;
  if(g)vt*=this.brT>V.brT?V.brHold:V.brV;
  if(this.kick>0&&!g){this.v+=(this.kv-this.v)*(1-Math.exp(-V.surge*dt)*1);this.kick-=dt}else this.v+=(vt-this.v)*(1-Math.exp(-(g?2.1:vt>this.v?V.acc:V.over)*dt));
  this.boost=this.kick>0&&!g&&this.kv>STAGE[this.stage].v*1.03;
  this.v-=this.v*V.bleed*(g?.35:1)*(this.yr*this.yr+.6*this.pr*this.pr)*dt;
  if(this.v>P[2])this.v=damp(this.v,P[2],6,dt);
  this.v=clamp(this.v,110,900);this.top=Math.max(this.top,this.v);
  const f=this.fwd(),kf=1-Math.exp(-(g?7:11)*dt);this.vd=norm(add(mul(this.vd,1-kf),mul(f,kf)));
  const rt=norm(cross(f,[0,1,0]));this.g=damp(this.g,1+Math.hypot(this.yr,this.pr)*this.v/60,6,dt);
  this.p=mad(this.p,this.vd,this.v*dt);
  this.touch(dt,f,rt);if(this.dead<=0)this.pieces(f,rt);
  if(this.dead<=0)this.grow(dt);
  this.shortcut();this.wn.step(dt);this.warn=this.wn.on; // warn={pull,wall,brake} のうち、いま出ているもの
  // --- 兵装 ---
  this.lz=null;this.misT+=dt;this.misC-=dt;if(this.mis<V.mis&&this.misT>V.misR){this.mis++;this.misT=0;this.emit('reload',{})}
  if(I.fire&&this.dead<=0){this.firing=.25;this.laser(dt,f,rt)}else{this.aimT=0;if(this.firing>0)this.firing-=dt}
  this.stepMis(dt);
  // --- ゲートとゴール ---
  if(this.phase==='race'){const G=L.gates[this.gate];if(G){const al=(this.p[0]-G.p[0])*G.f.hx+(this.p[2]-G.p[2])*G.f.hz;if(al>0&&this.s>G.s-120){const d=dist(this.p,G.p),lat=Math.sqrt(Math.max(0,d*d-al*al)),ok=G.finish||lat<G.r+V.gateR;this.splits.push(this.t+this.pen);
     if(ok&&!G.finish){this.gain(lat<11?V.gateC:V.gate,'ゲート');this.push(Math.max(this.v,STAGE[this.stage].v)*1.02,.15);this.emit('gate',{i:this.gate,c:lat<11})}else if(!ok){this.pen+=V.miss;this.miss++;this.emit('gatemiss',{i:this.gate})}
     if(G.finish){this.phase='done';this.final=this.t+this.pen;this.emit('finish',{sec:this.final})}this.gate++}}
   if(this.s>this.safe+40&&this.sd>9&&this.line===0)this.safe=this.s}
 }
 // 時間と壁際で段階を進める。撃っている間とブレーキの間は進まない
 grow(dt){if(this.phase!=='race')return;const n=this.stage,cap=this.pace(this.s)[1];
  if(n>cap){this.down(n-cap,'narrow',1);return} // 見通しの悪い所に入った。飛び方のせいではないので、抜けたら元の段階まで続けて点火する(oweは残りの段数)
  if(this.braking||this.firing>0||this.cool>0){if(n===TOP)this.stageP-=dt/V.topT*.5}
  else if(n===TOP)this.stageP-=dt/V.topT*(1-.75*this.skim);
  else {this.gain(dt/V.need[n],'時間');this.gain(dt/V.need[n]*V.skimK*this.skim,'壁際')};
  if(n===TOP&&this.stageP<=0){this.down(1,'end',.25);return}
  this.ready=n<TOP&&this.stageP>=1;if(this.ready&&!this.braking&&(this.upW-=dt)<=0&&this.room()>n)this.up()}
 // ブレーキ: 踏むと急に曲がれる。離すと、曲がった分だけ踏む前より速く押し出される。直線・連打・踏みっぱなしは損
 brake(dt,on){
  if(on&&!this.braking){this.braking=this.hiG=true;this.charge=this.ta=this.tp=this.brT=0;this.brV=Math.max(this.v,STAGE[this.stage].v*.9);this.v*=1-V.brTap;if(this.stage<TOP)this.stageP=Math.max(0,this.stageP-V.brP);this.kick=0;this.emit('brake',{})}
  if(on){this.brT+=dt;if(this.brT>V.brT){this.stageP-=.5*dt;if(this.stageP<=0){this.down(1,'brake',.5);if(!this.stage)this.stageP=0}}}
  if(!on&&this.braking){this.braking=this.hiG=false;const c=this.charge;this.charge=0;if(c>.15&&this.dead<=0){const k=this.brT>V.brT?.5:1;this.push(Math.max(this.brV,STAGE[this.stage].v)*(1+V.relV+V.relC*c*k),.22+.4*c);this.gain(V.relP*c*k+V.brP,'押出');this.emit('release',{c})}}}
 // 補助: 壁へ向かう時だけ逃がす。浅い角度なら弱く、正面から激突する角度では届く直前ほど強く。上下を触っていない時は谷の高さへゆるく戻す。
 // 逆へ舵を切れば補助は消え、人の入力が常に勝つ
 assist(a,hx,hy,mt){let y=0,p=0;const T=.95,far=this.v*T+20,D=this.ray(this.p,mad(this.p,this.vd,far),22);
  if(D<far-9){const u=1-D/far,q=mad(this.p,this.vd,D),r=norm(cross(this.vd,[0,1,0])),hit=sat(-dot(this.normal(q),this.vd)),l=this.full(mad(q,r,24))-this.full(mad(q,r,-24)),w=this.full(add(q,[0,18,0]))-this.full(add(q,[0,-18,0])),k=.3*u+1.1*u*u*hit*hit;
   if(!(this.asT>0)||Math.abs(l)>12)this.asD=Math.abs(l)>1.5?Math.sign(l):Math.sign(hx)||-Math.sign(a.k)||1;this.asT=.3; // 真正面で左右が同じなら、一度決めた側を保つ
   const d=this.asD*Math.max(.45*hit,Math.min(1,Math.abs(l)/14)),e=clamp(w/14,-1,1),keep=(h,s)=>h*s<0?Math.max(0,1-Math.abs(h)*1.6):1;y=d*Math.min(.85,k)*mt*keep(hx,d);p=e*Math.min(.6,k)*.7*keep(hy,e)}else if(this.asT>0)this.asT-=1/120;
  if(Math.abs(hy)<.08){const dy=a.y-this.p[1],i=Math.min(this.C.main.N-2,Math.round(this.s/DS)+4),sl=(this.C.main.y[i+1]-this.C.main.y[i-1])/(2*DS),to=clamp(dy/(this.v*1.5),-.13,.13)+sl;p+=clamp((to-this.pitch)*1.5,-.35,.35)}
  return[y,p]}
 // ゴール後: 終点の向きへ機首をそろえ、ゆるく上昇して水平に戻す。正面が塞がっていれば、さらに上へ逃げる
 leave(dt){const m=this.C.main,e=at(m,m.L-2),yw=Math.atan2(-e.hz,e.hx);let d=yw-this.yaw;d-=Math.round(d/6.28318)*6.28318;const h=this.p[1]-e.y,free=this.ray(this.p,mad(this.p,this.vd,900),30)>860;this.braking=this.hiG=this.boost=false;this.kick=0;this.firing=0;this.lz=null;this.skim=damp(this.skim,0,3,dt);this.knife=damp(this.knife,0,4.5,dt);
  this.yr=damp(this.yr,clamp(-d*1.6,-.5,.5),4,dt);const to=free?.16*sat((260-h)/160):.5;this.pr=damp(this.pr,clamp((to-this.pitch)*1.8,-.6,.6),5,dt);this.yaw-=this.yr*dt;this.pitch+=this.pr*dt;this.roll=damp(this.roll,clamp(this.yr/.8,-1,1)*1.18,4,dt);
  this.v=damp(this.v,Math.max(300,STAGE[this.stage].v*.8),.5,dt);this.vd=norm(add(mul(this.vd,1-10*dt),mul(this.fwd(),10*dt)));this.p=mad(this.p,this.vd,this.v*dt);const c=this.full(this.p);this.sd=c;if(c<6)this.p=mad(this.p,this.normal(this.p),6-c);
  this.g=damp(this.g,1,4,dt);this.at=this.track();this.wn.step(dt);this.warn=this.wn.on;this.stepMis(dt)}
 // 道に迷った: 坑道の区間で坑道の外(山の上など)に出た、または1.5秒で60mも進めていない
 lost(a,dt){const lat=-(this.p[0]-a.x)*a.hz+(this.p[2]-a.z)*a.hx,h=this.p[1]-a.y;this.outT=a.t===1&&!this.line&&(Math.abs(lat)>52||Math.abs(h)>48)?this.outT+dt:0;
  if((this.slowT+=dt)>1.5){const d=this.s-this.slowS;this.slowT=0;this.slowS=this.s;if(d<60&&d>-400)return true}if(this.outT>.35){this.outT=0;return true}return false}
 // 進む先で左右が翼幅より狭く、上下が空いているか(壊れる部品も含めて見る)
 clear(p,near){let d=this.full(p);for(const[o,q]of near){const x=p[0]-q.x,y=p[1]-q.y,z=p[2]-q.z;if(Math.abs(x*o.hx+z*o.hz)>14)continue;const e=Math.hypot(-x*o.hz+z*o.hx,y)-q.rad*.86;if(e<d)d=e}return d}
 narrow(f){const r=norm(cross(f,[0,1,0])),u=cross(r,f),near=[];for(const o of this.lay.obs)if(o.alive&&Math.hypot(o.x-this.p[0],o.z-this.p[2])<o.R+this.v*.45)for(const q of o.pc)if(q.a)near.push([o,q]);
  for(const t of[.02,.1,.2,.3]){const c=mad(this.p,this.vd,this.v*t);if(this.clear(c,near)<.8)continue;const h1=this.clear(mad(c,r,7),near),h2=this.clear(mad(c,r,-7),near),h=Math.min(h1,h2);if(h>1||Math.max(h1,h2)>4)continue;const v=Math.min(this.clear(mad(c,u,7),near),this.clear(mad(c,u,-7),near));if(v>h+1.5)return true}return false}
 // --- 岩・建物・海面との接触 --- 正面から深く当たれば激突、それ以外は面に沿って滑らせる
 touch(dt,f,rt){const wr=Math.cos(this.roll),wu=-Math.sin(this.roll),up=cross(rt,f),wing=add(mul(rt,wr*6.2),mul(up,wu*6.2));
  const dc=this.full(this.p),dl=this.full(sub(this.p,wing)),dr=this.full(add(this.p,wing)),dn=this.full(mad(this.p,f,9));this.sd=Math.min(dc,dl+3,dr+3);
  this.skim=damp(this.skim,sat((V.skim-Math.min(dl,dr,dc))/(V.skim-5)),8,dt);
  const pen=Math.max(2.6-dc,.7-dl,.7-dr,1-dn);if(pen<=0||this.invul>0)return;
  const n=this.normal(this.p),vn=-dot(this.vd,n)*this.v;if((vn>V.hard&&vn>.42*this.v&&dn<1)||dc<-3){this.crash(dc<-3?'埋没':'岩');return}
  // 押し戻しても先が塞がっているなら(張り出しの角)、面に沿う向きへさらに逃がす
  this.p=mad(this.p,n,pen+.25);this.vd=norm(mad(this.vd,n,Math.max(0,vn/this.v)*1.25));const h=[this.at.hx,0,this.at.hz],w=dot(this.vd,h);if(w<.5){const t=mad(h,n,-Math.min(0,dot(h,n)));this.vd=norm(mad(this.vd,t,.6-w))} // 跳ね返って逆走しない
  for(let k=0;k<4&&this.full(mad(this.p,this.vd,this.v*.07))<2;k++)this.vd=norm(mad(this.vd,this.normal(mad(this.p,this.vd,this.v*.05)),.16));
  const pi=Math.asin(clamp(this.vd[1],-1,1)),ya=Math.atan2(-this.vd[2],this.vd[0]);this.pitch=lerp(this.pitch,pi,.5);let dy=ya-this.yaw;dy-=Math.round(dy/6.28318)*6.28318;this.yaw+=dy*.5;
  this.v*=1-.9*dt;this.v-=Math.max(0,vn)*.05;this.hurt(V.scrape,'scrape');this.emit('scrape',{p:dl<dr?sub(this.p,wing):add(this.p,wing),n,vn})}
 // 段階を下げる。続けて擦っても、しばらくは1回分だけ
 hurt(k,why){this.cool=.35;if(this.guard>0)return;this.guard=V.safeT;this.scrapes++;this.down(k,why,this.stage?.2:0);this.v=Math.min(this.v,STAGE[this.stage].v*1.12)}
 // --- 壊せる部品との接触 --- 端や残り1〜2個なら弾いて1段階、固まりに突っ込めば激突
 pieces(f,rt){const up=cross(rt,f),wr=Math.cos(this.roll),wu=-Math.sin(this.roll);for(const o of this.lay.obs){if(!o.alive)continue;const dx=o.x-this.p[0],dy=o.y-this.p[1],dz=o.z-this.p[2];if(dx*dx+dy*dy+dz*dz>(o.R+90)**2)continue;
   for(const q of o.pc)if(q.a){const u=[q.x-this.p[0],q.y-this.p[1],q.z-this.p[2]];const al=dot(u,f);if(al<-9||al>14)continue;const lat=dot(u,rt),ver=dot(u,up),w=clamp(lat*wr+ver*wu,-6.2,6.2),ex=lat-w*wr,ey=ver-w*wu;if(ex*ex+ey*ey<(q.rad*.86+.8)**2&&Math.abs(al)<q.rad*.8+8){o.hit=true;if(this.invul>0){this.kill(o,q,1);continue}
     const pq=[q.x,q.y,q.z];if(o.kind==='mine'){this.kill(o,q,1);this.blast(pq,26);this.hurt(2,'hit');this.v*=.8;this.emit('hit',{});break}
     let n=0;for(const z of o.pc)if(z.a&&Math.hypot(z.x-q.x,z.y-q.y,z.z-q.z)<15)n++;
     if(Math.hypot(ex,ey)>q.rad*.55||n<4){this.kill(o,q,1);this.hurt(V.hit,'hit');this.v*=.94;this.emit('hit',{})}else{this.blast(pq,16);this.crash('部品');return}}}}}
 // 近道: 塞ぐ岩壁を撃って穴を開け、かすらず通り抜けるたびに段階が進む。2枚以上を抜き、一度もぶつからずに出口まで来れば、その場で次の段階へ点火する。
 // ぶつかった壁には得がなく、出口の点火も消える。墜落したらその回の近道の得はすべて消える
 shortcut(){if(this.phase!=='race'||this.dead>0)return;const c=this.cut,L=this.C.lines;
  if(!c.q||this.s>L[c.q].s1+200)for(let q=1;q<L.length;q++)if(q!==c.q&&this.s>L[q].s0-200&&this.s<L[q].s0){Object.assign(c,{q,n:0,bad:false,hit:false,end:false});const l=L[q],b=at(l,l.L*.5),m=this.C.main;let a=null,D=1e12;for(let s=l.s0;s<l.s1;s+=16){const p=at(m,s),d=(p.x-b.x)**2+(p.z-b.z)**2;if(d<D){D=d;a=p}}this.emit('cutnear',{d:Math.sign((b.x-a.x)*-a.hz+(b.z-a.z)*a.hx)})}
  if(!c.q)return;for(const o of this.lay.obs)if(o.line===c.q&&!o.thru){const x=this.p[0]-o.x,z=this.p[2]-o.z,al=x*o.hx+z*o.hz;if(al>4&&al<80&&x*x+z*z<12100){o.thru=true;if(o.hit)c.hit=true;else if(o.own&&!c.bad&&o.n-o.alive>=3&&Math.abs(z*o.hx-x*o.hz)<34){c.n++;this.gain(V.breach,'近道');this.push(Math.max(this.v,STAGE[this.stage].v)*1.05,.35);this.emit('breach',{n:c.n})}}}
  if(!c.end&&this.line===c.q&&this.s>L[c.q].s1-150){c.end=true;if(!c.bad&&!c.hit&&c.n>=2){this.cuts++;this.gain(1,'近道');this.owe=Math.max(this.owe,V.cutUp);this.push(STAGE[this.stage].v*1.08,.5);this.emit('cutexit',{})}}}
 crash(k){if(this.dead>0||this.invul>0)return;if(this.cut.q&&this.s<this.C.lines[this.cut.q].s1)this.cut.bad=true;this.emit('crash',{k,p:this.p.slice(),v:mul(this.vd,this.v)});this.dead=1.15;this.crashes++;this.down(V.crash,'crash');this.kick=0;this.boost=this.braking=this.hiG=false;this.charge=0;this.lz=null}
 respawn(){const m=this.C.main;let s=Math.max(START,this.safe-170);for(let k=0;k<30;k++){const a=at(m,s);if(this.solid([a.x,a.y,a.z])>16&&!this.lay.obs.some(o=>o.alive&&o.line===0&&Math.abs(o.s-s-90)<100))break;s-=40}
  const a=at(m,s);this.p=[a.x,a.y,a.z];this.yaw=Math.atan2(-a.hz,a.hx);this.pitch=this.roll=this.yr=this.pr=this.knife=0;this.vd=[a.hx,0,a.hz];this.v=STAGE[this.stage].v*.95;this.s=s;this.safe=s;this.slowT=this.outT=0;this.slowS=s;this.invul=1.1;this.emit('respawn',{})}
 kill(o,q,why){if(!q.a)return;q.a=0;o.alive--;this.destroyed++;if(why!==1){if(o.kind==='mine')this.gain(V.mine,'壊す');else{const c=Math.min(o.n,12);if(o.got<c){o.got++;this.gain(V.brk/c,'壊す')}}} // 塊ごとに進む量は決まっていて、削り続けても増えない
  this.emit('piece',{p:[q.x,q.y,q.z],q:q.q,mesh:q.mesh,sc:q.sc,tint:q.tint,o,why,yaw:o.yaw,ang:o.ang});if(!o.alive)this.emit('clear',{o})}
 blast(p,R,hot){this.emit('blast',{p,R});const ch=[];for(const o of this.lay.obs){if(!o.alive||Math.hypot(o.x-p[0],o.y-p[1],o.z-p[2])>o.R+R+90)continue;for(const q of o.pc)if(q.a&&Math.hypot(q.x-p[0],q.y-p[1],q.z-p[2])<R+q.rad*.5){this.kill(o,q,2);if(o.kind==='mine')ch.push([q.x,q.y,q.z])}}for(const c of ch)this.blast(c,24)}
 targets(range,cone,n){const f=this.fwd(),A=[];for(const o of this.lay.obs){if(!o.alive)continue;const dS=o.s-this.s;if(dS<-20||dS>range+200)continue;let b=null,bs=1e9;for(const q of o.pc)if(q.a){const u=[q.x-this.p[0],q.y-this.p[1],q.z-this.p[2]],d=len(u),c=dot(u,f)/d;if(d<range&&d>50&&c>cone){const sc=Math.acos(Math.min(1,c))*d;if(sc<bs){bs=sc;b={o,q,d,c,sc}}}}if(b)A.push(b)}A.sort((a,b)=>a.d-b.d);return A.slice(0,n)}
 // 岩に隠れず狙える部品のうち、照準に一番近いもの。壁の端の埋まった部品に照準が張り付いて穴が開かなくなるのを防ぐ
 ray(from,to,N=46){const d=sub(to,from),D=len(d);let t=0;for(let i=0;i<N&&t<D-8;i++){const c=this.full(mad(from,d,t/D));if(c<1.5)return t;t+=Math.max(c*.95,4)}return D}
 seen(o,from,f,cone){const A=[];for(const q of o.pc)if(q.a){const u=[q.x-from[0],q.y-from[1],q.z-from[2]],d=len(u),c=dot(u,f)/d,e=Math.acos(Math.min(1,c))*d;if(c>cone||(c>.9&&e<V.hole))A.push([e,q,d])} // 近くでも機体が通る幅までは穴を広げられる
  A.sort((a,b)=>a[0]-b[0]);for(let i=0;i<A.length&&i<6;i++){const q=A[i][1];if(this.ray(from,[q.x,q.y,q.z])>=A[i][2]-8)return{o,q,d:A[i][2]}}return null}
 // ビーム: 残量はない。照準から約5度以内の物へ自動で吸い付く。固まりに当て続けると、機体がミサイルを自動で放つ
 laser(dt,f,rt){const from=mad(this.p,f,8),T=this.targets(1500,.99,4);let hit=null,b=null;for(const t of T)if(b=this.seen(t.o,from,f,.9962))break;
  let end;const dir=b?norm(sub([b.q.x,b.q.y,b.q.z],from)):f,t=b?b.d-8:this.ray(from,mad(from,f,1500));if(!b&&t<1490)hit='rock';
  if(b){hit='piece';end=[b.q.x,b.q.y,b.q.z];this.lt+=dt;while(this.lt>.03){this.lt-=.03;let n=null,nd=1e9;for(const q of b.o.pc)if(q.a){const e=Math.hypot(q.x-end[0],q.y-end[1],q.z-end[2]);if(e<nd){nd=e;n=q}}if(n&&nd<20){const mine=b.o.kind==='mine';this.kill(b.o,n,3);if(mine)this.blast([n.x,n.y,n.z],24)}}
   this.aimT+=dt;const o=b.o;if(o.alive>7&&this.aimT>.1&&this.mis>0&&this.misC<=0&&b.d>120&&this.missiles.filter(m=>m.T&&m.T.o===o).length<Math.min(3,Math.ceil(o.alive/14))){const q=o.pc.filter(z=>z.a&&Math.hypot(z.x-end[0],z.y-end[1],z.z-end[2])<40),z=q[(this.mid||0)*7%q.length]||b.q;this.side=-(this.side||-1);this.mis--;this.misT=0;this.misC=.16;this.launch({o,q:z},f,mul(rt,this.side))}}
  else{this.aimT=0;end=mad(from,dir,Math.min(t,1500))}this.lz={a:from,b:end,hit}}
 launch(t,f,side){const p=add(mad(this.p,f,2),mul(side,3));this.missiles.push({p,pp:p.slice(),v:add(mul(this.vd,this.v+60),add(mul(side,34),[0,-14,0])),T:{o:t.o,q:t.q},age:0,sp:this.v+90,id:(this.mid=(this.mid||0)+1),aim:null});this.emit('launch',{p})}
 stepMis(dt){for(const m of this.missiles){m.age+=dt;m.pp=m.p.slice();if(m.T&&!m.T.q.a){let n=null,nd=1e9;for(const q of m.T.o.pc)if(q.a){const e=dist([q.x,q.y,q.z],m.p);if(e<nd){nd=e;n=q}}if(n)m.T.q=n;else m.T=null}
   const tg=m.T?[m.T.q.x,m.T.q.y,m.T.q.z]:m.aim;m.sp=Math.min(1500,m.sp+(m.age>.16?1500:0)*dt);let d=norm(m.v);if(tg&&m.age>.14){const w=norm(sub(tg,m.p));d=norm(add(mul(d,1),mul(w,Math.min(1,14*dt))))}m.v=mul(d,m.sp);m.p=mad(m.p,m.v,dt);
   const h=tg?dist(m.p,tg):1e9;if(m.T&&(h<m.sp*dt*1.2+6)){m.dead=1;this.blast(tg,34);this.emit('impact',{p:tg})}else if(m.age>.25&&this.full(m.p)<1){m.dead=1;this.blast(m.pp,26);this.emit('impact',{p:m.pp})}else if(m.age>4||(!m.T&&h<30)){m.dead=1;this.emit('impact',{p:m.p})}}
  this.missiles=this.missiles.filter(m=>!m.dead)}
 auto(I,dt,skill=1){return pilot(this,I,dt,skill)}
}
