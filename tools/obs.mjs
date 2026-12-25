// 壁の位置と、自機が動ける幅の対応を確かめる
import{buildCourse}from'../src/course.js';import{makeLayout}from'../src/layout.js';import{Fight}from'../src/fight.js';import fs from'fs';
const J=n=>JSON.parse(fs.readFileSync(new URL('../assets/'+n,import.meta.url))),C=buildCourse(),L=makeLayout(C),f=new Fight(C,J('corr.json'),J('range.json'));
for(const o of L.obs){if(o.line)continue;const g=f.lim(o.s),c=f.co(o.s);let open=0,n=0;for(let l=-g[0];l<=g[1];l+=4)for(let v=-g[2];v<=g[3];v+=4){n++;const p=f.P(o.s,l,v);if(!o.pc.some(q=>Math.hypot(q.x-p[0],q.y-p[1],q.z-p[2])<q.rad+2))open++}
 console.log(o.s|0,o.kind,o.pc.length,'lim',g.map(v=>v|0).join(','),'corr',c.map(v=>v|0).join(','),'通れる割合',(open/n*100|0)+'%')}
