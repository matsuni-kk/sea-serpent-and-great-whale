// 海の面が、土台を分ける前と1コマも変わっていないことを確かめる。node tools/same.mjs [元の場所] → 軌跡と得点の指紋を2つ並べて比べる。違えば非0で終わる
// 元と今を別の処理として同時に回す(約10秒)
import fs from'fs';import{createHash}from'crypto';import path from'path';import{fileURLToPath}from'url';import{execFile}from'child_process';
const ME=fileURLToPath(import.meta.url),HERE=path.resolve(path.dirname(ME),'..');
async function run(root){const im=n=>import(root+'/src/'+n),[{buildCourse},{Fight,LO},{Bot},{makeLayout},{roadObs},{rng}]=await Promise.all(['course.js','fight.js','bot.js','layout.js','road.js','math.js'].map(im)),J=n=>JSON.parse(fs.readFileSync(root+'/assets/'+n)),C=buildCourse(),corr=J('corr.json'),range=J('range.json'),OUT={};
 for(const[kind,from,lo,sec]of[['上手',0,0,170],['普通',1,1,70],['上手',2,2,110]]){const f=new Fight(C,corr,range,null,roadObs(makeLayout(C))),r=rng(41+from);f.feel=0;f.asp=16/9;f.reset(from,LO[lo]);f.r=rng(7+from);const b=new Bot(kind,r),I={asp:16/9,x:0,y:0},h=createHash('sha1');let n=0;
  while(f.phase!=='over'&&f.phase!=='clear'&&f.play<sec){Object.assign(I,{fire:false,ms:false,roll:false,rh:false,sp:false},b.step(f,1/60));f.step(1/120,I);I.roll=false;f.step(1/120,I);h.update(JSON.stringify([f.s,f.p,f.score,f.shield,f.E.length,f.B.length,f.zone,f.ev.map(e=>e.t)]));f.ev.length=0;n++}
  OUT[`${kind}/開始${from}/装備${lo}`]=[h.digest('hex').slice(0,16),n,f.s|0,f.score,f.zone,f.phase].join(' ')}return OUT}
if(process.argv[2]==='-1')console.log(JSON.stringify(await run(process.argv[3])));
else{const ORG=path.resolve(process.argv[2]||HERE+'/../../2026-12-23/海蛇と大鯨_なぞって撃つ'),go=r=>new Promise((ok,ng)=>execFile(process.execPath,[ME,'-1',r],{maxBuffer:1e7},(e,o)=>e?ng(e):ok(JSON.parse(o)))),[a,b]=await Promise.all([go(ORG),go(HERE)]);let bad=0;for(const k in a){const ok=a[k]===b[k];if(!ok)bad++;console.log(ok?'一致':'不一致',k,'|',a[k],ok?'':'| 新 '+b[k])}process.exit(bad?1:0)}
