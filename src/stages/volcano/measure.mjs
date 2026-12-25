// 火山の自動の手の計測。node src/stages/volcano/measure.mjs 種類,… 回数 使い方(空/使わない/連発) 開始
// 例: STAGE=volcano node tools/turn.mjs 検査 volcano -- node src/stages/volcano/measure.mjs 下手,普通,上手 8 使わない
process.env.STAGE='volcano';import{execFile}from'child_process';import{fileURLToPath}from'url';
const[KIND='普通',N_='6',MODE='',FROM_='0']=process.argv.slice(2),KS=KIND.split(',');
if(KS.length>1){const Q=[...KS],run=async()=>{for(let k;k=Q.shift();)await new Promise(ok=>execFile(process.execPath,[fileURLToPath(import.meta.url),k,N_,MODE,FROM_],{env:process.env,maxBuffer:1e7},(e,o)=>{process.stdout.write(o||'');if(e)console.log('失敗',k,String(e).slice(0,500));ok()}))};await Promise.all([run(),run(),run()]);process.exit(0)}
if(MODE==='使わない')process.env.NOVENT='1';
const{C,J,ST}=await import('../../../tools/stage.mjs'),{Fight,LO}=await import('../../fight.js'),{Bot}=await import('../../bot.js'),{rng}=await import('../../math.js');
const corr=J('corr.json'),range=J('range.json'),N=+N_,FROM=+FROM_,R=[],FULL=process.env.FULL,S0=+(process.env.SEED||100);
for(let i=0;i<N;i++){const f=new Fight(C,corr,range,null,[],ST),r=rng(S0+i);f.asp=16/9;f.dbg=1;f.feel=1;f.reset(FROM,LO[0]);f.r=rng((S0+i)*7+1);const b=new Bot(KIND,r),I={asp:16/9,x:0,y:0};let t=0,bt=0,ht=0;const hz={},hw={},ev={};
 while(f.phase!=='over'&&f.phase!=='clear'&&f.play<420){const dt=1/60;t+=dt;if(FULL)f.shield=Math.max(f.shield,4);Object.assign(I,{fire:false,ms:false,roll:false,rh:false,sp:false});
  if(MODE==='連発'){I.fire=(t%1.25)<1.15;I.sp=(t%4)<1.5;let q=null,m=1e9;for(const o of f.g_.L){if(f.g_.c[o.i].st)continue;const s=f.proj(o.p);if(!s||s[2]<60||s[2]>520||Math.abs(s[0])>.95||Math.abs(s[1])>.95)continue;if(s[2]<m){m=s[2];q=s}}if(q){I.x=q[0];I.y=q[1]}}
  else Object.assign(I,b.step(f,dt));
  const z=f.zone;f.step(dt/2,I);I.roll=false;f.step(dt/2,I);if(f.X&&f.X.act!=='die'){bt+=dt;if(f.X.heat>0)ht+=dt}for(const e of f.ev){ev[e.t]=(ev[e.t]||0)+1;if(e.t==='dmg'){hz[z]=(hz[z]||0)+e.n;const w=e.why||(f.beam?.on?'光':'弾');hw[w]=(hw[w]||0)+e.n}}f.ev.length=0;f.stn_=f.X?.stn??f.stn_}
 R.push({ok:f.phase==='clear',z:f.zone,t:f.play,bt,ht,took:f.took,hz,hw,used:f.g_.used,maxN:f.maxN,kills:f.kills,miss:f.missed,stn:f.stn_||0,ev})}
const a=q=>(R.reduce((s,r)=>s+(typeof q==='function'?q(r):r[q]||0),0)/N).toFixed(1),sum=k=>{const h={};for(const r of R)for(const z in r[k])h[z]=(h[z]||0)+r[k][z]/N;return Object.entries(h).sort((x,y)=>y[1]-x[1]).map(([z,n])=>z+n.toFixed(1)).join(' ')};
console.log(`${KIND}${MODE?'/'+MODE:''} 開始${FROM} 勝${R.filter(r=>r.ok).length}/${N} ${R.map(r=>r.ok?'○':r.z).join(' ')} | 秒${a('t')} ボス${a('bt')} 焼け${a('ht')}秒 被弾${a('took')} 撃${a('kills')} 逃${a('miss')} 同時${a('maxN')} | 割${a('used')} 噴${a(r=>r.ev.erupt)} 焼いた${a('stn')} 折${a(r=>r.ev.psnap)} 赤熱${a(r=>r.ev.redhot)}\n   ${sum('hz')} / ${sum('hw')}`);
