// 機体「二枚刃」の読み込みと可動部。形は tools/jet_build.mjs が作る assets/jet_mesh.bin
import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,damp,smooth,qmul,qaxis,qrot,qlook,mix3}from'./math.js';import{STAGE}from'./stage.js';
// 噴射の出口(機体座標)。FX はこの位置と半径を使う
export const JET_NOZZLE={x:1.28,y:-.10,z:7.62,r:[.52,.66]};
const D=Math.PI/180,BLADE=[44,35,23,9,-4,-12.6],VENT=[19,15,8,0,0,0],GLOW=[.16,.9,2.4,4.5,7.5,11],OPEN=[.075,.055,.03,.0,-.03,-.055];
let RIG=null;
export async function loadJet(g){const r=await fetch(new URL('../assets/jet_mesh.bin',import.meta.url));if(!r.ok&&r.status)throw Error('機体を読み込めません: '+r.status);
 const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),L=new DataView(b).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,L))),v0=4+L,i0=v0+H.nv*24,ix=new Uint32Array(b,i0,H.ni),at0=i0+H.ni*4;RIG=H.rig;
 const part=n=>{const[a,c,d,e]=H.parts[n];return{v:new Uint8Array(b,v0+a*24,c*24),i:ix.subarray(d,d+e),n:c}},M={};
 // 左半分は鏡像で足す(x と法線の x を反転)
 const mir=p=>{const o=new Uint8Array(p.v.length*2);o.set(p.v);o.set(p.v,p.v.length);const w=new DataView(o.buffer);for(let k=p.n;k<p.n*2;k++){w.setFloat32(k*24,-w.getFloat32(k*24,true),true);w.setInt16(k*24+12,-w.getInt16(k*24+12,true),true)}const i=new Uint32Array(p.i.length*2);i.set(p.i);for(let k=0;k<p.i.length;k++)i[p.i.length+k]=p.i[k]+p.n;return{v:o,i,n:p.n*2}};
 for(const n in H.parts)M[n]=part(n);for(const n of['body','bodyF'])M[n]=mir(M[n]);
 const mb=m=>({v:g.buf(m.v.byteLength,'vertex',m.v),i:g.buf(m.i.byteLength,'index',m.i),n:m.i.length,jp:true}),o={};for(const n in M)if(M[n].i.length)o[n==='missile'?n:'j_'+n]=mb(M[n]);
 // 残像(自己ベスト)と、部品を分けずに描く場面のための1体まとめ
 const rig=new JetRig(),list=[];rig.st=2;rig.b=[BLADE[3]*D,BLADE[3]*D];rig.pose((k,p,q,s)=>{if(!k.endsWith('F')&&k!=='j_cyl'&&k!=='j_rod')list.push([M[k.slice(2)],p,q,s])});let nv=0,ni=0;for(const[m]of list){nv+=m.n;ni+=m.i.length}const V=new Uint8Array(nv*24),I=new Uint32Array(ni),W=new DataView(V.buffer);let vo=0,io=0;
 for(const[m,p,q,s]of list){V.set(m.v,vo*24);for(let k=0;k<m.n;k++){const e=(vo+k)*24,P=add(qrot(q,[W.getFloat32(e,true)*s[0],W.getFloat32(e+4,true)*s[1],W.getFloat32(e+8,true)*s[2]]),p);for(let a=0;a<3;a++)W.setFloat32(e+a*4,P[a],true);let x=W.getInt16(e+12,true)/32767,y=W.getInt16(e+14,true)/32767,z=1-Math.abs(x)-Math.abs(y);if(z<0){const X=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(x))*(y>=0?1:-1);x=X}const n=qrot(q,norm([x*s[0],y,z])),t=Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2]);x=n[0]/t;y=n[1]/t;if(n[2]<0){const X=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(x))*(y>=0?1:-1);x=X}W.setInt16(e+12,Math.round(x*32767),true);W.setInt16(e+14,Math.round(y*32767),true)}for(let k=0;k<m.i.length;k++)I[io+k]=m.i[k]+vo;vo+=m.n;io+=m.i.length}
 o.jet=mb({v:V,i:I});
 let atlas=null;if(H.atlas){const[w,h]=H.atlas;atlas={w,h,d:new Uint8Array(b,at0,w*h)}}return{m:o,atlas}}
const mq=q=>[q[0],-q[1],-q[2],q[3]],I4=[0,0,0,1],S1=[1,1,1],SM=[-1,1,1];
export class JetRig{
 constructor(){this.st=0;this.b=[BLADE[0]*D,BLADE[0]*D];this.bv=[0,0];this.el=[0,0];this.nz=[0,0];this.open=OPEN[0];this.vt=VENT[0]*D;this.bk=0;this.fl=0;this.heat=0;this.ls=null;this.lr=null;this.rr=0;this.col=STAGE[0].c.slice();this.lv=GLOW[0];this.t=0}
 // sim.stage がない間は速度から補う
 stage(s){if(Number.isInteger(s.stage))return clamp(s.stage,0,5);let k=0;while(k<5&&s.v>=STAGE[k+1].v-20)k++;return k}
 step(dt,s,time){if(!(dt>0))return;this.t=time;const n=this.stage(s),br=!!(s.braking??s.hiG)&&!(s.dead>0);if(this.ls!==null&&n>this.ls)this.fl=1;this.ls=n;this.fl=damp(this.fl,0,3.2,dt);this.st=damp(this.st,n,7,dt);
  const roll=s.roll||0,yr=clamp((s.yr||0)/.9,-1.4,1.4),pr=clamp((s.pr||0)/.7,-1.2,1.2);if(this.lr===null)this.lr=roll;this.rr=damp(this.rr,clamp((roll-this.lr)/dt/4,-1,1),12,dt);this.lr=roll;const rl=clamp(yr*.55+this.rr*.9,-1.3,1.3);
  // 刃: ばねで動く。閉じ切りで止まる。ブレーキで一気に起きる
  const lo=BLADE[5]*D;for(let i=0,h=Math.min(dt,.05)/4;i<4;i++)for(const k of[0,1]){const sg=k?-1:1,tg=br?Math.max(50*D,BLADE[n]*D):BLADE[n]*D+(n<5?-sg*rl*7*D:0),K=br?260:150,C=br?21:15;this.bv[k]+=((tg-this.b[k])*K-this.bv[k]*C)*h;this.b[k]+=this.bv[k]*h;if(this.b[k]<lo){this.b[k]=lo;this.bv[k]*=-.25}if(this.b[k]>56*D){this.b[k]=56*D;this.bv[k]=0}}
  for(const k of[0,1]){const sg=k?-1:1;this.el[k]=damp(this.el[k],clamp(-pr*.34-sg*rl*.30-(br?.16:0),-Math.min(.42,.07+(this.b[k]-lo)*1.1),.42),16,dt)}
  this.nz[0]=damp(this.nz[0],-pr*.12,11,dt);this.nz[1]=damp(this.nz[1],yr*.10,11,dt);this.open=damp(this.open,br?.09:lerp(OPEN[Math.floor(this.st)],OPEN[Math.min(5,Math.floor(this.st)+1)],this.st%1)-this.fl*.03,9,dt);this.vt=damp(this.vt,br?VENT[0]*D:VENT[n]*D,8,dt);this.bk=damp(this.bk,br?1:0,br?15:9,dt);
  this.heat=damp(this.heat,br?.12:n/5,5,dt);this.col=mix3(this.col,STAGE[n].c,1-Math.exp(-9*dt));this.lv=damp(this.lv,GLOW[n],6,dt)}
 // 部品の置き方(機体座標)を1つずつ渡す
 pose(f){const R=RIG,both=(k,p,q,s=S1)=>{f(k,p,q,s);f(k,[-p[0],p[1],p[2]],mq(q),[-s[0],s[1],s[2]])},one=(e,k,p,q,s=S1)=>e?f(k,[-p[0],p[1],p[2]],mq(q),[-s[0],s[1],s[2]]):f(k,p,q,s);
  f('j_body',[0,0,0],I4,S1);f('j_bodyF',[0,0,0],I4,S1);f('j_dec',[0,0,0],I4,S1);f('j_decF',[0,0,0],I4,S1);const up=(a)=>dot(cross(a,[0,0,1]),[.3,1,0])>0?1:-1;
  for(const e of[0,1]){const qb=qaxis([0,0,1],this.b[e]);one(e,'j_blade',R.blade.o,qb);one(e,'j_bladeF',R.blade.o,qb);one(e,'j_bladeD',R.blade.o,qb);
   for(const a of R.arm){const E=add(R.blade.o,qrot(qb,a.on)),v=sub(E,a.base),L=len(v),q=qlook(v,0,[0,0,1]);one(e,'j_cyl',a.base,q,[1,1,.66]);one(e,'j_rod',a.base,q,[1,1,L])}
   one(e,'j_elev',R.elev.o,qaxis(R.elev.ax,this.el[e]));
   for(const v of R.vent)one(e,'j_vent',v.o,qaxis(v.ax,this.vt*up(v.ax)));
   {const q=qaxis(R.brk.ax,this.bk*52*D*up(R.brk.ax));one(e,'j_brk',R.brk.o,q);if(this.bk>.02){const E=add(R.brk.o,qrot(q,R.brkArm.on)),v=sub(E,R.brkArm.base),L=len(v),ql=qlook(v,0,[0,0,1]);one(e,'j_cyl',R.brkArm.base,ql,[.8,.8,L*.9]);one(e,'j_rod',R.brkArm.base,ql,[.8,.8,L])}}
   // 噴射口の首振りは左右とも同じ向き
   const qn=qmul(qaxis([1,0,0],this.nz[0]),qaxis([0,1,0],e?-this.nz[1]:this.nz[1]));one(e,'j_noz',R.noz,qn);const P=R.petal,qo=qaxis([1,0,0],this.open);for(let k=0;k<P.n;k++){const qz=qaxis([0,0,1],-(k+.5)/P.n*Math.PI*2),o=add(R.noz,qrot(qn,qrot(qz,[0,P.r,P.z])));one(e,'j_petal',o,qmul(qn,qmul(qz,qo)))}}}
 draw(R,J){const q=J.q,p=J.p,pq=J.pq||q,pp=J.pp||p,by=new Map(),near=Math.hypot(...sub(R.cam,p))<17.5;this.pose((k,a,b,s)=>{if(k.endsWith('F')&&!near)return;(by.get(k)||by.set(k,[]).get(k)).push([a,b,s])});
  const top=this.st>4.5?1+.38*Math.sin(this.t*10.5)*(this.st-4.5)*2:1,l=this.lv*top*(1+this.fl*2.2),c=mix3(this.col,[1,1,1],this.fl*.45),t=[c[0]*l,c[1]*l,c[2]*l,sat(this.heat+this.fl*.3)*.45];
  for(const[k,L]of by)R.batch(k,()=>{for(const[a,b,s]of L)R.inst(add(p,qrot(q,a)),qmul(q,b),s,add(pp,qrot(pq,a)),qmul(pq,b),s,t)})}}
