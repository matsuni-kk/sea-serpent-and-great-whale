// 地下の音。曲は鳴らさない。結晶=澄んだ高い音が鉱脈をたどって上がる / 割れ=硬い割れ音と岩穴の跳ね返り / 土竜=掘る場所から左右と遠近つきで聞こえ続ける / 場所=水・風・機械
// 主役の音は syn.js でこの面専用に合成した物。できあがるまで(出撃前に終わる)と、作れない環境では共通の素材が代わりに鳴る
import{dist,add,mul,sat,lerp,qrot,dot,sub,len,clamp}from'../../math.js';
const SB={},LB={};let WR=null,SN=0,STILL=0;const dB=v=>Math.pow(10,v/20);
// 音作りを始める。できた物から使う
function cook(au){if(WR||typeof Worker==='undefined'||!au?.c||!au.m?.B)return;WR=1;const c=au.c;document.addEventListener('visibilitychange',()=>{if(document.hidden)hush(au)});try{const w=new Worker(new URL('./syn.worker.js',import.meta.url),{type:'module'});w.onerror=()=>w.terminate();w.onmessage=e=>{if(!e.data){w.terminate();return}const[t,k,x]=e.data,b=c.createBuffer(1,x.length,48000);b.copyToChannel(x,0);if(t==='S'){(SB[k]||=[]).push(b);return}const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),q=c.createStereoPanner();s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=900;g.gain.value=0;s.connect(f).connect(g).connect(q).connect(au.m.B.world||au.m.sum);s.start();LB[k]={s,f,g,q}}}catch{}}
// 1回の音。遠いほど小さく・遅く・こもって届き、左右は見えている向きに合う。鳴らせなければ false
function one(au,k,p,{g=0,rate=1,near=.5,delay=0,lp=18000}={}){if(!SB[k]||au.mute||au.c.state!=='running'||SN>18)return false;const c=au.c;let d=0,pan=0;if(p&&au.cam){const v=sub(p,au.cam.p);d=len(v)||1;pan=clamp(dot(v,qrot(au.cam.q,[1,0,0]))/d*1.1,-.9,.9);d*=near}
 const s=c.createBufferSource(),a=c.createGain(),f=c.createBiquadFilter(),q=c.createStereoPanner();s.buffer=SB[k][R()*SB[k].length|0];s.playbackRate.value=rate;a.gain.value=dB(g)/(1+Math.pow(d/190,1.25));f.type='lowpass';f.frequency.value=Math.max(420,Math.min(lp,18000*Math.exp(-d/420)));q.pan.value=pan;s.connect(f).connect(a).connect(q).connect(au.m.B.world||au.m.sum);SN++;s.onended=()=>{SN--};s.start(c.currentTime+delay+Math.min(.5,d/900));return true}
// 鳴り続ける音の大きさ・こもり・速さ・左右を動かす
const flow=(au,k,v,lp,rate,p)=>{const o=LB[k];if(!o)return false;const t=au.c.currentTime,m=au.mute?0:1;let d=0,pan=0;if(p&&au.cam){const w=sub(p,au.cam.p);d=len(w)||1;pan=clamp(dot(w,qrot(au.cam.q,[1,0,0]))/d*1.15,-.92,.92);v/=1+Math.pow(d/210,1.6);lp=Math.max(260,lp*Math.exp(-d/520))}o.g.gain.setTargetAtTime(v*m,t,.07);o.f.frequency.setTargetAtTime(lp,t,.08);o.q.pan.setTargetAtTime(pan,t,.06);if(rate)o.s.playbackRate.setTargetAtTime(rate,t,.09);return true};
const hush=(au,...K)=>{for(const k of K.length?K:Object.keys(LB))LB[k]?.g.gain.setTargetAtTime(0,au.c.currentTime,.12)};
const LT=[],late=(ms,...a)=>LT.push([performance.now()+ms,a]); // 岩穴の跳ね返り(同じ音は続けて出せないので、後から鳴らす)
const R=Math.random,r=(a=.05)=>1-a+R()*a*2,NOTE=[1.5,1.688,1.89,2.25,2.53,3.0];
export function sound(e,au){const f=(...a)=>au.f(...a);switch(e.t){
 // 灯る: 奥へ走るほど1音ずつ上がる
 case'cryl':if(e.first&&au.lim('cryl',.05)){const k=NOTE[Math.min(5,Math.max(0,4-(e.hop??4))+(e.q.g%2))];if(one(au,'chime',e.p,{rate:k*.667,g:-1,near:.35}))return true;f('gate_center',e.p,{rate:k,g:-5,near:.35});f('title_hover',e.p,{rate:k*.9,g:1,near:.35,delay:.02})}return true;
 case'cryo':if(au.lim('cryo',.2)&&!one(au,'chime',e.p,{rate:.5,g:-7,near:.5,lp:1400}))f('title_hover',e.p,{rate:.62,g:0,near:.5});return true;
 // 共鳴: 0.35秒で高く張りつめる
 case'cryh':if(one(au,'hum',e.p,{rate:1.12*r(.02),g:1,near:.4}))return true;f('spool',e.p,{rate:2.3,g:-1,near:.4});f('inhale',e.p,{rate:1.5,g:1,near:.4});f('title_hover',e.p,{rate:2.1,g:4,near:.4});return true;
 case'cryb':if(one(au,'shat',e.p,{rate:r(.07),g:7,near:.32})){f('blast_s',e.p,{rate:1.1*r(),g:-2,near:.4});return true}f('break_ice',e.p,{rate:r()*.78,g:6,near:.32});f('blast_s',e.p,{rate:1.25*r(),g:0,near:.4});f('debris_ice',e.p,{rate:r()*1.1,g:3,near:.35});f('gate_center',e.p,{rate:.75,g:1,near:.35});late(210,'break_ice',e.p,{rate:.62,g:-5,near:.9});late(430,'break_ice',e.p,{rate:.55,g:-10,near:1.2});return true;
 case'lance':if(au.lim('lance',.05)){if(one(au,'lance',e.q||e.p,{rate:r(.08),g:3,near:.35}))return true;f('beam_start',e.p,{rate:1.7*r(),g:-1,near:.35});f('pass_small',e.q||e.p,{rate:1.6,g:3,near:.35,delay:.05})}return true;
 case'bite':f('release',e.p,{rate:1.9,g:3,near:.5});f('pass_small',e.p,{rate:1.9,g:3,near:.4});return true;
 case'wake':f('warn_pull',e.p,{rate:1.5,g:4,near:.45});f('scrape_on',e.p,{rate:1.7,g:0,near:.4});return true;
 case'daze':if(au.lim('daze',.15))f('scrape_on',e.p,{rate:2.1,g:-4,near:.45});return true;
 case'leap':f('pass_small',e.p,{rate:.75,g:5,near:.4});f('break_rock',e.p,{rate:1.5,g:-1,near:.4});return true;
 // 道中の3種: 出る音と壊れる音を1つずつ、弾かれた音は短く
 case'sp_drop':if(au.lim('spd',.10)){f('scrape_on',e.p,{rate:2.6*r(),g:0,near:.45});f('pass_small',e.p,{rate:2.2*r(),g:0,near:.45})}return true;
 case'sp_aim':f('warn_pull',e.p,{rate:1.9,g:3,near:.45});return true;
 case'sp_cut':f('release',e.p,{rate:2.4*r(),g:4,near:.35});return true;
 case'sp_down':if(au.lim('spk',.06))f('break_ice',e.p,{rate:1.5*r(.1),g:-2,near:.4});return true;
 case'bt_tink':if(au.lim('btt',.09))f('break_metal',e.p,{rate:2.3*r(.1),g:-3,near:.4});return true;
 case'bt_open':f('release',e.p,{rate:.8,g:5,near:.35});f('break_rock',e.p,{rate:1.25,g:1,near:.4});return true;
 case'bt_down':if(!one(au,'rock',e.p,{rate:.8*r(),g:6,near:.3}))f('break_rock',e.p,{rate:.7,g:5,near:.3});late(620,'debris_rock',e.p,{rate:.8,g:3,near:.4});return true;
 case'lz_show':if(!one(au,'chime',e.p,{rate:.62,g:3,near:.35}))f('title_hover',e.p,{rate:.8,g:3,near:.35});f('scrape_on',e.p,{rate:1.4,g:2,near:.4});return true;
 case'lz_eat':if(!one(au,'hum',e.p,{rate:.7,g:2,near:.4}))f('inhale',e.p,{rate:1.1,g:3,near:.4});return true;
 case'lz_down':if(!one(au,'shat',e.p,{rate:1.3*r(),g:4,near:.32}))f('break_ice',e.p,{rate:1.1,g:4,near:.32});return true;
 case'digs':if(one(au,'rock',e.p,{rate:.72*r(),g:4,near:.4})){f('blast_s',e.p,{rate:.6,g:-1,near:.45});return true}f('debris_rock',e.p,{rate:.55,g:5,near:.4});f('blast_s',e.p,{rate:.6,g:-1,near:.45});return true;
 case'peel':if(one(au,'rock',e.p,{rate:r(.08),g:4,near:.35}))return true;f('break_rock',e.p,{rate:.9*r(),g:4,near:.35});f('debris_rock',e.p,{rate:1.0,g:2,near:.35});return true;
 case'hot':f('warn_wall',e.p,{rate:1.15,g:4,near:.4});f('scrape_on',e.p,{rate:.8,g:4,near:.35});return true;
 case'burst2':if(one(au,'burst',e.p,{rate:r(.05),g:8,near:.3})){f('blast_m',e.p,{rate:.75,g:-1,near:.3});return true}f('breach',e.p,{rate:.7,g:4,near:.3});f('debris_rock',e.p,{rate:.8,g:5,near:.3});f('blast_m',e.p,{rate:.75,g:0,near:.3});f('break_metal',e.p,{rate:.55,g:2,near:.3,delay:.08});return true;
 case'under':if(one(au,'burst',e.p,{rate:.74*r(.04),g:6,near:.3}))return true;f('breach',e.p,{rate:.45,g:3,near:.3});f('debris_rock',e.p,{rate:.5,g:5,near:.3});return true;
 case'ram':f('pass_large',e.p,{rate:.55,g:7,near:.3});f('blast_m',e.p,{rate:.6,g:2,near:.35});return false;
 case'fall':case'propfall':if(one(au,'burst',null,{rate:.62*r(.04),g:5,lp:2600}))f('debris_rock',null,{rate:.6,g:1,delay:.12});else{f('breach',null,{rate:.5,g:4});f('debris_rock',null,{rate:.7,g:6});f('blast_l',null,{rate:.7,g:-1,delay:.06})}if(e.t==='fall')f('warn_wall',null,{rate:.8,g:2});return true}
 return false}
// 毎コマ: 場所と機械が出し続ける音。どれも短い音を、間をずらして置く
export function amb(cx,WK){const{f,au,time:t}=cx;if(!au)return;cook(au);const ON=au.c?.state==='running';if(!(cx.dt>0)){if(++STILL===14&&ON)hush(au);return}/* 一時停止(時間が止まり続ける)では鳴り続ける音も消す */STILL=0;if(f.phase==='over'||f.phase==='clear'){if(ON)hush(au);return}const X=f.X,c=cx.cam.p,L=WK?.W,F=(...a)=>au.f(...a),now=performance.now(),near=(p,d)=>dist(p,c)<d;
 while(LT.length&&LT[0][0]<now)F(...LT.shift()[1]);
 if(X){const dg=X.act==='dig'||X.act==='back';
  if(dg&&X.mk){// 掘る音: いる場所から聞こえる。顔を出す直前ほど速く高い
   const k=X.hot||0;if(ON&&LB.bore){hush(au,'spin');flow(au,'bore',2.3+1.5*k,2600+3200*k,lerp(.80,1.28,k),X.mk);if(au.lim('udg3',lerp(.8,.34,k)))one(au,'rock',X.mk,{rate:r(.12)*.8,g:-2+4*k,near:.42})}else{if(au.lim('udg1',lerp(.24,.11,k)))F('break_rock',X.mk,{rate:lerp(.46,.80,k)*r(.08),g:3+3*k,near:.42});if(au.lim('udg2',lerp(.34,.17,k)))F('scrape_on',X.mk,{rate:lerp(.42,.75,k)*r(.06),g:3+2*k,near:.42});if(au.lim('udg3',.9))F('debris_rock',X.mk,{rate:.55*r(.1),g:3,near:.45})}}
  else if(ON&&LB.spin){const sp=X.spn||0;hush(au,'bore');if(X.fall)hush(au,'spin');else flow(au,'spin',(.35+.95*sat(sp/40))*(X.act==='ram'?1.8:1),1500+90*sp,clamp(.35+sp/34,.35,1.75),X.p);const op=X.jaw>.42&&!X.fall;if(op&&!X.sj&&au.lim('umaw',.8))one(au,'maw',X.p,{rate:r(.05),g:5,near:.35});X.sj=op}
  else if(!X.fall){const sp=X.spn||0;if(au.lim('uspn',Math.max(.10,2.2/Math.max(4,sp))))F('scrape_on',X.p,{rate:.55+.012*sp,g:-7+sat(sp/30)*5,near:.35})}
  if(X.charge>0&&au.lim('uchg',.26)){F('inhale',X.p,{rate:.7+1.1*X.charge,g:-2+8*X.charge,near:.35});F('title_hover',X.p,{rate:.5+1.4*X.charge,g:3*X.charge,near:.35})}}
 else if(ON)hush(au,'bore','spin');
 if(!L)return;const s=f.mode==='rail'?f.s:1e5,G=f.g_;
 // 晶洞の手前で、壁の向こうを並んで掘る土竜 / 迫ってくる崩落(近いほど太く) / 滝 / 穴を抜ける風
 if(ON&&LB.crumble){if(G?.fr!=null)flow(au,'crumble',.55+1.9*sat(1-(G.fd||300)/260),900+3600*sat(1-(G.fd||300)/220),1);else if(s>15860&&s<18460)flow(au,'crumble',.16,420,.8);else hush(au,'crumble');
  let w=null,wd=420;for(const q of WK.N.falls){const d=dist([q[0],q[1]+20,q[2]],c);if(d<wd){wd=d;w=q}}if(w)flow(au,'fall',.9*sat((420-wd)/160),4200,1,[w[0],w[1]+12,w[2]]);else hush(au,'fall');
  flow(au,'wind',X?.16:s<2300?.30:s<6200?.14:s<9500?.10:s<11400?.34:.16,s<2300?900:560,s>9500&&s<11400?1.2:1)}
 if(!LB.fall)for(const w of WK.N.falls)if(near([w[0],w[1]+20,w[2]],330)&&au.lim('ufal'+w[3],.62))F('missile',[w[0],w[1]+12,w[2]],{rate:.34*r(.1),g:-8,near:.7});
 if((s>2300&&s<9500||s>18460&&s<2e4)&&au.lim('udrp',.55+R()*.8)){const p=add(c,[R()*160-80,-10,R()*160-80]);if(!one(au,'drip',p,{rate:r(.18),g:-9-R()*7,near:.8}))F('title_hover',p,{rate:2.4+R()*1.5,g:-1-R()*7,near:.9})}
 if(s>15860&&s<18460&&au.lim('ucrk',.5+R()*.9)){const p=add(c,add(mul(qrot(cx.cam.q,[0,0,-1]),40+R()*120),[0,30,0]));if(!one(au,'rock',p,{rate:.6+R()*.5,g:-5-R()*6,near:.8}))F(R()<.6?'break_rock':'debris_rock',p,{rate:.5+R()*.5,g:-4-R()*5,near:.8})}
 if(L.exc&&s<1e5&&near(L.exc.p,560)&&au.lim('uexc',.30)){F('scrape_on',L.exc.p,{rate:.36*r(.08),g:2,near:.7});F('break_rock',L.exc.p,{rate:.42*r(.1),g:-1,near:.75})}
 if(s>9500&&s<11400&&au.lim('ulft',.45))F('break_metal',f.P(s+150,-5,-60),{rate:.40*r(.06),g:-8,near:.8})}
