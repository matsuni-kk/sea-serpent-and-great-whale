// 自動操縦(目標タイムの算出・タイトルの背景・試走)。人と同じ x,y,fire,brake だけを出す。skill 0..1
// 進む先を48mおきの断面に切り、各断面の格子点を「かかる時間」で比べて一番速い通り道を選ぶ。
// 腕の差: 線取り(内側を通る・壁に寄る)、見直しの間隔、舵の遅れ、ブレーキ・近道の使い方。
// S.apx={noG,noFire,noCut}: その手段が使えないと分かって飛ぶ場合の計測用。lag=操作が効くまでの余分な遅れ(秒)の見込み
import{at}from'./course.js';import{V,yawMax}from'./sim.js';import{invCurve}from'./input.js';
import{clamp,lerp,damp,add,sub,mul,len,mix3}from'./math.js';
const AS=48,NI=13,NJ=8,NC=NI*NJ; // 断面の間隔(m)と、横×縦の格子数
function route(S,ln){const c=S._rt||(S._rt=[]);if(c[ln])return c[ln];const m=S.C.main,L=S.C.lines[ln],e=ln?L.s0+L.L:0,n=Math.ceil((ln?e+m.L-L.s1:m.L)/AS)+2;
  const pt=R=>!ln||R<L.s0?at(m,Math.min(R,m.L)):R<e?at(L,R-L.s0):at(m,Math.min(R-e+L.s1,m.L)),toR=s=>!ln||s<=L.s0?s:s<L.s1?L.s0+(s-L.s0)/(L.s1-L.s0)*L.L:s-L.s1+e;
  const on=o=>o.line===0?!(ln&&o.s>L.s0&&o.s<L.s1):o.line===ln,ob=[],gt=[],all=new Set();for(const o of S.lay.obs){let k,dl=0,dv=0;if(on(o))k=Math.round(toR(o.s)/AS);else{ // 別の道の障害物でも、谷がつながっていて通り道にかかる物は避ける対象に入れる
   let b=1e12,R0=0;const c=toR(o.s);for(let R=Math.max(0,c-300);R<c+300;R+=8){const a=pt(R),D=(o.x-a.x)**2+(o.z-a.z)**2;if(D<b){b=D;R0=R}}const a=pt(R0);if(Math.sqrt(b)>a.w+o.R)continue;dl=-(o.x-a.x)*a.hz+(o.z-a.z)*a.hx;dv=o.y-a.y;k=Math.round(R0/AS)}
   (ob[k]||(ob[k]=[])).push({o,dl,dv});all.add(o)}for(const g of S.lay.gates)if(!(ln&&g.s>L.s0&&g.s<L.s1))gt[Math.round(toR(g.s)/AS)]=g;
  return c[ln]={ln,pt,toR,ob,gt,all,st:new Array(n),cl:new Float32Array(n*NC).fill(NaN)}}function plan(Z,r,R,skill,X){const k0=Math.ceil((R+16)/AS),v=Math.max(Z.v,260),a0=r.pt(R),rx=Z.p[0]-a0.x,rz=Z.p[2]-a0.z,l0=-rx*a0.hz+rz*a0.hx,h0=Z.p[1]-a0.y,al=Math.max(.3,Z.vd[0]*a0.hx+Z.vd[2]*a0.hz),tl=(-Z.vd[0]*a0.hz+Z.vd[2]*a0.hx)/al,th=Z.vd[1]/al;
  const pro=skill>.85,skimW=X.skw||.12,mar=pro?Math.max(18,v*(X.mk||.042)):skill>.45?Math.max(19,v*.036):25,om=skill>.4&&!X.noG?yawMax(v*.85,true)*.92:yawMax(v,false)*.9,lim=om,turn=om/v,fire=!X.noFire;
  let C=new Float64Array(NC),D=new Float64Array(NC),S=new Float32Array(NC),S2=new Float32Array(NC),H=new Float32Array(NC),H2=new Float32Array(NC),W0=0,Y0=0;const from=[],N=clamp(Math.round(v*1.5/AS),9,17);
  for(let n=0;n<N;n++){const k=k0+n;let q=r.st[k];if(!q){const a=r.pt(k*AS);q=r.st[k]={a,sub:[-18,-6,6,18].map(u=>r.pt(k*AS+u)),w:clamp(a.w*.135,4.5,13)}}const a=q.a,w=q.w,ds=n?AS:k*AS-R,far=k*AS-R,dt=AS/v,G=r.gt[k],O=r.ob[k],F=new Int16Array(NC);D.fill(1e9);
   const reach=turn*.5*far*far+3,rh=.85/v*.5*far*far+3;
   for(let i=0;i<NI;i++)for(let j=0;j<NJ;j++){const c=i*NJ+j,l=(i-6)*w,h=(j-2)*10;let cl=r.cl[k*NC+c];if(cl!==cl){cl=99;for(const b of q.sub)cl=Math.min(cl,Z.full([b.x-b.hz*l,b.y+h,b.z+b.hx*l]));r.cl[k*NC+c]=cl}
    let e=cl<4?20:cl<mar?((mar-cl)/mar)**2*.35+(cl<11?(11-cl)*(X.nk??.16):0):0;if(pro&&cl>=14&&cl<V.skim)e-=(V.skim-cl)/(V.skim-6)*dt*skimW;e+=Math.abs(h)*2e-4+Math.abs(l)*(pro?5e-5:6e-4);
    if(!n){e+=Math.max(0,Math.abs(l-l0-tl*far)-reach)*.04+Math.max(0,Math.abs(h-h0-th*far)-rh)*.04}
    if(G){const d=Math.hypot(l,h),R=G.finish?48:G.r;if(d>R-3)e+=1+(d-R)*.01;else if(pro)e+=d<8?-.18:0;else e+=d*.004}
    if(O)for(const{o,dl,dv}of O)if(o.alive){let near=99;const an=o.ang+o.spin*far/v,co=Math.cos(an),si=Math.sin(an);for(const p of o.pc)if(p.a){const y=Math.hypot(p.l*co-p.v*si+dl-l,p.l*si+p.v*co+dv-h)-p.rad;if(y<near)near=y}if(near<13)e+=near<6?(fire?(pro?.12:.35)+Math.max(0,1-far/v/.6)*2.2:2.5):((13-near)/13)**2*(pro?.3:.4)}
    let b=1e9,bi=-1,bs=0,bh=0;if(!n){const sl=(l-l0)/ds,sh=(h-h0)/ds,y=v*(a.k+(sl-tl)/Math.max(ds,AS));b=.10*Math.min(y*y,9)*dt;bs=lerp(tl,sl,.5);bh=lerp(th,sh,.5)}
    else for(let u=Math.max(0,i-2);u<=Math.min(NI-1,i+2);u++)for(let t=Math.max(0,j-1);t<=Math.min(NJ-1,j+1);t++){const f=u*NJ+t;if(C[f]>1e8)continue;const sl=(l-(u-6)*W0)/ds,sh=(j-t)*10/ds,y=v*(a.k+(sl-S[f])/ds),z=v*(sh-H[f])/ds,x=Math.max(0,Math.abs(y)-lim);const g=C[f]+dt*((pro?-a.k*(l+(u-6)*W0)*.5:0)+.16*y*y+.12*z*z+x*x*3+sl*sl*.5+sh*sh*.5);if(g<b){b=g;bi=f;bs=sl;bh=sh}}
    D[c]=b+e;F[c]=bi;S2[c]=bs;H2[c]=bh}
   from.push(F);[C,D]=[D,C];[S,S2]=[S2,S];[H,H2]=[H2,H];W0=w}
  let b=0;for(let c=1;c<NC;c++)if(C[c]<C[b])b=c;const P=[];for(let n=N-1;n>=0;n--){const{a,w}=r.st[k0+n],l=((b/NJ|0)-6)*w,h=(b%NJ-2)*10;P[n]={R:(k0+n)*AS,p:[a.x-a.hz*l,a.y+h,a.z+a.hx*l]};b=from[n][b]}
  P.unshift({R,p:Z.p.slice()});return P}export function pilot(S,I,dt,skill=1){const v=S.v,X=S.apx||{},pro=skill>.85,L=S.C.lines,A=S.pi||(S.pi={x:0,y:0,L:0,B:0,T:0,P:null,s:S.s,br:0});
 if(S.dead>0){A.B=A.L||A.B;A.L=0;A.P=null;A.s=S.s;A.x=A.y=0;I.x=I.y=0;I.fire=I.brake=false;return I}
 if(S.phase==='count'){I.x=I.y=0;I.fire=false;I.brake=pro&&!X.noG&&S.cd>.12&&S.cd<1;return I}
 if(Math.abs(S.s-A.s)>200){A.L=A.B=0;A.P=null}A.s=S.s; // 開発用の瞬間移動の直後は計画を捨てる
 // 近道は入口の手前で決め、外れたり落ちたりしたら本線へ戻る
 if(pro&&!X.noCut&&!A.L)for(let q=1;q<L.length;q++)if(q!==A.B&&S.s>L[q].s0-420&&S.s<L[q].s0-60){A.L=q;A.T=0}
 if(A.L){const l=L[A.L];if(S.s>l.s1+20||(S.s>l.s0+60&&S.s<l.s1-120&&S.F.nearest(A.L,S.p[0],S.p[2],S._oa||(S._oa={})).d>l.w+30)){A.L=0;A.T=0}}
 const r=route(S,A.L),R=r.toR(S.s);if(!A.P||(A.T-=dt)<=0){A.T=pro?.07:skill>.45?.12:.2;A.P=plan(S,r,R,skill,X)}
 const P=A.P,La=clamp(v*.22,60,170)+(X.slow!==undefined?v*X.slow:(1-skill)*45),pick=u=>{let i=1;while(i<P.length-1&&P[i].R<u)i++;const a=P[i-1],b=P[i];return mix3(a.p,b.p,clamp((u-a.R)/(b.R-a.R),0,1))};
 // 舵が効くまでの遅れ(機首0.1秒+進路の流れ)のぶん先の姿勢を見込み、そこから通り道へ合わせる
 const wrap=a=>a-Math.round(a/6.28318)*6.28318,g=S.braking,sl=g?.143:.09,ex=X.lag||0,lag=.09+sl+ex,nh=-S.yaw,vh=Math.atan2(S.vd[2],S.vd[0]),mh=vh+wrap(nh-vh)*.55+S.yr*(lag*.2+ex*.6),hd=nh+S.yr*(.1+ex),pv=Math.asin(clamp(S.vd[1],-1,1)),mp=lerp(pv,S.pitch,.55),pd=S.pitch+S.pr*(.1+ex);
 const q=add(S.p,mul([Math.cos(mh)*Math.cos(mp),Math.sin(mp),Math.sin(mh)*Math.cos(mp)],v*lag)),w=sub(pick(R+v*lag+La),q),D=len(w),d=mul(w,1/D);
 const ya=wrap(Math.atan2(d[2],d[0])-hd),pi=Math.asin(d[1])-pd,wy=2*v*Math.sin(clamp(ya,-1.2,1.2))/D,wp=2*v*Math.sin(clamp(pi,-1.2,1.2))/D,free=yawMax(v,false),need=Math.abs(wy)/free;
 // ブレーキ: 舵だけでは曲がり切れない所で踏み、蓄えが満ちるか向きが合ったら離す。上手い人は曲がりの手前から踏む
 // 計画した道の、この先0.75秒の向きの変わり方から、必要な回頭の速さを出す
 let tw=0,ti=0;{const hd2=[];for(let i=0;i<P.length-1;i++)hd2.push(Math.atan2(P[i+1].p[2]-P[i].p[2],P[i+1].p[0]-P[i].p[0]));const n=Math.max(2,Math.round(v*.75/AS));let h=vh;for(let i=1;i<=n&&i<hd2.length;i++){tw+=wrap(hd2[i]-h);h=hd2[i];ti+=AS/v}}const need2=Math.abs(tw)/(ti||1)/free;
 I.brake=skill>.4&&!X.noG&&S.phase==='race'&&(g?(need2>(pro?X.bOff||.45:.6)||need>.8)&&!(S.charge>.97&&need2<1)&&S.brT<V.brT*.98:need2>(pro?X.bOn||.86:1.05)&&need>.6);
 const mt=yawMax(v,I.brake),mp2=V.pitch*Math.pow(270/Math.max(v,200),.3)*(I.brake?1.3:1),tx=clamp(invCurve(wy/mt),-1,1),ty=clamp(invCurve(wp/mp2),-1,1),tau=pro?.02:skill>.45?.05:.08;I.x=A.x=damp(A.x,tx,1/tau,dt);I.y=A.y=damp(A.y,ty,1/tau,dt);
 // ビーム: 行く手を塞ぐ物は必ず撃つ。上手い人は、段階の進みが取れる分だけ撃って止める
 I.fire=false;if(!X.noFire)for(const t of S.targets(Math.min(1450,v*(pro?2.6:2.1)),pro?.99:.985,4)){const o=t.o;if(pro&&I.brake&&t.d>v*.9)continue;const way=r.all.has(o)||o.kind==='mine';if(way&&(o.kind==='mine'||(pro?t.sc<(X.fsc||13)||(o.got<Math.min(o.n,12)&&t.d<v*1.9):t.sc<30+t.d*.02))){I.fire=true;break}}
 return I}
