// 岩の棚の置き場所を計算して crag_data.js へ書き出す。 node src/stages/moon/岩の棚を並べる.mjs (地形 terrain.js か配置表 plan.js を変えた時だけ)
import fs from'fs';import{course,field}from'./terrain.js';import{cragPlan,pack}from'./crag.js';
const C=course(),F=field(C);F.course=F.course||C;const t=performance.now(),O=cragPlan(F),D=pack(O);
fs.writeFileSync(new URL('./crag_data.js',import.meta.url),`// 岩の棚の置き場所。岩の棚を並べる.mjs が書き出す(手で直さない)\nexport default{lo:${JSON.stringify(D.lo)},st:${JSON.stringify(D.st)},n:${JSON.stringify(D.n)},b:'${Buffer.from(D.U.buffer).toString('base64')}'};\n`);
const all=O.flat(),z=[0,0,0,0,0,0],sz=[0,0,0,0,0,0];let mn=1e9;for(const q of all){if(q[4]<0)continue;const o=F.nearest(0,q[0],q[2],{}),i=o.d>1e8||o.s>=C.L-1?5:o.s<3450?0:o.s<7350?1:o.s<11750?2:o.s<15900?3:4;z[i]++;sz[i]+=q[3];if(i<5)mn=Math.min(mn,Math.abs(o.lat)-q[3]*1.15)}
console.log((performance.now()-t)/1e3|0,'秒 塊',O.length,'岩の棚',all.filter(q=>q[4]>=0).length,'石',all.filter(q=>q[4]<0).length,'区間ごと',z,'平均の大きさ',sz.map((v,i)=>+(v/(z[i]||1)).toFixed(1)),'航路の真ん中への近さ',mn.toFixed(1)+'m');
