// 水柱。砲弾が海に落ちた時の、立ち上がって崩れる水。共通の水柱は細い三角に見えるので、この面では水の板を積んで作る
// 芯=縦に裂けた水の板 / 冠=頭でちぎれて風に流れる水煙 / 根元=広がる泡。splash() で足し、splashes() が毎回描く
import{lerp,sat}from'../../math.js';
const L=[],hs=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};let n_=0;
// p=水面の位置 fl=水の流れ T=長さ秒 w=根元の半幅 h=高さ k=濃さ
export function splash(p,fl,T,w,h,k=1){if(L.length>90)L.shift();L.push({p:p.slice(),fl,T,w,h,k,sd:(n_=(n_+1)%997)+1,t0:null})}
export function splashes(cx){const{time,cam}=cx,X=cx.R.storm;for(let i=L.length-1;i>=0;i--){const c=L[i];if(c.t0===null)c.t0=time;const t=time-c.t0,a=t/c.T;if(a<0||a>=1){L.splice(i,1);continue}
  const x=c.p[0]+c.fl[0]*t,y=c.p[1],z=c.p[2]+c.fl[2]*t,D=Math.hypot(x-cam.p[0],y-cam.p[1],z-cam.p[2]),up=a<.40?1-(1-a/.40)**2.2:1-.42*((a-.40)/.60)**1.8,H=c.h*up,w=c.w*(.80+.75*a),f=sat((1-a)*1.7)*c.k*sat((D-14)/40),big=c.h>30,N=!big?2:D>620?2:4,lean=c.h*.20*a,sd=c.sd;
  // 芯: 下ほど太く濃い。頭へ行くほど細く裂ける
  for(let j=0;j<N;j++){const u=(j+.5)/N,q=hs(sd,j)-.5;X.spray(x-lean*u*u+q*w*.5,y-2+H*u*.90,z+(hs(sd,j+9)-.5)*w*.6,w*lerp(1.25,.62,u)*(1+.25*hs(sd,j+4)),H*(.62/N+.12),hs(sd,j+2),.92*f*lerp(1,.72,u),{soft:-5})}
  // 根元: 押しのけられて広がる泡
  for(let j=0;j<(big?2:1);j++)X.spray(x+(j?1:-1)*w*(.5+1.3*a),y+w*(.25+.35*up),z+(hs(sd,j+20)-.5)*w*2,w*(1.3+1.7*a),w*(.75+.5*a),hs(sd,j+30),.62*f*(1-a*.5),{soft:4,rot:.01+(hs(sd,j+5)-.5)*.5});
  // 冠: 頭でちぎれ、風に流れて薄れる。丸い綿の塊に見せないよう、裂けた水の板を傾けて散らす
  if(big)for(let j=0;j<(D>620?1:3);j++){const v=hs(sd,j+40),s=w*(.50+1.0*a)*(.8+.6*v);X.spray(x-lean-(6+14*v)*a*a*2,y+H*(.76+.20*v),z+(hs(sd,j+50)-.5)*w*(1.2+3.2*a),s*.95,s*1.5,hs(sd,j+60),.55*f*sat(a*5),{soft:-5,rot:.01+(v-.5)*1.1})}}}
