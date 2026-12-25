// 街を描く係。棟は原型30種を1回だけ作り、位置と向きを並べて何千棟も描く。近い・遠い・とても遠いの3段。路面の映り込みと雨もここ
import*as W from'../../wgsl_world.js';import{COMMON}from'../../wgsl_common.js';import{VS_FULL}from'../../gfx.js';
import{city,PROTO,arena}from'./plan.js';import{hero}from'./climber.js';import{protos,chunks,lightmap,paintSigns,MB}from'./city.js';import{cityCode,WETFS,RAIN}from'./shade.js';
const NEAR=215,FAR=820,END=4600,CAP=15000;
const f32a=new Float32Array(1),u32a=new Uint32Array(f32a.buffer),half=v=>{f32a[0]=v;const x=u32a[0],s=x>>>16&0x8000,e=(x>>>23&255)-112,m=x&0x7fffff;return e<=0?s:e>30?s|0x7bff:s|e<<10|m>>13};
export const towersOf=C=>C.nt||=city(C);
export class NightGpu{
 constructor(R){this.R=R;this.g=R.g;this.C=R.F.course;NightGpu.it=this;this.inst=new Float32Array(CAP*8);this.st={}}
 async init(){const g=this.g,T0=performance.now(),A=arena(this.C),HR=hero(),T=this.T=[...towersOf(this.C),{k:PROTO.length,x:A[0],z:A[2],yaw:0,w:23,d:23,h:400,seed:.5,s:0,l:0,row:0,hero:1}],P=[...protos(),HR],K=chunks(this.C,towersOf(this.C)),vs=[],is=[];let nv=0,ni=0;const put=m=>{const o={bv:nv,fi:ni,n:m.no,na:m.i.length-m.no,lo:m.lo,hi:m.hi,t:m.i.length/3};vs.push([nv*24,m.v]);is.push([ni*4,m.i]);nv+=m.n;ni+=m.i.length;return o};
  this.P=P.map(p=>[put(p.n),put(p.f),put(p.d)]);this.K=K.L.map(q=>({s:q.s,big:put(q.big),small:q.small.i.length?put(q.small):null}));
  this.vb=g.buf(nv*24,'vertex');this.ib=g.buf(ni*4,'index');for(const[o,a]of vs)if(a.byteLength)g.d.queue.writeBuffer(this.vb,o,a);for(const[o,a]of is)if(a.byteLength)g.d.queue.writeBuffer(this.ib,o,a);
  this.bN=g.buf(CAP*32,'storage');for(const t of T){t.R=Math.hypot(t.w,t.d);t.H=t.hero?388:PROTO[t.k].h;t.u=201+Math.floor(t.seed*799)}
  // 看板の文字は、見る人の書体で変わらないよう1枚の絵にしてある(paintSigns を変えたら描き直す)。読めない時はその場で描く
  const c=await fetch(new URL('./signs.jpg',import.meta.url)).then(r=>r.ok?r.blob():Promise.reject()).then(b=>createImageBitmap(b)).catch(()=>paintSigns());this.tS=g.tex(4096,2048,'rgba8unorm-srgb',{mips:12});g.d.queue.copyExternalImageToTexture({source:c},{texture:this.tS},[4096,2048]);g.mips(this.tS);
  const M=lightmap(this.C,T,K.lights),D=new Uint16Array(M.A.length);for(let i=0;i<D.length;i++)D[i]=half(M.A[i]);this.tM=g.tex(M.W,M.H,'rgba16float');g.d.queue.writeTexture({texture:this.tM},D,{bytesPerRow:M.W*8,rowsPerImage:M.H},[M.W,M.H]);
  this.lit=K.lights;this.info={棟:T.length,頂点MB:+(nv*24/1e6).toFixed(1),索引:ni,秒:+((performance.now()-T0)/1e3).toFixed(1)}}
 pipes(l0,V6,gt){const g=this.g,R=this.R,cube=t=>t.createView({dimension:'cube'});R.tMap=this.tM;const fg=s=>g.bind(R.l0,R.uF,g.lin,g.cl,g.cmp,R.tNoise,R.tVol,R.tMap,cube(R.sky),cube(R.spec),cube(R.irr),s.createView({dimension:'2d-array'}),R.uL);R.g0=fg(R.shT);R.g0s=fg(R.shD);
  const l1=g.lay('r a a t t'),l2=g.lay('r t'),m=g.mod(cityCode(R.sh('PROPS',W.PROPS)),'night-city'),mk=(fs,cull)=>g.rend({label:'night '+fs,module:m,vs:'vsN',fs,layouts:[l0,l1,l2],buffers:V6,targets:gt,depth:{},cull});
  this.pT=mk('fsN','back');this.pK=mk('fsN','none');this.pA=mk('fsNA','none');this.gN=g.bind(l2,this.bN,this.tS);
  const rf=cull=>g.rend({label:'night refl',module:m,vs:'vsR',fs:'fsR',layouts:[l0,l1,l2],buffers:V6,targets:['rgba16float'],depth:{},cull});this.pRt=rf('front');this.pRk=rf('none');
  const ls=g.lay('r u'),sm=COMMON+`struct NI{p:vec4f,a:vec4f};@group(1)@binding(0)var<storage,read> NS:array<NI>;@group(1)@binding(1)var<uniform> C:vec4u;@vertex fn vs(@location(0)p:vec3f,@builtin(instance_index)k:u32)->@builtin(position)vec4f{let M=NS[k];let c=cos(M.p.w);let s=sin(M.p.w);let w=vec3f(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+M.p.xyz;return F.cas[C.x]*vec4f(w-F.cam.xyz,1);}@fragment fn fs(){}`;
  this.pS=g.rend({label:'night shadow',code:R.sh('NSH',sm),layouts:[l0,ls],buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}],depth:{write:true,cmp:'less',bias:2,slope:1.8}});this.gS=[0,1,2].map(i=>g.bind(ls,this.bN,g.buf(16,'uniform',new Uint32Array([i,0,0,0]))));
  this.lW=g.lay('t t t d');const add={color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'one'}};this.pW=g.rend({label:'night wet',code:R.sh('NWET',COMMON+VS_FULL+WETFS),layouts:[l0,this.lW],targets:[{format:'rgba16float',blend:add}]});
  this.lR=g.lay('d');this.pR=g.rend({label:'night rain',code:R.sh('NRAIN',COMMON+RAIN),layouts:[l0,this.lR],targets:[{format:'rgba16float',blend:add}],topo:'triangle-strip'})}
 resize(){const R=this.R,g=this.g;if(!this.lW)return;for(const t of[this.tR,this.tRd])t?.destroy();const w=Math.max(16,R.rw>>1),h=Math.max(16,R.rh>>1);this.tR=g.tex(w,h,'rgba16float');this.tRd=g.tex(w,h,'depth32float');this.bW=g.bind(this.lW,this.tR,R.gN,R.gM,R.dp);this.bR=g.bind(this.lR,R.dp)}
 begin(e,S,vpn){const cam=S.cam.p,g=this.g,R=this.R,m=vpn,I=this.inst,T=this.T;
  const pl=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>{const v=[0,1,2,3].map(j=>m[3+j*4]+(a?a*m[j*4]:b*m[1+j*4])),l=Math.hypot(v[0],v[1],v[2]);return v.map(x=>x/l)});
  const seeB=(lo,hi)=>{for(const a of pl){const x=(a[0]>0?hi[0]:lo[0])-cam[0],y=(a[1]>0?hi[1]:lo[1])-cam[1],z=(a[2]>0?hi[2]:lo[2])-cam[2];if(a[0]*x+a[1]*y+a[2]*z+a[3]<0)return false}return true};
  // 棟を「見える・映る・影を落とす」に分け、型と段ごとにまとめる
  const nP=this.P,V=nP.map(()=>[[],[],[]]),M=nP.map(()=>[[],[]]),H=[0,1,2].map(()=>nP.map(()=>[])),lo=[0,0,0],hi=[0,0,0];const cs=R.csph,low=cam[1]<190;
  for(const t of T){const dx=t.x-cam[0],dz=t.z-cam[2],D=Math.max(0,Math.hypot(dx,dz)-t.R);if(D>END)continue;const h=t.H+(t.hero?70:34);lo[0]=t.x-t.R;hi[0]=t.x+t.R;lo[2]=t.z-t.R;hi[2]=t.z+t.R;lo[1]=0;hi[1]=h;const dy=Math.max(0,cam[1]-h),q=Math.hypot(D,dy);
   if(seeB(lo,hi))V[t.k][q<NEAR?0:q<FAR?1:2].push(t);if(low&&D<1150){lo[1]=9.3-h;hi[1]=9;if(seeB(lo,hi))M[t.k][D<260?0:1].push(t)}
   for(let i=0;i<3;i++){const[c,r]=cs[i];if(Math.hypot(t.x-c[0],t.z-c[2])<r+t.R+h*.9)H[i][t.k].push(t)}}
  let n=1;I.fill(0,0,8);const L=A=>{const b=n;for(const t of A){if(n>=CAP)break;const o=n*8;I[o]=t.x;I[o+1]=4.6;I[o+2]=t.z;I[o+3]=t.yaw;I[o+4]=t.u;I[o+5]=t.H;n++}return[b,n-b]};
  this.dV=[];for(const l of[0,1,2])V.forEach((q,k)=>{if(q[l].length){if(l===0)q[0].sort((a,b)=>a.R-b.R);this.dV.push([this.P[k][l],...L(q[l]),l])}});
  this.dH=H.map((A,i)=>A.map((q,k)=>q.length?[this.P[k][i===2?2:1],...L(q)]:null).filter(Boolean));const dM=[];M.forEach((q,k)=>{for(const l of[0,1])if(q[l].length)dM.push([this.P[k][l+1],...L(q[l])])});
  g.d.queue.writeBuffer(this.bN,0,I,0,n*8);
  const dB=b=>{let q=0;for(let i=0;i<3;i++){const v=Math.max(b.lo[i]-cam[i],0,cam[i]-b.hi[i]);q+=v*v}return Math.sqrt(q)};this.dK=[];this.dKs=[];const kM=[];for(const q of this.K){const b=q.big;if(b.n){const d=dB(b);if(d<3400){if(seeB(b.lo,b.hi))this.dK.push([b,d]);if(low&&d<900)kM.push(b)}this.dKs.push([b,d])}const s=q.small;if(s?.n&&dB(s)<620&&seeB(s.lo,s.hi))this.dK.push([s,0])}
  // 路面に映る街
  if(low&&this.tR){const p=e.beginRenderPass({colorAttachments:[{view:this.tR.createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}],depthStencilAttachment:{view:this.tRd.createView(),depthLoadOp:'clear',depthStoreOp:'discard',depthClearValue:0}});p.setBindGroup(0,R.g0);p.setBindGroup(1,R.gS);p.setBindGroup(2,this.gN);this.geo(p);p.setPipeline(this.pRt);for(const[m,b,c]of dM)p.drawIndexed(m.n,c,m.fi,m.bv,b);p.setPipeline(this.pRk);for(const m of kM)p.drawIndexed(m.n,1,m.fi,m.bv,0);p.end()}
  this.st={棟:n-1,描画:this.dV.length+this.dK.length}}
 geo(p){p.setVertexBuffer(0,this.vb);p.setIndexBuffer(this.ib,'uint32')}
 shadow(p,i,hit){this.geo(p);p.setPipeline(this.pS);p.setBindGroup(1,this.gS[i]);for(const[m,b,c]of this.dH[i])p.drawIndexed(m.n,c,m.fi,m.bv,b);for(const[m,d]of this.dKs)if(d<[90,420,900][i]&&hit(m.lo,m.hi))p.drawIndexed(m.n,1,m.fi,m.bv,0)}
 gbuf(p){let t=0;this.geo(p);p.setBindGroup(1,this.R.gS);p.setBindGroup(2,this.gN);p.setPipeline(this.pT);for(const[m,b,c]of this.dV){p.drawIndexed(m.n,c,m.fi,m.bv,b);t+=m.n/3*c}p.setPipeline(this.pK);for(const[m]of this.dK){p.drawIndexed(m.n,1,m.fi,m.bv,0);t+=m.n/3}
  p.setPipeline(this.pA);for(const[m,b,c,l]of this.dV)if(l===0&&m.na)p.drawIndexed(m.na,c,m.fi+m.n,m.bv,b);this.R.stats.tri+=t}
 after(e,ca){const R=this.R,p=e.beginRenderPass({colorAttachments:[ca(R.hdr,null)]});p.setPipeline(this.pW);p.setBindGroup(0,R.g0);p.setBindGroup(1,this.bW);p.draw(3);p.end()}
 fx(p){if(!(this.rain>.02))return;p.setPipeline(this.pR);p.setBindGroup(1,this.bR);p.draw(4,Math.min(4200,Math.ceil(this.rain*4200)))}
}
