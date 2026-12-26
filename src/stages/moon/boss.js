// 巨砲: 火口の底に据えた大砲。円を描いて回り込みながら、砲撃で舞い上がった瓦礫を撃ち返して装甲を割り、溜めている砲口へ詰める
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,norm,cross,dist,len,qrot,qmul,qaxis}from'../../math.js';import{newMove,move,pose,kick,jolt,stomp,at}from'./cannon_move.js';import{burstOut,rel,back}from'./debris.js';import{strike,KIND}from'./gimmick.js';
// 寸法(m、立体 moon_cannon の実寸): 砲身の軸の高さ・砲塔の中心から軸までの前後・砲身の長さ・装甲[砲身からの角度,軸との高さの差,中心からの距離]・脚の膝に載る小砲[胴の前からの角度,距離,高さ]
export const GUN={y:89,z:29,L:121,el0:.42,plate:[[1.0,-9,41],[-1.05,-9,41],[1.85,-9,48],[-1.85,-9,48]],nest:[[-1.42,57,47],[-.43,70,47],[.60,66,47],[1.79,57,47],[2.83,68,47],[-2.55,63,47]]};
const SEG=178; // 砲身の節1つの丈夫さ。1回の溜めで壊せるのは1節まで
const wrap=d=>d-Math.round(d/6.2831853)*6.2831853;
export const fwd=(yaw,el=0)=>[Math.cos(yaw)*Math.cos(el),Math.sin(el),Math.sin(yaw)*Math.cos(el)];
const PV=[0,GUN.y-57,-GUN.z],bore=X=>qrot(qmul(X.M.qf,qaxis([1,0,0],X.M.el)),[0,0,-1]);
export const muzzle=X=>mad(at(X.M,PV),bore(X),GUN.L-X.M.rc); // 絵と同じ姿勢から出す
export function bossIn(f){const A=f.AC,y=6,X=f.boss_({k:'cannon',name:'巨砲ティコ',en:'TYCHO',act:'in',t:0,T:0,p:[A[0],y,A[2]],yaw:f.a0+1.9,yb:f.a0+1.9/* 胴と脚の向き。砲塔だけが回る */,yv:0,el:-.06,ev:0,n:0,at:0,aT:1,lf:null,M:newMove(f.a0+1.9,26),/* 手加減 0〜1: 道中でたくさん撃たれた人と、ボスからやり直している人だけ。上手い人には何も起きない */ez0:Math.max(sat((f.took-6.5)/3.5),sat(((f.mr||1)-1)*.35))*(1-sat(((f.g_.sh||0)-24)/10))/* 砲弾を撃ち慣れている人にも要らない */,gun:.7,big:3.9,wk:0,op:false,sd:0,add:0,aid:1/* 節目の補給は共通で2回まで。ここは岩と援軍でも守れるので1回 */});
 X.arm=GUN.plate.map((o,i)=>f.unit('armor',{own:X,m:'x',on:false,hp:224,rad:16,i,sh:1.85,a:o[0],dy:o[1],pr:o[2]}));X.core=f.unit('muzzle',{own:X,m:'x',on:false,hp:SEG*5,rad:15,sh:2.05});X.parts=[...X.arm,X.core];X.mouth=X.core;
 X.sil=[];for(let i=0;i<8;i++){const a=f.a0-.75-i*.785,r=292+(i%3-1)*15;X.sil.push(f.unit('silo',{m:'sil',src:1,on:false,t:3,n:2,cr:'plate',i,q:[A[0]+Math.cos(a)*r,12+(i%2)*4,A[2]+Math.sin(a)*r],yaw:a,rad:15,hp:7,max:7}))}
 pose(X);X.bars=()=>[...X.arm.map(e=>[e.hp/e.max,.42]),[X.core.hp/X.core.max,1.6,X.act!=='core']];X.label=()=>X.act==='core'||X.act==='die'?['砲口','']:[String(X.arm.filter(e=>e.hp>0).length),'装甲'];
 if(f.shield<=4)give(f,X); // 弱って着いた人には、入口で1つ渡す
 // 瓦礫が当たった時の手応え
 X.hitc=(f,e,hard)=>{if(!hard)return;jolt(X.M,.45);X.sd=.35;if(e===X.core&&X.m==='chg'&&X.charge>.3){X.took+=400;f.emit('jam',{p:e.p.slice()})}};return X}
export function boss(f,dt){const X=f.X;if(!X)return;X.t+=dt;X.T+=dt;X.sd=Math.max(0,X.sd-dt);const P=f.phase==='play',go=a=>{X.act=a;X.t=0},hp=X.core.hp/X.core.max,L=X.arm.filter(e=>e.hp>0),hz=X.p,to=Math.atan2(f.o[2]-hz[2],f.o[0]-hz[0]);
 let ty=to,rate=.26,el=GUN.el0*.5,ew=1.6;const M=X.M,aimEl=()=>{const d=sub(f.p,at(M,PV));return Math.atan2(d[1],Math.hypot(d[0],d[2]))};let wy=1.5,ay=1.1,zy=.8;if(X.aim)X.at+=dt;
 // 主砲: 引く間は砲身を伏せ、踏み込みながら起こして自機で止める
 const gunEl=()=>{const u=sat(X.at/X.aT);wy=3;ay=3.4;zy=.55;ew=6.5;return aimEl()-.20*smooth(0,.2,u)*(1-smooth(.36,.62,u))};
 // 95秒を超えると撃ち方が濃くなる。撃つだけで粘っても勝てない
 const rg=sat((X.T-95)/45),ez=X.ez=X.ez0*(1-rg),gap=1.2*ez; // ez=手加減。砲撃と砲撃の間を空け、狙いを少し外し、補給を増やす
 if(rg>0&&!X.rage){X.rage=1;f.emit('rage',{p:X.p.slice()})}
 if(X.act==='in'){if(X.t<.6)f.B=[];/* 道中の弾を持ち込まない */if(P&&X.t>1.1&&!X.s0){/* 初弾は自機の脇へ外す: 砲撃で瓦礫が舞い上がる所を、安全に見せる */X.s0=1;lob(f,X,f.l+(f.l>0?-25:25),0,1.6)}rate=X.t>.7?1.25:0;wy=2.6;ay=3;zy=.55;/* 立ち上がりながら砲身を空へ振り上げ、回り込んで自機へ振り下ろす */if(X.aim){el=gunEl();if(X.at<.55)el=.62}else{el=X.t<.5?-.06:.85;ew=3.4}if(X.t>3.5)go('arm')}
 else if(X.act==='arm'){// 装甲: 砲塔はゆっくり追う。自機の方が速く回れるので、側面が見える
  el=.16+.05*Math.sin(X.T*.9);rate=.17*slew(X);if(X.aim){el=gunEl();rate=.85}const live=L.length;if(P){
   knee(f,X);if((X.gun-=dt)<=0){X.gun=lerp(2.5,1.5,rg)-(4-live)*.12;const g=nest(f,X);X.n++;f.fan(g,2.1,X.n%2?5:4,X.n%2?26:15,X.n%2?0:10)}
   gunshot(f,X,dt,gap,X.n<3?1.9:1.5)}
  if(!live){go('open');X.wk=0;f.aid(X,X.core);f.emit('stun',{p:X.core.p})}}
 else if(X.act==='open'){el=X.t<1.6?-.30:aimEl();rate=X.t<1.6?.03:.5;ew=X.t<1.6?2.6:4.5;if(!X.k1){X.k1=1;jolt(M,1.1)}if(X.t>2.8){go('core');X.m='fan';X.mt=0;X.n=0;X.gun=.8;X.big=2.2}}
 else if(X.act==='core'){// 砲口: 溜めている間だけ開く。瓦礫を詰めると暴発する
  const st=X.wk>0;if(P&&X.core.hp>0){f.maw(X,X.core,dt,{tf:hp<.5?5.2:3.6,tc:4.4,need:170*(1-.45*ez),next:()=>'fan',fan:()=>{X.vol=hp<.55?1:0}});
   if(X.m==='fan'&&!st){knee(f,X);if((X.gun-=dt)<=0){X.gun=lerp(1.75,1.2,rg)*(1+.3*ez);const g=nest(f,X);X.n_=(X.n_||0)+1;f.fan(g,2.0,X.n_%2?5:7,X.n_%2?18:32,X.n_%3?0:9)}if(X.vol){X.lf=.95-X.mt;if(X.mt>.95){X.vol=0;volley(f,X)}}else if(!f.g_.Z.some(z=>z.col))gunshot(f,X,dt,gap,1.3+.2*ez)}
   // 節: 溜め始めに今回壊せる底を決め、そこまで削ると節が吹き飛んで砲口が閉じる
   if(X.m==='chg'&&!X.cy){X.cy=1;if(ez>.3)X.bh=0;/* 手加減中は、光で盾を2つ失わない */X.fl=Math.max(0,Math.ceil(X.core.hp/SEG-1.001)*SEG)}if(X.m==='fan'&&!st)X.cy=0;if(X.cy===1&&X.fl>0&&X.core.hp<=X.fl){X.core.hp=X.fl;X.cy=2;X.core.on=false;jolt(M,1);f.beam=null;if(X.m!=='fan'){X.m='chg';X.wk=X.wk>0?Math.min(X.wk,1.1):1.5}f.stop(.105,.08,'part');f.aid(X,X.core);f.emit('seg',{p:X.core.p.slice(),n:Math.round(X.fl/SEG)})}
   if(X.m==='chg'&&!X.sup&&X.mt>.25){X.sup=1;quake(f,X)}if(X.m!=='chg')X.sup=0}
  X.rep=0;if(st){el=X.wk>.7?-.30:.02;rate=.03;ew=2.6}else if(X.m==='chg'||X.m==='beam'){el=aimEl()+(X.m==='chg'?-.22*(1-smooth(.2,1.1,X.mt)):0);rate=.60;ew=4;wy=2.4;ay=2.4;zy=.6}else{el=.12+.05*Math.sin(X.T*.9);rate=.3*slew(X);if(X.aim){el=gunEl();rate=.85}}
  if(X.lf!=null){if(!X.vol)X.lf-=dt;if(X.lf>-1){el=X.lf>.55?-.12:1.0;ew=5.5;rate=.12}if(X.lf<-1.5||X.m!=='fan')X.lf=null}
  if(P&&X.core.hp<=0){/* 墜落が決まった後の残り弾では倒さない */f.kill_(X.core.p.slice(),20000);X.dt=0;f.E=f.E.filter(e=>e.own);f.g_.Z=[]}}
 else if(X.act==='die'){// 弾薬庫の誘爆: 根元から砲身の先へ順に。最後に砲塔が浮いて落ちる
  // 爆発は体の後ろと外側だけ。形が最後まで読めるように、間をあけて不揃いに起こす
  rate=.02;el=X.t<.45?.34:.02;ew=X.t<.45?6:2;X.aim=0;const aw=norm([hz[0]-f.p[0],0,hz[2]-f.p[2]]),sd=[-aw[2],0,aw[0]],B=(b,s_,y,k)=>f.emit('blow',{p:[hz[0]+aw[0]*b+sd[0]*s_,hz[1]+y,hz[2]+aw[2]*b+sd[2]*s_],k});
  if(!X.k2){X.k2=1;jolt(M,-1.2)}while(DIE[X.dn=X.dn||0]&&X.t>=DIE[X.dn][0]){const q=DIE[X.dn++];if(q[1]==='root')f.emit('blow',{p:at(M,PV),k:.7});else B(...q.slice(1))}
  if(X.t>2.7&&!X.fin){X.fin=1;B(34,0,64,3);f.emit('magazine',{p:[hz[0]+aw[0]*30,hz[1]+46,hz[2]+aw[2]*30]})}if(X.t>5.9){f.X=null;f.win_();return}}
 // 重さ: 向きも仰角も、遅れて付いて来て行き過ぎる。撃つと砲身が後ろへ下がる
 const w=wy,dy=wrap(ty-X.yaw),a=clamp(w*w*dy,-ay,ay)*(rate>0?1:0)-2*w*zy*X.yv;X.yv=clamp(X.yv+a*dt,-rate,rate);X.yaw+=X.yv*dt;X.ev+=(ew*ew*(el-X.el)-2*.62*ew*X.ev)*dt;X.el+=X.ev*dt;move(X,dt);
 const gw=f.grp(X,X.arm,2),pd=[Math.cos(to),Math.sin(to)];for(const e of X.arm){const a=X.yaw+e.a;e.p=at(M,[Math.sin(e.a)*e.pr,GUN.y-57+e.dy,-Math.cos(e.a)*e.pr]);e.f=[Math.cos(a),0,Math.sin(a)];e.on=X.act==='arm'&&e.hp>0&&e.w===gw&&(Math.cos(a)*pd[0]+Math.sin(a)*pd[1])>-.35}
 X.core.p=muzzle(X);X.core.f=bore(X);X.core.on=X.act==='core'&&X.core.hp>0&&X.cy===1&&(X.op||X.wk>0||X.m==='chg');
 for(const e of X.sil)if(!e.gone&&e.hp>0){const q=back(f,e.p=e.q.slice());e.on=q[0]>12&&q[0]<330&&Math.abs(q[1])<150&&X.act!=='die'&&X.act!=='in'}
 if(P&&ez>.3&&f.shield<=2&&X.act!=='die'&&(X.mc=(X.mc||0)-dt)<=0&&(X.mn=(X.mn||0))<2+Math.round(2*ez)){X.mc=9;X.mn++;give(f,X)}
 // 援軍: 瓦礫の当て先にも、回復の元にもなる
 if(P&&X.act!=='die'&&X.act!=='in'&&(X.add-=dt*(f.shield<=2?1.7:1))<=-9){X.add=8;const s=f.shield<=3&&(X.sp=(X.sp||0)+1)<=Math.round(.4+1.6*ez);f.squad('hopper',s&&ez>.3?4:6,'sky',f.dir_,s?'S':'B')}}
// 砲塔は、回っては止まる。平均の速さは前と同じ
const slew=X=>{const u=(X.T*.55)%1;return u<.5?1.8*Math.sin(u*6.2832)**.5:.22};
// 崩れる時の爆発 [秒, 後ろへm, 横へm, 高さ, 強さ]
const DIE=[[.05,48,-34,60,.8],[.45,'root'],[.62,55,38,82,1.1],[1.0,20,-88,22,.7],[1.5,52,64,40,1.0],[1.95,66,-20,88,1.2],[2.4,24,92,20,.8],[3.15,60,-60,40,1.5],[3.7,72,30,66,1.1],[4.5,60,-84,24,.8]];
// 膝の小砲: 自機に一番近い脚で撃つ。撃つ半秒前にその脚を振り上げ、踏み鳴らすのと同時に撃つ
const npos=(X,i)=>{const o=GUN.nest[i],M=X.M,a=M.yb+o[0];return[X.p[0]+M.c[0]+Math.cos(a)*o[1],X.p[1]+o[2]+M.y*.4+M.leg[i].h*.5,X.p[2]+M.c[1]+Math.sin(a)*o[1]]};
const near=(f,X)=>{let b=0,m=1e9;for(let i=0;i<6;i++){const d=dist(npos(X,i),f.p);if(d<m){m=d;b=i}}return b};
const knee=(f,X)=>{if(X.gun<.5&&X.sf==null&&X.lf==null){X.sf=near(f,X);stomp(X.M,X.p,X.sf,Math.max(.2,X.gun),36)}};
const nest=(f,X)=>{const i=X.sf??near(f,X);X.sf=null;return npos(X,i)};
// 補給を、いま飛んでいる辺りへ届くように投げる(共通の drop は左右へ散るので、弱った人ほど取り逃す)
function give(f,X){f.drop({p:add(X.p,[0,70,0])},'S');const o=f.O[f.O.length-1];if(f.mode==='rail'||!o?.v)return;const[c,d]=f.orb(f.th-f.w*o.T),t=add(mad(c,norm(cross(d,[0,1,0])),f.l*.8),[0,f.h*.8,0]);o.v=mul(sub(t,o.p),1/o.T)}
// 火口へ近づく間に、巨砲が遠くから2発撃って来る。1発目は脇へ外す見せ弾、2発目は狙う。どちらも瓦礫が舞い上がり、盾を持って入れる
const FAR=[[20180,1],[20560,0]];
export function approach(f){const G=f.g_,q=FAR[G.ap||0];if(!q||f.mode!=='rail'||f.X||f.s<q[0])return;G.ap=(G.ap||0)+1;if(f.s>q[0]+250||f.phase!=='play')return;const A=f.C.AC,l=q[1]?(f.l>0?f.l-24:f.l+24):f.l+f.vl*.4;
 strike(f,{l,v:f.h,T:1.7,r:10.5,why:'砲撃',keep:1,shot:1,end:(f,z,p)=>{const m=[A[0],A[1]+GUN.y,A[2]],d=norm(sub(p,m));f.emit('cannon',{p:mad(m,d,GUN.L),q:p});const g=rel(f,[95,clamp(z.l,-22,22),-30]);f.emit('dig',{p:g});burstOut(f,g,f.took>6?2:1,{v:40,sz:1.1})}})}
// 主砲の一撃: 狙いの輪が縮みきると着弾し、外れた弾が地面をえぐって瓦礫が舞い上がる。狙いの輪はいつも1つ。着弾からgap秒おいて次を狙う
function gunshot(f,X,dt,gap,T=1.25){if(X.gs&&!X.aim){X.gs=0;X.big=Math.max(X.big,T+gap)}if((X.big-=dt)<=T&&!X.aim){X.gs=1;const z=(X.ez||0)*34;lob(f,X,f.l+f.vl*.4+(f.r()-.5)*z,f.h+f.vh*.4+(f.r()-.5)*z*.5,T)}}
function lob(f,X,l,v,T){X.aim=1;X.at=0;X.aT=T;strike(f,{l,v,T,r:10.5,why:'砲弾',keep:1,shot:1,end:(f,z,p)=>{X.aim=0;f.emit('cannon',{p:muzzle(X),q:p});kick(X.M);X.M.sn++;dirt(f,z.l,2);// 跳ね返った破片が砲塔にも当たる
 for(const e of X.arm)if(e.on&&X.act==='arm')f.damage(e,24,null,e.p.slice(),2)}})}
const dirt=(f,l,n)=>{const p=rel(f,[95,clamp(l,-22,22),-34]);f.emit('dig',{p:[p[0],8,p[2]]});burstOut(f,p,n,{v:40,sz:1.05})};
// 溜め始めの地響きで、足元の砂から岩が浮く: 詰める弾が必ず手元にある
const quake=(f,X)=>{f.emit('quake',{p:X.p.slice()});if(f.g_.K.filter(c=>c.st==='fly').length<1)dirt(f,f.l,2)};
// 真上へ撃った弾が、低い重力でゆっくり落ちて来る。影の濃くなる柱を避け、すき間へ入る
function volley(f,X){f.emit('loft',{p:muzzle(X)});kick(X.M,1.1,1);const W=[[-20,0],[20,0],[-7,20],[-20,7],[0,20]],a=(f.r()*W.length)|0;const N=(X.vn?3:2);X.vn=1;for(let k=0;k<N;k++)for(const l of W[(a+k*2)%W.length])strike(f,{l,v:0,t:-.0,T:2.5+k*1.35,r:9.5,col:1,why:'落下弾',keep:1,end:(f,z,p)=>{if(k===1)dirt(f,z.l,1)}})}
