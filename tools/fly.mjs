// 本番と同じ飛行モデルと入力処理で自動走行し、完走・時間・衝突・段階の届き方と、偏った飛び方との差を測る
// 使い方: node tools/fly.mjs [飛び方の名前の一部|all] [回数] [-v]  回ごとに発進直後の速度・操作の始まり・反応時間・入力の揺れの種を変える
import{at}from'../src/course.js';import{buildCourse}from'../src/course.js';import{makeField}from'../src/density.js';import{makeLayout}from'../src/layout.js';import{Sim,V,yawMax}from'../src/sim.js';import{STAGE}from'../src/stage.js';import{keyAxis,stickAxis,aimAxis,curve}from'../src/input.js';import{rng}from'../src/math.js';
const AX=JSON.parse(process.env.A||'{}'),LK=+(process.env.LK||1.8),C=buildCourse(),F=makeField(C),L=makeLayout(C),S=new Sim(F,L),dt=1/120;
if(process.env.V)Object.assign(V,JSON.parse(process.env.V)); // 数値を振って試すとき用
// 人の操作の模型: 自動操縦が出した「こうしたい舵」を、反応の遅れ・見直しの間隔・狙いの揺れ・押すか離すかの粗さに通す
//  react=反応秒の幅 comp=自分の遅れを見込める割合 hz=1秒あたりの見直し回数 noise=狙いの揺れ dev=key/pad/mouse/raw
const P={上手:{sk:1,react:[.10,.14],comp:.9,hz:20,noise:.03,dev:'pad'},普通:{sk:.6,react:[.2,.26],comp:.55,hz:8,noise:.16,dev:'key'},初心者:{sk:.3,react:[.25,.35],comp:.45,hz:7,noise:.2,dev:'key'}};
const up=P.上手,M={...P,撃たない:{...up,apx:{noFire:1,noCut:1},f:I=>{I.fire=false}},撃ちっぱなし:{...up,f:I=>{I.fire=true}},ブレーキなし:{...up,apx:{noG:1},f:I=>{I.brake=false}},踏みっぱなし:{...up,f:I=>{I.brake=true}},ブレーキ連打:{...up,f:(I,s)=>{I.brake=Math.floor(s.t*8)%2===0}},無操作:{none:1,sk:1,react:[0,0],comp:0,hz:20,noise:0,dev:'raw'}};
const more={理想:{sk:1,react:[0,0],comp:0,hz:120,noise:0,dev:'raw'},理想ブレーキなし:{sk:1,react:[0,0],comp:0,hz:120,noise:0,dev:'raw',apx:{noG:1}},普通マウス:{...P.普通,dev:'mouse'},普通パッド:{...P.普通,dev:'pad'},初心者マウス:{...P.初心者,dev:'mouse'},初心者パッド:{...P.初心者,dev:'pad'},上手キー:{...up,dev:'key'},上手マウス:{...up,dev:'mouse'},普通ブレーキなし:{...P.普通,apx:{noG:1},f:I=>{I.brake=false}},普通撃ちっぱなし:{...P.普通,f:I=>{I.fire=true}},直線でも踏む:{...up,f:(I,s)=>{if(s.t%3<.6)I.brake=true}},近道なし:{...up,apx:{noCut:1}},初心者撃たない:{...P.初心者,apx:{noFire:1},f:I=>{I.fire=false}}};
export function fly(m,q,cb){const r=rng(977*q+13),lag=m.react[0]+(m.react[1]-m.react[0])*r();S.reset();S.apx={...(m.apx||{}),...AX,lag:lag*m.comp,slow:lag*(m.look??LK)};const D={},I={x:0,y:0,fire:false,brake:false},Q=[];let kx=0,ky=0,T=0,nx=0,ny=0,hold={x:0,y:0,fire:false,brake:false},tick=0,go=false,sx=0,sy=0;
 while(S.phase!=='done'&&T<240){
  if(!m.none){S.auto(D,dt,m.sk);Q.push({x:D.x,y:D.y,fire:D.fire,brake:D.brake});const late=Q.length>Math.round(lag/dt)?Q.shift():null;
   if(late&&(tick-=dt)<=0){tick=1/m.hz*(.7+.6*r());nx=(r()+r()-1)*m.noise;ny=(r()+r()-1)*m.noise;hold=late}
   const hx=hold.x+nx,hy=hold.y+ny;
   if(m.dev==='key'){ // 押す・離すだけで目標の舵に寄せる。押し時間の刻みで調整する
    const b=.16;sx=hx>kx+b&&hx>.12?1:hx<kx-b&&hx<-.12?-1:Math.abs(hx)>.85?Math.sign(hx):sx&&Math.sign(hx)===sx&&Math.abs(hx)>Math.abs(kx)?sx:0;sy=hy>ky+b&&hy>.12?1:hy<ky-b&&hy<-.12?-1:0;kx=keyAxis(kx,sx,dt);ky=keyAxis(ky,sy,dt);I.x=kx;I.y=ky}
   else if(m.dev==='mouse'){const mt=yawMax(S.v,hold.brake);I.x=aimAxis(curve(Math.max(-1,Math.min(1,hx)))*mt/3.4+Math.sign(hx)*.012,mt);I.y=aimAxis(curve(Math.max(-1,Math.min(1,hy)))*.9/3.4+Math.sign(hy)*.012,.9)}
   else if(m.dev==='pad'){const inv=a=>{const s=Math.sign(a);a=Math.min(1,Math.abs(a));let t=a;for(let i=0;i<4;i++)t=a/(.7+.3*t);return s*(.1+.85*t)};I.x=stickAxis(inv(hx));I.y=stickAxis(inv(hy))}else{I.x=hx;I.y=hy}
   I.fire=hold.fire;I.brake=S.phase==='count'?D.brake:hold.brake}
  m.f?.(I,S);if(S.phase==='race'&&S.t<q*.05)I.x=I.y=0;
  S.step(dt,I);T+=dt;if(!go&&S.phase==='race'){go=true;S.v+=(r()-.5)*40}cb?.(S,I,dt);S.ev.length=0}
 return S}
export{S,C,L,M,more,at};const f2=x=>x.toFixed(2),avg=a=>a.reduce((x,y)=>x+y,0)/(a.length||1);
if(process.argv[1]?.endsWith('fly.mjs')){const only=process.argv[2]||'基本',runs=Math.max(1,+process.argv[3]||1),vb=process.argv.includes('-v'),A={...M,...more};
 for(const n in A){if(only==='基本'?!M[n]:only!=='all'&&!only.split(',').some(k=>k.endsWith('$')?n===k.slice(0,-1):n.includes(k)))continue;const R=[];
  for(let q=0;q<runs;q++){const st=new Array(6).fill(0),cr=[],sc=[],fst=new Array(6).fill(0);let br=0,fi=0,sk=0,rel=0,k=0,av=0,topS=[];const w={};fly(A[n],q,(s,I)=>{if(s.phase==='race'){st[s.stage]+=dt;k+=dt;av+=s.v*dt;br+=s.braking*dt;fi+=!!I.fire*dt;sk+=s.skim*dt}for(const e of s.ev){if(e.t==='crash')cr.push(Math.round(s.s)+e.k);if(e.t==='scrape'||e.t==='hit'){if(!sc.length||s.s-sc[sc.length-1]>250)sc.push(Math.round(s.s))}if(e.t==='release')rel++;if(e.t==='stage'){if(!fst[e.n])fst[e.n]=s.t;if(e.n===5)topS.push(Math.round(s.s))}if(e.t==='stagedown')w[e.why]=(w[e.why]||0)+1}});
   const ok=S.phase==='done';R.push({ok,t:ok?S.final:NaN,c:S.crashes,sc:S.scrapes,st,k,av:av/k,br:br/k,fi:fi/k,sk:sk/k,rel,top:S.topStage,topN:S.topN,pen:S.pen,cut:S.cuts,tv:S.top,s:S.s,src:{...S.src}});
   if(vb)console.log(n,q,ok?f2(S.final):'未完'+(S.s|0),'衝突',S.crashes,cr.join(),'接触',S.scrapes,'@',sc.join(),'下降',JSON.stringify(w),'初到達',fst.map(x=>x?x.toFixed(0):'-').join('/'),'最高@',topS.join())}
  const ok=R.filter(r=>r.ok),T=ok.map(r=>r.t),tot=avg(R.map(r=>r.k));
  console.log(n.padEnd(9,'　'),`完走${ok.length}/${runs}`,T.length?`平均${f2(avg(T))} (${f2(Math.min(...T))}–${f2(Math.max(...T))})`:`到達${(avg(R.map(r=>r.s))/1000).toFixed(1)}km`,'激突',R.map(r=>r.c).join('/'),'接触',R.map(r=>r.sc).join('/'),'最高段階',R.map(r=>r.top+1).join('/'),'最高段階の回数',R.map(r=>r.topN).join('/'),'段階の割合%',st6(R),'平均m/s',avg(R.map(r=>r.av)).toFixed(0),'ブレーキ%',(avg(R.map(r=>r.br))*100).toFixed(0),'押出',avg(R.map(r=>r.rel)).toFixed(0),'ビーム%',(avg(R.map(r=>r.fi))*100).toFixed(0),'壁際%',(avg(R.map(r=>r.sk))*100).toFixed(0),'罰',avg(R.map(r=>r.pen)).toFixed(1),'近道',avg(R.map(r=>r.cut)).toFixed(1),'進みの内訳',Object.keys(R.reduce((a,r)=>({...a,...r.src}),{})).map(k=>k+avg(R.map(r=>r.src[k]||0)).toFixed(1)).join(' '))}
 function st6(R){return[0,1,2,3,4,5].map(i=>(avg(R.map(r=>r.st[i]/r.k))*100).toFixed(0)).join('/')}}
