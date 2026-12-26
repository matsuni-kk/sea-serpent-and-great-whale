// 氷の面の絵と音。表面と光=shade.js 物の材質=mats.js 形=form.js 置き物=works.js
import{SUN,Z0,LAKE,zone}from'./plan.js';import{shade}from'./shade.js';import{props}from'./mats.js';import{meshes,MH,SH}from'./form.js';import{works,LAMPS}from'./works.js';import{rayPts,slopeV}from'./foes.js';import{front}from'./slope.js';import{GE,lightTo}from'./castle.js';import{castle,plate}from'./castle_big.js';import{mobForms,mobs,spr,beat,strike,hurt}from'./mobs_look.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],UP=[0,1,0];
const GOLD=[1,.84,.50],HOT=[1,.46,.12],RAY=[1,.13,.40],ICE=[.62,.88,1],SNOW=[.86,.90,.96],WIND=[.349,0,.937];
let NB=0,Q=new Map(),pv=new Map(),nx=new Map();
// 置く。t=[白く光る, 橙に照る, 0, 模様のずれ]。動く物は前のコマの場所も渡す
const put=(m,p,q,s=1,t=[0,0,0,.3],id)=>{const o=id!==undefined?pv.get(id):null;(Q.get(m)||Q.set(m,[]).get(m)).push([p,q,s,o?.[0]||p,o?.[1]||q,o?.[2]||s,t]);if(id!==undefined)nx.set(id,[p,q,s])};
const flush=R=>{for(const[m,A]of Q)if(R.m[m])R.batch(m,()=>{for(const a of A)R.inst(...a)});Q=new Map();pv=nx;nx=new Map()};
const ring=(fx,c,u,v,r,w,col,al,a0=0,a1=6.2832,n=36)=>{const P=[];for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);P.push(add(add(c,mul(u,Math.cos(a)*r)),mul(v,Math.sin(a)*r)))}fx.strip(P,()=>w,col,()=>al,21,.3)};
const line=(fx,P,w,col,al,g=.3)=>fx.strip(P,typeof w==='function'?w:()=>w,col,typeof al==='function'?al:()=>al,21,g);
const jet=(cx,p,v,w=1,k=1)=>{if(cx.dt>0){cx.fx.p(8,p,Z,.03,1.9*w,0,[1,.62,.28],9*k);cx.fx.p(8,p,v,.03,.9*w,0,[1,.85,.6],14*k)}};
// 敵の3つの部分(鋼・氷・灯)を同じ場所に置く
const trio=(k,e,q,s,g=.6)=>{const ph=(e.id*.377)%1,fl=e.flash||0;put(k,e.p,q,s,[fl,0,0,ph],e.id);put(k+'I',e.p,q,s,[fl,0,0,ph],e.id+.25);put(k+'L',e.p,q,s,[fl,g,0,ph],e.id+.5)};
const XA=[1,0,0],ZA=[0,0,1];
// 撃つ前のため(0..1)と、撃ってからの反動。gn=次に撃つまでの秒、shot=撃った数
const fire=(e,dt)=>{const g=e.gn,n=e.shot||0;if(e.g0!==undefined&&(g>e.g0+.25)||n>(e.n0||0))e.gk=0;else e.gk=(e.gk??9)+dt;e.g0=g;e.n0=n;return[g!==undefined&&g<.42&&g>0?smooth(.42,.06,g):0,strike(e.gk)]};
// 翼を付け根から動かす。fl=上げ下げ sw=後ろへたたむ
const wings=(k,e,q,s,H,fl,sw,g)=>{const t=[e.flash||0,0,0,(e.id*.377)%1];for(const d of[-1,1]){const p=add(e.p,qrot(q,mul([d*H[0],H[1],H[2]],s))),w=qmul(q,qmul(qaxis(UP,-d*sw(d)),qaxis(ZA,d*fl(d)))),n=d>0?'_r':'_l';put(k+n,p,w,s,t,'w'+e.id+n);put(k+'I'+n,p,w,s,t,'v'+e.id+n)}};
let DC=[];// 倒れて回りながら落ちる機体
// 区域ごとの露出(流氷原・谷・斜面・割れ目・湖・城)。日なたの広い所ほど下げて、影の青を沈める
const EX=[.68,.78,.60,.72,.68,.72];let ex_=0;
const face=e=>e.fb||(e.f?e.f:[0,0,1]);
const shards=(fx,p,n,k=1,v=Z,m=1)=>{for(let i=0;i<26*k;i++){const d=norm(add(sph(),mul(n,.8)));fx.p(0,mad(p,d,1+R_()*2),add(v,mul(d,(26+R_()*90)*m)),.35+R_()*.6,.10+R_()*.13,0,i%4?[.70,.88,1]:[1,.86,.68],i%4?9:16)}for(let i=0;i<4*k;i++)fx.p(2,mad(p,n,2),add(v,mul(add(sph(),n),12)),.7+R_()*.6,3+R_()*3,1.6,SNOW,.32)};
const gone=(cx,p,r)=>{const f=cx.f;return dist(p,f.p)>r};
const MB=mobs({put,shards,line,ring}); // 爆雷・狼・コウモリ
export default{id:'ice',big:{ice_seal:{max:16,tex:'ice_foes',det:.2,col:0,sw:[70,190]},ice_wolf:{max:6,tex:'ice_foes',det:.2,col:0,sw:[90,240]},ice_bat:{max:16,tex:'ice_foes',det:.2,col:0,sw:[70,190]},ice_castle:{max:6,det:.25,col:0,sw:[420,900]},ice_mirror:{max:14,tex:'ice_castle',det:.2,col:0,sw:[260,600]}},title:'氷　氷河と鏡の城',win:'鏡の城を砕いた',sun:SUN,sune:20,sunc:[18.6,13.4,8.7],dust:[.80,.86,.94],grav:9,expo:cx=>{const f=cx?.f,z=!f?0:f.mode==='ring'?5:zone(f.s);ex_=ex_&&cx.dt<.2?lerp(ex_,EX[z],1-Math.exp(-(cx.dt||.016)*1.6)):EX[z];return ex_},grade:()=>[1.2,.2,.45,1],indoor:()=>false,canyon:f=>f.mode==='rail'&&f.s>Z0[1]&&f.s<Z0[4],
 shader:(n,c,T)=>{c=shade(n,c,T);return n==='PROPS'?props(c,T.rep):c},meshes:()=>mobForms(meshes()),statics:F=>works(F),
 why:{折れ光:'赤い線は氷で折れて来る。太くなる前に横へ外す',爆雷:'縮んだ列を撃つと、全部続けて爆発する。跳ばれたら輪の外へ',狼:'溜め撃ちで氷の鎧を割り、跳ぶ前に仕留める',つらら:'赤紫の輪が出たら外へ。つららは撃てば砕ける',雪崩:'雪崩が走る間は左へ寄る',光:'橙の砲口が光ったら押し返すか、横へ外す'},
 marks:(f,win)=>[{n:'雪崩の斜面',s:8000,done:f.s>11700||win,on:false},{n:'鏡の城',s:f.end,done:win,on:!!f.X}],
 units:{...MB.units,
  mite(e,cx){const dt=cx.dt||0,[,k]=fire(e,dt),x=hurt(e,dt),v=1+.18*((e.id*.377)%1-.5),o=spr(e,'o',e.t>.35?1:0,13,.40,dt,0),a=cx.time*4.1*v+e.ph,q=qmul(qlook(e.f||[0,0,1],(e.roll||0)*1.15+.07*Math.sin(a*.5)+x*.8),qaxis(XA,.10*k+.05*Math.sin(a-.5)));
   trio('mite',e,q,.98,.7);wings('mite',e,q,.98,MH,d=>.05+.20*beat(a-.3)*o+.42*k+(d===e.hs_?x*1.2:x*.3)-(e.roll||0)*d*.22,d=>.95*(1-o)+.30*k-.10*Math.sin(a-.9));if(!gone(cx,e.p,520))for(const s of[-1,1])cx.fx.trail('mt'+e.id+s,add(e.p,qrot(q,[s*1.5,-.6,5.2])),1,8,{w:.42,g:-.3,c:HOT,k:21,al:3,L:.12})},
  skua(e,cx){const dt=cx.dt||0,[,k]=fire(e,dt),x=hurt(e,dt),v=1+.18*((e.id*.377)%1-.5),o=spr(e,'o',e.t>.5?1:0,10,.42,dt,0),a=cx.time*2.9*v+e.ph,q=e.tq||qmul(qlook(e.f||[0,0,1],(e.roll||0)*1.1+.05*Math.sin(a*.5)+x*.6),qaxis(XA,.12*k+.04*Math.sin(a-.6)));
   trio('skua',e,q,1.02,.7);wings('skua',e,q,1.02,SH,d=>-.75*(1-o)+.24*beat(a-.5)*o+.50*k+(d===e.hs_?x*1.1:x*.3)-(e.roll||0)*d*.30,d=>.55*(1-o)+.18*k+.35*Math.abs(e.roll||0));for(const s of[-1,1])cx.fx.trail('sk'+e.id+s,add(e.p,qrot(q,[s*4.7,.2,4.8])),1,12,{w:.8,g:-.5,c:HOT,k:21,al:3.6,L:.16})},
  aegis(e,cx){const{fx,time}=cx,dt=cx.dt||0,[w,k]=fire(e,dt),x=hurt(e,dt),op=spr(e,'o',e.op?1:0,9,.42,dt),q=e.tq||qmul(qlook(face(e),(e.roll||0)*.5+.05*Math.sin(time*1.7+e.id)+x*.5),qaxis(XA,.13*w-.20*k+.04*Math.sin(time*1.3+e.ph))),ph=(e.id*.377)%1,fl=e.flash||0,g=e.gd_||0;put('aegis',e.p,q,1.05,[fl,0,0,ph],e.id);put('aegisL',e.p,q,1.05,[fl,.75+.25*Math.sin(time*7+e.id),0,ph],e.id+.5);
   // 撃つ前は盾を引き寄せて傾け、撃つと押し出す。砲を開くと盾が横へずれる
   const kick=add(e.p,qrot(q,[2.6*op,-1.2*op,g*1.8+1.5*w-2.6*k]));put('shield',kick,qmul(q,qmul(qaxis(UP,.20*op+.07*Math.sin(time*1.7+e.id-.7)),qaxis(ZA,.14*w-.10*k+x*.6))),1.05,[g*.9,.05,0,ph],e.id+.25);
   // 背中の炉は橙に燃え、うしろの氷へも光を落とす
   const b=add(e.p,qrot(q,[0,.2,6.4]));if(cx.dt>0){fx.p(8,b,Z,.03,6.5,0,HOT,3.4);fx.p(8,b,Z,.03,2.6,0,[1,.8,.5],9)}if(!gone(cx,e.p,420))fx.beamLight(add(e.p,qrot(q,[0,0,12])),mul(HOT,2600),46)},
  prism(e,cx){const{fx,time,f}=cx,dt=cx.dt||0,r=e.ray,u=r?sat(r.t/r.T):0,x=hurt(e,dt),k=r?.go?strike(r.t-r.T):0,q=e.tq||qmul(qlook(face(e),.12*Math.sin(time*1.4+e.ph)+x*.6),qaxis(XA,.16*u*(1-k)-.30*k+.05*Math.sin(time*1.9+e.ph))),ph=(e.id*.377)%1,fl=e.flash||0;put('prism',e.p,q,1.05,[fl,0,0,ph],e.id);put('prismL',e.p,q,1.05,[fl,.3+1.4*u,0,ph],e.id+.5);if((e.pt=(e.pt??.3)-dt)<=0){e.pt=r&&!r.go?.17:1.05+.5*((e.id*.37)%1);e.pn=(e.pn||0)+1}// 結晶は6分の1ずつ、かちりと回って止まる。撃つ前は刻みが速い
   put('prismI',add(e.p,qrot(q,[0,.35*Math.sin(time*2.2+e.ph-.6),2.2*k-1.2*u])),qmul(q,qaxis(UP,spr(e,'c',(e.pn||0)*1.0472,24,.42,dt)+e.id)),1.05,[fl,r?.25+.75*u:0,0,ph],e.id+.25)},
  crawl(e,cx){const{fx,f,dt}=cx,[w,k]=fire(e,dt||0),x=hurt(e,dt||0),g=cx.time*(6.2+((e.id*.37)%1))+e.ph,q=e.tq||qmul(qlook(norm(mad(face(e),UP,-dot(face(e),UP)*.6)),.05*Math.sin(g*.7)+x*.4),qaxis(XA,.035*Math.sin(g)+.10*w-.17*k));put('crawl',e.p,q,1.05,[e.flash||0,0,0,(e.id*.377)%1],e.id);put('crawlL',e.p,q,1.05,[e.flash||0,1,0,0],e.id+.5);if(dt>0&&R_()<.8&&!gone(cx,e.p,480))fx.p(2,add(e.p,[S()*5,-4,S()*5]),add(mul(f.f,-14),[S()*6,7+R_()*7,S()*6]),.9+R_()*.5,3+R_()*3,1.8,mul(SNOW,2.2),.34)},
  hull(e,cx){const{fx,dt,f}=cx,q=qlook(e.f||f.f,(e.roll||0)*.4),h=1-e.hp/e.max;trio('hull',e,q,.86,.6+.3*Math.sin(cx.time*2));for(const s of[-1,1])for(const z of[1.2,27.4]){const p=add(e.p,qrot(q,[s*18.9,1.7,z*.86]));jet(cx,p,mul(f.f,-40),2.6,.8)}if(dt>0&&R_()<h*.8)fx.p(2,add(e.p,mul(sph(),16)),mul(f.f,(f.vs||0)*.5),1.5+R_(),5+R_()*5,2,[.12,.12,.13],.5)},
  lip(e,cx){const{fx,f,time}=cx,d=norm(cross(f.dir(e.s),UP)),q=qlook(mul(d,-1),0),on=e.on?.55+.45*Math.sin(time*8):0;put('lip',e.p,q,1.0,[e.flash||0,0,0,(e.id*.377)%1],e.id);put('lipL',e.p,q,1.0,[0,.2+1.2*on,0,0],e.id+.5);
   if(e.on)for(const x of[-18,0,18]){const p=add(e.p,qrot(q,[x,17.4,-4]));if(cx.dt>0)fx.p(8,p,Z,.03,5+3*on,0,HOT,2.2*on+.8)}}},
 boss(X,cx){const{f,fx,time,dt,R}=cx,H=X.heart,hp=H.hp/H.max,die=X.act==='die',k=die?sat(X.t/4.4):0,hc=H.p,beat=.72+.28*Math.pow(.5+.5*Math.sin(X.T*(hp<.5?7:4.4)),2);
  castle(cx,X,beat);
  if(!(die&&X.t>4.4)){const wk=X.wk>0,on=X.act==='in'?smooth(2.6,3.2,X.t):1;if(dt>0&&on>0){fx.p(8,hc,Z,.03,34+10*beat+26*k,0,HOT,.9+2.2*k);fx.p(8,hc,Z,.03,12,0,[1,.80,.48],4+8*k)}fx.beamLight(add(hc,mul(H.f||UP,18)),mul(HOT,(16000+9000*beat)*(1+2*k)),200);
   // 冠へ昇る光の柱
   fx.strip([add(hc,[0,8,0]),add(hc,[0,120,0])],()=>1.1+.5*beat,HOT,i=>(i?0:1.6)*beat*on,21,.4);
   if(wk&&dt>0&&R_()<.8)fx.p(0,add(hc,mul(sph(),12)),mul(sph(),60),.4+R_()*.4,.12,0,[1,.7,.35],24)}
  // 鏡の板
  for(const e of X.pl){plate(cx,X,e);if(e.hp<=0)continue;const q=qlook(e.n||[0,0,1],.12*Math.sin(X.T*.5+e.i)),fl=e.flash||0,lit=e.lit||0,cr=1-e.hp/e.max,j=cr>.6?mul(sph(),.25):Z,p=add(e.p,j);
   if(lit>.05){const d=norm(sub(hc,p));// 心臓までの光の通り道
    line(fx,[mad(p,d,6),mad(hc,d,-14)],.5*lit,GOLD,i=>1.5*lit*(.7+.3*Math.sin(time*14-i*3)));fx.beamLight(mad(p,e.n,8),mul(HOT,5200*lit),70);ring(fx,p,qrot(q,[1,0,0]),qrot(q,[0,1,0]),33+2*Math.sin(time*6),.40,GOLD,2.6*lit,time*1.4,time*1.4+4.4,30)}
   const r=e.ray;if(r&&r.t>0)beam(cx,r.rt?[e.p,lightTo(f,r)]:[hc,e.p,lightTo(f,r)],r);if(cr>.35&&dt>0&&R_()<cr*.5)fx.p(0,add(p,mul(sph(),20)),[S()*8,-6,S()*8],.8,.14,0,ICE,6)}},
 draw(cx){const{f,fx,R,time,dt,cam}=cx,G=f.g_;if(!G)return flush(R);
  // 凍った空気の中の爆発: 黒煙ではなく、すぐ薄れる白い霜の雲にする。敵弾と城が隠れない
  if(!fx.X.frost_){fx.X.frost_=1;const b=fx.X.boom;fx.X.boom=function(p,k=1,v,o={}){return fx.r.look?.id==='ice'?b.call(this,p,k,v,{...o,c:[.40,.46,.54],den:(o.den||1.15)*.50,L:(o.L||1)*.62}):b.call(this,p,k,v,o)}}
  for(const e of f.E)if(e.ray)beam(cx,rayPts(f,e),e.ray);
  // 撃つ前に見える、跳ね返った先の線
  const v=G.pv,la=G.va=lerp(G.va||0,v&&f.phase==='play'?1:0,1-Math.exp(-(dt||0)*14));if(v)G.v0=v;const w=G.v0;if(w&&la>.02&&!f.lz){const ok=w.ok?1:0,D=dist(w.a,w.b),n=Math.max(3,D/9|0),P=[];for(let i=0;i<=n;i++)P.push([0,1,2].map(a=>lerp(w.a[a],w.b[a],i/n)));
   const wd=i=>Math.max(ok?.42:.20,dist(P[Math.min(i,n)],cam.p)*(ok?.0052:.0024)),C=ok?GOLD:[.88,.92,1];line(fx,[mad(f.nose(),norm(sub(w.a,f.nose())),14),w.a],.10,C,.55*la);if(ok)line(fx,P,i=>wd(i)*4.2,C,.42*la,.8);line(fx,P,wd,C,i=>la*(ok?6.5:1.6)*(.55+.45*Math.pow(.5+.5*Math.sin(i*1.25-time*22),2))*(ok?1:1-i/(n+1)*.85));
   // 跳ねる向きを示す矢じり。壁から相手へ流れる
   const vd=norm(sub(w.b,w.a));for(let j=0;j<(ok?4:2);j++){const u=(time*(ok?1.5:1)+j/(ok?4:2))%1,c=mad(w.a,vd,D*u),z=dist(c,cam.p)*(ok?.026:.016),sd=norm(cross(vd,sub(cam.p,c))),bk=mad(c,vd,-z*1.25);line(fx,[mad(bk,sd,z),c,mad(bk,sd,-z)],z*.20,C,la*(ok?8:1.8)*Math.sin(u*3.14))}
   const N=norm(sub(norm(sub(w.b,w.a)),norm(sub(w.a,f.nose())))),u=norm(cross(N,UP)),t=cross(u,N),r=(2.4+.018*dist(w.a,f.p))*(1+.12*Math.sin(time*10));ring(fx,mad(w.a,N,.8),u,t,r,Math.max(.28,dist(w.a,cam.p)*.0036),C,la*(ok?4:2),time*2,time*2+6.2832,4);if(dt>0)fx.p(8,w.a,Z,.03,r*1.6,0,GOLD,la*(ok?4:1.6));
   if(ok&&w.e){const q=w.e.p||w.b,rr=(w.e.rad||9)+5+1.2*Math.sin(time*9),lw=Math.max(.42,dist(q,cam.p)*.0046),d=norm(sub(q,cam.p)),a=norm(cross(d,UP)),b=cross(a,d);for(const o of[0,1.5708,3.1416,4.7124])ring(fx,q,a,b,rr,lw,GOLD,7*la,o+.785-.38+time*.8,o+.785+.38+time*.8,8)}}
  // 跳ね返ったビーム
  if(G.lz&&f.lz?.p){const z=G.lz,d=norm(sub(z.b,z.a)),L=z.e?dist(z.e.p,z.a):dist(z.b,z.a);R.beam.put(0,z.a,d,{R:4.2*(1+.06*Math.sin(time*37)),L,front:1e6,pow:1.15,grow:.004,seed:.37});R.beam.put(1,z.a,d,{R:3.6,pow:1});fx.beamLight(z.a,[5200,15000,19000],110);if(dt>0)for(let i=0;i<5;i++)fx.p(0,z.a,add(mul(sph(),70),mul(d,40)),.25+R_()*.3,.11,0,ICE,26)}
  // 雪崩。雪煙の壁と転がる塊
  for(const a of G.av){const x=front(a),k=smooth(0,.5,a.t)*(1-smooth(a.T-1.6,a.T,a.t)),B=i=>[((i*.618034)%1),((i*.754878)%1),((i*.569840)%1)];if(k<=0)continue;
   for(let i=0;i<30;i++){const[r1,r2,r3]=B(i+1),s=a.s-118+r1*150,l=x-4+r2*46,h=Math.abs(Math.sin(a.t*(3+3*r3)+i))*(3+7*r3),p=add(f.P(s,l,slopeV(f,s,l)),[0,h,0]),z=1.6+4.4*r3*r3*1.3;put('blk'+i%3,p,qaxis(norm([r1-.5,r2-.3,r3-.5]),a.t*(4+5*r2)+i),z*k,[0,0,0,r1],'av'+a.s0+i)}
   if(dt>0){const n=9*k|0,V=mul(f.f,(f.vs||150)*.86);for(let i=0;i<n;i++){const s=a.s-150+R_()*190,l=x-10+R_()*64,p=f.P(s,l,slopeV(f,s,l)+R_()*7);fx.p(2,p,add(V,add(mul(f.rt,-10-R_()*16),[S()*8,8+R_()*22,S()*8])),1.0+R_()*.9,8+R_()*9,2.2,SNOW,.62)}for(let i=0;i<5;i++){const s=a.s-90+R_()*120,p=f.P(s,x-6+R_()*20,slopeV(f,s,x)+2+R_()*8);fx.p(0,p,add(V,[S()*30,14+R_()*30,S()*30]),.5+R_()*.5,.16,0,[1,.90,.78],6)}}}
  // 倒れた機体: 力が抜けて回りながら落ち、最後に氷ごと砕ける
  for(const o of DC){o.t+=dt||0;o.v=mul(add(o.v,[0,-70*(dt||0),0]),1-.5*(dt||0));o.e.p=add(o.e.p,mul(o.v,dt||0));o.e.tq=qmul(qaxis(o.ax,o.w*o.t),o.q);o.e.flash=Math.max(0,.8-o.t*5);this.units[o.e.k](o.e,cx);if(dt>0&&R_()<.6)fx.p(2,o.e.p,mul(o.v,.3),.7,3+R_()*2,1.8,[.30,.33,.38],.45);if(o.t>=o.T){shards(fx,o.e.p,UP,1.1,mul(o.v,.5));fx.shock(o.e.p,56,.32,1);fx.explode(o.e.p,.55)}}DC=DC.filter(o=>o.t<o.T);
  // 吹き流れる雪。きらめくのは太陽の側だけ
  if(dt>0&&f.phase!=='over'){const vf=mul(f.f,(f.vs||0)),far=f.B.length>5?.4:1;for(let i=0;i<3;i++){const o=add(mul(f.f,40+R_()*180),add(mul(f.rt,S()*70),mul(UP,-22+R_()*46))),p=add(cam.p,o),g=sat(dot(norm(o),SUN)*1.3);fx.p(0,p,add(mul(WIND,24+R_()*20),[0,-3-R_()*4,0]),1.0+R_()*.6,.045+R_()*.03,0,[1,.92,.80],(.5+4.5*g*g)*far)}
   if(f.mode==='rail'&&R_()<.35){const z=zone(f.s),sd=S()<0?-1:1,l=sd*(z===2&&sd>0?70+R_()*80:52+R_()*18),s=f.s+120+R_()*320,y=z===2&&sd>0?slopeV(f,s,l)+3:z?46+R_()*20:-20;fx.p(3,f.P(s,l,y),add(mul(WIND,16),[0,-7,0]),2.0+R_(),6+R_()*7,2.2,SNOW,.16*far)}}
  MB.draw(cx);flush(R)},
 lights(Ls,cx){const p=cx.cam.p,f=cx.f,A=[];for(const q of LAMPS){const d=sub(q,p),D=len(d);if(D<560&&dot(d,f.f)>-60)A.push([D,q])}A.sort((a,b)=>a[0]-b[0]);for(const[,q]of A.slice(0,14)){if(Ls.length>=58)break;Ls.push({p:q,r:58,c:[1540,680,260]})}},
 ev(e,cx){const{f,fx,gd,cam}=cx,sc=gd.sc,sh=v=>cam.sh=Math.max(cam.sh||0,sc.shake(v)),vf=mul(f.f,(f.vs||0)*.8);switch(e.t){
  case'bounce':{const u=norm(cross(e.n,UP)),k=e.big?2:1;if(e.big){shards(fx,e.p,e.n,1.4,Z);fx.shock(e.p,60,.28,.8);sh(.3)}else for(let i=0;i<7;i++)fx.p(0,e.p,add(mul(e.d,60),mul(sph(),46)),.22+R_()*.2,.09,0,ICE,22);fx.p(8,mad(e.p,e.n,1),Z,.09,6*k,1.2,[.80,.95,1],7);fx.light(mad(e.p,e.n,4),mul(ICE,1800*k),46,.10);for(let i=0;i<3*k;i++)fx.p(2,mad(e.p,e.n,1),mul(add(e.n,sph()),9),.5,1.6,1.8,SNOW,.3);break}
  case'puff':if(e.ice){for(let i=0;i<4;i++)fx.p(0,e.p,mul(sph(),40),.2,.07,0,ICE,10);break}for(let i=0;i<(e.big?9:3);i++)fx.p(2,e.p,add(mul(sph(),10),[0,6,0]),.7+R_()*.5,(e.big?3.4:1.7)+R_(),1.8,SNOW,.5);break;
  case'clink':{const n=norm(sub(f.p,e.p));for(let i=0;i<(e.k===1?16:5);i++)fx.p(0,e.p,add(vf,mul(add(n,sph()),40+R_()*40)),.2+R_()*.25,.08,0,ICE,16);fx.p(8,e.p,vf,.06,e.k===1?9:4,.4,[.85,.95,1],7);break}
  case'ray':if(e.q){fx.p(8,e.q,Z,.10,13,.8,RAY,8);fx.light(e.q,[6000,700,2200],80,.16);shards(fx,e.q,norm(sub(e.r,e.q)),.6,Z)}break;
  case'avgo':for(let i=0;i<34;i++)fx.p(2,add(e.p,[S()*26,S()*8,S()*26]),add(mul(f.rt,-18-R_()*26),[S()*10,8+R_()*22,S()*10]),1.6+R_()*1.2,9+R_()*10,2.2,SNOW,.6);fx.shock(e.p,90,.5,.8);sh(.7);break;
  case'bury':for(let i=0;i<14;i++)fx.p(2,add(e.p,mul(sph(),7)),add(vf,add(mul(sph(),20),[0,18,0])),1.2+R_(),7+R_()*6,2,SNOW,.7);sh(.25);break;
  case'bback':fx.shock(e.p,90,.34,1.2);shards(fx,e.p,f.f,1.6,vf);fx.p(8,e.p,vf,.09,18,.5,HOT,10);fx.light(e.p,mul(HOT,5000),100,.14);sh(.5);break;
  // 盾の機械が砲を開く。橙の火花の輪が、撃ち始める0.7秒前に出る
  case'kaiho':fx.shock(e.p,46,.5,.7);fx.p(8,e.p,vf,.5,15,.3,HOT,6);fx.light(e.p,mul(HOT,2600),60,.5);for(let i=0;i<18;i++){const a=i/18*6.283,d=add(mul(f.rt,Math.cos(a)),mul(UP,Math.sin(a)));fx.p(0,mad(e.p,d,9),add(vf,mul(d,34)),.45,.12,0,HOT,20)}break;
  case'turn':if(e.want)for(let i=0;i<8;i++)fx.p(0,add(e.p,mul(sph(),22)),mul(sph(),26),.4+R_()*.3,.10,0,HOT,14);break;
  case'shatter':for(let i=0;i<5;i++)shards(fx,add(e.p,mul(sph(),16)),mul(e.n,S()),1.6,Z,1.1);fx.shock(e.p,130,.45,1.4);fx.X.boom(e.p,.22,Z,{air:1,few:1,den:.10,L:.5});for(let i=0;i<12;i++)fx.p(2,add(e.p,mul(sph(),18)),add(mul(sph(),26),[0,6,0]),1.0+R_()*.9,5+R_()*6,2,SNOW,.34);sh(.9);break;
  case'regrow':fx.shock(e.p,240,.6,1.2);sh(.4);break;
  case'crumble':shards(fx,e.p,UP,1.2*e.k,Z);if(e.k>1.1)fx.X.boom(e.p,.45*e.k,Z,{few:1,den:.12});sh(.45);break;
  case'fall':for(let i=0;i<8;i++)shards(fx,add(e.p,mul(sph(),34)),UP,2,Z,1.5);fx.shock(e.p,420,.9,2);fx.X.boom(e.p,1.1,Z,{few:1,den:.2,L:.5});for(let i=0;i<44;i++){const a=i/44*6.283;fx.p(2,add(e.p,[Math.cos(a)*30,-30,Math.sin(a)*30]),[Math.cos(a)*70,8+R_()*14,Math.sin(a)*70],2+R_(),14+R_()*10,2.4,SNOW,.6)}sh(2);break;
  case'kill':if(e.e&&['skua','aegis','prism','crawl'].includes(e.k)&&DC.length<8){const d={...e.e,ray:null,sp_:undefined,p:e.p.slice()};DC.push({e:d,v:add(mul(f.f,(f.vs||0)*.8),[S()*18,14+R_()*10,S()*16]),q:qlook(face(e.e),0),ax:norm([1,.4*S(),.8*S()]),w:(2.6+R_()*2.4)*(R_()<.5?-1:1),t:0,T:.42+R_()*.16})}break;
  default:MB.ev(e,cx)}},
 hint(f,q){const G=f.g_;if(!G||f.phase!=='play')return null;if(q.i0===undefined)q.i0=q.i1=q.i2=q.i3=q.i4=q.i5=0;const D=G.demo===1||G.demo===2&&f.s<1400&&f.E.some(e=>e.demo&&e.ray);if(f.s<700&&f.mode==='rail')return null;
  if(f.mode==='ring'){if(f.X?.rb&&(q.b1||0)<200&&f.X.pl.some(e=>e.ray?.rt)){q.b1=(q.b1||0)+1;return[null,'光っていない鏡を撃つと、光が返って来る',-1]}if(f.X?.act==='fight'&&(q.b0||0)<1){if(q.bz===undefined)q.bz=G.bn;if(G.bn>q.bz+5)q.b0=1;return f.X.pl.some(e=>e.al)?[0,'橙に光った鏡を撃つと、心臓へ跳ね返る',0]:null}return null}
  if(D)return[null,'青い氷は、光を跳ね返す',-1];
  if(q.i4<230&&f.s<2150&&f.E.some(e=>e.k==='seal'&&e.on)){q.i4++;return[0,'列が縮んだ時に1体撃つと、続けて爆発する',0]}
  if(q.i5<230&&f.s<5100&&f.E.some(e=>e.k==='wolf'&&e.on&&e.ar>0)){q.i5++;return[0,'長押しの溜め撃ちで、狼の氷の鎧を割る',0]}
  if(f.s<4800&&!G.bw&&f.E.some(e=>e.k==='aegis'&&!e.dumb&&e.t>1.6))return G.pv?.ok?[0,'線がつながった　そのまま撃つ',0]:[null,'盾の敵は、青い氷に撃って裏へ当てる',0];
  if(f.E.some(e=>e.k==='prism'&&e.ray&&!e.dumb&&!e.demo)&&q.i1<240){q.i1++;return[null,'赤い線は、氷で折れて来る',-1]}
  if(f.s>8700&&f.s<11200&&!G.av.length&&q.i2<420&&f.E.some(e=>e.k==='lip'&&e.on)){q.i2++;return[0,'灯の立つ雪庇を撃つと、雪崩が下の敵を飲む',0]}
  if(G.av.length&&f.l>12){return[null,'雪崩の間は左へ',-1]}return null},
 sound(e,au,f){const r=.95+R_()*.10,F=(n,p,o)=>au.f(n,p,o);switch(e.t){
  // 氷に当たる音は高く澄んだ割れ音。跳ねた数だけ少しずつ音程が上がる
  case'bounce':if(e.big){F('break_ice',e.p,{rate:1.35*r,g:4,near:.2});F('gate_center',null,{rate:1.5,g:-5});return true}if(au.lim('ib',.055)){const n=NB++%5;F('break_ice',e.p,{rate:1.9+.12*n,g:-3,near:.25})}return true;
  case'puff':if(au.lim('ip',.09))F('debris_ice',e.p,{rate:.8*r,g:-8,near:.2});return true;
  case'clink':if(au.lim('ic',.10))F('break_ice',e.p,{rate:1.05*r,g:e.k===1?2:-4,near:.25});return true;
  case'rayaim':F('warn_pull',e.p,{rate:1.55,g:-2,near:.35});return true;
  case'ray':F('beam_start',e.q||e.p,{rate:1.7*r,g:0,near:.3});if(e.q)F('break_ice',e.q,{rate:1.5*r,g:0,near:.3,delay:.03});return true;
  case'avgo':F('blast_l',e.p,{rate:.62,g:4,near:.35});F('pass_large',null,{rate:.55,g:5,delay:.25});F('debris_ice',e.p,{rate:.6,g:4,near:.3,delay:.15});return true;
  case'bury':F('debris_ice',e.p,{rate:.75*r,g:4,near:.3});F('break_metal',e.p,{rate:.9*r,g:0,near:.25});return true;
  case'bback':F('blast_m',e.p,{rate:1.15*r,g:4,near:.25});F('break_ice',e.p,{rate:.9,g:4,near:.25});return true;
  case'kaiho':F('spool',e.p,{rate:1.55*r,g:3,near:.35});return true;
  case'turn':F('spool',e.p,{rate:e.want?1.3:1.0,g:e.want?0:-6,near:.3});return true;
  case'shatter':F('blast_l',e.p,{rate:1.2,g:3,near:.25});F('break_ice',e.p,{rate:.62,g:7,near:.25});F('debris_ice',e.p,{rate:.8,g:5,near:.25,delay:.12});return true;
  case'regrow':F('warn_wall',null,{rate:.7,g:0});F('debris_ice',null,{rate:.5,g:2});return true;
  case'crumble':if(au.lim('icr',.12))F('break_ice',e.p,{rate:.55+R_()*.3,g:3,near:.3});return true;
  case'fall':F('blast_xl',e.p,{rate:.62,g:7,near:.15});F('debris_ice',e.p,{rate:.45,g:8,near:.2,delay:.1});return true}return MB.sound(e,au)}};
// 折れて来る光。細い線で見せてから、太い光になる
function beam(cx,P,r){const{fx,time,dt,cam}=cx;if(r.t<0)return;const c=r.safe?[1,.62,.22]:RAY,W=(Q,m,k)=>i=>Math.max(m,dist(Q[Math.min(i,Q.length-1)],cam.p)*k);// 遠くても画面で同じ太さに見せる
 const cut=(a,b,u)=>[0,1,2].map(i=>lerp(a[i],b[i],u)),seg=(a,b,n=6)=>Array.from({length:n+1},(_,i)=>cut(a,b,i/n));
 if(!r.go){const u=sat(r.t/r.T),a=(1.1+2.8*u*u)*(u>.72?.55+.45*Math.sin(time*62):1),g=smooth(0,.35,u),L=seg(P[0],P.length>2?P[1]:P.at(-1));line(fx,L,W(L,.22,.0022),c,a);
  if(P.length>2){const T=seg(P[1],cut(P[1],P[2],g));line(fx,T,W(T,.26,.0030),c,a*1.2);const z=dist(P[1],cam.p)*.012;if(dt>0)fx.p(8,P[1],Z,.03,z*(1.4+3*u),0,c,3+5*u);ring(fx,P[1],norm(cross(sub(P[1],cam.p),UP)),UP,z*(2.6-1.4*u),z*.16,c,2+3*u,0,6.2832,20)}
  if(dt>0)fx.p(8,P[0],Z,.03,5+10*u,0,c,1.5+4*u);return}
 const k=1-sat((r.t-r.T)/r.on),w=.35+.65*k;for(let i=1;i<P.length;i++){const L=seg(P[i-1],P[i]);line(fx,L,W(L,4.4*w,.010*w),c,3.2*k,.4);line(fx,L,W(L,1.5*w,.0036*w),[1,.80,.86],16*k,.5)}if(P[2])fx.beamLight(P[1],mul(c,22000*k),120);fx.beamLight(P[0],mul(c,12000*k),90)}
