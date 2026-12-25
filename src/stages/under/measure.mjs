// 地下だけの計測。結晶を使う/使わない/連発する の差と、ボスの長さ・区間ごとの被弾を測る
// node src/stages/under/measure.mjs 腕前 回数 開始 [use=0..1 | 連発]   墜ちずに最後まで飛ばした時の被弾も出す(FULL=1)
import{C,J,ST,layout}from'../../../tools/stage.mjs';import{Fight,LO}from'../../fight.js';import{Bot}from'../../bot.js';import{rng}from'../../math.js';
const[,,kind='普通',N_='4',FROM_='0',mode='']=process.argv,N=+N_,FROM=+FROM_,S0=+(process.env.SEED??300),FULL=process.env.FULL==='1',corr=J('corr.json'),range=J('range.json'),R=[];layout();
for(let i=0;i<N;i++){const f=new Fight(C,corr,range,null,[],ST),r=rng(S0+i);f.asp=16/9;f.dbg=1;f.reset(FROM,LO[0]);f.r=rng((S0+i)*7+1);const b=new Bot(kind,r),I={asp:16/9,x:0,y:0};if(mode.startsWith('use='))b.use=+mode.slice(4);let t=0,bt=0,mx=0;const hz={},hw={},lk={},ev={};
 while(f.phase!=='over'&&f.phase!=='clear'&&f.play<420){const dt=1/60;t+=dt;if(FULL)f.shield=Math.max(f.shield,4);Object.assign(I,{fire:false,ms:false,roll:false,rh:false,sp:false});
  if(mode==='連発'){// 結晶だけを狙って溜め撃ちとビームを繰り返す。避けない
   I.fire=(t%1.25)<1.15;I.sp=(t%4)<1.5;let q=null,m=1e9;for(const o of f.g_.L){if(f.g_.c[o.i].st>1)continue;const s=f.proj(o.p);if(!s||s[2]<60||s[2]>420||Math.abs(s[0])>.95||Math.abs(s[1])>.95)continue;if(s[2]<m){m=s[2];q=s}}if(q){I.x=q[0];I.y=q[1]}}
  else Object.assign(I,b.step(f,dt));
  const z=f.zone;f.step(dt/2,I);I.roll=false;f.step(dt/2,I);if(f.X&&f.X.act!=='die')bt+=dt;for(const e of f.ev){ev[e.t]=(ev[e.t]||0)+1;if(e.t==='dmg'){hz[z]=(hz[z]||0)+e.n;const w=e.why||(f.beam?.on?'光':'弾');hw[w]=(hw[w]||0)+e.n}}mx=Math.max(mx,f.E.filter(e=>e.k==='gnat').length);f.ev.length=0}
 R.push({ok:f.phase==='clear',z:f.zone,t:f.play,bt,took:f.took,hz,hw,used:f.g_.used,nl:f.g_.nl,nq:f.g_.nq,maxN:f.maxN,kills:f.kills,miss:f.missed,mx,stn:f.X?.stn??ev.stun??0,ev})}
const a=q=>(R.reduce((s,r)=>s+(typeof q==='function'?q(r):r[q]||0),0)/N).toFixed(1),sum=k=>{const h={};for(const r of R)for(const z in r[k])h[z]=(h[z]||0)+r[k][z]/N;return Object.entries(h).sort((x,y)=>y[1]-x[1]).map(([z,n])=>z+n.toFixed(1)).join(' ')};
console.log(`${kind}${mode?'/'+mode:''} 開始${FROM} 勝${R.filter(r=>r.ok).length}/${N} ${R.map(r=>r.ok?'○':r.z).join(' ')} | 秒${a('t')} ボス${a('bt')} 被弾${a('took')} 撃${a('kills')} 逃${a('miss')} 同時${a('maxN')} 羽虫最大${a('mx')} | 灯${a('nl')} 割${a('used')} 槍${a('nq')} 刺${a('stn')}\n   ${sum('hz')} / ${sum('hw')}`);
