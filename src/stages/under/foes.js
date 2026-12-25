// 地下の敵の動き。羽虫=光に群れる。光がなければ自機へ寄って噛みつく / 待ち伏せ=光を嫌う。暗い所で近づくと跳びかかる / 百足=岩の壁を渡る大型機
import{add,sub,mul,mad,norm,cross,dist,lerp,clamp,sat,smooth,damp}from'../../math.js';import{ATT,lum}from'./crystal.js';
const cl3=(e,G,w,m,dt)=>{for(let k=0;k<3;k++){let a=(G[k]-e.x[k])*w*w-e.u[k]*2*w*.9;a=clamp(a,-m,m);e.u[k]+=a*dt;e.x[k]+=e.u[k]*dt}};
// 噛みつく時のほかは自機に触れない。近くを通る時は自機のまわりへ割れて流れる
const part=(f,e,dt)=>{const ds=e.x[0]-f.s;if(ds<-20||ds>70)return;let a=e.x[1]-f.l,b=e.x[2]-f.h,d=Math.hypot(a,b);const R=17+4*Math.sin(e.w[0]*3);if(d>=R)return;if(d<.5){a=Math.cos(e.w[0]);b=Math.sin(e.w[0]);d=1}const k=(R-d)*Math.min(1,dt*(ds<30?14:7))/d;e.x[1]+=a*k;e.x[2]+=b*k};
export const think={
 // x=[道のり,左右,上下]。灯った結晶があればそこを回り、なければ自機の前で待って順番に噛みつく
 gnat(f,e,dt){const G=f.g_,t=e.t;if(!e.x){const s_=e.sd||1,b=e.rw_==='back';e.x=[f.s+(e.sd?300+e.i*9:-46-e.i*5),(e.sd?s_*46:(e.i%2?1:-1)*(16+e.i*2)),e.sd?20*Math.sin(e.i*2.1):12];e.u=[f.vs||140,0,0];e.w=[e.ph*7,1.7+e.j[0],1.3+e.j[1]]}
  let q=null,b=1e9;if(t>.35)for(const c of G.lit){if(c.ring)continue;const d=c.s-f.s;if(d<ATT[0]||d>ATT[1])continue;const k=Math.abs(d-190);if(k<b){b=k;q=c}}
  if(f.mode==='ring')return ringGnat(f,e,dt);
  const a=t*e.w[1]*2+e.w[0],c=t*e.w[2]*2.3+e.w[0]*1.3;let T;
  if(q){if(e.lamp!==q){e.lamp=q;e.lt=t}const r=18+7*Math.sin(e.w[0]);T=[q.s-12+Math.sin(a)*r*.8,q.l*.86+Math.cos(a)*r,q.v*.86+Math.sin(c)*r*.8];cl3(e,T,5.2,2600,dt);e.fed=1}
  else{if(e.lamp){e.lamp=null;e.lt=t}const C=Math.min(9,e.n),R=e.n>7?1.25:1;T=[f.s+104+22*Math.sin(a*.6)+(e.i%3)*9,(e.i%C-(C-1)/2)*7.5*R+11*Math.sin(a*.8),8+13*Math.sin(c*.7)+((e.i%3)-1)*7+Math.floor(e.i/C)*9];const vs=f.vs||0;e.u[0]-=vs;cl3(e,T,3.1,900,dt);e.x[0]+=vs*dt;e.u[0]+=vs}
  part(f,e,dt);const g=f.lim(f.s);if(!q){e.x[1]=clamp(e.x[1],-g[0]-22,g[1]+22);e.x[2]=clamp(e.x[2],-g[2]-8,g[3]+12)}
  f.rc=[e.x[0]-f.s,e.x[1],e.x[2]];f.put(e,f.P(...e.x),dt);if(e.x[0]<f.s-70&&t>3||t>24){e.gone=1;f.lost(e)}},
 // 岩に張り付いて畳まれている。暗いまま近づくと目が光り、0.65秒後に跳ぶ。照らされると縮こまって動けない
 lurk(f,e,dt){const q=e.q0,ds=q.s-f.s;f.rc=[ds,q.l,q.v];const G=f.g_;e.lm=lum(f,q.p);const lit=e.lm>.42;e.lit=lit;
  if(e.a==='leap'){e.at+=dt;const T=1.0,u=e.at/T;if(!e.to){const o=f.off(12,9);e.to=[f.l+f.vl*.45+o[0],f.h+f.vh*.4+o[1]]}const k=smooth(0,.95,u),S=lerp(e.s0,f.s+(f.vs||0)*.0-6-34*Math.max(0,u-1),Math.min(1,u)),l=lerp(q.l,e.to[0],k),v=lerp(q.v,e.to[1],k)+15*Math.sin(3.14*sat(u));f.rc=[S-f.s,l,v];f.put(e,f.P(S,l,v),dt);if(u>1.25){e.gone=1;f.lost(e)}return}
  f.put(e,q.p,0);e.p=q.p;e.f=q.n;
  if(e.a==='wake'){e.at+=dt;if(lit){e.a='hide';e.at=0;f.emit('daze',{p:e.p});return}if(e.at>.65){e.a='leap';e.at=0;e.s0=q.s;f.emit('leap',{p:e.p})}return}
  if(lit){if(!e.dz){e.dz=1;e.a='hide';f.emit('daze',{p:e.p})}}else{e.dz=0;if(ds<235&&ds>70&&f.phase==='play'){e.a='wake';e.at=0;f.emit('wake',{p:e.p})}}
  if(ds<-30){e.gone=1;f.lost(e)}},
 // 大百足: 左右の壁から壁へ、大きくうねりながら前を渡る。頭が近づいた時に扇の弾を撒く
 mukade(f,e,dt){const t=e.t,T=17,g=f.lim();e.w0??=e.sd;const u=t,ds=lerp(420,150,smooth(0,2.8,u))+(u>14?(u-14)**2*120:0),l=e.sd*62*Math.sin(u*.62+.5),v=14+34*Math.sin(u*.47+1.2)+smooth(1.4,0,u)*70;f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt);
  // 頭の跡を胴がたどる(道なりの座標で記録する)
  (e.tr||=[]).push([f.s+ds,l,v]);if(e.tr.length>420)e.tr.shift();
  if((e.gn=(e.gn??3.4)-dt)<=0&&u<14&&!e.hid){e.c=(e.c||0)+1;e.gn=2.7;f.fan(e.p,1.95,e.c%2?3:5,e.c%2?13:28,0)}
  if(u>T){e.gone=1;f.lost(e)}},
 // 坑木の支柱。撃つと天井が落ち、まわりの敵を巻き込む
 prop(f,e,dt){const ds=e.s-f.s;e.p=f.P(e.s,e.l,e.v0);e.rc=[ds,e.l,e.v0];if(ds<-40)e.gone=1}};
// 大空洞の羽虫: 灯った結晶のまわり。なければ自機の前に出てくる
function ringGnat(f,e,dt){const G=f.g_,t=e.t;e.y??=[e.p[0],e.p[1]<-500?f.C.AC[1]+60:e.p[1],e.p[2]];e.u3??=[0,0,0];let q=null,b=190;for(const c of G.lit)if(c.ring){const d=dist(c.p,f.p);if(d<230&&d<b+60){b=d;q=c}}const a=t*2.6+e.ph,c=t*2.1+e.ph*2,o=f.rel(92+14*Math.sin(a*.5),(e.i-(e.n-1)/2)*11+9*Math.sin(a*.7),10+13*Math.sin(c*.6)),T=q?add(q.p,add(mul(q.n,14),[19*Math.cos(a),15*Math.sin(c),19*Math.sin(a)])):o;
 for(let k=0;k<3;k++){const A=clamp((T[k]-e.y[k])*13-e.u3[k]*6.4,-1400,1400);e.u3[k]+=A*dt;e.y[k]+=e.u3[k]*dt}if(!e.go){const o=sub(e.y,f.p),d=Math.hypot(...o);if(d<19&&d>.1)e.y=add(e.y,mul(o,(19-d)*Math.min(1,dt*12)/d))}e.lamp=q;f.rc=null;f.put(e,e.y.slice(),dt);
 // 暗い時だけ順番に突っ込む
 if(e.bite>0){e.bite-=dt;if(e.bite<=0){const g=f.off(5,4),to=add(add(f.p,mul(f.rt,g[0]+f.vl*.6)),[0,g[1],0]);e.go={p:e.y.slice(),v:mul(sub(to,e.y),1/.95),t:0}}}if(e.go){e.go.t+=dt;e.y=mad(e.go.p,e.go.v,e.go.t);e.p=e.y.slice();if(e.go.t>1.35){e.gone=1;f.lost(e)}}if(t>16){e.gone=1;f.lost(e)}}
// 羽虫に順番を回す。明るい間は寄ってこない。灯りが切れた直後は一斉に来る
export function bites(f,dt){const G=f.g_;if(f.phase!=='play'||(f.hold||f.tp==='谷')&&f.mode==='rail')return;const A=f.E.filter(e=>e.m==='gnat'&&!e.dv&&!e.go&&!(e.bite>0)&&!e.lamp&&e.hp>0&&e.t>2.6&&(f.mode==='ring'||e.rc&&e.rc[0]>50&&e.rc[0]<190));if(!A.length){G.bt=Math.max(G.bt,.5);return}
 const fed=A.some(e=>e.fed)&&f.t-(G.out||-9)<3;G.bt-=dt*(fed?2.4:1);if(G.bt>0)return;G.bt=f.mode==='ring'?3.2:f.s<2300?1.5:Math.max(.5,.95-.05*A.length);const e=A[0];if(f.mode==='ring'){e.bite=.65}else{e.dv={t:-.65,rc:[e.rc[0],e.rc[1],e.rc[2]],to:null}}f.emit('bite',{p:e.p.slice()})}
