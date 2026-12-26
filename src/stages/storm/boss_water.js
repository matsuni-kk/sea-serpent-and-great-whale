// 巨大空母のまわりの水と、折れた時の火と煙。水は「船体の左右から外へ投げ出され、重さで落ちる」筋を並べて板に見せる。船首の前と真ん中には置かない(艦の形を隠さない)
//  船首が波へ入った時=割れた水が左右の板になる+甲板を水が走り、縁から落ちる / 船首が水を叩いた時=左右へ開くV字の壁
import{add,sub,mul,mad,norm,sat,lerp,smooth,qrot}from'../../math.js';import{height}from'./wave.js';import{CUT,H,edge}from'./mega.js';
const R_=Math.random,hs=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)},GR=44,SM=[.055,.055,.06],BOW=371;
const wl=x=>lerp(5,44,Math.pow(sat((BOW-x)/120),.7)); // 水面での船体の半幅
// 飛んでいく向きへ伸びた水の筋。n=伸びた筋(1)か、丸い泡(0)
const streak=(S,C,p,v,hx,hy,fr,al,soft=-5)=>{const a=v[0]*C.r[0]+v[1]*C.r[1]+v[2]*C.r[2],b=v[0]*C.u[0]+v[1]*C.u[1]+v[2]*C.u[2],l=Math.hypot(a,b)/(Math.hypot(...v)||1);S.spray(p[0],p[1],p[2],hx,lerp(hx,hy,l),fr,al,{soft,rot:Math.atan2(-a,b)||.001})};
const axes=cam=>({r:qrot(cam.q,[1,0,0]),u:qrot(cam.q,[0,1,0])});
export function sheets(X,cx,lf,U,G){const S=cx.R.storm,C=axes(cx.cam),cs=X.cs,sm=X.sm,side=s=>qrot(X.q,[0,0,s]),fw=qrot(X.q,[1,0,0]),fl=-U*.12;
 const out={'1':side(1),'-1':side(-1)};
 if(cs){const k=.45+.55*cs.k;for(let i=0;i<112;i++){const s=i&1?1:-1,h=hs(i,3),g=hs(i,5),t0=.86*((i>>1)+hs(i,1))/56,a=cs.t-t0,L=1.25+.55*g;if(a<=0||a>=L)continue;const x=BOW-4-46*t0,q=lf([x,0,s*wl(x)]),y0=height(q[0],q[2],G)-3,o=out[s],ou=(30+34*h)*k,up=(38+36*g)*k,v=[o[0]*ou+fw[0]*8+fl,up-GR*a,o[2]*ou+fw[2]*8],p=[q[0]+v[0]*a,y0+up*a-GR*.5*a*a,q[2]+v[2]*a],f=Math.min(1,a*9)*Math.pow(1-a/L,.7);streak(S,C,p,v,(3+6*a)*(.6+.8*h),13+17*a,hs(i,7),(.30+.34*g)*f*k)}
  // 根元で盛り上がる泡
  for(let i=0;i<20;i++){const s=i&1?1:-1,a=(cs.t*1.4+hs(i,11))%1,e=smooth(0,.12,cs.t)*(1-smooth(.8,1.5,cs.t));if(e<.02)break;const x=BOW-6-52*Math.min(.9,cs.t)*hs(i,12),q=lf([x,0,s*(wl(x)+4+24*a)]),z=6+11*a;S.spray(q[0]+fl*a,height(q[0],q[2],G)+z*.2,q[2],z*1.5,z*.6,hs(i,13),.55*e*(1-a)*Math.min(1,a*7),{soft:7,rot:s*.3})}
  // 甲板へ乗った水。船首から後ろへ走り、左右の縁からこぼれる
  const w=cs.t-.42;if(w>0&&w<2.4&&cs.k>.6)for(let i=0;i<54;i++){const x=BOW-14-112*w+hs(i,21)*Math.min(90,20+110*w)-20;if(x>BOW-12||x<CUT||i%3===0&&x>186&&x<314)continue;const e=edge(x),f=(1-w/2.4)*Math.min(1,w*6);if(i%3){const z=(hs(i,22)*2-1)*e*.9,p=lf([x,H+1.6,z]);S.spray(p[0],p[1],p[2],8+6*hs(i,23),2.2+1.6*hs(i,24),hs(i,25),.75*f,{soft:2,rot:.05*(hs(i,26)-.5)})}else{const s=i%2?1:-1,a=(w*1.1+hs(i,27))%1,p=lf([x,H-2,s*(e+2+7*a)]);S.spray(p[0]+fl*a*.5,p[1]-GR*.62*a*a-3*a,p[2],3+3*a,7+13*a,hs(i,28),.7*f*(1-a)*Math.min(1,a*8),{soft:-4,rot:s*.04})}}}
 if(sm){const k=.4+.6*sm.k;for(let i=0;i<150;i++){const s=i&1?1:-1,h=hs(i,31),g=hs(i,32),u=((i>>1)+hs(i,33))/75,x=lerp(BOW-6,170,u),a=sm.t-.22*u-.05*g,L=1.5+.7*g;if(a<=0||a>=L)continue;const q=lf([x,0,s*wl(x)]),y0=height(q[0],q[2],G)-3,o=out[s],m=1-.45*u,ou=(48+62*h)*k*m,up=(82-46*h+14*g)*k*m,fo=34*(1-u)*k,v=[o[0]*ou+fw[0]*fo+fl,up-GR*a,o[2]*ou+fw[2]*fo],p=[q[0]+v[0]*a,y0+up*a-GR*.5*a*a,q[2]+v[2]*a],f=Math.min(1,a*10)*Math.pow(1-a/L,.75);streak(S,C,p,v,(4+8*a)*(.6+.8*h),17+21*a,hs(i,34),(.34+.34*g)*f*k)}
  for(let i=0;i<30;i++){const s=i&1?1:-1,a=sat((sm.t-.1*hs(i,41))/1.7);if(a<=0||a>=1)continue;const x=lerp(BOW,190,hs(i,42)),q=lf([x,0,s*(wl(x)+6+78*Math.pow(a,.6)*(.6+.6*hs(i,43)))]),z=9+17*a;S.spray(q[0]+fl*a,height(q[0],q[2],G)+z*.3,q[2],z*1.6,z*.8,hs(i,44),.8*k*(1-a)*Math.min(1,a*9),{soft:8,rot:s*.2})}}}
// 舷の炉(x=205〜294)の前へは、水を落とさない
// 折れてから沈むまで。火と煙は体の向こう側と外側、水は体が水面を切る所の左右
export function wreckFx(cx,{b,ut,lf,qa,Ao,P,G,U,wet,ti}){const{fx,cam,time}=cx,S=cx.R.storm,C=axes(cam),aw=norm([P[0]-cam.p[0],0,P[2]-cam.p[2]]),la=a=>lf(a,qa,Ao);
 if(!b){for(let i=0;i<2;i++){const s=R_()<.5?-1:1,x=lerp(330,CUT-60,R_()),p=x<CUT?la([x,10+R_()*40,s*(edge(x)+2)]):lf([x,10+R_()*40,s*(edge(x)+2)]);if(wet(p))continue;fx.p(2,add(p,mul(aw,26)),[-U*.5,13+R_()*8,s*6],2+R_()*1.2,7+R_()*6,2.8,SM,.55);if(R_()<.6)fx.p(1,p,[-U*.25,14,s*5],.4+R_()*.2,2.5+R_()*3,1.3,[1,1,1],1)}return}
 const F=[CUT+3,0],A=[CUT-3,0],life=1-smooth(2.6,4.6,ut);
 // 折れ口の中で燃える火。断面の縁に沿わせる
 for(const[at,x]of[[lf,F[0]],[la,A[0]]])for(let i=0;i<2;i++){if(R_()>life)continue;const p=at([x,-20+R_()*78,(R_()*2-1)*46]);if(!wet(p))fx.p(1,p,[-U*.1,12+R_()*8,(R_()-.5)*10],.5+R_()*.3,6+R_()*5,1.3,[1,1,1],1)}
 // 煙は、体の向こう側から立つ
 for(let i=0;i<2;i++)if(R_()<life){const p=add(mad(P,aw,64+R_()*40),[(R_()-.5)*90,10+R_()*20,(R_()-.5)*90]);fx.p(2,p,[-U*.45,20+R_()*12,3],2.4+R_()*1.4,14+R_()*10,3.4,SM,.6)}
 if(life>.02)fx.beamLight(add(P,[0,24,0]),[(40000+9000*Math.sin(time*23))*life,13000*life,2600*life],260);
 // 体が水面を切る所を探して、そこから左右へ水を上げる
 for(const[at,x0,x1,sp]of[[lf,CUT,BOW,0],[la,CUT,-350,9]]){let xw=null,pv=null;for(let i=0;i<=14;i++){const x=lerp(x0,x1,i/14),c=at([x,0,0]),d=c[1]-height(c[0],c[2],G);if(pv!==null&&pv<=0&&d>0){xw=x;break}pv=d}
  const x=xw??x0,e=smooth(.25,.8,ut)*(xw===null&&ut>3?1-smooth(3.6,4.4,ut):1)*(1-smooth(5.2,6,ut));if(e<.02)continue;
  for(let i=0;i<34;i++){const s=i&1?1:-1,a=(time*(.62+.2*hs(i,51+sp))+hs(i,52+sp))%1,q=at([x+(hs(i,53)-.5)*56,0,s*wl(Math.min(x,300))]),o=norm([q[0]-P[0]*0-at([x,0,0])[0],0,q[2]-at([x,0,0])[2]]),t=a*1.5,ou=26+34*hs(i,54),up=30+34*hs(i,55),v=[o[0]*ou+(hs(i,56)-.5)*22-U*.2,up-GR*t,o[2]*ou],p=[q[0]+v[0]*t,height(q[0],q[2],G)-2+up*t-GR*.5*t*t,q[2]+v[2]*t];streak(S,C,p,v,8+12*a,14+18*a,hs(i,57),.85*e*(1-a)*Math.min(1,a*8))}
  for(let i=0;i<14;i++){const a=(time*.8+hs(i,61+sp))%1,w=i*2.4,r=34+52*a,c=at([x,0,0]),X_=c[0]+Math.cos(w)*r-U*.2*a,Z_=c[2]+Math.sin(w)*r,z=9+15*a;S.spray(X_,height(X_,Z_,G)+z*.3,Z_,z*1.6,z*.75,hs(i,62),.75*e*(1-a)*Math.min(1,a*7),{soft:9,rot:.1*(hs(i,63)-.5)})}}}
