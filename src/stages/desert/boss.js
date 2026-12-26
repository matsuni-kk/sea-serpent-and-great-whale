// 巨像: 高さ220mの歩く石像。足は砂に据えて動かさず、体はばねで遅れて付いて来る。柱を足へ倒して膝をつかせ、胸の炉を撃つ
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,norm,cross,len,dist,qlook,qrot,qmul,qaxis,qbasis}from'../../math.js';
import{layer,AL as QL,AR as QR,REL,THR_END,STEP_AT,STEP_T,HV_T}from'./memnos_move.js';
import{PL,fresh,topple,pieces,aimed}from'./pillars.js';import{AR,FLOOR,RY}from'./plan.js';
// 体の寸法(m)。立体(assets/boss/memnos)の関節の実際の場所: 立つ時の股の高さ・股の左右・もも・すね・足首・足の開き・胸の付け根・首・肩・上腕・前腕・炉の場所(胸の座標)
export const B={hip:104,hw:19,th:43.5,sh:52.1,an:15.8,st:30,cy:22.4,ny:50.4,sw:44.8,sy:35.8,ua:34.4,fa:33.5,core:[0,20,-27]};
const SEG=170,wrap=d=>d-Math.round(d/6.2831853)*6.2831853;
export const fw=a=>[Math.cos(a),0,Math.sin(a)],rt=a=>[-Math.sin(a),0,Math.cos(a)];
// 2次のばね。w=速さ z=減衰。L=力の立ち上がり(急に力が掛からないので、動き出しが重い)
const spr=(o,k,g,w,z,dt,L=9)=>{const s=o[k]||(o[k]=[g,0,0]);s[2]=damp(s[2],w*w*(g-s[0])-2*z*w*s[1],L,dt);s[1]+=s[2]*dt;return s[0]+=s[1]*dt};
const spa=(o,k,g,w,z,dt,L=9)=>{const s=o[k]||(o[k]=[g,0,0]);return spr(o,k,s[0]+wrap(g-s[0]),w,z,dt,L)};
// 2本の骨で a から b へ届く膝(肘)の場所。h=曲がる向き
const ik=(a,b,l1,l2,h)=>{let d=sub(b,a),L=len(d)||1;const m=(l1+l2)*.998;if(L>m){d=mul(d,m/L);L=m}const u=mul(d,1/L),x=clamp((l1*l1-l2*l2+L*L)/(2*L),-l1,l1),y=Math.sqrt(Math.max(0,l1*l1-x*x)),n=norm(sub(h,mul(u,dot(h,u))));return[add(mad(a,u,x),mul(n,y)),add(a,d)]};
// 骨の向き: 付け根から先へ -Y、前が -Z
const bone=(a,b,h)=>{const y=norm(sub(a,b)),z=norm(sub(mul(y,dot(h,y)),h)),x=cross(y,z);return qbasis(x,y,z)};
export function bossIn(f){const A=f.AC,g=f.d_.g,yw=f.a0+.35,X=f.boss_({k:'colossus',name:'巨像メムノス',en:'MEMNOS',act:'in',t:0,T:0,p:[A[0],FLOOR,A[2]],hy:yw,c:[A[0]-Math.cos(yw)*46,A[2]-Math.sin(yw)*46],side:0,rest:1.6,sp:{},it:0,n:0,wk:0,op:false,gun:2.6,rk:4.4,wv:[],step:0,cyc:0,add:7,lean:0,to:yw,
  ez:Math.max(sat((f.took-9)/8),sat(((f.mr||1)-1)*.35))});
 X.ft=[-1,1].map(s=>{const r=rt(yw),d=fw(yw),p=[X.c[0]+r[0]*s*B.st+d[0]*s*9,0,X.c[1]+r[2]*s*B.st+d[2]*s*9];p[1]=g(p[0],p[2]);return{s,p,y:yw,sw:0,u:0,a:p,b:p,ya:yw,yb:yw,pt:0,h:0,air:0}});
 X.shin=[0,1].map(i=>f.unit('shin',{own:X,m:'x',on:false,i,sh:999}));X.core=f.unit('core',{own:X,m:'x',on:false,hp:SEG*3});X.parts=[...X.shin,X.core];X.mouth=X.core;
 X.bars=()=>[...X.shin.map(e=>[e.hp/e.max,.55,X.act==='open']),[X.core.hp/X.core.max,1.7,X.act!=='open']];X.label=()=>X.act==='open'||X.act==='die'?['炉','']:[String(3-X.cyc),'炉心'];
 // 窪地に立つ柱。自機から見て巨像の側へ倒れる
 X.pl=[];for(let i=0;i<8;i++){const a=f.a0-.42-(i+.30*Math.sin(i*2.4))*6.2832/8,r=102+(i%3-1)*8;X.pl.push(plant(f,X,a,r,1))}
 // 迫る柱に気づくと、足を止めて踏ん張り、そちらを見る(上げかけた足は下ろし切る)
 X.brace=q=>{if(X.act!=='walk'||X.thr||!would(f,X,q))return;X.rest=Math.max(X.rest,2.2);X.br=1.7;X.bq=q;X.sp.cp&&(X.sp.cp[1]-=.10)};
 X.down=(f,e)=>{if(e.k==='shin'&&X.act==='walk')trip(f,X,e.i);};pose(X,f,0);return X}
function plant(f,X,a,r,crk,rise=0){const D=f.d_,A=f.AC,x=A[0]+Math.cos(a)*r,z=A[2]+Math.sin(a)*r,y=D.g(x,z),F=[-Math.cos(a),0,-Math.sin(a)],P={id:D.Q.length,ri:99,i:0,ch:'c',s:-1e6,l:0,sd:1,ty:'col',h:96,h0:96,r:7.6,x,z,y,fl:y,yaw:a,F,R:[-F[2],0,F[0]],full:true,crk:null,ring:crk,sd_:f.r(),next:null,auto:0},q=fresh(P);q.up_=rise?0:1;D.Q.push(q);return q}
// 倒したらどこへ行くか: 自機から柱への向き。すぐ近くに足があれば、そこへ少し寄る(予告線も同じ向き)
const foot=t=>t.sw?t.b:t.p;
export const aimDir=(f,q)=>{const P=q.P,d=norm([P.x-f.p[0],0,P.z-f.p[2]]);let o=d,m=PL.snap;for(const t of f.X?.ft||[]){const p=foot(t),w=[p[0]-P.x,0,p[2]-P.z],L=len(w);if(L<8||L>P.h+6)continue;const u=mul(w,1/L),a=Math.acos(clamp(dot(u,d),-1,1));if(a<m){m=a;o=u}}return o};
// いま撃てば足に当たるか(足が次に着く場所で見る)
export const would=(f,X,q)=>{const d=aimDir(f,q),P=q.P;for(const t of X.ft){const p=foot(t),w=[p[0]-P.x,0,p[2]-P.z],k=dot(w,d);if(k>8&&k<P.h+6&&Math.hypot(w[0]-d[0]*k,w[2]-d[2]*k)<17)return true}return false};
function trip(f,X,i){X.act='kneel';X.t=0;X.kl=i;X.fell=0;X.thr=X.thd=X.ths=0;X.hs=X.gz=9;X.br=0;f.B=[];X.sp.py&&(X.sp.py[1]-=8);f.stop(.105,.08,'trip');const e=X.shin[i];f.emit('trip',{p:e.p.slice(),i});const t=X.ft[i],o=X.ft[1-i];
 // 当たった足は後ろへ払われ、もう片方が前へ出て支える
 const d=fw(X.hy),r=rt(X.hy);t.sw=2;t.u=0;t.a=t.p.slice();t.b=[X.c[0]-d[0]*52+r[0]*t.s*26,0,X.c[1]-d[2]*52+r[2]*t.s*26];t.b[1]=f.d_.g(t.b[0],t.b[2])+3;t.ya=t.yb=t.y;t.T=1.25;t.lift=9;
 if(!o.sw||1){o.sw=2;o.u=0;o.a=o.p.slice();o.b=[X.c[0]+d[0]*22+r[0]*o.s*30,0,X.c[1]+d[2]*22+r[2]*o.s*30];o.b[1]=f.d_.g(o.b[0],o.b[2]);o.ya=o.yb=o.y;o.T=.9;o.lift=14}}
export function boss(f,dt){const X=f.X;if(!X)return;X.t+=dt;X.T+=dt;const P=f.phase==='play',g=f.d_.g,go=a=>{X.act=a;X.t=0},A=f.AC,rg=sat((X.T-95)/40),ez=X.ez*(1-rg),to=Math.atan2(f.o[2]-X.c[1],f.o[0]-X.c[0]);X.to=to;if(X.br>0){X.br-=dt;const P=X.bq.P;X.to=Math.atan2(P.z-X.c[1],P.x-X.c[0])}
 if(f.mode!=='ring')X.T=0;
 // 歩く: 片足ずつ。先に体重を軸足へ移してから、もう片足が上がる
 X.it+=dt;if(X.hs!==undefined)X.hs+=dt;X.gz=(X.gz??9)+dt;const walk=X.act==='walk'&&!X.thr&&X.rk>0;
 if(walk&&!X.ft.some(t=>t.sw)&&(X.rest-=dt)<=0){const i=X.side,t=X.ft[i],hv=X.act==='walk'&&X.step%(ez>.25?5:4)===2;X.side=1-i;const dy=clamp(wrap(to+.18*Math.sin(X.T*.31)-X.hy),-.44,.44);X.hy+=dy;const w=X.T*.21,gx=A[0]+Math.cos(w)*34,gz=A[2]+Math.sin(w*1.3)*34,vx=gx-X.c[0],vz=gz-X.c[1],m=Math.min(1,24/(Math.hypot(vx,vz)||1));X.c=[X.c[0]+vx*m,X.c[1]+vz*m];
  const d=fw(X.hy),r=rt(X.hy);Object.assign(t,{sw:1,u:0,a:t.p.slice(),ya:t.y,yb:X.hy+t.s*.10,T:hv?HV_T:1.55,lift:hv?58:25,hv});if(hv){X.hs=0;X.hk=t.s};t.b=[X.c[0]+r[0]*t.s*B.st+d[0]*(8+t.s*5),0,X.c[1]+r[2]*t.s*B.st+d[2]*(8+t.s*5)];t.b[1]=g(t.b[0],t.b[2]);X.step++;X.rest=hv?1.1:.72;if(hv)f.emit('heave',{p:t.p.slice()})}
 for(const t of X.ft)if(t.sw){t.u=Math.min(1,t.u+dt/t.T);const u=t.u,e=t.hv?smooth(0,.8,u):u*u*u*(u*(6*u-15)+10);t.p=[lerp(t.a[0],t.b[0],e),0,lerp(t.a[2],t.b[2],e)];const q=t.hv?(u<.62?smooth(0,.62,u):1-((u-.62)/.38)**2):4*u*(1-u)*(1+.55*(u-.5));t.h=t.lift*Math.max(0,q);t.p[1]=lerp(t.a[1],t.b[1],e)+t.h;t.y=t.ya+wrap(t.yb-t.ya)*e;t.pt=t.sw===2?damp(t.pt,0,12,dt):.42*Math.sin(6.2832*Math.min(1,u*1.02))*(1-u*.4);
  if(u>=1){const hv=t.hv,k=t.sw;t.sw=0;t.h=0;t.p=t.b.slice();t.pt=0;t.hv=0;t.lt=X.T;if(k===1){X.sp.py&&(X.sp.py[1]-=hv?26:15);X.sp.cp&&(X.sp.cp[1]+=hv?.30:.15);f.emit('stomp',{p:t.p.slice(),hv,y:t.y});if(hv&&P)X.wv.push({p:t.p.slice(),r:18,v:0,id:f.id++});if(P&&(hv||X.step%3===0))raise(f,X)}else f.emit('stomp',{p:t.p.slice(),y:t.y,k:1})}}
 // 砂の波: 地面を走って来る。高く飛べば越えられる
 for(const w of X.wv){w.v=damp(w.v,148,2.2,dt);w.r+=w.v*dt;const d=Math.hypot(f.p[0]-w.p[0],f.p[2]-w.p[2]);w.h=RY-FLOOR+3-Math.max(0,w.r-250)*.10;if(P&&!w.hit&&Math.abs(d-w.r)<9){if(f.h<3){w.hit=1;f.why='砂の波';f.hurt(1,f.p);f.why=null}else if(!w.ps){w.ps=1;f.emit('wpass',{p:f.p.slice()})}}}X.wv=X.wv.filter(w=>w.r<470);
 if(P)attack(f,X,dt,rg,ez,to);
 if(X.act==='in'){if(X.t<.6)f.B=[];const n=X.ik||0;if(n<3&&X.t>[.72,1.80,2.62][n]){X.ik=n+1;f.emit(n<2?'heave':'stomp',{p:X.ft[n&1].p.slice(),y:X.ft[n&1].y,k:1})}if(X.t>4.6){go('walk');X.rest=1.7;f.emit('roar',{p:X.J.head.p})}}
 else if(X.act==='kneel'){if(X.t>1.05&&!X.fell){X.fell=1;f.emit('kneefall',{p:[X.J.shin[X.kl].p[0],g(X.J.shin[X.kl].p[0],X.J.shin[X.kl].p[2]),X.J.shin[X.kl].p[2]]})}if(X.t>1.75){go('open');X.m='fan';X.mt=0;X.fd=1;X.n0=X.n;X.bh=0;X.fl=Math.max(0,Math.ceil(X.core.hp/SEG-1.001)*SEG);f.aid(X,X.core)}}
 else if(X.act==='open'){f.maw(X,X.core,dt,{tf:.05,tc:5.4+1.2*ez,need:190,next:()=>'fan',fan:()=>{}});
  if(X.core.hp<=X.fl){X.core.hp=X.fl;X.cyc++;X.op=false;X.wk=0;f.beam=null;f.emit('seg',{p:X.core.p.slice(),n:3-X.cyc});if(X.fl<=0&&P){f.kill_(X.core.p.slice(),20000);X.dt=0;f.E=f.E.filter(e=>e.own)}else{f.stop(.105,.08,'part');go('rise');rearm(f,X)}}else if(X.n>X.n0){go('rise');rearm(f,X)}}
 else if(X.act==='rise'){if(X.t>2.6){go('walk');X.rest=.25;for(const e of X.shin)e.hp=e.max}}
 else if(X.act==='die'){if((X.dt-=dt)<=0&&X.t<4.6){X.dt=X.t<.5?.14:.34;const b=X.J.chest,sd=f.r()<.5?-1:1;/* 煙は背中側と肩の外。倒れていく形を隠さない */f.emit('blow',{p:add(b.p,qrot(b.q,[sd*(30+22*f.r()),4+f.r()*40,-30-20*f.r()])),k:X.t<.5?.7:.35+f.r()*.35})}if(X.t>2.9&&!X.fin){X.fin=1;f.emit('collapse',{p:[X.J.pel.p[0],FLOOR,X.J.pel.p[2]],d:fw(X.hy)})}if(X.t>6.4){f.X=null;f.win_();return}}
 for(const t of X.ft)t.sk=damp(t.sk||0,t.sw?0:3,t.sw?6:2.4,dt); // 踏んだ足は砂へゆっくり沈む
 pose(X,f,dt);
 for(const e of X.shin){const a=X.J.shin[e.i].p,b=X.J.foot[e.i].p;e.p=mul(add(mul(a,1.15),b),1/2.15);e.leg=[mad(b,[0,1,0],2),mul(add(a,b),.5),a];e.f=fw(X.J.yaw);e.on=X.act==='walk'&&e.hp>0}
 const c=X.J.chest;X.core.p=add(c.p,qrot(c.q,B.core));X.core.f=qrot(c.q,[0,0,-1]);X.core.on=X.act==='open'&&X.core.hp>0&&X.t>.1;
 // ひびの的: 柱は自機から見て向こう(巨像の側)へ倒れる
 const want=P&&X.act!=='die'?aimed(f):()=>false;for(const q of X.pl){if(q.up_<1&&(q.up_=Math.min(1,q.up_+dt/1.5))===1)f.emit('risen',{q});if(q.st!=='up'||!q.P.ring||q.up_<1)continue;if(!q.posts)q.posts=[f.unit('post',{own:null,m:'post',q,sd:0,on:false,t:3,dir:()=>aimDir(f,q),hit:()=>would(f,X,q)})];const e=q.posts[0],d=sub(e.p,f.o),k=dot(d,f.f);e.on=f.A.some(a=>a.tg===e)||want(e)&&k>40&&k<230&&Math.abs(dot(d,f.rt))<130}
 // 援軍
 if(P&&X.act!=='die'&&X.act!=='in'&&(X.add-=dt)<=0){X.add=13;const s=f.shield<=3&&(X.sn=(X.sn||0)+1)<=1+Math.round(2*ez);f.squad('scarab',s?5:7,'sky',f.dir_,s?'S':'B')}}
function rearm(f,X){X.gun=2.4;X.rk=3.2}
// 足踏みで、埋もれていた柱が砂の下から起き上がる
function raise(f,X){const n=X.pl.filter(q=>q.st==='up'&&q.P.ring&&q.P.F&&1).length;if(n>5)return;let k=0;for(let j=0;j<12&&k<2;j++){const a=f.th-f.dir_*(.35+k*.42+j*.12),r=94+f.r()*16,x=f.AC[0]+Math.cos(a)*r,z=f.AC[2]+Math.sin(a)*r;if(X.pl.some(q=>q.st==='up'&&Math.hypot(q.P.x-x,q.P.z-z)<48))continue;const q=plant(f,X,a,r,1,1);X.pl.push(q);f.emit('raise',{p:[x,q.P.y,z],q});k++}}
function attack(f,X,dt,rg,ez,to){if(X.act!=='walk')return;const H=X.J.head,eye=add(H.p,qrot(H.q,[0,18,-21])),slow=1+1.15*ez-.17*(1-sat(ez*2.5));
 if((X.gun-=dt)<=0){X.gun=lerp(1.85,1.3,rg)*slow;X.n_=(X.n_||0)+1;f.fan(eye,2.0,ez>.5?(X.n_%3?3:5):X.n_%3?5:7,X.n_%3?20:36,X.n_%2?8:0);f.emit('gaze',{p:eye});X.gz=0}
 // 岩投げ: 腕を振りかぶってから投げる。投げた岩は撃ち落とせる
 if((X.rk-=dt)<=0&&!X.thr&&!X.ft.some(t=>t.sw)&&!(X.br>0)&&!(X.hs<2.9)){X.thr=.001;f.emit('windup',{p:X.J.hand[1].slice()})}
 if(X.thr){X.thr+=dt;if(X.thr>STEP_AT&&!X.ths){X.ths=1;const t=X.ft[0],d=fw(X.to),r=rt(X.to);Object.assign(t,{sw:2,u:0,a:t.p.slice(),ya:t.y,yb:X.to-.12,T:STEP_T,lift:17});t.b=[X.c[0]+d[0]*36-r[0]*(B.st+2),0,X.c[1]+d[2]*36-r[2]*(B.st+2)];t.b[1]=f.d_.g(t.b[0],t.b[2]);X.side=0}
  if(X.thr>REL&&!X.thd){X.thd=1;const p=X.J.hand[1].slice(),n=1+(X.cyc>0?1:0)+(rg>.5?1:0);for(let i=0;i<n;i++)f.unit('stone',{m:'rock_',p0:p,t:0,T:2.3+i*.35,tl:f.l+(i?(i%2?18:-18):0),thv:f.h,rk:6.5,ax:norm([f.r()-.5,f.r()-.5,f.r()-.5]),w:2+f.r()*2,off:i});f.emit('throw',{p})}if(X.thr>THR_END){X.thr=0;X.thd=0;X.ths=0;X.rest=Math.max(.15,X.rest);X.rk=Math.max(1.2,lerp(7,4.6,rg)*slow-3.2)}}}
export const rock_=(f,e,dt)=>{const u=e.t/e.T;if(e.t<e.T*.55){e.tl=damp(e.tl,f.l+(e.off?(e.off%2?18:-18):0),1.8,dt);e.thv=damp(e.thv,f.h,1.8,dt)}const t=add(add(f.o,mul(f.rt,e.tl)),[0,e.thv,0]),p=mad(e.p0,sub(t,e.p0),u);e.p=[p[0],p[1]+70*4*u*(1-u)*.5,p[2]];e.f=mul(f.f,-1);if(f.phase==='play'&&u>.93&&u<1.05&&!e.done&&dist(e.p,f.p)<e.rk+2.8){e.done=1;if(!(f.rl>.08||f.lp>0)){f.why='投石';f.hurt(1,e.p);f.why=null;e.gone=1;f.emit('cbreak',{p:e.p.slice(),r:e.rk})}}if(u>1.15||f.X?.act==='die')e.gone=1};
// 道中で遠くを歩く姿(絵だけ。当たりも乱数も使わない)。go=歩く向き(null なら立ったまま)。足が着いたら land(足) を呼ぶ
export function ghost(g,x,z,yw){const X={act:'walk',t:0,T:0,hy:yw,to:yw,c:[x,z],side:0,rest:1.2,sp:{},step:0,it:99};X.ft=[-1,1].map(s=>{const r=rt(yw),d=fw(yw),p=[x+r[0]*s*B.st+d[0]*s*9,0,z+r[2]*s*B.st+d[2]*s*9];p[1]=g(p[0],p[2]);return{s,p,y:yw,sw:0,u:0,a:p,b:p,ya:yw,yb:yw,pt:0,h:0}});return X}
export function amble(X,f,g,dt,go,land,L=30){X.t+=dt;X.T+=dt;if(go!==null&&!X.ft.some(t=>t.sw)&&(X.rest-=dt)<=0){const i=X.side,t=X.ft[i];X.side=1-i;X.hy+=clamp(wrap(go-X.hy),-.3,.3);X.to=X.hy;const d=fw(X.hy),r=rt(X.hy);X.c=[X.c[0]+d[0]*L,X.c[1]+d[2]*L];Object.assign(t,{sw:1,u:0,a:t.p.slice(),ya:t.y,yb:X.hy+t.s*.1,T:1.6,lift:25});t.b=[X.c[0]+r[0]*t.s*B.st+d[0]*16,0,X.c[1]+r[2]*t.s*B.st+d[2]*16];t.b[1]=g(t.b[0],t.b[2]);X.step++;X.rest=.72}
 for(const t of X.ft){if(t.sw){t.u=Math.min(1,t.u+dt/t.T);const u=t.u,e=u*u*u*(u*(6*u-15)+10);t.p=[lerp(t.a[0],t.b[0],e),0,lerp(t.a[2],t.b[2],e)];t.h=t.lift*Math.max(0,4*u*(1-u)*(1+.55*(u-.5)));t.p[1]=lerp(t.a[1],t.b[1],e)+t.h;t.y=t.ya+wrap(t.yb-t.ya)*e;t.pt=.42*Math.sin(6.2832*Math.min(1,u*1.02))*(1-u*.4);if(u>=1){t.sw=0;t.h=0;t.pt=0;t.p=t.b.slice();X.sp.py&&(X.sp.py[1]-=15);X.sp.cp&&(X.sp.cp[1]+=.15);land?.(t)}}t.sk=damp(t.sk||0,t.sw?0:3,t.sw?6:2.4,dt)}
 return pose(X,f,dt)}
// ---- 姿勢。当たりも絵もこれだけを使う ----
export function pose(X,f,dt){const S=X.sp,L=X.ft[0],R=X.ft[1],J=X.J||(X.J={}),dead=X.act==='die',kn=X.act==='kneel'||X.act==='open'||dead,ri=X.act==='rise'?smooth(.75,2.3,X.t):1,k=X.act==='kneel'?smooth(0,.42,X.t):kn?1:X.act==='rise'?1-ri:0,q=layer(X,dt),bu=q[10],F0=fw(X.hy);
 // 体重: 上がっている足の反対側へ先に寄る
 const sw=X.ft.find(t=>t.sw===1),nx=X.ft[X.side],st=sw?X.ft[1-X.ft.indexOf(sw)]:X.rest<.55&&!X.thr?X.ft[1-X.ft.indexOf(nx)]:null,mx=(L.p[0]+R.p[0])/2,mz=(L.p[2]+R.p[2])/2,w=st?.56:0;let gx=lerp(mx,st?st.p[0]:mx,w),gz=lerp(mz,st?st.p[2]:mz,w);
 const base=Math.min(L.p[1]-L.h,R.p[1]-R.h),yaw=spa(S,'yw',wrap(L.y-R.y)/2+R.y,1.9,.72,dt);if(k>0){gx=lerp(gx,X.c[0]-F0[0]*6,k);gz=lerp(gz,X.c[1]-F0[2]*6,k)}
 const px=spr(S,'px',gx,2.1,.82,dt),pz=spr(S,'pz',gz,2.1,.82,dt);let hy=B.hip-(sw?3.5:0);if(kn)hy=56;else if(X.act==='rise')hy=lerp(56,B.hip,ri);
 const py=spr(S,'py',base+hy,kn&&!X.fell?3.4:4.4,kn?.62:.34,dt,14),su=sw?Math.sin(3.1416*sw.u):0,rl=spr(S,'rl',sw?(sw.s>0?.10:-.10)*(.4+.6*su):0,2.8,.45,dt),wy=spr(S,'wy',sw?-sw.s*.17*Math.cos(3.1416*sw.u):0,3.2,.55,dt);
 const pyw=yaw+q[3]-wy*.7,Fp=fw(pyw),Rp=rt(pyw),pq=qmul(qmul(qlook(Fp),qaxis([1,0,0],-q[4])),qaxis([0,0,1],-rl)),pp=[px+Fp[0]*q[1]+Rp[0]*q[2],py+q[0]-bu,pz+Fp[2]*q[1]+Rp[2]*q[2]];J.yaw=pyw;J.pel={p:pp,q:pq};
 // 胸: 歩く時は腰と逆へひねる。投げる時と踏みつける時は、自機の方へ正面を向ける
 const cy=spa(S,'cy',dead?S.cy[0]:yaw+clamp(wrap(X.to-yaw),-.9,.9)*(kn||X.thr||X.it<7?1:.6),kn?2.0:X.thr?2.6:1.5,X.thr?.8:.46,dt),cp=spr(S,'cp',(dead?0:kn?.16:.05)+(sw&&!sw.hv?.05+.05*su:0),2.5,.30,dt),cr=spr(S,'cr',-rl*1.6+(kn&&!dead?(X.kl?-.07:.07):0),2.2,.32,dt);
 const cq=qmul(qmul(qlook(fw(cy+q[5]+wy)),qaxis([1,0,0],-cp-q[6])),qaxis([0,0,1],cr+q[7])),cpn=add(pp,qrot(pq,[0,B.cy,1.1]));J.chest={p:cpn,q:cq};
 const hyw=spa(S,'hw',dead?cy:cy+clamp(wrap(X.to-cy),-.95,.95),dead?1.2:2.6,.58,dt),hp=spr(S,'hp',dead?.1:kn?.30:.34,2.4,.42,dt);J.head={p:add(cpn,qrot(cq,[0,B.ny,1.1])),q:qmul(qlook(fw(hyw+clamp(wrap(cy+q[5]-hyw),-2,2)*(dead?1:.22)+q[8])),qaxis([1,0,0],-hp-q[9]))};
 // 脚
 J.thigh=[];J.shin=[];J.foot=[];const F=Fp;for(const[i,t]of X.ft.entries()){const h=add(pp,qrot(pq,[t.s*B.hw,0,1.1])),fq=qmul(qlook(fw(t.y)),qaxis([1,0,0],t.pt+(k>0&&i===X.kl?-.9*k:0))),an=add([t.p[0],t.p[1]-(t.sk||0)-bu,t.p[2]],qrot(fq,[0,B.an,4.6]));const back=k>0&&i===X.kl,hw=norm(add(fw(t.y),mul(rt(yaw),t.s*(.10+.5*sat(-q[0]/60))))),ho=back?norm(add(mul(hw,1-k),mul([F[0]*.75,-.65,F[2]*.75],k))):hw;const[kj,ae]=ik(h,an,B.th,B.sh,ho);const fh=norm(sub(kj,mul(add(h,an),.5)));J.thigh[i]={p:h,q:bone(h,kj,len(sub(kj,h))>1?add(fh,mul(F,.6)):F)};J.shin[i]={p:kj,q:bone(kj,ae,add(fh,mul(fw(t.y),.8)))};J.foot[i]={p:ae,q:fq,k:t.kk=damp(t.kk||0,t.sw?Math.sin(3.1416*sat(t.u)):0,14,dt)}}
 // 腕: 歩きでは肩から振り子のように遅れて振れる。行動の形がある時は、その割合だけ形へ寄せる
 J.uarm=[];J.farm=[];J.hand=[];for(let i=0;i<2;i++){const s=i?1:-1,t=X.ft[1-i],lg=clamp(dot(sub(t.p,[px,0,pz]),F)/42,-1,1),b=i?QR:QL,m=sat(q[b+4]),a=lerp(spr(S,'ap'+i,kn?.1:lg*.44+.05,2.1,.38,dt),q[b],m),o=lerp(spr(S,'ao'+i,.26+(kn?.3:0)+Math.abs(S.yw[1])*.35,2.1,.36,dt),q[b+1],m),tw=q[b+2]*m,el=lerp(spr(S,'ae'+i,.28+Math.max(0,lg)*.28,2.4,.4,dt),q[b+3],m);
  const sp=add(cpn,qrot(cq,[s*B.sw,B.sy,5.6])),uq=qmul(qmul(qmul(cq,qaxis([0,0,1],s*o)),qaxis([1,0,0],a)),qaxis([0,1,0],s*tw)),ep=add(sp,qrot(uq,[0,-B.ua,0])),eq=qmul(uq,qaxis([1,0,0],Math.max(.02,el)));J.uarm[i]={p:sp,q:uq};J.farm[i]={p:ep,q:eq};J.hand[i]=add(ep,qrot(eq,[0,-B.fa-14,0]))}
 return J}
// 円形戦の視点: 高さ220mを画面に収めるため、少し下から見上げる
export function view(f,asp){const X=f.X;if(f.mode!=='ring'||!X?.J)return null;const kl=1-Math.min(.42,.225*asp),lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/1.7)):0,k=X.vk=X.vk??0;const p=add(add(mad(f.o,f.f,-26-9*lk),mul(f.rt,f.l*kl)),[0,3.6+f.h*.62,0]),h=X.J.pel.p,c=[f.AC[0],lerp(104,86,X.act==='open'||X.act==='kneel'?1:0),f.AC[2]],t=[lerp(c[0],h[0],.45),c[1],lerp(c[2],h[2],.45)];return{p,q:qlook(norm(sub(add(mad(t,f.rt,f.cx*14),[0,lk*f.lR*3,0]),p)),f.roll*.10),fov:1.06}}
