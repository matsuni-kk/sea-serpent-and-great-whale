// 素材の置き場。assets/snd/ に実音があればそれを、なければ仮の合成音を使う。実音が読めない時も合成音へ落ちる
const DIR=new URL('../assets/snd/',import.meta.url);
export class Bank{
 constructor(fail){this.fail=fail;this.raw=new Map();this.buf=new Map();this.zip=new Map();this.sets=new Map();this.bag=new Map();this.src={};this.plan=null;this.jobs=[];this.max=0;this.late=0;this.ready=this.load().catch(e=>fail('plan',e))}
 async load(){const P=this.plan=await(await fetch(new URL('plan.json',DIR))).json(),se=[],mu=[],files=[];P.assets=P.assets.filter(a=>a.kind!=='music');P.cues=P.cues.filter(c=>!c.id.startsWith('bgm_'));this.A=new Map(P.assets.map(a=>[a.id,a]));this.Q=new Map(P.cues.map(c=>[c.id,c]));
  // 飛び始めてすぐ使う音から順に取りに行く。題名用の音は最後
  const rk=a=>/^(gun|imp|jet|igs|thr_[234]|bms|bmm|tub|msn)/.test(a.id)?0:/^(bm|hul|stl|roa|mec|stp|igl|xpl_(sub|far)|wind|ign_sub)/.test(a.id)?1:/^t[ft]l_(?!hover)/.test(a.id)?3:2;P.assets.sort((a,b)=>rk(a)-rk(b));
  for(const a of P.assets){if(a.kind!=='music'){(this.sets.get(a.set)||this.sets.set(a.set,[]).get(a.set)).push(a.id)}if(a.path)files.push(this.file(a))}
  this.onplan?.(P);const {LAYERS,sceneIds}=await import('./sndscore.js');this.LAYERS=LAYERS;
  for(const a of P.assets)if(!a.path&&(a.kind!=='music'||a.id==='bgm_finish'))(a.kind==='music'?mu:se).push(a.id);
  // 3つの濃さがそろっている区間だけ実音の曲を使い、欠けた区間は合成の層で鳴らす
  this.fileScene=new Set();const sc=[...new Set(P.assets.filter(a=>/_t0$/.test(a.id)).map(a=>a.id.slice(4,-3)))];for(const s of sc)if([0,1,2].every(t=>this.A.get(`bgm_${s}_t${t}`)?.path))this.fileScene.add(s);else for(const id of sceneIds(s))if(!mu.includes(id))mu.push(id);
  se.push('ir_tunnel','ir_valley');se.sort((a,b)=>/^t[ft]l_/.test(b)-/^t[ft]l_/.test(a)); // 読み込み中から使う音を先に
  this.work('se',se);this.work('mu',mu);
  const bad=(await Promise.all(files)).filter(Boolean);if(bad.length){const m=bad.filter(a=>a.kind==='music'),more=[];for(const a of m){const s=a.id.slice(4,-3);if(a.id==='bgm_finish')more.push(a.id);else if(this.fileScene.delete(s))more.push(...sceneIds(s))}this.work('fix',[...bad.filter(a=>a.kind!=='music').map(a=>a.id),...new Set(more)])}}
 work(k,ids){if(!ids.length)return;const w=new Worker(new URL('./audio.worker.js',import.meta.url),{type:'module'});w.onerror=e=>{this.fail('worker_'+k,e);w.terminate()};w.onmessage=({data:d})=>{if(d.done)w.terminate();else if(d.err)this.fail('synth_'+d.id,Error(d.err));else{this.raw.set(d.id,d);this.src[d.id]='合成';if(!/^(syn|ir)_/.test(d.id))this.open(d.id)}};w.postMessage({ids})}
 async file(a){try{const r=await fetch(new URL(a.path,DIR));if(!r.ok)throw Error(a.path+' '+r.status);const b=await r.arrayBuffer();if(a.kind==='music'&&a.id!=='bgm_finish')this.zip.set(a.id,b);else this.buf.set(a.id,await this.decode(b));this.src[a.id]='実音';return null}catch(e){this.fail('file_'+a.id,e);return a}}
 decode(b){return new OfflineAudioContext(2,1,48000).decodeAudioData(b)}
 // 画面を止めないための分割。波形の展開や残響の用意は細切れの仕事にして、1回2.5ミリ秒までずつ、合間に進める
 job(g){this.jobs.push(g);if(!this.tm&&!this.manual)this.tm=setTimeout(()=>this.pump(),4)}
 pump(ms=2.5){this.tm=0;const t0=performance.now();let t=t0,u;while(this.jobs.length){const g=this.jobs[0];let d=true;try{d=g.next().done}catch(e){this.fail('prepare',e)}if(d)this.jobs.shift();u=performance.now();if(u-t>this.max)this.max=u-t;t=u;if(t-t0>ms)break}if(t-t0>8)this.late++;if(this.jobs.length&&!this.manual)this.tm=setTimeout(()=>this.pump(),12)}
 // id の波形を、鳴らせる器へ少しずつ写す
 open(id){if(this.buf.has(id)||this.op?.has(id))return;(this.op||(this.op=new Set())).add(id);this.job(this.copy(id))}
 *copy(id){try{const d=this.raw.get(id);if(!d||this.buf.has(id))return;const n=d.ch[0].length,b=new AudioBuffer({length:n,numberOfChannels:d.ch.length,sampleRate:d.sr}),S=48000,x=new Float32Array(S);yield;for(let k=0;k<d.ch.length;k++){const c=d.ch[k];for(let i=0;i<n;i+=S){const m=Math.min(S,n-i);if(c instanceof Int16Array){for(let j=0;j<m;j++)x[j]=c[i+j]/32767;b.copyToChannel(x.subarray(0,m),k,i)}else b.copyToChannel(c.subarray(i,i+m),k,i);yield}}this.buf.set(id,b);if(!/^syn_/.test(id))this.raw.delete(id)}finally{this.op.delete(id)}}
 get(id){return this.buf.get(id)||null}
 has(id){return this.buf.has(id)}
 // 変種を一巡使い切るまで同じ物を出さず、境目でも続けない
 pick(set){const V=(this.sets.get(set)||[]).filter(id=>this.has(id));if(V.length<2)return V[0]&&this.get(V[0]);let q=this.bag.get(set)||[];q=q.filter(v=>V.includes(v));if(!q.length){q=V.slice();for(let i=q.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[q[i],q[j]]=[q[j],q[i]]}if(q.at(-1)===this.last?.[set])q.unshift(q.pop())}const id=q.pop();this.bag.set(set,q);(this.last||(this.last={}))[set]=id;return this.get(id)}
 // 曲: 実音の圧縮データは鳴らす区間の分だけ広げ、終わった区間は手放す
 music(id){const b=this.get(id);if(b)return b;if(this.raw.has(id)){this.open(id);return null}const z=this.zip.get(id);if(z&&!this.dec?.has(id)){(this.dec||(this.dec=new Set())).add(id);this.decode(z.slice(0)).then(b=>this.buf.set(id,b)).catch(e=>this.fail('decode_'+id,e)).finally(()=>this.dec.delete(id))}return null}
 free(keep){for(const id of this.buf.keys())if((/^syn_/.test(id)||/_t\d$/.test(id))&&!keep.has(id))this.buf.delete(id)}}
