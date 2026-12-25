// 地下の大物の形を前もって計算して ../forms.bin に保存する。node src/stages/under/forge/forge.mjs [名前,…]  (名前を省くと全部。1つずつ別の処理で同時に回す)
// 向き: 前は -Z、上は +Y。寸法はm。頂点のuv=(隅の明るさ, 角の擦れ)
import fs from'fs';import{execFile}from'child_process';import{fileURLToPath}from'url';import{SHAPES}from'./shapes.mjs';import{net}from'./sdf.mjs';
const ME=fileURLToPath(import.meta.url),DIR=new URL('../',import.meta.url),TMP=process.env.FORGE_TMP||'/tmp',a=process.argv[2];
if(process.env.FORGE1){const[f,B,h,o]=SHAPES[a](),m=net(f,B,h,o);const hd=new Uint32Array([m.n,m.i.length]);fs.writeFileSync(`${TMP}/forge_${a}.part`,Buffer.concat([Buffer.from(hd.buffer),Buffer.from(m.v),Buffer.from(m.i.buffer)]));console.log(a,'頂点',m.n,'三角',m.i.length/3,'計算',m.ev);process.exit(0)}
const all=Object.keys(SHAPES),want=a?a.split(','):all,Q=want.slice();
const run=async()=>{for(let n;n=Q.shift();)await new Promise(ok=>execFile(process.execPath,[ME,n],{env:{...process.env,FORGE1:'1'}},(e,o,x)=>{process.stdout.write(o||'');if(e)console.log('失敗',n,String(x).slice(0,500));ok()}))};await Promise.all([1,2,3].map(run));
// まとめる: 作り直していない物は前のファイルから引き継ぐ
const P=new URL('forms.bin',DIR),J=new URL('forms.json',DIR),old=fs.existsSync(J)?JSON.parse(fs.readFileSync(J)):{},ob=fs.existsSync(P)?fs.readFileSync(P):null,parts=[],idx={};let at=0;for(const n of all){let b;const t=`${TMP}/forge_${n}.part`;if(want.includes(n)&&fs.existsSync(t)){const r=fs.readFileSync(t);idx[n]={o:at,n:r.readUInt32LE(0),i:r.readUInt32LE(4)};b=r.subarray(8);fs.unlinkSync(t)}else if(old[n]&&ob){const q=old[n];idx[n]={...q,o:at};b=ob.subarray(q.o,q.o+q.n*24+q.i*4)}else continue;parts.push(b);at+=b.length}
fs.writeFileSync(P,Buffer.concat(parts));fs.writeFileSync(J,JSON.stringify(idx));console.log('保存',Object.keys(idx).length,'個',(at/1e6).toFixed(1)+'MB');
