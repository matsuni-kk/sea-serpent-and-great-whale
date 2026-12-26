// 巨像のまわりの砂・光・足跡と、体(memnos.js)への合図。骨組みは boss.js の X.J だけを使う。足元の砂は、踏まれて沈み、縁が盛り上がり、足跡が残る
import{ghost,amble}from'./boss.js';import{FLOOR,A}from'./plan.js';import{figure,EYE}from'./memnos.js';import{put,dustAt,chunks,SANDC,STONEC,HOT,MARK,GOLD}from'./look.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook,qnorm}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],I=[0,0,0,1];
let FP=[],G=null,GK='';
// 道中の遠い姿: 大通りの塀の向こうを歩く → 砂嵐の稲妻に浮かぶ → 尾根の先の窪地で待つ
const SHOW=[['a',1500,5150,4180,400,.05],['s',11300,13150,12560,-400,3.0],['w',16900,19900]];
export function roam(cx){const{f,F,fx,dt,C,au,cam}=cx;if(f.mode!=='rail'){G=null;GK='';return}const q=SHOW.find(q=>f.s>q[1]&&f.s<q[2]);if(!q){G=null;GK='';return}const g=f.d_.g;
 if(GK!==q[0]){GK=q[0];if(q[0]==='w'){const e=f.P(C.L-1,0,0),y=Math.atan2(e[2]-C.AC[2],e[0]-C.AC[0])+.35;G=ghost(g,C.AC[0]-Math.cos(y)*46,C.AC[2]-Math.sin(y)*46,y);G.go=null}else{const h=f.dir(q[3]),y=Math.atan2(h[2],h[0])+q[5],d=f.s-q[1],p=f.P(q[3],q[4],0),k=(d/145)*13;G=ghost(g,p[0]+Math.cos(y)*k,p[2]+Math.sin(y)*k,y);G.go=y}}
 if(q[0]==='w')G.it=3.25*(1-sat((f.s-18600)/950)); // 近づくと、うずくまって砂へ沈む(登場は砂の中から)
 const J=amble(G,f,g,dt,G.go,t=>{const d=dist(t.p,f.p);if(d>1700)return;for(let i=0;i<22;i++){const a=i*.2856;fx.p(3,[t.p[0]+Math.cos(a)*20,t.p[1]+3,t.p[2]+Math.sin(a)*20],[Math.cos(a)*46,8+R_()*14,Math.sin(a)*46],2.4,9+R_()*7,2.2,SANDC,.5)}cam.sh=Math.max(cam.sh||0,.26*sat(1.3-d/1300));au.f('blast_xl',t.p,{rate:.40,g:-2,near:.7});au.f('debris_rock',t.p,{rate:.5,g:-5,near:.7,delay:.1})});
 figure(cx.R,J,G.z||={},dt,{op:0,lamp:.25},'g')}
const ringStrip=(fx,c,u,v,r,w,col,al,a0=0,n=40)=>{const P=[];for(let i=0;i<=n;i++){const a=a0+i/n*6.2832;P.push(add(add(c,mul(u,Math.cos(a)*r)),mul(v,Math.sin(a)*r)))}fx.strip(P,()=>w,col,()=>al,21,.3)};
export function titan(X,cx){const{f,fx,F,time,dt}=cx,J=X.J;if(!J?.chest)return;if(X.act==='in'&&X.t<.1)FP=[];const fl=X.core.flash||0,op=X.act==='open'?smooth(0,.35,X.t):X.act==='kneel'?.4*smooth(1.1,1.75,X.t):X.act==='die'?1:.10+.05*Math.sin(time*2),dm=X.cyc/3,h=i=>(X.shin[i].flash||0)*.35;
 const eye=X.act==='die'?Math.max(0,1-X.t/2.4)*(R_()<.7?1:.2):X.act==='in'?smooth(2.6,3.6,X.t):X.gun<.7&&X.act==='walk'?1.6:.7;
 const bn=i=>.62*(1-sat(X.shin[i].hp/X.shin[i].max)),die=X.act==='die'?sat(X.t/3):0;
 figure(cx.R,J,X.z||={},dt,{op:X.act==='open'?1:X.act==='die'?.8:op>.12?op:0,lamp:X.act==='die'?Math.max(0,1-X.t/3)*(R_()<.7?3:.5):op>.12?1.2+4.5*op*(.9+.1*Math.sin(time*13)):.35,hot:.20*dm+.35*die,fl:{core:fl*.45,chest:fl*.10,shin0:h(0),shin1:h(1)},burn:{all:.42*die,shin0:Math.max(bn(0),.42*die),shin1:Math.max(bn(1),.42*die)}},'t');
 // 目: 撃つ前に細く強く光る
 if(eye>.05&&dt>0)for(const x of[-1,1])fx.p(8,add(J.head.p,qrot(J.head.q,[EYE[0]*x,EYE[1],EYE[2]])),Z,.022,1.5+2.2*eye,0,[1,.56,.20],3+7*eye);
 for(let i=0;i<2;i++){const sh=X.shin[i],br=1-sat(sh.hp/sh.max);
  // 踏んでいる足のまわりに盛り上がる砂
  const t=X.ft[i],on=t.h<1.5?1:0;t.rm=lerp(t.rm??0,on,Math.min(1,dt*(on?7:4)));if(t.rm>.03)put('d_ring',[t.p[0],F.height(t.p[0],t.p[2])-1.2,t.p[2]],qaxis([0,1,0],i+X.step*0),[23+4*t.rm,5.6*t.rm,30+4*t.rm],[1,.4,0,0],'fr'+i);
  // すねが撃たれて割れた分だけ、砂がこぼれる
  if(dt>0&&br>.15&&R_()<br*.6)fx.p(3,add(sh.p,mul(sph(),13)),[S()*3,-18,S()*3],1.5,2+R_()*2.5,1.7,STONEC,.4)}
 // 投げる岩は手に持ってから飛ぶ
 if(X.thr&&!X.thd){const k=smooth(.05,.6,X.thr);put('d_rk1',add(J.hand[1],qrot(J.farm[1].q,[0,-7*k,-3*k])),qmul(J.farm[1].q,qaxis([0,1,0],1)),11.5*k,[1,.4,0,0],'hr');if(dt>0)fx.p(8,J.hand[1],Z,.03,8+10*sat(X.thr),0,MARK,2.6*k)}
 // 足跡: 離れた後もしばらく残る
 for(const p of FP){p.t+=dt;const k=1-smooth(7,12,p.t);put('d_ring',[p.p[0],p.p[1]-1.4,p.p[2]],qaxis([0,1,0],-p.y),[24,4.2*k,31],[1,.6,0,0])}FP=FP.filter(p=>p.t<12);
 // 体のすき間から、動くたびに砂が落ちる
 if(dt>0){const bu=X.q?.x[10]||0,bv=X.bv0===undefined?0:Math.abs(X.bv0-bu)/dt;X.bv0=bu;
  // 登場: 砂を押し上げて立つ。まわりの砂が噴き上がり、肩から滝のように落ちる
  if(bv>4){const k=sat(bv/60),cv=norm([f.o[0]-J.pel.p[0],0,f.o[2]-J.pel.p[2]]);for(let i=0;i<9*k;i++){const a=R_()*6.2832,d=[Math.cos(a),0,Math.sin(a)],fr=.5+.5*dot(d,cv),r=52+R_()*30,v=30+R_()*50;fx.p(3,[J.pel.p[0]+d[0]*r,FLOOR+3,J.pel.p[2]+d[2]*r],[d[0]*v,(12+R_()*46*k)*(1-.72*fr),d[2]*v],1.8+R_()*1.4,5+R_()*6,2.0,mul(SANDC,.8),.42)} // 自機の側は低く。体を隠さない
   for(let i=0;i<14*k;i++){const x=(R_()<.5?-1:1)*(30+R_()*26),p=add(J.chest.p,qrot(J.chest.q,[x,44-R_()*10,-4+S()*14]));fx.p(23,p,[S()*4,-16-R_()*20,S()*4],2.4,.2+R_()*.25,0,[1,.82,.55],1.7);if(i<4*k)fx.p(3,p,[S()*3,-24-R_()*16,S()*3],1.7,1.2+R_()*1.2,1.7,mul(SANDC,.55),.26)}}
  const mv=bv*.6+Math.abs(X.sp.py?.[1]||0)+4*Math.abs(X.sp.cy?.[1]||0)*10;for(const[p,q,o]of[[J.chest.p,J.chest.q,[34*(R_()<.5?-1:1),40,0]],[J.pel.p,J.pel.q,[S()*26,-4,-12]],[J.head.p,J.head.q,[S()*18,2,-8]],[J.farm[0].p,J.farm[0].q,Z],[J.farm[1].p,J.farm[1].q,Z]]){const el=o===Z?.35:1;if(R_()<(.10+mv*.03)*el){const a=add(p,qrot(q,o));fx.p(3,a,[S()*3,-14-R_()*10,S()*3],2.0+R_()*1.6,1.5+R_()*1.8,1.9,mul(SANDC,.55),.24);if(R_()<.4)fx.p(23,a,[S()*4,-10,S()*4],2.2,.22,0,[1,.82,.55],1.4)}}}
 // 炉: 開いている間は中心から光がもれ、火の粉が吸い込まれる
 const c=X.core.p;if(op>.3&&X.act!=='die'||X.act==='open'){const k=sat(op),n=X.core.f;fx.p(8,mad(c,n,2),Z,.03,15+3*Math.sin(time*11),0,[1,.46,.14],3.2*k);fx.beamLight(mad(c,n,16),[16000*k,6400*k,1500*k],190);if(X.act==='open'){const u=norm(cross(n,[0,1,0])),v=cross(u,n),r=lerp(46,19,smooth(0,.5,X.t));ringStrip(fx,mad(c,n,5),u,v,r,.8,GOLD,3.4);for(let i=0;i<4;i++){const a=time*.8+i*1.5708,P=[mad(add(add(c,mul(u,Math.cos(a)*(r+3))),mul(v,Math.sin(a)*(r+3))),n,5),mad(add(add(c,mul(u,Math.cos(a)*(r+9))),mul(v,Math.sin(a)*(r+9))),n,5)];fx.strip(P,()=>1.1,GOLD,()=>4,21,.3)}if(dt>0)for(let i=0;i<3;i++){const d=norm(sph());fx.p(0,mad(c,d,58),mul(d,-120),.42,.15,0,HOT,26)}}}
 // 砂の波
 for(const w of X.wv){const y=FLOOR-1,k=Math.min(1,w.r/64),H=Math.max(4,w.h)*smooth(14,120,w.r),b=clamp(Math.round(Math.log(w.r/50)/Math.log(1.2)),0,12);put('d_wv'+b,[w.p[0],y,w.p[2]],qaxis([0,1,0],w.id),[w.r,H,w.r],[1,.3,0,w.r],'wv'+w.id);
  if(dt>0)for(let i=0;i<38;i++){const lo=i>25,near=Math.atan2(f.p[2]-w.p[2],f.p[0]-w.p[0]),a=near+S()*(i<18||lo?.6:3.14),r=w.r+(lo?50*k+S()*6:S()*7),p=[w.p[0]+Math.cos(a)*r,lo?y+3+R_()*8:y+H*(.78+.30*R_()),w.p[2]+Math.sin(a)*r];fx.p(3,p,[Math.cos(a)*w.v*.55,10+R_()*14,Math.sin(a)*w.v*.55],(lo?1.5:1.1)+R_()*.9,lo?17+R_()*17:6+R_()*7,2.2,SANDC,lo?.15:.42)}}}
// 出来事
export function titanEv(e,cx,{sh,near,wave}){const{f,fx,gd,F}=cx,sc=gd.sc,X=f.X;const puff=(p,n,r,v,sz,al,L=2)=>{for(let i=0;i<n;i++){const a=i/n*6.2832+R_()*.3;fx.p(3,[p[0]+Math.cos(a)*r,p[1]+2,p[2]+Math.sin(a)*r],[Math.cos(a)*v*(.6+R_()*.7),5+R_()*14,Math.sin(a)*v*(.6+R_()*.7)],L*(.7+R_()*.7),sz*(.6+R_()*.7),2.4,SANDC,al)}};
 switch(e.t){
 case'stomp':{const k=e.hv?1:e.k?.5:.62;puff(e.p,e.hv?46:26,20,e.hv?88:52,e.hv?10:7,.6,e.hv?2.6:2);for(let i=0;i<30*k;i++){const a=R_()*6.28;fx.p(23,[e.p[0]+Math.cos(a)*20,e.p[1]+2,e.p[2]+Math.sin(a)*20],[Math.cos(a)*50,30+R_()*60*k,Math.sin(a)*50],1.6,.2+R_()*.3,0,[1,.82,.55],1.5)}for(let i=0;i<5;i++){const a=i*1.2566+R_()*.4;wave([e.p[0]+Math.cos(a)*16,e.p[1],e.p[2]+Math.sin(a)*16],[Math.cos(a),0,Math.sin(a)],34,(e.hv?11:6.5),e.hv?120:78,1.2)}FP.push({p:[e.p[0],F.height(e.p[0],e.p[2]),e.p[2]],y:e.y||0,t:0});if(FP.length>9)FP.shift();sh(e.hv?1.1:.42*k+.1);sc.push([0,-1,0],e.hv?1.7:.7);return true}
 case'heave':dustAt(fx,e.p,16,14,7,.5);return true;
 case'trip':fx.X.boom(e.p,1.1,Z,{air:1,c:[.34,.28,.20]});chunks(fx,e.p,20,12,Z,60,2.2,3);dustAt(fx,e.p,20,40,9,.6,STONEC,2.4);fx.shock(e.p,160,.45,1.2);sh(1);return true;
 case'kneefall':puff(e.p,60,18,96,12,.68,3);chunks(fx,e.p,14,16,[0,20,0],50,2,3);for(let i=0;i<7;i++){const a=i*.8976;wave(e.p,[Math.cos(a),0,Math.sin(a)],44,15,150,1.6)}fx.shock(e.p,240,.5,1.3);sh(1.4);sc.push([0,-1,0],2.2);return true;
 case'roar':fx.shock(e.p,320,.7,1.1);sh(.6);return true;
 case'raise':dustAt(fx,e.p,20,26,7,.6);puff(e.p,18,9,30,5,.6);sh(.25);return true;case'risen':puff([e.q.P.x,e.q.P.y,e.q.P.z],12,9,18,4,.45);return true;
 case'windup':dustAt(fx,e.p,8,10,5,.45,STONEC);return true;case'throw':dustAt(fx,e.p,12,34,5,.5,STONEC);fx.shock(e.p,60,.3,.7);return true;
 case'cbreak':chunks(fx,e.p,9,e.r*.5,mul(f.f,(f.vs||0)*.4),40,2,1.6);dustAt(fx,e.p,9,30,4,.55,STONEC,1.2);return true;
 case'gaze':fx.p(8,e.p,Z,.12,22,.5,MARK,6);return true;
 case'wpass':sh(.35);return true;
 case'seg':fx.X.boom(e.p,1.9,Z,{air:1});chunks(fx,e.p,22,12,mul(X?.core?.f||Z,30),70,2.4,3.2);fx.shock(e.p,260,.55,1.4);for(let i=0;i<70;i++)fx.p(0,e.p,mul(norm(sph()),80+R_()*190),.6+R_()*.9,.16,0,HOT,34);sh(1.3);return true;
 case'blow':fx.X.boom(e.p,e.k,Z,{air:1,few:1});chunks(fx,e.p,8,8,[0,-6,0],36,2,3);dustAt(fx,e.p,6,20,8,.5,STONEC,2.4);sh(.4);return true;
 case'collapse':{const d=e.d;for(let j=0;j<5;j++){const p=add(e.p,mul(d,j*34));fx.X.at(j*.09,()=>{puff(p,34,24,100,15,.7,3.4);chunks(fx,p,10,20,[0,24,0],60,2.6,3.4)})}for(let i=0;i<9;i++){const a=i*.698;wave(add(e.p,mul(d,60)),[Math.cos(a),0,Math.sin(a)],80,24,190,2.2)}fx.shock(e.p,420,.7,1.6);sh(2);sc.push([0,-1,0],3);return true}}
 return false}
