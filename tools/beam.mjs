// 大出力ビームの絵の検査。node tools/beam.mjs [元の場所] → 海は本番と粒が1つも変わらないこと、水の無い面では水しぶきが出ず見えない面で止まらないこと、
// 床では表面で止まること、波のある面では波の上に水柱が立つことを確かめる。1つでも外れたら非0で終わる(数秒)
import path from'path';import{fileURLToPath}from'url';
import{createHash}from'crypto';
const NEW=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),OLD=path.resolve(process.argv[2]||NEW+'/../../2026-12-23/海蛇と大鯨_なぞって撃つ');
function rnd(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const go=async(root,{sea,wy,mode,floor,seed})=>{Math.random=rnd(seed);const{GDraw}=await import(root+'/src/gdraw.js');const log=[],h=createHash('sha1');
 const rec=n=>(...a)=>{log.push([n,...a.map(v=>typeof v==='function'?'fn':v)])};
 const fx={sea,wy,X:{scorch:rec('scorch'),boom:rec('boom')}};for(const n of['p','strip','sparks','dust','beamLight','light','trail'])fx[n]=rec(n);
 const g=Object.create(GDraw.prototype);g.fx=fx;g.R={beam:{put:rec('put')}};g.lb=null;g.bm=[];g.dt=0;
 const sol=p=>floor===null?500:Math.min(p[1]-floor,240-Math.abs(p[0]));g.S={solid:sol,normal:p=>[0,1,0]};
 const r=rnd(seed+1);let d=[0,-.1,-1];const z={d,p:[0,0,0],t:0,k:1,w:1,L:0};
 const f={mode,s:5000,wg:[],vs:200,f:[0,0,-1],phase:'play',lz:z,cam:{q:[0,0,0,1],p:[0,30,40]},nose:()=>[0,H,0]};let H=30;const Ls=[],fl=[];
 for(let i=0;i<240;i++){z.t=i/60;H=12+30*r();const a=(r()-.6)*.8,b=(r()-.5)*.6,l=Math.hypot(a,b,1);z.d=[b/l,a/l,-1/l];if(i===200)f.lz=null;g.laser(f,1/60,i/60);if(g.lb&&i<200&&z.t>=.28){const y=z.d[1];Ls.push(g.lb.L);if(floor!==null&&y<-.05)fl.push(g.lb.L-(H+1.6*y-floor)/-y)}}
 return{h:createHash('sha1').update(JSON.stringify(log)).digest('hex').slice(0,12),n:log.length,water:log.filter(q=>q[0]==='p'&&(q[1]===10||q[1]===11)).length,arcs:log.filter(q=>q[0]==='p'&&q[1]===8).length,L:Ls,fl,low:log.filter(q=>q[0]==='p'&&q[1]===10).map(q=>q[2][1])}};
const zero=()=>0,wave=(x,z)=>14+6*Math.sin(z*.02);let bad=0;const say=(ok,...a)=>{if(!ok)bad++;console.log(ok?'合格':'不合格',...a)};
for(const mode of['rail','ring'])for(const seed of[1,2,3]){const o={sea:true,wy:zero,mode,floor:-20,seed},a=await go(OLD,o),b=await go(NEW,o);say(a.h===b.h&&a.n>1000,'海は前と同じ',mode,seed,a.h,b.h,'粒',b.n,'水',b.water)}
for(const mode of['rail','ring']){const o={sea:false,wy:zero,mode,floor:null,seed:5},a=await go(OLD,o),b=await go(NEW,o);say(b.water===0&&a.water>0,'床も水も無い面: 水しぶき',mode,'前',a.water,'→ 後',b.water);say(b.L.every(l=>l>=949),'　束が見えない面で止まらない',mode,'前の最短',Math.min(...a.L).toFixed(0),'→ 後',Math.min(...b.L).toFixed(0))}
for(const mode of['rail','ring']){const o={sea:false,wy:zero,mode,floor:2,seed:7},b=await go(NEW,o),w=[Math.min(...b.fl),Math.max(...b.fl)];say(b.water===0&&b.fl.length>40&&w[0]>-12&&w[1]<1,'床のある面: 束は床の表面で止まる',mode,b.fl.length+'コマ','床からのずれ(束に沿った長さ)',w.map(v=>v.toFixed(0)).join('〜'))}
{const o={sea:true,wy:wave,mode:'ring',floor:null,seed:9},a=await go(OLD,o),b=await go(NEW,o);const lo=Math.min(...b.low);say(b.water>0&&lo>=8.2,'波のある面: 水柱は波の上',`前の最低 ${Math.min(...a.low).toFixed(1)} → 後 ${lo.toFixed(1)}`);say(Math.min(...b.L)>=75,'　目の前の波で束が消えない 最短',Math.min(...b.L).toFixed(0))}
process.exit(bad?1:0);
