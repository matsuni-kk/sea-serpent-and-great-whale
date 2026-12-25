// 真空の爆発と砂: 煙・霞・衝撃波の代わりに、一瞬の光、まっすぐ飛ぶ火花と破片、放物線で落ちる砂を出す。月面の fx だけを差し替える
import{add,sub,mul,mad,norm,cross,dot,dist,qnorm,clamp}from'../../math.js';
const R=Math.random,S=()=>R()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],SPARK=0,FLASH=8,SAND=[.52,.515,.50];
const DROP=new Set([1,2,4,5,6,7,10,11,21,22]); // 火球・煙・水・靄・塵・風の筋
export function vacuum(fx){const X=fx.X,p0=fx.p.bind(fx),trail=fx.trail.bind(fx);
 fx.p=(t,p,v,life,size,grow,c,a=1)=>{if(DROP.has(t))return;if(t===3||t===23){for(let i=0;i<2;i++)p0(SPARK,add(p,mul(sph(),size*.6)),add(v,mul(sph(),8)),life*(.7+R()*.6),.05+R()*.07,0,SAND,1.6);return}p0(t,p,v,life,size,grow,c,a)};
 fx.trail=(id,...a)=>{if(id==='w1'||id==='w-1')return;trail(id,...a)}; // 翼端の靄
 fx.tail=()=>{};
 const none=[];none.push=()=>0;Object.defineProperty(X,'vols',{get:()=>none,set:()=>{}});let near=[];
 const up=X.update.bind(X);X.update=(...a)=>{up(...a);X.vb.n=0}; // 機体のまわりの蒸気
 X.boom=(p,k=1,v=Z,o={})=>{const rad=30*Math.pow(k,1.1),sk=Math.sqrt(k);if(near.some(q=>dist(q.p,p)<(q.R+rad)*.42))return;const me={p:p.slice(),R:rad};near.push(me);X.at(.13,()=>near=near.filter(q=>q!==me));
  p0(FLASH,p,v,.05,rad*.70,.4,[1,.94,.84],60);p0(FLASH,p,v,.13,rad*1.25,.5,[1,.56,.24],6);
  // 噴き出したガスは一瞬で薄まる: 外へまっすぐ走る光の花びら
  for(let i=0,n=Math.round(10+12*k);i<n;i++){const d=norm(sph()),s=rad*(4+R()*4);p0(FLASH,mad(p,d,rad*.12),add(v,mul(d,s)),.14+R()*.14,rad*(.16+R()*.14),.8,R()<.5?[1,.62,.28]:[1,.40,.12],9)}
  for(let i=0,n=Math.round((40+70*k)*(o.few?.5:1));i<n;i++){const d=norm(sph()),s=(50+R()*R()*340)*sk;p0(SPARK,mad(p,d,rad*.15),add(v,mul(d,s)),.30+R()*.8,.06+R()*.07,0,R()<.6?[1,.50,.16]:[1,.78,.46],36)}
  if(fx.deb.length<420)for(let i=0,n=Math.round((6+12*k)*(o.few?.4:1));i<n;i++){const d=norm(add(sph(),[0,.3,0])),q=qnorm([S(),S(),S(),S()]);fx.deb.push({p:mad(p,d,rad*.2),pp:p,q,pq:q,v:add(v,mul(d,(40+R()*110)*sk)),w:mul(sph(),9),s:(.30+R()*.8)*sk,mesh:R()<.5?'dRock':'dRock2',t:0,L:2+R()*1.6,tint:.5,hot:0})}
  fx.li.push({p:p.slice(),c:[1,.60,.32].map(x=>x*(7000+16000*k)*(o.few?.5:1)),r:200+130*k,life:.24+.2*k,max:.24+.2*k,e:1.6,fl:R()*9});
  const sim=X.sim;if(sim&&!o.air){const sd=sim.solid(p);if(sd<rad*1.05){const n=sd>1.2?sim.normal(p):[0,1,0],g=mad(p,n,-Math.max(0,sd));X.scorch(g,g,Math.min(rad*.5,14),1,7,.7);sand(fx,g,n,k)}}
  if(k>1.25)for(let i=0,n=Math.round(k*3);i<n;i++)X.at(.06+R()*.45,()=>X.boom(mad(p,sph(),rad*.9),k*(.28+.22*R()),mul(v,.6),{air:1}))};
 X.smoke=dt=>{for(const m of X.vis||[]){const d=norm(m.v);trail('f'+m.id,mad(m.p,d,-1.2),1,7,{w:.62,g:-.35,c:[1,.50,.16],k:21,al:13,L:.055});trail('g'+m.id,mad(m.p,d,-1.2),1,26,{w:.20,g:-.1,c:[1,.42,.12],k:21,al:3.2,L:.30});if(dt>0)p0(FLASH,mad(m.p,d,-1.6),mul(d,m.sp),.02,1.7,0,[1,.62,.28],14)}X.vis=null};
 fx.sand=(p,k=1,n=[0,1,0])=>sand(fx,p,n,k);
 // 砂は円すい形に一斉に跳ね、混ざらず散らず、そのまま弧を描いて落ちる
 function sand(fx,p,n,k){const a=norm(cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),b=cross(n,a),sk=Math.sqrt(k);for(let i=0,m=Math.round(50+90*k);i<m;i++){const w=R()*6.2832,u=(16+R()*46)*sk;p0(SPARK,add(p,mul(sph(),2)),add(mul(n,u*(.85+R()*.3)),mul(add(mul(a,Math.cos(w)),mul(b,Math.sin(w))),u*.72)),1.2+R()*1.8,.07+R()*.12,0,SAND,2.2)}}}
