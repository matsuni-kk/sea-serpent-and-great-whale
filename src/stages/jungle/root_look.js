// ボス「根の機械」の絵。Tripoで1体丸ごと作った assets/boss/jungle_root を、骨80本で動かす
// 胴の場所・向き・根の形は root_move.js が決めた物をそのまま使う(当たりと同じ)。ここで足すのは、扉・炉・水の玉・角の遅れと、焦げ・水・光・土
import{add,sub,mul,mad,dot,cross,norm,len,lerp,sat,clamp,damp,smooth,qaxis,qmul,qrot,qlook}from'../../math.js';import{NR,EYES,HIT,rootQ,tip}from'./roots.js';import{spr}from'./mobs_look.js';
const R=Math.random,S=()=>R()*2-1,X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],FC=[1,.42,.10],K=9,TH=1.42,inv=q=>[-q[0],-q[1],-q[2],q[3]];
// 節ごとの横の向き。付け根の横から始めて、根の曲がりに沿わせて先へ送る(背中まで反っても裏返らない)
const rolls=(T,az)=>{const s=[-Math.sin(az),0,Math.cos(az)];let l=s;return T.map(t=>{const c=dot(s,t),k=smooth(.30,.75,1-Math.abs(c)),a=norm(mad(l,t,-dot(l,t)));return l=k>0?norm(add(mul(a,1-k),mul(norm(mad(s,t,-c)),k))):a})},tang=P=>P.map((_,k)=>norm(sub(P[Math.min(K-1,k+1)],P[Math.max(0,k-1)])));
// 元の立体の脚: 節ごとの向き(付け根から先へ)と横の向き
// 根のひねりは、1コマで裏返らない。前のコマの向きを引き継ぎ、毎秒9ラジアンまでで追いつく
const calm=(G,T,l,now)=>{const d=now-(G.rT??-9),O=G.rl;if(O&&d>=0&&d<.25)l=l.map((v,k)=>{const t=T[k],q=mad(O[k],t,-dot(O[k],t)),n=Math.hypot(...q);if(n<.2)return v;const p=mul(q,1/n),s=cross(t,p),a=Math.atan2(dot(v,s),dot(v,p)),b=Math.max(-9*d,Math.min(9*d,a));return b===a?v:add(mul(p,Math.cos(b)),mul(s,Math.sin(b)))});G.rT=now;G.rl=l;return l};
let R0=null;const rest=s=>{const o=[];for(let i=0;i<NR;i++){const P=[];for(let k=0;k<K;k++)P.push(s.h.bones[s.ix[`g${i}_${k}`]].o);const d=sub(P[K-1],P[0]),T=tang(P),l=rolls(T,Math.atan2(d[2],d[0]));o.push(T.map((t,k)=>inv(qlook(t,0,l[k]))))}return o};
export function drawRoot(X,cx){const{f,fx,dt,time:t}=cx,B=cx.R.big,s=B?.S.jungle_root;if(!s)return;R0||=rest(s);const o=X.nv||={bk:Array.from({length:NR},()=>new Float32Array(K)),ey:[0,0,0]},die=X.act==='die',F=X.f||[0,0,1],rt=norm(cross(F,Y_)),ch=X.charge||0,fl=X.core.flash||0,L=X.lane,loc={},st={},p=X.vp,q=X.vq,v=X.B.v||[0,0,0,0,0,0,0,0],dn=die?smooth(2.2,5.2,X.t):0;
 // 水の玉・角・扉は、胴に遅れてついて行き、止まると行き過ぎて戻る
 const w=dot(p,rt)+v[4]*-30,h=p[1],g=dot(p,F),lg=clamp((w-spr(o,'lw',w,10,.24,dt))*.016+v[5]*.25,-.30,.30),ly=clamp((h-spr(o,'lh',h,11,.24,dt))*.012,-.26,.26),kx=clamp((g-spr(o,'lk',g,10,.24,dt))*.012,-.30,.30),fk=spr(o,'fl',v[6],15,.36,dt);
 const lamp=die?.25+.9*R()*(1-dn):.30+.10*Math.sin(X.T*1.7)+1.2*ch+.6*X.tilt,/* 傷つくと、黒く焦げるのではなく、溝の奥が赤く熱を持つ。全体が焦げるのは倒れた時だけ */hurt=1-X.core.hp/X.core.max,bd=die?sat(X.t/3):0,all=[fl*.16,bd,lamp,die?.5*(1-dn):.16*X.tilt+.30*hurt*hurt];
 // 扉: 閉じている間は中央で合わさり、開くと外側のちょうつがいで70度開く。炉の玉は奥で強く光る
 /* 留め具が外れてから、勢いよく開いて行き過ぎ、戻って止まる */const op=X.op,od=spr(o,'od',smooth(.10,1,op),op>.05?19:26,.34,dt),cl=1-smooth(0,.35,op),a=1.30*od+(op>.3?kx*.9:0),jt=ch>.3?.012*Math.sin(t*53):0;loc.doorR={o:[-11.6*cl,0,0],q:qaxis(Y_,-a+jt)};loc.doorL={o:[11.6*cl,0,0],q:qaxis(Y_,a-jt)};loc.core={o:[0,0,-6*op],q:qmul(qaxis(Y_,t*.5),qaxis(Z_,t*.33)),s:1+.05*op*Math.sin(t*7)+.10*ch};st.core=[fl,die?dn*.8:0,.35+2.6*op+2.4*ch,.3*op];st.doorR=st.doorL=[fl*.2,bd,lamp*.6,.5*op+.5*ch];
 X.eye.forEach((e,i)=>{o.ey[i]=damp(o.ey[i],e.hp>0?0:1,4,dt);if(i>1)return;const n=i?'L':'R',x=i?-1:1,v=o.ey[i];loc['tank'+n]={o:[x*(3*fk+1.5),-26*ly,18*kx],q:qmul(qaxis(Z_,-lg-x*(.12*fk+.9*ly)+x*.10*v),qaxis(X_,kx)),s:1-.10*v};st['tank'+n]=[(e.flash||0)*.7,Math.max(bd,sat(v*1.06)),(1-v)*(.9+.3*Math.sin(X.T*2.3+i)+.8*(X.act==='drink')),.35*v*(1-dn)];loc['horn'+n]={q:qmul(qaxis(Z_,-lg*1.3-x*.30*fk),qaxis(X_,kx*1.6-.10*fk))};st['horn'+n]=all});
 // 脚: 8本の節を rootQ の線へ乗せる。燃える・焦げる・水で戻るは、火のついた所(先から3割)から両側へ走る
 for(let i=0;i<NR;i++){const r=X.rs[i],G=X.B.L[i],P=G.P,T=tang(P),l=calm(G,T,rolls(T,G.az),X.T),bk=o.bk[i],slam=L?.i===i?sat(L.t/.8)*(1-smooth(HIT+.35,HIT+1.1,L.t)):0,dr=X.act==='drink'?X.t*1.1:r.wet>7?(8-r.wet)*1.2:-1,e=G.ext;
  for(let k=0;k<K;k++){const u=k/(K-1),n=`g${i}_${k}`,on=die?smooth(0,1,X.t*.8-(1-u)*1.2):r.st?sat(r.t*2.2-Math.abs(u-.72)*2.6):0;bk[k]=on>bk[k]?on:damp(bk[k],on,7,dt);const b=bk[k],hot=r.st===1?.75+.25*Math.sin(t*17+k*2+i):r.hot*.7,/* 吸い上げた水が、先から付け根へふくらんで上る */w=dr>=0?Math.exp(-((((1-u)-dr)*6.8)**2)):0;
   loc[n]={p:P[k],w:qmul(qlook(T[k],0,l[k]),R0[i][k]),s:TH*(.45+.55*e)*(1-.10*b+.26*w+.14*slam*u)*(k===K-1?.92+.10*slam:1)};/* 焦げは一気に最後まで進める。途中で止めると、縁の赤い光が面いっぱいに残って塗り絵に見える */st[n]=[0,sat(b*1.05),.22+1.4*w,Math.max(b*hot*.8,slam*smooth(.35,1,u)*(1.1+.4*Math.sin(t*38)))]}
  if(dt>0&&r.wet>0&&R()<.35){const q=rootQ(X,i,.35+.6*R(),[0,0,0]);fx.p(4,add(q,[S()*6,-4,S()*6]),[S()*2,-14,S()*2],.8,1.2+R(),1.2,[.62,.78,.86],.30)}
  if(slam>.2&&dt>0){const q=tip(X,i);fx.p(8,q,[0,0,0],.024,10+14*slam,0,FC,1.6*slam);for(let j=0;j<2;j++)fx.p(20,add(q,[S()*12,S()*6,S()*12]),[S()*12,-20,S()*12],.7,.10,0,[1,1,1],30)}}
 // 根の先が刺さった所・胴が落ちた所の土。胴を隠さないよう、低く外へ散らす
 if(X.ft?.length){const sc=cx.gd?.sc;for(const{p:q,k,r}of X.ft){const n=r?9:2;for(let j=0;j<n;j++){const a=j/n*6.283+R()*.6;fx.dust(add(q,[Math.cos(a)*r,2,Math.sin(a)*r]),r?1.3*k:1.0*k,[.17,.14,.11],r?6:5)}for(let j=0;j<(r?40:16)*k;j++){const a=R()*6.283,c=r*(.8+.4*R())+R()*8;fx.p(23,add(q,[Math.cos(a)*c,3,Math.sin(a)*c]),[Math.cos(a)*(14+30*R()),(26+44*R())*k,Math.sin(a)*(14+30*R())],1.4,.7+.9*R(),0,R()<.5?[.20,.12,.05]:[.09,.06,.035],1)}if(sc)cx.cam.sh=Math.max(cx.cam.sh||0,sc.shake(r?1:.28*k))}X.ft.length=0}
 B.put('jungle_root',B.pose('jungle_root',p,q,1,loc),1,all,st);return[p,q]}
