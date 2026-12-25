// 地形の生成(ワーカー)。?stage=<id> の面の world.js から同じ地形の式を読む
import{world}from'./stages/index.js';import{plan,genVoxel,genFar,bakeRow}from'./worldgen.js';
const ready=world(new URL(self.location.href).searchParams.get('stage')||'sea').then(W=>{const F=W.field(W.course());return{F,P:F.vox===false?{set:new Set()}:plan(F)}});
onmessage=async e=>{const{F,P}=await ready,t=e.data,tr=[];let m;if(t.t===2){m=bakeRow(F,t.box,t.W,t.H,t.k0,t.k1);postMessage({id:t.id,t:2,k0:t.k0,m},[m.buffer]);return}
 m=t.t===0?genVoxel(F,t.a,t.b,t.vx===4?tr:null,t.vx):genFar(F,t,P.set,tr);const T=new Float32Array(tr);postMessage({id:t.id,t:t.t,s:t.s,m,T},m?[m.v.buffer,m.i.buffer,T.buffer]:[T.buffer])};
