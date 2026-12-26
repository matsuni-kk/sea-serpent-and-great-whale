// 炉心の動き。輪6枚・砲口・爪・柱の姿勢を、重さの違うばねで動かす。当たり(冷却筒)と絵は同じ値を読む(core.js の ringAt)
//  力は中から外へ伝わる: 砲口 → 内の輪 → 中の輪 → 外の輪 の順に遅れ、外ほど重く、行き過ぎも大きい
//  閉じている間は、上下の輪を組で傾けるだけにする(開いて見えるのに弾が通らない、を作らない)。開くのは、弾を吐く一瞬と、炉に当たる時だけ
//  扇の3種: 押し出し(5発) 横薙ぎ(7発) 突き(3発)   炎: 輪が逆へ沈み、撃つ側だけ跳ね上がる   太い光: 錠→外の輪から立ち上がる→2段で自機へ繰り出し、6枚が一列の砲身になる→静止→放つ→押し戻される→内から順に倒れて戻る
//  弁が割れた時: 弁の方へ吸われ、2度閉じようとして弾き返される   押し勝った後: 3組がばらばらの向きへ投げ出される   撃破: 外の輪から1枚ずつ外れ、柱に当たって落ち、最後に裸の球が膨らんで割れる
import{sat,smooth,lerp,clamp,add,mul,norm,sub,qaxis,qmul}from'../../math.js';import{Springs}from'../../motion.js';
const N=33,RR=[63,87,105],LG=[.05,.12,.20],sin=Math.sin,exp=Math.exp,wrap=d=>d-Math.round(d/6.28318531)*6.28318531;
// 数の並び: 輪iごとに8個 [上の輪の上下, 下の輪の上下, 上の開き, 下の開き, 組の前後の傾き, 組の左右の傾き, x, z] → 砲口の伸び, 砲口のうつむき, 柱の前後, 柱の左右, 爪の開き, 自機側の爪だけの開き, 球の押され, 砲口の転がり, 球の大きさ
const EX=24,EP=25,BP=26,BR=27,CO=28,CF=29,OZ=30,ER=31,OS=32,W=new Float64Array(N),Z=new Float64Array(N);
for(let i=0;i<3;i++){const w=[13,10.5,8.4][i];for(let j=0;j<8;j++){W[i*8+j]=[w,w,w*1.15,w*1.15,w*.62,w*.55,w*.7,w*.7][j];Z[i*8+j]=j<2?.5:j<4?.46:.40}}
W.set([19,9,5.2,4.6,13,15,22,7,15],EX);Z.set([.50,.35,.30,.28,.42,.45,.4,.45,.34],EX);
// ばね(部品ごとに速さと粘りが違う)
const step=(S,T,dt)=>{for(let i=0;i<N;i++){const k=W[i],d=1+2*dt*Z[i]*k+dt*dt*k*k;S.v[i]=(S.v[i]+dt*k*k*(T[i]-S.x[i]))/d;S.x[i]+=S.v[i]*dt}};
const BZ=[34,72,106]; // 砲身の時に自機側へ出る距離(内→外)。外の輪ほど前へ出て、正面からは輪の中をのぞく形になる
export const newMove=(f)=>({s:new Springs(N),h:[f.th,f.th,f.th],hv:[0,0,0],e:f.th,ev:0,hit:[],puff:[],heat:.05,rh:[.03,.03,.03],kn:0,t:0,str:[0,.9,1.7],sd:[1,-1,1],m:'',bd:null});
// 輪の回り方: 回す→歯に当たって止まる→少し戻る→また回す。平均の速さは前と同じ。撃つたびに噛み合いが変わり、向きが変わる
const PER=[2.3,2.9,3.5];
export function turn(X,i,dt){const M=X.mv,P=PER[i];M.str[i]+=dt;if(M.str[i]>P){M.str[i]-=P;if(i===2)M.puff.push({k:'tick',i})}const u=M.str[i]/P;return M.sd[i]*(u<.74?1.5708/.74*.98*sin(u/.74*3.14159):-1.9*sin((u-.74)/.26*3.14159*2)*exp(-(u-.74)*16))}
const flip=(M,k)=>{for(let i=0;i<3;i++)if((k+i)%3===0){M.sd[i]*=-1;M.str[i]=0}};
export function moveCore(f,X,dt){const M=X.mv||=newMove(f),S=M.s,C=X.core,T=new Float64Array(N),die=X.act==='die',hp=C.hp/C.max;M.t+=dt;const t=M.t;
 // 輪ごとの向き: 外ほど遅れて自機を追い、行き過ぎて戻る。砲口は速く追う
 for(let i=0;i<3;i++){const w=[5.6,4.2,3.1][i];M.hv[i]+=(wrap(f.th-M.h[i])*w*w-2*.55*w*M.hv[i])*dt;M.h[i]+=M.hv[i]*dt}{const w=8;M.ev+=(wrap(f.th-M.e)*w*w-1.1*w*M.ev)*dt;M.e+=M.ev*dt}
 const el=clamp((f.p[1]-X.p[1])/240,-.2,.2),lean=clamp(-(f.w||0)*.34,-.13,.13),D=M.h.map(h=>[Math.cos(h),Math.sin(h)]);
 const R=(i,o)=>{const b=i*8;for(const[k,v]of Object.entries(o)){if(k==='z'){T[b+6]+=D[i][0]*v;T[b+7]+=D[i][1]*v}else if(k==='x'){T[b+6]-=D[i][1]*v;T[b+7]+=D[i][0]*v}else T[b+({yu:0,yd:1,pu:2,pd:3,tp:4,tr:5})[k]]+=v}},open=(i,a)=>{T[i*8+2]+=a;T[i*8+3]+=a},
  // 輪を立てて砲身にする: r=立ち上がり(1で軸が自機を向く) k=繰り出し el=上下のねらい sep=上下の輪の離れ
  barrel=(i,r,k,el,sep)=>{const z=BZ[i]*k+8*r,b=i*8;T[b+4]=lerp(T[b+4],1.5708+el,r);T[b+5]*=1-r;R(i,{z:z*Math.cos(el),yu:z*Math.sin(el)*r+sep*r,yd:z*Math.sin(el)*r-sep*r})},kick=(i,o)=>{for(const[k,v]of Object.entries(o)){const b=i*8;if(k==='z'){S.v[b+6]+=D[i][0]*v;S.v[b+7]+=D[i][1]*v}else if(k==='p'){S.v[b+2]+=v;S.v[b+3]+=v}else if(k==='y'){S.v[b]+=v;S.v[b+1]-=v}else S.v[b+({tp:4,tr:5})[k]]+=v}};
 // 待機: 3枚の輪が互い違いに首を振りながら自機の高さへ向く。回り込む自機の方へ体ごと傾く
 let heat=.04+.10*(1-hp)+(X.rage?.14:0),still=0;const lim=X.ex>0||X.wk>0||die?.6:1;
 for(let i=0;i<3;i++){const a=[.27,-.21,.155][i],p=[1.05,.82,.64][i];R(i,{tp:lim*(a*.30*sin(t*p*1.7+i*1.9)+el*[.8,.6,.5][i]),tr:lim*(lean*[1.1,1,.9][i]+a*(.72+.34*sin(t*p*1.1+i*2.1+.6))),yu:.9*sin(t*1.5-i*.6),yd:-.9*sin(t*1.5-i*.6)})}
 T[EX]=3*sin(t*1.5);T[EP]=el;T[BP]=.012*sin(t*.9);T[BR]=lean*.12;T[CO]=.03+.05*sin(t*1.5+.4);T[OS]=.012*sin(t*3);
 const m=X.act==='in'?'in':die?'die':X.wk>0?'wk':X.ex>0?'ex':X.m||'fan',mt=X.mt||0,ch=m!==M.m;if(ch){M.pm=M.m;M.m=m;M.mt0=t;M.f1=0;M.f2=0;M.f3=0}const once=(k,c)=>c&&!M[k]&&(M[k]=1);
 if((X.fn||0)!==(M.k??0)){M.k=X.fn;M.fa=0;flip(M,X.fn);const n=X.fn%3;S.v[EX]+=n===2?620:380;M.puff.push({k:'fire',n});S.v[OZ]-=60;for(let i=0;i<3;i++)kick(i,n===1?{tr:3.2,p:1.6,z:60}:n===2?{tp:-1.2,p:2.2,z:-90}:{z:130,p:2.0})}else M.fa=(M.fa??9)+dt;
 if(m==='in'){// 眠った炉が灯り、輪が外から1枚ずつ叩き合わさり、身を乗り出して構える
  const a=X.t;heat=.02+.5*smooth(.35,.7,a)-.28*smooth(1.6,2.4,a);for(let i=0;i<3;i++){const g=a-LG[i];R(i,{tp:.20*[1,-1,1][i]*(1-smooth(.4,.9+i*.2,g)),tr:.16*[-1,1,-1][i]*(1-smooth(.5,1.1,g)),z:-20*smooth(.5,1.2,g)+48*smooth(1.75,1.95,g)});open(i,.20*smooth(1.78,1.92,g))}
  T[CO]+=.55*smooth(.35,.5,a)*(1-smooth(.95,1.15,a))+.35*smooth(1.8,1.95,a);T[EX]+=-14*smooth(.5,.9,a)+44*smooth(1.72,1.84,a);T[OS]+=.16*smooth(.35,.55,a)-.10*smooth(1.2,1.6,a);T[BP]+=.05*smooth(1.7,1.9,a);if(once('f1',a>.4))M.puff.push({k:'light'});if(once('f2',a>1.76)){S.v[EX]+=240;M.puff.push({k:'fire',n:0});for(let i=0;i<3;i++)kick(i,{z:90,p:1})}}
 else if(m==='fan'){const n=((X.fn||0)+1)%3,l=(X.fn||0)%3,g=mt<3.4&&X.gun!==undefined?X.gun:9,a=M.fa,w=smooth(.80,.30,g);// w=溜め  0.3〜0.1秒前は静止
  heat+=.16*w+.30*exp(-a*3);still=w*smooth(.34,.24,g);
  for(let i=0;i<3;i++){const c=smooth(LG[i]*.5+.13,LG[i]*.5+.03,g),b=a-LG[i]*.6,o=b>0&&a<.42?1:0;// c=撃つ直前に錠が外れて開く o=撃った後、押し戻されて開き切っている
   R(i,{yu:-2.2*w*(1-c),yd:2.2*w*(1-c)});
   if(n===0)R(i,{z:-16*w});else if(n===1)R(i,{tr:-[.24,.21,.18][i]*w});else R(i,{z:-9*w,tp:.13*w});
   if(c>0)open(i,[.34,.26,.21][i]*c);
   if(o){open(i,[.36,.28,.23][i]);if(l===0)R(i,{z:26});else if(l===1)R(i,{tr:[.26,.24,.22][i]});else R(i,{z:12,tp:-.12})}}
  T[EX]+=-13*w+(a<.34?[34,26,56][l]:a<1?10*(1-a):0);T[CF]+=.10*w+(a<.4?.85:0);T[CO]-=.10*w;T[OS]+=-.05*w+(a<.12?.10:0);T[BP]+=-.03*w+(a<.4?.045:0);T[ER]=(X.fn||0)*.9}
 else if(m==='wave'){const u=X.up||1,w=smooth(0,.42,mt),h=mt-.9,F=u>0?'yu':'yd',G=u>0?'yd':'yu';still=w*smooth(.6,.7,mt)*(h<0?1:0);heat+=.35*w*(h<.5?1:1-smooth(.5,.9,h));
  for(let i=0;i<3;i++){const b=h-LG[i]*.7,s=b<0?w:0;R(i,{yu:-u*[9,12,15][i]*s,yd:-u*[9,12,15][i]*s,tp:-u*[.10,.12,.13][i]*s,z:-12*s});if(b>0&&b<.46){R(i,{[F]:u*[30,38,48][i],[G]:u*[6,8,10][i],z:22,tp:-u*.10});if(!M['w'+i]){M['w'+i]=1;S.v[i*8+(u>0?0:1)]+=u*260;if(i===2)M.puff.push({k:'wave',u})}}else if(b<0)M['w'+i]=0}
  if(once('f1',h>0)){S.v[EX]+=160;M.puff.push({k:'fire',n:0})}T[EX]+=-12*(h<0?w:0)+(h>0&&h<.4?20:0);T[EP]+=u*(.25*(h<0?w:0)+(h>0&&h<.45?.35:0));T[CO]+=h>0&&h<.5?.6:-.08*w;T[OS]+=h>0&&h<.2?.14:-.06*w;T[BP]+=-.03*(h<0?w:0)+(h>0&&h<.4?.05:0)}
 else if(m==='chg'||m==='beam'){// 砲身: 外の輪から順に錠が外れ、切れ目で柱をまたいで立ち上がり、2段で自機へ繰り出す。上下の輪が離れて6枚が一列に並ぶ
  const c=m==='chg'?mt:2.6+mt,W0=f.beam?.W??.75,on=m==='beam'&&mt>=W0,a=mt-W0,q=smooth(0,2.6,c),e1=smooth(1.70,1.84,c),e2=smooth(2.26,2.40,c);heat+=.12*q+.60*q*q;still=smooth(2.5,2.7,c)*(on?0:1);if(ch&&m==='chg')M.puff.push({k:'lock'});
  for(let i=0;i<3;i++){const b=c-(2-i)*.25,s=smooth(0,.10,b)*(1-smooth(.5,.62,b)),r=smooth(.60,1.0,b);barrel(i,r,(.45*e1+.55*e2)*(on?1-.10*(1-sat(a/1.2)):1),el,2+4*e1+4*e2+(on?5:0));R(i,{yu:-3.2*s,yd:3.2*s,tp:-.20*smooth(.25,.55,b)*(1-r)});
   if(b>.62&&!M['o'+i]){M['o'+i]=1;M.puff.push({k:'open',i})}else if(b<.3)M['o'+i]=M['e'+i]=0;if(b>1.02&&!M['e'+i]){M['e'+i]=1;M.hit.push({i,v:1.4});kick(i,{tp:-.9})}}
  if(once('f1',c>1.80))M.puff.push({k:'stage',n:1});if(once('f3',c>2.36))M.puff.push({k:'stage',n:2});
  T[EX]+=-14*smooth(.1,.4,c)*(1-smooth(1.70,1.80,c))+30*e1+38*e2;T[CO]+=-.09*smooth(.2,.5,c)+.40*e1;T[CF]+=.55*e1;T[BP]+=.05*e2;T[OS]+=.12*q;T[ER]=q*q*5;
  if(on){if(once('f2',1)){S.v[EX]-=560;S.v[BP]-=.5;S.v[OZ]-=90;for(let i=0;i<3;i++)kick(i,{z:[-120,-190,-260][i],y:60});M.puff.push({k:'muzzle'})}T[EX]-=32*(1-.45*sat(a/1));T[BP]-=.08;T[OS]+=.10+.03*sin(t*31)}}
 else if(m==='cool'){// 熱を吐きながら砲身が縮み、内の輪から順に倒れて元の組へ噛み合う
  const a=mt;heat+=.62*(1-smooth(0,1.4,a));for(let i=0;i<3;i++){const b=a-[.05,.20,.36][i],r=1-smooth(.34,.78,b);if(r>0)barrel(i,r,1-smooth(.06,.42,b),el-.10*smooth(0,.3,a),10*(1-smooth(.06,.4,b)));if(b>.76&&!M['c'+i]){M['c'+i]=1;M.hit.push({i,v:1.6});kick(i,{p:-1.6})}else if(b<0)M['c'+i]=0}
  T[EX]+=30*(1-smooth(.15,.8,a));T[EP]-=.20*smooth(0,.4,a)*(1-smooth(.9,1.3,a));T[CO]+=.30*(1-smooth(.5,.9,a));T[BP]-=.04*(1-smooth(.4,1,a));if(once('f1',a>.12))M.puff.push({k:'steam',n:3});if(once('f2',a>.6))M.puff.push({k:'steam',n:2})}
 else if(m==='ex'){const on=5-X.ex,v=X.exv?norm([X.exv.p[0]-X.p[0],0,X.exv.p[2]-X.p[2]]):[0,0,0],k=smooth(0,.5,on)*smooth(0,.6,X.ex);heat+=.5*exp(-on*1.2)+.12;
  for(let i=0;i<3;i++){const b=i*8,s=(8+i*7)*k*(1+.25*sin(t*(9-i)+i));T[b+6]+=v[0]*s;T[b+7]+=v[2]*s;const l=v[0]*-D[i][1]+v[2]*D[i][0];R(i,{tr:l*[.16,.20,.24][i]*k+.03*k*sin(t*11+i*2),tp:.05*k*sin(t*7+i)})}
  if(once('f1',on>.02)){S.v[EX]-=420;S.v[OZ]-=130;for(let i=0;i<3;i++)kick(i,{z:-150,tp:1.4*(i%2?-1:1)});M.puff.push({k:'burst'})}T[EX]+=-9;T[EP]+=-.16+.05*sin(t*5);T[CO]+=.62+.10*sin(t*9);T[OS]+=.10+.05*sin(t*8.4);T[BR]+=(v[0]*-D[0][1]+v[2]*D[0][0])*.05*k}
 else if(m==='wk'){const a=t-M.mt0;heat+=.4*exp(-a)+.10;if(once('f1',1)){S.v[EX]-=760;S.v[OZ]-=160;S.v[BP]-=.9;for(let i=0;i<3;i++)kick(i,{z:-260,p:3.0,tr:2*(i%2?-1:1)});M.puff.push({k:'burst'})}const g=smooth(0,.3,X.wk);for(let i=0;i<3;i++){const w=1+.10*sin(t*2.2+i*2);open(i,g*.10);R(i,{tp:g*[.62,.95,-.72][i]*w,tr:g*[.55,-.42,.30][i]*w,z:-14*g,yu:-5*g*smooth(.4,1.2,a),yd:-5*g*smooth(.4,1.2,a)})}T[EX]-=8;T[EP]-=.30*g;T[CO]+=.7*g;T[BP]-=.05*g;T[ER]=M.er0=(M.er0||0)+dt*.6}
 if(X.slip>0&&m==='fan'){const a=3.6-X.slip,g=smooth(0,.35,X.slip);heat+=.2*exp(-a);if(a<.03)for(let i=0;i<3;i++)kick(i,{tr:2.2*(i%2?-1:1),z:-60});for(let i=0;i<3;i++){R(i,{tr:g*[.10,-.13,.17][i],tp:g*.03*sin(t*19)*exp(-a*1.5),yu:-3*g});open(i,g*[.16,.13,.11][i])}T[EP]-=.12*g}
 // 撃たれた時: 押されて、遅れて輪も下がる
 const fl=C.flash||0;if(fl>.5&&(M.fl||0)<=.5){S.v[OZ]-=26;S.v[EX]-=34;S.v[OS]+=.5;for(let i=0;i<3;i++)kick(i,{z:-14,tp:.16*(i%2?-1:1)})}M.fl=fl;
 if(!die)step(S,T,dt);
 // 閉じ切った輪は噛み合って跳ね返る。強く当たったら火花の合図
 for(let i=0;i<3;i++)for(let j=2;j<4;j++){const b=i*8+j;if(S.x[b]<0){const v=-S.v[b];S.x[b]=0;S.v[b]=v>.25?v*.30:0;if(v>.7&&!die)M.hit.push({i,v})}}
 M.still=still;M.heat+=(heat-M.heat)*(1-exp(-dt*(heat>M.heat?9:1.5)));for(let i=0;i<3;i++)M.rh[i]+=(Math.max(.02,(M.heat-.05)*[1,.72,.5][i])-M.rh[i])*(1-exp(-dt*[5,3,1.8][i]));
 if(die)fall(f,X,dt);if(M.puff.length>12)M.puff.splice(0,M.puff.length-12);if(M.hit.length>9)M.hit.length=9}
// ---- 撃破: 外の輪から1枚ずつ錠が切れて傾き、横へ流れて柱に当たり、火花を散らして跳ね返り、奥の底へ落ちる。最後に裸の球が膨らんで割れる ----
export const END=4.5,FLOOR=-120,SPLIT=4.12;const G=105,CR=27;
// 輪ごとに [錠が切れる, 離れる, 流れる向き(自機の向きから), 柱に当たるまでの秒]
const DR={d2:[.35,.62,2.2,.44],u2:[.80,1.05,-.9,.46],d1:[1.20,1.42,-2.3,.38],u1:[1.55,1.77,.7,.40],d0:[1.90,2.10,1.6,.30],u0:[2.20,2.40,-1.6,.32]};
export const drop=(u,k,i,s,y0)=>{const[a,b,fi,tc]=DR[k],h=FLOOR+(s>0?30:12)+(2-i)*3,H=Math.max(1,y0-h),e=u-b,w=u<a?0:1-exp(-(u-a)*6)*Math.cos((u-a)*10),S1=RR[i]-10-CR,V=S1/tc;// S1=柱に当たるまでに流れる距離
 let y=0,x=0,tl=.20*w,hit=-1;if(e>0){const tf=Math.sqrt(2*H/G),c=e-tc,q=e-tf;y=.5*G*Math.min(e,tf)**2;x=c<0?V*e:S1*(.42+.58*exp(-c*2.6));tl=c<0?.20+1.25*e:lerp(-.34,.20+1.25*tc,exp(-c*3.4));
  if(q>0){hit=q;const v=G*tf*.20,tb=2*v/G;y=H-(q<tb?v*q-.5*G*q*q:0);tl=lerp(-.13*(1+i*.2),tl,exp(-q*5))}}
 return{y:Math.min(y,H),x,fi,tl,w:u<a?0:1,col:e-tc,hit}};
function fall(f,X,dt){const M=X.mv,S=M.s,u=X.t;if(!M.d0){M.d0=1;M.x0=S.x.slice();S.v.fill(0);S.v[EX]-=500;S.v[OZ]-=120;S.v[BP]-=.8;for(let i=0;i<3;i++){S.v[i*8+4]+=(i%2?-1:1)*1.5;S.v[i*8+2]+=2;S.v[i*8+3]+=2}M.puff.push({k:'burst'})}
 const T=new Float64Array(N);for(let i=0;i<3;i++){T[i*8+2]=T[i*8+3]=.05;T[i*8+5]=[.20,-.16,.12][i]}const sw=smooth(2.7,SPLIT,u);T[EX]=-6;T[EP]=-.35*smooth(.3,.8,u);T[CO]=.25*smooth(.2,.6,u)+.75*sw;T[OS]=-.14*smooth(.2,.6,u)+.14*smooth(2.5,2.9,u)+.42*sw*sw+(.02+.05*sw)*sin(u*(17+u*4))*sat(u-1.6);T[BP]=.012*sin(u*7)*sw;step(S,T,dt);M.heat=.10+.4*exp(-u*2.5)+.9*sw;
 for(const k in DR){const i=+k[1],s=k[0]==='u'?1:-1,r=drop(u,k,i,s,0);if(r.w&&!M['l'+k]){M['l'+k]=1;M.puff.push({k:'snap',i,s})}if(r.col>0&&!M['s'+k]){M['s'+k]=1;M.puff.push({k:'col',i,s,fi:r.fi,y:-r.y})}if(r.hit>0&&!M['g'+k]){M['g'+k]=1;M.puff.push({k:'land',i})}}
 if(u>SPLIT&&!M.br){M.br=1;M.puff.push({k:'break'})}}
// 柱: 球が割れるのと同時に真ん中で折れ、上は傾いてずり落ちる
export const column=u=>{const a=Math.max(0,u-SPLIT),h=a>0?1-exp(-a*3.2)*Math.cos(a*6):0;return{t:.10*h+.05*a*a,y:-7*h-9*a*a}};
// 輪1枚の、組の傾きと開きを合わせた回し方と、置き場所のずれ
export const ringPose=(X,i,u)=>{const M=X.mv;if(!M)return null;const x=M.s.x,b=i*8,h=M.h[i],A=[-Math.sin(h),0,Math.cos(h)],D=[Math.cos(h),0,Math.sin(h)],p=x[b+(u>0?2:3)],cy=(x[b]+x[b+1])/2,qd=qaxis(D,x[b+5]);// pq=組の傾き sy=組の軸に沿った離れ(傾けても噛み合ったまま)
 return{q:qmul(qaxis(A,x[b+4]+u*p),qd),pq:qmul(qaxis(A,x[b+4]),qd),sy:x[b+(u>0?0:1)]-cy+u*RR[i]*.80*Math.sin(p),o:[x[b+6],cy,x[b+7]]}};
export const eyePose=X=>{const M=X.mv,x=M.s.x;return{h:M.e,ex:x[EX],ep:x[EP],er:x[ER],bp:x[BP],br:x[BR],co:x[CO],cf:x[CF],oz:x[OZ],os:x[OS]}};
