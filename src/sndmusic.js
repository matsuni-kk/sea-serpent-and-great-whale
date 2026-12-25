// 曲の進行。区間の切り替えは小節の頭、段階が上がる瞬間は、その瞬間を小節の頭に合わせ直す
import{layerId}from'./sndscore.js';
const dB=v=>Math.pow(10,v/20);
export class Music{
 constructor(m,bank){this.m=m;this.c=m.c;this.bank=bank;const P=bank.plan;this.BAR=P.tempo.bar_s;this.M=P.music;this.lp=this.c.createBiquadFilter();this.lp.type='lowpass';this.lp.Q.value=.5;this.lp.frequency.value=900;this.lp.connect(m.B.music);this.lv=this.c.createGain();this.lv.gain.value=0;this.br=this.c.createBiquadFilter();this.br.type='highshelf';this.br.frequency.value=1500;this.br.gain.value=0;this.lv.connect(this.lp);this.br.connect(this.lv);this.deck=null;this.pend=null;this.st=0;this.hold=0;this.SY=Object.fromEntries(this.M.synth_layers.map(l=>[l.id,l.gain_db_by_stage]));this.TT={pad:5,arp:0,lead:2,bass:null}}
 // 区間の層と、段階ごとの音量
 defs(sc){if(this.bank.fileScene.has(sc)){const q=this.bank.Q.get('bgm_'+sc);return q.variants.map((id,t)=>({id,g:q.tier_of_stage.map((k,i)=>k===t?q.tier_lift_db[i]:null),title:t?null:0,file:this.bank.A.get(id)}))}
  const o=[];for(const l of this.bank.LAYERS){const id=layerId(sc,l),e=o.find(x=>x.id===id),g=this.SY[l];if(e)e.g=e.g.map((v,i)=>v??g[i]);else o.push({id,g:g.slice(),title:this.TT[l]??null})}return o}
 ids(sc){return this.defs(sc).map(d=>d.id)}
 ready(sc){return this.ids(sc).every(id=>this.bank.buf.has(id))}
 // 次の区間を1回に1層ずつ用意する(描画を止めない)
 fetch(sc){for(const id of this.ids(sc))if(!this.bank.buf.has(id)){this.bank.music(id);return}}
 gain(d,st){const v=this.mode==='title'?d.title:this.mode==='bed'?(d.g[0]===null?null:d.g[0]):d.g[st];return v===null||v===undefined?0:dB(v)}
 start(sc,t,bar,xf=.02){const D={sc,t0:t,bar,n:[]},c=this.c;for(const d of this.defs(sc)){const b=this.bank.buf.get(d.id);if(!b)continue;const s=c.createBufferSource(),g=c.createGain(),e=c.createGain(),lo=d.file?.loop_s?.[0]||0,len=d.file?.loop_s?d.file.loop_s[1]-lo:b.duration;s.buffer=b;s.loop=true;s.loopStart=lo;s.loopEnd=lo+len;g.gain.value=this.gain(d,this.st);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(1,t+xf);s.connect(g).connect(e).connect(d.file||/^syn_dr/.test(d.id)?this.lv:this.br);s.start(t,lo+(bar*this.BAR)%len);D.n.push({s,g,e,d,v:g.gain.value})}return D}
 stop(D,t,xf=.03){if(!D)return;for(const n of D.n){n.e.gain.cancelScheduledValues(t);n.e.gain.setValueAtTime(1,t);n.e.gain.linearRampToValueAtTime(0,t+xf);n.s.stop(t+xf+.01)}}
 cancel(){if(!this.pend)return;for(const n of this.pend.D.n){try{n.e.gain.cancelScheduledValues(0);n.e.gain.value=0;n.s.stop()}catch{}}for(const n of this.deck?.n||[]){n.e.gain.cancelScheduledValues(this.c.currentTime);n.e.gain.setValueAtTime(1,this.c.currentTime);try{n.s.stop(1e9)}catch{}}this.pend=null}
 bar(t){const D=this.deck;return D.bar+(t-D.t0)/this.BAR}
 to(sc,t){if(this.pend?.D.sc===sc)return;if(!this.ready(sc))return;const D0=this.deck;if(!D0){this.deck=this.start(sc,t+.03,0,.4);return}if(D0.sc===sc&&!this.pend)return;this.cancel();const b=this.bar(t),w=D0.t0+(Math.ceil(b+.03)-D0.bar)*this.BAR,D=this.start(sc,w,0);this.stop(D0,w,.05);this.pend={D,w}}
 // 点火の瞬間 t を、次の小節の頭にする。top なら曲の頭から
 hit(st,t,sc,mode='race',top=false){const now=this.c.currentTime;this.st=st;this.mode=mode;const want=sc&&this.ready(sc)?sc:this.pend?.D.sc||this.deck?.sc;if(!want||!this.ready(want))return;const same=this.deck?.sc===want&&!this.pend,b=same&&!top?Math.ceil(this.bar(t)-.25):0;this.cancel();this.stop(this.deck,t);this.deck=this.start(want,t,b,.004);const p=this.lp.frequency;p.cancelScheduledValues(now);p.setValueAtTime(this.fq||18000,now);p.linearRampToValueAtTime(260,Math.max(now+.004,t-.01));p.setValueAtTime(18000,t);this.fq=18000;this.hold=t+.05}
 level(v,t){this.lv.gain.cancelScheduledValues(t);this.lv.gain.setValueAtTime(v,t);this.lvv=v}
 finale(){const t=this.c.currentTime,b=this.bank.music('bgm_finish');this.cancel();this.stop(this.deck,t,.06);this.deck=null;if(b){const s=this.c.createBufferSource(),f=this.bank.A.get('bgm_finish');s.buffer=b;const g=this.c.createGain();g.gain.value=dB(this.finDb||1);s.connect(g).connect(this.m.B.music);s.start(t);this.fin={s,g,t}}}
 quiet(){const t=this.c.currentTime;this.cancel();this.stop(this.deck,t,.12);this.deck=null;if(this.fin){this.fin.g.gain.setTargetAtTime(0,t,.05);try{this.fin.s.stop(t+.4)}catch{}this.fin=null}}
 // o: sc=今いる区間, next, st=段階, mode, tame=溜めの深さ0〜1, dim=こもらせる理由
 update(o){const t=this.c.currentTime;this.mode=o.mode;this.st=o.st;if(this.pend&&t>=this.pend.w){this.deck=this.pend.D;this.pend=null}const keep=new Set([...(this.deck?this.ids(this.deck.sc):[]),...(this.pend?this.ids(this.pend.D.sc):[]),...this.ids(o.sc),...(o.next?this.ids(o.next):[])]);
  if(!this.ready(o.sc))this.fetch(o.sc);else{if(this.deck?.sc!==o.sc||this.pend)this.to(o.sc,t);if(o.next&&!this.ready(o.next))this.fetch(o.next)}if(++this.k%240===0)this.bank.free(keep);this.k=this.k||0;
  for(const D of[this.deck,this.pend?.D])if(D)for(const n of D.n){const v=this.gain(n.d,this.st);if(Math.abs(v-n.v)>.001){n.g.gain.setTargetAtTime(v,t,.05);n.v=v}}
  const br=3+1.4*this.st;if(br!==this.brv){this.br.gain.setTargetAtTime(br,t,.04);this.brv=br} // 仮の曲の太鼓以外。段階が上がるほど上を開く
  const lv=o.level;if(lv!==this.lvv){this.lv.gain.setTargetAtTime(lv,t,o.slow||.12);this.lvv=lv}
  if(t>=this.hold){const f=Math.min(o.dim||18000,18000*Math.pow(260/18000,o.tame||0));if(Math.abs(f/(this.fq||1)-1)>.02){this.lp.frequency.setTargetAtTime(f,t,o.tame?.02:.07);this.fq=f}}}}
