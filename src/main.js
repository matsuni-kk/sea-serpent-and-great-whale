import{initGPU}from'./gfx.js';import{buildCourse,at,place}from'./course.js';import{makeField}from'./density.js';import{makeLayout,PM}from'./layout.js';import{Sim,V,yawMax}from'./sim.js';import{STAGE}from'./stage.js';import{keyAxis,stickAxis,aimAxis}from'./input.js';import{Hud}from'./hud.js';import{Renderer}from'./renderer.js';import{buildWorld}from'./loader.js';import{VFX}from'./vfx.js';import{drawProps}from'./props.js';import{JetRig}from'./jetrig.js';import{Audio}from'./audio.js';import{Surge}from'./surge.js';
import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,smooth,damp,qrot,qlook,qslerp,qmul,qaxis,dist,xform,mix3}from'./math.js';
const $=i=>document.getElementById(i),Q=new URLSearchParams(location.search),DEV=Q.has('dev');
const cv=$('c'),store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem('machline.'+k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem('machline.'+k,JSON.stringify(v))}catch{}}};
const SEC=[['外洋',0],['赤岩峡谷',3],['山体坑道',14],['雪嶺谷',18],['断裂峡',26],['海上都市',30]];
export const MEDAL=[[55,'エース'],[60,'ゴールド'],[68,'シルバー'],[82,'ブロンズ']];
const fmt=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(2)};
const C=buildCourse(),F=makeField(C),L=makeLayout(C),sim=new Sim(F,L),au=new Audio();
let R,fx,mode='load',paused=false,quality=Q.get('q')||store.get('q','auto'),invert=store.get('inv',false),shakeK=store.get('shk',1);
// ---- 入力 ----
const K={},ms={x:0,y:0,l:false,r:false,on:false,m:0};const I={x:0,y:0,fire:false,brake:false};
addEventListener('keydown',e=>{if(e.repeat){if([' ','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();return}K[e.code]=true;au.start();if(e.code==='Escape'||e.code==='KeyP'){if(mode==='race')setPause(!paused)}if(e.code==='KeyR'&&(mode==='race'||mode==='res'))startRace();if((e.code==='Enter'||e.code==='Space')&&!e.target.closest?.('button')){if(mode==='title')startRace();else if(mode==='res'&&resT>1)startRace()}if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.key)&&mode==='race')e.preventDefault()});
addEventListener('keyup',e=>{K[e.code]=false});addEventListener('blur',()=>{for(const k in K)K[k]=false;ms.l=ms.r=false;if(mode==='race'&&!DEV)setPause(true)});
cv.addEventListener('mousedown',e=>{au.start();if(e.button===0)ms.l=true;if(e.button===2)ms.r=true});addEventListener('mouseup',e=>{if(e.button===0)ms.l=false;if(e.button===2)ms.r=false});addEventListener('contextmenu',e=>e.preventDefault());
// マウスを動かしたらマウス操縦、舵の鍵か左スティックに触れたらそちらへ、説明なしで切り替わる
addEventListener('mousemove',e=>{ms.x=e.clientX;ms.y=e.clientY;ms.m+=Math.abs(e.movementX||0)+Math.abs(e.movementY||0);if(ms.m>24)ms.on=true});
// 操作は3つだけ: 操縦(WASD・矢印／マウス／左スティック)、ビーム(J・Z／左クリック／RT)、ブレーキ(Space／右クリック／LT)
function readInput(dt=1/60){const g=[...(navigator.getGamepads?.()||[])].find(Boolean),b=i=>(g?.buttons[i]?.value||0)>.25||!!g?.buttons[i]?.pressed,k=(...a)=>a.some(c=>K[c]),inv=invert?-1:1;
 const x=(k('KeyD','ArrowRight')?1:0)-(k('KeyA','ArrowLeft')?1:0),y=(k('KeyW','ArrowUp')?1:0)-(k('KeyS','ArrowDown')?1:0),gx=stickAxis(g?.axes[0]||0),gy=stickAxis(g?.axes[1]||0);I._x=keyAxis(I._x||0,x,dt);I._y=keyAxis(I._y||0,y,dt);if(x||y||gx||gy){ms.on=false;ms.m=0}
 I.x=I._x+gx;I.y=(I._y-gy)*inv;I.brake=k('Space')||ms.r||b(6);I.fire=k('KeyJ','KeyZ')||ms.l||b(7);
 if(ms.on&&mode==='race'){ // 機首が照準へ追いつく
  const t=Math.tan(cam.fov/2),d=cam.d||sim.fwd(),w=a=>a-Math.round(a/6.28318)*6.28318;I.x+=aimAxis(w(sim.yaw-Math.atan2(-d[2],d[0])+Math.atan((ms.x/innerWidth*2-1)*t*innerWidth/innerHeight)),yawMax(sim.v,I.brake));I.y+=aimAxis(Math.asin(clamp(d[1],-1,1))+Math.atan((1-ms.y/innerHeight*2)*t)-sim.pitch,V.pitch)}
 I.x=clamp(I.x,-1,1);I.y=clamp(I.y,-1,1);
 if(g&&b(9)&&!I._st&&mode==='race')setPause(!paused);if(g&&(b(9)||b(0))&&!I._st&&(mode==='title'||(mode==='res'&&resT>1)))startRace();I._st=b(9)||b(0)}
// ---- 状態 ----
const surge=new Surge();const cam={p:[0,60,0],q:[0,0,0,1],fov:1.1,sh:0,roll:0,v:[0,0,0]};let prev=null,acc=0,last=0,time=0,shot=0,shotT=0,resT=0,flash=0,vapor=0,boostF=0,slow=0,rec=[],recT=0,ghost=store.get('ghost',null),best=store.get('best',null),bestSp=store.get('splits',null),cut=true,showG=false,newBest=false,finCam=0;
const scr=n=>{for(const k of['title','res','pause'])$(k).classList.toggle('on',k===n)};
function toTitle(){mode='title';paused=false;scr('title');$('hud').classList.remove('on');cv.style.cursor='';sim.reset();sim.phase='race';sim.s=60;sim.v=330;fx.clear();surge.reset(1);shot=0;shotT=0;cut=true;prev=null;$('bs').focus({preventScroll:true})}
function startRace(){au.start();mode='race';paused=false;scr('');$('hud').classList.add('on');cv.style.cursor='none';HD.reset();ms.on=false;ms.m=0;sim.reset();fx.clear();surge.reset(0);surge.spool=.12;rec=[];recT=0;prev=null;cut=true;cdN=4;flash=0;resT=0;showG=!!ghost&&!Q.has('noghost');vapor=0;$('delta').classList.remove('on');$('best').textContent=best?'自己ベスト '+fmt(best):'まだ記録なし';if(document.activeElement)document.activeElement.blur()}
function setPause(p){paused=p;cv.style.cursor=p?'':'none';scr(p?'pause':'');if(p){$('ov1').value=au.vol;$('inv').checked=invert;$('qs').value=quality;$('shk').value=shakeK}}
$('bs').onclick=startRace;$('br').onclick=startRace;$('bt').onclick=toTitle;$('pc').onclick=()=>setPause(false);$('pr').onclick=startRace;$('pt').onclick=toTitle;$('ov1').oninput=e=>au.setVol(+e.target.value);$('inv').onchange=e=>store.set('inv',invert=e.target.checked);$('shk').oninput=e=>store.set('shk',shakeK=+e.target.value);$('qs').onchange=e=>{store.set('q',quality=e.target.value);applyQ()};
const HD=new Hud(L,C),msg=()=>{}; // 画面中央の文字は廃止した。段階の表示だけ hud.js が出す
let cdN=4;const cdShow=t=>{const m=$('cd');m.textContent=t;m.classList.remove('p');void m.offsetWidth;m.classList.add('p')};
let autoS=.72,slowN=0,fastN=0;function applyQ(){R.scale=quality==='auto'?autoS:+quality;R.resize()}
function size(){const m=Math.min(devicePixelRatio||1,2),w=innerWidth*m,h=innerHeight*m,k=Math.min(1,Math.sqrt(2560*1440/(w*h)));cv.width=Math.max(320,w*k|0);cv.height=Math.max(180,h*k|0);const o=$('ov'),d=Math.min(devicePixelRatio||1,2);o.width=innerWidth*d;o.height=innerHeight*d;R?.resize()}addEventListener('resize',size);
// ---- 出来事 → 演出 ----
const GW=t=>{};function events(jet){const pan=p=>{const v=sub(p,cam.p),r=qrot(cam.q,[1,0,0]);return dot(norm(v),r)},vol=(p,g,rf=260)=>g/(1+dist(p,cam.p)/rf);const T=mode==='title'?.0:1;let pc=0;
 for(const e of sim.ev){switch(typeof e.t==='number'?'finish':e.t){
  case'piece':fx.piece(e,jet);if(pc++<2&&T)au.play(e.mesh===PM.panel||e.mesh===PM.blade?'metal':'rock',vol(e.p,.5),.8+Math.random()*.5,pan(e.p));break;
  case'blast':fx.explode(e.p,clamp(e.R/30,.5,1.35));if(T)au.play(e.R>30?'boom':'boomS',vol(e.p,1.15,420),1,pan(e.p));cam.sh=Math.max(cam.sh,clamp(1.5-dist(e.p,jet.p)/420,0,1.1));break;
  case'launch':if(T)au.play('launch',.55);fx.light(e.p,[2600,1500,700],60,.12);break;
  case'stage':HD.up(e.n); // 続けて点火の演出へ
  case'boost':vapor=1;if(T)au.play('ignite',.75);break; // 見た目の点火は surge.js が段階の変化で起こす
  case'stagedown':if(e.why!=='narrow')HD.down();break;
  case'release':surge.fire(.22+.30*e.c,true);cam.sh=Math.max(cam.sh,.2+e.c*.3);vapor=Math.max(vapor,.4+e.c*.6);if(T){au.play('release',.35+.5*e.c,.9+e.c*.25);}break;
  case'gate':if(T)au.tone('gate',e.c?.6:.4,e.c?1.122:1);fx.light(jet.p,[1200,3400,5200],90,.14);if(mode==='race')split(e.i,false);break;
  case'breach':fx.rings.push({p:mad(jet.p,jet.f,-6),f:jet.f,t:0,L:.4,r:46,a:1.1,anc:1,off:6,vo:-20});surge.fire(.42,true);cam.sh=Math.max(cam.sh,.45);vapor=Math.max(vapor,.7);if(T){au.tone('gate',.7,1.19+.15*e.n);au.play('release',.4,1.1)}break;
  case'cutexit':surge.fire(.85);cam.sh=Math.max(cam.sh,.7);vapor=1;if(T){au.play('release',.85,1.15);au.tone('gate',.6,1.5)}break;
  case'gatemiss':if(T)au.play('miss',.6);if(mode==='race')split(e.i,true);break;
  case'perfect':surge.fire(.6);vapor=1;break;
  case'go':cdShow('GO');surge.spool=1;surge.fire(1.0);au.tone('go',.7);break;
  case'hit':cam.sh=1;flash=Math.max(flash,.10);if(T)au.play('metal',.9,.6);break;
  case'scrape':G.scrape=e;cam.sh=Math.max(cam.sh,.45);if(T&&Math.random()<.12)au.play('metal',.4,.7);break;
  case'crash':fx.explode(e.p,1.5,mul(e.v,.12));cam.sh=1.6;if(T){au.play('crash',1);au.duck()}crashP=e.p;break;
  case'respawn':cut=true;prev=null;fx.tr={};surge.reset(0);flash=.35;break;
  case'finish':if(mode==='race'){surge.fire(1.5);slow=2.4;finale(jet);finish()}break}}sim.ev.length=0}
let crashP=[0,0,0];
// ゴールの門をくぐった瞬間: 門の輪に沿って光が走る
function finale(J){const g=L.gates[L.gates.length-1],r=norm(cross(J.f,[0,1,0]));for(let i=0;i<150;i++){const a=i/150*6.2832,d=add(mul(r,Math.cos(a)),[0,Math.sin(a),0]);fx.p(20,mad(g.p,d,g.r*.9),add(mul(J.f,40+Math.random()*120),mul(d,Math.random()*46-30)),.9+Math.random()*1.5,.12+Math.random()*.12,0,[1,1,1],60)}for(let i=0;i<8;i++){const a=i*.785;fx.light(add(g.p,add(mul(r,Math.cos(a)*g.r*.8),[0,Math.sin(a)*g.r*.8,0])),[9000,7000,4600],170,.9)}}
// 時計の下: ゲートごとの自己ベストとの差。輪を外したら、足された秒数を代わりに出す
function split(i,miss){const el=$('delta'),b=bestSp?.[i];if(miss){el.textContent=`+${V.miss.toFixed(2)} 輪の外`;el.style.color='#ff9a86'}else{if(b==null)return;const d=sim.splits[i]-b;el.textContent=(d>=0?'+':'−')+Math.abs(d).toFixed(2);el.style.color=d<=0?'#7dffb0':'#ff9a86'}el.classList.add('on');clearTimeout(split.t);split.t=setTimeout(()=>el.classList.remove('on'),1900)}
function finish(){const t=sim.final;if(Q.has('auto')){toRes(t,false);return}newBest=!best||t<best;const old=best;if(newBest){best=t;bestSp=sim.splits.slice();store.set('best',best);store.set('splits',bestSp.map(v=>+v.toFixed(3)));ghost=rec.map(r=>r.map(v=>+v.toFixed(3)));store.set('ghost',ghost)}toRes(t,newBest,old)}
function toRes(t,nb,old){mode='res';resT=0;const oc=$('ov');oc.getContext('2d').clearRect(0,0,oc.width,oc.height);cv.style.cursor='';au.tone('finish',.8);const md=MEDAL.find(m=>t<=m[0]),nx=[...MEDAL].reverse().find(m=>t>m[0]);const next=MEDAL.filter(m=>m[0]<t).pop();$('rh').textContent=nb?'自己ベスト更新':'ゴール';$('rt').textContent=fmt(t);$('rm').textContent=(md?md[1]:'記録')+(next?`　次の${next[1]}まで ${(t-next[0]).toFixed(2)}秒`:'　最高評価');
 const rows=[['最高速度',Math.round(sim.top*3.6).toLocaleString()+' km/h'],['最高の段階',STAGE[sim.topStage].n+(sim.topN>1?` ${sim.topN}回`:'')],['外したゲート',sim.miss+(sim.miss?`（+${sim.pen}秒）`:'')],['激突・接触',sim.crashes+'回・'+sim.scrapes+'回'],['壊した部品',sim.destroyed.toLocaleString()]];if(old)rows.unshift(['前回のベストとの差',(t-old>=0?'+':'−')+Math.abs(t-old).toFixed(2)+'秒']);$('rb').innerHTML=rows.map(r=>`<tr><td>${r[0]}</td><td class="num">${r[1]}</td></tr>`).join('');setTimeout(()=>{if(mode==='res'){$('hud').classList.remove('on');scr('res')}},1300)}
// ---- 1コマ ----
const JR=new JetRig();const G={jet:{p:[0,0,0],q:[0,0,0,1],f:[1,0,0],u:[0,1,0],vel:[0,0,0],v:0,vis:1},sim,boost:0,vapor:0};
const snap=()=>({p:sim.p.slice(),q:sim.quat()});
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000||.016);last=now;if(DEV&&window.__stop)return;if(document.hidden&&!DEV)return;if(DEV&&window.__fix)dt=window.__fix;const c0=performance.now();tick(dt);if(DEV)window.__cpu=lerp(window.__cpu||0,performance.now()-c0,.1);perf(now)}
let pfT=0,pfN=0,pfA=0;function perf(now){pfN++;if(now-pfT>1000){const f=pfN*1000/(now-pfT);pfA=f;pfT=now;pfN=0;if(DEV){$('fps').style.display='block';$('fps').textContent=`${f.toFixed(0)}fps ${R.rw}x${R.rh}→${R.ow}x${R.oh} tri ${(R.stats.tri/1e6).toFixed(2)}M ch ${R.stats.ch} s=${sim.s|0} v=${sim.v|0}`}
  if(quality==='auto'&&mode!=='load'&&!DEV){if(f<52){if(++slowN>=2&&autoS>.5){autoS=Math.max(.5,autoS-.1);applyQ();slowN=0}}else slowN=0}}}
function tick(dt){readInput(dt);const run=!paused;let sdt=run?dt:0;time+=sdt;
 if(slow>0){slow-=dt;sdt*=.35}if(mode==='res')sdt*=1-.985*smooth(1,2.3,resT);
 // 物理は固定刻み
 acc+=sdt;const H=1/120;if(!prev)prev=snap();while(acc>=H){acc-=H;prev=snap();const J=G.jet;if(mode==='title'||mode==='res'||Q.has('auto')){sim.auto(I,H,mode==='title'?.5:1);if(mode==='title'){if(sim.s>C.finish-900){toTitle();return}}}
  const was=sim.p;sim.step(H,I);J.f=qrot(sim.quat(),[0,0,-1]);J.p=sim.p;J.u=qrot(sim.quat(),[0,1,0]);events(J);
  if(mode==='race'&&sim.phase==='race'){recT-=H;if(recT<=0){recT+=.05;const q=sim.quat();rec.push([...sim.p,...q])}}if(!prev)prev=snap()}
 const a=acc/H,cur=snap(),J=G.jet,oldQ=J.q,oldP=J.p0||cur.p;J.pp=J.dp||cur.p;J.pq=J.q;J.p=mix3(prev.p,cur.p,a);J.q=qslerp(prev.q,cur.q,a);if(cut){J.pp=J.p;J.pq=J.q}J.dp=J.p;J.f=qrot(J.q,[0,0,-1]);J.u=qrot(J.q,[0,1,0]);J.vel=mul(sim.vd,sim.v);J.v=sim.v;const alive=sim.dead<=0;
 G.boost=clamp(surge.nf*.2+surge.flare*.4,0,1);vapor=damp(vapor,0,2.3,sdt);G.vapor=vapor*smooth(.0,.25,vapor);const s=sim.s;G.tunnel=s>L.T0&&s<L.T1;G.snow=s>C.bounds[18]&&s<C.bounds[26];sim._n=sim.skim>.2?sim.normal(sim.p):null;
 if(sim.phase==='count'){surge.spool=0}else surge.spool=damp(surge.spool,1,6,sdt);surge.update(mode==='res'?dt:sdt,sim,J,fx,alive,mode==='race');G.surge=surge;G.cam=cam;camera(dt,sdt,alive);
 // ---- 描画リスト ----
 R.begin(cam);if(cut){R.pc=cam.p;R.pcam=cam.p;R.pvp=null}
 G.hideJet=!alive;G.rig=surge.rig=JR;JR.step(sdt,sim,time);if(alive)JR.draw(R,J);
 if(mode==='race'&&showG&&ghost&&sim.phase!=='count'){const t=sim.t/.05,i=Math.floor(t);if(i>=0&&i<ghost.length-1){const g=ghost[i],h=ghost[i+1],k=t-i,p=mix3(g,h,k);if(dist(p,J.p)>14){const q=qslerp(g.slice(3),h.slice(3),k);R.batch('ghost',()=>R.inst(p,q,1,G.gp||p,G.gq||q,1,[1,1,1,1]));G.gp=p;G.gq=q}else G.gp=null}}
 drawProps(R,L,s,time,sdt,mode==='race'?sim.gate:0,fx.X.lm=fx.X.mis(sim.missiles),J.p[0]);
 fx.update(sdt,G);
 // 光源
 const Ls=fx.X.lights(J,alive);
 if(s>L.T0-900&&s<L.T1+200){const c0=Math.max(L.T0+16,s-60);for(let k=0;k<13&&Ls.length<46;k++){const u=Math.ceil((c0-L.T0)/48)*48+L.T0+k*48-16;if(u>L.T1)break;const w=Math.floor(u/1600)%1===0&&u%1600>800?[.62,.86,1]:[1,.86,.68];for(const e of[-1,1])Ls.push({p:place(C.main,u,e*28,21),r:88,c:mul(w,520)})}}
 const wh=flash;flash=damp(flash,0,7,dt);
 R.render({cam,time,dt:Math.max(sdt,1e-4),jet:{...J,vis:alive?1:0},boost:G.boost,g:sim.g,lights:Ls.slice(0,64),shutter:(.38+.045*surge.nf)*(sdt>0?(1/60)/Math.max(sdt,1/240):0),fxBoost:clamp(surge.nf*.13+surge.flare*.3,0,1),sg:surge.pack(cam,J,sim,cv.width/cv.height,fx.X.shk,shakeK),vol:fx.X.vb,dec:fx.X.db,expo:1,white:wh,cut});cut=false;
 au.update({v:sim.v,boost:G.boost,skim:sim.skim,g:sim.g,laser:!!sim.lz&&mode!=='title',on:alive&&!paused&&mode!=='load',title:mode==='title'||mode==='res',tunnel:G.tunnel,canyon:s>3500&&s<C.bounds[30],race:mode==='race'&&sim.phase==='race',pause:paused,dead:!alive});
 if(mode==='race')hud(dt);if(mode==='res')resT+=dt}
// ---- カメラ ----
function camera(dt,sdt,alive){if(DEV&&window.__cam){const c=window.__cam;cam.p=c.p;cam.q=qlook(norm(sub(c.t,c.p)));cam.fov=c.f||1.05;return}const J=G.jet,f=J.f,sp=sim.v,k=sat((sp-250)/400);const up=[0,1,0];cam.sh=damp(cam.sh,0,3.4,dt);if(mode==='res'&&surge.finish(cam,J,dt,sdt)){surge.shake(cam,time,sim,shakeK);return}
 if(mode==='title'||mode==='res'){shotT-=sdt;if(shotT<=0){shot++;shotT=5.5+Math.random()*2;cut=true;cam.o=null}const S=(mode==='res'?[0,3,4]:[0,1,2,3,4])[shot%(mode==='res'?3:5)];const r=norm(cross(f,up));let p,l,fov=.8;
  if(S===0){p=add(mad(J.p,f,17-shotT*1.2),add(mul(r,13),[0,1.5,0]));l=mad(J.p,f,2);fov=.72}else if(S===1){p=add(mad(J.p,f,-30),add(mul(r,-5),[0,9,0]));l=mad(J.p,f,46);fov=1.05}else if(S===2){if(!cam.o)cam.o=place(C.main,Math.min(C.L-10,sim.s+Math.max(380,sp*1.5)),16,14);p=cam.o;l=J.p;fov=clamp(26/dist(p,J.p)*2.4,.28,1.0)}else if(S===3){p=add(mad(J.p,f,-13),add(mul(r,-12),[0,3.4,0]));l=mad(J.p,f,9);fov=.86}else{p=add(mad(J.p,f,25),[0,3.2,0]);l=mad(J.p,f,-10);fov=.66}
  if(S!==2)for(let i=0;i<4&&F.density(p[0],p[1],p[2],F.column(p[0],p[2],sim.col))<2.5;i++)p=mix3(p,J.p,.35);p[1]=Math.max(p[1],1.5);const d=norm(sub(l,p));if(S===1&&!cut)cam.q=qslerp(cam.q,qlook(d,J.rl||0),1-Math.exp(-8*dt));else cam.q=qlook(d,0);cam.p=p;cam.fov=fov;return}
 if(!alive){const q=mad(crashP,cam.lf||f,-46);q[1]+=10;cam.p=mix3(cam.p,q,1-Math.exp(-4*dt));cam.q=qslerp(cam.q,qlook(norm(sub(crashP,cam.p))),1-Math.exp(-6*dt));surge.shake(cam,time,sim,shakeK);return}
 surge.chase(cam,J,sim,dt,cut);if(sim.phase==='count')surge.intro(cam,J,sim.cd);surge.shake(cam,time,sim,shakeK)}
// ---- 計器 ----
const secS=SEC.map(([n,b])=>[n,C.bounds[b]]);{const pb=$('pb');for(const[,b]of secS.slice(1)){const e=document.createElement('s');e.style.left=b/C.finish*100+'%';pb.append(e)}const g=document.createElement('em');g.id='pg';pb.append(g)}
let hudT=0,secN='';function hud(dt){
 if(sim.phase==='count'){const n=Math.ceil(sim.cd);if(n<cdN&&n>0&&n<=3){cdN=n;cdShow(n);au.tone('count',.6)}}
 HD.gauge(sim,dt);$('tv').textContent=fmt(sim.phase==='count'?0:sim.t+sim.pen);const pr=sim.s/C.finish;$('pb').firstElementChild.style.width=sat(pr)*100+'%';if(ghost&&showG){const i=Math.min(ghost.length-1,Math.floor(sim.t/.05)),g=ghost[i];if(g&&(hudT-=dt)<0){hudT=.2;let b=1e12,bi=0;const m=C.main;for(let j=0;j<m.N;j+=6){const q=(m.x[j]-g[0])**2+(m.z[j]-g[2])**2;if(q<b){b=q;bi=j}}$('pg').style.left=bi*8/C.finish*100+'%'}}$('pg').style.display=ghost&&showG?'':'none';
 let sn=secS[0][0];for(const[n,b]of secS)if(sim.s>=b-60)sn=n;if(sn!==secN){secN=sn;$('sec').textContent=sn}
 HD.draw(sim,G.jet,cam,sim.dead>0||paused||sim.phase==='done'?null:R.pvp,ms,$('ov'))}
// ---- 起動 ----
const pg=(v,t)=>{$('lb').style.width=(v*100).toFixed(0)+'%';if(t)$('lt').textContent=t};
(async()=>{try{size();const g=await initGPU(cv);window.__g=DEV?{warp:(q,v=430)=>{const a=at(C.main,q);Object.assign(sim,{phase:'race',s:q,p:[a.x,a.y,a.z],yaw:Math.atan2(-a.hz,a.hx),pitch:0,roll:0,yr:0,pr:0,vd:[a.hx,0,a.hz],v,dead:0,safe:q,invul:0,gate:L.gates.findIndex(g=>g.s>q+30)});cut=true;prev=null;fx.clear()},run:async(sec,ap=true)=>{window.__stop=true;for(let i=0;i<sec*60;i++){if(ap)Q.set('auto','1');else Q.delete('auto');tick(1/60);if(i%3===0)await R.g.d.queue.onSubmittedWorkDone()}await R.g.d.queue.onSubmittedWorkDone();return[sim.s|0,sim.v|0,sim.crashes]},still:async(s,l,h,ah=150,dl=0,dh=0,f)=>{window.__stop=true;__g.warp(s);sim.phase='done';$('hud').style.opacity=0;const p=place(C.main,s,l,h),t=place(C.main,s+ah,l+dl,h+dh);window.__cam={p,t,f};cut=true;for(let i=0;i<40;i++){tick(1e-4);if(i%3===0)await R.g.d.queue.onSubmittedWorkDone()}await R.g.d.queue.onSubmittedWorkDone();return F.density(...p,F.column(p[0],p[2],F.newCol()))},close:async(x,y,z,f=.7,tx=0,ty=0,tz=0)=>{window.__stop=true;const J=G.jet,r=norm(cross(J.f,J.u)),w=(a,b,c)=>add(add(mad(J.p,r,a),mul(J.u,b)),mul(J.f,c));window.__cam={p:w(x,y,z),t:w(tx,ty,tz),f};for(let i=0;i<30;i++){tick(1e-5);if(i%3===0)await R.g.d.queue.onSubmittedWorkDone()}await R.g.d.queue.onSubmittedWorkDone();window.__cam=null},fly:()=>{window.__cam=null;$('hud').style.opacity=1;sim.phase='race'},sim,G,cam,C,L,F,I,tick,get R(){return R},get fx(){return fx},startRace,toTitle,g,au,setMode:m=>mode=m,cutNow:()=>{cut=true;prev=null}}:null;R=new Renderer(g,F,L);R.scale=quality==='auto'?autoS:+quality;const t0=performance.now();const wp=buildWorld(F,v=>pg(.05+.85*v,'地形を生成しています'));pg(.02,'空と光を計算しています');await R.init(()=>{});const w=await wp;pg(.94,'世界を組み立てています');R.setWorld(w.chunks,w.trees,w.map,w.mw,w.mh,w.box);fx=new VFX(R);if(DEV)console.log('load ms',performance.now()-t0|0,'tris',R.tris|0,'trees',R.nT,'errors',g.errors.length);pg(1,'');toTitle();if(Q.has('race')||Q.has('auto'))startRace();last=performance.now();requestAnimationFrame(frame);setTimeout(()=>$('load').classList.add('off'),350)}catch(e){console.error(e);$('lt').textContent=e.message}})();
