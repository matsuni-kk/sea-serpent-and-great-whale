// すぐ横を抜ける建物・橋・障害物・風車を見つける。音の山が真横に来るよう、抜ける少し前に知らせる
import{dot}from'./math.js';
export class Pass{
 constructor(sim){this.sim=sim;this.done=new Map();this.t=0}
 reset(){this.done.clear()}
 // 戻り値: {big, side:-1〜1, d, up}
 scan(dt,rt){const S=this.sim,p=S.p,f=S.vd,v=S.v,o=[];if(v<160)return o;this.t+=dt;const step=v*dt*1.7+3;let near=null;
  const test=(id,x,y,z,w,h,lead)=>{const q=v*lead,ax=x-p[0]-f[0]*q,ay=y-p[1]-f[1]*q,az=z-p[2]-f[2]*q,al=ax*f[0]+az*f[2]+ay*f[1];if(al>0||al<-step)return;const r=ax*rt[0]+az*rt[2]+ay*rt[1],d=Math.max(0,Math.hypot(Math.max(0,Math.abs(r)-w),Math.max(0,Math.abs(ay)-h)));if(d>90)return;if(this.t-(this.done.get(id)??-9)<2)return;this.done.set(id,this.t);if(!near||d<near.d)near={big:w>6||h>25,side:Math.max(-1,Math.min(1,r/Math.max(12,Math.abs(r)))),d,up:Math.max(-1,Math.min(1,ay/40)),over:Math.abs(r)<w}};
  if(S.bx){const seen=new Set();for(let i=Math.floor((p[0]-100)/64);i<=Math.floor((p[0]+100)/64);i++){const A=S.bx.get(i);if(A)for(const b of A)if(!seen.has(b)){seen.add(b);if(Math.abs(b.z-p[2])<160)test(b,b.x,b.y,b.z,Math.min(b.hu,b.hl),b.hv,.16)}}}
  for(const b of S.lay.obs)if(b.alive>0&&Math.abs(b.s-S.s)<260)for(const k of b.pc)if(k.a)test(k,k.x,k.y,k.z,k.rad,k.rad,.12);
  for(const b of S.lay.turb||[])test(b,b.x,b.y,b.z,14,40,.16);if(near)o.push(near);return o}}
