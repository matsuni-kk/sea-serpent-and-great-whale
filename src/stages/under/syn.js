// 地下だけの音を合成する。澄んだ結晶(ガラスの倍音)・割れる音・岩を掘る唸り・しずく・崩落。計算だけなので、別の作業スレッドで作る
import{SR,TAU,rand,buf,noise,bands,grains,modal,sub,map,lowpass,slap,fin,soft,loopNoise,loopSway,crackle,mixTo,rmsPeak}from'../../snddsp.js';
const N=1<<17,GL=[[1,1,1.25],[2.32,.42,.70],[4.25,.17,.34],[6.63,.055,.16]]; // ガラスの器の倍音 [比, 強さ, 余韻の秒]。高い成分は弱く短くして、耳に刺さらせない
const ring=(o,R,f0,{g=1,t=0,k=1,a=.0015,bend=0,n=4}={})=>{const s0=t*SR|0;for(const[r,A,D]of GL.slice(0,n))for(const e of[-1,1]){const f=f0*r*(1+e*.0011*r),d=D*k,p0=R()*TAU;let p=p0;for(let i=0;i<o.length-s0;i++){const u=i/SR;if(u>d*7)break;p+=TAU*f*(1+bend*u)/SR;o[s0+i]+=g*A*.5*Math.sin(p)*(1-Math.exp(-u/a))*Math.exp(-u/d)}}return o};
const cave=(x,R,g=.34,dur=1.1,lp=1500)=>slap(x,R,{n:16,dur,g,lp,pre:.07});
export const SYN={
 // 結晶が灯る: 指ではじいたような打点と、少しうなる澄んだ余韻
 chime:R=>{const o=buf(3);noise(o,R,{f:2400,f1:1500,fd:.01,q:1.2,g:.28,a:.0005,d:.006});ring(o,R,587*R.in(.995,1.005));ring(o,R,293.5,{g:.35,k:1.2,a:.012});return fin(cave(o,R,.30,1.2,1800),{out:.5})},
 // 灯った結晶が割れる前に張りつめる: 弓でこすったような響きが、震えを速めながら持ち上がる
 hum:R=>{const o=buf(.95);let p=0;for(const[r,A]of[[1,1],[2.32,.40],[4.25,.12]]){p=R()*6;let q=0;for(let i=0;i<o.length;i++){const u=i/SR,k=Math.min(1,u/.40),f=587*r*(1+.16*k*k);p+=TAU*f/SR;q+=TAU*(9+26*k)/SR;const e=u<.40?Math.pow(k,1.6):Math.exp(-(u-.40)/.09);o[i]+=A*Math.sin(p)*(1-.45*(.5+.5*Math.sin(q)))*e}}noise(o,R,{f:1500,f1:3000,fd:.3,q:5,g:.16,a:.25,d:.10});return fin(cave(o,R,.22,.5,2000),{out:.25,inn:.01})},
 // 結晶が割れる: 芯の一撃 → 大小の欠片が岩に当たって散る → 岩穴の返り
 shat:R=>{const o=buf(3.2);bands(o,R,[{f:3200,f1:1300,fd:.012,q:.6,g:1.1,a:.0004,d:.014},{f:760,f1:360,fd:.05,q:.8,g:.9,a:.001,d:.070},{f:210,f1:110,fd:.1,q:.8,g:.9,a:.002,d:.13}]);sub(o,{f0:120,f1:48,fd:.05,d:.16,g:.7});const m=buf(3.2);modal(m,R,{n:42,f:[700,4200],d:[.30,.05],hits:[[0,1],[.035,.7],[.09,.5],[.16,.45]],tilt:.8});mixTo(o,m,.85);for(let i=0;i<26;i++){const u=Math.pow(R(),1.6);ring(o,R,R.log(900,3000),{g:.16*(1-u)*R.in(.4,1.2),t:.03+u*1.15,k:R.in(.05,.16),n:2})}grains(o,R,{n:90,t0:.05,t1:1.4,p:1.8,f:[1200,4600],q:[2,6],d:[.003,.016],g:.36,fall:1.4});return fin(cave(soft(o,1.6),R,.36,1.4,1400),{out:.7})},
 // 光の槍が飛ぶ: 落ちる光の線と、澄んだ尾
 lance:R=>{const o=buf(1.5);noise(o,R,{f:2100,f1:520,fd:.10,q:6,g:.9,a:.002,d:.10});noise(o,R,{f:1500,f1:380,fd:.12,q:2,g:.5,a:.003,d:.11});ring(o,R,880,{g:.5,k:.30,bend:-.35});return fin(cave(o,R,.26,.8,1700),{out:.4})},
 // 岩の壁を破って出る: 裂け目・重い一撃・崩れ落ちる岩
 burst:R=>{const o=buf(4.6);const H=[[0,1.1],[.06,.8],[.15,.7],[.31,.5]];for(const[t,a]of H)bands(o,R,[{f:105,f1:48,fd:.25,g:a*1.3,a:.003,d:.34,t,q:.8},{f:330,f1:130,fd:.14,g:a,a:.002,d:.18,t,q:.8},{f:1200,f1:460,fd:.05,g:a*.55,a:.001,d:.055,t}]);sub(o,{f0:84,f1:26,fd:.2,a:.004,d:.8,g:1.3});grains(o,R,{n:210,t0:.10,t1:3.2,p:1.7,f:[180,1900],q:[1,3],d:[.008,.05],g:.62,fall:1.1});noise(o,R,{f:240,f1:90,fd:1.2,q:.6,g:.55,a:.10,d:.9,am:[9,.5]});crackle(o,.25);return fin(slap(soft(o,2),R,{n:20,dur:1.8,g:.36,lp:800,pre:.09}),{out:.9})},
 // 岩が剥がれて落ちる(小)
 rock:R=>{const o=buf(1.9);bands(o,R,[{f:420,f1:170,fd:.06,g:1,a:.001,d:.07,q:.9},{f:1500,f1:700,fd:.02,g:.6,a:.0006,d:.022},{f:130,f1:75,fd:.1,g:.9,a:.002,d:.13}]);grains(o,R,{n:60,t0:.05,t1:1.3,p:1.6,f:[260,2200],q:[1,3],d:[.006,.03],g:.6,fall:1.2});return fin(cave(soft(o,1.5),R,.32,1,900),{out:.4})},
 // しずく: 水面を打って音程が跳ね上がり、穴に響く
 drip:R=>{const o=buf(1.6),f0=R.in(620,1150);let p=0;for(let i=0;i<SR*.14;i++){const u=i/SR,f=f0*(1+.75*Math.min(1,Math.max(0,u-.012)/.05));p+=TAU*f/SR;o[i]+=Math.sin(p)*(1-Math.exp(-u/.002))*Math.exp(-u/.026)}noise(o,R,{f:2600,q:1,g:.16,a:.0005,d:.004});return fin(slap(o,R,{n:12,dur:1.1,g:.46,lp:2400,pre:.10}),{out:.5})},
 // 口を開く: 鋼の刃が擦れて開き、熱い息が吹き出す
 maw:R=>{const o=buf(1.9);for(const[f,f1,g,t]of[[210,330,1,0],[388,520,.6,.05],[690,840,.3,.09]])noise(o,R,{f,f1,fd:.35,q:18,g,a:.05,d:.28,t,am:[23,.8]});bands(o,R,[{f:140,f1:320,fd:.4,g:.9,a:.16,d:.36,t:.1},{f:600,f1:1500,fd:.4,g:.45,a:.20,d:.34,t:.12}]);sub(o,{f0:62,f1:40,fd:.3,a:.05,d:.5,g:.7});modal(o,R,{n:16,f:[160,1500],d:[.35,.05],hits:[[.02,.7],[.30,.9]],g:.5});return fin(cave(soft(o,1.6),R,.28,.9,900),{out:.4})}};
const VAR={chime:2,hum:2,shat:3,lance:3,burst:2,rock:4,drip:4,maw:2};
const wrap=(n,f)=>{for(let i=0;i<N;i++)f(i,i/N*TAU*n)}; // 1周にちょうどn回うねる
// 鳴り続ける音: 掘る唸り・空で回る錐・滝・崩落・穴の風
export const LOOPS={
 bore:R=>{const x=loopNoise(R,N,[[42,-6],[75,0],[150,-1],[330,-5],[900,-11],[2300,-19]]),y=loopNoise(R,N,[[300,-24],[620,-6],[1300,0],[2600,-9]]),m=loopSway(R,N,5,.5);wrap(30,(i,a)=>{const t=Math.pow(.5+.5*Math.sin(a),2.2);x[i]=x[i]*(.45+.85*t)+y[i]*.42*Math.pow(.5+.5*Math.sin(a*3+.7),5)*m[i]});return crackle(x,.5)},
 spin:R=>{const x=loopNoise(R,N,[[110,-24],[180,-3],[230,-20],[355,-8],[420,-24],[545,-13],[800,-26],[1500,-22]]),y=loopNoise(R,N,[[600,-20],[1100,-2],[1900,-8],[3600,-22]]);wrap(60,(i,a)=>{x[i]=x[i]*(.75+.35*Math.sin(a))+y[i]*.26*Math.pow(.5+.5*Math.sin(a),3)});return x},
 fall:R=>{const x=loopNoise(R,N,[[120,-12],[320,-3],[760,0],[1700,-4],[4200,-14]]),m=loopSway(R,N,3,.18);for(let i=0;i<N;i++)x[i]*=m[i];return x},
 crumble:R=>{const x=loopNoise(R,N,[[34,-3],[60,0],[120,-3],[300,-10],[900,-19]]),m=loopSway(R,N,2.4,.7),g=buf(N/SR);grains(g,R,{n:150,t0:0,t1:N/SR-.2,p:1,f:[160,1500],q:[1,3],d:[.01,.05],g:1.1,fall:0});for(let i=0;i<N;i++)x[i]=x[i]*m[i]+g[i];return x},
 wind:R=>{const x=loopNoise(R,N,[[70,-9],[160,-3],[300,0],[430,-7],[900,-20]]),m=loopSway(R,N,.6,.5);for(let i=0;i<N;i++)x[i]*=m[i];return x}};
const lev=x=>{const k=.25/(rmsPeak(x)||1);let p=0;for(const v of x)p=Math.max(p,Math.abs(v*k));const g=p>1.3?k*1.3/p:k;for(let i=0;i<x.length;i++)x[i]*=g;return x},lrms=x=>{let e=0,p=0;for(const v of x)e+=v*v;let g=.16/Math.sqrt(e/x.length);for(const v of x)p=Math.max(p,Math.abs(v*g));if(p>1.1)g*=1.1/p;for(let i=0;i<x.length;i++)x[i]*=g;return x};
export function*cook(){for(const k in LOOPS)yield['L',k,lrms(LOOPS[k](rand('under-L-'+k)))];const mx=Math.max(...Object.values(VAR));for(let v=0;v<mx;v++)for(const k in VAR)if(v<VAR[k])yield['S',k,lev(SYN[k](rand('under-'+k+v)))]}
void map;void lowpass;
