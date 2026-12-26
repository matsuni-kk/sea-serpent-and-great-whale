// 宇宙の面の絵・音・文言
import{SUN,slot,course,rocks,WR,SEC,RIB}from'./plan.js';import{wreckArt}from'./wreckart.js';import{flagDraw,flagReset,flagGun}from'./flag_big.js';import{shader,zoneU,sunCol,packU}from'./wgsl.js';import{Rocks}from'./rocks.js';import{build}from'./ships.js';import{scene}from'./scene.js';import{sunAt}from'./world.js';import{looks,SIZE as MSZ}from'./mobs_look.js';
import{at,place}from'../track.js';import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,qrot,qmul,qaxis,qlook,qnorm}from'../../math.js';
const sunc=[27,24.2,20.4],R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],AMB=[1,.46,.10],HOT=[1,.42,.12],GOLD=[1,.74,.36];
let WS=[],RG=null,Q=new Map(),pv=new Map(),nx=new Map(),SCN=null,DB=[],hot=new Map(),gl=0;
class Gpu extends Rocks{constructor(R){super(R);RG=this}}
// まとめて置く。idがあれば前のコマの場所も渡す。t=[明るさ, 種, 灯り, 焼け]
const put=(m,p,q,s,t,id)=>{const o=id!==undefined?pv.get(id):null;(Q.get(m)||Q.set(m,[]).get(m)).push([p,q,s,o?.[0]||p,o?.[1]||q,o?.[2]||s,t]);if(id!==undefined)nx.set(id,[p,q,s])};
const tn=(e,g=0,h=0)=>[1+(e.flash||0)*2.2,(e.id*.377)%1,g,h];
const flame=(fx,p,d,v,dt,w,k,id)=>{if(dt>0){fx.p(8,p,v,.022,1.5*w,0,[1,.72,.42],16*k);fx.p(8,mad(p,d,1.3*w),v,.028,3.4*w,0,HOT,3.2*k)}fx.trail(id,p,1,12,{w:.55*w,g:-.3*w,c:HOT,k:21,al:4.2*k,L:.16})};
const ring=(fx,c,u,v,r,w,col,al,n=36)=>{const P=[];for(let i=0;i<=n;i++){const a=i/n*6.2832;P.push(add(add(c,mul(u,Math.cos(a)*r)),mul(v,Math.sin(a)*r)))}fx.strip(P,()=>w,col,()=>al,21,.3)};
// 流星群の空: 本物(線が先に出る)と見間違えないよう、1.4km以上先だけを、細い尾で斜めに流す
const shower=(f,fx,time)=>{const s=f.s,k=smooth(11300,11900,s)*(1-smooth(14900,15700,s));if(k<=0)return;const D=norm(add(add(mul(SUN,.55),mul(f.f,.35)),[.1,.62,0])),h=(i,j)=>{const x=Math.sin(i*91.7+j*47.3)*43758.5453;return x-Math.floor(x)};for(let i=0;i<13;i++){const T=2.6+3.4*h(i,1),n=Math.floor(time/T+h(i,2)),u=time/T+h(i,2)-n,j=i+n*13,z=1500+2600*h(j,3),x=(h(j,4)-.5)*z*2.0,y=z*(.05+.62*h(j,5)),c=add(add(mad(f.p,f.f,z),mul(f.rt,x)),[0,y,0]),L=z*(.05+.10*h(j,6)),hd=mad(c,D,-(u*1.5-.6)*z*.9),a=k*Math.sin(Math.PI*u)*(.35+.65*h(j,7));fx.strip([hd,mad(hd,D,L*.12),mad(hd,D,L*.45),mad(hd,D,L)],()=>z*.0011,HOT,q=>[7,3.2,1.1,0][q]*a,21,.35)}};
// 影の壁: 影の輪郭(格子の値が .5 を横切る所)を恒星の向きへ伸ばし、日なた側だけを光の幕にする。幕に囲まれた暗い所が影
const NX=22,NY=14,GV=new Float32Array((NX+1)*(NY+1));
const curtain=(f,fx,s,al,t)=>{const L=f.lim(s),X=i=>lerp(-L[0]-12,L[1]+12,i/NX),Y=j=>lerp(-L[2]-9,L[3]+9,j/NY),P=(i,j)=>f.P(s,X(i),Y(j)),G=(i,j)=>GV[clamp(j,0,NY)*(NX+1)+clamp(i,0,NX)];for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++)GV[j*(NX+1)+i]=sunAt(f,P(i,j))-.5;
 for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){if(G(i,j)<=0||!(G(i-1,j)<0||G(i+1,j)<0||G(i,j-1)<0||G(i,j+1)<0))continue;let x=i,y=j;for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]]){const v=G(i+a,j+b);if(v<0){const k=G(i,j)/(G(i,j)-v)*.8;x+=a*k*.5;y+=b*k*.5}}
  const c=P(clamp(x,0,NX),clamp(y,0,NY)),w=al*(.7+.3*Math.sin(t*3+i*1.7+j*2.3));fx.strip([mad(c,SUN,-60),mad(c,SUN,20),mad(c,SUN,140),mad(c,SUN,320)],()=>5.2,GOLD,k=>[0,.34,.30,0][k]*w,21,.1);fx.strip([mad(c,SUN,-60),mad(c,SUN,20),mad(c,SUN,140),mad(c,SUN,320)],()=>.16,GOLD,k=>[0,2.6,1.8,0][k]*w,21,.4)}};
// 岩の破片を散らす
const shards=(p,n,r,v0,sp,s0,s1,heat)=>{for(let i=0;i<n&&DB.length<150;i++){const d=norm(sph()),k=Math.pow(R_(),1.7);DB.push({id:'d'+(gl++),p:mad(p,d,r*(.2+.8*R_())),v:add(v0,mul(d,sp*(.35+R_())*(1.25-k*.7))),q:qnorm([S(),S(),S(),S()]),ax:norm(sph()),w:(1.6+3*R_())*(1.2-k),s:lerp(s0,s1,k),k:R_()*8|0,h:heat*(.6+.4*R_()),t:0,L:3.2+R_()*2.4})}};
const plates=(fx,p,v,n,s,sp=70)=>{for(let i=0;i<n&&fx.deb.length<400;i++){const d=norm(sph()),q0=qnorm([S(),S(),S(),S()]),a=mad(p,d,2+R_()*4*s);fx.deb.push({p:a,pp:a,q:q0,pq:q0,v:add(v,mul(d,sp*(.3+R_()))),w:mul(sph(),7),s:s*(.5+R_()*.9),mesh:'s_bit'+(R_()*3|0),t:0,L:1.8+R_()*1.4,tint:1,hot:i%3?0:.7})}};
// 沈んだ艦: 塊のうち、前にある物だけを置く。中では灯りがまばらに点き、板と破片が壁ぎわを漂う
const wreckDraw=(f,fx,m,time,dt,cam)=>{const s=f.s;if(s<WR[0]-9000||s>WR[1]+700)return;for(const w of WS){const o=w.k.startsWith('w_o');if(w.s-s<(o?-120:w.k==='w_m0'?-60:-110)&&w.k!=='w_tw'||w.k==='w_tw'&&s>WR[0]+60||dist(w.p,cam.p)>w.far)continue;const n=w.k.charCodeAt(w.k.length-1),fl=Math.sin(time*31+n)+Math.sin(time*13.7+n*2.1)>1.35?.25:1;put(w.k,w.p,[0,0,0,1],1,[1,.3,(.55+.25*Math.sin(time*2.6+n))*fl,0])}
 if(s<WR[0]-500||s>WR[1]+60||f.mode!=='rail')return;
 // 漂う板。番号ごとに場所が決まっているので、通り過ぎても入れ替わらない
 const i0=Math.max(0,Math.floor((s-30-WR[0])/14)),i1=Math.min(((WR[1]-WR[0])/14)|0,i0+34);for(let i=i0;i<i1;i++){const h=k=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)},S=WR[0]+i*14+8*h(1),[w,c]=SEC(S),a=h(2)*6.2832,r=.80+.13*h(3),p=place(m,S,Math.cos(a)*w*r+2*Math.sin(time*.3+i),Math.sin(a)*c*r+1.5*Math.sin(time*.23+i*2)),z=.7+1.9*h(4)*h(4);put('s_bit'+(i%3),p,qmul(qaxis(norm([h(5)-.5,h(6)-.5,.3]),time*(.2+.5*h(7))+i),[0,0,0,1]),z,[1,h(8),0,0],'wb'+i)}
 // 炉の継ぎ目の熱。前から後ろへ脈が流れる
 if(dt>0)for(let k=0;k<3;k++){const S=Math.ceil((s+20)/60)*60+k*60;const u=(S-WR[0])/(WR[1]-WR[0]);if(u<.02||u>.98)continue;const hot=u>.36&&u<.67,q=place(m,S,(k%2?-1:1)*SEC(S)[0]*.55,hot?-6:SEC(S)[1]*.5);fx.light(q,mul(hot?[1,.42,.12]:[1,.62,.34],(hot?5200:2600)*(.75+.25*Math.sin(time*5-S*.03))),hot?95:80,.02)}};
// 回る街: 1周100秒で回る。窓明かりが内側の街を照らす
const habDraw=(fx,time,dt,cam)=>{const H=SCN.HAB,D=dist(H.c,cam.p);if(D>5200||dot(sub(H.c,cam.p),qrot(cam.q,[0,0,-1]))<-420)return;const a0=time*.0628;for(let i=0;i<24;i++)put('s_hab'+H.k[i],H.c,qmul(H.q,qaxis([0,0,1],i/24*6.28318+a0)),1,[1,.1+i*.037,.6+.3*Math.sin(time*2+i),0],'hb'+i);if(dt>0&&D<1600)for(let i=0;i<8;i++){const a=i/8*6.28318+a0;fx.light(add(H.c,qrot(H.q,[Math.sin(a)*218,Math.cos(a)*218,0])),[15000,8600,4200],105,.02)}};
const EX=[.52,.55,.76,.62,.60];
const SIZE={...MSZ,drone:1,lance:1.7,barge:7,husk:1.3,wgun:1.2};
// 道中だけの敵3種(動き mobs.js・絵と音 mobs_look.js)。立体は big: に登録すると切り替わる
const MOB=looks({put,tn,flame,plates,shards,sunAt,rock:(...a)=>RG.put(...a)});
export default{id:'space',big:{flagship:{det:.3,col:0,sw:[330,800]},space_sail:{max:16,tex:'space_foes',det:.2,col:0,sw:[70,190]},space_guard:{max:6,tex:'space_foes',det:.2,col:0,sw:[90,240]},space_mimic:{max:6,tex:'space_foes',det:.2,col:0,sw:[90,240]}},title:'宇宙　流星と旗艦',win:'旗艦を撃沈',sun:SUN,sune:22,sunc,cs:[70,300,1300],dust:[.30,.29,.28],grav:0,indoor:()=>false,canyon:()=>false,/* 区域ごとの露出。暗い塊を黒く残し、奥の星雲ともやだけが中間の明るさになる所 */expo:cx=>{const u=zoneU(cx?.f?.s||0),i=Math.min(EX.length-2,Math.floor(u));const s=cx?.f?.s||0;return lerp(EX[i],EX[i+1],u-i)*(1+.32*smooth(6900,7400,s)*(1-smooth(8300,8800,s))+.30*smooth(17600,18100,s)*(1-smooth(18700,19300,s)))/* 月の割れ目の中と、惑星の夜側だけが見える所は上げる */},grade:()=>[1.33,.2,.4,1],shader,gpu:Gpu,
 // 共通のビームは、低い所を通ると海面の水柱と泡(粒の種類 10・11 と、水色の飛沫 4)を立てる。宇宙に海は無いので、この面では粒を作る所で捨てる
 init(cx){const fx=cx.fx,p=fx.p;fx.p=function(k,a,v,L,r,g,c,...o){if(k===10||k===11||k===4&&c&&c[0]===.72&&c[2]===1)return;return p.call(this,k,a,v,L,r,g,c,...o)}},
 why:{フレア:'恒星のフレアは回避では防げない。岩の影に入る',体:'飛び込んでくる物は、狙いを決めた瞬間に横へ離れる。流星は線から離れる',機雷:'影には機雷と待ち伏せがいる。先に撃つ',壁:'抜けられる所は、板のすき間から光が差している'},
 marks:(f,win)=>[{n:'流星群',s:11750,done:f.s>14200||win,on:f.s>11500&&f.s<14200},{n:'沈んだ艦',s:16200,done:f.s>17850||win,on:f.s>15900&&f.s<17850},{n:'旗艦',s:21000,done:win,on:!!f.X}],
 // 要る場面でだけ、1行
 hint(f){const g=f.g_;if(!g||f.phase!=='play'||f.X&&f.X.act!=='shade')return null;const F=g.fl,n=F.n;if(F.st==='warn')return n===1?[null,'恒星が荒れる　岩の影なら焼かれない',-1]:n<4&&g.L>.5?[null,'フレアが来る　影へ',-1]:null;if(F.st==='burn')return g.L>.5&&n<5?[null,'影へ',-1]:null;if(F.st==='after'&&n<3&&F.t<4.5)return g.L<.5?[null,'灼けた光が残るうちに日なたへ',-1]:f.bg<.95?[null,'灼けた光　ビームが3倍速く溜まる',2]:null;return null},
 meshes:async()=>{const O=build();await 0;WS=await wreckArt(O);return O},
 units:{...MOB.units,
  drone(e,cx){const f=cx.f,g=f.g_,q=qlook(e.f,e.roll),br=1+.05*Math.sin(cx.time*4+e.ph);put('s_drone',e.p,q,.98,tn(e,g.fl.st==='warn'?.4+.6*Math.sin(cx.time*30+e.ph):.15*br,0),e.id);for(const x of[-1,1])if(cx.dt>0)cx.fx.p(8,add(e.p,qrot(q,[x*1,.1,5])),e.v||Z,.022,1.7,0,[1,.62,.30],12);cx.fx.trail('dr'+e.id,mad(e.p,e.f,-5),1,12,{w:.5,g:-.2,c:HOT,k:21,al:2.6,L:.17})},
  lance(e,cx){const q=qlook(e.f,e.roll);put('s_lance',e.p,q,1.12,tn(e,.3,0),e.id);for(const x of[-1,1])flame(cx.fx,add(e.p,qrot(q,[x*1.06,0,11.2])),mul(e.f,-1),e.v||Z,cx.dt,1.35,1,'ln'+e.id+x)},
  barge(e,cx){const f=cx.f,fx=cx.fx,q=qlook(e.f,e.roll*.6),h=1-e.hp/e.max;put('s_barge',e.p,q,1,tn(e,.25+.25*Math.sin(cx.time*2),h>.5?(h-.5)*.5:0),e.id);for(const[x,y]of[[3.1,1.9],[-3.1,1.9],[3.1,-2.1],[-3.1,-2.1]])flame(fx,add(e.p,qrot(q,[x,y,31])),mul(e.f,-1),e.v||Z,cx.dt,3.2,.8,'bg'+e.id+x+y);
   if(cx.dt>0){const o=qrot(q,[S()*9,S()*7,S()*26]);if(R_()<h*.6)fx.p(1,add(e.p,o),mul(e.v||Z,.8),.5+R_()*.4,2+R_()*3,1.6,[.10,.09,.09],.8);if(R_()<h*.5)fx.sparks(add(e.p,o),2,norm(o),50,HOT,40)}},
  husk(e,cx){const f=cx.f,q=qlook(e.wk?norm(sub(f.p,e.p)):norm([Math.sin(e.j),.2,Math.cos(e.j)]),e.j),o=e.op||0;put('s_core',e.p,q,1.15,tn(e,o*.9,0),e.id);for(let i=0;i<4;i++){const a=qmul(q,qaxis([0,0,1],i*1.5708+.35*o)),b=qmul(a,qaxis([1,0,0],.92*o)),h=[0,2.6*1.15,4.4*1.15];put('s_shell',add(e.p,sub(qrot(a,h),qrot(b,h))),b,1.15,tn(e,0,0),e.id+.1+i*.2)}if(o>.4&&cx.dt>0)cx.fx.p(8,add(e.p,qrot(q,[0,0,-4])),Z,.022,3+3*o,0,AMB,3*o)},
  wgun(e,cx){const f=cx.f,q=qlook(norm(sub(f.p,e.p)),0);put('s_core',e.p,q,1.2,tn(e,(e.op||0),0),e.id)},
  slab(e,cx){put('s_bit'+(e.id%3),e.p,qnorm([Math.sin(e.j),.3,Math.cos(e.j),1]),[7,7,9],tn(e),e.id)},
  // 流星: 先に線、あとから灼けた岩
  meteor(e,cx){const fx=cx.fx,u=sat(e.t/1.1),D=e.D;if(e.hid){const a=mad(e.to,D,420),b=mad(e.to,D,-70);fx.strip([a,mad(e.to,D,120),b],()=>.35+.5*u,HOT,i=>(i===0?.0:1)*(1+3.2*u*(.7+.3*Math.sin(cx.time*40))),21,.3);ring(fx,e.to,cx.f.rt,cx.f.up,lerp(26,9,u),.35,HOT,1+2.6*u);return}
   const q=qaxis(norm([Math.sin(e.j),.4,Math.cos(e.j)]),e.j+e.t*1.7);RG.put('m'+e.id,e.p,q,7.2*(e.sz||1),e.id%8,.4,.62+(e.flash||0));if(cx.dt>0){for(let i=0;i<2;i++)fx.p(20,add(e.p,mul(sph(),6)),add(mul(D,60),mul(sph(),20)),.5+R_()*.6,.09,0,[1,1,1],50);fx.p(8,e.p,Z,.03,15,0,HOT,1.1)}fx.trail('mt'+e.id,e.p,1,26,{w:4.2,g:-3.2,c:HOT,k:21,al:3.2,L:.34})}},
 draw(cx){const{f,fx,C,R,time,dt,cam}=cx,g=f.g_;if(!g)return;const F=g.fl,wn=F.st==='warn'?smooth(0,3,F.t):F.st==='burn'?1-smooth(0,.4,F.t):0,bn=F.st==='burn'?smooth(0,.25,F.t)*(1-smooth(3.1,3.5,F.t)):0,af=F.st==='after'?1-smooth(4.5,6,F.t):F.st==='burn'?1:0;
  const l=C.lines[2],W=(i,v)=>{const k=slot(i);l.x[k]=v[0];l.y[k]=v[1];l.z[k]=v[2]};if(g.T)for(let h=0;h<2;h++)for(let j=0;j<3;j++)W(h*3+j,g.T[h][j]);W(6,[bn,af,g.off]);const zu=zoneU(f.s),sk=sunCol(zu);W(7,[packU(zu,g.T),wn,g.L]);for(let i=0;i<3;i++)sunc[i]=sk[i]*(1+1.5*bn+.25*wn+.22*af);RG.off=g.off;
  // 敵弾の実体。遠くでも小さくなりすぎないようにする
  for(const b of f.B)if(b.hp>0){const d=norm(sub(cam.p,b.p)),D=dist(b.p,cam.p),z=clamp(D/180,.32,2.3)*sat(b.t*7);put('s_bolt',mad(b.p,d,Math.min(3.6*z,D*.3)),qlook(d,0),z,[1,9,0,0],'bl'+b.id)}
  // 置き物
  SCN||=scene();for(const o of SCN.L)if(dist(o.p,cam.p)<o.far*1)put(o.k,o.p,o.q,o.s,[1,.3,.1+.5*(.5+.5*Math.sin(time*2.2+o.p[0]*.01)),0]);
  habDraw(fx,time,dt,cam);shower(f,fx,time);wreckDraw(f,fx,C.main,time,dt,cam);if(!g.sh||g.sh.t<.05)flagReset();flagDraw(f,cx,put);
  SCN.TUG.forEach(([s,a,v,sp,z],i)=>{const S0=s+sp*(time%600)*.35,h=at(SCN.m,S0),p=place(SCN.m,S0,a,v+4*Math.sin(time*.3+i));if(dist(p,cam.p)>3600)return;const d=norm([h.hx,.03*Math.sin(time*.4+i),h.hz]),q=qlook(d,.05*Math.sin(time*.27+i*2));put('s_tug',p,q,z,[1,i*.21,.4,0],'tug'+i);for(const x of[-4,0,4])if(dt>0)fx.p(8,add(p,mul(qrot(q,[x,0,54]),z)),Z,.022,4.4*z,0,[.72,.86,1],7)});
  if(dt>0)for(const p of SCN.pods){if(dist(p.c,cam.p)>1500)continue;const a=p.a+time*p.w,q=add(p.c,add(mul(p.u,Math.cos(a)*p.R),mul(p.v,Math.sin(a)*p.R*.6)));fx.p(8,q,Z,.022,1.5,0,[1,.86,.66],Math.sin(time*5+p.a*9)>.2?12:4)}
  // 光の粒: 日なただけを流れる。粒の無い所が影
  if(dt>0&&f.phase!=='over'){const rush=wn*.5+bn,k=1+7*rush+2*af,n=Math.min(26,k*dt*60*.9*(.5+R_()));for(let i=0;i<n;i++){const z=lerp(30,430,Math.pow(R_(),.8)),a=R_()*6.283,r=(12+118*Math.sqrt(R_())),p=add(mad(cam.p,f.f,z),add(mul(f.rt,Math.cos(a)*r*1.25),mul(f.up,Math.sin(a)*r*.8)));if(sunAt(f,p)<.5)continue;const v=add(mul(SUN,-(20+620*bn+130*wn)),mul(sph(),6+20*rush));fx.p(0,p,v,.45+.35*R_(),.05+.05*bn+R_()*.03,0,bn>.1||af>.1?GOLD:[1,.86,.70],(2.2+18*bn+6*wn+7*af)*(.4+R_()))}
   // 灼けた光: 日なたにいる間、金の粒が機体へ吸い込まれる
   if(af>.2&&F.st==='after'&&g.L>.5&&f.phase==='play')for(let i=0;i<3;i++){const d=norm(sph()),p=mad(f.p,d,16+R_()*10);fx.p(0,p,add(mul(f.f,f.vs||0),mul(d,-62)),.24,.07,0,GOLD,26*af)}
   // 焼かれている: 翼の縁から火の粉
   if(bn>.2&&g.lit>.5)for(let i=0;i<4;i++)fx.p(20,add(f.p,mul(sph(),5)),add(mul(f.f,f.vs*.7),mul(SUN,-60)),.35+R_()*.4,.08,0,[1,1,1],50)}
  // 影の壁: 予兆と焼射の間だけ。判定と同じ sunAt を読む
  const ek=Math.max(smooth(.15,.8,F.st==='warn'?F.t:0),F.st==='burn'?1-smooth(2.9,3.4,F.t):0);if(ek>0&&f.mode==='rail'&&f.phase==='play')for(const[dz,al]of[[70,1],[210,.7]])curtain(f,fx,f.s+dz,al*ek*(1+.8*bn),time);
  // 割れる岩と破片
  hot.clear();const Rk=rocks(C);for(const o of g.rk)if(o.ck!==undefined&&!(g.off>>o.id&1)){const i=Rk.findIndex(q=>q.id===o.id);RG.hot.set(i,sat(o.ck/1.3)*.9);if(dt>0&&R_()<.8){const d=norm(sph());fx.p(20,mad(o.p,d,o.R*.8),mul(d,30+R_()*50),.6+R_()*.7,.12,0,[1,1,1],50)}}
  for(const d of DB){d.t+=dt;d.p=mad(d.p,d.v,dt);d.v=mul(d.v,Math.exp(-.12*dt));RG.put(d.id,d.p,qmul(qaxis(d.ax,d.w*d.t),d.q),d.s*smooth(d.L,d.L-.8,d.t),d.k,.35,d.h*Math.exp(-d.t*1.1))}DB=DB.filter(d=>d.t<d.L);
  for(const[m,A]of Q)if(R.m[m])R.batch(m,()=>{for(const a of A)R.inst(...a)});Q=new Map();pv=nx;nx=new Map()},
 ev(e,cx){MOB.ev(e,cx);const{f,fx,gd,cam}=cx,sc=gd.sc,sh=v=>cam.sh=Math.max(cam.sh||0,sc.shake(v)),vf=mul(f.f,(f.vs||0)*.8);switch(e.t){
  case'kill':{const z=SIZE[e.k];if(!z||e.bo)break;const v=mul(e.v||Z,.5),pl=()=>plates(fx,e.p,v,e.k==='barge'?46:e.k==='lance'?9:6,z*.8,e.k==='barge'?90:75);e.hd?fx.X.at(e.hd,pl):pl();if(e.k==='barge'){for(let i=0;i<8;i++)fx.X.at(.05+i*.09,()=>fx.X.boom(add(mad(e.p,v,.05+i*.09),[S()*16,S()*10,S()*28]),.6+R_()*.6,v,{air:1,few:1}));fx.X.boom(e.p,1.7,v,{air:1});sh(.9)}break}
  case'flare':if(e.k==='burn'){sh(.55);gd.fl=Math.max(gd.fl,.10)}break;
  case'sear':fx.sparks(e.p,34,mul(SUN,-1),90,[1,.62,.25],70);sh(.6);break;
  case'rockhit':fx.X.boom(mad(e.p,norm(sub(f.p,e.p)),e.R*.7),1.1,Z,{air:1});sh(.4);break;
  case'rockbreak':{shards(e.p,46,e.R*.8,Z,34,1.6,e.R*.34,.9);for(let i=0;i<6;i++)fx.X.at(i*.07,()=>fx.X.boom(add(e.p,mul(sph(),e.R*.6)),1+R_()*.8,Z,{air:1}));fx.dust(e.p,5,[.20,.19,.18],22);fx.shock(e.p,e.R*4,.6,1.4);sh(.9);break}
  case'mbreak':{const D=mul(e.D||SUN,-1);shards(e.p,e.big?16:9,5,mul(e.big?f.f:D,e.big?170:50),e.big?70:46,.5,3.4,1);fx.X.boom(e.p,e.big?.95:.6,Z,{air:1,few:1,den:.5,L:.5});fx.sparks(e.p,e.big?30:14,f.f,120,GOLD,60);if(e.big)fx.shock(e.p,110,.4,1);break}
  case'frag':{const b=e.e?.p;if(b)fx.strip([e.a,b],()=>.7,GOLD,()=>7,21,.3);break}
  case'gunfire':{flagGun(e.i);const v=mul(f.f,f.vs||0),d=norm(sub(f.p,e.p));fx.p(8,e.p,v,.07,22,.5,[1,.62,.30],22);fx.sparks(mad(e.p,d,8),7,d,120,HOT,60);fx.light(e.p,[9000,4200,1500],120,.12);break}
  case'launch':for(let i=0;i<5;i++)fx.p(8,add(e.p,mul(sph(),8)),mul(f.f,f.vs||0),.12,14,.5,HOT,6);break;
  case'part':{const v=mul(f.f,(f.vs||0)*.9),big=e.k==='cannon'?1.6:1;fx.X.boom(e.p,1.35*big,v,{air:1,den:.45,L:.6});for(let i=0;i<5;i++)fx.X.at(.07+i*.11,()=>fx.X.boom(add(mad(e.p,v,.07+i*.11),mul(sph(),16*big)),.45+R_()*.5,v,{air:1,few:1,den:.35,L:.45}));plates(fx,e.p,v,26,1.5,110);fx.sparks(e.p,60,norm([S(),.7,S()]),150,GOLD,60);fx.shock(e.p,190*big,.5,1.3);sh(.95);break}
  case'blow':{const v=mul(f.f,(f.vs||0)*.8);fx.X.boom(e.p,1.1*e.k,v,{air:1,few:1,den:.6,L:.6});if(R_()<.5)plates(fx,e.p,v,9,1.4,80);sh(.4);break}
  case'break':{const v=mul(f.f,(f.vs||0)*.8);for(let i=0;i<6;i++)fx.X.at(i*.09,()=>fx.X.boom(add(mad(e.p,v,i*.09),mul(sph(),34)),.7+R_()*.7,v,{air:1,den:.5,L:.55}));plates(fx,e.p,v,90,2.2,150);fx.shock(e.p,560,.9,1.8);fx.sparks(e.p,120,[0,1,0],210,GOLD,70);gd.fl=Math.max(gd.fl,.22);sh(1);break}
  case'turn':sh(.5);break;
  case'wake':fx.p(8,e.p,Z,.10,16,.4,AMB,6);break}},
 // 効果音。既にある合成の音を重ねる
 sound(e,au){if(MOB.sound(e,au))return true;const r=.94+R_()*.12;switch(e.t){
  case'flare':if(e.k==='warn'){au.f('warn_wall',null,{rate:.55,g:5});au.f('breach',null,{rate:.42,g:2,delay:.15});au.f('spool',null,{rate:.62,g:5,delay:.5});au.f('warn_brake',null,{rate:.7,g:2,delay:1.5});au.f('warn_brake',null,{rate:.85,g:3,delay:2.25})}else if(e.k==='burn'){au.m?.stopCue('spool');au.f('launch',null,{rate:.52,g:6});au.f('breach',null,{rate:.5,g:5});au.f('blast_xl',null,{rate:.55,g:1,delay:.08});au.f('beam_start',null,{rate:.5,g:5,delay:.35});au.f('launch',null,{rate:.44,g:3,delay:1.3});au.f('launch',null,{rate:.40,g:1,delay:2.3})}else if(e.k==='after'){au.f('beam_end',null,{rate:.55,g:5});au.f('gate_center',null,{rate:.62,g:4,delay:.2});au.f('respawn',null,{rate:.9,g:2,delay:.32})}return true;
  case'sear':au.f('hit',null,{rate:.8,g:4});au.f('crash',null,{rate:1.5,g:-3});return true;
  case'wake':if(au.lim('wk',.1)){au.f('warn_pull',e.p,{rate:1.35*r,g:3,near:.2});au.f('break_metal',e.p,{rate:.8,g:-4,near:.25})}return true;
  case'rockhit':au.f('blast_l',e.p,{rate:.8,near:.2,g:3});au.f('break_rock',e.p,{rate:.55,near:.15,g:6});au.f('debris_rock',e.p,{rate:.7,near:.2,g:4,delay:.2});return true;
  case'rockbreak':au.f('blast_xl',e.p,{rate:.62,near:.15,g:5});au.f('break_rock',e.p,{rate:.45,near:.12,g:8});au.f('debris_rock',e.p,{rate:.6,near:.15,g:7,delay:.1});return true;
  case'meteor':if(au.lim('mt',.12)){au.f('warn_brake',e.to,{rate:1.5*r,g:-1,near:.12});au.f('pass_large',e.to,{rate:.95*r,g:3,near:.15,delay:1.5})}return true;
  case'mbreak':au.f(e.big?'blast_l':'blast_m',e.p,{rate:r,near:.25,g:2});au.f('break_rock',e.p,{rate:.8*r,near:.2,g:5});if(e.big)au.f('debris_rock',e.p,{rate:1.1*r,near:.2,g:4});return true;
  case'frag':if(au.lim('fr',.05))au.f('break_rock',e.a,{rate:1.7*r,near:.3,g:-4});return true;
  case'gunfire':if(au.lim('gf',.06))au.f('blast_m',e.p,{rate:.8*r,near:.2,g:1});return true;
  case'part':au.f('blast_xl',e.p,{rate:.9,near:.18,g:4});au.f('debris_metal',e.p,{rate:.7,near:.2,g:5});return true;
  case'rake':au.f('warn_brake',null,{rate:1.15,g:4});au.f('warn_pull',null,{rate:.8,g:3,delay:.25});return true;
  case'launch':au.f('launch',e.p,{rate:.9,near:.25,g:3});return true;
  case'hangar':au.f('breach',null,{rate:.45,g:5});au.f('warn_wall',null,{rate:.62,g:4,delay:.3});return true;
  case'turn':au.f('pass_large',null,{rate:.42,g:7});au.f('breach',null,{rate:.38,g:4,delay:.4});return true;
  case'break':au.f('blast_xl',null,{rate:.5,g:8});au.f('debris_metal',null,{rate:.5,g:7,delay:.2});au.f('launch',null,{rate:.4,g:5,delay:.5});return true}}};
