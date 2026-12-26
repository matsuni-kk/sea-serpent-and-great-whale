// 巨大空母の動き。740mの船が荒海に浮いている重さを、波の位置から出す
//  大波1つの間の縦の傾き(波の頭が船首のどれだけ前か=d で決まる。波は毎秒154m進む):
//   船首が波の腹へ突っ込んで沈む(d 140→30) → 遅れて持ち上がる(→-150) → 頂で止まり、先からじわりと下がる(→-280) → だんだん速く落ちる(→-425) → 水を叩いて潜り、揺れ戻す
//  艦の上下・前後・横揺れ・船首のしなり・艦橋の揺れは、それぞれ重さの違うばねで、縦の傾きと砲の反動を遅れて受け取る
//  砲塔は、速く回って止まる → 砲身を起こして止まる → 撃つたびに下がって戻る。撃っていない間も、少し待ってはまた向き直す
//  折れる時は、船首側と船尾側が別の体になり、それぞれの時計で傾いて沈む(wreck)
import{sat,smooth,lerp,clamp,damp,add,sub,qmul,qaxis,qrot}from'../../math.js';import{height,hOf,near,crestX}from'./wave.js';import{GUNS as G4,CUT}from'./mega.js';
export const PIV=-90,BOW=371; // 縦揺れの支点 船首の先
const V=154,rx=a=>qaxis([1,0,0],a),ry=a=>qaxis([0,1,0],a),rz=a=>qaxis([0,0,1],a);
const TOP=.168,DIP=-.056,HOLD=172,FALL=145; // 頂の傾き 突っ込みの傾き 頂に居る道のり 落ちる道のり
// ばね1つ。速さw 粘りz。o[k]=値 o[k+'v']=勢い
const spr=(o,k,to,w,z,dt)=>{const v=k+'v',d=1+2*dt*z*w+dt*dt*w*w;o[v]=((o[v]||0)+dt*w*w*(to-(o[k]||0)))/d;o[k]=(o[k]||0)+o[v]*dt;return o[k]};
// 大波1つぶんの縦の傾き。b=不発弾の爆発で高く長く上がる分(0〜1)
export function heave(d,b=0){if(d>140)return 0;const D0=30,D1=-150-20*b,D2=D1-HOLD-165*b,D3=D2-FALL,top=TOP+.032*b;
 if(d>D0)return DIP*smooth(140,D0,d)**1.4;
 if(d>D1){const u=(D0-d)/(D0-D1);return DIP+(top-DIP)*(u*u*(3-2*u))**.92}
 if(d>D2){const u=(D1-d)/(D1-D2);return top-.014*u*u}
 if(d>D3){const u=(D2-d)/(D2-D3);return lerp(top-.014,0,.06*u+.94*u**2.1)}
 const t=(D3-d)/V,v0=(top-.014)*(.06+.94*2.1)*V/FALL;return-v0/3.3*Math.exp(-1.25*t)*Math.sin(3.3*t)*(1-smooth(3.2,4.6,t))}
// 小さい波: 船首がこつんと沈んで上がるだけ
const nod=d=>-.35*Math.exp(-(((d-25)/60)**2))+Math.exp(-(((d+85)/80)**2))-.45*Math.exp(-(((d+260)/90)**2));
const kk0=(X,k)=>X.kk??k;
export function sea(f,X,dt){const G=f.g_.G,A=f.AC,k=f.mode==='rail'?.45:1,x0=A[0]+X.off,bx=x0+BOW-30;let D=1e9,cur=null,small=0;const n0=near(bx,G);
 for(let n=n0-4;n<=n0+4;n++){if(n<0)continue;const h=hOf(n),d=crestX(n,A[2],G)-bx;if(h<38){if(Math.abs(d)<500)small+=nod(d)*h/16*.017;continue}if(d>-60&&d<D){D=d;X.bn=n}if(d<=140&&d>-1180&&(cur===null||d<cur))cur=d}
 X.bd=D;if(dt){if(cur!==null&&cur<=62&&X.wd>62&&X.wd<=140)X.cs={t:0,k:kk0(X,k)};if(X.cs&&(X.cs.t+=dt)>3.2)X.cs=null;if(X.sm&&(X.sm.t+=dt)>3)X.sm=null}X.wd=cur??1e9;X.bs=dt?damp(X.bs||0,X.bst||0,6,dt):X.bst||0;const kk=X.kk=dt?damp(X.kk??k,k,.8,dt):k,die=X.act==='die';
 // 縦の傾き
 let p=.006+(cur===null?0:heave(cur,X.bs))*kk+small*kk;if(die){X.dp0??=p;const t=X.t;p=lerp(X.dp0,.085,smooth(0,1.1,t))}
 if(dt)spr(X,'ex',0,5.2,.22,dt);const pt=p+(X.ex||0);X.pv=dt?(pt-X.pt)/dt:0;X.pt=pt;X.lf=sat(pt/.15);
 // 上下: 船体の下の水の高さの平均を、半秒ほど遅れて追う
 let m=0;for(const u of[-220,-80,60,200])m+=height(x0+u,A[2],G)/4;const yt=(m-14)*.44-1;if(dt)spr(X,'y',die?yt*.6+13*smooth(.1,1.2,X.t):yt,1.75,.34,dt);else X.y=yt;
 // 前後: 波に当たると押し戻され、落ちる時は波の背を滑って前へ出る。撃つ前は機関を吹かして詰める
 const d=cur??1e9,sx=(-15*smooth(95,10,d)*smooth(-170,-60,d)+26*smooth(-250,-350,d)*(1-smooth(-430,-620,d))*(d<-250?1:0)+(X.sv!=null?17*smooth(.1,1.1,X.sv):0))*kk;if(dt)spr(X,'sx',die?-6:sx,2.1,.5,dt);else X.sx=0;
 // 横揺れ: 左右の水の高さの差と、長いうねり。粘りが弱いので、叩かれると何度も揺れ戻る
 const sl=(height(x0+120,A[2]+48,G)-height(x0+120,A[2]-48,G))/96,T=X.T,rt=.024*Math.sin(T*.61)+.014*Math.sin(T*1.13+1)+sl*.22;if(dt)spr(X,'rl',rt,1.35,.17,dt);else X.rl=rt;
 // 船首を振る。波に押されると外へ逃げ、遅れて戻る
 const sd=X.sd||1,fight=X.act==='arm'||X.act==='core';if(dt)spr(X,'yw',die?X.yw:fight?sd*(.20+.035*smooth(-60,-200,d)*(1-smooth(-330,-480,d))-.03*smooth(80,-20,d)*smooth(-120,-20,d)):0,.95,.62,dt);
 // しなり: 船首側が、持ち上がる時は下へ、水を叩くと上へ反る。艦橋は船体から遅れて揺れる
 if(dt){spr(X,'fx',-.0065*sat(X.lf*1.2),9.5,.09,dt);spr(X,'ip',clamp(-.045*X.pv,-.02,.02),7.5,.16,dt);spr(X,'ir',clamp(-.10*(X.rlv||0),-.02,.02),6.2,.16,dt)}
 X.p=[x0+X.sx+230,30,A[2]];X.q=qmul(ry(X.yw||0),qmul(rz(X.pt),rx(X.rl)));X.o=[x0+X.sx+PIV,X.y,A[2]]}
// 揺れを足す。船首が水を叩いた時
export function slam(X,k){X.sm={t:0,k};X.slT=X.T;X.fxv=(X.fxv||0)+.10*k;X.rlv=(X.rlv||0)+.030*k*(X.sd||1);X.ipv=(X.ipv||0)-.10*k;X.sxv=(X.sxv||0)-9*k}
// 下から突き上げられた時・部品が壊れた時。r=横へ押される向き
export function jolt(X,k,r=0){X.exv=(X.exv||0)+.085*k;X.rlv=(X.rlv||0)+.045*k*r;X.fxv=(X.fxv||0)+.06*k;X.irv=(X.irv||0)-.08*k*r;X.hitT=X.T}
// 船首側だけに掛かる回転と置き場所(艦の座標)
export const bend=(X,a)=>{const w=X.fx||0;if(!w||a[0]<=CUT)return a;const x=a[0]-CUT;return[CUT+x-a[1]*w,a[1]+x*w,a[2]]};
// ---- 砲塔 ----
const wrap=a=>a-Math.round(a/6.2831853)*6.2831853,VT=[1.34,1.72,2.10];
export function guns(f,X,dt){const L=X.gn||=G4.map((a,i)=>({w:0,v:0,e:0,r:0,go:0,i}));if(!dt)return;const sv=X.sv,ready=sv!=null,P=f.p;
 for(const g of L){const i=g.i,e=X.tur?.[i],a=G4[i],dead=e&&e.hp<=0||X.act==='die'||X.act==='far';if(dead){g.v*=.94;g.w+=g.v*dt;continue}
  const q=[-X.q[0],-X.q[1],-X.q[2],X.q[3]],d=qrot(q,sub(P,onHull(X,a))),to=clamp(Math.atan2(-d[2],d[0]),-2.35,2.35),er=wrap(to-g.w);
  // 登場では、後ろの砲塔から順に目を覚まして自機へ向く
  const wake=X.act==='in'?f.mode==='ring'&&(X.rt_||0)>[5.6,4.4,1.5,.7][i]:true;let vm=0;
  if(ready&&sv<.52+i*.05)vm=2.4;else if(ready)vm=.10;else if(wake){if(Math.abs(er)>.085)g.go=1;if(Math.abs(er)<.012)g.go=0;vm=g.go?.55:0}
  const vt=clamp(er*7,-vm,vm),ac=(ready?16:2.6)*dt;g.v+=clamp(vt-g.v,-ac,ac);g.w+=g.v*dt;
  // 起こす→止まる→撃つ。撃ち終わると、少し置いてから寝かせる
  const up=ready&&sv>.50+i*.05?1:ready&&(X.vk||0)>0?1:X.T-(X.vt??-9)<.55?1:0;spr(g,'e',.105*up,up?13:4,up?.5:.9,dt);
  spr(g,'r',ready&&(X.vk||0)===0?1.7*smooth(.80,1.12,sv):0,ready&&!(X.vk>0)?12:10,.62,dt)}
 // 撃った反動が砲身から船体へ届く
 for(const h of X.rq||[])if((h.t-=dt)<=0){h.d=1;X.rlv+=h.r;X.sxv+=h.s;X.exv=(X.exv||0)+h.p;X.irv=(X.irv||0)-h.r*1.6;X.fxv=(X.fxv||0)+.02}if(X.rq?.length)X.rq=X.rq.filter(h=>!h.d)}
export function fired(X,alive){let r=0,s=0;for(const i of alive){const g=X.gn?.[i];if(!g)continue;(X.kq||=[]).push({i,t:i*.05});r+=Math.sin(g.w);s+=Math.cos(g.w)}(X.rq||=[]).push({t:.09,r:-.0135*r,s:-6.5*s,p:.0065*alive.length,d:0})}
export function kicks(X,dt){for(const h of X.kq||[])if((h.t-=dt)<=0){h.d=1;const g=X.gn[h.i];g.rv=(g.rv||0)+128;g.ev=(g.ev||0)+1.1;g.ft=X.T}if(X.kq?.length)X.kq=X.kq.filter(h=>!h.d)}
const onHull=(X,a)=>add(X.o,qrot(X.q,[a[0]-PIV,a[1],a[2]]));
// ---- 折れて沈む ----
// 折れる時刻: 最後の大波の頭が、折れる所の真下へ来た時
export function crackAt(f,X){const d=X.wd,t=d<1e8?(d+BOW-30-CUT)/V:9;return clamp(t,1.05,1.65)}
// 2つに分かれた体の、折れ目の場所(艦の座標からのずれ)と傾き。u=折れてからの秒
export function wreck(X,u){if(u<0){const g=smooth(-.75,0,u);return{f:{x:0,y:3*g,z:0,p:-.030*g,r:0,w:0},a:{x:0,y:3*g,z:0,p:.026*g,r:0,w:0},on:0}}
 const s=X.sd||1,A=sat(u/.95),fall=A*A*(1.25-.25*A),B=smooth(.95,3.05,u),up=B*B*(1.6-.6*B),C=Math.max(0,u-3.35),sway=.05*Math.exp(-Math.max(0,u-.95)*2.2)*Math.sin(Math.max(0,u-.95)*7);
 // 船首側: 支えを失って水へ落ちる → 折れ口から水が入り、船首が空へ立つ → 止まる → まっすぐ滑り落ちる
 const F={x:20*smooth(0,1.6,u)+14*up,y:3+7*Math.sin(3.14*sat(u/.9))-20*fall-62*up-(18*C+46*C*C),z:0,p:-.030-.255*fall+1.02*up+.05*smooth(3.0,3.9,u)+sway,r:-s*(.05*fall+.34*up),w:s*.10*up};
 // 船尾側: 折れ口が跳ね上がり、逆へ転びながら前のめりに沈む。船首側より遅い
 const a1=smooth(0,.7,u),b1=smooth(.8,4.0,u),c1=Math.max(0,u-2.9);
 const Z={x:-10*smooth(0,1.4,u)-14*b1,y:3+9*Math.sin(3.14*sat(u/1.3))-52*b1-(10*c1+17*c1*c1),z:0,p:.026+.07*a1*(1-b1)-.30*b1+sway*.5,r:s*(.03*a1+.40*smooth(.9,4.6,u)),w:-s*.05*b1};
 return{f:F,a:Z,on:1}}
// 折れ目を支点にした、片側の体の置き場所と向き(世界)。o=艦の座標の原点の場所 q=向き
export function half(X,h){const P=onHull(X,[CUT,0,0]),q=qmul(X.q,qmul(ry(h.w),qmul(rz(h.p),rx(h.r)))),c=[P[0]+h.x,P[1]+h.y,P[2]+h.z];return{o:sub(c,qrot(q,[CUT,0,0])),q}}
