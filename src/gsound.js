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
 // 二連の砲: 左右が交互に撃つ。左は少し低く、右は少し高い。撃ち始めの1発を重くし、続く間は強さを揺らす
 zap(lv=0,sd=1,o={}){if(!this.m||this.mute||!this.lim('zap',.045))return;const t=this.m.now,first=t-(this.zt??-9)>.32;this.zt=t;this.f('gun'+clamp(lv|0,0,2),null,{pan:sd*.36,rate:(sd>0?1.035:.965)*(first?.94:1)*(o.rate||1),g:(first?2.5:-1.3+Math.random()*2)+(o.g||0)})}
 // ボスの声。生き物は咆哮、石像は低くした咆哮と岩、機械は板の軋みと駆動音
 voice(p,o={}){const k=this.kind??=/[?&]stage=(\w+)/.exec(globalThis.location?.search||'')?.[1]||'sea',q={near:.12,...o};if(k==='sea'||k==='volcano')this.f('roar',p,q);else if(k==='desert'){this.f('roar',p,{...q,rate:(q.rate||1)*.60});this.f('break_rock',p,{...q,rate:.5,g:2})}else this.f('machine',p,q)}
 // やり直しや場面の切り替えでは、鳴っている音をぶつ切りにせず、余韻を残して引かせる
 quiet(t=.9){this.m?.stopAll(t)}
 // 戦いの出来事 → 音
 ev(e,f){const r=()=>.94+Math.random()*.12;if(this.look?.sound?.(e,this,f))return;switch(e.t){
  case'piece':if(this.lim('pc',.07)){this.f('break_metal',e.p,{rate:r()*1.1,g:-2,near:.3});if(this.lim('pd',.35))this.f('debris_metal',e.p,{rate:r(),g:0,near:.3})}break;
  case'burst':if(this.lim('bu',.12))this.f('blast_m',e.p,{rate:r()*1.05,g:2,near:.3});break;
  case'crash':this.f('crash',null,{rate:1.15,g:0});this.f('blast_l',null,{rate:1.05,g:2});break;
  case'ramwall':this.f('blast_xl',e.p,{near:.2,g:2});this.f('debris_metal',e.p,{rate:.8,g:5,near:.2});break;
  case'guard':this.f('break_metal',e.p,{rate:.6,g:3,near:.2});break;case'gbreak':this.f('break_metal',e.p,{rate:.9,g:6,near:.2});this.f('blast_m',e.p,{rate:1.1,g:2,near:.3});break;
  case'rage':this.voice(e.p);this.f('stomp',e.p,{near:.15,rate:.9,g:-3});break;
  case'rocks':this.f('debris_rock',null,{rate:.7,g:5});this.f('warn_wall',null,{rate:.85,g:0});break;
  case'chase':if(this.lim('ch',.4))this.f('blast_s',e.p,{rate:1.6,g:-7});break;
  case'allyin':this.f('warn_pull',null,{rate:1.3,g:3});this.f('pass_large',null,{rate:1.2,g:1,delay:.35});break;
  case'allyjoin':this.f('gate_center',null,{rate:1.25,g:5});this.f('respawn',null,{rate:1.25,g:3,delay:.12});break;
  case'allydown':this.f('blast_m',e.p,{rate:.9,near:.3});break;
  case'chain':this.f('gate',null,{rate:1.1+.06*Math.min(8,e.n/10),g:0});break;
  case'laser':if(e.g===1){this.zap(2,.01,{rate:.80,g:3});this.f('release',null,{rate:.8,g:-5})}else if(e.g===2){this.zap(2,e.sd,{rate:.66,g:4});this.f('blast_s',null,{rate:1.5,g:-10})}else this.zap(e.lv,e.sd);break;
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
  case'ram':this.m?.stopCue('spool');this.voice(e.p,{rate:1.12});this.f('warn_wall',null,{rate:.8,g:-2});break;
  case'loop':this.f('pass_large',null,{rate:1.15,g:3});break;
  case'lzon':this.m?.stopCue('spool');this.f('beam_charge');this.m?.suck(this.m.now+.28,.12);break;
  case'lzfire':this.f('beam_fire');break;
  case'lzoff':this.f('beam_cool');break;
  case'squad':if(e.m==='tail')this.f('warn_pull',null,{rate:1.1,g:3});if(e.m==='heavy'){this.f('pass_large',null,{rate:.6,g:6});this.f('warn_wall',null,{rate:.7,g:0})}break;
  case'wipe':this.f('gate',null,{rate:.9,g:0});break;
  case'tink':if(this.lim('tink',.07))this.f('impact',e.p,{rate:1.6,g:-7});break;
  case'hit':if(e.big||this.lim('hit',.055)){this.f('impact',e.p,{rate:r()*(e.boss?.82:1.08),g:e.big?3:e.boss?-1:-3,near:.35});if(e.big)this.f(e.boss?'break_metal':'blast_s',e.p,{rate:r()*1.05,g:-1})}break;
  case'kill':{const k=e.k,dl=this.feel?HUSK[k]||0:0;if(k==='bullet'){this.f('break_ice',e.p,{rate:1.3,g:1});break}const big=k==='brow'||k==='throat'||k==='oya',mid=k==='sac'||k==='plate';if(dl)this.f('break_metal',e.p,{rate:r()*1.6,g:-5});this.f(big?'blast_xl':mid?'blast_l':k==='ray'?'blast_s':'blast_m',e.p,{rate:r(),delay:dl});this.f(k==='kurage'?'break_ice':k==='yago'||mid?'break_rock':'break_metal',e.p,{rate:r()});if(k!=='ray')this.f(k==='yago'?'debris_rock':'debris_metal',e.p);break}
  case'mass':this.f('blast_l',e.p,{rate:1.12-.02*e.n,g:1+e.n*.2,near:.2});if(e.n>=8)this.f('crash',null,{rate:1.2,g:-5});break;
  case'volley':if(e.n>=4)this.f(e.n>=8?'gate_center':'gate',null,{rate:1+.04*Math.min(12,e.n),g:2});break;
  case'shoot':this.f('warn_pull',e.p,{rate:.82,g:-6,near:.12});break;
  case'dmg':this.f('hit',null,{pan:(Math.random()-.5)*.5,g:1});break;
  case'boss':this.f('stomp',e.p,{near:.15,rate:.84,g:1});/* 海蛇は口を開く時に 'bellow' が来るので、ここでは吠えない */if(e.k!=='serpent')this.voice(e.p,{delay:.35,rate:.94,g:1});break;
  case'bellow':this.voice(e.p,{rate:e.k?1.04:.94,g:e.k?0:1});break;
  case'open':this.f('spool',e.p,{near:.1,g:4,rate:.9});this.f('warn_brake',null,{g:-1});break;
  case'stun':this.m?.stopCue('spool');this.f('blast_l',e.p,{near:.3});this.f('gate_center',null,{g:2,rate:.9});break;
  case'beam':this.m?.stopCue('spool');this.f('launch',null,{rate:.8,g:2});this.f('beam_start',null,{g:6,rate:.7});break;
  case'breach':this.f('breach',e.p,{rate:.7,g:5,near:.3});this.f('blast_l',e.p,{rate:.6,near:.3});break;
  case'blow':this.f(e.k>1.4?'blast_l':'blast_m',e.p,{rate:r()*.92,near:.35});break;
  case'bossdie':/* 亀裂の一撃→全部が引く→大爆発と断末魔 */this.f('break_metal',e.p,{near:.12,rate:.7,g:6});this.m?.suck(this.m.now+.26,.06);this.f('blast_xl',e.p,{near:.12,delay:.25});this.voice(e.p,{delay:.62,rate:.80,g:-1});break;
  case'dead':this.quiet(.12);this.f('crash',null);break;case'clear':this.f('finish',null);break;case'flee':this.f('pass_large',null,{rate:.6,g:5});break}}
 update(S,cam){this.cam=cam;if(!this.c)return;this.open();if(!this.m)return;const m=this.m;m.reverb();if(this.c.state!=='running')return;try{this.cr.update(S);/* 噴射の段が上がった瞬間に点火の音 */{const n=m.now;if(!S.on)this.so=n;else if(n-(this.so??=n)>.3&&S.stage>this.sg)this.f(S.stage>=4||S.stage-this.sg>1?'boost_big':'boost_on');this.sg=S.stage}const R=(p,v)=>{if(p.v!==v){p.v=v;p.gain.setTargetAtTime(v,m.now,.12)}};R(m.R.tunnel,S.tunnel?.50:0);R(m.R.valley,S.tunnel?0:S.canyon?.34:.11);m.tick()}catch(e){this.fail('update',e)}}
}
