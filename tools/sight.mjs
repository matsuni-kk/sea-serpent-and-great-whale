// 障害物が見えてから届くまでの距離を測り、1秒を切らない段階の上限を src/pace.js に書く
// 使い方: node tools/sight.mjs [write]
import{writeFileSync}from'node:fs';
import{buildCourse,at,place}from'../src/course.js';import{makeField}from'../src/density.js';import{makeLayout}from'../src/layout.js';import{Sim}from'../src/sim.js';import{STAGE}from'../src/stage.js';
const C=buildCourse(),F=makeField(C),L=makeLayout(C),S=new Sim(F,L),m=C.main;
// 飛ぶ人の目は、中心線の左右と少し上の3点で代表し、3点の中央の値を使う。実際の通り道とのずれのぶん、速度の上限は40m(岩は70m、氷は120m)控えめに書く
const eyes=[[0,6],[-22,6],[22,6]],see=(e,p)=>{const D=Math.hypot(p[0]-e[0],p[1]-e[1],p[2]-e[2]);return S.ray(e,p)>=D-9};
export function sight(line,ls,pts,max=1500){const R=[];for(const[l,h]of eyes){let D=0;for(let d=100;d<=max;d+=25){const e=line&&ls-d>0?place(C.lines[line],ls-d,l*.5,h):place(m,Math.max(0,(line?C.lines[line].s0:0)+ls-d),l,h);if(S.full(e)<1)continue;const n=pts.filter(p=>see(e,p)).length;if(n<pts.length*.4)break;D=d}R.push(D)}return R.sort((a,b)=>a-b)[1]}
// 近道 q を抜けた直後の本線の物は、近道の中から見える距離も測る
export function sightVia(q,s,pts,max=1500){const c=C.lines[q],R=[];for(const[l,h]of eyes){let D=0;for(let d=100;d<=max;d+=25){const u=s-c.s1-d,e=u>=0?place(m,c.s1+u,l,h):c.L+u>0?place(c,c.L+u,l*.5,h):place(m,Math.max(0,c.s0+c.L+u),l,h);if(S.full(e)<1)continue;if(pts.filter(p=>see(e,p)).length<pts.length*.4)break;D=d}R.push(D)}return R.sort((a,b)=>a-b)[1]}
const via=(k,s,pts)=>{for(let q=1;q<C.lines.length;q++){const c=C.lines[q];if(s<c.s1-40||s>c.s1+900)continue;const D=sightVia(q,s,pts),b=D-(s-c.s1);rows.push({k,line:0,via:q,s,D,from:b>0?c.s1-b*(c.s1-c.s0)/c.L:s-D})}};
const rows=[];
for(const o of L.obs){const st=Math.max(1,Math.floor(o.pc.length/14)),pts=o.pc.filter((q,i)=>i%st===0&&S.full([q.x,q.y,q.z])>-2).map(q=>[q.x,q.y,q.z]);rows.push({k:o.kind,line:o.line,s:o.s,D:sight(o.line,o.line?o.ls:o.s,pts)});if(!o.line)via(o.kind,o.s,pts)}
// 壊せない岩: 通り道の上で、中心の30m以内に突き出す所。見る点はその岩の、通り道側の縁
for(const f of F.features){const a=at(m,f.s),pts=[];for(let l=-45;l<=45;l+=7.5)for(let v=-25;v<=32;v+=7){const p=place(m,f.s,l,v),q=f.f(p[0]-f.x===0?0:(p[0]-f.x)*f.hx+(p[2]-f.z)*f.hz,-(p[0]-f.x)*f.hz+(p[2]-f.z)*f.hx,p[1]-f.y);if(q<2&&q>-9)pts.push([l,v])}if(!pts.length||Math.min(...pts.map(p=>Math.abs(p[0])))>32)continue;
 rows.push({k:'岩',line:0,s:f.s,D:sight(0,f.s-26,pts.map(([l,v])=>place(m,f.s-26,l,v)))});via('岩',f.s,pts.map(([l,v])=>place(m,f.s-26,l,v)))}
// 実際の飛行(tools/seen.mjs)では上の値より見え始めが遅かった所。[s, 実測の距離m]。地形を変えたら測り直して書き換える
const LATE=[[21500,485]];for(const[u,D]of LATE)for(const r of rows)if(!r.line&&Math.abs(r.s-u)<15)r.D=Math.min(r.D,D);
rows.sort((a,b)=>a.s-b.s);
const cap=D=>{let c=0;for(let i=1;i<STAGE.length;i++)if(D/STAGE[i].v>=1)c=i;return c};
for(const r of rows){r.cap=cap(r.D);console.log(String(Math.round(r.s)).padStart(6),r.via?'近道'+r.via+'から':r.line,r.k.padEnd(7),'見える距離',r.D,'最高段階',r.cap,STAGE[r.cap].n)}
if(process.argv[2]==='write'){const N=Math.ceil(m.L/50)+1,out=C.lines.map((l,q)=>{const A=new Array(N).fill(5),B=new Array(N).fill(999);for(const r of rows){if(r.via&&r.via!==q)continue;if(r.line!==q&&!(q&&(r.s<l.s0||r.s>l.s1)))continue;if(r.line&&r.line!==q)continue;for(let i=Math.max(0,Math.floor((r.from??r.s-r.D)/50));i<=Math.ceil(r.s/50)&&i<N;i++){A[i]=Math.min(A[i],r.cap);B[i]=Math.min(B[i],r.D-(r.k==='ice'?120:r.k==='岩'?70:40))}}
  const seg=[];for(let i=0;i<N;i++)if(!i||A[i]!==A[i-1]||B[i]!==B[i-1])seg.push([i*50,A[i],B[i]]);return seg});
 writeFileSync(new URL('../src/pace.js',import.meta.url),`// tools/sight.mjs が書き出す。道(0=本線 1,2=近道)ごとの[ここから先のs, 出せる段階の上限, 出せる速度の上限m/s]。\n// 障害物が見えてから届くまで1秒を切らないための表。地形や障害物を変えたら書き直す\nexport const PACE=${JSON.stringify(out)};\n`);console.log('区間',out.map(s=>s.length).join('/'))}
