// 道中の敵。aegis=氷の盾で正面を受け止める(背中は壁の側) prism=光を氷で折って撃つ crawl=斜面を並んで走る砲台 lip=撃つと落ちる雪庇
import{add,sub,mul,mad,dot,norm,cross,dist,len,lerp,clamp,sat,smooth,damp}from'../../math.js';import{at,FACES,faceAt,zone,Z0}from'./plan.js';
const OPEN=+(globalThis.process?.env?.ICE_OPEN||6.2);
const w_=(f,s)=>at(f.C.main,clamp(s,0,f.end)).w;
// ds だけ先の壁ぎわへ付く。いま使える磨かれた面、なければ次に来る面の側
const side=(f,ds,no)=>{const s=f.s+ds*.62;let b=null;for(const q of FACES){if(s>q.s1-60||q.sd===no)continue;const d=Math.max(0,q.s0-s);if(!b||d<b[0]-1)b=[d,q.sd]}return b||[1e9,1]};
export const slopeV=(f,s,l)=>{const a=at(f.C.main,clamp(s,0,f.end)),e=Math.max(0,l-a.w*.35);return-a.c+e*e/(e+70)*.70};
export const think={
 // 盾の機械: 壁ぎわを並んで飛び、盾をこちらへ向け続ける
 guard(f,e,dt){const{i,n}=e,t=e.t-i*.22,u=Math.max(t,0),D=e.ds0??(158+i*30),T=e.T??11.5,out=Math.max(0,u-T);if(e.sw===undefined||(e.st_=(e.st_||0)-dt)<=0){e.st_=.35;const q=side(f,D);const a=n>1&&q[0]<200&&FACES.some(z=>z.sd===-q[1]&&f.s+D*.62>z.s0-160&&f.s+D*.62<z.s1-120)?(i%2?-q[1]:q[1]):q[1];if(e.sw===undefined)e.x=a*150;e.sw=a}
  const ds=lerp(620,D,smooth(0,1.7,u))+out*out*260+5*Math.sin(u*.9+i),W=w_(f,f.s+ds);e.x=damp(e.x,e.sw*(W-23-i%2*7),2.6,dt);const v=(e.v0??3)+i%2*13+4*Math.sin(u*1.1+i*2);
  f.rc=[ds,e.x,v];f.put(e,f.P(f.s+ds,e.x,v),dt);e.fb=norm(sub(f.p,e.p));e.gd_=damp(e.gd_||0,0,7,dt);
  // 放っておくと盾の陰で砲を開き、広い扇を続けて撃つ。裏から倒すほど楽になる
  const op=u>OPEN;if(op&&!e.op){e.op=1;e.gn=Math.max(e.gn||0,.7);f.emit('kaiho',{p:e.p.slice(),e})}
  if(u>2&&u<T-1&&!e.dumb&&f.tp!=='谷'&&(e.gn=(e.gn??.8+i*.7)-dt)<=0){e.gn=op?1.25:f.tp==='山'?2.1:2.9;e.c=(e.c||0)+1;op?f.fan(e.p,1.95,e.c%2?5:4,8,0):e.c%3?f.fan(e.p,1.75,2,17,0):f.fan(e.p,1.75,3,11,0)}
  if(out>1.1){e.gone=1;f.lost(e)}},
 // 折れ光の機械: 氷の側へ光を撃ち、折れた先で自機を狙う。0.8秒前に、折れた先まで線が出る
 bend(f,e,dt){const{i,n,sd}=e,u=Math.max(e.t-i*.3,0),T=e.T??10.5,out=Math.max(0,u-T);if(e.z0===undefined){e.z0=1;e.gn=1.9+i*1.1}
  const ds=lerp(-70,205+i*18,smooth(0,2.0,u))+out*out*260,l=(i-(n-1)/2)*34+sd*16*Math.sin(u*.7+i),v=lerp(46,17,smooth(.4,2,u))+i%2*8+4*Math.sin(u*1.2+i);f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt);e.fb=norm(sub(f.p,e.p));
  if(!e.ray&&u>2&&u<T-1.2&&f.phase==='play'&&f.tp!=='谷'&&(e.gn-=dt)<=0){e.gn=f.tp==='山'?1.9:2.7;ray(f,e,{T:.85,on:.28})}if(out>1.1){e.gone=1;e.ray=null;f.lost(e)}},
 // 斜面を並んで走る砲台
 crawl(f,e,dt){const{i,n}=e,u=Math.max(e.t-i*.1,0),T=e.T??11,out=Math.max(0,u-T),ds=lerp(560,(e.d0??130)+i*27,smooth(0,1.8,u))+out*out*240+6*Math.sin(u*.8+i*1.7),s=f.s+ds,l=w_(f,s)*(.95+.22*(i%3))+5*Math.sin(u*.6+i),v=slopeV(f,s,l)+4.4;f.rc=[ds,l,v];f.put(e,f.P(s,l,v),dt);e.fb=norm(sub(f.p,e.p));
  if(u>2&&u<T-1&&!e.dumb&&f.tp!=='谷'&&(e.gn=(e.gn??.5+i*.45)-dt)<=0){e.gn=f.tp==='山'?1.9:2.6;f.shoot(e.p,1.8,(f.r()-.5)*8,(f.r()-.5)*5)}if(out>1.1){e.gone=1;f.lost(e)}},
 // 雪庇: 世界に置いてある。撃つと落ちて雪崩になる
 lip(f,e,dt){const ds=e.s-f.s;e.p=f.P(e.s,e.l,e.y0);e.rc=[ds,e.l,e.y0];e.on=ds>60&&ds<470;if(ds<-60||f.mode!=='rail')e.gone=1}};
// 折れ光: 敵 → 氷 → 自機のいた場所。氷がなければまっすぐ来る
export function ray(f,e,o){const l=f.l+f.vl*.35,h=f.h+f.vh*.3;let c=null;const E=e.rc;for(const sd of f.r()<.5?[1,-1]:[-1,1]){let W=w_(f,f.s+E[0]*.5);for(let k=0;k<3;k++){const u=(W-sd*E[1])/((2*W-sd*l)-sd*E[1]),d=E[0]*(1-u);W=w_(f,f.s+d);c=[d,sd*W,lerp(E[2],h,u)]}if(c[0]>25&&faceAt(f.s+c[0]+30,sd)&&faceAt(f.s+c[0]+(o.T+o.on)*f.vs,sd))break;c=null}
 e.ray={t:0,c,l,h,...o,safe:o.safe};f.emit('rayaim',{p:e.p.slice()})}
// 光の3点(敵・氷・行き先)を世界の座標で返す
export const rayPts=(f,e)=>{const r=e.ray,to=f.P(f.s,r.l,r.h);if(r.to)return[e.p,r.c?f.P(f.s+r.c[0],r.c[1],r.c[2]):null,r.to()].filter(Boolean);return r.c?[e.p,f.P(f.s+r.c[0],r.c[1],r.c[2]),to]:[e.p,to]};
export function rays(f,dt){for(const e of f.E){const r=e.ray;if(!r)continue;r.t+=dt;if(r.t>=r.T&&!r.go){r.go=1;const P=rayPts(f,e);f.emit('ray',{p:P[0],q:P[1],r:P.at(-1)});if(r.hit)r.hit(P)}
  if(r.go&&!r.safe&&!r.did&&f.phase==='play'&&Math.hypot(f.l-r.l,f.h-r.h)<5.2){r.did=1;f.why='折れ光';f.hurt(1,f.p);f.why=null}if(r.t>r.T+r.on)e.ray=null}}
