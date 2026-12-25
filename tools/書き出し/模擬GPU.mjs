// 絵を描かずにゲームの計算だけを進めるための、何もしないGPU。boot.mjs より先に読み込む。画面の席を使わず、同時に何本でも動かせる
const none=()=>{},mk=o=>new Proxy(o,{get:(t,k)=>k in t?t[k]:typeof k==='symbol'||k==='then'?undefined:none}),bits=(...n)=>Object.fromEntries(n.map((k,i)=>[k,1<<i]));
const def=(k,v)=>Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
def('GPUBufferUsage',bits('MAP_READ','MAP_WRITE','COPY_SRC','COPY_DST','INDEX','VERTEX','UNIFORM','STORAGE','INDIRECT','QUERY_RESOLVE'));def('GPUTextureUsage',bits('COPY_SRC','COPY_DST','TEXTURE_BINDING','STORAGE_BINDING','RENDER_ATTACHMENT'));def('GPUShaderStage',bits('VERTEX','FRAGMENT','COMPUTE'));def('GPUMapMode',bits('READ','WRITE'));
class Buf{constructor(d){this.size=d.size;this.usage=d.usage}getMappedRange(o=0,n=this.size-o){return new ArrayBuffer(n)}async mapAsync(){}unmap(){}destroy(){}}
class Tex{constructor(d){const s=Array.isArray(d.size)?d.size:[d.size.width,d.size.height,d.size.depthOrArrayLayers];this.width=s[0];this.height=s[1]||1;this.depthOrArrayLayers=s[2]||1;this.format=d.format;this.mipLevelCount=d.mipLevelCount||1;this.dimension=d.dimension||'2d'}createView(){return mk({})}destroy(){}}
class Queue{}Object.assign(Queue.prototype,{writeBuffer:none,writeTexture:none,submit:none,copyExternalImageToTexture:none,async onSubmittedWorkDone(){}});
def('GPUBuffer',Buf);def('GPUTexture',Tex);def('GPUQueue',Queue);
const pass=()=>mk({}),enc=()=>mk({beginRenderPass:pass,beginComputePass:pass,finish:()=>({})}),lim=new Proxy({},{get:()=>2**30}),pipe=()=>mk({getBindGroupLayout:()=>mk({})});
const dev=mk({queue:new Queue(),lost:new Promise(none),limits:lim,features:new Set(),createBuffer:d=>new Buf(d),createTexture:d=>new Tex(d),createSampler:()=>({}),createShaderModule:()=>({getCompilationInfo:async()=>({messages:[]})}),createCommandEncoder:enc,
 createBindGroupLayout:()=>({}),createBindGroup:()=>({}),createPipelineLayout:()=>({}),createRenderPipeline:pipe,createComputePipeline:pipe,createRenderPipelineAsync:async()=>pipe(),createComputePipelineAsync:async()=>pipe(),createQuerySet:()=>mk({}),createRenderBundleEncoder:enc,popErrorScope:async()=>null,addEventListener:none});
Object.defineProperty(navigator,'gpu',{value:{requestAdapter:async()=>({features:new Set(),limits:lim,info:{},requestDevice:async()=>dev}),getPreferredCanvasFormat:()=>'bgra8unorm'},configurable:true,writable:true});
// 配信を立てずに済むよう、ゲームが読むファイルはフォルダから直接渡す
const F0=globalThis.fetch,ROOT=new URL('../../',import.meta.url);globalThis.fetch=async(u,o)=>{const q=new URL(String(u?.url||u),location.href);if(q.hostname!=='localhost'&&q.protocol!=='file:')return F0(u,o);const p=q.protocol==='file:'?q:new URL(q.pathname.slice(1),ROOT);try{return new Response(await Deno.readFile(p))}catch{return new Response(null,{status:404})}};
