// 味方3機の飛び方。同じ位置関係で自機に付いて回らせない。機体ごとに役割・反応の速さ・判断の時機が違い、位置は加速度に上限のあるばねで追う
// x=[自機からの前後, 左右, 高さ] u=その速度。行動: home=持ち場 run=敵へ飛び込む brk=離脱 swap=左右の入れ替わり dive=急降下
import{add,sub,mul,mad,norm,dot,len,clamp,sat,smooth,rng}from'./math.js';
const M=[
 {w:1.9,a:135,fo:.62,home:[42,30,6],wan:[17,9,6],fq:[.31,.53,.41],gap:[.6,1.7],go:.95,ro:.35,beam:[28,37,9],thin:[36,8,5]},   // 突撃: 前へ出て敵を追い、抜けて戻る
 {w:2.9,a:175,fo:.92,home:[20,-23,-2],wan:[8,5,6],fq:[.47,.37,.71],gap:[2.6,5.2],go:.18,ro:.85,beam:[14,-31,-2],thin:[10,-10,-5]}, // 護衛: そばにいて、左右を入れ替わる
 {w:1.25,a:95,fo:.36,home:[58,-8,23],wan:[22,24,6],fq:[.19,.23,.33],gap:[2.8,5.6],go:.35,ro:.15,beam:[44,-11,24],thin:[60,-3,9]}]; // 上空: 大きくゆっくり回り、急降下する
const local=(f,e)=>e.rc||(f.mode==='ring'?(d=>[dot(d,f.f),dot(d,f.rt),d[1]])(sub(e.p,f.o)):null);
export const place=(f,x)=>f.mode==='rail'?f.P(f.s+x[0],x[1],x[2]):add(add(mad(f.o,f.f,x[0]),mul(f.rt,x[1])),[0,x[2],0]);
export function newWing(f,i,x){const r=rng(f.id*31+i*977+5);return{i,id:f.id++,x:x||[-60,i?-30:30,18],u:[0,0,0],p:f.p.slice(),v:[0,0,0],f:f.f,roll:0,bank:0,spin:0,t:0,cd:.6+i*.15,act:'home',T:.6+i*.7+r(),sd:i===1?-1:1,ph:[r()*6.28,r()*6.28,r()*6.28],r,rk:f.rolls,bl:0,tg:null}}
const pick=(f,w)=>{let b=null,q=1e9;for(const e of f.targets()){if(e.m==='fix'||f.wg.some(o=>o!==w&&o.tg===e&&o.act==='run'))continue;const c=local(f,e);if(!c||c[0]<45||c[0]>340)continue;const z=Math.hypot(c[1]-w.x[1],c[2]-w.x[2])+Math.abs(c[0]-w.x[0])*.4+w.r()*40;if(z<q){q=z;b=e}}return b};
const go=(w,a,T)=>{w.act=a;w.T=T;w.t0=0},turn=w=>{if(w.spin<=0){w.spin=1;w.sr=w.r()<.5?-1:1;w.sv=1.1+w.r()*.7}};
export function stepWing(f,w,dt){const m=M[w.i],r=w.r,g=f.lim(f.mode==='rail'?f.s+Math.max(0,w.x[0]):undefined),lz=!!f.lz&&f.lz.end===undefined;w.t+=dt;w.t0=(w.t0||0)+dt;w.T-=dt;
 // 自機の回避を見てから、それぞれの遅れで反応する。しない機体もある
 if(f.rolls!==w.rk){w.rk=f.rolls;if(r()<m.ro)w.re=.12+r()*.5}if(w.re>0&&(w.re-=dt)<=0&&!lz){w.bs=r()<.5?-1:1;go(w,'brk',.7+r()*.4);turn(w)}
 if(lz&&!w.lz){w.bl=[.10,.02,.24][w.i]+r()*.12;go(w,'home',9)}if(!lz&&w.lz){w.bs=[1,-1,r()<.5?-1:1][w.i];if(r()<.75)go(w,'brk',.6+r()*.7);else go(w,'home',.4);if(r()<.6)turn(w)}w.lz=lz;
 let thin=0;if(f.mode==='rail'){const s=f.s+w.x[0];for(const o of f.ob)if(o.alive>o.n*.35&&o.s>s-14&&o.s<s+150){thin=1;break}if(g[0]+g[1]<30)thin=Math.max(thin,.6)}
 // 次の行動を自分で決める
 if(w.T<=0&&!lz){if(w.act==='run'){w.bs=w.x[1]>f.l?1:-1;go(w,'brk',.7+r()*.5);if(r()<.5)turn(w)}else if(w.act==='home'&&f.phase==='play'){const b=r()<m.go?pick(f,w):null;
   if(b){w.tg=b;w.os=[(r()<.5?-1:1)*(7+r()*8),4+r()*8];go(w,'run',1.3+r()*1.3)}else if(w.i===1&&r()<.7){w.sd*=-1;w.ov=r()<.5?-1:1;go(w,'swap',1.3);if(r()<.5)turn(w)}else if(w.i===2){w.bs=r()<.5?-1:1;go(w,'dive',1.7+r()*.6)}else{if(r()<.35)turn(w);go(w,'home',m.gap[0]+r()*(m.gap[1]-m.gap[0]))}}
  else go(w,'home',m.gap[0]+r()*(m.gap[1]-m.gap[0]))}
 const wa=k=>Math.sin(w.t*m.fq[k]*6.283+w.ph[k])*.65+Math.sin(w.t*m.fq[k]*2.63*6.283+w.ph[k]*2.1)*.35;let G,om=m.w,am=m.a;
 if(lz){const c=Math.sign(f.sb||1)===Math.sign(m.beam[1])?1.35:1;G=[m.beam[0]+2*wa(0),f.l*.9+m.beam[1]*c+1.6*wa(1),f.h*.9+m.beam[2]+1.4*wa(2)];om=3.6+w.i*.4;am=260}
 else{const c=w.act;G=[m.home[0]+m.wan[0]*wa(0),f.l*m.fo+(w.i===1?23*w.sd:m.home[1])+m.wan[1]*wa(1),f.h*m.fo+m.home[2]+m.wan[2]*wa(2)];
  if(c==='run'){const e=w.tg,q=e&&e.hp>0&&!e.gone?local(f,e):null;if(!q){if(w.T>.25&&(w.tg=pick(f,w)));else go(w,'home',m.gap[0]*r())}else{const k=sat(w.t0/1.2);G=[Math.min(q[0]-30,120)+10*k,q[1]+w.os[0],q[2]+w.os[1]];om*=1.35;am*=1.4}}
  else if(c==='brk'){G=[w.x[0]-8,f.l+w.bs*(34+w.i*5),w.x[2]+(w.i===1?-14:20)];om*=1.3;am*=1.35}
  else if(c==='swap')G[2]=f.h+w.ov*(15-4*Math.abs(w.x[1]-f.l)/20)+(w.ov<0?-2:6);
  else if(c==='dive'){const k=w.t0<.9?1:0;G=[k?84:104,f.l+w.bs*24,k?-4:26];om*=1.7;am*=1.5}
  if(thin>0){const q=m.thin;G=[G[0]+(q[0]-G[0])*thin,G[1]+(f.l*.95+q[1]-G[1])*thin,G[2]+(f.h*.95+q[2]-G[2])*thin];om=Math.max(om,2.8);am=Math.max(am,190)}}
 G[1]=clamp(G[1],-g[0]-9,g[1]+9);G[2]=clamp(G[2],-g[2]+2,g[3]+13);
 const a=[0,1,2].map(k=>(G[k]-w.x[k])*om*om-w.u[k]*om*1.75);
 // 照準のまわりと、ほかの機体には寄らない
 const s=f.proj(w.p);if(s&&!lz){const x=(s[0]-f.cx)*1.78,y=s[1]-f.cy,d=Math.hypot(x,y)||.01,R=w.act==='run'?.15:.27;if(d<R){a[1]+=x/d*(R-d)*760;a[2]+=y/d*(R-d)*620}}
 for(const o of[{x:[0,f.l,f.h]},...f.wg])if(o!==w){const d=[(w.x[0]-o.x[0])*.6,w.x[1]-o.x[1],w.x[2]-o.x[2]],l=len(d)||1;if(l<17)for(let k=0;k<3;k++)a[k]+=d[k]/l*(17-l)*22}
 const al=len(a),k=al>am?am/al:1;for(let i=0;i<3;i++){w.u[i]+=a[i]*k*dt;w.x[i]+=w.u[i]*dt}w.x[0]=clamp(w.x[0],-70,170);w.x[1]=clamp(w.x[1],-g[0]-12,g[1]+12);w.x[2]=clamp(w.x[2],-g[2]-2,g[3]+20);
 const p=place(f,w.x);if(dt>0)w.v=mul(sub(p,w.p),1/dt);w.p=p;const F=f.mode==='rail'?f.dir(f.s+w.x[0]):f.f,rt=norm([-F[2],0,F[0]]);
 // 曲がる向きへ傾き、行く先へ機首を向ける
 w.bank+=(clamp(a[1]*k*.012+w.u[1]*.016,-1.35,1.35)-w.bank)*(1-Math.exp(-(3+w.i*-.6+m.w)*dt));w.f=norm(add(mul(F,170+w.u[0]*.5),add(mul(rt,w.u[1]*1.25),[0,w.u[2]*1.15,0])));
 if(w.spin>0)w.spin=Math.max(0,w.spin-dt*w.sv);w.roll=w.bank+(w.spin>0?w.sr*6.2832*smooth(0,1,1-w.spin):0);
 if(f.phase!=='play'||(w.cd-=dt)>0||lz)return;w.cd=w.act==='run'?.22:.46+r()*.3;
 let b=w.act==='run'&&w.tg?.hp>0&&!w.tg.gone?w.tg:null,D=460;if(!b)for(const e of f.targets()){const d=sub(e.p,w.p),x=len(d)*(.7+r()*.6);if(x<D&&dot(d,w.f)>len(d)*.72){D=x;b=e}}
 if(b)f.wshot(w,b)}
