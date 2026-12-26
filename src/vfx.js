import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qnorm,dist,qlook}from'./math.js';import{PM}from'./layout.js';import{fragList}from'./props.js';import{Blast}from'./blast.js';
const R=Math.random,S=()=>R()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a};
const FIRE=1,SMOKE=2,DUST=3,WATER=4,VAP=7,FLASH=8,RING=9,BSMOKE=5,COLUMN=10,FOAM=11,SPARK=0,MOTE=6;
export class VFX{
 constructor(r){this.r=r;this.sea=!!(r.look.sea||r.look.waterY);this.wy=r.look.waterY||(()=>0);this.grav=r.look.grav??30;this.N=r.NP;this.q=new Float32Array(16*8192);this.n=0;this.h=0;this.li=[];this.deb=[];this.tr={};this.rings=[];this.X=new Blast(this);r.fxd=new Float32Array(12*6000);this.mote=0}
 clear(){this.li=[];this.deb=[];this.tr={};this.rings=[];this.X.clear()}
 ignite(...a){this.X.ignite(...a)}
 p(t,p,v,life,size,grow,c,a=1){if(this.n>=8191)return;const o=this.n*16,q=this.q;q[o]=p[0];q[o+1]=p[1];q[o+2]=p[2];q[o+3]=life;q[o+4]=v[0];q[o+5]=v[1];q[o+6]=v[2];q[o+7]=life;q[o+8]=size;q[o+9]=t;q[o+10]=R();q[o+11]=grow;q[o+12]=c[0];q[o+13]=c[1];q[o+14]=c[2];q[o+15]=a;this.n++}
 light(p,c,r,life){this.li.push({p,c,r,life,max:life})}
 // 当たり続けるレーザーの光は毎コマ置き換える。積み増すと光源の上限を埋め、坑道の照明を押し出してしまう
 beamLight(p,c,r){this.li.push({p,c,r,life:.02,max:.02,beam:true})}
 // 衝撃波の歪み。近い場所で続けて起きたら重ねず、輪が重なった縞にしない
 shock(p,r,L,a){for(const q of this.rings)if(!q.f&&dist(q.p,p)<q.r+r&&q.t<q.L*.7)return;this.rings.push({p,t:0,L,r,a,s:R()})}
 flush(){if(!this.n)return;const g=this.r.g.d.queue,b=this.r.bP;let i=0;while(i<this.n){const k=Math.min(this.n-i,this.N-this.h);g.writeBuffer(b,this.h*64,this.q,i*16,k*16);this.h=(this.h+k)%this.N;i+=k}this.n=0}
 // 爆発。大きさは k(約.4〜2)。中身は blast.js
 explode(p,k=1,v=[0,0,0]){this.X.boom(p,k,v)}
 dust(p,k,c,n=5,v=[0,0,0]){for(let i=0;i<n;i++){const d=sph();this.p(DUST,mad(p,d,3*k),add(v,mul(d,20*k)),.9+R()*1.3,(3+R()*4)*k,1.9,c,.5)}}
 sparks(p,n,dir,sp,c=[1,.5,.15],i=60){for(let k=0;k<n;k++)this.p(SPARK,p,add(mul(dir,sp*(.3+R())),mul(sph(),sp*.55)),.25+R()*.55,.07+R()*.08,0,c,i)}
 // 爆風で壊れた壁の部品は blast.js がまとめて順に誘爆させる
 piece(e,jet){if(e.why===2&&e.mesh===PM.panel)this.X.hold(e);else this.frag(e,jet)}
 frag(e,jet){const o=e.o,far=dist(e.p,jet.p),metal=e.mesh===PM.panel||e.mesh===PM.blade,yq=qaxis([0,1,0],e.yaw||0),q0=o.kind==='fan'?qmul(yq,qaxis([1,0,0],-(Math.atan2(e.p[1]-o.y,dot(sub(e.p,[o.x,o.y,o.z]),[-o.hz,0,o.hx]))))):metal?yq:qmul(yq,e.q);
  const c=norm(sub(e.p,jet.p)),push=e.why===2?70:e.why===3?26:140;if(this.deb.length<700){for(const[fm,fs,fn]of fragList(e))for(let k=0;k<fn;k++){const d=sph(),s=fs*(.7+R()*.6),p=mad(e.p,d,e.sc*.6),q0=qnorm([S(),S(),S(),S()]);this.deb.push({p,pp:p,q:q0,pq:q0,v:add(add(mul(c,push*(.3+R()*.7)),mul(d,push*.65)),[0,22*R(),0]),w:mul(sph(),metal?6:8),s,mesh:fm,t:0,L:2.4+R(),tint:e.tint})}}
  if(metal){this.sparks(e.p,e.why===2?5:9,c,90);if(R()<.5)this.p(FIRE,e.p,mul(sph(),16),.35+R()*.3,3.2,1.2,[.12,.12,.12],.8);if(R()<.4)this.p(SMOKE,e.p,mul(sph(),12),1.2+R(),4,1.8,[.13,.13,.13],.4)}
  else if(e.mesh===PM.ice){this.dust(e.p,1.1,[.78,.88,.96],2);for(let k=0;k<7;k++)this.p(SPARK,e.p,add(mul(sph(),75),mul(c,40)),.5+R()*.5,.13,0,[.55,.85,1],7)}
  else if(e.mesh===PM.mine)this.explode(e.p,.62);else this.dust(e.p,1.25,[.42,.31,.22],3);
  if(e.why===3&&far<900){this.light(e.p,[2600,3800,5200],70,.09)}}
 // --- 描画用の頂点 ---
 vtx(dist_,p,u,v,c,a,k,s=0){const r=this.r,cam=r.cam,b=dist_?r.fxd:r.fxv,n=dist_?r.nfd++:r.nfx++;const o=n*12;if(o+12>b.length){dist_?r.nfd--:r.nfx--;return}b[o]=p[0]-cam[0];b[o+1]=p[1]-cam[1];b[o+2]=p[2]-cam[2];b[o+3]=u;b[o+4]=v;b[o+5]=c[0];b[o+6]=c[1];b[o+7]=c[2];b[o+8]=a;b[o+9]=k;b[o+10]=s}
 strip(P,w,c,al,kind,seed=0,d=false,len_){const cam=this.r.cam;let pa,pb,pv,pp;for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],s=norm(cross(sub(b,a),sub(P[i],cam))),W=w(i),A=al(i),x=mad(P[i],s,-W),y=mad(P[i],s,W),v=len_?len_(i):i===0?0:pv+dist(P[i],P[i-1]);if(i>0){const q=(p,u,vv,aa)=>this.vtx(d,p,u,vv,c,aa,kind,seed);q(pa,-1,pv,pp);q(pb,1,pv,pp);q(y,1,v,A);q(pa,-1,pv,pp);q(y,1,v,A);q(x,-1,v,A)}pa=x;pb=y;pv=v;pp=A}}
 trail(id,p,on,max,o){const t=this.tr[id]||(this.tr[id]={P:[],o});t.o=o;t.P.push({p,a:on,t:0});t.live=true;if(t.P.length>max)t.P.shift()}
 // 筋の角を丸める。横転の始まりで翼の先が急に横へ動くと跡に角が付き、カメラの近くでは折れ線に見える。
 // 近い筋だけ、前後の点とならしてから、間を曲線でつなぐ(先端は機体に付けたまま)
 round(P0){const n=P0.length,cam=this.r.cam;if(n<3||dist(P0[n-1].p,cam)>70)return P0;
  const P=P0.map((q,i)=>{const m=Math.min(7,i,n-1-i);if(!m)return q;const p=[0,0,0];let w=0;for(let j=-m;j<=m;j++){const k=m+1-Math.abs(j),a=P0[i+j].p;p[0]+=a[0]*k;p[1]+=a[1]*k;p[2]+=a[2]*k;w+=k}return{p:[p[0]/w,p[1]/w,p[2]/w],a:q.a,t:q.t,l:q.l}});
  const Q=[];for(let i=0;i<n-1;i++){const b=P[i],c=P[i+1];Q.push({p:b.p,a:b.a,t:b.t,l:b.l,h:i});const m=Math.min(6,Math.ceil(dist(b.p,c.p)/Math.max(.5,Math.min(dist(b.p,cam),dist(c.p,cam)))/.05));if(m<2)continue;const a=P[Math.max(0,i-1)].p,d=P[Math.min(n-1,i+2)].p;for(let j=1;j<m;j++){const x=j/m,y=x*x,z=y*x;Q.push({p:[0,1,2].map(k=>.5*(2*b.p[k]+(c.p[k]-a[k])*x+(2*a[k]-5*b.p[k]+4*c.p[k]-d[k])*y+(3*b.p[k]-a[k]-3*c.p[k]+d[k])*z)),a:b.a+(c.a-b.a)*x,t:b.t+(c.t-b.t)*x,l:b.l+(c.l-b.l)*x,h:i+x})}}const e=P[n-1];Q.push({p:e.p,a:e.a,t:e.t,l:e.l,h:n-1});return Q}
 // 燃える破片の尾。点の間隔をそろえて1本の帯にする(コマごとの粒では玉に見える)
 tail(id,p,on,o){const t=this.tr[id]||(this.tr[id]={P:[],o}),P=t.P,n=P.length;t.o=o;t.live=true;if(n>1&&dist(P[n-2].p,p)<2.2){const q=P[n-1];q.p=p;q.t=0;q.a=on;q.l=P[n-2].l+dist(P[n-2].p,p)}else P.push({p,a:on,t:0,l:n?P[n-1].l+dist(P[n-1].p,p):0})}
 // 着水。s=破片の大きさ
 splash(p,s,v){const z=[0,0,0],h=clamp(6+7.5*Math.sqrt(s),6,24)*(.85+R()*.35),w=clamp(1.7+s*1.0,1.7,7),q=[p[0],.25,p[2]];this.p(FOAM,q,z,2.2+R()*.6,w*1.3,1.9,[1,1,1],1);this.p(COLUMN,q,z,.8+h*.03,w*1.55,0,[h*.42,0,0],.9);this.p(COLUMN,q,z,1.0+h*.035,w*.85,0,[h,0,0],1);for(let i=0;i<7;i++){const a=R()*6.283,o=5+R()*9;this.p(SPARK,q,[Math.cos(a)*o+v[0]*.12,h*(1.1+R()*1.3),Math.sin(a)*o+v[2]*.12],.55+R()*.5,.05+R()*.05,0,[.62,.72,.80],2.2)}}
 // 光の弾。P=末端→先端の点 r=芯の太さm W=にじみの半幅m c=色×強さ
 bolt(P,W,c){const n=P.length-1,l=[0];for(let i=1;i<=n;i++)l.push(l[i-1]+dist(P[i],P[i-1]));const L=l[n];if(L<.05)return;const A=norm(sub(P[1],P[0])),B=norm(sub(P[n],P[n-1])),Q=[mad(P[0],A,-W),...P,mad(P[n],B,W)],V=[-W,...l,L+W];this.strip(Q,()=>W,c,()=>W,24,L,false,i=>V[i])}
 beam(a,b,w,c,al){this.strip([a,b],()=>w,c,()=>al,1)}
 // 進行方向に開く円錐面(衝撃波の水蒸気・歪み)
 cone(p,f,u,r0,r1,l0,l1,c,al,kind,d=false,N=40,sd=0){const r=cross(f,u);const pt=(a,R,l)=>add(mad(p,f,l),add(mul(r,Math.cos(a)*R),mul(u,Math.sin(a)*R)));for(let i=0;i<N;i++){const a=i/N*6.28318,b=(i+1)/N*6.28318;const A=pt(a,r0,l0),B=pt(b,r0,l0),C=pt(b,r1,l1),D=pt(a,r1,l1),q=(x,u_,v)=>this.vtx(d,x,d?v:u_,d?u_:v,c,al,kind,sd);q(A,i/N*4,0);q(B,(i+1)/N*4,0);q(C,(i+1)/N*4,1);q(A,i/N*4,0);q(C,(i+1)/N*4,1);q(D,i/N*4,1)}}
 // --- 毎フレーム ---
 update(dt,G){const J=G.jet,s=G.sim,cam=this.r.cam,f=J.f,u=J.u,r=cross(f,u),v=J.vel,sp=s.v,bo=G.boost;
  const alive=s.dead<=0;if(alive&&dt>0){
   // 空気中の塵。速さを画面で感じさせる
   this.mote+=dt*sp*.55;while(this.mote>1){this.mote-=1;const a=R()*6.28,q=6+Math.pow(R(),.6)*70,z=150+R()*160;const p=add(mad(cam,f,z),add(mul(r,Math.cos(a)*q),mul(u,Math.sin(a)*q)));if(!this.sea||p[1]>2+this.wy(p[0],p[2]))this.p(MOTE,p,[S()*3,S()*3,S()*3],.8,.018+R()*.025,0,[.75,.82,.9],.7+bo*.5)}
   // 低空: 水しぶき・土煙
   const wy=this.sea?this.wy(J.p[0],J.p[2]):0,alt=J.p[1]-wy;if(this.sea&&alt<34&&!G.tunnel){const k=1-alt/34,n=Math.min(5,sp*dt*.30*(1+k));for(let i=0;i<n;i++){const b=R()*sp*dt,l=S()*7;this.p(WATER,add(mad([J.p[0],wy+.8,J.p[2]],v,-(14+b)/sp),mul(r,l)),add(mul(v,.18),add(mul(r,Math.sign(l)*(10+R()*26)),[0,(16+R()*34)*k,0])),.6+R()*.8,1.4+R()*2.4,2.0,[.80,.86,.9],.30*k+.05);if(R()<.35)this.p(SPARK,add([J.p[0],wy+.8,J.p[2]],mul(r,l)),add(mul(v,.35),[S()*30,30+R()*40,S()*30]),.5,.06,0,[.7,.8,.9],1.6)}}
   if(G.scrape){this.sparks(G.scrape.p,16,add(mul(norm(v),.7),mul(G.scrape.n,.6)),170,[1,.55,.2],80);this.light(G.scrape.p,[4200,2300,900],50,.07);G.scrape=null}}
  // 翼端の渦・噴流の尾
  const gl=clamp((s.g-3.2)/6,0,1),wt=x=>this.X.tip(J,x,G.rig);
  if(alive&&!G.hideJet){for(const x of[-1,1]){this.trail('w'+x,wt(x),clamp(gl*1.1+Math.abs(s.strafe)*.012+(s.hiG?.35:0),0,1),46,{w:.16,g:.7,c:[.92,.95,1],k:0,al:.75,L:.75});}}
  for(const k in this.tr){const t=this.tr[k],o=t.o;for(const q of t.P)q.t+=dt;while(t.P.length&&t.P[0].t>o.L)t.P.shift();if(!t.live&&!t.P.length){delete this.tr[k];continue}t.live=false;const P=o.k===21||o.k===0||o.k===26?this.round(t.P):t.P,near=o.k===21||o.k===0?i=>{const d=dist(P[i].p,this.r.cam);return o.k?clamp((d-3)/9,0,1):clamp((d-8)/14,0,1)}:()=>1;/* 目の前を通る跡は、短い線が折れて見えるので消していく */if(P.length>1)this.strip(P.map(q=>q.p),i=>Math.max(.03,o.w+P[i].t/o.L*o.g),o.c,i=>near(i)*P[i].a*o.al*Math.pow(1-P[i].t/o.L,1.3)*Math.min(1,(P.length?(P[P.length-1].h??P.length-1)-(P[i].h??i):0)*.5+(o.k===4||o.k===7||o.k===22||o.k===26?1:.15)),o.k,o.s??k.length*.37+(k.charCodeAt(1)||0)*.13,false,o.k===7||o.k===22||o.k===26?i=>P[i].l:undefined)}
  this.X.update(dt,G,G.cam||{p:cam,q:[0,0,0,1]});
  // 歪みの輪。ancは機体と一緒に進む輪
  for(const q of this.rings){q.t+=dt;const x=q.t/q.L;if(q.anc){q.off+=q.vo*dt;q.vo+=dt*170;q.p=mad(J.p,q.f,-q.off)}if(x>=1||x<0)continue;const e=1-Math.pow(1-x,3),n=q.f||norm(sub(q.p,cam)),uu=norm(cross(n,[.3,.9,.1]));const w=Math.min(1,q.r*14/Math.max(1,dist(q.p,cam)));this.cone(q.p,n,uu,q.r*e*.58,q.r*e,0,0,[1,1,1],q.a*w*(1-x)*(1-x),5,true,48,q.s||0)}this.rings=this.rings.filter(q=>q.t<q.L);
  // レーザー
  this.li=this.li.filter(l=>!(l.beam&&l.seen));
  this.X.beam(dt,s,J,alive);
  // 破片
  const inst=this.r;const by=new Map();for(const d of this.deb){d.t+=dt;d.pp=d.p;d.pq=d.q;if(dt>0){d.v=[d.v[0]*Math.exp(-.35*dt),d.v[1]-this.grav*dt,d.v[2]*Math.exp(-.35*dt)];d.p=mad(d.p,d.v,dt);const w=len(d.w);d.q=qnorm(qmul(qaxis(mul(d.w,1/(w||1)),w*dt),d.q));if(this.sea&&d.p[1]<0&&d.v[1]<0){this.splash(d.p,d.s,d.v);d.t=99}if(d.hot&&d.t<d.hot){const h=1-d.t/d.hot;this.tail(d.id||=('b'+(this.bid=(this.bid||0)+1)),d.p,.55+.45*Math.sqrt(h),{w:.55+d.s*.75,g:.9+d.s*1.3,c:[1,1,1],k:7,al:1,L:1.25,s:(this.bid*.381)%1});if(dt>.001)this.p(FLASH,d.p,d.v,.02,1.1+d.s*1.6,0,[1,.45,.13],4.5*h)}}if(d.t<d.L)(by.get(d.mesh)||by.set(d.mesh,[]).get(d.mesh)).push(d)}this.deb=this.deb.filter(d=>d.t<d.L);
  for(const[k,a]of by)inst.batch(k,()=>{for(const d of a){const s=d.s*smooth(d.L,d.L-.5,d.t);inst.inst(d.p,d.q,s,d.pp,d.pq,s,[d.tint,d.tint,d.tint,0])}});
  for(const l of this.li)l.life-=dt;this.li=this.li.filter(l=>l.life>0);this.flush()}
}
