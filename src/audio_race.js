// 音の窓口。main.js は start / ev / update / setVol だけを使う。
// 音はなくても遊べる。初期化・再生・設定保存のどこで失敗しても例外を外へ出さず、ゲームを止めない。
import{clamp,sub,dot,len,qrot,cross,norm}from'./math.js';import{STAGE}from'./stage.js';import{Bank}from'./sndbank.js';import{Mix}from'./sndmix.js';import{Music}from'./sndmusic.js';import{Craft}from'./sndcraft.js';import{Pass}from'./sndpass.js';import{Title}from'./sndtitle.js';import{PULL}from'./surge.js'; // 点火の見た目が光るまでの溜めの秒数。音の頭もここに合わせる
const MAT=['rock','rock','ice','metal','metal','metal','metal']; // 部品の番号(layout.jsのPM)→材質
export class Audio{
 constructor(){this.vol=.8;this.err={};this.nErr=0;this.cost={};for(const k of['open','start','build','ev','setVol','update','quiet','join']){const f=this[k];this[k]=(...a)=>{if(this.off)return;const t0=performance.now();try{return f.apply(this,a)}catch(e){this.fail(k,e)}finally{const d=performance.now()-t0,c=this.cost[k]||(this.cost[k]={max:0,over8:0});if(d>c.max)c.max=d;if(d>8)c.over8++}}}
  try{const v=parseFloat(localStorage.getItem('machline.vol'));if(v>=0&&v<=1)this.vol=v}catch{}
  this.clock=()=>performance.now()/1000;this.ti=new Title(this);this.zero();if(/[?&]dev\b/.test(globalThis.location?.search||''))globalThis.__snd=this;try{this.bank=new Bank((k,e)=>this.fail(k,e));this.bank.ready.then(()=>this.open())}catch(e){this.fail('bank',e)}
  // ブラウザは最初の操作まで音を出させない。どこを押しても始まるように自分でも待つ
  try{const E=['pointerup','mousedown','click','touchend','keydown'],f=()=>{this.start();if(this.c?.state==='running')for(const k of E)removeEventListener(k,f,true)};for(const k of E)addEventListener(k,f,{capture:true,passive:true})}catch{}}
 zero(){Object.assign(this,{sg:0,sp:0,rate:0,inh:0,scrT:-9,scrPan:0,lz:false,cdN:4,cd:9,wn:{},wnT:-9,pc:{},big:[],igT:-9,fst:0,ph:''})}
 // 同じ失敗は1回だけ知らせ、続くなら音だけを止める
 fail(k,e){if(!this.err[k]){this.err[k]=e?.message||String(e);console.warn('音の処理に失敗(ゲームは続行)',k,this.err[k])}if(++this.nErr>240&&!this.off){this.off=true;try{this.c?.suspend()?.catch?.(()=>{})}catch{}}}
 // 音の口は読み込み中に(鳴らさずに)開いて準備を済ませ、最初の操作では再開の合図だけを出す
 start(){this.open();if(this.c.state!=='running')this.c.resume()?.catch?.(e=>this.fail('resume',e));else this.join()}
 open(){if(this.c){this.build();return}try{this.c=new AudioContext({latencyHint:'interactive',sampleRate:48000})}catch{this.c=new AudioContext()}this.c.onstatechange=()=>this.join();this.build()}
 // 音が出せるようになった: いまの場面の途中から加わる
 join(){if(this.c?.state!=='running')return;this.build();if(!this.m||this.joined)return;this.joined=true;this.ti.join()}
 build(){if(this.m||!this.c||!this.bank?.LAYERS)return;const m=new Mix(this.c,this.bank,this.vol,(k,e)=>this.fail(k,e));this.mu=new Music(m,this.bank);this.cr=new Craft(m,this.bank);this.m=m;m.reverb()}
 setVol(v){this.vol=clamp(v,0,1);try{localStorage.setItem('machline.vol',this.vol)}catch{}if(this.m)this.m.out.gain.setTargetAtTime(this.vol,this.c.currentTime,.03)}
 // 以前の呼び出し口。いまは ev と update がすべて鳴らすので、残っていても何もしない
 play(){}tone(){}duck(){}
 quiet(){this.m?.stopAll();this.mu?.quiet();this.ps?.reset();this.zero()}
 loc(p){const c=this.cam;if(!p||!c)return{pan:0,d:0,up:0};const v=sub(p,c.p),d=len(v)||1,r=qrot(c.q,[1,0,0]),u=qrot(c.q,[0,1,0]);return{pan:clamp(dot(v,r)/d*1.05,-.95,.95),d,up:dot(v,u)/d}}
 at(cue,p,o={}){const l=this.loc(p);return this.m.fire(cue,{pan:l.pan,d:l.d,rate:(o.rate||1)*(1+l.up*.07),...o,...(o.rate?{rate:o.rate*(1+l.up*.07)}:{})})}
 // 段階が上がった: 0.08秒吸い込み、その終わりに点火と曲の頭をそろえる
 ignite(n,cue){const t=this.m.now,dl=PULL;this.igT=t+dl;if(t-this.inh>.6)this.m.fire('inhale',{skip:.5-dl});this.inh=-9;this.m.suck(t+dl);this.m.fire(cue||'ignite_'+clamp(n,1,5),{delay:dl});this.sg=n;this.mu.hit(this.ms(n),t+dl,this.sc);this.cr.build()}
 ms(n){return Math.max(n,this.min||0)}
 // 警告: 向きは左右の位置、上下は高さで知らせる。1回の危険につき多くて2回。同時なら 衝突>減速>壁
 warn(k,d,g=0){const m=this.m,t=m.now,R={pull:3,brake:2,wall:1}[k];if(!R||(t-this.wnT<.3&&R<=this.wnR))return;for(const o of['pull','brake','wall'])if(o!==k)m.stopCue('warn_'+o,.015);this.wnT=t;this.wnR=R;m.fire('warn_'+k,{pan:clamp(d[0]||0,-1,1)*.8,rate:1+.1*clamp(d[1]||0,-1,1),g})}
 // sim.ev をそのまま渡す。タイトルでは title_ で始まる物だけを渡す(S と cam はなくてよい)
 ev(L,S,cam){for(const e of L)if(e.t.startsWith('title_')){if(!this.c&&globalThis.navigator?.userActivation?.hasBeenActive)this.start();this.ti.ev(e)}if(!this.m||!S||this.c.state!=='running')return;this.cam=cam||this.cam;const m=this.m,t=m.now;for(const e of L)switch(e.t){
  case'warn':{const d=e.dir||[0,0];this.wn[e.kind]={t,n:1,d};this.warn(e.kind,d);break}
  case'warnend':delete this.wn[e.kind];break;
  case'go':this.m.stopCue('spool');this.fst=S.stage||0;this.igT=t+PULL;m.fire('inhale',{skip:.5-PULL});m.suck(t+PULL);m.fire('launch',{delay:PULL});this.mu.hit(this.ms(this.fst),t+PULL,'ocean','race',true);break;
  case'stage':this.ignite(e.n);break;
  case'stagedown':this.sg=e.n;if(S.dead<=0&&e.why!=='narrow')m.fire('stage_down');break; // 道の都合で下がった時は黙っている
  case'brake':m.fire('brake_on');break;
  case'perfect':m.fire('release',{delay:PULL,g:-3,rate:1.06});break;
  case'release':m.fire('release',{delay:PULL,g:-9+9*Math.sqrt(clamp(e.c,0,1)),rate:1.12-.2*e.c});break;
  case'gate':m.fire(e.c?'gate_center':'gate');break;case'gatemiss':m.fire('gate_miss');break;
  case'breach':m.fire('breach',{rate:1+.05*((e.n||1)-1)});break;case'cutexit':m.fire('breach',{g:2,rate:.92});m.fire('release',{g:1,delay:PULL});break;
  case'scrape':{const l=this.loc(e.p);this.scrPan=l.pan;if(t-this.scrT>.2)m.fire('scrape_on',{pan:l.pan,g:clamp((e.vn||0)/40,0,1)*6-4});this.scrT=t;break}
  case'hit':m.fire('hit');break;
  case'crash':m.stopCue('inhale');m.fire('crash');break;case'respawn':m.fire('respawn');break;
  case'launch':this.at('missile',e.p,{d:0,pan:this.loc(e.p).pan});break;
  case'blast':this.at(e.R>27?'blast_m':'blast_s',e.p,{rate:clamp(1.25-e.R/110,.85,1.15)});break;
  case'piece':{const k=MAT[e.mesh]||'metal',q=this.pc[k]||(this.pc[k]={n:0,t:-9});if(t-q.t>.2){q.n=0;q.t=t}q.n++;if(q.n<=2)this.at('break_'+k,e.p,{rate:1+Math.random()*.2-.1});else if(q.n===4)this.at('debris_'+k,e.p);break}
  case'clear':{const o=e.o,n=o.n||0;if(n<40)break;this.big=this.big.filter(x=>t-x<1);this.big.push(t);this.at(n>=80||this.big.length>1?'blast_xl':'blast_l',[o.x,o.y,o.z]);break}
  case'finish':m.stopCue('inhale');m.fire('finish');this.mu.finale();this.finT=t;break}}
 // S: main.jsが渡す画面側の状態。sim: 飛行の中身。sec: 区間の境のs
 update(S,sim,cam,sec){if(!this.c)return;if(!this.m){this.build();if(!this.m)return}const m=this.m,t=m.now,dt=clamp(t-(this.pt??t),0,.1);this.pt=t;this.cam=cam;m.reverb();if(this.c.state!=='running')return;
  if(!this.ps||this.ps.sim!==sim)this.ps=new Pass(sim);
  const race=S.mode==='race',cnt=race&&sim.phase==='count',run=race&&sim.phase==='race',dead=sim.dead>0;
  const ph=S.mode+(cnt?'c':''),again=cnt&&sim.cd>this.cd+.5;this.cd=cnt?sim.cd:9;if(this.ph!==ph||again){if(cnt||S.mode==='title'){if(cnt?this.ti.gone:this.ti.mute||this.ti.idle)this.zero();else{this.ti.off();this.quiet()}this.cd=cnt?sim.cd:9;if(cnt)m.fire('spool')}this.ph=ph}
  const ti=this.ti;if(run&&ti.ph)ti.off();ti.step();if(run&&!dead)for(const k in this.wn){const w=this.wn[k];if(w.n<2&&t-w.t>.6){w.n++;this.warn(k,w.d,-3)}}else this.wn={}
  if(cnt){const n=Math.ceil(sim.cd);if(n<this.cdN&&n>0&&n<=3){this.cdN=n;m.fire('count')}}
  // 段階。飛行側がまだ公開していない間は速度から補う
  let g=sim.stage,P=sim.stageP;if(g===undefined&&S.stage!==undefined){const k=S.stage;if(run&&!dead){if(k>this.sg)this.ignite(k);else if(k<this.sg)m.fire('stage_down')}this.sg=g=k;P=0}else if(g===undefined){if(!run||dead)this.sg=0;let k=this.sg;while(k<5&&sim.v>STAGE[k+1].v-25)k++;while(k>0&&sim.v<STAGE[k].v-75)k--;if(run&&!dead&&k!==this.sg){if(k>this.sg&&t-this.igT>.7)this.ignite(this.sg+1);else if(k<this.sg){this.sg=k;m.fire('stage_down')}}g=this.sg;P=clamp((sim.v-STAGE[g].v+40)/((STAGE[Math.min(5,g+1)].v-STAGE[g].v)||100),0,.99)}else this.sg=g;
  // 上がるまで0.35秒を切ったら、曲の高い音が引いて空気を吸い込む
  if(dt>0){const r=(P-this.sp)/dt;this.rate+=((r>0&&r<4?r:0)-this.rate)*Math.min(1,dt*9)}this.sp=P;const eta=run&&!dead&&g<5&&P>.55&&this.rate>.05?(1-P)/this.rate:9,tame=eta<.35?Math.min(1,(1-eta/.35)*1.25):0;if(eta<.3&&t-this.inh>1.2&&t-this.igT>.7){this.inh=t;m.fire('inhale',{skip:Math.max(0,.5-eta-PULL)})}
  // 区間は、次の小節を待つ平均の時間だけ先を見る
  const s=sim.s+(run?sim.v*.8:0);let i=0;const K=['ocean','canyon','tunnel','snow','rift','city'];sec.forEach((b,k)=>{if(k<6&&s>=b)i=k});this.sc=race?K[i]:'ocean';const fin=race&&s>=sec[6];this.min=fin?4:i===5?3:i===4?2:0;
  const after=S.mode==='res'&&t-(this.finT??-99)<Math.max(5.2,(this.mu.fin?.s.buffer.duration||0)-1.5);
  if(!after)this.mu.update({sc:this.sc,next:race&&i<5?K[i+1]:i?null:'canyon',st:this.ms(g),mode:race?(cnt?'bed':'race'):S.mode==='res'?'bed':'title',level:ti.mute?0:S.pause?.4:dead?.55:cnt?.6:race?(fin?1.3:1):S.mode==='res'?.4:.6,dim:S.pause?380:dead?320:cnt?800+2400*clamp(1-sim.cd/3,0,1):race?0:S.mode==='res'?800:2600,tame});
  const f=sim.fwd(),rt=norm(cross(f,[0,1,0])),lz=race&&!!sim.lz&&!dead,hl=lz&&sim.lz.hit?this.loc(sim.lz.b):null;
  if(lz!==this.lz){this.lz=lz;m.fire(lz?'beam_start':'beam_end')}
  const nm=S.n||null,br=sim.braking??sim.hiG;
  this.cr.update({v:sim.v,stage:g,on:S.on&&!(cnt&&sim.cd>2.9),quiet:race?(cnt?.4:sim.phase==='done'?.3:1):ti.mute?0:.3,braking:!!br&&race,charge:sim.charge||0,skim:race?sim.skim||0:0,side:nm?-Math.sign(dot(nm,rt))*Math.min(1,Math.abs(dot(nm,rt))*1.4):0,g:sim.g||1,laser:lz,hit:!!hl,hitD:hl?.d||0,hitPan:hl?.pan||0,tunnel:S.tunnel,scrape:t-this.scrT<.12,scrPan:this.scrPan});
  if(run&&S.on)for(const q of this.ps.scan(dt,rt))m.fire(q.big?'pass_large':'pass_small',{pan:q.over?0:q.side*.95,sweep:q.big?.16:.12,g:-q.d*.13+(sim.v-400)*.008,rate:1+q.up*.12+(q.big?0:.05)});
  const R=(p,v)=>{if(p.v!==v){p.v=v;p.gain.setTargetAtTime(v,t,.12)}};R(m.R.tunnel,S.tunnel?.55:0);R(m.R.valley,S.tunnel?0:S.canyon?.5:.22);m.tick()}
}
