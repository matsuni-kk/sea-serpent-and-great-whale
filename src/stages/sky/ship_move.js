// 天空艦(440m)の体の動き。ship.js が「いつ何をするか」を時計で渡し、ここが「体がどう動くか」を決め、ship_big.js が絵にする
//  重さの出し方: 大きな位置取り(ゆっくり追う foll と、場面ごとの通り道 path)に、攻撃の身ぶり gest を足す。身ぶりは時計だけで決まるので、
//  浮く輪は0.3秒先の身ぶりへ先に傾き → 艦首側が動き → 艦尾側は0.2秒遅れ → 避雷針はさらに遅れてしなる。どれもばねで行き過ぎて戻る
//  体の数の並び: [前後, 左右, 上下, 首振り, 艦首の上げ, 傾き]。艦の座標は [前, 上, 右]
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,qrot,qmul,qaxis}from'../../math.js';import{blow,Springs}from'../../motion.js';
const K6=['x','l','v','yaw','pit','rol'],PI=Math.PI,XA=[1,0,0],ZA=[0,0,1],tanh=Math.tanh;
export const STRIKE=1.3,CHG=3.8,FAN=[.8,1.42,2.04]; // 雷を呼んでから落ちるまで / 主砲の溜め / 主砲の扇撃ち(秒)
// 避雷針の根元 [前,上,右] と、的(白い碍子)までの長さ
export const MAST=[[-146.25,31.95,17.1,27],[-73.8,7.65,0,50.5],[-16.65,7.65,0,50.5],[38.7,7.65,0,50.5],[93.6,7.65,0,51.5],[152.55,7.65,0,51.5]];
export const ship0=()=>({x:IN[0][1],l:IN[0][2],v:IN[0][3],yaw:IN[0][4],pit:IN[0][5],rol:IN[0][6],v_:{},a_:{},c_:{},t:0,kx:0,kl:0,kv:0,kr:0,G:new Springs(6,[3.1,3.4,3.3,4.2,4.4,4.0],.52),H:new Springs(3,[3.6,3.8,3.4],.5),M:new Springs(12,8.5,.2),R:new Springs(8,[4.2,4.2,4.8,4.8,4.4,4.4,5.2,5.2],.62),pow:[.5,.5,.5,.5],fold:[1,1,1,1,1,1],tu:Array.from({length:6},()=>({y:0,v:-.1,r:0,d:0,dv:0,f:9})),gr:0,gv:0,gf:9,gy:0,gp:0,hits:[],vt:-3,lt:-9,ff:-9,fn:2});
// 通り道。[秒, 前後, 左右, 上下, 首振り, 艦首の上げ, 傾き]。首振りは自機と同じ向きが0、右が正
//  登場: 自機の左後ろの雲の下から艦首が割って出て、横を追い抜き、行き過ぎて、ゆり戻して止まる
const IN=[[0,-190,-172,-190,.06,.34,-.05],[.7,-70,-164,-66,.07,.38,-.12],[1.3,50,-156,12,.09,.31,-.10],[2.0,212,-142,66,.13,.14,.06],[2.8,360,-128,92,.20,-.03,.22],[3.6,402,-116,82,.29,-.11,.14],[4.5,352,-104,46,.33,.05,-.07],[5.2,316,-101,48,.31,.09,.05],[5.6,312,-102,52,.30,.08,.10]];
//  区画を失うと、いったん沈んで反対へ傾いてから、腹を見せて自機の頭の上を越える
const OVER=[[0,314,-103,52,.30,.07,.09],[.75,334,-126,34,.27,-.01,-.20],[1.5,280,-72,82,.12,.13,.16],[2.2,244,32,108,-.07,.09,.38],[2.9,208,134,80,-.25,-.07,.24],[3.3,196,152,56,-.33,-.08,-.06],[3.6,203,141,43,-.33,-.01,-.17]];
//  艦首をいったん逆へ引いてから、画面を端から端まで横切って自機へ向ける
const TURN=[[0,207,124,47,-.30,.02,-.10],[.85,226,146,44,-.17,-.05,-.26],[1.8,258,104,72,-.88,.08,.22],[2.8,322,66,92,-1.92,.11,.34],[3.55,352,86,78,-2.62,.0,.12],[4.05,330,102,68,-2.72,-.07,-.12],[4.4,318,99,68,-2.64,-.04,-.08]];
const cat=(P,t,k)=>{let i=0;while(i<P.length-2&&t>P[i+1][0])i++;const a=P[i],b=P[i+1],h=b[0]-a[0],u=sat((t-a[0])/h),m=(j)=>{const p=P[Math.max(0,j-1)],n=P[Math.min(P.length-1,j+1)];return j===0||j===P.length-1?0:(n[k]-p[k])/(n[0]-p[0])*h},A=m(i),B=m(i+1),u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*A+(3*u2-2*u3)*b[k]+(u3-u2)*B};
const near=(a,b)=>a+2*PI*Math.round((b-a)/(2*PI));
// 重い物が目標を追う。力はすぐには立ち上がらない(L)。c_=出そうとしている力
const foll=(o,k,g,w,dt,z=1,f=0,L=8)=>{const a=w*w*(g-o[k])-2*z*w*(o.v_[k]||0)+f;o.c_[k]=a;o.a_[k]=damp(o.a_[k]||0,a,L,dt);o.v_[k]=(o.v_[k]||0)+o.a_[k]*dt;return o[k]+=o.v_[k]*dt};
const path=(S,X,P,dt)=>{const t=X.t;if(S.pa!==X.act){S.pa=X.act;S.yaw=near(S.yaw,P[0][4]);S.po=K6.map((k,i)=>S[k]-P[0][i+1]);S.pw=K6.map(k=>S.v_[k]||0)}
 const e=Math.exp(-3*t);K6.forEach((k,i)=>{const c=cat(P,t,i+1)+(S.po[i]+(S.pw[i]+3*S.po[i])*t)*e,v=dt>0?(c-S[k])/dt:0;S.c_[k]=damp(S.c_[k]||0,(cat(P,Math.min(P[P.length-1][0],t+.45),i+1)-c-v*.45)*6,9,dt);S.a_[k]=dt>0?damp(S.a_[k]||0,(v-(S.v_[k]||0))/dt,8,dt):0;S.v_[k]=v;S[k]=c})};
// ---- 攻撃と被弾の身ぶり。o=何秒先(先=正)の身ぶりを読むか
const ad=(o,k,p)=>{if(k)for(let i=0;i<6;i++)o[i]+=p[i]*k},B1=(t,o)=>blow(t+20,{at:20,...o});
export function gest(f,X,S,o){const g=[0,0,0,0,0,0];if(!X)return g;const w=S.l>0?-1:1,b=Math.cos(S.yaw)>0?1:-1,q=w*b; // w=自機のいる側 b=艦首が向こう向きなら1 q=自機の側へ傾ける向き
 if(X.act==='sec'){/* 片舷の斉射: 反対へ傾いて離れ → のしかかるように傾きながら寄せ、寄せ切った所で撃つ */const[a,c]=B1(S.vt+o,{w:1.2,s:.58,h:.30,r:1.1});ad(g,a,[24,-22*w,10,-.06*w,.03,-.19*q]);ad(g,c,[-46,46*w,-10,.09*w,-.04,.29*q])}
 if(X.act==='sec'||X.act==='duel'){/* 落雷: 艦首を上げて針を反らせ → 針を振り下ろす */const[a,c]=B1(S.lt+o,{w:.86,s:.46,h:.24,r:1.25});ad(g,a,[16,-12*w,15,0,.085,-.13*q]);ad(g,c,[-30,26*w,-18,.04*w,-.085,.20*q])}
 if(X.act==='duel'){const fan=(t,s,first)=>{const[a,c]=B1(t,{w:first?.60:.30,s:.29,h:.04,r:first===2?.8:.36});ad(g,a,[26,8*s,12,.15*s,.10,.15*s]);ad(g,c,[-58,-10*s,-15,-.12*s,-.10,-.19*s])};
  if(X.wk>0){}
  else if(S.ff>-3&&S.ff<2.5)fan(S.ff+o,S.fs||1,2);
  else if(X.m==='fan')for(let i=0;i<S.fn;i++)fan((X.mt||0)+o-FAN[i],i%2?-1:1,i===0?1:i===S.fn-1?2:0);
  else if(X.m==='chg'||X.m==='beam'){/* 主砲: 身を引いて艦首をもたげ、放つ0.45秒前に全部が静まり → 突き出し → 反動で押し戻され続ける。tau=光線が出るまでの秒 */
   const t=S.tau+o,L=CHG+.75,a=t<0?1-(1-sat((t+L)/L*1.15))**2.2:1-smooth(0,.24,t),c=smooth(-.05,.26,t),r=t>.3?1-Math.exp(-(t-.3)*1.3):0;ad(g,a,[58,10,20,.07,.15,-.12]);ad(g,c,[-104,-8,-16,-.03,-.10,.08]);ad(g,r,[80,0,14,.02,.09,-.05])}}
 for(const h of S.hits){const t=h.t+o;if(t<=0)continue;const u=Math.max(0,t-.2),k=h.k*smooth(0,.18,t)*Math.exp(-u*(h.d||1.25))*Math.cos(u*(h.w||2.9));ad(g,k,h.g)}
 return g}
// 撃たれた・壊れたよろめき。k=強さ half=壊れた側(0艦尾 1艦首)
export const stagger=(S,kind,half,side)=>{const e=half?1:-1,q=side||1,g={rod:[10,-8*q,-10,.02*q,-.03*e,-.12*q],turret:[14,-24*q,-16,.05*q*e,-.04*e,-.22*q],fall:[34,-34*q,-44,.06*q*e,-.09*e,-.40*q],stun:[78,14,-20,.10,.24,-.42]}[kind];S.hits.push({t:0,k:1,g,d:kind==='stun'?.95:kind==='fall'?.9:1.35,w:kind==='stun'||kind==='fall'?2.4:3.2});if(S.hits.length>6)S.hits.shift()};
// ---- 撃沈。中央が先に落ち、艦首と艦尾が跳ね上がって、別々に傾きながら雲へ沈む。返り値 [前後のすき間, 上下, 首振り, 上げ, 傾き]
export const BREAK=1.5;
export const wreck=(t,h)=>{const st=a=>smooth(a,a+.13,t),crack=.045*st(.45)+.045*st(.85)+.05*st(1.2),u=Math.max(0,t-BREAK-(h?0:.55)),k=1-Math.exp(-u*(h?.62:.5)),s=h?1:-1;
 return[s*(34*smooth(0,3.4,u)),-6*crack/.14-(h?9.5:8.5)*u**1.9,s*(h?.20:.30)*k,s*(crack+(h?.66:.54)*k*k**.4),(h?.50:-.74)*smooth(0,4.2,u)]};
// ---- 1コマ
export function moveStep(f,dt){const S=f.g_.sh,X=f.X;S.t+=dt;const T=S.t,sw=Math.sin(T*.47)+.5*Math.sin(T*.83+1.3),hv=Math.sin(T*.39+.7)+.4*Math.sin(T*.77),A=X.act;for(const h of S.hits)h.t+=dt;S.hits=S.hits.filter(h=>h.t<4);
 for(const k of['kx','kl','kv','kr'])S[k]=damp(S[k],0,5,dt);
 if(A==='in')path(S,X,IN,dt);else if(A==='over')path(S,X,OVER,dt);else if(A==='turn')path(S,X,TURN,dt);
 else{S.pa=0;let g,a,w=[.9,1,1],wa=1.1;
  if(A==='sec'){const k=X.sec,sd=k?1:-1,c=k?10:-62;/* 高さ: 42mより低いと砲塔の列も輪も雲に沈む */g=[(k?207:314)+22*sw,sd*(122+c*.30+9*hv),(k?46:53)+9*hv];a=[-sd*.30+.05*hv,(k?.02:.07)+.03*sw,-sd*(.10+.07*hv)]}
  else if(A==='duel'){g=[312,96+14*sw,72+8*hv];a=[-PI+.58+.05*sw-.04*clamp(f.l/60,-1,1),.045*hv,.13*sw];w=[.9,.95,1];wa=1.2}
  else{g=[350+8*X.t,92-6*X.t,26];a=[-PI+.58,0,0];w=[.5,.5,.75];wa=.6}
  S.yaw=near(S.yaw,a[0]);foll(S,'x',g[0],w[0],dt,.92,S.kx);foll(S,'l',g[1],w[1],dt,.88,S.kl);foll(S,'v',g[2],w[2],dt,.85,S.kv);foll(S,'yaw',a[0],wa,dt,.9,0,6);foll(S,'pit',a[1],1.1,dt,.8,0,6);foll(S,'rol',a[2],1.0,dt,.7,S.kr,6)}
 // 身ぶり。ばねの遅れ(約0.3秒)の分だけ先を読む
 S.tau=X.m==='beam'?(f.beam?f.beam.t-f.beam.W:.9):(X.mt||0)-CHG-.75;const g1=gest(f,X,S,.30),g0=gest(f,X,S,.06),gl=gest(f,X,S,.62),G=S.G,H=S.H;S.ga=[0,1,2,3,4,5].map(i=>gl[i]-G.x[i]);G.step(g1,dt);H.step(g0.slice(3),dt);
 f.g_.T=shipPose(f);parts(f,X,S,dt)}
// 世界での姿勢。後ろ半分・前半分の [位置,前,上]。艦尾は遅れて付いてくるので、胴が少しねじれる
// 細かい震え。的の位置に響くので、時計だけで決める(同じ操作なら毎回同じ結果になる)
const nz=(t,i)=>{const v=Math.sin(t*913.7+i*78.233)*43758.545;return(v-Math.floor(v))*2-1};
export function shipPose(f){const S=f.g_.sh,X=f.X,B=f.f,R=norm(cross(B,[0,1,0])),G=S.G.x,H=S.H.x,sh=S.shk||0;let j=0;const n=()=>nz(S.t,j++)*sh,o=add(add(mad(f.o,B,S.x+G[0]+n()),mul(R,S.l+G[1]+n())),[0,S.v+G[2]+n(),0]),die=X?.act==='die'?X.t:-1,T=S.t;
 return[0,1].map(h=>{const fl=(h?1:-1)*.012*Math.sin(T*1.15),b=i=>h?G[i+3]:G[i+3]-clamp(G[i+3]-H[i],-.10,.10),lag=k=>h?0:clamp(-(S.v_[k]||0)*.20,-.09,.09);let y=S.yaw+b(0)+lag('yaw'),p=S.pit+b(1)+lag('pit')+fl,r=S.rol+b(2)+lag('rol')*.8,c=o;const w=die>=0?wreck(die,h):null;if(w){y+=w[2];p+=w[3];r+=w[4]}
  let F=add(mul(B,Math.cos(y)),mul(R,Math.sin(y)));F=norm(add(mul(F,Math.cos(p)),[0,Math.sin(p),0]));const r0=norm(cross(F,[0,1,0]));let U=qrot(qaxis(F,r),cross(r0,F));if(w)c=add(mad(o,F,w[0]),[0,w[1],0]);return[c,F,U]})}
export const onShip=(T,q)=>add(add(mad(T[0],T[1],q[0]),mul(T[2],q[1])),mul(cross(T[1],T[2]),q[2]));
// 避雷針の向き(立体の座標: 右,上,後ろ)
export const mastQ=(S,i)=>qmul(qaxis(ZA,-S.M.x[i]),qaxis(XA,S.M.x[i+6]-1.48*S.fold[i]));
export const mastAt=(T,S,i,L)=>{const m=MAST[i],d=qrot(mastQ(S,i),[0,L,0]);return onShip(T,[m[0]-d[2],m[1]+d[1],m[2]+d[0]])};
// 目標へ一定の速さで回り、着いたら止まる(歯車で動く物)
const slew=(a,g,v)=>a+clamp(g-a,-v,v);
const KICK=[[0,1],[.06,-.4],[.16,1.6],[.28,1.45],[1.15,0]],kick=t=>{for(let i=1;i<KICK.length;i++)if(t<KICK[i][0]){const[a,u]=KICK[i-1],[b,v]=KICK[i],s=(t-a)/(b-a);return lerp(u,v,s*s*(3-2*s))}return 0};
function parts(f,X,S,dt){const T=f.g_.T,A=X.act,w=S.l>0?-1:1,b=Math.cos(S.yaw)>0?1:-1,q=w*b,F=T[1][1],U=T[1][2],r=cross(F,U),R=norm(cross(f.f,[0,1,0]));
 // 浮く輪: 出したい力の向きへ軸を傾ける
 const ac=add(add(mul(f.f,(S.c_.x||0)*2+S.ga[0]*9),mul(R,(S.c_.l||0)*2+S.ga[1]*9)),[0,(S.c_.v||0)*2+S.ga[2]*9,0]),ar=.44*tanh(dot(ac,r)/620),af=.44*tanh(dot(ac,F)/620),av=tanh(dot(ac,U)/420),ry=(S.c_.yaw||0)*2+S.ga[3]*9,rr=(S.c_.rol||0)*2+S.ga[5]*9,rp=(S.c_.pit||0)*2+S.ga[4]*9,g=[];
 for(let i=0;i<4;i++){const sd=i%2?-1:1,fr=i>1?1:-1;g[i]=-af;g[i+4]=clamp(-ar-fr*.30*tanh(ry*.7),-.56,.56);S.pow[i]=damp(S.pow[i],sat(.45+.40*av+.22*tanh(rp)*fr-.22*tanh(rr)*sd+.18*Math.hypot(ar,af)),7,dt)}S.R.step(g,dt);
 // 避雷針: 登場では前へ寝ていて、艦尾側から順に起き上がる。落雷の前に反り、落とす瞬間に自機の側へ振り下ろす
 const m=[],vr=(S.v_.rol||0)+S.G.v[5],vp=(S.v_.pit||0)+S.G.v[4];for(let i=0;i<6;i++){const e=X.rod?.[i],on=e?.on?1:.3,[a,c]=B1(S.lt+.12-.05*(i%2),{w:1.05,s:.24,h:.16,r:.9});m[i]=clamp(q*on*(-.40*a+.56*c)-.24*vr+.012*Math.sin(S.t*1.3-i*.6),-.7,.7);m[i+6]=clamp(-.22*vp+on*(.10*a-.08*c)-.0018*(S.a_.x||0),-.4,.4);
  if(e?.on&&a>.3&&S.lt<-.3)S.M.push(i,nz(S.t,i+3)*.8*a);const t0=3.05+.24*i;S.fold[i]=A==='in'?(u=>u<=0?1:u<.42?1-(u/.42)**1.7*1.07:-.07*Math.exp(-(u-.42)*5)*Math.cos((u-.42)*15))(X.t-t0):0}S.M.step(m,dt);
 // 砲塔: 出番の区画だけ、引っ込んだ所からせり出す。回って、止まって、砲身を起こして、静まってから撃つ
 const vt=S.vt;X.tur?.flat().forEach((e,i)=>{const t=S.tu[i],h=e.q0[0]>0?1:0,al=e.hp>0,sd=i<3?1:-1,mine=(A==='sec'&&X.sec===e.s||A==='in'&&X.t>4.2+.16*(i%3)&&e.s===0||A==='over'&&X.t>2.3+.2*(i%3)&&e.s===1)&&al;t.f+=dt;const d=norm(sub(f.p,e.p)),Tr=cross(T[h][1],T[h][2]),l=[dot(d,Tr),dot(d,T[h][2]),-dot(d,T[h][1])],gy=clamp(Math.atan2(-l[2]*sd,l[0]*sd),-.62,.62),gv=clamp(Math.asin(clamp(l[1],-1,1)),-.46,.46),aim=mine&&vt>-1.5&&vt<.6;
  t.dv+=((mine||!al?1:.18)-t.d)*60*dt-2*.42*7.7*t.dv*dt;t.d+=t.dv*dt;if(al){t.y=slew(t.y,mine?gy:.25*Math.sin(S.t*.5+i),(aim?1.9:.4)*dt);t.v=slew(t.v,mine&&vt>-.82&&vt<.9?gv:-.16,1.5*dt)}else{t.y=damp(t.y,.3*sd,1.5,dt);t.v=damp(t.v,-.7,1.6,dt)}
  t.r=damp(t.r,t.f<1.15?kick(t.f):al?sat((e.ch||0)*1.9)*.9:.5,40,dt)});
 // 主砲: 砲口で自機を追い、溜めで胴へ引き込み、放つと突き出て深く下がる
 const e=X.core;if(e){S.gf+=dt;const du=A==='duel',al=e.hp>0,o=onShip(T[1],[155,-23,0]),d=norm(sub(f.p,o)),k=1-Math.exp(-(X.m==='beam'?5:2.6)*dt);S.gy=lerp(S.gy,du&&al?clamp(Math.atan2(dot(d,r),dot(d,F)),-.42,.42):0,k);S.gp=lerp(S.gp,du&&al?clamp(Math.asin(clamp(dot(d,U),-1,1)),-.34,.22):al?0:-.42,k);
  const ch=du&&X.m==='chg'&&!(X.wk>0)?X.charge||0:0,bt=X.m==='beam'?S.tau:-9,gr=X.wk>0?-5:S.gf<1.15?7*kick(S.gf):ch>0?15*(1-(1-sat(ch*1.2))**2):bt>-9?(bt<0?15:lerp(-9,10,smooth(.10,.34,bt))):0;S.still=du&&!(X.wk>0)&&S.tau>-.45&&S.tau<0?1:0;S.gv+=(gr-S.gr)*900*dt-2*.6*30*S.gv*dt;S.gr+=S.gv*dt;
  const c=Math.cos(S.gp);S.gd=norm(add(add(mul(F,Math.cos(S.gy)*c),mul(r,Math.sin(S.gy)*c)),mul(U,Math.sin(S.gp))));e.p=mad(o,S.gd,33-.8*S.gr);
  S.shk=damp(S.shk||0,A==='die'?(X.t<BREAK+.5?1.1:.3):S.still?0:bt>=0?1.0:ch>.25||bt>-9?.55:0,S.still?30:10,dt)}}
