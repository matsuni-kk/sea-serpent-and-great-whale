// ボス「根の機械」。根で地面をつかんで立つ古代の機械。8本の根は、枯れた蔓でところどころつながっている
// 風上の根に火をつけると、つながった根が風下へ順に燃える。1つの火が3本以上へ続くと立っていられず倒れ、胸の炉が開く。10秒で水を吸い上げて消し、根を生やし直す
// 3本続かなかった火は、すぐ水で消される。その根はしばらく湿って燃えない。手当たり次第に点けても倒せない
// 動き: in=8本の根が束で地面を割り、順に外へ振り下ろして突き刺さり、その奥から胴が2度の踏ん張りで起き上がり、扉を開けて構える
//  spit=身を縮め、撃つたびに胸を突き出して反動で押し戻される  slam=胴をひねって根を背中まで引き、踏み込んで自機へしならせる  seed=沈んで伸び上がり、背の角から綿毛を振りまく
//  beam=前の2本を深く突き刺して支えにし、反り返って溜め、撃つ間は押し戻されながらこらえる
//  fall=燃えた根のひざが抜け、一度踏みとどまってから落ちる  down=もがく  drink=根を1本ずつ刺し直して起きる  die=支える根が順に折れ、傾いて森へ倒れ込む
// 形と時間は下の表。胴と根を動かす計算は root_move.js
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,qrot,rng}from'../../math.js';import{AR,RY}from'./plan.js';import{NR,BODY,ang,rootP,rootQ,kf,at,form,mix,side,RootBody}from'./root_move.js';export{NR,BODY,rootP,rootQ};
export const DRY=10,NEED=3,WET=8,EYES=[[62,13,-3],[-62,13,-3],[0,36,-45]]; // 消えるまでの秒・倒れるのに要る本数・湿る秒・脇の的(左右の水の玉と額)の位置[右,上,後ろ]
export const RRAD=u=>lerp(9,6.4,u);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ---- 胴の形の表。左右のある形は「右の根で打つ・右へ倒れる」時の形で書き、逆側は side() で裏返す
export const HIT=1.36,SLAM_END=2.85; // 叩きつけ: 先端が自機へ届く秒、根を刺し直して終わる秒
const SLAM=kf([[0,'s',{}],[.34,'s',{fw:-4,up:-17,sd:-7,pt:-.05,yw:.10,rl:-.05}],[.90,'s',{fw:-32,up:9,sd:-13,pt:.32,yw:.40,rl:-.16,fl:.7}],[1.12,'o',{fw:-36,up:11,sd:-15,pt:.37,yw:.46,rl:-.18,fl:.8}],[1.31,'i',{fw:46,up:-20,sd:10,pt:-.36,yw:-.34,rl:.15,fl:-.5}],[1.52,'o',{fw:52,up:-26,sd:12,pt:-.42,yw:-.40,rl:.18,fl:-.3}],[2.0,'o',{fw:48,up:-25,sd:11,pt:-.38,yw:-.36,rl:.16}],[2.72,'s',{}]]);
// 叩きつける根の角度[付け根,中ほど,先寄り,先](度。0=水平に外へ 90=真上 180=背中側)。時刻は付け根の時刻で、先は0.17秒遅れて同じ形になる
const LAG=.17,ARM0=[16,14,-34,-72],ARM=kf([[0,'s',ARM0],[.22,'s',ARM0],[.74,'s',[92,108,120,150]],[.95,'o',[106,126,152,204]],[HIT-LAG,'i',[30,12,-10,-30]],[HIT+.02,'o',[22,2,-20,-40]],[HIT+.52,'o',[18,-3,-24,-44]],[2.34,'s',[52,34,-20,-58]],[2.7,'s',ARM0]]),ARMW=t=>smooth(.10,.34,t)*(1-sat((t-2.42)/.26)**2);
// 弾: 3発目までの撃つ秒
const SP=[.82,1.50,2.20],SPIT=(()=>{const L=[[0,'s',{}],[.52,'s',{fw:-30,up:-22,pt:.20,yw:-.30,rl:-.09,fl:.6}],[.70,'o',{fw:-34,up:-25,pt:.24,yw:-.35,rl:-.11,fl:.7}],[SP[0],'i',{fw:50,up:-6,pt:-.27,yw:.06,rl:.03,fl:-.5}],[.98,'o',{fw:44,up:-9,pt:-.22,yw:.09}],[1.34,'s',{fw:-22,up:-20,pt:.17,yw:.32,rl:.10,fl:.5}],[SP[1],'i',{fw:50,up:-6,pt:-.27,yw:-.06,rl:-.03,fl:-.5}],[1.68,'o',{fw:42,up:-9,pt:-.21,yw:-.08}]];return{two:kf([...L,[2.55,'s',{}]]),three:kf([...L,[2.04,'s',{fw:-36,up:-24,pt:.30,fl:1}],[SP[2],'i',{fw:58,up:-6,pt:-.34,fl:-.6}],[2.44,'o',{fw:50,up:-10,pt:-.28}],[2.98,'s',{}]])}})();
const SEED_T=.80,SEED=kf([[0,'s',{}],[.48,'s',{fw:4,up:-46,pt:-.22,fl:-1}],[.64,'o',{fw:5,up:-50,pt:-.26,fl:-1.2}],[SEED_T,'i',{fw:-10,up:44,pt:.40,fl:2.2}],[1.20,'o',{fw:-12,up:36,pt:.36,fl:1.8}],[1.95,'s',{}]]);
// 光線の構え: 刺した根へ体重を預ける → 溜まるほど深く反る → 撃つ → 押し戻される
const LOAD=form({fw:18,up:-30,pt:-.20,fl:-.4}),AIM=form({fw:-24,up:-4,pt:.24,fl:.5,kn:4}),FULL=form({fw:-48,up:-14,pt:.54,fl:1.6,kn:10}),FIRE=form({fw:40,up:-16,pt:-.16,fl:.9}),PUSH=form({fw:-30,up:-20,pt:.16,fl:1.2,kn:10}),SPENT=form({fw:34,up:-46,pt:-.34,fl:-.6}),STUN=form({fw:-30,up:-26,sd:16,pt:.40,rl:.26,fl:1});
// 登場
export const IN_END=5.05;const BURST=n=>.16+.13*n; // n番目の根が地面を割る秒。奥から順に出て、自機の正面が最後
const IN=kf([[0,'s',{up:-186}],[1.45,'l',{up:-186}],[1.88,'o',{up:-104,rl:.16,pt:-.14}],[2.16,'s',{up:-118,rl:.10,pt:-.10}],[2.46,'o',{up:-123,rl:.06,pt:-.12}],[2.92,'s',{up:34,rl:-.06,pt:.20,fl:.8}],[3.22,'s',{up:2,pt:.02}],[3.58,'s',{fw:-30,up:-40,pt:-.20,fl:-1}],[3.80,'o',{fw:-34,up:-45,pt:-.24,fl:-1.2}],[3.98,'i',{fw:44,up:18,pt:.30,fl:2.4}],[4.48,'o',{fw:50,up:12,pt:.24,fl:1.9}],[IN_END,'s',{}]]);
const RISE_=kf([[0,'s',[88,90,92,96]],[.42,'o',[84,90,104,132]],[.62,'o',[80,78,66,44]],[1.0,'i',[54,38,-26,-66]]]);
// 倒れる・もがく・起きる・最期(右へ倒れる形)
export const FALL_T=1.06;const FALL=kf([[0,'s',{}],[.26,'i',{up:-24,sd:20,rl:.22}],[.40,'o',{up:-26,sd:21,rl:.24}],[.58,'s',{up:-13,sd:7,rl:.09,kn:5}],[.72,'o',{up:-14,sd:9,rl:.11,kn:6}],[FALL_T,'i',{up:-64,sd:30,rl:.31}],[1.26,'o',{up:-57,sd:27,rl:.25}]]),
 DOWN=kf([[0,'s',{up:-57,sd:27,rl:.25}],[.5,'s',{up:-60,fw:8,sd:26,rl:.20,pt:.15}],[1.5,'s',{up:-60,fw:8,sd:26,rl:.20,pt:.15}],[2.0,'o',{up:-43,fw:8,sd:16,rl:.10,pt:.21,kn:8}],[2.22,'i',{up:-63,fw:10,sd:28,rl:.24,pt:.13}],[3.4,'s',{up:-59,fw:8,sd:26,rl:.20,pt:.15}],[4.05,'o',{up:-38,fw:6,sd:12,rl:.05,pt:.23,kn:10}],[4.32,'i',{up:-64,fw:12,sd:29,rl:.25,pt:.11}],[5.3,'s',{up:-58,fw:4,sd:24,rl:.18,pt:.12}]]),
 UP_T=2.3,DRINK=kf([[0,'s',{up:-58,fw:4,sd:24,rl:.18,pt:.12}],[.55,'s',{up:-62,sd:18,rl:.12,pt:-.05}],[1.05,'o',{up:-26,sd:4,rl:-.03,pt:-.06,kn:6}],[1.28,'s',{up:-36,sd:8,rl:.05,pt:-.08}],[1.72,'s',{up:14,pt:.13,fl:.9}],[UP_T,'s',{}]]);
export const DIE_HIT=3.10,DIE_END=5.7,SNAP=[.62,1.12,1.62];const DIE=kf([[0,'s',{up:-10,pt:.1}],[.16,'o',{fw:-28,up:9,pt:.44,rl:-.10,fl:2}],[.58,'o',{fw:-31,up:7,pt:.48,rl:-.12,fl:1.6}],[.80,'i',{fw:-6,up:-17,sd:16,pt:.10,rl:.17,fl:.4}],[1.10,'o',{fw:-6,up:-13,sd:14,pt:.13,rl:.13,kn:6}],[1.30,'i',{fw:2,up:-29,sd:30,pt:.02,yw:.10,rl:.33}],[1.60,'o',{fw:2,up:-25,sd:28,pt:.05,yw:.10,rl:.29,kn:6}],[1.80,'i',{fw:4,up:-37,sd:42,pt:-.03,yw:.16,rl:.49}],[2.20,'o',{fw:4,up:-37,sd:46,pt:-.03,yw:.17,rl:.55}],[DIE_HIT,'i',{fw:-24,up:-60,sd:80,pt:-.12,yw:.22,rl:1.42}],[3.32,'o',{fw:-26,up:-51,sd:85,pt:-.10,yw:.23,rl:1.31}],[3.66,'s',{fw:-26,up:-62,sd:87,pt:-.12,yw:.24,rl:1.40}],[DIE_END,'s',{fw:-26,up:-72,sd:88,pt:-.13,yw:.25,rl:1.45}]]);
// 根と、根をつなぐ房(2つずつ)。g=-1 根 g=-2 つなぎ
export function rootNodes(C,b){const N=[];for(let i=0;i<NR;i++){const a=rootP(C,i,.42,0,0,[]),e=rootP(C,i,.97,0,0,[]);N.push({i:b+i,g:-1,k:2,j:i,s:1e9,l:0,v:0,a,b:e,p:rootP(C,i,.72,0,0,[]),h:0,r:8,nx:[],sd:i*.37%1})}
 for(let i=0;i<NR;i++)for(let q=0;q<2;q++){const t=lerp(ang(i),ang(i)+6.2832/NR,(q+1)/3),r=150,p=[C[0]+Math.cos(t)*r,66-9*(q?1:1)+4*Math.sin(i*2+q),C[2]+Math.sin(t)*r];N.push({i:b+NR+i*2+q,g:-2,k:1,j:i,q,s:1e9,l:0,v:0,a:p,b:p,p,h:0,r:7,nx:[],sd:(i*.53+q*.21)%1})}return N}
const link=(n,o)=>{const p=n.k===2?n.p:n.a,q=o.k===2?o.p:o.a;return[o.i,dist(p,q)*.86,norm(sub(q,p))]};
// つなぎ直す。cut=切れている所(根iとi+1の間)
export function relink(L,cut){const R=L.R,at=(i,k)=>k<0?R[(i+NR)%NR]:R[NR+((i+NR)%NR)*2+k];for(const n of R){n.nx=[];n.off=n.k===1&&cut.has(n.j);n.wet=n.off||n.wet_}
 for(let i=0;i<NR;i++){if(cut.has(i))continue;const C=[at(i,-1),at(i,0),at(i,1),at(i+1,-1)];for(let k=0;k<3;k++){C[k].nx.push(link(C[k],C[k+1]));C[k+1].nx.push(link(C[k+1],C[k]))}}}
export function enter(f){const G=f.g_,W=G.F,X={k:'root',name:'根の機械',en:'ROOT ENGINE',act:'in',t:0,T:0,C:f.C.AC,p:[f.C.AC[0],BODY-152,f.C.AC[2]],rr:rng((f.play*60|0)+5),n:0,tilt:0,op:0,rs:Array.from({length:NR},()=>({st:0,t:0,dry:1})),B:new RootBody(f.C.AC),ft:[],lift:{},s:1,draw:1,wk:0,m:'',mt:0,falls:0,wT:15,drink:0,cut:new Set()};
 W.ring=1;W.rt=1;W.rs=1;W.nr=null;W.puff=[];W.q=[];for(const n of W.L.R){W.t0[n.i]=-1;n.wet_=0}cuts(X);relink(W.L,X.cut);
 X.B.set(at(IN,0));X.vp=X.p;X.vq=[0,0,0,1];X.core=f.unit('core',{own:X,m:'x',on:false});X.mouth=X.core;X.eye=[0,1,2].map(i=>f.unit('eye',{own:X,m:'x',on:false,i}));X.bars=()=>[[X.core.hp/X.core.max,4,!X.core.on],...X.eye.map(e=>[e.hp/e.max,.6,!e.on])];X.label=()=>[String(Math.ceil(X.core.hp/X.core.max*100)),'%'];f.boss_(X);return X}
// 切れ目を2か所。間に3本以上の根が残るようにする
const cuts=X=>{const a=X.rr()*NR|0,b=(a+(X.rr()<.5?4:5))%NR;X.cut=new Set([a,b])};
export const count=X=>X.rs.reduce((s,r)=>s+(r.st===1||r.st===2?1:0),0);
// 弾を吐く所: 額の目のあいだ
const brow=X=>add(X.p,qrot(X.vq,[0,34,-50]));
const yaw=(X,p)=>Math.atan2(p[2]-X.C[2],p[0]-X.C[0]);
export function tick(f,dt){const X=f.X,G=f.g_,W=G.F,c=X.core;/* 立っている間は炉の口が狭く、4割しか通らない。倒せば全部通る */if(X.act==='stand'&&c.h_>c.hp&&c.hp>0)c.hp+=(c.h_-c.hp)*.6;const hp=c.hp/c.max,go=a=>{X.act=a;X.t=0;X.sh=0};X.t+=dt;X.T+=dt;const rage=sat((X.T-95)/30);
 // 根の様子: 燃える → 炭 → 水を吸って生え直す
 let nb=0,nc=0;const cn=new Map();for(let i=0;i<NR;i++){const r=X.rs[i],n=W.L.R[i],t0=W.t0[n.i];if(r.wet>0&&(r.wet-=dt)<=0){n.wet_=0;n.wet=n.off}if(t0>=0&&r.st===0){r.st=1;r.t=0;r.c=W.ci[n.i];f.emit('rootf',{p:n.p.slice(),i});if(X.act==='stand'){const d=toF(X,ang(i));X.B.kick({sd:-46*d[1],fw:-46*d[0],up:26},.55);delete X.lift[i]}if(X.act!=='die')f.damage(c,c.max*.006,null,n.p,1)}if(r.st){r.t+=dt;if(r.st===1&&r.t>1.6)r.st=2;if(r.t<DRY){nb++;const q=cn.get(r.c)||cn.set(r.c,[0,9]).get(r.c);q[0]++;q[1]=Math.min(q[1],r.t);nc=Math.max(nc,q[0])}else if(X.act!=='down'&&X.act!=='fall'){r.st=0;r.t=0;W.t0[n.i]=-1;f.emit('drink',{p:n.b,i})}}
  r.hot=r.st===1?1:r.st===2?Math.max(0,1-r.t/6):0}
 if(X.act!=='down'&&X.act!=='fall')for(const n of W.L.R)if(n.k===1&&W.t0[n.i]>=0&&f.t-W.t0[n.i]>DRY)W.t0[n.i]=-1;
 // 続かなかった火: 水を吸って消し、湿らせ、弾で返す
 if(X.act==='stand'&&!X.fell)for(const[c,q]of cn)if(q[0]<NEED&&q[1]>2.2&&!W.q.some(o=>o.c===c)){for(let i=0;i<NR;i++){const r=X.rs[i],n=W.L.R[i];if(r.st&&r.c===c){r.st=0;r.t=0;r.wet=WET;W.t0[n.i]=-1;n.wet_=1;n.wet=true;nb--;f.emit('drink',{p:n.b,i,wet:1})}}f.fan(brow(X),1.9,5,15,0);X.B.kick(SPITB,.4);X.bad=(X.bad||0)+1;/* でたらめに焼き続けると、吸った水で炉の傷がふさがる */if(X.bad>12&&c.hp>0)c.hp=c.h_=Math.min(c.max,c.hp+c.max*.025)}
 // かわす物が無いのに宙返りを続けると、目を離したすきに水を吸って炉の傷を4%ふさぎ、撃ち返す(倒れている間の分は、起きてから)。1回目は見逃す。叩きつけと光線をかわす宙返りは数えない
 X.ln=Math.max(0,(X.ln||0)-dt/30);X.pw=(X.pw||0)-dt;if(f.lp>.3){if(!X.lq){X.lq=1;if(X.act!=='in'&&X.act!=='die'&&!(X.do==='slam'&&X.dt>.3&&X.dt<1.35)&&X.do!=='beam'&&++X.ln>1.6)X.pay=(X.pay||0)+1}}else{X.lq=0;if(X.pay>0&&X.pw<=0&&X.act==='stand'&&c.hp>0){X.pay--;X.pw=.8;f.fan(brow(X),2.1,5,11,0);X.B.kick(SPITB,.4);c.hp=c.h_=Math.min(c.max,c.hp+c.max*.04);for(let i=0;i<NR;i+=2)f.emit('drink',{p:W.L.R[i].b,i,wet:1})}}
 X.nb=nb;X.want=0;let open=0,til=0;
 if(X.act==='in'){open=smooth(3.88,4.02,X.t)*(1-smooth(4.6,4.95,X.t));const q=(n,t,e,p)=>{if((X.r1||0)<n&&X.t>t){X.r1=n;f.emit(e,{p})}},C=[X.C[0],98,X.C[2]];q(1,.26,'quake',C);q(2,2.52,'quake',C);q(3,3.98,'mouth',c.p.slice());if(!X.od){const a=Math.atan2(f.p[2]-X.C[2],f.p[0]-X.C[0]);X.od=[...X.rs.keys()].sort((i,j)=>Math.abs(wrap(ang(j)-a))-Math.abs(wrap(ang(i)-a)))}for(let n=0;n<NR;n++){const i=X.od[n],b=BURST(n),h=n===NR-1;if((X.s1||0)<=n&&X.t>b+.06){X.s1=n+1;X.ft.push({p:[X.C[0]+Math.cos(ang(i))*34,4,X.C[2]+Math.sin(ang(i))*34],k:1.3,r:0})}if(!(X.sb>>i&1)&&X.t>b+(h?1.30:1.09)){X.sb|=1<<i;stab(f,X,i,h?2:1,n===2||n===5||h)}}if(X.t>3.56&&!X.r3){X.r3=1;for(const i of pick2(X))X.lift[i]={t:0,T:1.36,e:RU,big:1}}if(X.t>IN_END)go('stand')}
 else if(X.act==='stand'){if(nc>=NEED&&!X.fell){X.fell=1;go('fall');X.m='';f.beam=null;X.charge=0;f.B=[];X.lift={};X.lm=X.rs.map(r=>r.st>0);const d=[0,0];X.lm.forEach((q,i)=>{if(q){d[0]+=Math.cos(ang(i));d[1]+=Math.sin(ang(i))}});X.bd=Math.atan2(d[1],d[0]);X.B.kick({up:-60},1);f.stop(0,0,'topple')}else{if(nb<1)X.fell=0;
   X.cd=(X.cd??1.2)-dt;
   if(!X.do){if(X.cd<=0){/* 1度倒した後は、叩きつけが2本続けて来る */const tw=X.tw===1,k=tw?0:X.n++;X.tw=tw?2:0;X.do=tw?'slam':['spit','slam','spit','beam','seed','slam','spit','beam'][k%8];if(X.do==='beam'&&hp>.86)X.do='spit';X.dt=0;X.sh=0;X.ds=X.rr()<.5?-1:1;if(X.do==='slam')aimSlam(f,X)}}
   else act(f,X,dt,hp,rage);open=X.do==='spit'?smooth(.30,.76,X.dt)*smooth(2.64,2.34,X.dt):X.do==='beam'?smooth(.1,.5,X.dt):0}}
 else if(X.act==='fall'){til=smooth(.5,.9,X.t);open=smooth(.62,1.2,X.t);clearSlam(X);/* 踏みとどまりが切れた所で鳴らす。地響きは落ちる時に合う */if(!X.sh&&X.t>FALL_T-.74){X.sh=1;f.emit('topple',{p:[X.C[0],BODY,X.C[2]]})}if(X.sh<2&&X.t>FALL_T){X.sh=2;X.B.kick({up:46},1.6)}if(X.t>1.3){go('down');X.wk=5.6;X.falls++;f.damage(c,c.max*.03,null,c.p,1);if(f.shield<=3&&!X.aid){X.aid=1;f.drop(c,'S')}}}
 else if(X.act==='down'){til=1;open=1;for(const[n,t]of[[1,2.22],[2,4.32]])if((X.sh||0)<n&&X.t>t){X.sh=n;X.B.kick({up:26},.8);X.ft.push({p:[X.C[0],4,X.C[2]],k:1.6,r:70})}if(c.flash>.8&&(X.fh=(X.fh||0)-dt)<=0){X.fh=.22;X.B.kick({fw:-34,pt:.5},.35)}X.wk-=dt;if(X.wk<=0){X.wk=0;go('drink');X.sb=0;f.emit('drinkall',{p:X.p.slice()})}}
 else if(X.act==='drink'){til=1-smooth(.4,1.8,X.t);open=0;let k=0;for(let i=0;i<NR;i++)if(X.lm?.[i]){const t=X.t-(.10+.13*k++);if(!(X.sb>>i&1)&&t>.88){X.sb|=1<<i;stab(f,X,i,1,0)}}if(X.t>UP_T){X.lm=null;for(const r of X.rs){r.st=0;r.t=0;r.wet=0}for(const n of W.L.R){W.t0[n.i]=-1;n.wet_=0}cuts(X);relink(W.L,X.cut);X.fell=0;X.do=null;X.cd=.9;go('stand');/* 起き上がりに、吸った水を返す。倒すほど幅が広い */f.fan(brow(X),1.9,Math.min(9,3+2*X.falls),14,0);X.B.kick(SPITB,.4)}}
 else if(X.act==='die'){til=smooth(1.2,2.8,X.t);open=1;const S=X.sn;SNAP.forEach((t,n)=>{if(X.t>t&&!(X.sb>>n&1)){X.sb|=1<<n;f.emit('blow',{p:rootQ(X,S[n],.66,[]),k:.9});X.B.kick({},1.3)}});if(X.t>DIE_HIT&&!X.r2){X.r2=1;f.emit('quake',{p:[X.p[0],98,X.p[2]]});X.B.kick({},2);X.ft.push({p:[X.p[0],4,X.p[2]],k:2.6,r:80})}
  if((X.bt=(X.bt||0)-dt)<=0&&X.t<4.6){/* 煙で倒れる姿を隠さない。はじめだけ胴で弾け、あとは根の先の方だけ */X.bt=X.t<.6?.15:X.t<2.4?.24:.42;f.emit('blow',{p:X.t<.6?add(X.p,qrot(X.vq,[(X.rr()-.5)*90,(X.rr()-.3)*60,-20])):rootQ(X,X.rr()*NR|0,.55+X.rr()*.4,[]),k:.4+X.rr()*.3})}if(X.t>DIE_END){f.X=null;f.win_();return}}
 X.tilt=damp(X.tilt,til,til>X.tilt?3.4:2.2,dt);X.op=damp(X.op,open,open>X.op?11:8,dt);
 // 胴の向き: 砲塔のように、ずれが溜まると回り、追いついて止まる。狙う間は途切れず追う
 const ty=yaw(X,f.p);X.yaw??=ty;const dy=wrap(ty-X.yaw),on=X.act==='stand'&&!X.do||X.act==='in';if(on){if(!X.tu&&Math.abs(dy)>.17)X.tu=1;else if(X.tu&&Math.abs(dy)<.015){X.tu=0;X.B.kick({yw:-.5*Math.sign(X.yv)},.25)}}else X.tu=0;const k=X.act==='stand'?2.6:X.act==='down'?1.3:X.act==='die'?0:.5;X.yv=damp(X.yv||0,on?(X.tu?clamp(dy*9,-1.25,1.25):0):dy*k,on?13:9,dt);X.yaw+=X.yv*dt;const F=[Math.cos(X.yaw),0,Math.sin(X.yaw)];X.f=F;
 pose(f,X,dt);
 c.p=add(X.p,qrot(X.vq,[0,6*X.tilt,-38-4*X.op]));c.on=X.op>.45&&c.hp>0&&X.act!=='in';X.eye.forEach((e,i)=>{e.p=add(X.p,qrot(X.vq,EYES[i]));e.on=e.hp>0&&X.act!=='in'&&X.act!=='die'});
 // 火のつく所: 燃えている根は炎が付いて来るように、描く位置そのもの。まだの根は、立っている位置から12mまで(大きく動く間も狙いが外れない。火の続きやすさと戦う長さを前と同じに保つ)
 for(let i=0;i<NR;i++){const n=W.L.R[i],hot=X.rs[i].st>0;for(const[u,o]of[[.42,n.a],[.97,n.b],[.72,n.p]]){rootQ(X,i,u,o);if(!hot){const p=rootP(X.C,i,u,0,0,TP),x=o[0]-p[0],y=o[1]-p[1],z=o[2]-p[2],k=Math.min(1,12/(Math.hypot(x,y,z)||1));o[0]=p[0]+x*k;o[1]=p[1]+y*k;o[2]=p[2]+z*k}}}
 // 風は約15秒ごとに逆へ。変わる前に葉が裏返る
 if(X.act==='stand'&&(X.wT-=dt)<=0&&W.wt<=0){X.wT=15;W.wt=1.5;f.emit('windw',{w:mul(W.w,-1),k:-1})}
 // 95秒を過ぎると弾が増える。待つだけでは勝てない
 if(X.T>95&&X.act!=='die'&&f.phase==='play'){if(!X.rage){X.rage=1;f.emit('rage',{p:X.p.slice()})}if((X.rg=(X.rg??1.5)-dt)<=0){X.rg=Math.max(.6,2.0-1.4*rage);f.fan(brow(X),1.8,5,15,0);X.B.kick(SPITB,.4)}}
 if((X.gn=(X.gn??5)-dt)<=0&&X.act!=='die'){X.gn=f.E.filter(e=>!e.own).length>3?4:13;if(X.gn>4)f.squad('seed',6,'sky',X.rr()<.5?1:-1,'B')/* 盾が戻るのは、根を倒した時だけ。待っていても戻らない */}
 if(c.hp<=0&&X.act!=='die'&&f.phase==='play'){X.m='';f.kill_(/* 大きな爆発は背中の上。前から見て、体のうしろに煙が立つ */add(X.p,qrot(X.vq,[0,52,62])),20000);X.act='die';X.t=0;clearSlam(X);X.lift={};X.sb=0;{/* 燃えた側へ倒れる。無ければ、傾いている側へ */const v=X.B.v,q=X.lm?toF(X,X.bd)[1]:v[2]||X.rr()-.5;X.s=q<0?-1:1;X.y0=Math.min(0,v[1]+8);X.lm||=X.rs.map(()=>false);X.sn=[...X.rs.keys()].sort((a,b)=>X.s*(toF(X,ang(b))[1]-toF(X,ang(a))[1])).slice(0,3).sort((a,b)=>toF(X,ang(b))[0]-toF(X,ang(a))[0])}f.E=f.E.filter(e=>e.own)}c.h_=c.hp}
const TP=[0,0,0];
const clearSlam=X=>{for(const r of X.rs)r.sl=0;X.do=null;X.cd=1;X.lane=null;X.br=null;X.bm='';X.sq=0};
// 叩きつけ: 自機の行く先にいちばん近い、焼けていない根
function aimSlam(f,X){const th=f.th-f.w*1.5,g=i=>Math.abs(Math.atan2(Math.sin(ang(i)-th),Math.cos(ang(i)-th)));let b=-1,m=9;for(let i=0;i<NR;i++)if(X.rs[i].st===0&&g(i)<m){m=g(i);b=i}if(b<0||m>.75){X.do='spit';return}X.sl=b;X.rs[b].sl=1;X.lane={i:b,th,t:0}}
function act(f,X,dt,hp,rage){X.dt+=dt;const t=X.dt,c=X.core,easy=!X.falls&&X.T<65/* 1度倒すまでは手を覚える時間。65秒で終わる */,end=k=>{X.do=null;X.cd=k*(1-.35*rage)*(hp<.45?.75:1)*(easy?1.45:Math.max(.55,1-.15*X.falls))}/* 倒すたびに、次の手までが短くなる */;
 if(X.do==='spit'){/* 前の根を片方ずつ持ち上げ、撃つ瞬間に踏み込む */if(!X.sq){X.sq=1;const[a,b]=pick2(X),[p,q]=X.ds>0?[b,a]:[a,b],g=(i,T,at)=>{if(!X.rs[i].st&&!X.lift[i])X.lift[i]={t:T*1.08-at,T,e:RF,big:1,q:1}};g(p,.66,SP[0]);X.sq2=()=>g(q,.58,SP[1]-.86);X.sq3=()=>{g(p,.60,SP[2]-1.56);g(q,.60,SP[2]-1.56)}}if(X.sq<2&&t>.86){X.sq=2;X.sq2()}if(X.sq<3&&t>1.56&&three(X,hp)){X.sq=3;X.sq3()}if(X.sh<1&&t>SP[0]){X.sh=1;f.emit('mouth',{p:c.p});f.fan(c.p,1.9,easy?3:5,20,X.n%2?8:0);X.B.kick({fw:-130,pt:1.1},.5)}if(X.sh<2&&t>SP[1]){X.sh=2;f.fan(c.p,1.9,hp<.35||X.falls>1?5:3,30,X.n%2?-6:6);X.B.kick({fw:-130,pt:1.1},.5)}if(X.sh<3&&t>SP[2]&&three(X,hp)){X.sh=3;f.shoot(c.p,1.6,0,0);X.B.kick({fw:-170,pt:1.5},.8)}if(t>2.66){X.sq=0;end(.50)}}
 else if(X.do==='slam'){// 根を背中まで引いて光らせる。振り下ろす0.5秒前に狙いを決めるので、その間に離れる
  const r=X.rs[X.sl],L=X.lane;if(!r||r.st){clearSlam(X);return}L.t=t;if(t<HIT-.48){const w=f.th-f.w*(HIT-t);L.th+=wrap(w-L.th)*Math.min(1,dt*12);L.h=f.h;L.l=f.l}
  if(X.sh<1&&t>HIT-.16){X.sh=1;f.emit('slam',{p:[X.C[0]+Math.cos(L.th)*AR,RY+L.h,X.C[2]+Math.sin(L.th)*AR]})}if(t>HIT-.10&&t<HIT+.22&&!X.hit&&f.phase==='play'){for(let u=.6;u<=1.001;u+=.05){const q=rootQ(X,X.sl,u);if(dist(q,f.p)<RRAD(u)+5){X.hit=1;f.why='根';f.hurt(easy?1:2,q);/* 先に大きく見える手は、光線と同じだけ痛い */f.why=null;break}}}if(X.sh<2&&t>2.84){X.sh=2;stab(f,X,X.sl,1.2,0)}if(t>SLAM_END){r.sl=0;X.hit=0;X.lane=null;end(.42);if(X.falls&&X.tw!==2){X.tw=1;X.cd=.15}}}
 else if(X.do==='seed'){// 綿毛を風上から流す。火をつければ味方の火、放っておけば邪魔
  if(X.sh<1&&t>SEED_T){X.sh=1;f.squad('seed',7,'cross',X.ds,'');f.emit('puffs',{p:X.p.slice()})}if(t>1.95)end(.60)}
 else if(X.do==='beam'){X.op=Math.max(X.op,.5);/* 前の2本を、持ち上げて深く突き刺す */if(!X.br){X.br=pick2(X);X.br.forEach((i,n)=>X.lift[i]={t:-.30*n,T:.78,e:RB,big:1,sk:15})}if(X.m==='beam'&&X.bm!=='beam'){X.B.kick({fw:-190,pt:1.7},1.5)}X.bm=X.m;if(t>.5&&X.m!=='out')f.maw(X,c,dt,{tf:1.2,tc:3.2,need:80,next:()=>'out',fan:()=>f.fan(c.p,2,5,26,6)});if(X.m==='out'||t>14){X.m='';X.bm='';X.br=null;X.charge=0;end(1.2)}}}
const three=(X,hp)=>hp<.55||!!X.falls,SPITB={fw:-70,pt:1.1};
// 円の上の向き a を、胴から見た[前,右]へ
const toF=(X,a)=>{const F=X.f||[Math.cos(X.yaw||0),0,Math.sin(X.yaw||0)],c=Math.cos(a),s=Math.sin(a);return[c*F[0]+s*F[2],-c*F[2]+s*F[0]]};
// 前の2本を高く掲げる時は、胴の前をふさがないよう外へ開く
const wide=(X,i)=>(toF(X,ang(i))[1]<0?-1:1)*.50;
// 撃つ時に掲げる根は、炉と自機のあいだから外へ開く。弱点を隠さず、炉を狙った弾が根に当たって火がつくのも防ぐ
const clear=(X,i)=>{const q=toF(X,ang(i)),a=Math.atan2(q[1],q[0]);return(a<0?-1:1)*Math.max(0,1.02-Math.abs(a))};
const pick2=X=>[1,-1].map(d=>{let b=0,m=-9;for(let i=0;i<NR;i++){const q=toF(X,ang(i)),v=1-Math.abs(Math.atan2(q[1]*d,q[0])-.9);if(v>m){m=v;b=i}}return b});
// 根の先が地面へ刺さった: 土と揺れは絵の側(ft)、大きい物だけ音も鳴らす
const stab=(f,X,i,k,loud)=>{const p=rootQ(X,i,1,[]);if(X.ft.length<12)X.ft.push({p,k,r:0});if(loud)f.emit('slam',{p});X.B.kick({up:-14*k},.3*k)};
export const tip=(X,i)=>rootQ(X,i,1,[0,0,0]);
// 持ち上げて刺し直す根(待機の踏み替え・光線の支え・起き上がり)
const RG=[52,44,-18,-64],RB=[82,64,18,-40],RU=[44,66,72,40],RF=[70,58,4,-52],rgW=T=>t=>smooth(0,.30*T,t)*(1-sat((t-.70*T)/(.30*T))**2);
// いまの行動から、胴の行き先と8本の根の指示を決めて、1コマ進める
function pose(f,X,dt){const B=X.B,t=X.t,q=X.dt,A=X.act;let P;const L=X.lane;
 // 燃えた側へ傾ける
 const lean=p=>{const[a,b]=toF(X,X.bd||0),o=p.slice();o[0]+=p[2]*a;o[2]=p[2]*b;o[3]-=p[5]*a*.8;o[5]=p[5]*b;return o};
 if(A==='in')P=at(IN,t);else if(A==='fall')P=lean(at(FALL,t));else if(A==='down')P=lean(at(DOWN,t));else if(A==='drink')P=lean(at(DRINK,t));
 else if(A==='die'){P=side(at(DIE,t),X.s);P[1]+=X.y0*(1-smooth(0,.75,t))}
 else if(X.do==='slam'&&L){const d=toF(X,L.th)[1],a=toF(X,ang(L.i))[1];if(q<.4||!L.s)L.s=(Math.abs(d)>.12?d:a)<0?-1:1;P=side(at(SLAM,q),L.s)}
 else if(X.do==='spit')P=side(at(three(X,X.core.hp/X.core.max)?SPIT.three:SPIT.two,q),X.ds);
 else if(X.do==='seed'){P=at(SEED,q);const e=q-SEED_T;if(e>0)P[5]+=.13*Math.sin(e*19)*Math.exp(-e*2.6)}
 else if(X.do==='beam'){const ch=X.charge||0;P=mix(mix(IDLE,LOAD,smooth(.05,.45,q)),AIM,smooth(1.05,1.7,q));if(X.wk>0)P=STUN.slice();else if(X.m==='chg')P=mix(P,FULL,1-(1-ch)**1.8);else if(X.m==='beam'){const b=X.mt||0;P=mix(FIRE,PUSH,smooth(.05,1.6,b));P[0]+=2.2*Math.sin(b*31);P[3]+=.012*Math.sin(b*43)}else if(X.m==='out')P=mix(SPENT,IDLE,smooth(.5,1.6,X.mt||0))}
 else P=IDLE.slice();
 // 待機: 荷重を左右へ載せ替え、ときどき1本を持ち上げて刺し直す
 if(A==='stand'&&!X.do){const u=X.T/2.3,k=(u|0)%2?-1:1,w=smooth(0,.24,u%1)*2-1;P[2]+=8*k*w;P[5]+=.05*k*w;P[1]-=5*Math.sin(3.14*sat((u%1)/.24));P[0]+=6;
  if((X.gt=(X.gt??.5)-dt)<=0){X.gt=1.5+X.rr();const i=X.rr()*NR|0;if(!X.rs[i].st&&!X.lift[i])X.lift[i]={t:0,T:1.0,e:RG}}}
 for(const i in X.lift){const g=X.lift[i],b=g.t<g.T*1.08;g.t+=dt;const h=rgW(g.T)(g.t),d=toF(X,ang(+i));P[2]-=(g.big?13:8)*h*d[1];P[0]-=(g.big?8:6)*h*d[0];P[5]-=(g.big?.10:.055)*h*d[1];P[1]-=3*h;if(b&&g.t>=g.T*1.08){stab(f,X,+i,g.q?.9:g.big?1.5:.6,g.big&&!g.q);if(!g.sk)delete X.lift[i]}else if(g.sk&&!X.br)delete X.lift[i]}
 const E0=ARM0,cmd=i=>{const r=X.rs[i],g=X.lift[i],l=B.L[i];
  if(A==='in'&&!g){const n=(X.od||[]).indexOf(i),h=n===NR-1,u=(t-BURST(n))/(h?1.2:1),ln=lerp(1.34,1,smooth(2.45,2.95,t));if(u>1.25)return{m:'plant',ln};return{m:'free',id:'in',t:u,lag:.09,ln,w:v=>1-sat((v-.64)/.36)**2.2,e:v=>at(RISE_,v),az:v=>l.az+1.5*(1-smooth(.05,.75,v)),ext:(.06+(h?1.62:1.34)*(1-(1-sat(u/.36))**2.4))*lerp(1,1/(h?1.68:1.40),smooth(.60,1.0,u))}}
  if(A==='fall'||A==='down')return X.lm[i]?{m:'limp',pin:1}:null;
  if(A==='drink'){if(!X.lm?.[i])return null;let k=0;for(let j=0;j<i;j++)k+=X.lm[j]?1:0;const u=t-(.10+.13*k);if(u<0)return{m:'limp',pin:1};return u>1.02?null:{m:'free',id:'up',T:.34,t:u,lag:.10,w:v=>1-sat((v-.52)/.26)**2,e:()=>RB}}
  if(A==='die'){const n=X.sn.indexOf(i);if(l.rl)return{m:'limp'};if(X.lm[i]||n>=0&&t>SNAP[n]||t>2.3){if(t>1.9&&dist(B.hip(i,B.fr),l.R[7])>l.len*.93)l.rl=1;return{m:'limp',pin:!l.rl}}X.uL??=pick2(X);if(X.uL.includes(i)&&t<1.0)return{m:'free',id:'die',T:.3,t,lag:.10,w:v=>smooth(.04,.26,v)*(1-sat((v-.60)/.26)**2),e:()=>RU,az:()=>l.az+wide(X,i)};return{m:'plant',kn:3*Math.sin(t*37+i)*sat(t*2)}}
  if(L&&L.i===i&&X.do==='slam'){const T=[X.C[0]+Math.cos(L.th)*(AR+3),RY+L.h-6,X.C[2]+Math.sin(L.th)*(AR+3)],a=B.hip(i,B.frame(side(at(SLAM,HIT+.06),L.s),X.f)),k=smooth(HIT-.22,HIT,q),b=B.hip(i,B.fr||B.frame(P,X.f)),z=B.fit(k>0?mad(a,sub(b,a),k):a,T,[30,12,-10,-30]),out=v=>1-smooth(HIT+.55,2.36,v);
   return{m:'free',id:'slam',t:q,lag:LAG,w:ARMW,st:lerp(1,z.st,smooth(.95,HIT,q)*out(q)),az:v=>l.az+wrap(z.az-l.az)*smooth(.30,.95,v)*out(v),e:v=>{const h=smooth(.95,HIT-LAG,v)*out(v);return at(ARM,v).map(x=>x+z.d*h)}}}
  if(g&&g.t<g.T+.12)return{m:'free',id:'lift',t:g.t,lag:.10*g.T,w:v=>rgW(g.T)(v+.02),e:()=>g.e,az:g.e===RU?()=>l.az+wide(X,i):g.e===RF?()=>l.az+clear(X,i):null};
  if(g?.sk)return{m:'plant',sk:g.sk};
  // 火がついた瞬間、ひざが跳ねて震える
  if(r.st===1)return{m:'plant',kn:17*Math.exp(-r.t*2.4)*Math.cos(r.t*13)+1.6*Math.sin(r.t*29+i)};return null};
 const fr=B.step(dt,P,X.f,cmd);X.p=fr.p;X.vp=fr.p;X.vq=fr.q}
const IDLE=form({});
// 自機の弾が胴に当たったか
export function hitBody(f,b){const X=f.X;if(!X||X.act==='in')return false;const d=sub(b.p,X.p);return(d[0]*d[0]+d[2]*d[2])/(43*43)+(d[1]-4)*(d[1]-4)/(58*58)<1}
