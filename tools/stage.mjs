// 検査道具の共通の読み込み。面は環境変数で選ぶ: STAGE=ship node tools/try.mjs …(省くと海)
import fs from'fs';import{world}from'../src/stages/index.js';
export const SID=process.env.STAGE||'sea',ST=await world(SID),DIR=new URL(SID==='sea'?'../assets/':`../src/stages/${SID}/`,import.meta.url),out=n=>new URL(n,DIR),J=n=>{const k=n.replace('.json','');return ST[k]?ST[k](C):JSON.parse(fs.readFileSync(out(n)))};
export const C=ST.course(),F=ST.field(C),layout=()=>{const L=ST.layout(C,F);for(const k of['gates','obs','boxes','turb','girders','masts'])L[k]||=[];return L};
