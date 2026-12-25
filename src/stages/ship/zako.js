// 道中に足した敵3種(整備カニ ship_crab・隔壁機 ship_pusher・溶接機 ship_welder)を骨で動かす。レールと配管はここで形を作る
// 時間配分は 手本から取った基準.md の2節: 根元→先へ0.1〜0.2秒遅らせる・撃つ前は引いて止まる・撃つ時は0.1秒で突き出す・倒れる時は力が抜けてから爆ぜる
import{Kit,rx,ry,rz}from'../../kit.js';import{RAIL}from'./plan.js';import{RAM}from'./world.js';import{spr}from'./core_big.js';
import{add,sub,mul,norm,lerp,sat,clamp,smooth,qrot,qmul,qaxis,qlook}from'../../math.js';
export function zako(){const O={},put=(k,f)=>{const K=new Kit();f(K);O[k]=K.out()};
 // 天井のレール(20m)と吊り棒
 put('k_rail',K=>{K.cb([0,.25,0],[2.3,.2,10],82,.04);K.cb([0,1.25,0],[.3,.9,10],35,.04);K.cb([0,2.2,0],[1.7,.2,10],34,.04);for(const e of[-1,1])K.cb([e*2.05,.02,0],[.14,.1,10],82,.02);for(const z of[-7.5,-2.5,2.5,7.5])K.cb([0,1.2,z],[1.5,.85,.12],121,.03);for(const e of[-1,1])K.rod([e*1.2,2.3,0],[e*3.4,24,0],.22,121,6)});
 // 配管: 継ぎ手の両側の管(壁沿い)と、ふくらむ継ぎ手
 put('w_pipe',K=>{for(const e of[-1,1]){K.lathe([0,0,e*4.6],[0,0,e],[[0,1.5],[0,2.3],[32,2.3],[32,1.5]],32,20);for(const z of[7,13,21,30])K.lathe([0,0,e*z],[0,0,1],[[-.4,2.3],[-.4,2.75],[.4,2.75],[.4,2.3]],121,20);K.lathe([0,0,e*4.6],[0,0,e],[[0,2.3],[0,3.0],[.8,3.0],[.8,2.3]],82,20);for(const y of[-1,1])for(const z of[10,26])K.cb([2.4,y*1.6,e*z],[1.8,.35,.5],121,.08);K.lathe([0,0,e*36.6],[1,0,0],[[-2.3,0],[-2.3,2.5],[6,2.5],[6,0]],32,18)}});
 put('w_joint',K=>{K.lathe([0,0,0],[0,0,1],[[-4.6,2.3],[-3.4,2.7],[0,3.15],[3.4,2.7],[4.6,2.3]],32,24);for(const z of[-2.6,0,2.6])K.lathe([0,0,z],[0,0,1],[[-.6,2.6],[-.6,z?3.05:3.35],[.6,z?3.05:3.35],[.6,2.6]],124,24)});
 return O}
const X=[1,0,0],Y=[0,1,0],W=[0,0,1],TAU=6.2831853,S=()=>Math.random()*2-1,ZC=.9,ZW=.8,OR=[1,.66,.32],wv=a=>Math.sin(a+.45*Math.sin(a));
let WR=[];
// 描いた姿勢を覚えておき、倒れた時に同じ姿から崩す
const show=(B,k,e,p,q,Z,loc,all,st)=>{e.vis={k,p,q,Z,loc};B.put(k,B.pose(k,p,q,Z,loc),Z,all,st,e.id)};
// H.cq(s)は、前(−z)が自機の方を向く回転
export function units(H){const{eq,jet,cq}=H;return{
 crab(e,cx){const B=cx.R.big;if(!B?.has('ship_crab'))return;const dt=Math.min(.05,cx.dt||0),m=e.m_||={},fa=e.fall,h=e.flash||0,T=1.42+(e.id*.37%1)*.42,a=e.t/T*TAU,v=e.rc&&dt?(e.rc[0]-(m.s??e.rc[0]))/dt:0;m.s=e.rc?.[0];
  const rd=fa?1:smooth(4.2+e.i*.27,4.55+e.i*.27,e.t),k=fa?smooth(.05,.42,fa.t):0,dv=fa?smooth(.4,.8,fa.t):0,sn=wv(e.t*9.5+e.id);
  const l=spr(m,'l',e.turn?0:fa?-.55*k+.35*dv:clamp(v*.0016,-.55,.3)+.03*wv(a*.5),6.6,fa?.5:.20,dt)-.22*h,r=spr(m,'r',.05*wv(a)+(h>.3?(e.id%2?1:-1)*.22:0),11,.34,dt),q=qmul(e.turn?eq(cx,e):cq(cx.f.s+(e.rc?.[0]||0)),qmul(qaxis(X,l),qaxis(W,r))),up=4.3*ZC*(1-k),p=add(e.p,sub([0,up,0],qrot(q,[0,up,0])));
  const arm=(x,ph)=>spr(m,'a'+x,e.turn?.5*sn:.14*wv(a-ph)+.42*rd*(1-dv)-.5*dv,13,.36,dt),claw=(x,ph)=>spr(m,'c'+x,e.turn?.5*sn:dv?.42*wv(e.t*12+ph*3):.26*wv(a-ph-.62)+.55*rd,17,.32,dt),loc={};
  for(const[n,x,ph]of[['L',-1,.62],['R',1,1.15]]){loc['a'+n]={q:qmul(qaxis(Y,-x*-.85*dv),qaxis(W,x*arm(x,ph)))};loc['c'+n]={q:qaxis(W,x*claw(x,ph))}}
  show(B,'ship_crab',e,p,q,ZC,loc,[.05+h*.8,0,1.9+2.4*rd*(fa?1:.6+.4*Math.sin(e.t*30)),.02+.3*h],{});if(cx.dt>0&&!fa&&!e.turn&&v<-50&&Math.random()<.5)cx.fx.sparks(add(e.p,[S()*2,up,S()*2]),1,[0,-1,0],16,OR,22)},
 ram(e,cx){const B=cx.R.big;if(!e.rc||!B?.has('ship_pusher'))return;const dt=Math.min(.05,cx.dt||0),m=e.m_||={},kk=Math.max(0,e.t-RAM.go),pre=smooth(RAM.go-.6,RAM.go-.2,e.t),h=e.sm?.flash||0,op=e.op||0,a=e.t/1.8*TAU,j=m.j=(m.j||0)*Math.exp(-14*dt)+(e.shf?.45:0);e.shf=0;
  const z=spr(m,'z',e.t<.75?-7:kk?-5:4.5*pre,kk?17:8.5,.40,dt),pt=spr(m,'p',e.t<.75?-.16:kk?.13:-.10*pre+.014*wv(a),kk?15:7.5,.38,dt)-.05*h,q=qmul(cq(cx.f.s+e.rc[0]),qmul(qaxis(X,pt),qaxis(W,.022*wv(a-.8)+.02*h*S()))),p=add(e.p,qrot(q,[S()*.25*(e.sq||0),0,z+j])),g=RAM.gap/RAM.Z*op;
  show(B,'ship_pusher',e,p,q,RAM.Z,{up:{o:[0,g+.12*wv(a-.4)*op,0],q:qaxis(X,-.05*op-.06*h)},dn:{o:[0,-g-.12*wv(a-.9)*op,0],q:qaxis(X,.05*op+.06*h)}},[.04,0,.55+1.3*pre,.01],{body:[.03+h*.9,0,.6+Math.max(0,op)*(4.2+1.2*Math.sin(cx.time*8))+1.6*pre,.015+.07*Math.max(0,op)+.4*h],up:[.04+j*.5,0,1.2+1.8*pre,.01+.2*h],dn:[.04+j*.5,0,1.2+1.8*pre,.01+.2*h]});
  if(cx.dt>0&&op>.3)for(const x of[-8,-4,0,4,8])cx.fx.p(8,add(p,qrot(q,[x,-.8,-9])),[0,0,0],.05,(x?1.5:2.6)*op,.4,[1,.62,.26],6+3*Math.sin(cx.time*8));
  for(const x of[-1,1])jet(cx,add(p,qrot(q,[x*8.5,0,12.4])),qrot(q,[0,0,40+100*(kk?1:pre)]),2.0+2.6*(kk?1:pre))},
 seam(){},
 weld(e,cx){const B=cx.R.big;if(!e.out&&!e.turn||!B?.has('ship_welder'))return;const dt=Math.min(.05,cx.dt||0),m=e.m_||={},o=e.o,f=cx.f,s=f.s+(e.rc?.[0]||0),h=e.flash||0,c=cq(s),R=mul(qrot(c,X),-1),F=qrot(c,W),a=e.a_??1,s0=o.sd*((e.j||0)%2?-1:1),u=e.q_||0,A=e.t/(1.55+(e.id*.37%1)*.3)*TAU;let q;
  const air=e.turn?1:Math.sin(Math.PI*sat(a)),pull=e.turn?0:smooth(.80,1.12,u)*(u<1.35?1:0),fire=e.turn?0:u>1.35&&u<1.62?1:0;if(a>=1&&m.a<1)m.lv=(m.lv||0)-5.5;m.a=a;const l=spr(m,'l',.05*wv(A)-.16*pull+.20*fire,fire?26:9.5,.34,dt)+.2*h;
  if(e.turn)q=eq(cx,e);else{const U=add(mul(R,-s0*Math.cos(Math.PI*a)),mul(Y,-Math.sin(Math.PI*a)*.9));q=qmul(qlook(norm(add(mul(F,-1),mul(R,s0*.35*Math.sin(Math.PI*a)))),0,norm(U)),qaxis(X,l))}
  const loc={},tips=[];for(const[n,x,ph]of[['L',-1,.6],['R',1,1.1]]){const w=spr(m,'w'+n,e.turn?.6*wv(e.t*9+ph):fire?.86:-.34*pull-.35*air+.20+.13*wv(A-ph),fire?30:11,fire?.5:.34,dt),b=[x*3.81,1.36,0];loc['a'+n]={q:qmul(qaxis(Y,x*w),qmul(qaxis(X,.34*sat(w)-.10*pull),qaxis(W,x*(.10*wv(A-ph-.5)+.35*air))))};tips.push(add(e.p,qrot(q,mul(add(b,qrot(loc['a'+n].q,[x*4.4,-4.8,-5.4])),ZW))))}
  const glow_=Math.max(pull*(.7+.3*Math.sin(e.t*50)),fire);show(B,'ship_welder',e,e.p,q,ZW,loc,[.05+h*.8,0,1.6,.02+.3*h],{aL:[.05+h*.8,0,1.4+2.4*glow_,.02+.12*glow_],aR:[.05+h*.8,0,1.4+2.4*glow_,.02+.12*glow_]});e.aim=glow_;e.tip=mul(add(tips[0],tips[1]),.5);
  if(cx.dt>0&&glow_>.2)for(const t of tips){cx.fx.p(8,t,[0,0,0],.05,.7+1.5*glow_,.4,[1,.62,.26],7);if(Math.random()<.6)cx.fx.sparks(t,1,[0,-1,0],16,[1,.70,.36],24)}}}}
// 倒れた機体: 力が抜けて垂れ、傾きながら焦げ、最後に小さく爆ぜる。隔壁機は上下の扉が離れて飛び、真ん中が空く
const DOWN={ship_crab:.42,ship_pusher:.75,ship_welder:.5};
export function wrecks(cx,H){const B=cx.R.big,dt=Math.min(.05,cx.dt||0),fx=cx.fx;if(!B)return;for(const w of WR){w.t+=dt;const t=w.t,T=DOWN[w.k],k=sat(t/T),big=w.k==='ship_pusher',lp=1-Math.exp(-t*11),loc={};w.v[1]-=(big?14:52)*dt;w.p=add(w.p,mul(w.v,dt));const q=qmul(qaxis(w.ax,w.w*t*(.4+k)),w.q);
   for(const n in w.loc)loc[n]={...w.loc[n]};if(big){loc.up={o:add(w.loc.up.o,[0,26*t+30*t*t,3*t]),q:qaxis(X,-2.1*t)};loc.dn={o:add(w.loc.dn.o,[0,-22*t-34*t*t,3*t]),q:qaxis(X,1.8*t)}}else for(const n in loc){const x=n[1]==='L'?-1:1;loc[n]={q:qmul(loc[n].q||[0,0,0,1],qaxis(W,-x*lp*(n[0]==='c'?.9:.65)))}}
   B.put(w.k,B.pose(w.k,w.p,q,w.Z,loc),w.Z,[.8*Math.exp(-t*16),.25+.6*k,.6*(1-k)*(Math.random()<.6?1:0),1.1*Math.exp(-t*4)],{},w.id);if(dt>0&&Math.random()<.5)fx.p(5,w.p,[S()*4,8,S()*4],.7,big?5:2.6,5,[.10,.09,.08],.7);
   if(t>=T){w.x=1;fx.sparks(w.p,big?26:10,[0,-1,0],44,OR,30);if(big)fx.X.boom(w.p,.9,mul(w.v,.4),{air:1,few:1});for(let i=0;i<(big?12:4);i++)H.debris('shard',add(w.p,[S()*4,S()*3,S()*4]),add(mul(w.v,.5),[S()*34,S()*26+6,S()*34]),.8+Math.random()*1.4,{T:1.3})}}WR=WR.filter(w=>!w.x)}
export const clear=()=>{WR=[]};
// 天井のレールと、溶接機が潜む配管。蒸気は、ふくらむ間は細く鋭く、破れた後は太く
export function fittings(cx,H){const{put,P,cq}=H,{f,fx,time}=cx,dt=cx.dt;wrecks(cx,H);
 for(const r of RAIL){if(f.s>r.b+40||f.s<r.a-760)continue;for(let s=r.a+10+20*Math.max(0,Math.floor((f.s-60-r.a)/20));s<Math.min(r.b,f.s+700);s+=20)for(const x of[-1,1])put('k_rail',P(s,x*r.l,r.v),cq(s),1,[1,.3,0,0])}
 for(const o of f.g_.pipe||[]){const ds=o.s-f.s;if(ds<-30||ds>900||!o.W)continue;const p=P(o.s,o.sd*(o.W-3),o.v),q=o.sd<0?cq(o.s):qmul(cq(o.s),qaxis(Y,Math.PI)),i=P(o.s,0,o.v),n=norm(sub(i,p));put('w_pipe',p,q,1,[1,.4,0,0]);if(!o.st){const w=o.sw,j=w>0&&w<=1?.06*w*Math.sin(time*46):0;put('w_joint',add(p,mul(n,.8*w)),q,1+.42*w+j,[1+.5*w,.5,.4,0])}
  if(dt>0&&(o.sw>0||o.st)&&ds<440){const k=o.st?1:o.sw;for(let m=0;m<(o.st?2:3);m++)if(Math.random()<dt*(o.st?60:45)*(.3+k)){const a=o.st?[S()*2,S()*2,S()*3]:[0,0,(Math.random()<.5?-1:1)*3.6];fx.p(7,add(p,add(qrot(q,a),mul(n,2.4))),add(mul(n,o.st?22+20*Math.random():34+30*Math.random()),[S()*7,6+S()*8,S()*7]),o.st?.55:.42,o.st?1.4:.7,o.st?8:9,[.66,.66,.67],o.st?.07:.24)}}}}
// 溶接機の首の先の灯り。胴と壁を照らして、着地した場所が分かるようにする
export function glow(Ls,f){for(const e of f.E)if(e.k==='weld'&&e.out&&e.tip&&!e.gone&&Ls.length<62)Ls.push({p:e.tip,c:mul([1,.60,.28],1100+2600*(e.aim||0)),r:46})}
// 出来事の絵
export function evs(e,H){const{fx,sh,debris,sph,P,f}=H,Z=[0,0,0],R=Math.random;switch(e.t){
 case'crabgo':fx.sparks(e.p,8,[0,1,0],26,OR,26);break;
 case'arc':for(let i=0;i<9;i++){const k=i/8,p=[0,1,2].map(j=>lerp(e.p[j],e.q[j],k)+(R()-.5)*1.4);p[1]+=3;fx.p(8,p,Z,.10+k*.05,1.5,.3,[1,.78,.48],9)}fx.sparks(e.q,6,[0,-1,0],34,OR,30);break;
 case'ramgo':fx.shock(e.p,46,.3,.5);sh(.45);break;
 case'leaf':fx.sparks(e.p,26,[0,1,0],60,OR,34);fx.p(8,e.p,Z,.10,12,.4,OR,8);fx.shock(e.p,40,.3,.7);for(let i=0;i<14;i++)debris('shard',add(e.p,mul(sph(),5)),mul(sph(),50),.8+R()*1.3,{T:1.5});sh(.6);break;
 case'swell':fx.sparks(e.p,6,[0,-1,0],18,OR,20);break;
 case'burst_':{const n=norm(sub(P(e.o.s,0,e.o.v),e.p));fx.sparks(e.p,24,n,64,OR,36);fx.p(8,e.p,Z,.10,13,.5,[1,.86,.66],8);for(let i=0;i<26;i++)fx.p(7,add(e.p,mul(sph(),3)),add(mul(n,24+R()*50),mul(sph(),20)),.45+R()*.4,2.4,15,[.70,.70,.71],.13);for(let i=0;i<12;i++)debris('shard',e.p,add(mul(n,30+R()*60),mul(sph(),34)),.9+R()*1.6,{T:1.7});sh(.4);break}
 case'kill':{const u=e.e,V=u?.vis;if(V&&!u.turn)WR.push({...V,p:V.p.slice(),v:add(mul(e.v||Z,.55),[S()*9,6,S()*9]),t:0,w:(R()<.5?-1:1)*(V.k==='ship_pusher'?.25:2.6+R()*2.2),ax:norm([1,S()*.4,S()]),id:'wr'+u.id});
  if(e.k==='weld'&&u&&!u.out)for(let i=0;i<30;i++)fx.p(7,add(e.p,mul(sph(),4)),mul(sph(),46),.8+R()*.6,4,20,[.70,.70,.71],.24);if(e.k==='ram'){fx.p(8,e.p,Z,.12,20,.4,OR,7);fx.shock(e.p,70,.4,.9);for(let i=0;i<6;i++)debris('crate',add(e.p,mul(sph(),4)),add(mul(e.v||Z,.5),mul(sph(),48)),1.6+R(),{T:1.6});sh(.5)}break}}}
