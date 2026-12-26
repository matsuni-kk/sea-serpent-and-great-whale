// 音の出口と交通整理。母線、引かせ方、残響、同時発音の上限。音量は「母線の基準」と「一時的に引かせる分」を別の節に分け、引かせた分は必ず1へ戻る
import{clamp}from'./math.js';
const dB=v=>Math.pow(10,v/20);
export class Mix{
 constructor(c,bank,vol,fail){this.c=c;this.bank=bank;this.fail=fail;this.V=[];this.last=new Map();this.ducks=[];this.D={};this.B={};this.vac={};this.gr=1;const P=bank.plan,G=v=>{const g=c.createGain();g.gain.value=v;return g};this.max=P.rules.max_voices;
  this.sum=G(dB(P.buses.find(b=>b.id==='master')?.gain_db||0));this.out=G(vol);this.out.connect(c.destination);const cp=c.createDynamicsCompressor();cp.threshold.value=-6;cp.ratio.value=12;cp.attack.value=.003;cp.release.value=.15;cp.knee.value=4;const tr=G(.75),mx=this.sum;this.sum=G(1);{const h=c.createBiquadFilter();h.type='highshelf';h.frequency.value=5200;h.gain.value=3.5;mx.connect(h).connect(this.sum)}this.sum.connect(cp).connect(tr).connect(this.out); // 先読みの頭打ちが使えない時の代わり
  c.audioWorklet?.addModule(new URL('./sndlimit.js',import.meta.url)).then(()=>{const w=new AudioWorkletNode(c,'snd-limit',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});w.port.onmessage=e=>this.gr=e.data;this.lim_.disconnect();this.lim_.connect(w).connect(this.out)}).catch(e=>fail('limit',e));this.lim_=this.sum;this.sum=mx;
  for(const b of P.buses){if(b.id==='master')continue;const g=this.B[b.id]=G(dB(b.gain_db)),d=this.D[b.id]=G(1),v=this.vac[b.id]=G(1);g.connect(v).connect(d);d.connect(b.id==='gun'&&this.D.hero||this.sum)}const s=this.B.sub;s.channelCount=1;s.channelCountMode='explicit';
  this.R={};for(const k of['tunnel','valley'])this.R[k]=G(0);this.rev=G(1);const h=c.createBiquadFilter();h.type='highpass';h.frequency.value=170;this.rev.connect(h);this.rh=h}
 // 残響は用意ができてからつなぐ。機器の標本化周波数が48kHz以外でも、その周波数の器に写して使う。写すのも、つなぐのも小分けにする
 reverb(){if(this.rvOK)return;const B=this.bank;if(!B.raw.has('ir_tunnel')||!B.raw.has('ir_valley'))return;this.rvOK=true;B.job(this.room(['tunnel','valley']))}
 *room(K){const c=this.c;for(const k of K){const d=this.bank.raw.get('ir_'+k),q=c.sampleRate/d.sr,n=Math.floor(d.ch[0].length*q)-1,b=c.createBuffer(2,n,c.sampleRate);yield;for(let e=0;e<2;e++){const s=d.ch[e],o=b.getChannelData(e);for(let i=0;i<n;i+=24000){const m=Math.min(n,i+24000);if(q===1)o.set(s.subarray(i,m),i);else for(let j=i;j<m;j++){const x=j/q,y=x|0;o[j]=s[y]+(s[y+1]-s[y])*(x-y)}yield}}const v=c.createConvolver();v.buffer=b;yield;this.rh.connect(v).connect(this.R[k]).connect(this.sum);yield}}
 get now(){return this.c.currentTime}
 count(cue){let n=0;for(const v of this.V)if(v.cue===cue)n++;return n}
 kill(v,t=.02){const n=this.now;for(const x of v.n){try{x.g.gain.cancelScheduledValues(n);x.g.gain.setTargetAtTime(0,n,t/3);x.s.stop(n+t*2)}catch(e){this.fail('kill',e)}}this.V.splice(this.V.indexOf(v),1)}
 stopCue(cue,t=.03){for(const v of this.V.filter(v=>v.cue===cue))this.kill(v,t)}
 stopAll(t=.05){for(const v of this.V.slice())this.kill(v,t);if(t<.3)this.ducks.length=0}
 layers(){let n=0;for(const v of this.V)n+=v.n.length;return n}
 // 1つの出来事を鳴らす。o: g=dB, pan=-1〜1, d=距離m, rate, delay秒, skip=素材の頭を飛ばす秒
 fire(cue,o={}){const q=this.bank.Q.get(cue),c=this.c,t=this.now;if(!q||c.state!=='running')return null;for(let i=this.V.length-1;i>=0;i--)if(this.V[i].end<t)this.V.splice(i,1);
  if(q.cooldown_ms&&t-(this.last.get(cue)??-9)<q.cooldown_ms/1000)return null;
  if(this.count(cue)>=q.voice_limit){if(q.stealing==='reject_new')return null;this.kill(this.V.find(v=>v.cue===cue))}
  const d=o.d||0,far=d>260,L=q.layers.filter(l=>!(l.near&&far)&&!(l.far&&!far));
  while(this.layers()+L.length>this.max){let w=null;for(const v of this.V)if(!w||v.pr<w.pr||(v.pr===w.pr&&v.t<w.t))w=v;if(!w||w.pr>q.priority)return null;this.kill(w)}
  this.last.set(cue,t);const V={cue,pr:q.priority,t,end:t,n:[]},ct=q.pitch_cents||0,r0=(o.rate||1)*Math.pow(2,(Math.random()*2-1)*ct/1200),dl=(o.delay||0)+Math.min(.3,d/1400),at=1/(1+Math.pow(d/170,1.3)),fc=18000*Math.exp(-d/460),pan=clamp(o.pan||0,-1,1);
  for(const l of L){const b=this.bank.pick(l.set);if(!b)continue;const s=c.createBufferSource(),g=c.createGain(),r=r0*(l.rate||1),t0=t+Math.max(0,dl+l.at),sk=Math.min(o.skip||0,b.duration*.95);s.buffer=b;s.playbackRate.value=r;g.gain.value=dB(q.gain_db+l.g+(o.g||0)+(ct?(Math.random()*2-1)*.8:0))*at;s.connect(g);let e=g;if(l.lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=l.lp;f.Q.value=.5;g.connect(f);e=f}
   // 遅く回して大きな物に見せる時、明るい帯まで下がってこもる。下がった分だけ上を持ち上げ、輪郭を残す
   else if(r<.8&&l.layer!=='Sub'){const f=c.createBiquadFilter();f.type='highshelf';f.frequency.value=2600;f.gain.value=Math.min(11,-9*Math.log2(r));g.connect(f);e=f}
   if(l.layer==='Sub'){e.connect(this.B.sub)}else{if(d>60){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(350,fc);f.Q.value=.5;e.connect(f);e=f}if(pan||o.sweep){const p=c.createStereoPanner();p.pan.value=pan;if(o.sweep){p.pan.setValueAtTime(pan*.35,t0);p.pan.linearRampToValueAtTime(pan,t0+o.sweep);p.pan.linearRampToValueAtTime(pan*.7,t0+o.sweep*3)}e.connect(p);e=p}e.connect(this.B[q.bus]);const w=(q.reverb||0)*(1+Math.min(1,d/300));if(w>.02){const x=c.createGain();x.gain.value=w;e.connect(x);x.connect(this.rev)}}
   // 通り過ぎる物: 近づく間は高く、過ぎると低く
   if(o.sweep){s.playbackRate.setValueAtTime(r*1.16,t0);s.playbackRate.setValueAtTime(r*1.16,t0+o.sweep*.7);s.playbackRate.linearRampToValueAtTime(r*.82,t0+o.sweep*1.7)}
   s.start(t0,sk);V.n.push({s,g});V.end=Math.max(V.end,t0+(b.duration-sk)/(r*(o.sweep?.82:1)))}
  if(!V.n.length)return null;this.V.push(V);if(q.duck){this.ducks.push({t0:t+dl,...q.duck,db:q.duck.db*Math.min(1,at*1.4)});this.tick()}return V}
 // 引かせる量は毎回ゼロから計算する。足し引きしないので戻し忘れが起きない
 tick(){const t=this.now;this.ducks=this.ducks.filter(k=>t<k.t0+k.hold+k.rel);for(const b in this.D){let v=0;for(const k of this.ducks)if(k.on.includes(b)){const u=t+.02-k.t0;if(u>0)v=Math.min(v,k.db*(u<k.hold?1:Math.max(0,1-(u-k.hold)/k.rel)))}const g=dB(v),p=this.D[b];if(p.tg===undefined||Math.abs(p.tg-g)>.002||(g===1&&p.tg!==1)){p.gain.setTargetAtTime(g,t,g<(p.tg??1)?.008:.04);p.tg=g}}}
 // 溜め: 一瞬だけ吸い込まれ、点火の瞬間に全部戻る
 suck(t1,depth=.14){const t=this.now;for(const b of['music','craft','world','gun']){const p=this.vac[b]?.gain;if(!p)continue;p.cancelScheduledValues(t);p.setValueAtTime(1,t);p.linearRampToValueAtTime(b==='world'?.4:depth,Math.max(t+.004,t1-.012));p.setValueAtTime(b==='world'?.4:depth,t1);p.linearRampToValueAtTime(1,t1+.006)}}}
