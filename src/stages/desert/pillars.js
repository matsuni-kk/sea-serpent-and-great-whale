// 倒れる柱。ひびを撃つと、撃った側と反対へ倒れる。列は石の梁でつながり、倒れる柱が梁ごと次の柱を突いて、最大6本まで続く。
// 絵と当たりは必ず同じ pieces() を使う。倒れ方は時刻だけの式なので、途中から始めても同じ形になる
import{clamp,lerp,sat,smooth,add,sub,mul,mad,dot,norm,len,dist}from'../../math.js';import{at,DS}from'../track.js';import{ROWS,AUTO,GAP}from'./plan.js';import{hs}from'./terrain.js';
export const PL={snap:.62,max:6,lead:1.02,gap:.40,T1:2.0,T2:1.42,brk:.62,far:560,near:42,dmg:60,big:90,quake:150,hush:46,cut:[.10,.46,.78,1]};
// 倒れる部品(下・中・頭)の当たりの太さ。絵の輪郭の半幅の中央値に合わせた倍率。形(forge/shapes.mjs)を変えたら測り直す
const WID={pier:[1.34,1.16,1.55],col:[1,.91,1.24],bud:[1,.91,1.21],ob:[.91,.78,.64]};
// 倒れ始めからの秒 → 傾き(rad)。頭が重い棒が倒れる式を先に解いておく。接地で少しだけ跳ねる
const N=240,tab=(T,w0)=>{let lo=.02,hi=30;const sim=(k,rec)=>{let a=.02,w=w0,t=0;const h=T/N;for(let i=0;i<N;i++){if(rec)rec[i]=a;w+=k*Math.sin(a)*h;a+=w*h;t+=h}if(rec)rec[N]=a;return a};for(let i=0;i<40;i++){const m=(lo+hi)/2;sim(m)>1.5708?hi=m:lo=m}const r=new Float32Array(N+1);sim(lo,r);return r};
const TH=[tab(PL.T1,.18),tab(PL.T2,.52)];
export const tilt=(P,t)=>{if(t<=0)return 0;const T=P.n?PL.T2:PL.T1,x=t/T*N;if(x>=N){const u=t-T;return 1.5708-.055*Math.exp(-5*u)*Math.abs(Math.sin(u*9))}const i=x|0;return lerp(TH[P.n?1:0][i],TH[P.n?1:0][i+1],x-i)};
// 並びの文字 → 柱の表。面を開いた時に1度だけ作る
export function build(C,F){const m=C.main,R=[],up=[0,1,0];for(const[ri,[s0,sd,l,ty,h,r,pt]]of ROWS.entries()){let prev=null;for(let i=0;i<pt.length;i++){const ch=pt[i],s=s0+i*GAP;if(ch==='.'){prev=null;continue}const a=at(m,s),L=(ch==='s'?66:l)*sd,q=hs(ri,i,3),x=a.x-a.hz*L,z=a.z+a.hx*L,y=F.height(x,z),fl=a.y-a.c;
   const P={id:R.length,ri,i,ch,s,l:L,sd,ty,h:ch==='b'?h*(.34+.30*q):ch==='s'?60:h,h0:h,r:ch==='s'?11:r,x,z,y:Math.min(y,fl+7),fl,yaw:Math.atan2(-a.hz,a.hx),F:[a.hx,0,a.hz],R:[-a.hz,0,a.hx],full:'#cx'.includes(ch),crk:ch==='c'?[sd]:ch==='x'?[sd,-sd]:null,sd_:q,next:null,auto:0};
   if(prev&&prev.full&&P.full)prev.next=P;prev=P;R.push(P)}for(const[s,d]of AUTO)if(s===s0){const c=R.find(p=>p.ri===ri&&p.crk);c.auto=d}}return R}
export const fresh=P=>({P,st:'up',t:0,n:0,d:null,V:null,hits:null,lit:0,land:0,posts:null});
// 倒れる向き。撃った側と反対へ、道に沿った前向きも混ぜて斜めに倒す。方尖柱は梁がないので、隣に当たるよう前へ寄せる
export const fallDir=(P,side)=>{const a=P.ty==='ob'?.40:.74,b=Math.sqrt(1-a*a);return norm([P.F[0]*b+P.R[0]*-side*a,0,P.F[2]*b+P.R[2]*-side*a])};
// 部品の場所。[{a:下の端, b:上の端, u:軸の向き, r, k:番号, y:着地したか}]。0=根元の残り 1=下 2=中 3=頭
const O=[];
export function pieces(q,g,t=q.t){const P=q.P,h=P.h,C=PL.cut,out=[];const base=[P.x,P.y,P.z],up=[0,1,0];
 if(q.st==='up'){out.push({k:9,a:base,b:[P.x,P.y+h,P.z],u:up,r:P.r,th:0});return out}
 const d=q.d,th1=q.lean?Math.min(tilt(P0(q),t),q.lean):tilt(P0(q),t);
 // 根元は砕けて残る。胴は根元の上から、少し後ろへ蹴り出されながら倒れる
 const st=[P.x,P.y+h*C[0],P.z];out.push({k:0,a:base,b:st,u:up,r:P.r,th:0});
 const kick=smooth(.05,.9,t)*P.r*.55,T=q.n?PL.T2:PL.T1,tb=T*PL.brk;
 let p=[P.x-d[0]*kick,lerp(P.y+h*C[0],P.y+P.r*.55,smooth(.35*T,T,t)),P.z-d[2]*kick];
 for(let k=1;k<4;k++){const lag=(k-1)*(.13+.05*P.sd_)*smooth(tb,tb+.35,t),th=k===1||q.lean?th1:tilt(P0(q),t-lag),L=h*(C[k]-C[k-1]),sn=Math.sin(th),cs=Math.cos(th),yw=k>1&&!q.lean?(hs(P.id,k,5)-.5)*.42*smooth(tb,T+.25,t):0,cy=Math.cos(yw),sy=Math.sin(yw),D=[d[0]*cy-d[2]*sy,0,d[0]*sy+d[2]*cy];
  const u=[D[0]*sn,cs,D[2]*sn],gap=k>1&&!q.lean?(1.2+2.6*hs(P.id,k,6))*smooth(tb,T+.2,t):0;let a=mad(p,u,gap),b=mad(a,u,L);
  // 地面より下へは入らない。少しめり込んで止まる
  const ga=g(a[0],a[2])+P.r*.62,gb=g(b[0],b[2])+P.r*.62;let dn=0;if(a[1]<ga)a=[a[0],ga,a[2]];if(b[1]<gb){b=[b[0],gb,b[2]];dn=1}
  const w=sub(b,a),l=len(w)||1;out.push({k,a,b:mad(a,w,L/l),u:mul(w,1/l),r:P.r*WID[P.ty][k-1],th,dn});p=mad(a,w,L/l)}
 return out}
const P0=q=>q;
// 梁: この柱の頭と次の柱の頭をつなぐ。{a,b,on} on=0 はまだ乗っている 1=突いている 2=落ちて行く。null=もう地面
export function lintel(q,q2,g){const P=q.P,N=q2&&q2.P;if(!N)return null;const h=P.h+2.6,top=(Q)=>{const pc=pieces(Q,g),e=pc[pc.length-1];return mad(e.b,e.u,2.6)};
 if(q.st==='up'&&q2.st==='up')return{a:[P.x,P.y+h,P.z],b:[N.x,N.y+N.h+2.6,N.z],st:0};
 const e=q.st!=='up'?q:q2,t0=PL.brk*(e.n?PL.T2:PL.T1)*.92;
 if(e.t<t0||q.lean){const a=top(q),b=top(q2),w=sub(b,a),l=len(w)||1,L=GAP*1.0;/* 長さは変わらない。突いた先が頭より前へ出る */return{a:e===q?a:mad(b,w,-L/l),b:e===q?mad(a,w,L/l):b,st:1}}
 // 外れた後は、離れた時の勢いで落ちて2つに割れる
 const u=e.t-t0,Q=x=>({...x,t:x===e?t0:Math.max(0,x.t-u)}),A=Q(q),B=Q(q2);if(q2.st!=='up'&&A.t>0&&B.t<=0)B.st='up';if(q.st!=='up'&&B.t>0&&A.t<=0)A.st='up';const a=top(A),b=top(B),w=sub(b,a),l=len(w)||1,c=mad(a,w,GAP*.5/l),d=e.d,y=c[1]-14*u-46*u*u,gy=g(c[0]+d[0]*30*u,c[2]+d[2]*30*u)+3,dn=y<gy;
 return{c:[c[0]+d[0]*30*Math.min(u,1.6),Math.max(y,gy),c[2]+d[2]*30*Math.min(u,1.6)],u:mul(w,1/l),sp:Math.min(u,1.35),st:2,dn,e}}
const segd=(a,b,p)=>{const d=sub(b,a),q=dot(d,d)||1,u=sat(dot(sub(p,a),d)/q);return[len(mad(sub(p,a),d,-u)),u]};
export const near=(q,p,g,ex=0)=>{if(q.st==='up'){const P=q.P;return p[1]<P.y+P.h+ex&&Math.hypot(p[0]-P.x,p[2]-P.z)<P.r+ex?q:null}for(const c of pieces(q,g)){const[d]=segd(c.a,c.b,p);if(d<c.r+ex)return c}return null};
// ---- 1面ぶんの状態 ----
export function start(f,T,g){const D=f.d_;D.Q=T.map(P=>P.ch==='g'?{...fresh(P),st:'down',t:9,d:norm([P.F[0]*(.9-1.8*(P.id&1))+P.R[0]*P.sd*.5,0,P.F[2]*(.9-1.8*(P.id&1))+P.R[2]*P.sd*.5]),hits:[],land:4}:fresh(P));D.O=D.Q.slice().sort((a,b)=>a.P.s-b.P.s);D.W=[];D.ws=-1e9;D.g=g;D.act=[];D.n=0;D.used=0;D.i0=0;
 // 途中から始めた時、もう後ろにある勝手に倒れる列は倒れ終わっている
 for(const q of D.Q)if(q.P.auto&&f.s>q.P.s-60){let k=q,n=0;while(k&&n<PL.max){Object.assign(k,{st:'down',t:9,n,d:fallDir(k.P,q.P.crk[0]),hits:[],land:4});k=k.P.next&&D.Q[k.P.next.id];n++}}}
// 倒す。side=撃った側(-1左 1右)
export function topple(f,q,side,V,n=0,o={}){const D=f.d_;if(q.st!=='up')return false;q.st='fall';q.t=0;q.n=n;q.side=side;q.d=o.d||fallDir(q.P,side);q.V=V;q.hits=[];q.land=0;q.go=0;q.lean=o.lean||0;for(const e of q.posts||[])e.gone=1;q.posts=null;D.act.push(q);D.n++;f.emit('ptop',{p:[q.P.x,q.P.y+q.P.h*.12,q.P.z],q,n,d:q.d});return true}
const foe=(f,q,c,e,D)=>{q.hits.push(e);const big=e.own||e.heavy;f.emit('phit',{p:e.p.slice(),big,k:e.k});f.damage(e,big?e.sh||PL.big:PL.dmg,q.V,e.p.slice(),1)};
// 近くの柱だけを見る(後ろ150m〜前700m)。円形戦では窪地の柱
const win=f=>{const D=f.d_;if(f.mode!=='rail'){D.W=f.X?.pl||[];D.ws=-1e9}else if(Math.abs(f.s-D.ws)>25){D.ws=f.s;D.W=D.O.filter(q=>q.P.s>f.s-150&&q.P.s<f.s+720)}};
// ひびを的にするか: 溜め切っている時はいつでも。ミサイルは、照準をひびの近くへ持って行った時だけ(敵を狙ったついでに柱が倒れない)
export const aimed=f=>{if(f.phase!=='play')return()=>false;if(f.ch>=1)return()=>true;if(!(f.mh>0))return()=>false;return e=>{if(f.lks.includes(e))return true;const s=f.proj(e.p);return!!s&&s[2]>0&&Math.hypot((s[0]-f.cx)*1.78,s[1]-f.cy)<.17}};
export function step(f,dt){const D=f.d_,g=D.g;win(f);
 // ひび: 溜め切っている時と、ミサイルを構えている時だけ的になる。ふだんの撃ち合いの邪魔をしない
 const want=aimed(f);
 for(const q of D.W){const P=q.P;if(q.st!=='up'||!P.crk)continue;const ds=P.s-f.s;if(f.mode!=='rail'||ds>PL.far+60||ds<20){if(q.posts){for(const e of q.posts)e.gone=1;q.posts=null}continue}
  if(P.auto&&ds<P.auto&&f.phase==='play'){f.emit('stray',{p:[P.x,P.y+P.h*.2,P.z]});P.done=1;const V=f.vol();V.w=6;topple(f,q,P.crk[0],V);continue}
  if(!q.posts)q.posts=P.crk.map(sd=>f.unit('post',{m:'post',q,sd,on:false,t:3}));for(const e of q.posts){e.on=(want(e)||f.A.some(a=>a.tg===e))&&ds<PL.far&&ds>PL.near;if(e.hp<e.max)e.hp=Math.min(e.max,e.hp+30*dt)}}
 for(const q of D.act){q.t+=dt;const P=q.P,T=q.n?PL.T2:PL.T1;if(q.V)q.V.w=Math.max(q.V.w,.35);
  // 梁が次の柱を突く
  if(!q.go&&q.t>=(q.n?PL.gap:PL.lead)){q.go=1;const k=q.P.next&&D.Q[q.P.next.id];if(k&&k.st==='up'){if(q.n+1<PL.max)topple(f,k,q.side,q.V,q.n+1);else f.emit('phold',{p:[k.P.x,k.P.y+k.P.h*.9,k.P.z],q:k})}}
  const pc=pieces(q,g);
  if(q.land<4){for(const c of pc){if(!c.k)continue;
    for(const e of f.E){if(e.hp<=0||e.gone||e.k==='post'||e.hid||q.hits.includes(e)||!(e.on||e.k==='burrow'))continue;let d=1e9;for(const p of e.leg||[e.p])d=Math.min(d,segd(c.a,c.b,p)[0]);if(d<c.r+(e.leg?14:e.rad*.75+3))foe(f,q,c,e,D)}
    if(c.dn&&!(q.done_>>c.k&1)&&q.t>T*.7){q.done_=(q.done_||0)|1<<c.k;q.land++;landed(f,q,c)}}
   // 倒れて来る柱は自機にも当たる
   if(f.phase==='play'&&q.t>.25)for(const c of pc)if(c.k){const[d]=segd(c.a,c.b,f.p);if(d<c.r+2.2){if(!(f.rl>.08||f.lp>0)){f.why='柱';f.hurt(1,f.p);f.why=null}break}}}
  else if(!q.fin){q.fin=1;if(q.V)q.V.w=Math.max(q.V.w,.2)}
  if(q.t>T+1.4){q.st='down';if(q.V)q.V=null}}
 D.act=D.act.filter(q=>q.st==='fall')}
// 着地: 砂の波が広がり、近くの敵弾を消し、砂の下の機械を揺り出す
function landed(f,q,c){const D=f.d_,m=mul(add(c.a,c.b),.5);D.quake={p:m,t:f.t,id:(D.quake?.id||0)+1};let n=0;for(const b of f.B)if(!b.gone){const[d]=segd(c.a,c.b,b.p);if(d<PL.hush){b.gone=1;if(n++<14)f.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}}
 for(const e of f.E)if(e.k==='burrow'&&!e.up&&!e.gone&&dist(e.p,m)<PL.quake)e.pop=1;
 if(c.k===1)f.stop(.05,.16,'pfall');f.emit('pland',{p:m,a:c.a,b:c.b,u:c.u,r:c.r,k:c.k,n:q.n,q})}
// 自機の弾が当たる: ひびの的は unit が受けるので、ここは筒に当たった弾を止めるだけ
export function stopShot(f,b){if(b.w||b.k===2)return false;const D=f.d_;for(const q of D.W){const P=q.P;if(Math.abs(P.x-b.p[0])>120||Math.abs(P.z-b.p[2])>120)continue;if(b.tg?.q===q)continue;if(near(q,b.p,D.g,b.k===1?.2:0))return true}return false}
export function stopFoe(f,b){const D=f.d_;for(const q of D.W){const P=q.P;if(Math.abs(P.x-b.p[0])>115||Math.abs(P.z-b.p[2])>115)continue;if(near(q,b.p,D.g,1.2)){if(q.st!=='up')f.emit('pguard',{p:b.p.slice()});return true}}return false}
export function killed(f,e){// ひびが割れた
 const q=e.q;if(q&&q.st==='up'){const V=e.V_||f.vol();V.w=Math.max(V.w,4);f.d_.used++;if(f.mode==='rail')topple(f,q,e.sd,V);else{f.X?.brace?.(q);topple(f,q,e.sd,V,0,{d:e.dir?.(q)})}}}
