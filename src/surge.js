// 点火(速度の段階が上がった瞬間)の時間割と、追尾・発進・ゴールのカメラ。画面へ渡す値(F.sg)もここで作る
import{add,sub,mul,mad,dot,cross,norm,lerp,clamp,sat,smooth,damp,qrot,qlook,qslerp,qmul,qaxis,dist,mix3}from'./math.js';import{STAGE}from'./stage.js';
// 段階ごとの噴射 [長さm, 太さm, 衝撃波の間隔m, 芯, 乱れ, らせんと放電, 衝撃波の強さ, 火の粉/秒, 光の強さ, 光の届く距離m]
export const PLUME=[
[6.0,.44,1.5,.50,1.7,0,.12,0,900,52],
[9.5,.50,1.35,1.1,1.1,0,.75,0,2200,72],
[14,.42,2.1,2.0,.55,0,1.15,0,3900,92],
[18,.48,3.1,2.4,.50,.62,.95,30,5200,108],
[23,.50,4.3,2.7,.70,1.15,1.0,90,5000,120],
[31,.58,6.2,3.6,.85,1.7,1.35,240,5800,140]];
const FORCE=[.45,.62,.76,.92,1.12,1.6]; // その段階へ上がった時の点火の強さ
export const PULL=.08; // 溜めの長さ(秒)。音はこのあとの点火に合わせる
export const INTRO=3.2; // 秒読みの長さ。introPose(J,INTRO) が発進前のカメラの出だし
// 発進前のカメラの位置・向き・画角。タイトルからは introPose(J) の姿勢へつなぐ。cd=発進までの秒
export function introPose(J,cd=INTRO){const x=sat((INTRO-cd)/(INTRO-.25)),e=smooth(0,1,x),f=norm([J.f[0],0,J.f[2]]),r=norm(cross(f,[0,1,0])),a=lerp(2.62,.0,Math.pow(e,1.15)),R=lerp(11.5,21,smooth(.35,1,x)),h=lerp(-.9,5.4,smooth(.30,1,x));
 const p=add(J.p,add(add(mul(f,-Math.cos(a)*R),mul(r,Math.sin(a)*R)),[0,h,0]));return{p,l:mad(J.p,f,lerp(1.5,30,smooth(.55,1,x))),roll:(1-e)*.10,fov:lerp(.62,.95,e),w:1-smooth(.62,1,x),x,get q(){return qlook(norm(sub(this.l,p)),this.roll)}}}
export class Surge{
 constructor(){this.sg=new Float32Array(48);this.reset()}
 reset(n=0){Object.assign(this,{n,nf:n,t:9,K:0,lit:true,small:false,col:STAGE[n].c.slice(),pl:PLUME[n].slice(),fk:0,fv:0,lag:0,lv:0,hold:0,flare:0,pull:0,blur:0,rf:1.4,ca:0,spool:1,heat:0,gust:[0,0,0],hd:[0,0],fin:-1,P0:null});return this}
 // 飛行側が段階を出すまでの間は、速さから段階を補う
 stageOf(sim,dt){if(sim.stage!==undefined)return sim.stage;this.hold-=dt;const th=i=>(STAGE[i-1].v+STAGE[i].v)/2;if(this.hold<=0){if(this.n<5&&sim.v>th(this.n+1)){this.hold=.5;return this.n+1}if(this.n>0&&sim.v<th(this.n)-28){this.hold=.3;return this.n-1}}return this.n}
 fire(K,small=false){if(this.t<PULL+.12&&K<=this.K)return;this.K=K;this.t=0;this.lit=false;this.small=small}
 update(dt,sim,J,fx,alive,race=true){const s=alive?this.stageOf(sim,dt):0;if(s>this.n&&alive){this.n=s;this.fire(FORCE[s]*(race?1:.55))}else if(s<this.n){this.n=s;this.down=.45}
  this.t+=dt;const u=this.t-PULL,K=this.K;this.pull=this.t<PULL?smooth(0,PULL,this.t)*Math.min(1,K*1.4):this.t<PULL+.03?1-(this.t-PULL)/.03:0;
  if(!this.lit&&u>=0){this.lit=true;this.flare=Math.min(1.35,.55+K*.55);this.lv+=K*62;this.fv+=K*5.4;if(alive)fx?.ignite?.(J,K,this.n,this.small)}
  // 色と形は点火の瞬間に一気に切り替わる。下がる時だけなだらかに戻す
  if(this.lit){const c=STAGE[this.n].c,p=PLUME[this.n],k=this.down>0?1-Math.exp(-7*dt):1;this.col=this.col.map((v,i)=>lerp(v,c[i],k));this.pl=this.pl.map((v,i)=>lerp(v,p[i],k));this.nf=this.n>this.nf?damp(this.nf,this.n,9,dt):damp(this.nf,this.n,3,dt)}this.down=Math.max(0,(this.down||0)-dt);
  this.flare=damp(this.flare,0,u>0?4.6:0,dt);const end=.34+.20*K;this.blur=u>0?K*smooth(0,.035,u)*Math.pow(1-smooth(.10,end+.12,u),1.4):0;this.rf=lerp(.05,1.25,Math.pow(sat((u-.09)/end),1.15));this.ca=u>0?sat(K*.85)*Math.exp(-u*3.2):0;
  // 置いていかれて追いつく: 弱く減衰するばね。画角も同じ
  for(let i=0;i<2;i++){const h=dt/2;this.lv+=(-88*this.lag-10.5*this.lv)*h;this.lag+=this.lv*h;this.fv+=(-70*this.fk-11.5*this.fv)*h;this.fk+=this.fv*h}
  this.heat=damp(this.heat,0,6,dt);this.gust=this.gust.map(v=>damp(v,0,3.6,dt))}
 // 爆発の横を通った時。p=爆心 a=強さ
 near(p,cam,heat,push,shk){const v=norm(sub(p,cam.p)),r=qrot(cam.q,[1,0,0]),u=qrot(cam.q,[0,1,0]),x=dot(v,r),y=-dot(v,u),l=Math.hypot(x,y)||1;if(heat>this.heat){this.heat=heat;this.hd=[x/l,y/l]}if(push>0){this.gust=add(this.gust,mul(v,-push));cam.sh=Math.max(cam.sh||0,Math.min(1.3,shk))}}
 // 画面へ渡す値
 pack(cam,J,sim,asp,shocks,shk=1){const g=this.sg,p=this.pl,k=.35+.65*Math.min(1,shk),b=this.blur*k,t=Math.tan(cam.fov/2),pj=v=>{const f=qrot(cam.q,[0,0,-1]),r=qrot(cam.q,[1,0,0]),u=qrot(cam.q,[0,1,0]),w=dot(v,f);return w<.05?[.5,.5]:[.5+dot(v,r)/(w*t*asp)*.5,.5-dot(v,u)/(w*t)*.5]};
  g.set([...this.col,this.nf,p[0]*(.35+.65*this.spool),p[1],p[2],p[3]*(.3+.7*this.spool),p[4],p[5],p[6],this.flare,b,this.rf,this.ca,this.pull],0);const a=pj(sub(J.p,cam.p)),c=pj(sim.vd||J.f);g.set([...a,clamp(c[0],.22,.78),clamp(c[1],.25,.75),...this.hd,this.heat,sat(this.nf/5)*k],16);g.fill(0,24);(shocks||[]).slice(0,3).forEach((s,i)=>g.set([...s.p,s.r,s.a,s.w,0,s.t],24+i*8));const z=this.rig?.nz||[0,0],e=this.ax=qrot(J.q||[0,0,0,1],qrot(qmul(qaxis([1,0,0],z[0]),qaxis([0,1,0],z[1])),[0,0,1]));g[30]=e[0];g[38]=e[1];g[46]=e[2];return g}
 light(J){const p=this.pl,m=Math.max(...this.col),f=(1+this.flare*2.2)*(1-.8*this.pull)*(.25+.75*this.spool);return{p:mad(J.p,J.f,-11),r:p[9]*(1+this.flare*.5),c:this.col.map(v=>v/m*p[8]*f)}}
 // --- 追尾カメラ: 機体の後ろに弾性で付き、曲がる先を先に見せる ---
 chase(cam,J,sim,dt,cut){const f=J.f,up=[0,1,0],n=this.nf,brk=sim.braking??sim.hiG;const vd=sim.vd;cam.lf=f;cam.d=cut||!cam.d?f:norm(mix3(cam.d,norm(add(mul(f,.62),mul(vd,.38))),1-Math.exp(-10.5*dt)));if(cut){this.lag=this.lv=this.fk=this.fv=0}
  cam.di=cut?20.5:damp(cam.di||20.5,20+n*.75-(brk?3.2:0)-this.pull*0,5,dt);const d=cam.d,rt=norm(cross(d,up)),u=cross(rt,d),di=Math.max(13,cam.di+this.lag-this.pull*1.3);cam.rl=cut?0:damp(cam.rl||0,clamp(sim.yr/.9,-1.4,1.4)*.40,5,dt);
  let p=add(mad(J.p,d,-di),mul(u,5.4+this.lag*.10));cam.lat=cut?0:damp(cam.lat||0,sim.yr*3.4,4,dt);p=add(mad(p,rt,-cam.lat),this.gust);
  for(let i=0;i<5&&sim.solid(p)<2.2;i++)p=mix3(p,mad(J.p,u,3.2),.30);p[1]=Math.max(p[1],2);
  const tgt=mad(mad(J.p,d,62),u,6.2),ld=norm(sub(mad(tgt,rt,cam.lat*1.2),p)),fb=1.03+n*.050;cam.fb=cut?fb:damp(cam.fb||fb,fb,6,dt);cam.p=p;cam.q=qlook(ld,cam.rl);cam.fov=clamp(cam.fb+this.fk-this.pull*.075,.8,1.62)}
 // 揺れ。続く揺れは小さく、出来事の揺れは短く
 shake(cam,time,sim,k){const n=(a,b)=>Math.sin(time*a+b)*.6+Math.sin(time*a*1.93+b*2.1)*.4,a=((cam.sh||0)**2*(cam.rk??.030)+this.nf*.00022+(sim.skim||0)*.0012+this.blur*.0045)*k;cam.q=qmul(cam.q,qmul(qaxis([1,0,0],n(61,0)*a),qmul(qaxis([0,1,0],n(53,2)*a),qaxis([0,0,1],n(47,4)*a*1.3))))}
 // --- 発進前: 機首の低い所から横を回り、噴射口の後ろへ着く。0.25秒前には追尾と同じ位置 ---
 intro(cam,J,cd){const o=introPose(J,cd),x=o.x,w=o.w;this.spool=.12+.10*Math.sin(x*9)*x+.95*Math.pow(smooth(.62,1,x),2);if(w<=0)return;cam.p=mix3(cam.p,o.p,w);cam.q=qslerp(cam.q,qlook(norm(sub(o.l,cam.p)),o.roll),w);cam.fov=lerp(cam.fov,o.fov,w)}
 // --- ゴール: カメラだけが門のそばに残り、機体が光の輪を抜けて遠ざかる ---
 finish(cam,J,dt,sdt=dt){if(this.fin<0){this.fin=0;this.cv=mul(J.f,Math.max(200,J.v)*.92);this.cp=cam.p.slice();this.cq=cam.q.slice();this.f0=cam.fov}this.fin+=dt;const t=this.fin;this.cv=mul(this.cv,Math.exp(-9*sdt));this.cp=add(this.cp,mul(this.cv,sdt));this.cp[1]=Math.max(3,this.cp[1]+dt*lerp(9,2,sat(t)));cam.p=this.cp;const D=dist(cam.p,J.p);cam.q=qslerp(cam.q,qlook(norm(sub(mad(J.p,[0,1,0],2),cam.p))),1-Math.exp(-7*dt));cam.fov=damp(cam.fov,clamp(24/D*2.2,.36,1.15),2.6,dt);return t<4.5}
}
