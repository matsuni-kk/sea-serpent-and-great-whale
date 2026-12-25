// 可動部のめり込み検査。全段階×操縦×ブレーキで、刃と舵が翼や胴体へ食い込まないかを測る。 実行: node tools/jet_gap.mjs
import{readFileSync}from'node:fs';import{gunzipSync}from'node:zlib';import{add,qrot}from'../src/math.js';import{BVH}from'./jetkit.mjs';import{JetRig,loadJet}from'../src/jetrig.js';
const raw=readFileSync(new URL('../assets/jet_mesh.bin',import.meta.url));globalThis.fetch=async()=>new Response(raw);await loadJet({buf:(n,u,d)=>d});
const b=gunzipSync(raw),L=b.readUInt32LE(0),H=JSON.parse(b.subarray(4,4+L)),v0=4+L,i0=v0+H.nv*24;const P=n=>{const[a,c,d,e]=H.parts[n],V=[],I=[];for(let k=0;k<c;k++)V.push([0,1,2].map(q=>b.readFloatLE(v0+(a+k)*24+q*4)));for(let k=0;k<e;k++)I.push(b.readUInt32LE(i0+(d+k)*4));return{V,I}};
const M={};for(const n in H.parts)M[n]=P(n);const T=(m,f)=>{const o=new Float32Array(m.I.length*3);m.I.forEach((k,q)=>o.set(f(m.V[k]),q*3));return o},id=v=>v;const body=new BVH(T(M.body,id));
let bad=0,mn=9;for(let n=0;n<6;n++)for(const yr of[-.9,0,.9])for(const pr of[-.7,0,.7])for(const br of[false,true]){const r=new JetRig(),s={stage:n,yr,pr,roll:yr*1.1,braking:br,v:300};let k0=9;for(let t=0;t<240;t++)r.step(1/120,s,0);
 const at={};r.pose((k,p,q,c)=>{if(c[0]>0&&!at[k])at[k]=[p,q,c]});const f=k=>v=>{const[p,q,c]=at['j_'+k];return add(p,qrot(q,v.map((x,i)=>x*c[i])))};const el=new BVH(T(M.elev,f('elev')));
 // 刃の下面から真下へ。上向きに翼へ当たれば食い込み
 let g=9,pen=0;for(const v of M.blade.V){const w=f('blade')(v);if(w[0]<2.35)continue;for(const B of[body,el]){const dn=B.ray(w,[1e-9,-1,1e-9],3),up=B.ray(w,[1e-9,1,1e-9],1.2);if(up<1.2)pen=Math.max(pen,up);else g=Math.min(g,dn)}}
 mn=Math.min(mn,g);if(pen>0){bad++;console.log('食い込み 段階',n,'旋回',yr,'上下',pr,'ブレーキ',br,(pen*100).toFixed(1)+'cm')}}
console.log(bad?`NG ${bad}件`:'OK 108通りで食い込みなし',' 最小すき間',(mn*100).toFixed(1)+'cm');process.exit(bad?1:0);
