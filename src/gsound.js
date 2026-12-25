// 音の窓口。曲は鳴らさず、効果音だけ。失敗してもゲームは止めない
import{HUSK}from'./feel.js';import{clamp,sub,dot,len,qrot}from'./math.js';import{Bank}from'./sndbank.js';import{Mix}from'./sndmix.js';import{Craft}from'./sndcraft.js';
export class GSound{
 constructor(){this.vol=.8;this.n=0;try{const v=parseFloat(localStorage.getItem('serpwhale.vol'));if(v>=0&&v<=1)this.vol=v}catch{}this.bank=new Bank((k,e)=>this.fail(k,e));this.bank.ready.then(()=>this.open());const f=()=>this.start();for(const k of['pointerup','mousedown','keydown','click'])addEventListener(k,f,{capture:true,passive:true});this.lk=0;this.L_={};this.zi=0}
 fail(k,e){if(this.n++<5)console.warn('音の処理に失敗(ゲームは続行)',k,e?.message||e)}
 open(){if(!this.c)try{this.c=new AudioContext({latencyHint:'interactive',sampleRate:48000})}catch{this.c=new AudioContext()}if(!this.m&&this.bank.LAYERS){this.m=new Mix(this.c,this.bank,this.vol,(k,e)=>this.fail(k,e));this.cr=new Craft(this.m,this.bank);this.m.reverb()}}
 start(){try{this.open();if(this.c.state!=='running')this.c.resume()?.catch?.(e=>this.fail('resume',e))}catch(e){this.fail('start',e)}}
 setVol(v){this.vol=clamp(v,0,1);try{localStorage.setItem('serpwhale.vol',this.vol)}catch{}if(this.m)this.m.out.gain.setTargetAtTime(this.vol,this.c.currentTime,.03)}
 f(cue,p,o={}){if(!this.m||this.mute)return;try{let pan=0,d=0;if(p&&this.cam){const v=sub(p,this.cam.p);d=len(v)||1;pan=clamp(dot(v,qrot(this.cam.q,[1,0,0]))/d*1.1,-.95,.95);d*=o.near??.55}this.m.fire(cue,{pan,d,...o})}catch(e){this.fail(cue,e)}}
 lim(k,t){const n=performance.now()/1000;if(n-(this.L_[k]||0)<t)return false;this.L_[k]=n;return true}
 // 連射の音: 鋭い立ち上がり・下がる光の芯・短い低音の3層をその場で作る。毎回少し変える
 zap(lv=0,sd=1){const m=this.m;if(!m||this.mute||this.c.state!=='running'||!this.lim('zap',.045))return;try{const c=this.c;if(!this.Z){const R=c.sampleRate;this.Z=[0,1,2].map(l=>[0,1,2,3].map(v=>{const n=R*.17|0,b=c.createBuffer(1,n,R),d=b.getChannelData(0),k=1+.05*(v-1.5);let p=0,q=0,lp=0;for(let i=0;i<n;i++){const t=i/R,f=(260+(2500-300*l)*Math.exp(-t*34))*k;p+=f/R;q+=(70+150*Math.exp(-t*40))/R;const w=Math.sin(6.2832*p+(1.4+.5*l)*Math.sin(6.2832*p*1.5)*Math.exp(-t*20)),ns=Math.random()*2-1;lp+=(ns-lp)*.45;d[i]=Math.tanh(1.7*(w*.55*Math.exp(-t*24)+Math.sin(6.2832*q)*.7*Math.exp(-t*30)+(ns-lp)*.55*Math.exp(-t*190)+lp*.20*Math.exp(-t*38)))*Math.min(1,i/24)*Math.min(1,(n-i)/400)*.6}return b}))}
  const s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner(),f=c.createBiquadFilter();s.buffer=this.Z[lv][this.zi=(this.zi+1)%4];s.playbackRate.value=.97+Math.random()*.06;g.gain.value=.30;p.pan.value=sd*.22;f.type='lowpass';f.frequency.value=7600;s.connect(f).connect(g).connect(p).connect(m.sum);s.start()}catch(e){this.fail('zap',e)}}
 quiet(){this.m?.stopAll()}
 // 戦いの出来事 → 音
 ev(e,f){const r=()=>.94+Math.random()*.12;if(this.look?.sound?.(e,this,f))return;switch(e.t){
  case'piece':if(this.lim('pc',.07)){this.f('break_metal',e.p,{rate:r()*1.1,g:-2,near:.3});if(this.lim('pd',.35))this.f('debris_metal',e.p,{rate:r(),g:0,near:.3})}break;
  case'burst':if(this.lim('bu',.12))this.f('blast_m',e.p,{rate:r()*1.05,g:2,near:.3});break;
  case'crash':this.f('crash',null,{rate:1.15,g:0});this.f('blast_l',null,{rate:1.05,g:2});break;
  case'ramwall':this.f('blast_xl',e.p,{near:.2,g:2});this.f('debris_metal',e.p,{rate:.8,g:5,near:.2});break;
  case'guard':this.f('break_metal',e.p,{rate:.6,g:3,near:.2});break;case'gbreak':this.f('break_metal',e.p,{rate:.9,g:6,near:.2});this.f('blast_m',e.p,{rate:1.1,g:2,near:.3});break;
  case'rage':this.f('breach',e.p,{rate:.5,near:.15,g:5});this.f('warn_wall',null,{rate:.7,g:3});break;
  case'rocks':this.f('debris_rock',null,{rate:.7,g:5});this.f('warn_wall',null,{rate:.85,g:0});break;
  case'chase':if(this.lim('ch',.4))this.f('blast_s',e.p,{rate:1.6,g:-7});break;
  case'allyin':this.f('warn_pull',null,{rate:1.3,g:3});this.f('pass_large',null,{rate:1.2,g:1,delay:.35});break;
  case'allyjoin':this.f('gate_center',null,{rate:1.25,g:5});this.f('respawn',null,{rate:1.25,g:3,delay:.12});break;
  case'allydown':this.f('blast_m',e.p,{rate:.9,near:.3});break;
  case'chain':this.f('gate',null,{rate:1.1+.06*Math.min(8,e.n/10),g:0});break;
  case'laser':if(e.g===1){this.f('blast_s',null,{rate:1.7,g:-5});this.f('break_metal',null,{rate:2.2,g:-9})}else if(e.g===2){this.f('launch',null,{rate:1.9,g:-6});this.zap(e.lv,e.sd)}else this.zap(e.lv,e.sd);break;
  case'charged':this.f('gate_center',null,{rate:1.35,g:-6});break;
  case'lock':this.f('title_hover',null,{rate:1.25+.09*Math.min(11,e.n),g:7});if(e.full)this.f('gate',null,{rate:1.9,g:-3,delay:.05});break;
  case'empty':this.f('title_hover',null,{rate:.7,g:4});break;
  case'cshot':this.f('missile',null,{rate:.86,g:2});this.f('release',null,{rate:1.2,g:-5});break;
  case'cblast':this.f('blast_l',e.p,{rate:r()*1.05,near:.3});break;
  case'roll':this.f('pass_small',null,{pan:e.sd*.4,rate:1.25,g:3});break;
  case'deflect':this.f('break_metal',e.p,{rate:1.7,g:2,near:.2});this.f('gate',null,{rate:1.7,g:-4});break;
  case'tempo':if(e.ok)this.f('respawn',null,{rate:.8,g:-3});break;
  case'graze':this.f('pass_small',e.p,{rate:1.7,g:-6,near:.2});break;
  case'ring':this.f(e.n>1?'gate_center':'gate',null,{rate:e.n>1?1.0:1.18,g:2});if(e.sh)this.f('respawn',null,{rate:1.3,delay:.12});break;
  case'item':this.f('gate_center',null,{rate:e.k==='B'?.9:1.12,g:4});this.f('respawn',null,{rate:1.15,delay:.10,g:3});break;
  case'bfull':this.f('spool',null,{rate:1.4,g:-2});this.f('gate_center',null,{rate:.75,g:1,delay:.1});break;
  case'salvo':this.f('release',null,{rate:.8,g:1});if(e.n>=4)this.f('launch',null,{rate:1.35,g:-4,delay:.12});break;
  case'mshot':this.f('release',null,{pan:e.sd*.5,rate:1.5+.05*(e.i%4),g:-3});break;
  case'mign':this.f('missile',e.p,{rate:.90+.045*((e.id*3)%6),g:4,near:.3});break;
  case'mhit':{const z=e.z>25;this.f(z?'blast_l':'blast_m',e.p,{rate:r()*(z?1:1.12),near:.28,g:z?2:0});if(this.lim('mh',.09))this.f('debris_metal',e.p,{rate:r(),g:-2,near:.35});break}
  case'clutch':this.f('gate_center',null,{rate:1.5,g:5});this.f('inhale',null,{rate:2,g:2});this.f('respawn',null,{rate:1.4,delay:.16,g:1});break;
  case'aim':this.f('warn_brake',null,{rate:e.md==='sweep'?.8:1.1,g:3});break;
  case'clash':this.f('blast_l',null,{rate:.8,g:2});this.f('beam_impact',null,{rate:.7,g:7});break;
  case'clwin':this.f('blast_xl',e.p,{near:.12,g:3});this.f('launch',null,{rate:.7,g:4});this.f('gate_center',null,{rate:1.1,g:3,delay:.25});break;
  case'cllose':this.f('beam_end',null,{rate:.6,g:5});this.f('warn_wall',null,{rate:1.1,g:3});break;
  case'ram':this.m?.stopCue('spool');this.f('breach',e.p,{rate:.55,near:.15,g:5});this.f('warn_wall',null,{rate:.8,g:3});break;
  case'loop':this.f('pass_large',null,{rate:1.15,g:3});break;
  case'lzon':this.m?.stopCue('spool');this.f('inhale',null,{rate:1.5,g:4});break;
  case'lzfire':this.f('launch',null,{rate:.75,g:3});this.f('beam_start',null,{rate:.8,g:6});this.f('blast_l',null,{rate:.7,g:-2});break;
  case'lzoff':this.f('beam_end',null,{rate:.85,g:3});break;
  case'squad':if(e.m==='tail')this.f('warn_pull',null,{rate:1.1,g:3});if(e.m==='heavy'){this.f('pass_large',null,{rate:.6,g:6});this.f('warn_wall',null,{rate:.7,g:0})}break;
  case'wipe':this.f('gate',null,{rate:.9,g:0});break;
  case'tink':if(this.lim('tink',.07))this.f('break_metal',e.p,{rate:2.1,g:-12});break;
  case'hit':if(e.big||this.lim('hit',.055)){this.f(e.boss?'break_metal':'break_rock',e.p,{rate:r()*(e.boss?1.0:1.35),g:e.big?3:-4});if(e.big)this.f('blast_s',e.p,{rate:r()*1.1,g:-2})}break;
  case'kill':{const k=e.k,dl=this.feel?HUSK[k]||0:0;if(k==='bullet'){this.f('break_ice',e.p,{rate:1.3,g:1});break}const big=k==='brow'||k==='throat'||k==='oya',mid=k==='sac'||k==='plate';if(dl)this.f('break_metal',e.p,{rate:r()*1.6,g:-5});this.f(big?'blast_xl':mid?'blast_l':k==='ray'?'blast_s':'blast_m',e.p,{rate:r(),delay:dl});this.f(k==='kurage'?'break_ice':k==='yago'||mid?'break_rock':'break_metal',e.p,{rate:r()});if(k!=='ray')this.f(k==='yago'?'debris_rock':'debris_metal',e.p);break}
  case'mass':this.f('blast_l',e.p,{rate:1.12-.02*e.n,g:1+e.n*.2,near:.2});if(e.n>=8)this.f('crash',null,{rate:1.2,g:-5});break;
  case'volley':if(e.n>=4)this.f(e.n>=8?'gate_center':'gate',null,{rate:1+.04*Math.min(12,e.n),g:2});break;
  case'shoot':this.f('warn_pull',e.p,{rate:.82,g:-6,near:.12});break;
  case'dmg':this.f('hit',null,{g:3});this.f('blast_m',null,{g:-2});break;
  case'boss':this.f('breach',e.p,{rate:.62,g:4});this.f('crash',null,{rate:.55,g:-5,delay:.3});break;
  case'open':this.f('spool',e.p,{near:.1,g:4,rate:.9});this.f('warn_brake',null,{g:-1});break;
  case'stun':this.m?.stopCue('spool');this.f('blast_l',e.p,{near:.3});this.f('gate_center',null,{g:2,rate:.9});break;
  case'beam':this.m?.stopCue('spool');this.f('launch',null,{rate:.8,g:2});this.f('beam_start',null,{g:6,rate:.7});break;
  case'breach':this.f('breach',e.p,{rate:.7,g:5,near:.3});this.f('blast_l',e.p,{rate:.6,near:.3});break;
  case'blow':this.f(e.k>1.4?'blast_l':'blast_m',e.p,{rate:r()*.92,near:.35});break;
  case'bossdie':this.f('blast_xl',e.p,{near:.15});this.f('crash',null,{rate:.7,g:-3,delay:.12});this.m?.suck(this.m.now+.28,.10);break;
  case'dead':this.quiet();this.f('crash',null);break;case'clear':this.f('finish',null);break;case'flee':this.f('pass_large',null,{rate:.6,g:5});break}}
 update(S,cam){this.cam=cam;if(!this.c)return;this.open();if(!this.m)return;const m=this.m;m.reverb();if(this.c.state!=='running')return;try{this.cr.update(S);const R=(p,v)=>{if(p.v!==v){p.v=v;p.gain.setTargetAtTime(v,m.now,.12)}};R(m.R.tunnel,S.tunnel?.55:0);R(m.R.valley,S.tunnel?0:S.canyon?.5:.24);m.tick()}catch(e){this.fail('update',e)}}
}
