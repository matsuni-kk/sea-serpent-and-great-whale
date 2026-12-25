// 道中だけの敵3種類の動き(描画なし)。manta=羽ばたくエイの群れ / rotor=回転翼2基の砲台(fan=その翼) / jelly=雷を溜めて隣へつなぐクラゲ
// nw=まだ姿を見せていない。共通の約束: 近くの弾が6発以上ある時と、谷の間は撃たない。撃つ前は0.6秒以上、形と灯りで知らせる
import{add,sub,norm,dist,clamp,lerp,sat,smooth,damp,qrot,qmul,qaxis,qlook}from'../../math.js';import{shock,pole}from'./spark.js';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],TAU=6.2832,bye=(f,e)=>{if(!e.gone){e.gone=1;f.lost(e)}},calm=f=>f.tp!=='谷'&&f.B.length<6;
const go=(f,e,ds,l,v,dt)=>{f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt)},heat=f=>f.st.heat(f)/(f.tp==='山'?.6:1);
export const UNITS={manta:{hp:2,rad:8.5,pt:100},rotor:{hp:46,rad:6,pt:500},fan:{hp:17,rad:6,pt:150},jelly:{hp:13,rad:9,pt:300}};
// 羽の根元の高さから見た、翼の中心(左右の距離・高さ・前後)
export const FAN=[7.6,.6,.4];
export const think={
 // 群れ: 雲の下から弧を描いて次々に飛び出し、横一列で波打つ。3.6秒ごとに寄り集まる(その時がまとめて撃つ好機)。撃つ機体だけ羽を高く反らす
 school(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,k=i-(n-1)/2,u=e.t-i*.11;
  if(e.op===undefined){e.op=e.fl=e.lv=e.cm=e.rk=0;e.nw=1;e.on=false;e.gn=2.5+(i/3|0)*.9;e.fr=3.4+(e.ph%1)*1.0}e.u=u;
  if(u<0){go(f,e,330,sd*24+k*9,-92,0);return}
  if(e.nw){e.nw=0;e.on=true;f.emit('mt_in',{p:e.p.slice(),i})}
  if(f.tp==='谷'||u>8.4)e.lv+=dt;const x=e.lv,b=(.5-.5*Math.cos(Math.max(0,u-1.2)*1.745))**1.5,w=u*1.6-Math.abs(k)*.55;
  go(f,e,lerp(330,106,smooth(0,1.7,u))+Math.abs(k)*lerp(9,3,b)+(i%2)*9*b+x*x*70,sd*24*Math.sin(u*.72+.5)+k*lerp(17,10.5,b),lerp(-92,10,smooth(0,1.2,u))+24*Math.sin(3.1416*smooth(.35,2,u))+lerp(9,3,b)*Math.sin(w)+(i%2?4.5:-4.5)*b-x*x*78,dt);
  e.sq=b;e.fl=damp(e.fl,0,3.5,dt);if(x>1.5)return bye(f,e);
  if(i%3===1&&!x){e.gn-=dt;if(e.gn<.65&&!e.cm)e.cm=calm(f)&&f.r()<heat(f)?1:-1;if(e.gn<=0){if(e.cm>0&&calm(f)){f.shoot(e.p,1.75+f.r()*.35,(f.r()-.5)*5,(f.r()-.5)*4);f.emit('mt_shot',{p:e.p.slice()});e.rk=1}e.cm=0;e.gn=3}}
  e.op=damp(e.op,e.cm>0?1:0,e.cm>0?9:18,dt);e.rk=damp(e.rk,0,5.5,dt)},
 // 砲台: 上から降りてきて居座る。0.95秒光ってから3発。翼を片方落とすと、落とした側へ回りながら墜ち、最後に爆発して周りを巻き込む
 hover(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n}=e,sd=n>1?(i%2?-1:1)*e.sd:e.sd,u=e.t-i*1.2;
  if(!e.fn){e.nw=1;e.on=false;e.ch=e.fa=e.sp=e.lv=e.cm=0;e.gn=1.5+i*1.9;e.fn=[1,-1].map(x=>f.unit('fan',{m:'fan',pa:e,x,on:false}))}e.u=u;
  if(u<0){go(f,e,215,sd*30,120,0);e.qr=qlook(f.f,0);return}
  if(e.nw){e.nw=0;e.on=true;for(const c of e.fn)c.on=true;f.emit('rt_in',{p:e.p.slice()})}
  if(!e.fa&&(f.tp==='谷'||u>12.5))e.lv+=dt;const x=e.lv,a=e.fa,s=e.fs||0;if(x>1.9)return bye(f,e);
  const w=u*.62+e.ph;go(f,e,lerp(215,138+i*24,smooth(0,1.7,u))+x*x*110,sd*(n>1?25:13)+11*Math.sin(w)-s*(26*a+7*Math.sin(a*8)),lerp(120,15+i*5,smooth(0,1.6,u))+4*Math.sin(u*1.1+e.ph)+x*x*46+14*a-34*a*a,dt);
  const d=sub(f.p,e.p),bk=.24*Math.cos(w);e.bk=damp(e.bk||0,bk,4,dt);
  if(a){e.fa+=dt;e.ch=0;e.sp+=(2.5+11*Math.min(a,1))*dt*s;if(e.fa>1.25){f.damage(e,999,null,e.p.slice());return}}
  else if(u>1.1&&!x){e.gn-=dt;if(e.gn<.95&&!e.cm)e.cm=calm(f)&&f.r()<.35+.65*heat(f)?1:-1;if(e.gn<=0){if(e.cm>0&&calm(f)){f.fan(e.p,1.65,3,13,3);f.emit('rt_shot',{p:e.p.slice()});e.rk=1}e.gn=e.cm>0?3.9:1.7;e.cm=0}}
  if(!a){const c=e.cm>0?sat(1-e.gn/.95):0;if(c>0&&!e.ch)f.emit('rt_aim',{p:e.p.slice()});e.ch=c}e.rk=damp(e.rk||0,0,6,dt);
  e.qr=qmul(qmul(qlook(norm([d[0],d[1]*.4,d[2]]),0),qaxis(Y,e.sp)),qmul(qaxis(Z,e.bk-s*.62*sat(a*2.2)),qaxis(X,-.10-.26*e.ch+.30*e.rk+.10*Math.sin(u*1.7+e.ph)+e.flash*.10)))},
 // 翼: 砲台にぶら下がる的
 fan(f,e){const p=e.pa;if(p.gone||p.hp<=0||f.mode!=='rail'){e.gone=1;return}e.rc=p.rc;e.f=p.f;e.p=p.qr?add(p.p,qrot(p.qr,[e.x*FAN[0],FAN[1],FAN[2]])):p.p.slice()},
 // クラゲ: 雲の下から浮かび、横に並ぶ。溜めた雷の光が、列の端から隣へ移っていく。光っている間に撃つと、その1体が弾けて隣へ雷が走る。放っておくと、自機のいる所へ雷の柱を落とす
 bloom(f,e,dt){if(f.mode!=='rail')return bye(f,e);const{i,n,sd}=e,k=i-(n-1)/2,u=e.t-i*.16,G=f.G.get(e.g)||{};
  if(e.lt===undefined){e.lt=e.lv=e.fl=0;e.hq=e.hp;e.nw=1;e.on=false;e.fr=1.7+(e.ph%1)*.7}e.u=u;
  if(u<0){go(f,e,235,k*22,-96,0);return}
  if(e.nw){e.nw=0;e.on=true;f.emit('jl_in',{p:e.p.slice(),i})}
  if(e.hp<e.hq-.01){e.fl=1;if(e.lt>.5&&!(e.zp>f.t-.25)){f.damage(e,999,null,e.p.slice());return}}e.hq=e.hp;
  if(f.tp==='谷'||u>10.5)e.lv+=dt;const x=e.lv;if(x>1.9)return bye(f,e);
  const q=u*e.fr+e.ph;go(f,e,lerp(235,124,smooth(0,2.2,u))+(i%2)*17+5*Math.sin(u*.5+i)+x*x*60,k*22+sd*9*Math.sin(u*.42),lerp(-96,5,smooth(0,1.6,u))+11*Math.sin(i*2.1+.6)+2.6*Math.sin(q)+x*x*52,dt);
  const c=(((u/3.6+.25-i/n)%1)+1)%1,o=e.c0||0;e.c0=c;e.lt=damp(e.lt,u>.8&&!x?smooth(.52,.70,c):0,c>.5?9:18,dt);
  if(u>1.6&&!x&&o>.9&&c<.1){const N=f.E.find(q=>q.k==='jelly'&&q.g===e.g&&q.i===(i+1)%n&&q.hp>0&&!q.gone&&!q.nw);if(N&&N!==e)f.emit('jl_pass',{a:e,b:N});
   if(u>4&&f.phase==='play'&&!f.X&&f.tp!=='谷'&&!(G.pt>f.t)&&!f.g_.z.poles.length){G.pt=f.t+4.4;if(f.r()<.25+heat(f))pole(f,clamp(f.l+f.vl*.5,-42,42),1.2,{src:e})}}
  e.fl=damp(e.fl,0,4,dt)}};
// 倒れた時。墜ちた砲台と、光っていたクラゲは、周りを巻き込む
export function killed(f,e,V){const g=f.g_;
 if(e.k==='manta'){const c=g.mt&&f.t-g.mt[0]<.6?g.mt[1]+1:0;g.mt=[f.t,c];for(const q of f.E)if(q.k==='manta'&&q!==e&&dist(q.p,e.p)<40)q.fl=1;f.emit('mt_down',{p:e.p.slice(),v:e.v,f:e.f,c,e})}
 else if(e.k==='fan'){const p=e.pa;f.emit('rt_break',{p:e.p.slice(),x:e.x,q:p.qr});/* 共通の撃破の爆発は、回りながら墜ちる胴を煙で隠すので、見えない所で起こす。絵と音は rt_break */e.p=[e.p[0],-9e3,e.p[2]];if(p.gone||p.hp<=0)return;if(p.fa)f.Q.push({t:.05,f:()=>f.damage(p,999,V,p.p.slice())});else{p.fa=1e-3;p.fs=e.x;p.hp=Math.min(p.hp,14);p.ch=0;g.rt=(g.rt||0)+1}}
 else if(e.k==='rotor'){for(const c of e.fn||[])c.gone=1;f.emit('rt_down',{p:e.p.slice(),fa:e.fa});f.pop(e.p,e.fa?50:32,V,8)}
 else if(e.k==='jelly'){const z=e.lt>.5&&!(e.zp>f.t-.25);f.emit('jl_down',{p:e.p.slice(),v:e.v,z,lt:e.lt,e});if(z){g.jl=(g.jl||0)+1;shock(f,e.p.slice(),V,null,1.5)/* 隣のクラゲが1回で落ちる強さ */}}}
