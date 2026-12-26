// Tripoで1体丸ごと作り、部品に分けたボスを描く。形は assets/boss/<名前>.bin、絵は <名前>_a(色+光る所)/_n(法線)/_o(陰・粗さ・金属).webp
// 頂点は最大4つの骨にぶら下がる。機械は1部品=1骨、生き物の胴は隣り合う骨のあいだをなめらかにつなぐ。1体を1回の描画で出す
// 道中の敵にも使う。list に max:同時の最大数 と tex:'共有する絵の名前' を書き、put(…,id) の id に敵ごとの番号や物を渡すと、1つの形を何体でも置ける
import{COMMON,GB}from'./wgsl_common.js';import{add,sub,mul,dist,qmul,qrot}from'./math.js';import{CRE,CRE_SH}from'./wgsl_cre.js';import{GW_WGSL,GW_N}from'./greatwhale.js';
const MB=96,FL=32;
const VS=/*wgsl*/`
struct Bn{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,g:vec4f,h:vec4f}; // a-c=今の姿勢 d-f=1つ前 g=白く光る,焦げ,灯の強さ,赤熱 h=1単位が何m,細部の強さ,灯の色,-
fn sk(p:vec3f,j:vec4u,w:vec4f)->vec3f{var o=vec3f(0);let h=vec4f(p,1);for(var i=0;i<4;i++){if(w[i]>0.){let M=I[j[i]];o+=w[i]*vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));}}return o;}
`;
const CODE=COMMON+GB+/*wgsl*/`
@group(1)@binding(0)var<storage,read> I:array<Bn>;@group(1)@binding(1)var tA:texture_2d<f32>;@group(1)@binding(2)var tN:texture_2d<f32>;@group(1)@binding(3)var tO:texture_2d<f32>;@group(1)@binding(4)var tD:texture_2d_array<f32>;`+VS+/*wgsl*/`
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)uv:vec2f,@location(3)c:vec4f,@location(4)q:vec4f,@location(5)lp:vec3f,@location(6)ln:vec3f,@location(7)g:vec4f,@location(8)@interpolate(flat)k:u32};
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,@location(3)j0:vec4u,@location(4)wt:vec4f,@builtin(instance_index)ii:u32)->VO{var o:VO;let j=j0+vec4u(ii);let w=sk(p,j,wt);var q=vec3f(0);var N=vec3f(0);var g=vec4f(0);let h=vec4f(p,1);
 for(var i=0;i<4;i++){if(wt[i]>0.){let M=I[j[i]];q+=wt[i]*vec3f(dot(M.d,h),dot(M.e,h),dot(M.f,h));N+=wt[i]*vec3f(dot(M.a.xyz,n.xyz),dot(M.b.xyz,n.xyz),dot(M.c.xyz,n.xyz));g+=wt[i]*M.g;}}
 o.p=F.vp*vec4f(w,1);o.w=w;o.n=N;o.uv=uv;o.c=F.vpn*vec4f(w,1);o.q=F.pvp*vec4f(q,1);o.lp=p*I[j.x].h.x;o.ln=n.xyz;o.g=g;o.k=j.x;return o;}
fn tr3(l:i32,p:vec3f,n:vec3f)->vec4f{var w=pow(abs(n),vec3f(4.));w/=w.x+w.y+w.z+1e-5;let X=textureSample(tD,sR,p.zy,l);let Y=textureSample(tD,sR,p.xz+.37,l);let Z=textureSample(tD,sR,p.xy+.71,l);
 return vec4f(vec3f(0,X.y*2-1,X.x*2-1)*w.x+vec3f(Y.x*2-1,0,Y.y*2-1)*w.y+vec3f(Z.x*2-1,Z.y*2-1,0)*w.z,X.w*w.x+Y.w*w.y+Z.w*w.z);}
@fragment fn fs(i:VO)->GO{let M=I[i.k];let ds=length(i.w);let V=-i.w/ds;let ca=textureSample(tA,sR,i.uv);let cn=textureSample(tN,sR,i.uv).xyz;let co=textureSample(tO,sR,i.uv);var n=normalize(i.n);
 let m=cn.xy*2-1;let p1=dpdx(i.w);let p2=dpdy(i.w);let u1=dpdx(i.uv);let u2=dpdy(i.uv);let a=cross(p2,n);let b=cross(n,p1);let T=a*u1.x+b*u2.x;let B=a*u1.y+b*u2.y;let s=sign(dot(p1,a));let k=inverseSqrt(max(max(dot(T,T),dot(B,B)),1e-24));
 n=normalize(n*sqrt(max(.05,1-dot(m,m)))+(T*m.x-B*m.y)*k*s);
 let d1=tr3(2,i.lp*.055,normalize(i.ln));let d2=tr3(2,i.lp*.31+.3,normalize(i.ln));let ne=1-smoothstep(90.,420.,ds);let off=(d1.xyz*.5+d2.xyz*.7*ne)*M.h.y;let sc=1/max(length(M.a.xyz),1e-6);let wo=vec3f(dot(M.a.xyz,off),dot(M.b.xyz,off),dot(M.c.xyz,off))*sc;n=normalize(n+wo-n*dot(wo,n));if(dot(n,V)<-.35){n=-n;}
 let cr=sat(d1.w*.6+d2.w*.4*ne);var al=ca.rgb*(1-.30*cr*M.h.y);var ao=co.r;var r=clamp(co.g+.12*cr-.03,.12,1.);var me=co.b;var em=ca.a*i.g.z;var id=.5+.13*M.h.z;
 // 焦げ: 面の模様に沿って黒くなり、縁が赤く残る
 if(i.g.y>0.){let q=d1.w*.5+lum(ca.rgb)*.7+.15*sin(i.lp.x*.21+i.lp.y*.17);let e=smoothstep(q-.12,q+.04,i.g.y*1.35);al=mix(al,vec3f(.013,.012,.012),e*.93);r=mix(r,.9,e);me*=1-.8*e;em=em*(1-e)+e*(1-smoothstep(q+.04,q+.13,i.g.y*1.35))*3.2*step(i.g.y,.98)*(.7+.3*sin(F.cam.w*5.+i.lp.y*.3));}
 {let k=1-ao;em+=i.g.w*(.10+9.*k*k+3.*cr*cr*cr);}
 let fr=pow(1-sat(dot(n,V)),2.);if(i.g.x>.001){/* 撃たれ続けても地の質感が消えないよう、縁だけ光らせる。元の灯より明るい所だけ白にする */let fl=i.g.x*(.03+4.2*fr*fr);if(fl>em*.8&&id<.55){id=mix(id,.6,sat(i.g.x*2.));}em+=fl;}
 return pack(al,ao,n,r,me,em,0.,id,vel(i.c,i.q));}`;
const SH=COMMON+/*wgsl*/`
@group(1)@binding(0)var<uniform> C:vec4u;@group(1)@binding(1)var<storage,read> I:array<Bn>;`+VS+/*wgsl*/`
@vertex fn vs(@location(0)p:vec3f,@location(3)j:vec4u,@location(4)w:vec4f,@builtin(instance_index)ii:u32)->@builtin(position)vec4f{let q=vec4f(sk(p,j+vec4u(ii),w),1);if(C.x==3u){return F.bm*q;}return F.cas[C.x]*q;}`;
export class BigBoss{
 constructor(R){this.R=R;R.big=this;this.S={};this.D=[]}
 // list: {名前:{mpu:1単位が何m, det:細部の強さ, col:灯の色(0=橙 1=水色), sw:[段を切り替える距離,…], base:'assets/boss/'}}
 async load(list){if(!list){this.sea=true;return}const g=this.R.g,d=g.d;
  const img=async(u,srgb)=>{const r=await fetch(u);if(!r.ok)throw Error('ボスの絵を読めません: '+u);const b=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),t=g.tex(b.width,b.height,srgb?'rgba8unorm-srgb':'rgba8unorm',{mips:Math.floor(Math.log2(Math.max(b.width,b.height)))+1});d.queue.copyExternalImageToTexture({source:b},{texture:t},[b.width,b.height]);g.mips(t);b.close();return t};
  const TX={};await Promise.all(Object.entries(list).map(async([k,o])=>{const b0=o.base||'assets/boss/',B=b0+(o.file||k),T=b0+(o.tex||o.file||k),[t,r]=await Promise.all([TX[T]||=Promise.all([img(T+'_a.webp',true),img(T+'_n.webp'),img(T+'_o.webp')]),fetch(B+'.bin')]);if(!r.ok)throw Error('ボスの形を読めません: '+B);const b=await r.arrayBuffer(),l=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,l))),f=4+l;
   if(h.bones.length>MB)throw Error('骨が多すぎます');this.S[k]={o,t,h,ix:Object.fromEntries(h.bones.map((q,i)=>[q.n,i])),nb:h.bones.length,max:o.max||1,c:0,a:new Float32Array(h.bones.length*FL*(o.max||1)),bI:g.buf(h.bones.length*FL*4*(o.max||1),'storage'),pv:new Map(),lods:h.lods.map(q=>({v:g.buf(q.v[1]*32,'vertex',new Uint8Array(b,f+q.v[0],q.v[1]*32)),i:g.buf(q.i[1]*4,'index',new Uint8Array(b,f+q.i[0],q.i[1]*4)),n:q.i[1]}))}}))}
 pipes(l0,V6,gt){const g=this.R.g,VB=st=>[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},...(st?[]:[{shaderLocation:1,offset:12,format:'snorm8x4'},{shaderLocation:2,offset:16,format:'float32x2'}]),{shaderLocation:3,offset:24,format:'uint8x4'},{shaderLocation:4,offset:28,format:'unorm8x4'}]}];
  if(this.sea)this.whale(l0,V6,gt);if(!Object.keys(this.S).length)return;this.l1=g.lay('r t t t a');this.l2=g.lay('u r');this.p=g.rend({label:'big',code:CODE,layouts:[l0,this.l1],buffers:VB(0),targets:gt,depth:{},cull:'none'});this.ps=g.rend({label:'big-sh',code:SH,layouts:[l0,this.l2],buffers:VB(1),depth:{write:true,cmp:'less',bias:2,slope:1.6}});
  const C=[0,1,2,3].map(i=>g.buf(16,'uniform',new Uint32Array([i,0,0,0])));for(const k in this.S){const s=this.S[k];s.b=g.bind(this.l1,s.bI,...s.t,this.R.cre.det);s.bs=C.map(c=>g.bind(this.l2,c,s.bI))}}
 // 大鯨(海の面だけ)。形・絵・質感は creature.js の物をそのまま使い、曲げ方だけを greatwhale.js の骨に差し替えて描く
 whale(l0,V6,gt){const g=this.R.g,c=this.R.cre,s=c?.S?.whale;if(!s)return;const fix=x=>{const q=x.replace('fn dfm(','fn dfm0(');if(q===x)throw Error('大鯨の曲げを差し込めません');return q},l1=g.lay('r t t t t u a r 3 r'),l2=g.lay('u r u r'),bI=g.buf(128,'storage'),bM=g.buf(GW_N*32,'storage');
  this.gw={s,bI,bM,a:new Float32Array(32),m:new Float32Array(GW_N*8),p:g.rend({label:'whale',code:fix(CRE)+GW_WGSL(9),layouts:[l0,l1],buffers:V6,targets:gt,depth:{},cull:'none'}),ps:g.rend({label:'whale-sh',code:fix(CRE_SH)+GW_WGSL(3),layouts:[l0,l2],buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'snorm8x4'}]}],depth:{write:true,cmp:'less',bias:2,slope:1.6}}),b:g.bind(l1,bI,...s.t,s.u,c.det,c.bK,c.vm,bM),bs:g.bind(l2,g.buf(16,'uniform',new Uint32Array([3,0,0,0])),bI,s.u,bM)};
  g.d.queue.writeBuffer(s.u,32,new Float32Array([0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,2]));const put=c.put;c.put=(k,p,o)=>k==='whale'?this.putW(p,o):put.call(c,k,p,o)}
 putW(p,o){const G=this.gw,R=this.R,c=R.cre,w=this.wb;if(!G||!w)return;c.wr.call({a:G.a},0,p,o.q,o.s,R.cam);c.wr.call({a:G.a},12,o.pp||p,o.pq||o.q,o.ps||o.s,R.pcam);G.a.set(o.g||[0,0,0,0],24);G.a.set(o.h||[0,0,0,1],28);G.m.copyWithin(GW_N*4,0,GW_N*4);G.m.set(w.M,0);G.m.set(w.x,w.M.length);if(!G.pv){G.m.copyWithin(GW_N*4,0,GW_N*4);G.pv=1}
  R.g.d.queue.writeBuffer(G.bI,0,G.a);R.g.d.queue.writeBuffer(G.bM,0,G.m);G.l=dist(p,R.cam)>G.s.sw[0]*(o.far||1)?1:0;G.on=true;(c.box||=[]).push([p,o.boss])}
 begin(){if(this.gw)this.gw.on=false;this.D.length=0;for(const k in this.S){const s=this.S[k];s.c=0;for(const[i,v]of s.pv)if(!v.on)s.pv.delete(i);else v.on=false}}
 // 骨の並び(親が先)から世界の位置と向きを出す。loc={骨の名前:{q:回転, o:ずらし, s:大きさ, p:世界位置を直接, w:世界の向きを直接}}
 pose(k,p,q,sc,loc={}){const s=this.S[k],W=[];for(const[i,b]of s.h.bones.entries()){const L=loc[b.n]||{},P=b.p>=0?W[b.p]:null;let bp,bq;if(P){const v=sub(b.o,s.h.bones[b.p].o);bp=add(P.p,qrot(P.q,mul(L.o?add(v,L.o):v,sc*P.s)));bq=P.q}else{bp=add(p,qrot(q,mul(L.o?add(b.o,L.o):b.o,sc)));bq=q}if(L.p)bp=L.p;bq=L.w||(L.q?qmul(bq,L.q):bq);W[i]={p:bp,q:bq,s:(P?P.s:1)*(L.s??1)}}return W}
 // W=pose の結果。st={骨の名前:[白く光る,焦げ,灯,赤熱]}、all=全体の既定
 put(k,W,sc,all=[0,0,1,0],st={},id=0){const s=this.S[k];if(!s||s.c>=s.max)return;const R=this.R,c=R.cam,pc=R.pcam,a=s.a,B=s.c++*s.nb,pv=s.pv.get(id)?.W||W;let n=0,m=[0,0,0];
  const wr=(o,w,b,c)=>{const[x,y,z,h]=w.q,S=sc*w.s,r=[(1-2*(y*y+z*z))*S,2*(x*y-z*h)*S,2*(x*z+y*h)*S,2*(x*y+z*h)*S,(1-2*(x*x+z*z))*S,2*(y*z-x*h)*S,2*(x*z-y*h)*S,2*(y*z+x*h)*S,(1-2*(x*x+y*y))*S];for(let j=0;j<3;j++){a[o+j*4]=r[j*3];a[o+j*4+1]=r[j*3+1];a[o+j*4+2]=r[j*3+2];a[o+j*4+3]=w.p[j]-c[j]-(r[j*3]*b[0]+r[j*3+1]*b[1]+r[j*3+2]*b[2])}};
  s.h.bones.forEach((b,i)=>{const o=(B+i)*FL;wr(o,W[i],b.o,c);wr(o+12,pv[i],b.o,pc);a.set(st[b.n]||all,o+24);a.set([sc,s.o.det??.35,s.o.col||0,0],o+28);m=add(m,W[i].p);n++});m=mul(m,1/n);s.pv.set(id,{W,on:true});const r=s.h.r*sc,ds=Math.hypot(...sub(m,c)),sw=s.o.sw||[260,620];let l=0;while(l<s.lods.length-1&&ds>sw[l])l++;R.g.d.queue.writeBuffer(s.bI,B*FL*4,a,B*FL,n*FL);this.D.push([s,l,B,ds]);if(R.cre)(R.cre.box||=[]).push([m,r])}
 has(k){return !!this.S[k]}
 dr(p,s,l,B){const m=s.lods[Math.min(l,s.lods.length-1)];p.setVertexBuffer(0,m.v);p.setIndexBuffer(m.i,'uint32');p.drawIndexed(m.n,1,0,0,B)}
 gbuf(p){const G=this.gw;if(G?.on){p.setPipeline(G.p);p.setBindGroup(1,G.b);this.R.cre.dr(p,G.s,G.l,0,1);this.R.stats.tri+=G.s.lods[G.l].n/3}for(const[s,l,B]of this.D){p.setPipeline(this.p);p.setBindGroup(1,s.b);this.dr(p,s,l,B);this.R.stats.tri+=s.lods[l].n/3}}
 shadow(p,i){const G=this.gw;if(G?.on&&i===3){p.setPipeline(G.ps);p.setBindGroup(1,G.bs);this.R.cre.dr(p,G.s,G.s.lods.length-1,0,1)}for(const[s,l,B]of this.D){if(i<2)continue;p.setPipeline(this.ps);p.setBindGroup(1,s.bs[i]);this.dr(p,s,i===3?l+1:2,B)}}
}
