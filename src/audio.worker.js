// 実音がまだない素材を、仮の合成音で埋める。{ids:[...]} を受け取り、1つずつ返す
import{synth}from'./sndsyn.js';import{synthMusic}from'./sndscore.js';
onmessage=e=>{for(const id of e.data.ids){try{const mus=/^(syn|bgm)_/.test(id),r=mus?synthMusic(id):synth(id);if(!r)throw Error('合成の手順がない');
  // 曲は量が多いので16ビットで渡し、鳴らす区間だけ展開する
  const ch=mus?r.ch.map(c=>{const o=new Int16Array(c.length);for(let i=0;i<o.length;i++)o[i]=Math.max(-32767,Math.min(32767,Math.round(c[i]*32767)));return o}):r.ch;postMessage({id,sr:r.sr,ch,loop:r.loop},ch.map(c=>c.buffer))}catch(x){postMessage({id,err:x?.message||String(x)})}}postMessage({done:1})};
