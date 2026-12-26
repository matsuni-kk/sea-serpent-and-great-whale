// 爆発・誘爆・ビーム・ミサイル・点火の雲・水しぶきの演出。立体の煙(wgsl_surge.js の VOL)と粒・帯・焼け跡・光をまとめて出す
import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,smooth,qmul,qaxis,qnorm,dist}from'./math.js';import{PM}from'./layout.js';
const R=Math.random,S=()=>R()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a};
const SPARK=0,FIRE=1,DUST=3,FLASH=8,COLUMN=10,FOAM=11,EMBER=20,TRAIL=21,AIR=22,GRIT=23,Z=[0,0,0];
export class Blast{
 constructor(fx){this.fx=fx;this.vb={n:0,d:new Float32Array(24*16)};this.db={n:0,d:new Float32Array(96*12)};this.clear()}
 clear(){this.vols=[];this.dec=[];this.q=[];this.pend=new Map();this.held=[];this.shk=[];this.ms=new Map();this.bt=0;this.bo=0;this.lb=null;this.wet=0;this.wt=0;this.acc=0;this.gt=0;this.sg=null}
 at(t,f){this.q.push({t,f})}
 // k: .5=機雷や部品 .8=中 1.13=ミサイル 1.35〜2=壁や墜落。見た目の半径は約 11〜62m
 boom(p,k=1,v=Z,o={}){if(this.tun){k*=.62;o={...o,L:(o.L??1)*.6,den:(o.den??1)*.7}}const fx=this.fx,rad=33*Math.pow(k,1.15);for(const q of this.vols)if(q.kind===0&&q.t<.13&&dist(q.p,p)<(q.R+rad)*.42){if(rad>q.R)q.R=rad;return}
  const lk=fx.r.look.smoke,sm=(o.c||[.128,.116,.108]).map((x,i)=>x*(lk?.c?.[i]??1));if(lk)o={...o,L:(o.L??1)*(lk.L??1),den:(o.den??1.15)*(lk.den??1)};this.vols.push({kind:0,p:p.slice(),v:mul(v,.5),R:rad,t:0,L:(3.2+rad*.060)*(o.L||1),s:R(),th:.24+rad*.0105,den:o.den||1.15,up:.62,c:sm,w:0,k});
  const sk=Math.sqrt(k);fx.p(FLASH,p,v,.05,rad*.75,.5,[1,.86,.66],60);fx.p(FLASH,p,v,.16,rad*1.5,.5,[1,.50,.18],5);
  for(let i=0,n=Math.round((46+74*k)*(o.few?.45:1));i<n;i++){const d=norm(add(sph(),[0,.25,0])),s=(60+R()*R()*330)*sk;fx.p(EMBER,mad(p,d,rad*.25),add(v,mul(d,s)),.6+R()*1.5,.07+R()*.13+.03*k,0,[1,1,1],70)}
  if(fx.deb.length<420)for(let i=0,n=Math.round((4+8*k)*(o.few?.3:1));i<n;i++){const d=norm(add(sph(),[0,.45,0])),q=qnorm([S(),S(),S(),S()]);fx.deb.push({p:mad(p,d,rad*.2),pp:p,q,pq:q,v:add(v,add(mul(d,(60+R()*110)*sk),[0,26*R(),0])),w:mul(sph(),11),s:(.35+R()*.75)*sk,mesh:R()<.5?'dRock':'dRock2',t:0,L:2+R()*1.3,tint:.14,hot:.8+R()*.8})}
  fx.shock(p,rad*3.3,.30+rad*.004,1.15);if(k>=.6)this.shk.push({p:p.slice(),t0:0,t:0,r:rad*.4,w:7+rad*.28,a:Math.min(1.2,.35+k*.6),a0:Math.min(1.2,.35+k*.6),L:.45+.35*k,k,R:rad});
  fx.li.push({p:add(p,[0,rad*.15,0]),c:[1,.47,.17].map(x=>x*(6000+15000*k)*(o.few?.45:1)),r:200+130*k,life:.42+.42*k,max:.42+.42*k,e:1.25,fl:R()*9});
  // 近くに地面や壁があれば土煙と焼け跡、水面があれば水柱と泡
  const sim=this.sim;if(sim&&!o.air){const sd=sim.solid(p);if(sd<rad*1.05){const n=sd>1.2?sim.normal(p):[0,1,0],g=mad(p,n,-Math.max(0,sd));this.scorch(g,g,Math.min(rad*.55,16),1,7,.9);const sn=this.snow,dc=fx.r.look.dust?fx.r.look.dust:sn?[.80,.85,.92]:this.tunnel?[.24,.24,.25]:[.40,.29,.20];for(let i=0,m=8+8*k;i<m;i++){const d=norm(cross(n,sph()));fx.p(DUST,mad(g,d,rad*.2),add(mul(d,(34+R()*44)*sk),mul(n,6+R()*12)),1.2+R()*1.5,(2.6+R()*3.2)*sk,2.4,dc,.55)}}
   const wy=fx.sea?fx.wy(p[0],p[2]):0;if(fx.sea&&p[1]-wy<rad*1.5&&sim.solid([p[0],wy+1,p[2]])>1.6){const a=sat(1.35-(p[1]-wy)/(rad*1.15));if(a>.05){const q=[p[0],wy+.25,p[2]];for(let i=0,m=3+Math.round(5*k);i<m;i++){const b=i?i*2.4+R():0,r=i?rad*(.22+.38*R()):0,h=rad*(i?.45+.6*R():1.25)*a;fx.p(COLUMN,[q[0]+Math.cos(b)*r,wy+.25,q[2]+Math.sin(b)*r],Z,1.0+h*.032,h*(.20+.10*R())+1,0,[h,0,0],1)}fx.p(FOAM,q,Z,3.2,rad*.8,1.5,[1,1,1],1)}}}
  if(k>1.25)for(let i=0,n=Math.round(k*3);i<n;i++)this.at(.07+R()*.42,()=>this.boom(mad(p,sph(),rad*.85),k*(.30+.22*R()),mul(v,.6),{air:1}))}
 scorch(a,b,r,kind,L,str){this.dec.push({a,b,r,kind,L,str,t:0,s:R()});if(this.dec.length>96)this.dec.shift()}
 // --- 遮断壁の一斉破壊: 部品の位置を覚えておき、端から順に誘爆させる ---
 hold(e){let g=this.pend.get(e.o);if(!g)this.pend.set(e.o,g=[]);g.push(e)}
 chain(J){for(const[o,g]of this.pend){const c=mul(g.reduce((a,e)=>add(a,e.p),Z),1/g.length);if(g.length<8||dist(c,J.p)<130){for(const e of g)this.fx.frag(e,J);continue}
   const lat=e=>-(e.p[0]-o.x)*o.hz+(e.p[2]-o.z)*o.hx,L=g.map(lat),lo=Math.min(...L),hi=Math.max(...L),fl=R()<.5,T=Math.min(.85,.18+g.length*.022,.62*dist(c,J.p)/Math.max(200,J.v||200));let nx=-1;g.map((e,i)=>[fl?hi-L[i]:L[i]-lo,e]).sort((a,b)=>a[0]-b[0]).forEach(([x,e])=>{const t=.05+x/Math.max(1,hi-lo)*T+R()*.03;const h={e,t};this.held.push(h);if(x>nx){nx=x+6+R()*5;const k=.42+R()*.22;this.at(t,()=>{this.boom(add(e.p,mul(sph(),4)),k,Z,{few:1,den:.6,L:.5})})}});
   this.at(.08+T,()=>this.boom(c,clamp(.9+g.length*.022,1,2)))}this.pend.clear()}
 // --- 点火: 輪の雲・歪みの輪・閃光・火の粉 ---
 ignite(J,K,n,small){const fx=this.fx,c=this.sg.col,m=Math.max(...c),cc=c.map(v=>v/m),b=mad(J.p,J.f,-9);if(this.noRing)return;
  // 空気の壁を抜けた白い水蒸気の輪(薄く、すぐ消える)と、その場に置き去りになる火のかけら
  if(K>.6)this.vols.push({kind:2,anc:4,R:8+7*K,t:0,L:.24+.10*K,s:R(),p:b,f:J.f.slice(),v:Z,den:.34+K*.16,gl:.35,off:1,vo:26});
  if(!small)for(let i=0,n=Math.round(26*K);i<n;i++){const e=R()<.5?-1:1,r=cross(J.f,J.u),q=add(mad(J.p,J.f,-9-R()*9),mul(r,e*1.28)),o=sph();fx.p(EMBER,q,add(mul(J.vel,.10+.35*R()),mul(o,18+R()*50)),.35+R()*.8,.07+R()*.10,0,cc.map(v=>v*.6+.5),46);if(i<9*K)fx.p(FLASH,add(q,mul(o,1.5)),add(mul(J.vel,.30+.3*R()),mul(o,14)),.10+R()*.16,1.6+R()*2.4,.8,cc,7)}
  for(let i=0;i<(K>1.3?3:K>.7?2:1);i++)fx.rings.push({f:J.f,p:b,anc:1,off:6+i*5,vo:-26+i*34,t:-i*.05,L:.36+.12*K,r:(20+24*K)*(1-.2*i),a:.7+K*.45});
  fx.p(FLASH,b,J.vel,.06,3.2+4*K,.5,cc.map(v=>v*.55+.45),26);fx.p(FLASH,mad(J.p,J.f,-13),J.vel,.20,7+8*K,.4,cc,3.4);fx.li.push({p:mad(J.p,J.f,-12.5),c:cc.map(v=>v*26000*K*(this.tunnel?.3:1)),r:150+90*K,life:.34,max:.34,e:1.5,jet:-12.5}); // 噴射の光と同じ所に置くと、霧へは控えめに映る(wgsl_light の lcol)
  if(!small)for(let i=0;i<40*K;i++){const e=R()<.5?-1:1,r=cross(J.f,J.u);fx.p(SPARK,add(mad(J.p,J.f,-8.6),mul(r,e*1.28)),add(mul(J.vel,.72),add(mul(J.f,-60*R()),mul(sph(),46))),.25+R()*.5,.05+R()*.06,0,cc,40)}}
 // --- 当て続けるビーム ---
 beam(dt,s,J,alive){const fx=this.fx,u=J.u,f=J.f,r=cross(f,u),v=J.vel,on=dt>.001,fire=!!s.lz&&alive;this.bt=fire?this.bt+dt:0;const tg=fire?smooth(.045,.11,this.bt):0;this.bo=tg>this.bo?tg:Math.max(tg,this.bo-dt*9);if(fire)this.lb=s.lz.b;const c=[.16,.50,1];
  if(fire&&this.bt<.12&&on){const q=this.bt/.12;for(const x of[-1,1]){const m=add(add(J.p,mul(r,x*1.9)),add(mul(f,4.6),mul(u,-.2)));fx.p(FLASH,m,v,.03,.7+2.6*q,0,[.5,.75,1],22*q);for(let i=0;i<4;i++){const d=mul(norm(sph()),2.6*(1-q)+.8);fx.p(SPARK,add(m,d),add(v,mul(d,-9)),.09,.05,0,c,26)}}}
  if(this.bo<=.01||!this.lb||!alive)return;const b=this.lb,o=this.bo,pu=.86+.14*Math.sin(this.bt*41);
  for(const x of[-1,1]){const a=add(add(J.p,mul(r,x*1.9)),add(mul(f,4.2),mul(u,-.2)));fx.strip([a,b],()=>2.7*pu*(.45+.55*o),c,()=>1,20,o);if(on&&fire){fx.p(FLASH,a,v,.022,.9+R()*.5,0,[.45,.72,1],14);if(R()<.3)fx.p(FLASH,mad(a,f,1.2),v,.03,2.6,0,c,2.2)}}
  fx.beamLight(add(J.p,mul(f,9)),[190*o,430*o,900*o],38);for(const t of[.07,.2,.42])fx.beamLight([0,1,2].map(i=>lerp(J.p[i],b[i],t)),[560*o,1700*o,4400*o],78);
  if(!fire||!s.lz.hit){this.hp=null;return}const n=norm(sub(J.p,b)),h=mad(b,n,.6),z=1+Math.min(2.2,dist(J.p,b)/220),rock=s.lz.hit==='rock';
  if(on){fx.p(FLASH,h,Z,.035,(2.8+R()*1.6)*z,0,[.66,.86,1],26);fx.p(FLASH,h,Z,.08,(7+R()*4)*z,0,[1,.42,.12],8);fx.p(FLASH,mad(h,sph(),1),Z,.40,(1.8+R()*1.4)*z,.3,[1,.30,.05],9);
   for(let i=0;i<12;i++){const d=norm(add(mul(n,.7+R()),sph()));fx.p(EMBER,h,mul(d,50+R()*R()*190),.35+R()*.8,(.06+R()*.09)*z,0,[1,1,1],70)}fx.sparks(h,2,n,90,[.4,.75,1],50);if(R()<.6)fx.p(DUST,h,add(mul(n,16),mul(sph(),8)),.9+R()*.8,1.6*z,2.6,rock?[.30,.26,.23]:[.16,.16,.17],.42);
   if(rock){const g=this.hp;if(!g||dist(g,b)>1.2){const ok=g&&dist(g,b)<45;this.scorch(ok?g:b,b,(2.8+R()*.8)*Math.min(1.8,z),0,6,1);this.hp=b.slice()}}else this.hp=null}
  fx.beamLight(mad(b,n,2),[2600,5200,9800],95);fx.beamLight(mad(b,n,1),[15000,5400,1300],70)}
 // --- ミサイル: 1発を4本の弧に広げて見せ、同じ的へ収束させる ---
 mis(list){const out=[],seen=new Set();for(const m of list){seen.add(m.id);let s=this.ms.get(m.id);const tg=m.T?[m.T.q.x,m.T.q.y,m.T.q.z]:m.aim||mad(m.p,m.v,1);if(!s)this.ms.set(m.id,s={D:Math.max(60,dist(m.p,tg)),P:[],a:R()*6.28,h:!!m.T});s.tg=tg;const u=sat(1-dist(m.p,tg)/s.D),d=norm(m.v),r=norm(cross(d,[0,1,0])),up=cross(r,d);
   for(let j=0;j<4;j++){const an=s.a+j*1.5708+u*4.6*(j&1?1:-1),A=(j?9+j*4.5:3)*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.02)),.85)*Math.min(1,s.D/260)+(j?1.2:0),p=add(mad(m.p,d,-j*5),add(mul(r,Math.cos(an)*A),mul(up,Math.sin(an)*A))),q=s.P[j];out.push({p,pp:q||p,v:q&&dist(q,p)>.4?sub(p,q):m.v,id:m.id*4+j,sp:len(m.v)});s.P[j]=p}}
  for(const[id,s]of this.ms)if(!seen.has(id)){if(s.h)for(let j=1;j<4;j++)this.at(.04+j*.075,()=>this.boom(add(s.tg,mul(sph(),17)),.40+R()*.16,Z,{den:.55,L:.55}));this.ms.delete(id)}return this.vis=out}
 smoke(dt){const fx=this.fx;for(const m of this.vis||[]){const L=dist(m.p,m.pp),n=Math.min(6,Math.ceil(L/7)),d=norm(m.v);const one=m.id%4===0,sk=Math.min(1,10/(this.vis.length||1));if(one)fx.tail('m'+m.id,mad(m.p,d,-1.6),1,{w:.32,g:1.5,c:[1,1,1],k:22,al:.35+.5*sk,L:.8,s:(m.id*.377)%1});for(let i=0;i<(one&&sk>.5?Math.ceil(n/2):0);i++){const t=(i+R())/n,p=[0,1,2].map(a=>lerp(m.pp[a],m.p[a],t));fx.p(TRAIL,mad(p,d,-1.6),add(mul(d,-24),mul(sph(),3.5)),.7+R()*.8,.8+R()*.5,3.4,[.46,.44,.42],.13)}
   fx.trail('f'+m.id,mad(m.p,d,-1.2),1,7,{w:.62,g:-.35,c:[1,.50,.16],k:21,al:13,L:.055});fx.trail('g'+m.id,mad(m.p,d,-1.2),1,26,{w:.20,g:-.1,c:[1,.42,.12],k:21,al:3.2,L:.30});if(dt>0){fx.p(FLASH,mad(m.p,d,-1.6),mul(d,m.sp),.02,1.7,0,[1,.62,.28],14)}}this.vis=null}
 // --- 毎フレーム ---
 update(dt,G,cam){const fx=this.fx,J=G.jet,s=G.sim,g=this.sg=G.surge,alive=s.dead<=0,f=J.f,r=cross(f,J.u),n=g?g.nf:0;this.sim=s;this.snow=G.snow;this.tunnel=G.tunnel;
  if(this.pend.size)this.chain(J);if(dt>0){for(const q of this.q)q.t-=dt;const go=this.q.filter(q=>q.t<=0);this.q=this.q.filter(q=>q.t>0);for(const q of go)q.f()}
  for(const h of this.held)h.t-=dt;const hs=this.held;if(hs.length){for(const h of hs)if(h.t<=0)fx.frag(h.e,J);this.held=hs.filter(h=>h.t>0);if(this.held.length)fx.r.batch('pn0',()=>{for(const{e}of this.held){const y=qaxis([0,1,0],e.yaw||0);fx.r.inst(e.p,y,e.sc,e.p,y,e.sc,[e.tint,.5,-2,0])}})}
  this.smoke(dt);if(g&&dt>0&&alive&&!G.hideJet)this.air(dt,G,n,f,r);
  // 衝撃波: 輪が広がり、機体を通り過ぎる瞬間に風圧が来る
  for(const q of this.shk){const r0=q.r;q.t+=dt;q.r=q.R*.4+q.R*4.2*(1-Math.exp(-q.t*340/(q.R*4.2)));q.a=q.a0*(1-q.t/q.L)**1.3;const d=dist(J.p,q.p);if(g&&alive&&!q.hit&&d<q.r&&d>=r0-20){q.hit=1;const a=q.k*Math.exp(-Math.max(0,d-q.R)/(q.R*1.7));if(a>.04)g.near(q.p,cam,0,a*3.4,.35+a*.9)}}this.shk=this.shk.filter(q=>q.t<q.L);
  for(const d of this.dec)d.t+=dt;this.dec=this.dec.filter(d=>d.t<d.L);
  // 立体の煙
  const V=[];for(const q of this.vols){q.t+=dt;if(q.t<0||q.t>=q.L)continue; /* 寿命を過ぎた雲を描くと画面全体が1コマ真っ白になる */if(q.anc){q.off+=q.vo*dt;q.vo+=dt*170;q.p=mad(J.p,q.f,-q.off)}else if(dt>0){q.p=mad(q.p,q.v,dt);q.v=mul(q.v,Math.exp(-2.5*dt))}
   if(q.kind===0){const d=dist(J.p,q.p),dc=dist(cam.p,q.p);q.w=Math.max((q.w||0)-dt*.9,alive?sat(1.6-Math.min(d,dc)/q.R):0);if(g&&alive&&q.t<1.4){const h=q.k**.4*Math.exp(-q.t/(q.th*.9))*sat(1.5-(dc-q.R*.5)/(q.R*1.5));if(h>.03)g.near(q.p,cam,Math.min(1.1,h*.95),0,0)}}V.push(q)}this.vols=this.vols.filter(q=>q.t<q.L);
  const X=[];if(alive&&!G.hideJet&&g){const vp=Math.max(G.vapor||0,sat((n-2.6)/2.4)*(.14*sat(s.skim||0)+.20*sat(((s.g||1)-3.5)/5))+.05*sat(n-4));if(vp>.02)X.push({kind:1,p:mad(J.p,f,1.5),R:9.5+n*.5,t:0,L:1,s:0,f,den:1.2,gl:.0,st:vp})
   const wy=fx.sea?fx.wy(J.p[0],J.p[2]):0,jh=J.p[1]-wy;if((this.wt-=dt)<=0){this.wt=.09;this.wet=fx.sea&&jh<36&&!G.tunnel&&s.solid([J.p[0]-f[0]*20,wy+1,J.p[2]-f[2]*20])>1.6?1:0}this.wa=lerp(this.wa||0,this.wet*sat((36-jh)/22),1-Math.exp(-5*dt));if(this.wa>.03)X.push({kind:3,p:[J.p[0]+f[0]*3,wy,J.p[2]+f[2]*3],R:64+n*17,t:0,L:1,s:0,f:norm([f[0],0,f[2]]),st:this.wa*(.42+.17*n)})}
  const A=[...V.map(q=>[dist(q.p,cam.p),q]),...X.map(q=>[q.kind===3?1:2,q])].sort((a,b)=>a[0]-b[0]).slice(0,24).reverse(),b=this.vb;b.n=A.length; /* 水蒸気の輪は、カメラが中へ入ると画面全体が灰色にかぶるので、近いほど薄くする */A.forEach(([,q],i)=>{const c=q.kind===0?[...q.c,0]:[...q.f,q.kind===2?1:q.st];b.d.set([...q.p,q.R,q.kind,q.t,q.L,q.s,q.kind===0?q.th:q.gl||0,(q.den||1)*(q.kind===2?smooth(q.R*.75,q.R*1.4,dist(q.p,cam.p)):1),q.up||0,q.w||0,...c],i*16)});
  const D=this.db;D.n=this.dec.length;this.dec.forEach((d,i)=>D.d.set([...d.a,d.r,...d.b,d.t,d.kind,d.L,d.s,d.str],i*12))}
 // --- 速さの見え方: 空気の筋、噴射の火の粉、壁際で巻き上がる砂や雪、光の尾、陽炎 ---
 air(dt,G,n,f,r){const fx=this.fx,J=G.jet,s=G.sim,g=this.sg,sp=s.v||0,m=Math.max(...g.col),cc=g.col.map(v=>v/m),u=J.u,cam=fx.r.cam;
  this.acc+=dt*(14+n*n*13);while(this.acc>1){this.acc--;const a=R()*6.28,q=9+Math.pow(R(),.7)*52,p=add(mad(cam,f,110+R()*170),add(mul(r,Math.cos(a)*q),mul(u,Math.sin(a)*q)));if(!fx.sea||p[1]>1.5+fx.wy(p[0],p[2]))fx.p(AIR,p,[S()*4,S()*4,S()*4],.75,.018+R()*.026+n*.003,0,cc.map(v=>.62+.38*v),.30+n*.17)}
  this.gt+=dt*g.pl[7];while(this.gt>1){this.gt--;const e=R()<.5?-1:1;fx.p(SPARK,add(mad(J.p,f,-9-R()*8),mul(r,e*1.28)),add(mul(J.vel,.80),mul(sph(),17)),.2+R()*.35,.035+R()*.04,0,cc,24)}
  // 壁際: 機体の風が砂や雪をはがす
  const sk=s.skim||0;if(sk>.12&&!G.tunnel){const nn=s._n||s.normal(J.p);if(nn){const w=mad(J.p,nn,-Math.min(26,(s.sd||9)+2.5)),k=sk*(.55+.22*n);for(let i=0,c=k*sp*dt*.30;i<c;i++){const a=S()*9,b=R()*sp*dt;fx.p(GRIT,add(mad(w,f,-6-b),mul(cross(nn,f),a)),add(mul(J.vel,.16+.16*R()),mul(nn,10+R()*26)),.9+R()*1.1,1.5+R()*2.2,2.6,G.snow?[.84,.89,.95]:[.45,.33,.23],.20+.16*k)}
    for(let i=0,c=k*sp*dt*.22;i<c;i++)fx.p(SPARK,add(mad(w,f,-R()*sp*dt),mul(cross(nn,f),S()*7)),add(mul(J.vel,.3),add(mul(nn,20+R()*40),mul(sph(),16))),.5+R()*.4,.04,0,G.snow?[.8,.88,1]:[.62,.46,.32],.9)}}
  // 光の尾と陽炎
  const a=sat(.16+n*.17),ax=g.ax||mul(f,-1);for(const x of[-1,1]){fx.trail('t'+x,this.tip(J,x,G.rig),n>.6?1:0,60,{w:.05+.012*n,g:.10+.05*n,c:cc,k:21,al:.5+n*.62+g.flare*3,L:.10+.050*n});fx.tail('e'+x,add(add(J.p,mul(r,x*1.28)),add(mul(f,-6.4),mul(ax,2.0))),1,{w:.36,g:.75+.22*n,c:cc.map(v=>v*(.62+.10*n)),k:26,al:1,L:(.17+.055*n)*(1+g.flare*.6),s:x>0?.13:.61})}
  const hz=[];for(let i=0;i<7;i++)hz.push(mad(mad(mad(J.p,u,-.1),f,-6.4),ax,2.1+i*(2+n*.8)));fx.strip(hz,i=>1.5+n*.22+i*(.24+.07*n),[1,1,1],i=>(.30+.16*n+g.flare*.5)*Math.min(1,i*.9+.2)*(1-i/6.2),8,n>0?.3:.7,true)}
 // 刃の先の位置。刃は段階とブレーキで角度が変わる
 tip(J,x,rig){const b=rig?rig.b[x>0?0:1]:0,r=cross(J.f,J.u);return add(add(J.p,mul(r,x*(1.9+4.4*Math.cos(b)))),add(mul(J.u,.5+4.4*Math.sin(b)),mul(J.f,-7)))}
 // 光源。先頭ほど優先(粒は先頭10個までしか照らされない)
 lights(J,alive){const g=this.sg,o=[];if(alive&&g)o.push(g.light(J));const li=this.fx.li.map(l=>{l.seen=1;const x=l.life/l.max,w=Math.pow(x,l.e||1.6)*(l.fl!==undefined?.86+.14*Math.sin(l.fl+x*31):1);return{p:l.jet&&alive?mad(J.p,J.f,l.jet):l.p,r:l.r,c:mul(l.c,w)}}).sort((a,b)=>Math.max(...b.c)-Math.max(...a.c));for(const l of li)o.push(l);let k=0;for(const m of this.lm||[])if(k++<5)o.push({p:m.p,r:80,c:[2400,1150,420]});return o.slice(0,34)}
}
