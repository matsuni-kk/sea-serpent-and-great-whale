// 地形を1度作ったら取っておく。world.js が読む物(そこから先も全部)が変わったら作り直す。GROUND=plan.js,terrain.js で、見る物を絞れる
import{U,P,S,ID}from'./base.mjs';const deps=(f,A=new Set())=>{if(A.has(f))return A;let t;try{t=Deno.readTextFileSync(P+f)}catch{return A}A.add(f);for(const m of t.matchAll(/from\s*'(\.[^']+)'/g))deps(new URL(m[1],'file:///'+f).pathname.slice(1),A);return A};import v8 from'node:v8';import{createHash}from'node:crypto';
// 地形を決めるファイルだけを見る面。ボスや敵を直しても、地形は作り直さない(作り直しは重い時に5分かかる)
const GR={volcano:['land.js'],moon:['terrain.js'],under:['cave.js'],deep:['plan.js'],desert:['terrain.js'],ice:['plan.js','terrain.js'],jungle:['plan.js']};
const ground=()=>{const g=Deno.env.get('GROUND')?.split(',')||GR[ID],A=new Set();if(!g)return deps(`src/stages/${ID}/world.js`);for(const f of g)deps(`src/stages/${ID}/${f}`,A);return[...A].sort()};
export async function buildWorld(field,prog,id){const h=createHash('sha1');for(const f of['src/worldgen.js','src/noise.js','src/stages/track.js',...ground()])h.update(Deno.readTextFileSync(P+f));if(GR[ID])h.update((Deno.readTextFileSync(P+`src/stages/${ID}/world.js`).match(/^.*\bfield\b.*$/gm)||[]).filter(l=>!/^import/.test(l)).join('\n'));const k=S+'cache/'+id+'_'+h.digest('hex').slice(0,10)+'.bin';
 try{const t=performance.now(),r=v8.deserialize(Deno.readFileSync(k));console.log('地形 取り置き',(performance.now()-t|0)+'ms');return r}catch{}
 const t=performance.now(),{buildWorld:B}=await import(U+'src/loader.js?orig');const r=await B(field,prog,id);Deno.writeFileSync(k,v8.serialize(r));console.log('地形 作った',(performance.now()-t|0)+'ms');return r}
