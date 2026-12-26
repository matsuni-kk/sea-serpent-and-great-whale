// 鏡の城の動き。重い部品がそれぞれ別の時計で動く。遊びの判定(castle.js)と絵(castle_big.js)は、ここで決めた同じ値を読む
//  城壁   こちらが大きく回り込むと錠が外れて少し浮き、遅れて回り、行き過ぎて戻り、落ちて止まる
//  冠     6枚の尖塔が花びらのように付け根で倒れる。撃つ塔が正面へ来るまで回る → 塔が沈んで外れる → 砲身のように倒れて止まる → 撃つ → 跳ね上がって冠ごと押し戻される
//  大きな光の前は、冠が下りて前へかがみ、塔が心臓を両側から囲む砲口になる。撃つと全部が後ろへ押される
//  鏡     撃つ板は、引いて → こちらへ滑り出て → 止まり → 光を折った反動で戻る。光の合図は板から板へ順に渡る
//  倒すと 心臓が裂けて固まる → 門が飛ぶ → 鏡が順に割れる → 塔が1本ずつ力を失って垂れ、ちぎれる → 冠が傾いて城壁へ落ち、てっぺんが折れ、横へ滑って湖へ沈む
import{sat,smooth,lerp,clamp,add,mul,mad,norm,qrot,qmul,qaxis}from'../../math.js';import{LAKE}from'./plan.js';
const TAU=6.2831853,UP=[0,1,0],wrap=d=>d-Math.round(d/TAU)*TAU,SIX=TAU/6;
export const SEAT=38.2,TOP=100,DEEP=22,BE=[-.06,1.08,2.19,3.10,-2.10,-1.02],PV=[[42.1,-13.6,-2.5],[22.3,-12.9,41.9],[-28.9,-7.9,40.8],[-47.4,-8.3,1.9],[-24.7,-13.9,-42.1],[22,-5.8,-35.6]];// 塔の向きと、冠から見た付け根
export const spr=(o,k,to,w,z,dt)=>{const v=k+'v',d=1+2*dt*z*w+dt*dt*w*w;o[k]??=to;o[v]=((o[v]||0)+dt*w*w*(to-o[k]))/d;return o[k]+=o[v]*dt};
// 塔を倒すと、付け根は縁の外へせり出す(縁の氷に埋まらない)
export const petal=(i,th,sl)=>{const c=Math.cos(BE[i]),s=Math.sin(BE[i]),k=sat(th/1.2),r=19*k+sl*Math.sin(th);return{o:[c*r,5*k+sl*Math.cos(th),s*r],q:qaxis([s,0,-c],th)}};
export const tip=(M,i,h=54)=>{const e=petal(i,M['t'+i]||0,M['s'+i]||0);return add(M.cp,qrot(M.cq,add(add(PV[i],e.o),qrot(e.q,[0,h*(M['z'+i]||1),0]))))};
// 倒す時の塔の順番(奥から) と、力が抜ける秒
export const DROP=i=>1.35+[0,3,1,4,2,5].indexOf(i)*.36,HITT=4.15;
const note=(M,k,p,n=1)=>{if(M.q.length<24)M.q.push({k,p:p.slice(),n})};
export function move(f,X,dt){const M=X.M||(X.M={q:[],ci:0,n:0,cf:0,cs:0,cl:0,cb:0,cy:-74,by:-112,rk:0,rs:0,hf:0,op:0,lk:0,shot:9,wt:9,wn:2.2});
 const IN=X.act==='in',die=X.act==='die',st=X.wk>0,t=X.t,chg=!IN&&!die&&!st&&X.m==='chg',bm=!IN&&!die&&!st&&X.m==='beam',fan=!IN&&!die&&!st&&X.m==='fan',ch=chg?X.charge||0:0,c=[X.p[0],LAKE,X.p[2]],d3=[f.p[0]-c[0],0,f.p[2]-c[2]],a0=Math.atan2(d3[2],d3[0]);
 M.A=M.A===undefined?a0:M.A+wrap(a0-M.A);const A=M.A,F=[Math.cos(A),0,Math.sin(A)],S=[-F[2],0,F[0]];M.F=F;M.S=S;
 M.by0??=A;M.cr??=0;M.la??=A;
 // --- 城壁。登場: 湖の下から押し上げられ、行き過ぎて、重さで沈んで止まる
 const free=!IN||t>2.55,up=IN?(t<.35?0:1):1;
 if(IN&&t<2.6){const v=smooth(.25,1.55,t);M.by=lerp(-112,7,v*v*(3-2*v))-7*smooth(1.6,1.95,t)-2.2*Math.exp(-(((t-2.05)/.12)**2));M.byv=0}
 else if(!die)spr(M,'by',free?-DEEP+(M.rel>0?3.2:0):0,M.rel>0?5:6.2,.42,dt);
 if(!die){const er=A-M.by0;if(!(M.rel>0)&&free&&Math.abs(er)>.34){M.rel=1.5;M.yt=A+Math.sign(er)*.10;note(M,'grind',c)}if(M.rel>0){M.rel-=dt;if(M.rel<1.28)spr(M,'by0',M.yt,3.1,.5,dt);if(M.rel<=0){M.by0v=0;M.rkv=(M.rkv||0)+.10;M.cyv=(M.cyv||0)-14;note(M,'seat',c)}}}
 M.bw=-Math.PI/2-M.by0;
 spr(M,'rk',die?0:chg?.018*ch:0,5.2,.13,dt);spr(M,'rs',0,4.6,.13,dt);
 // --- 冠の回転。撃つたびに次の塔を正面へ送る。心臓を撃つ時は、塔と塔の間を正面へ向ける
 M.shot+=dt;if((X.n_||0)!==M.n){M.n=X.n_||0;fire(M,f)}
 const g=fan?X.g:9,aim=fan&&g<1.2;if(M.shot>.55&&M.adv){M.adv=0;M.ci++;note(M,'lock',M.cp||c)}
 if(aim||chg||Math.abs(A-M.la)>.13)M.la=A;const half=chg||bm||st||IN?.5:0,yt=(M.ci+half)*SIX+BE[0]-M.la;
 if(!die){M.yv_=M.cyrv||0;spr(M,'cyr',yt,bm?6:4.6,.40,dt)}else{M.cyrv*=Math.exp(-2.5*dt);M.cyr+=M.cyrv*dt}
 const front=((M.ci%6)+6)%6;M.front=front;
 // --- 冠の高さ・前後・かがみ
 const hold=aim&&g<.42,bow=aim?smooth(1.2,.5,g):0;let hy=TOP,cf=0,cl=.03*Math.sin(X.T*.7),cs=.02*Math.sin(X.T*.53+1),w=5;
 if(aim){hy-=9*bow;cf=20*bow;cl=.17*bow}if(chg){const u=smooth(0,.9,t0(X));hy-=12*u+4*ch;cf=16*u+8*ch;cl=.20*u+.06*ch}if(bm){hy-=13;cf=2;cl=-.04;w=4}if(st){hy-=14;cf=-9;cl=-.10;cs=.24;w=3.6}
 if(M.wt<1.6)hy+=3*Math.sin(sat(M.wt/1.6)*3.14);
 if(IN){if(t<2.55){M.cy=c[1]+M.by+SEAT;M.cyv=0;hy=null}else{hy=t<3.35?TOP+13:TOP;cl=t>3.45?.30:-.06;cf=t>3.45?16:-4;w=t>3.45?6.5:5}}
 if(!die){if(hy!==null)spr(M,'cy',hy,w,.36,dt);spr(M,'cf',cf,w,.42,dt);spr(M,'cl',cl,w,.34,dt);spr(M,'cs',cs,w*.8,.24,dt)}
 const j=(chg?.5*ch*ch:bm?.7:0)*Math.sin(X.T*71),j2=(chg?.5*ch*ch:bm?.7:0)*Math.sin(X.T*83+1);
 // --- 6枚の塔
 for(let i=0;i<6;i++){const k=((i-front)%6+6)%6,side=[0,1,2,3,2,1][k],ha=[.5,.5,1.5,2.5,2.5,1.5][k];let to=.05+.055*Math.sin(X.T*1.15-k*1.047),wv=6.4,z=.36,sl=0,zz=1;
  if(M.wt<2.2){const u=M.wt-.14*k;to+=.42*Math.exp(-(((u-.35)/.20)**2))}
  if(IN){to=t<2.45?-.10:t<2.62+.05*k?-.16:t<3.45?.95:.10;wv=t<3.45?7.5:9;z=.34}
  else if(fan){if(k===0&&aim&&!M.adv){to=g>.98?-.17:1.50;wv=g>.98?14:8.4;z=g>.98?.6:.46;sl=g>.98?-5:hold?17:30;zz=g>.98?1:1.26}else if(M.last===i&&M.shot<.62){to=1.12;wv=6;z=.30;sl=9;zz=1.12}else if(aim)to+=(side===1?.52:side===2?.26:.10)*bow}
  else if(chg){const u=X.mt-.12*ha;to=u<0?-.12:[2.02,1.30,.42][ha-.5];wv=6.2;z=.40;if(ch>.86)sl=-5*smooth(.86,.95,ch)}
  else if(bm){to=[1.80,1.12,.30][ha-.5]+.03*Math.sin(X.T*60+i);wv=7;z=.30}
  else if(st){to=[2.45,2.05,1.25][ha-.5];wv=3.5+.25*(i%3);z=.10}
  if(!die){spr(M,'t'+i,to,wv,z,dt);spr(M,'s'+i,sl,sl<0?9:12,.46,dt);spr(M,'z'+i,zz,9,.6,dt)}}
 // --- 心臓と門。大きな光の前に、囲んだ塔の間を通ってこちらへせり出す
 let hf=0,hw=4.6;if(chg)hf=t0(X)<.35?-6:10+20*ch;if(bm)hf=16;if(st)hf=-8;if(aim)hf=4*bow;if(IN&&t>3.4)hf=12;if(!die)spr(M,'hf',hf,hw,.42,dt);
 if(bm&&!M.bm0){M.bm0=1;kick(M,1);note(M,'blast',c)}if(!bm)M.bm0=0;if(st&&!M.st0){M.st0=1;for(let i=0;i<6;i++)M['t'+i+'v']+=4.5+i%3;M.cyv+=34;M.clv-=.9;M.rkv-=.16;note(M,'crack',c)}if(!st&&M.st0){M.st0=0;note(M,'lock',M.cp);M.rkv+=.10}
 spr(M,'op',st||die?1:bm?.34:chg?.10+.10*ch:0,9,.40,dt);
 // --- 光の合図。板から板へ渡る。待つ間は6秒ごと、心臓が開く時はその場で
 M.wt+=dt;if(chg&&!M.ch0){M.ch0=1;M.wt=0;M.wd=front}if(!chg)M.ch0=0;if((M.wn-=dt)<=0&&!die&&!IN&&!st){M.wn=5.6;if(M.wt>2.4)M.wt=0}if(IN&&t>2.7&&!M.i0){M.i0=1;M.wt=0;M.wn=6}
 if(die)fall(M,X,f,dt,c);
 const bp=[c[0],c[1]+M.by,c[2]];M.bp=bp;M.bq=qmul(qmul(qaxis([S[0],0,S[2]],-M.rk),qaxis(F,M.rs)),qaxis(UP,M.bw));
 {M.cp=add([c[0],M.cy,c[2]],add(add(mul(F,M.cf+j),mul(S,(M.cx||0)+j2)),[0,0,0]));M.cq=qmul(qmul(qaxis([-S[0],0,-S[2]],M.cl),qaxis(F,M.cs)),qaxis(UP,M.cyr))}
 M.hp=[c[0]+F[0]*M.hf,0,c[2]+F[2]*M.hf]}
const t0=X=>X.mt||0;
// 撃った反動: 塔が跳ね上がり、冠が後ろへ押され、城ごと揺れる
function fire(M,f){const i=M.front??0;M.last=i;M.shot=0;M.adv=1;M['t'+i+'v']=(M['t'+i+'v']||0)-3.0;M['s'+i+'v']=(M['s'+i+'v']||0)-150;M.cfv-=48;M.clv-=.95;M.cyv+=9;M.rkv-=.055;note(M,'shot',tip(M,i),i)}
function kick(M,k){M.cfv-=70*k;M.clv-=1.5*k;M.cyv+=30*k;M.hfv-=60*k;M.rkv-=.13*k;for(let i=0;i<6;i++)M['t'+i+'v']-=3.2*k}
// 撃たれた時: 当たった側と反対へ揺れる
export const jolt=(X,p,k=1)=>{const M=X.M;if(!M?.F)return;const d=norm([p[0]-X.p[0],0,p[2]-X.p[2]]),a=d[0]*M.F[0]+d[2]*M.F[2],b=d[0]*M.S[0]+d[2]*M.S[2];M.rkv-=.07*k*a;M.rsv-=.07*k*b;M.cfv-=30*k*a;M.clv-=.55*k*a;M.csv-=.55*k*b;M.cyv-=8*k;for(let i=0;i<6;i++)M['t'+i+'v']+=(1.1+.5*(i%3))*k};
// --- 崩れる
function fall(M,X,f,dt,c){const t=X.t,F=M.F;if(!M.d0){M.d0=1;for(let i=0;i<6;i++){M['t'+i+'v']-=2.2;M['x'+i]=null}M.cyv+=26;M.dF=F;M.dir=M.cs>=0?1:-1;note(M,'crack',c)}
 // 固まる: 塔が内へ縮み、冠が一度浮いて止まる
 for(let i=0;i<6;i++){const k=DROP(i);if(t<k)spr(M,'t'+i,-.13,10,.5,dt);else if(!M['x'+i]){// 力が抜け、重さで垂れる
   const th=M['t'+i];if(!M['y'+i]){M['y'+i]=1;M['t'+i+'v']=.35;note(M,'hinge',tip(M,i,6),i)}M['t'+i+'v']+=(.7+3.4*Math.sin(Math.max(.1,th)))*dt;M['t'+i]+=M['t'+i+'v']*dt;if(M['t'+i]>1.75){const e=petal(i,M['t'+i],0);M['x'+i]={p:add(M.cp,qrot(M.cq,add(PV[i],e.o))),q:qmul(M.cq,e.q),v:add(mul(norm(add(qrot(M.cq,[Math.cos(BE[i]),0,Math.sin(BE[i])]),[0,.1,0])),17),[0,-9,0]),w:1.3,ax:qrot(M.cq,[Math.sin(BE[i]),0,-Math.cos(BE[i])]),t:0};M.csv+=.22*Math.sign(Math.sin(BE[i]-M.cyr)||1);note(M,'snap',M['x'+i].p,i)}}
  else{const x=M['x'+i];x.t+=dt;const sunk=x.p[1]<LAKE+4;if(sunk&&!x.s){x.s=1;note(M,'splash',[x.p[0],LAKE,x.p[2]],2)}x.v=sunk?mul(x.v,Math.exp(-2.6*dt)):add(x.v,[0,-42*dt,0]);if(sunk)x.v=add(x.v,[0,-16*dt,0]);x.w*=sunk?Math.exp(-1.6*dt):1;x.p=mad(x.p,x.v,dt);x.q=qmul(qaxis(x.ax,x.w*dt),x.q)}}
 // 冠: 支えを失って傾き、速くなりながら落ち、城壁へ当たって跳ね、横へ滑って沈む
 const seat=c[1]+M.by+SEAT-2;
 if(t<3.05){spr(M,'cy',TOP+(t<.8?7:-3*sat((t-.8)/2)),t<.8?9:3,.45,dt);spr(M,'cf',0,3,.4,dt);spr(M,'cl',.02,3,.3,dt);spr(M,'cs',M.dir*.10*smooth(1.6,3,t),2.4,.22,dt)}
 else{M.fv??=0;if(!M.hit){M.fv+=95*dt;M.cy-=M.fv*dt;spr(M,'cs',M.dir*.20,2.4,.3,dt);if(M.cy<=seat){M.hit=t;M.cy=seat;M.fv=-13;M.csv=M.dir*.55;M.rsv+=M.dir*.16;M.rkv+=.05;M.dv=-15;note(M,'impact',[c[0],c[1]+M.by+SEAT,c[2]],1)}}
  else{const u=t-M.hit;M.csv+=M.dir*(.20+.75*Math.max(0,u-.35))*dt;{const o=Math.abs(M.cs)-1.05;if(o>0)M.csv*=Math.exp(-dt*26*o)}M.cs+=M.csv*dt;M.cxv=(M.cxv||0)+M.dir*(4+95*Math.max(0,u-.25))*dt;M.cx=(M.cx||0)+M.cxv*dt;M.fv+=(Math.abs(M.cx)>34?70:26)*dt;M.cy-=M.fv*dt;const s2=Math.abs(M.cx)>34?-1e9:c[1]+M.by+SEAT-2;if(M.cy<s2){M.cy=s2;M.fv=Math.min(M.fv,0)}if(M.cy<LAKE+6&&!M.wet){M.wet=1;note(M,'splash',add(c,mul(M.S,M.cx)),5)}if(M.wet){M.fv=Math.min(M.fv,24+34*smooth(.9,1.7,u));M.cxv*=Math.exp(-1.5*dt);M.csv*=Math.exp(-1.2*dt)}}}
 // 城壁: 冠を受けて深く沈み、反対へ傾いてから、ゆっくり沈む
 if(!M.hit)spr(M,'by',-DEEP,5,.4,dt);else{const u=t-M.hit;M.dv+=(u<.5?(-DEEP-M.by-6)*30*dt:-(13+26*smooth(.7,1.5,u))*dt);M.dv*=Math.exp(-(1.5-.9*smooth(.7,1.5,u))*dt);M.by+=M.dv*dt;spr(M,'rs',M.dir*.12*smooth(.2,1.6,u),2.6,.35,dt)}
 // てっぺん: 当たった時に折れ、前へ倒れて落ちる
 if(M.hit){const u=t-M.hit;M.pk=Math.min(2.3,.25*u+1.15*u*u);M.pf=Math.max(0,u-.95)}}
