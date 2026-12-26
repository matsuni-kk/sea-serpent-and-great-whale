// ボス「火竜」。火口の溶岩を泳ぎ、黒く冷えた鱗は弾を通しにくい。泳ぐ先の割れ目を噴かせて焼くと、鱗が赤く焼けて7秒だけ柔らかくなる
// 行動: in=溶岩を割って躍り出て、息を吸い、首を突き出して吠える swim=割れ目の輪に沿って自機の前を2回横切り、鎌首をもたげて吐き、全身で弧を描いて跳ねる burn=焼けて反り返り、のたうつ
//  beam=目の前に立ち上がり、のけぞって光を溜め、首を突き出して吐く dive=翼を振り上げて縮み、一気に飛び込んで目の前で噛み、頭の上を通り抜ける rain=羽ばたいて浮き、首を左右に振って火の玉を投げる die=空へ叫び、力が抜けて崩れ落ちる
// 体の形と遅れの付け方は drake_body.js、時間の形は ../../motion.js。ここは「いつ・どこで・どの形」と当たりだけを決める
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,mix3,rng}from'../../math.js';import{RL,RY,AR}from'./land.js';import{around,RING,NR,girth}from'./vent.js';import{Body,shape,ROOT}from'./drake_body.js';import{blow,mixP}from'../../motion.js';
export const N=30,SEG=7.4,RAD=9.4,SOFT=7,COLD=.085,HPB=1300; // 節の数・間隔・太さ・柔らかい秒・冷えた鱗の通り・体力
export const TH=u=>(.62+.62*Math.exp(-(((u-.26)/.17)**2))+.10*Math.exp(-(((u-.02)/.05)**2)))*(1-.86*smooth(.42,1,u)); // 首は細く、胸で最も太く、尾へ細い
export const WING=7; // 翼の付く節
const pt=(X,r,a,h)=>[X.C[0]+Math.cos(a)*r,RL+h,X.C[2]+Math.sin(a)*r];
const wrap=a=>{a=(a+Math.PI)%6.28319;return a<0?a+Math.PI:a-Math.PI};
// 形。角度は度。front=[腰,胸,首の付け根]の仰角(90で真上、90を超えると後ろへ反る) tail=[付け根,中,先]の仰角 wing=翼の高さ beat=羽ばたきの強さ fold=1でたたむ
const HOVER=shape(),GLIDE=shape({front:[4,16,12],tail:[-8,-3,2],fold:1,beat:0,jaw:.1,gaze:.5}),
 COIL=shape({front:[90,128,58],tail:[-74,-4,44],nod:-6,jaw:.4,wing:58,beat:0,fold:.12,sweep:4,chest:1,gaze:1}), // 逆へ引いて縮む
 THRUST=shape({front:[36,8,-14],tail:[-14,40,98],jaw:1,wing:-36,beat:0,sweep:-16,chest:-.3,gaze:1}), // 首を突き出し、尾が頭の上まで返る
 INHALE=shape({front:[82,118,112],tail:[-72,-22,8],nod:-26,jaw:.1,wing:10,beat:0,fold:.42,sweep:6,chest:1.7,gaze:.45}),
 ROAR=shape({front:[66,40,16],tail:[-34,30,84],nod:10,jaw:1,wing:27,beat:.12,sweep:-8,chest:.1,gaze:.8}),
 CHARGE0=shape({front:[64,84,26],tail:[-66,-10,30],nod:4,jaw:.2,wing:-8,beat:.1,fold:.36,sweep:4,chest:.5,gaze:1}), // 光を溜め始める。翼を低く構える
 CHARGE=shape({front:[90,130,82],tail:[-60,24,96],nod:-16,jaw:.75,wing:84,beat:0,fold:0,sweep:-8,chest:1.9,gaze:1}), // 溜め切り。翼が頭の上まで上がる
 SPEW=shape({front:[60,30,2],tail:[-20,38,96],jaw:1,wing:-14,beat:.12,sweep:-12,chest:-.2,gaze:1}),
 ARCH=shape({front:[98,146,150],tail:[30,70,110],nod:-30,jaw:1,wing:66,beat:0,sweep:24,gaze:0,flail:.5}), // 反り返る
 SLUMP=shape({front:[52,18,-46],tail:[-58,-8,10],nod:26,jaw:.55,wing:-22,beat:.25,fold:.3,gaze:.15}),
 LIMP=shape({front:[14,-34,-72],tail:[14,58,92],nod:30,jaw:.6,wing:72,beat:0,fold:.22,sweep:14,gaze:0}),
 SWIM=shape({front:[4,16,12],tail:[-8,-3,2],fold:.92,beat:0,wing:12,jaw:.14,gaze:.85,lift:40,look:.12,wave:2}),SW_A=shape({fold:.34,beat:0,wing:62,jaw:.5,gaze:1,lift:78,look:-.12,wave:2,chest:1.2}),SW_K=shape({fold:.12,beat:0,wing:-20,jaw:1,gaze:1,lift:4,look:.62,wave:2}),
 LEAP=shape({fold:.05,beat:0,wing:34,sweep:14,jaw:1,gaze:1,lift:6,look:.3,wave:0});
const near_=(X,g,a=130,b=40)=>smooth(a,b,Math.hypot(X.B.r[0]-g[0],X.B.r[2]-g[2])); // 行き先に近づくほど1
export function enter(f){const X={k:'drake',name:'火竜',en:'MAGMA DRAKE',act:'in',t:0,T:0,C:f.C.AC,p:[0,0,0],f:[0,1,0],nd:[],n:0,rr:rng((f.play*60|0)+5),v:[0,0,0],jaw:0,fold:1,flap:0,heat:0,stn:0,wk:0,m:'',mt:0,rep:1,draw:1,bol:[],roll:0};
 X.p=pt(X,150,f.a0,-60);X.B=new Body(N,SEG).place(X.p,sub([f.p[0],0,f.p[2]],[X.p[0],0,X.p[2]]).map(v=>v/200));X.nd=X.B.nd;X.head=f.unit('heart',{own:X,m:'x',on:false});X.head.hp=HPB*(1);X.head.max=X.head.hp;let h=X.head.hp;Object.defineProperty(X.head,'hp',{get:()=>h,set:v=>{h=v<h?h-(h-v)*(X.heat>0?1:X.m==='chg'?.34:COLD):v},enumerable:true,configurable:true});X.mouth=X.head;
 X.bars=()=>[[X.head.hp/X.head.max,4,!(X.heat>0)]];X.label=()=>X.heat>0?[X.heat.toFixed(1),'秒']:[String(Math.ceil(X.head.hp/X.head.max*100)),'%'];
 X.scald=scald;f.boss_(X);return X}
// 噴いた柱が首から胸までのどこかに触れたか
function scald(f,q,c){const X=f.X;if(!X||X.act==='die'||X.act==='in'||X.heat>SOFT-2.6||c.done)return;for(let i=0;i<18;i++){const n=X.nd[i];if(n&&Math.hypot(n.p[0]-q.p[0],n.p[2]-q.p[2])<girth(q,c,Math.max(n.p[1],q.p[1]+1))+RAD+2&&n.p[1]<q.p[1]+q.h){c.done=1;X.heat=SOFT;X.stn++;X.wk=0;f.beam=null;X.charge=0;X.m='';go(X,'burn');X.ba=Math.atan2(n.p[2]-X.C[2],n.p[0]-X.C[0]);X.B.hit(2.2);f.B=[];f.stop(.15,.10,'scald');f.emit('scald',{p:n.p.slice(),q});const m=X.head;m.hp=Math.max(1,m.hp-m.max*.05);if(X.stn%3===0&&f.shield<=3&&(X.aid=(X.aid||0)+1)<=1)f.drop(m,'S');return}}}
const go=(X,a)=>{X.act=a;X.t=0;X.sh=0;X.mt=0};
function next(f,X){const hp=X.head.hp/X.head.max,k=X.n++%4;go(X,k===1?'beam':k===3?(hp<.7?'rain':'dive'):k===2&&hp<.75?'dive':'swim');if(X.act==='swim'){X.ph0=f.w>=0?-.95:.95;X.sd=Math.sign(X.ph0)}X.m='';f.emit('dact',{k:X.act,p:X.p.slice()})}
const sum=(L,t,d=.34)=>{let A=0,K=0,j=0;L.forEach((o,i)=>{const[a,k]=blow(t+d,o);if(a>A){A=a;j=i}if(k>K){K=k;j=i}});return[A,K,j]}; // 腰から始めた振りは、0.34秒後に頭へ届き切る。その分だけ先に振り始め、撃つ瞬間に頭が突き切るようにする
// 飛び込みの道。まっすぐ噛みに来て止まり、頭の上を越え、外を回って溶岩へ戻る。t=飛び出してからの秒
const DT=[0,.42,.60,1.0,1.42,1.95,2.5,3.05];
function rush(f,X,t){const L=X.rl,[o,ff]=f.orb(f.th),rt=norm(cross(ff,[0,1,0])),g=(x,y,z)=>add(o,add(mul(rt,x),add([0,y,0],mul(ff,z)))),s=X.vs||1,B=mad(L[1],L[3],-13);if(t<DT[1])return mix3(L[0],B,(t/DT[1])**1.9);const Q=[B,mad(B,L[3],3),g(s*36+f.l*.5,f.h+46,4),g(s*88,80,-48),g(s*168,44,-14),g(s*186,-6,84),g(s*140,-40,142)];
 let i=0;while(i<Q.length-2&&t>=DT[i+2])i++;const a=DT[i+1],b=DT[i+2],h=b-a,u=sat((t-a)/h),v=j=>j<=1?[0,0,0]:j>=Q.length-1?mul(sub(Q[j],Q[j-1]),1/(DT[j+1]-DT[j])):mul(sub(Q[j+1],Q[j-1]),1/(DT[j+2]-DT[j])),p=Q[i],q=Q[i+1],m=v(i),n=v(i+1),u2=u*u,u3=u2*u;
 return[0,1,2].map(k=>(2*u3-3*u2+1)*p[k]+(u3-2*u2+u)*h*m[k]+(3*u2-2*u3)*q[k]+(u3-u2)*h*n[k])}
export function tick(f,dt){const X=f.X,m=X.head,hp=m.hp/m.max,B=X.B;X.t+=dt;X.T+=dt;let on=true,M;const th=f.th,t=X.t,shake=(a,w,k=1)=>a*Math.sin(t*w*6.2832)*k;
 if(X.heat>0&&(X.heat-=dt)<=0){X.heat=0;X.wk=0;f.emit('chill',{p:X.p.slice(),boss:1})}
 for(const[q,c]of around(f))c.hl=0;
 if(X.act==='in'){// 0〜1.2秒 まっすぐ躍り出る / 翼を開いて受け止まる / 2.0〜2.7 息を吸って胸がふくらみ、首を引く / 2.75 突き出して吠える / 3.9 首を振って余韻 / 4.7 前へ倒れ込んで潜る
  on=t>1.2&&t<3.8;if(t<1.15)M={mode:'lead',at:pt(X,lerp(150,158,t),f.a0-.06*t,lerp(-60,136,1-(1-sat(t/1.15))**1.7)),shape:mixP(GLIDE,[smooth(.7,1.1,t),shape({fold:.3,wing:60,beat:0,jaw:.7,gaze:.2})])};
  else{const[A,K]=sum([{at:2.75,w:.85,s:.26,h:1.2,r:.75}],t),q=Math.max(0,t-2.75),d=Math.exp(-q*1.3)*(q>0),P=mixP(HOVER,[A,INHALE],[K,ROAR]);P[4]+=shake(20,1.7,d);P[5]+=shake(30,1.7,d);P[14]+=shake(16,1.7,d);P[2]+=shake(5,8,d);/* 吠えながら首を振り、細かく震える */const F=smooth(4.05,4.6,t);M={mode:'pose',to:pt(X,166-20*A+14*K+16*F,th*1+(f.a0-th)*0,lerp(40,27,smooth(1.2,2.4,t))+7*A-34*F),shape:mixP(P,[F,shape({front:[34,-14,-40],fold:.9,beat:0,wing:20,tail:[10,30,40],jaw:.2})]),face:f.p,rw:3.2,bob:10,hz:2.1,sw:K>0||A>0?20:11};}
  if(t>2.72&&!X.sh){X.sh=1;f.emit('roar',{p:X.p.slice()})}if(t>4.75){go(X,'swim');X.ph0=f.w>=0?-.95:.95;X.sd=Math.sign(X.ph0)}}
 else if(X.act==='swim'){// 自機の前を片側から横切り、端で深く潜って折り返し、もう一度横切る。2.05秒=目の前で鎌首をもたげて吐く 6.3秒=全身で弧を描いて跳ね、頂点から吐く
  const T=8.4,t1=t+.27,ph=q=>X.ph0*Math.cos(Math.min(q,T)/4.2*Math.PI),low=hp<.6,E=low?[2.05,4.55]:[2.05],[A,K]=sum(E.map(at=>({at,w:.62,s:.2,h:.25,r:.7})),t,.15),g=(c,w)=>Math.exp(-(((t1-c)/w)**2)),J=g(6.34,.50),J1=g(2.15,.72),D=g(5.42,.36)+g(7.40,.42),turn=g(4.05,.62),o_=smooth(5.6,6.05,t)*(1-smooth(6.6,7.0,t));
  M={mode:'lead',to:pt(X,RING+2+17*Math.sin(t1*3.7+.6)*(1-.7*J)+20*turn,th+ph(t1),(t<.7?-12:7)+68*J+34*J1-22*D-30*turn),w:3.4,mx:t<1.0?160:190,ga:4,shape:mixP(SWIM,[A,SW_A],[K,SW_K],[o_,LEAP]),sw:A>0||K>0?19:10,hz:1.9};
  // いま割ると、噴く頃にちょうど首が通る割れ目を光らせる。この先の通り道をそのまま計算して決める
  for(const[q,c]of around(f))if(q.ring&&c.st===0)for(let u=.8;u<3.4;u+=.12)if(t+u<T&&Math.abs(wrap(q.a-(th-(f.w||0)*u+ph(t+u))))<.09){c.hl=1;break}
  if(X.sh<1&&t>2.05){X.sh=1;f.fan(m.p,2,hp<.5?8:6,26,6)}if(X.sh<2&&t>4.55){X.sh=2;if(low)f.fan(m.p,1.8,5,30,8)}if(X.sh<3&&t>6.3){X.sh=3;f.fan(m.p,2,hp<.5?8:6,31,-6)}if(t>=T)next(f,X)}
 else if(X.act==='burn'){// 反り返って跳ね上がり、左右へ身をよじる。そのあと傷ついたまま自機の前へ来て、苦しまぎれに吐く
  const a=X.ba+wrap(th+.24*Math.sin(t*1.05)*(X.sd||1)-X.ba)*smooth(.8,2.5,t),r=lerp(RING-4,158,smooth(.8,2.6,t)),S=smooth(0,.16,t)*(1-smooth(.42,1.0,t)),w=smooth(.35,.7,t)*Math.exp(-Math.max(0,t-1.5)*.62),s=Math.sin((t-.4)*8.2),s2=Math.sin((t-.4)*8.2-1.2),[A,K]=sum([{at:3.1,w:.6,s:.24,h:.3,r:.7},{at:5.2,w:.6,s:.24,h:.3,r:.7}],t),P=mixP(HOVER,[S,ARCH],[A,COIL],[K,THRUST]);X.wk=X.heat;P[3]+=16*w*s;P[4]+=46*w*s;P[5]+=62*w*s2;P[9]-=30*w*s;P[10]-=54*w*s2;P[11]-=80*w*s2;P[1]+=26*w*s2;P[14]+=34*w*s2;P[22]+=26*w*s;P[26]=.10+.95*w;P[16]=Math.max(P[16],.45+.4*w+.2*Math.sin(t*9));P[15]*=1-.7*w;P[7]+=22*w*s;
  M={mode:'pose',to:pt(X,r-14*A+16*K,a,lerp(32+46*S,30,smooth(.5,1.6,t))+10*w*s2),shape:P,face:f.p,rw:t<1?5:2.8,bob:12,hz:1.5,sw:t<2?20:A>0||K>0?20:12,sz:.5};
  if(X.sh<1&&t>3.1){X.sh=1;f.fan(m.p,1.9,5,22,0)}if(X.sh<2&&t>5.2){X.sh=2;f.fan(m.p,1.9,6,26,6)}if(X.heat<=0){X.wk=0;next(f,X)}}
 else if(X.act==='beam'){// 溶岩の下を寄って来て、目の前に立ち上がる。溜めの3秒でのけぞり続け、撃つ時に一気に突き出す
  const g=pt(X,150,th+.07*Math.sin(X.T*.6),0),k=near_(X,g),c=X.charge||0,fire=X.m==='beam',w=X.wk>0?2.2-X.wk:-1;X.bt=fire?(X.bt||0)+dt:0;X.ft=X.m==='fan'&&X.fd?(X.ft||0)+dt:0;const chg=X.m==='chg',A=chg?.10*c+.26*smooth(.04,.22,c)+.28*smooth(.36,.54,c)+.36*smooth(.70,.90,c):fire?1-smooth(0,.09,X.bt):0,C0=chg?smooth(0,.12,c)*(1-A):0,K=fire?smooth(0,.17,X.bt)*(1+.12*Math.exp(-X.bt*6)*Math.sin(X.bt*20)):0,[a,b]=sum([{at:1.3,w:.45,s:.2,h:.2,r:.5}],t),P=mixP(mixP(GLIDE,[k,HOVER]),[a*k,COIL],[b*k,THRUST],[C0,CHARGE0],[A,CHARGE],[K,SPEW]);if(chg){/* 1段目は右へ、2段目は左へ深く身をくねらせ、3段目で真ん中へ戻って一番後ろまで引く */const s1=smooth(.05,.20,c)*(1-smooth(.34,.48,c)),s2=smooth(.36,.52,c)*(1-smooth(.68,.80,c)),L=(s1-1.25*s2)*(X.sd||1)+.12*Math.sin(t*2.3),L2=L-.35*Math.sin(t*2.3-1);P[27]+=30*L;P[28]-=34*L2;P[14]+=20*L;P[10]-=44*L;P[17]+=16*s1+30*s2;P[20]+=6*s2}
  if(c>0){const z=c*c;P[2]+=shake(3,13,z);P[14]+=shake(4,11,z);P[16]=lerp(.2,.95,c)}if(fire){P[2]+=shake(2.5,15);P[4]+=shake(7,.55);P[5]+=shake(9,.55)}
  if(w>=0){const s=smooth(0,.12,w)*(1-smooth(.35,.75,w)),z=smooth(.4,.8,w)*(1-smooth(1.7,2.2,w));mixP(HOVER,[s,ARCH],[z,SLUMP]).forEach((v,i)=>P[i]=v);P[4]+=24*z*Math.sin(w*3.3);P[5]+=40*z*Math.sin(w*3.3-.8)}
  M={mode:'pose',to:[g[0],RL+lerp(-16,27,k)+13*A-5*K,g[2]].map((v,i)=>i===1?v:v+(f.p[i]-g[i])/140*(-9*A+14*K)),shape:P,face:f.p,rw:k<.5?2.7:3.4,bob:8,hz:2.5,sw:X.bt>0&&X.bt<.5||w>=0||a>0||b>0?24:10,hk:14};
  // 立っている足元に来る割れ目も光る。溜めている間に噴かせれば、焼いて止められる
  if(k>.6&&!(X.heat>0))for(const[q,c]of around(f))if(q.ring&&c.st===0)for(let u=.8;u<3.0;u+=.15)if(Math.abs(wrap(q.a-(th-(f.w||0)*u)))<.10){c.hl=1;break}
  if(t>1.3){if(X.m!=='out')f.maw(X,m,dt,{tf:1.1,tc:3.1,need:24,next:()=>'out',fan:()=>f.fan(m.p,2,5,26,6)});if(X.m==='out'){X.wk=0;X.charge=0;X.m='';X.op=false;next(f,X)}}}
 else if(X.act==='dive'){// 0.7秒で浮き上がり、1.25秒かけて縮む(通り道に焼けた筋が見える)。飛び込んで噛み、0.18秒止まり、頭の上を抜けて溶岩へ戻る
  const T0=1.95,q=t-T0;if(q>-1.25){X.m='ram';X.mt=t-.7}if(q<0){const A=.62*smooth(.5,1.15,t)+.38*smooth(1.2,1.9,t),a=th+.25*(X.sd||1),g=pt(X,104-36*A,a,60-22*A),P=mixP(mixP(GLIDE,[smooth(.0,.5,t),HOVER]),[A,COIL]);P[17]+=20*A;P[2]+=shake(3,12,A*A);P[16]=.25+.6*A;M={mode:'pose',to:g,shape:P,face:f.p,rw:3.6,bob:8,hz:1.7,sw:14,hk:14};
   if(q>-1.3){const TT=-q+DT[1];if(q<-.5||!X.lane){const b=th-(f.w||0)*TT,c=[Math.cos(b),0,Math.sin(b)],rt=norm(cross(mul(c,-1),[0,1,0])),E=add(add(X.C,mul(c,AR)),add(mul(rt,f.l),[0,f.h+(RY-RL),0]));X.lane=[X.p.slice(),E,E,[0,0,1]]}const L=X.lane;L[0]=X.p.slice();L[3]=norm(sub(L[1],L[0]));L[2]=mad(L[1],L[3],40)}}
  else{if(X.sh<1){X.sh=1;X.rh=0;X.rl=X.lane;const rt=norm(cross(f.f,[0,1,0])),x=dot(sub(X.lane[1],f.o),rt);X.vs=Math.abs(x-f.l)>4?Math.sign(x-f.l):f.l>0?-1:1;f.emit('rush',{p:X.p.slice()})}const o=q<DT[1],bite=smooth(DT[1]-.05,DT[1]+.03,q)*(1-smooth(.75,1.1,q)),pull=smooth(0,.12,q)*(1-smooth(.2,.42,q));
   M={mode:'lead',at:rush(f,X,q),shape:shape({front:[4,16,12],tail:[-8,-3,2],fold:lerp(.15,1,smooth(.14,.5,q)),wing:lerp(-46,6,smooth(.2,.7,q)),beat:0,jaw:bite>.02?.04:q<DT[1]?1:.25,gaze:o||q<.7?.9:.35,tilt:26*bite*(X.vs||1),turn:-20*bite*(X.vs||1),wave:lerp(0,12,bite)+5*smooth(.9,1.4,q),lift:0}),sw:26,hk:18};if(q>DT[1]&&X.sh<2){X.sh=2;f.emit('bite',{p:m.p.slice()})}
   // 噛む瞬間の前後だけ当たる。通り抜ける胴には当たらない
   if(!X.rh&&f.phase==='play'&&q>.2&&q<.64){const a=X.p,b=mad(X.p,B.hf,19),d=sub(b,a),k=sat(dot(sub(f.p,a),d)/dot(d,d));let h=dist(f.p,mad(a,d,k))<10.5;for(let i=1;i<9&&!h;i++){const n=X.nd[i];h=dist(n.p,f.p)<RAD*TH(i/(N-1))+2.6}if(h){X.rh=1;f.why='突進';f.hurt(1,m.p);f.why=null}}
   if(q>DT[1]+.3){X.m='';X.lane=null}if(q>=3.05){X.m='';next(f,X)}}}
 else if(X.act==='rain'){// 羽ばたいて浮き、首を左右へ引いては投げつける
  const K0=hp<.35?5:4,L=[...Array(K0)].map((_,k)=>({at:1.1+k*.78,w:.40,s:.15,h:.08,r:.2})),[A,K,j]=sum(L,t),s=j%2?1:-1,a=th+.34*Math.sin(t*1.2),g=pt(X,146-8*A+12*K,a,62+5*Math.sin(X.T*1.3)),P=mixP(mixP(GLIDE,[smooth(0,.45,t),HOVER]),[A*.85,COIL],[K,THRUST]);P[4]+=s*(44*A-26*K);P[5]+=s*(58*A-40*K);P[14]+=s*(-22*A+18*K);P[9]+=s*(-30*A+50*K);P[11]+=s*(-40*A+90*K);P[6]=lerp(P[6],-40,.5);P[18]=Math.max(P[18],.55);P[17]=lerp(P[17],10,.45);
  M={mode:'pose',to:g,shape:P,face:f.p,rw:3,bob:12,hz:1.56,sw:26,hk:16};
  if(X.sh<K0&&t>1.1+X.sh*.78){const k=X.sh++,T=1.15,mv=k%3?sat(Math.abs(f.vl)/9-.2):0,l=clamp(f.l+f.vl*T*lerp(.22,.8,mv)+[0,15,-13,12,-20][k%5]*(1-mv),-28,28)/* 2・3・5個目は、よけて動いている先へ落とす */;X.bol.push({t:0,T,a:th-(f.w||0)*T,l,p0:m.p.slice(),id:f.id++});f.emit('bolide',{p:m.p.slice()})}if(t>1.1+K0*.78+1.0)next(f,X)}
 else if(X.act==='die'){// 反り返る / 空へ叫びながら翼をばたつかせる / 1.9秒で力が抜けて一瞬止まる / 前へ崩れ、翼を引きずって沈む
  const S=smooth(0,.12,t)*(1-smooth(.4,.8,t)),w=smooth(.35,.7,t)*(1-smooth(1.55,1.95,t)),z=smooth(2.0,2.75,t),s=Math.sin(t*8.6),s2=Math.sin(t*8.6-1.1),P=mixP(HOVER,[S,ARCH],[w,shape({front:[90,104,86],tail:[-60,10,60],jaw:1,wing:34,beat:.5,gaze:0,flail:1})],[z,LIMP]);P[4]+=30*w*s;P[5]+=44*w*s2;P[10]-=50*w*s;P[11]-=70*w*s2;P[14]+=26*w*s2;P[16]=lerp(P[16],.7+.3*Math.sin(t*12),w);
  on=false;M={mode:'pose',to:pt(X,lerp(140,104,smooth(1.9,3.2,t)),th+.36*(X.sd||1)*smooth(-.1,.5,t),t<1.95?46+18*smooth(0,.5,t)*(1-smooth(1.6,1.95,t))+10*w*s2:lerp(46,-150,smooth(2.0,3.7,t))),shape:P,face:f.p,fw:1.2,rw:t<.7?6.5:t<2?3:4,ra:900,bob:6,hz:1.1,sw:t<2?18:7,sz:t<2?.45:.7,fk:t<2?30:12};
  {// 爆発は体の後ろと外側だけ。体の前は火の粉にして、頭・首・翼の形を隠さない
   const c=X.nd[ROOT].p,aw=norm([c[0]-f.p[0],0,c[2]-f.p[2]]),rt=[-aw[2],0,aw[0]],E=[[.35,.5,95,8],[.85,.4,-105,-6],[1.3,.7,80,34],[1.95,1.3,-30,-22],[2.45,.5,110,-20]],Z_=[2.55,2.85,3.15,3.5];X.dx??=0;X.dz??=0;
   if(X.dx<E.length&&t>E[X.dx][0]){const[,k,x,y]=E[X.dx++];f.emit('blow',{p:add(add(c,mul(aw,75)),add(mul(rt,x),[0,y,0])),k})}
   if(t<2.7&&(X.bt=(X.bt||0)-dt)<=0){X.bt=.05;const q=X.nd[Math.floor(X.rr()*N*.8)];f.emit('sizzle',{p:q.p.slice()})}
   // 沈む所から溶岩がはねる
   if(X.dz<Z_.length&&t>Z_[X.dz]){const n=X.nd.filter(n=>Math.abs(n.p[1]-RL)<22),q=n.length?n[Math.floor(X.rr()*n.length)].p:c,s=X.dz++%2?1:-1;f.emit('vopen',{p:[q[0]+rt[0]*26*s,RL+1,q[2]+rt[2]*26*s]})}}
  if(t>3.3&&!X.fin){X.fin=1;f.emit('finale',{p:[X.C[0],RL,X.C[2]]})}if(t>7){f.X=null;f.win_();return}}
 // 火の玉: 落ちる場所に縦の筋が立ち、1.15秒後に落ちる
 for(const b of X.bol){b.t+=dt;const u=b.t/b.T,[o,ff]=f.orb(b.a),rt=norm(cross(ff,[0,1,0]));b.g=mad(o,rt,b.l);b.p=[lerp(b.p0[0],b.g[0],u),lerp(b.p0[1],b.g[1]-10,u)+70*Math.sin(3.14*sat(u)),lerp(b.p0[2],b.g[2],u)];if(u>=1){b.gone=1;f.emit('blow',{p:b.p.slice(),k:.8});if(f.phase==='play'&&Math.hypot(b.p[0]-f.p[0],b.p[2]-f.p[2])<9.5){f.why='火の玉';f.hurt(1,b.p);f.why=null}}}X.bol=X.bol.filter(b=>!b.gone);
 // 撃たれた揺れ。溜めを崩された時は大きい
 {const F=m.flash||0;X.hc=(X.hc||0)-dt;if(F>.92&&X.hc<=0){X.hc=.16;B.hit(X.heat>0?.9:.35)}if(X.wk>0&&X.act==='beam'&&!X.ws)B.hit(2.4);X.ws=X.act==='beam'&&X.wk>0}
 if(M&&f.X===X){B.step(M,f,dt);X.nd=B.nd;X.p=B.nd[0].p;X.f=B.nd[0].f;X.v=B.hv;X.jaw=B.jaw;X.hv=damp(X.hv||0,X.heat>0?1:0,X.heat>0?6:1.6,dt)}
 m.p=mad(X.p,B.hf,13);m.on=on&&m.hp>0&&m.p[1]>RL-3;if(!(X.act==='beam'))X.op=X.heat>0;
 if(X.T>105&&X.act!=='die'&&f.phase==='play'){if(!X.rage){X.rage=1;f.emit('rage',{p:X.p.slice()})}if((X.rg=(X.rg??1.5)-dt)<=0){X.rg=Math.max(1.4,2.6-(X.T-105)*.02);f.fan(add(mad(f.p,f.f,130),[0,70,0]),1.8,3,15,0)}}
 if((X.gn=(X.gn??7)-dt)<=0&&X.act!=='die'){X.gn=15;f.squad('drone',4,'sky',X.rr()<.5?1:-1,f.shield<=3&&(X.sup=(X.sup||0)+1)<=1?'S':'B')}
 if(m.hp<=0&&X.act!=='die'&&f.phase==='play'){X.m='';X.wk=0;X.lane=null;{const c=X.nd[ROOT].p,a=norm([c[0]-f.p[0],0,c[2]-f.p[2]]);f.kill_(add(mad(c,a,135),[0,-4,0]),20000)}/* 大きな爆発は体の向こう側で起こし、竜の形を照らし出す */;X.bol=[];f.E=f.E.filter(e=>e.own)}}
// 自機の弾が冷えた胴に当たったか(焼けていれば通る=体に当てても頭と同じだけ効く)
export function hitBody(f,b){const X=f.X;if(!X||X.act==='die')return false;for(let i=1;i<N;i++){const n=X.nd[i];if(n&&n.p[1]>RL-5&&dist(n.p,b.p)<RAD*TH(i/(N-1))+1.4){if(X.heat>0&&b.k!==1&&b.k!==3)f.damage(X.head,(b.d||.92)*.8,b.V,b.p,b.k);return true}}return false}
