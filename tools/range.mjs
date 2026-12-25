// 自機が動ける範囲: s 16mごとに [左,右,下,上] を実際の岩から測って assets/range.json へ。この中なら岩に当たらない
import{C,F,J,ST,SID,layout,out}from'./stage.mjs';import{at}from'../src/course.js';import{Sim}from'../src/sim.js';import fs from'fs';
const L=layout(),LOW=SID==='sea'?10:ST.low??-1e9;L.obs=[];L.girders=[];L.masts=[];const sim=new Sim(F,L),co=J('corr.json'),N=co.length,M=6.5;
const ok=(a,i,l,v)=>{const X=l+co[i][0],p=[a.x-a.hz*X,a.y+co[i][1]+v,a.z+a.hx*X];return p[1]>LOW&&sim.solid(p)>M};
let O=[];for(let i=0;i<N;i++){const a=at(C.main,i*16),b=[0,0,0,0],mx=ST.wide||[34,34,15,21],go=[1,1,1,1],box=b=>{for(let x=0;x<=4;x++)for(let y=0;y<=3;y++)if((x%4===0||y%3===0)&&!ok(a,i,-b[0]+(b[0]+b[1])*x/4,-b[2]+(b[2]+b[3])*y/3))return false;return true};
 for(let n=0;n<14;n++)for(let k=0;k<4;k++)if(go[k]){const q=b.slice();q[k]=Math.min(mx[k],q[k]+(k<2?3:2));if(q[k]===b[k]||!box(q))go[k]=0;else b[k]=q[k]}O.push(b)}
const er=O.map((_,i)=>[0,1,2,3].map(k=>{let m=99;for(let d=-4;d<=4;d++)m=Math.min(m,O[Math.max(0,Math.min(N-1,i+d))][k]);return m}));
const sm=er.map((_,i)=>[0,1,2,3].map(k=>{let s=0,w=0;for(let d=-4;d<=4;d++){const g=5-Math.abs(d);s+=er[Math.max(0,Math.min(N-1,i+d))][k]*g;w+=g}return+(s/w).toFixed(1)}));
fs.writeFileSync(out('range.json'),JSON.stringify(sm));
const W=sm.map(b=>b[0]+b[1]),H=sm.map(b=>b[2]+b[3]),q=(A,p)=>[...A].sort((a,b)=>a-b)[A.length*p|0];console.log('幅m',q(W,.02),q(W,.1),q(W,.5),'高さm',q(H,.02),q(H,.1),q(H,.5));for(const[n,a,b]of ST.areas?ST.areas.map((q,i,A)=>[q[0],q[1],A[i+1]?.[1]??1e9]):[['外洋',0,3512],['峡谷',3512,11040],['坑道',11040,14040],['雪嶺',14040,20760],['断裂',20760,23264],['都市',23264,1e9]]){const S=sm.filter((_,i)=>i*16>=a&&i*16<b);console.log(n,[0,1,2,3].map(k=>(S.reduce((s,x)=>s+x[k],0)/S.length).toFixed(0)).join(' '),'最小幅',Math.min(...S.map(x=>x[0]+x[1])).toFixed(0),'最小高さ',Math.min(...S.map(x=>x[2]+x[3])).toFixed(0))}
