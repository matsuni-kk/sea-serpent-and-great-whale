// ボス「火竜」。火口の溶岩を泳ぎ、黒く冷えた鱗は弾を通しにくい。泳ぐ先の割れ目を噴かせて焼くと、鱗が赤く焼けて7秒だけ柔らかくなる
// 動き: in=溶岩から躍り出る swim=割れ目の輪の上を泳ぐ burn=焼けてのたうつ beam=首を上げて溶けた光を吐く dive=翼を開いて輪を横切る rain=上を回り火の玉を落とす die=火口へ墜ちる
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,damp,mix3,rng}from'../../math.js';import{RL,RY,AR}from'./land.js';import{around,RING,NR,girth}from'./vent.js';
export const N=30,SEG=7.4,RAD=9.4,SOFT=7,COLD=.085,HPB=1200; // 節の数・間隔・太さ・柔らかい秒・冷えた鱗の通り・体力
export const TH=u=>(.62+.62*Math.exp(-(((u-.26)/.17)**2))+.10*Math.exp(-(((u-.02)/.05)**2)))*(1-.86*smooth(.42,1,u)); // 首は細く、胸で最も太く、尾へ細い
export const WING=7; // 翼の付く節
const pt=(X,r,a,h)=>[X.C[0]+Math.cos(a)*r,RL+h,X.C[2]+Math.sin(a)*r];
const wrap=a=>{a=(a+Math.PI)%6.28319;return a<0?a+Math.PI:a-Math.PI};
export function enter(f){const X={k:'drake',name:'火竜',en:'MAGMA DRAKE',act:'in',t:0,T:0,C:f.C.AC,p:[0,0,0],f:[0,1,0],nd:[],tr:[],n:0,rr:rng((f.play*60|0)+5),v:[0,0,0],jaw:0,fold:1,flap:0,heat:0,stn:0,wk:0,m:'',mt:0,rep:1,draw:1,bol:[],roll:0};
 X.p=pt(X,120,f.a0,-70);X.tr=[X.p.slice()];X.head=f.unit('heart',{own:X,m:'x',on:false});X.head.hp=HPB*(1);X.head.max=X.head.hp;let h=X.head.hp;Object.defineProperty(X.head,'hp',{get:()=>h,set:v=>{h=v<h?h-(h-v)*(X.heat>0?1:X.m==='chg'?.34:COLD):v},enumerable:true,configurable:true});X.mouth=X.head;
 X.bars=()=>[[X.head.hp/X.head.max,4,!(X.heat>0)]];X.label=()=>X.heat>0?[X.heat.toFixed(1),'秒']:[String(Math.ceil(X.head.hp/X.head.max*100)),'%'];
 X.scald=scald;f.boss_(X);return X}
// 噴いた柱が首から胸までのどこかに触れたか
function scald(f,q,c){const X=f.X;if(!X||X.act==='die'||X.act==='in'||X.heat>SOFT-2.6||c.done)return;for(let i=0;i<13;i++){const n=X.nd[i];if(n&&Math.hypot(n.p[0]-q.p[0],n.p[2]-q.p[2])<girth(q,c,Math.max(n.p[1],q.p[1]+1))+RAD+2&&n.p[1]<q.p[1]+q.h){c.done=1;X.heat=SOFT;X.stn++;X.wk=0;f.beam=null;X.charge=0;X.m='';go(X,'burn');f.B=[];f.stop(.15,.10,'scald');f.emit('scald',{p:n.p.slice(),q});const m=X.head;m.hp=Math.max(1,m.hp-m.max*.05);if(X.stn%3===0&&f.shield<=3&&(X.aid=(X.aid||0)+1)<=1)f.drop(m,'S');return}}}
const go=(X,a)=>{X.act=a;X.t=0;X.sh=0;X.mt=0};
function next(f,X){const hp=X.head.hp/X.head.max,k=X.n++%4;go(X,k===1?'beam':k===3?(hp<.7?'rain':'dive'):k===2&&hp<.75?'dive':'swim');if(X.act==='swim'){X.ph0=f.w>=0?-.95:.95;X.sd=-Math.sign(X.ph0)}X.m='';f.emit('dact',{k:X.act,p:X.p.slice()})}
export function tick(f,dt){const X=f.X,m=X.head,hp=m.hp/m.max;X.t+=dt;X.T+=dt;let g=X.p,w=2.2,mx=120,jaw=.06,fold=1,on=true;const th=f.th;
 if(X.heat>0&&(X.heat-=dt)<=0){X.heat=0;X.wk=0;f.emit('chill',{p:X.p.slice(),boss:1})}
 for(const[q,c]of around(f))c.hl=0;
 if(X.act==='in'){// 躍り出て、上で翼を開いて吠え、輪へ滑り込む
  const t=X.t;w=t<1.8?3.0:2.2;mx=190;g=t<1.9?pt(X,118,f.a0-.10,104):t<3.3?pt(X,96,f.a0+.05,88):pt(X,RING,th+(f.w>=0?-.9:.9),-2);fold=smooth(3.4,2.4,t)>0&&t>.9&&t<3.3?0:1;jaw=t>1.5&&t<3.1?1:.1;on=t>1&&t<3;if(t>1.7&&!X.sh){X.sh=1;f.emit('roar',{p:X.p.slice()})}if(t>4.5){go(X,'swim');X.ph0=f.w>=0?-.95:.95;X.sd=-Math.sign(X.ph0)}}
 else if(X.act==='swim'){const T=8.4,u=sat(X.t/T),ph=lerp(X.ph0,-X.ph0*.95,smooth(0,1,u)*.35+u*.65),a=th+ph;g=add(pt(X,RING+9*Math.sin(X.T*1.9),a,2+5*Math.sin(X.T*2.5)),[0,0,0]);w=3.1;mx=170;const va=(Math.atan2(X.p[2]-X.C[2],X.p[0]-X.C[0])),rate=(f.w||0)+(-X.ph0*1.95)/T;
  // いま割ると、噴く頃にちょうど首が通る割れ目を光らせる
  for(const[q,c]of around(f))if(q.ring&&c.st===0){const tc=wrap(q.a-va)/(rate||1e-3);if(tc>.35&&tc<3.1)c.hl=1}
  jaw=.12+.1*Math.sin(X.T*3);if(X.sh<1&&X.t>2.0){X.sh=1;f.fan(X.p,1.95,hp<.5?7:6,26,6)}if(X.sh<2&&X.t>4.6){X.sh=2;f.fan(X.p,1.9,hp<.5?7:6,30,-6)}if(X.sh<3&&X.t>6.6&&hp<.6){X.sh=3;f.fan(X.p,1.8,5,30,8)}if(u>=1)next(f,X)}
 else if(X.act==='burn'){// 溶岩から跳ね上がってのたうち、焼けている間は低く飛び回る
  const t=X.t,o=Math.sin(t*2.3);fold=t>.5?0:1;w=t<1.5?4.4:2.6;mx=200;jaw=.75+.25*Math.sin(X.T*11);X.wk=X.heat;g=pt(X,t<1.6?RING-20:128+14*o,th+.34*Math.sin(t*1.05+.4)*(X.sd||1),t<1.6?52+16*Math.sin(t*9):44+13*Math.sin(t*2.1));if(X.sh<1&&t>3.1){X.sh=1;f.fan(X.p,1.9,5,22,0)}if(X.sh<2&&t>5.2){X.sh=2;f.fan(X.p,1.9,6,26,6)}if(X.heat<=0){X.wk=0;next(f,X)}}
 else if(X.act==='beam'){fold=.55;w=2.6;const a=th+.10*Math.sin(X.T*.7);g=pt(X,92,a,58+5*Math.sin(X.T*1.3));if(X.t>.9){if(X.m!=='out')f.maw(X,m,dt,{tf:1.1,tc:3.1,need:46,next:()=>'out',fan:()=>f.fan(X.p,2,5,26,6)});if(X.m==='out'){X.wk=0;X.charge=0;X.m='';X.op=false;next(f,X)}}jaw=X.m==='chg'?.35+.6*(X.charge||0):X.m==='beam'?1:X.wk>0?.9:.1}
 else if(X.act==='dive'){// 1.2秒、通り道に焼けた筋が見える。そのあと輪を横切る
  X.m='ram';X.mt=X.t;const T0=1.25;fold=0;if(X.t<T0){w=3.4;g=pt(X,70,th+.25*(X.sd||1),70);jaw=.9*sat(X.t/T0);const T=T0-X.t+.55;if(X.t<.75||!X.lane){const a=th+(f.w||0)*T,c=[Math.cos(a),0,Math.sin(a)],rt=norm(cross(mul(c,-1),[0,1,0])),P=add(add(X.C,mul(c,AR)),add(mul(rt,f.l),[0,f.h+(RY-RL),0])),A=pt(X,70,th+.25*(X.sd||1),70),d=norm(sub(P,A));X.lane=[A,P,mad(P,d,74),d]}}
  else{const L=X.lane;if(X.sh<1){X.sh=1;X.rh=0;f.emit('rush',{p:X.p.slice()})}const t=X.t-T0;w=t<1.15?7:3;mx=t<1.15?900:260;g=t<.55?mix3(L[0],L[1],sat(t/.5)):t<1.15?mix3(L[1],L[2],sat((t-.55)/.35)):pt(X,RING,th-(X.sd||1)*.7,t<2.4?46:0);jaw=t<.8?1:.1;if(t<.7)X.p=mad(X.p,sub(mix3(L[0],L[1],Math.min(1.35,t/.5)),X.p),sat(dt*16));
   if(!X.rh&&f.phase==='play')for(let i=0;i<14;i++){const n=X.nd[i];if(n&&dist(n.p,f.p)<RAD*TH(i/(N-1))+2.6){X.rh=1;f.why='突進';f.hurt(1,n.p);f.why=null;break}}if(t>3.0){X.m='';X.lane=null;next(f,X)}}}
 else if(X.act==='rain'){fold=0;w=1.9;g=pt(X,96,th+.55*Math.sin(X.t*1.2),96+8*Math.sin(X.T*2));jaw=.6;const K=hp<.35?5:4;if(X.sh<K&&X.t>1.1+X.sh*.78){const k=X.sh++,T=1.15,l=clamp(f.l+f.vl*T*.22+(k%2?1:-1)*(k%3)*7,-28,28);X.bol.push({t:0,T,a:th+(f.w||0)*T,l,p0:X.p.slice(),id:f.id++});f.emit('bolide',{p:X.p.slice()})}if(X.t>1.1+K*.78+1.2)next(f,X)}
 else if(X.act==='die'){const t=X.t;jaw=.6+.4*Math.sin(t*12)*smooth(3,0,t);fold=t<2?.2+.4*Math.sin(t*9):.7;on=false;w=t<1.7?3:2.4;mx=t<1.7?150:300;g=t<1.7?pt(X,60,th+.2*Math.sin(t*5),92+14*Math.sin(t*7)):pt(X,6,th,-90);if((X.bt=(X.bt||0)-dt)<=0&&t<2.6){X.bt=.14;const q=X.nd[Math.floor(X.rr()*N*.7)];if(q)f.emit('blow',{p:q.p,k:.6+X.rr()*.6})}if(t>3.3&&!X.fin){X.fin=1;f.emit('finale',{p:[X.C[0],RL,X.C[2]]})}if(t>7){f.X=null;f.win_();return}}
 // 火の玉: 落ちる場所に縦の筋が立ち、1.15秒後に落ちる
 for(const b of X.bol){b.t+=dt;const u=b.t/b.T,[o,ff]=f.orb(b.a),rt=norm(cross(ff,[0,1,0]));b.g=mad(o,rt,b.l);b.p=[lerp(b.p0[0],b.g[0],u),lerp(b.p0[1],b.g[1]-10,u)+70*Math.sin(3.14*sat(u)),lerp(b.p0[2],b.g[2],u)];if(u>=1){b.gone=1;f.emit('blow',{p:b.p.slice(),k:1.2});if(f.phase==='play'&&Math.hypot(b.p[0]-f.p[0],b.p[2]-f.p[2])<9.5){f.why='火の玉';f.hurt(1,b.p);f.why=null}}}X.bol=X.bol.filter(b=>!b.gone);
 // 頭を重く動かす
 {const ax=[];for(let k=0;k<3;k++)ax[k]=(g[k]-X.p[k])*w*w*4-X.v[k]*2*w*1.8;const a=len(ax),M=mx*6;const k=a>M?M/a:1;X.v=mad(X.v,ax,k*dt);const s=len(X.v);if(s>mx)X.v=mul(X.v,mx/s);X.p=mad(X.p,X.v,dt)}
 X.jaw=damp(X.jaw,jaw,9,dt);X.fold=damp(X.fold,fold,fold<X.fold?5:3,dt);X.flap+=dt*(X.act==='burn'?7.5:X.act==='rain'||X.act==='beam'?4.6:3.4);X.hv=damp(X.hv||0,X.heat>0?1:0,X.heat>0?6:1.6,dt);
 // 体は頭の通った跡をたどる
 const T=X.tr;if(dist(T[0],X.p)>1)T.unshift(X.p.slice());else T[0]=X.p.slice();const nd=[];let d=0,j=0,need=0;for(let i=0;i<N;i++){need=i*SEG;while(j<T.length-1){const L=dist(T[j],T[j+1]);if(d+L>=need)break;d+=L;j++}let p;if(j>=T.length-1){const q=X.nd[i-1]?nd[i-1].p:T[T.length-1];p=add(T[T.length-1],[0,-(need-d),0]);if(!q)p=T[0]}else{const L=dist(T[j],T[j+1])||1;p=mix3(T[j],T[j+1],(need-d)/L)}const wv=(.5+i*.07)*Math.sin(X.T*4.2-i*.52),o=X.nd[i];p=[p[0],p[1]+wv*(X.act==='swim'?.55:1),p[2]];nd.push({p,pp:o?.p||p,f:[0,0,1],u:[0,1,0]})}if(T.length>j+60)T.length=j+60;
 for(let i=0;i<N;i++){const a=nd[Math.max(0,i-1)].p,b=nd[Math.min(N-1,i+1)].p;let q=sub(a,b);const L=len(q);nd[i].f=L>.01?mul(q,1/L):X.nd[i]?.f||[0,1,0]}X.nd=nd;X.f=nd[0].f;
 m.p=mad(X.p,X.f,13);m.on=on&&m.hp>0&&m.p[1]>RL-3;if(!(X.act==='beam'))X.op=X.heat>0;
 if(X.T>105&&X.act!=='die'&&f.phase==='play'){if(!X.rage){X.rage=1;f.emit('rage',{p:X.p.slice()})}if((X.rg=(X.rg??1.5)-dt)<=0){X.rg=Math.max(1.4,2.6-(X.T-105)*.02);f.fan(add(mad(f.p,f.f,130),[0,70,0]),1.8,3,15,0)}}
 if((X.gn=(X.gn??7)-dt)<=0&&X.act!=='die'){X.gn=15;f.squad('drone',4,'sky',X.rr()<.5?1:-1,f.shield<=3&&(X.sup=(X.sup||0)+1)<=1?'S':'B')}
 if(m.hp<=0&&X.act!=='die'&&f.phase==='play'){X.m='';X.wk=0;X.lane=null;f.kill_(X.p.slice(),20000);X.bol=[];f.E=f.E.filter(e=>e.own)}}
// 自機の弾が冷えた胴に当たったか(焼けていれば通る=体に当てても頭と同じだけ効く)
export function hitBody(f,b){const X=f.X;if(!X||X.act==='die')return false;for(let i=1;i<N;i++){const n=X.nd[i];if(n&&n.p[1]>RL-5&&dist(n.p,b.p)<RAD*TH(i/(N-1))+1.4){if(X.heat>0&&b.k!==1&&b.k!==3)f.damage(X.head,(b.d||.92)*.8,b.V,b.p,b.k);return true}}return false}
