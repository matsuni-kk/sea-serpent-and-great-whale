// 海の中の音をその場で合成する。泡のはじけ・水を伝わる一撃・深い所で潰れる音・探信音・外殻のきしみ・熱水のうなり
import{SR,rand,buf,noise,bands,grains,modal,sub,map,lowpass,slap,fin,soft,loopNoise,loopSway,crackle,mixTo,rmsPeak}from'../../snddsp.js';
import{clamp,sub as vsub,len,dot,qrot,sat}from'../../math.js';
const Rn=Math.random,dB=v=>Math.pow(10,v/20),N=1<<17,TAU=6.2831853;
// 泡の一粒: 縮んで鳴る正弦。終わりへ向けて少し高くなる
const bub=(o,R,{n,t0=0,t1,f=[180,1100],d=[.012,.07],g=.4,p=1.2,fall=1})=>{for(let i=0;i<n;i++){const u=Math.pow(R(),p),t=t0+(t1-t0)*u,F=R.log(f[0],f[1]),D=R.log(d[1],d[0]*(1+0))*Math.pow(f[0]/F,.35),a=g*Math.pow(1-u,fall)*R.in(.3,1),s=t*SR|0,m=Math.min(o.length-s,D*6*SR|0),up=R.in(.06,.34);let ph=0;for(let j=0;j<m;j++){const v=j/SR,e=(1-Math.exp(-v/.0012))*Math.exp(-v/D);ph+=TAU*F*(1+up*(1-Math.exp(-v/D)))/SR;o[s+j]+=Math.sin(ph)*a*e}}return o};
// 水中のこだま: 高い音から先に消える
const echo=(o,R,k=.3,lp=700,dur=1.4)=>slap(o,R,{n:16,dur,g:k,lp,pre:.05});
export const SYN={
 // 浅い側の爆発: 低い膨らみのあと、大きな泡がごぼごぼと崩れて昇る
 wide:R=>{const o=buf(2.6);sub(o,{f0:88,f1:30,fd:.16,a:.010,d:.46,g:1.1});bands(o,R,[{f:120,f1:62,fd:.4,g:1.2,a:.012,d:.42,q:.8},{f:300,f1:130,fd:.3,g:.9,a:.014,d:.30,q:.7},{f:760,f1:300,fd:.2,g:.45,a:.010,d:.20,q:.7}]);bub(o,R,{n:34,t0:.10,t1:1.1,f:[70,240],d:[.03,.10],g:.55});bub(o,R,{n:120,t0:.16,t1:2.2,f:[260,1500],g:.20,p:1.4});return fin(echo(soft(o,1.7),R,.28,620),{out:.4})},
 // 深い側の爆発: 吸い込む一瞬の間のあと、硬く短い一撃。高い鳴りが細く残る
 snap:R=>{const o=buf(1.5),T=.055;noise(o,R,{f:420,f1:2600,fd:.05,q:1.6,g:.5,a:.05,d:.02});map(o,(v,t)=>t<T?v*Math.pow(t/T,2):v*Math.exp(-(t-T)/.004));const h=buf(1.5);sub(h,{f0:190,f1:44,fd:.045,a:.001,d:.22,g:1.3});noise(h,R,{f:3200,f1:900,fd:.012,q:.6,g:1.1,a:.0004,d:.014});bands(h,R,[{f:520,f1:210,fd:.05,g:1.1,a:.0008,d:.07,q:.8},{f:1300,f1:640,fd:.03,g:.7,a:.0006,d:.035,q:.8}]);modal(h,R,{n:16,f:[640,3400],d:[.34,.05],hits:[[0,1]],g:.35});crackle(h,.5);const s=T*SR|0;for(let i=0;i<h.length-s;i++)o[i+s]+=h[i];bub(o,R,{n:26,t0:.12,t1:.8,f:[500,2600],g:.10,p:1.5});return fin(echo(soft(o,2),R,.34,1500,.9),{out:.3})},
 // 探信音: 敵が狙いを付けた合図。水の中を往復して返る
 ping:R=>{const o=buf(1.5),F=1240*R.in(.985,1.015);for(const[t,g]of[[0,1],[.34,.30],[.71,.12]]){const s=t*SR|0;for(let i=0;i<o.length-s;i++){const u=i/SR,e=(1-Math.exp(-u/.003))*Math.exp(-u/.15);if(u>1)break;o[s+i]+=g*e*(Math.sin(TAU*F*u*(1-.012*u))+.28*Math.sin(TAU*F*2.01*u)*Math.exp(-u/.05))}}return fin(o,{out:.2})},
 // 発射管: 圧した空気が抜ける
 tube:R=>{const o=buf(1.1);sub(o,{f0:120,f1:52,fd:.05,a:.003,d:.13,g:1});noise(o,R,{f:900,f1:360,fd:.16,q:.6,g:.8,a:.006,d:.17});bub(o,R,{n:70,t0:.04,t1:.9,f:[240,1500],g:.26,p:1.5});return fin(echo(soft(o,1.5),R,.2,900,.6),{out:.2})},
 // 外殻のきしみ: 引っかかっては滑る。高さがゆっくり落ちる
 creak:R=>{const o=buf(2.8),k=R.in(.8,1.2);for(const[f,f1,g,t,d]of[[128,84,1,0,.9],[243,176,.8,.10,.8],[418,300,.6,.32,.6],[760,540,.3,.5,.4]])noise(o,R,{f:f*k,f1:f1*k,fd:.9,q:26,g,a:.16,d,t,am:[17*k,.75]});const m=buf(2.8),H=[];let t=.05;while(t<1.7){H.push([t,R.in(.3,1)]);t+=R.in(.05,.32)}modal(m,R,{n:20,f:[150,1300],d:[.5,.05],hits:H,g:.7});mixTo(o,m,.8);return fin(echo(lowpass(o,1900,1),R,.4,700),{out:.6,inn:.03})},
 // 触手が水を裂いて横切る
 sweep:R=>{const o=buf(1.9);for(const[f,g]of[[70,1.2],[150,1],[340,.7],[900,.28]])noise(o,R,{f:f*.7,f1:f*1.5,fd:.7,q:.8,g,a:.001,d:9,am:[8,.3]});map(o,(v,t)=>{const u=(t-.55)/(t<.55?.30:.42);return v*Math.exp(-u*u)});bub(o,R,{n:80,t0:.45,t1:1.7,f:[160,1100],g:.22});return fin(soft(o,1.3),{out:.3,inn:.04})},
 // 熱水が噴き上がる
 vent:R=>{const o=buf(2.4);bands(o,R,[{f:90,f1:190,fd:.2,g:1.2,a:.05,d:.8,q:.8},{f:260,f1:620,fd:.25,g:1,a:.06,d:.7,q:.7},{f:1100,f1:1700,fd:.3,g:.4,a:.08,d:.5,q:.5}]);map(o,(v,t)=>v*(1+.35*Math.sin(TAU*19*t+3*Math.sin(TAU*3.3*t))));bub(o,R,{n:150,t0:.03,t1:2,f:[110,900],g:.24});return fin(soft(o,1.6),{out:.6})},
 // 外殻が水圧に負けて内側へ潰れる
 implode:R=>{const o=buf(6),H=[[0,.9],[.12,.6],[.3,.9],[.44,.6]];modal(o,R,{n:40,f:[60,1500],d:[1.1,.06],hits:H,g:.9});const s=buf(6);noise(s,R,{f:90,f1:900,fd:.5,q:.9,g:1.2,a:.5,d:.4});map(s,(v,t)=>t<.62?v*Math.pow(t/.62,3):0);mixTo(o,s,1.2);const b=buf(5.3);sub(b,{f0:110,f1:21,fd:.22,a:.002,d:1.1,g:1.7});bands(b,R,[{f:80,f1:42,fd:.8,g:1.5,a:.004,d:1.1,q:.8},{f:230,f1:95,fd:.5,g:1.2,a:.004,d:.7,q:.8},{f:800,f1:260,fd:.2,g:.8,a:.002,d:.26,q:.7}]);crackle(b,.5);bub(b,R,{n:60,t0:.4,t1:4,f:[50,220],d:[.05,.14],g:.5});bub(b,R,{n:200,t0:.3,t1:4.6,f:[200,1400],g:.18});const k=.62*SR|0;for(let i=0;i<b.length&&i+k<o.length;i++)o[i+k]+=b[i];return fin(echo(soft(o,2),R,.35,600,1.9),{out:1.2})}};
const VAR={wide:3,snap:3,ping:1,tube:2,creak:3,sweep:2,vent:2,implode:1};
// 鳴り続ける音: 水の圧(深いほど太く低い)・熱水の柱・機体をこする泡
export const LOOPS={press:R=>{const x=loopNoise(R,N,[[28,-4],[52,0],[95,-5],[210,-16],[600,-30],[2000,-48]]),m=loopSway(R,N,.22,.4);for(let i=0;i<N;i++)x[i]*=m[i];return x},boil:R=>{const x=loopNoise(R,N,[[60,-4],[150,0],[420,-5],[1200,-15],[4000,-32]]),m=loopSway(R,N,9,.45);for(let i=0;i<N;i++)x[i]*=m[i];return x},fizz:R=>{const x=loopNoise(R,N,[[200,-22],[600,-8],[1500,-2],[3600,-5],[9000,-20]]),m=loopSway(R,N,14,.35);for(let i=0;i<N;i++)x[i]*=m[i];return x}};
const lev=x=>{const k=.25/(rmsPeak(x)||1);let p=0;for(const v of x)p=Math.max(p,Math.abs(v*k));const g=p>1.4?k*1.4/p:k;for(let i=0;i<x.length;i++)x[i]*=g;return x},lrms=x=>{let e=0;for(const v of x)e+=v*v;const g=.16/Math.sqrt(e/x.length);for(let i=0;i<x.length;i++)x[i]*=g;return x};
export function*cook(){for(const k in LOOPS)yield['L',k,lrms(LOOPS[k](rand('deep-L-'+k)))];const mx=Math.max(...Object.values(VAR));for(let v=0;v<mx;v++)for(const k in VAR)if(v<VAR[k])yield['S',k,lev(SYN[k](rand('deep-'+k+v)))]}
let G=null;const B={},L={};
const ready=au=>{const c=au?.c;if(!au?.m||c?.state!=='running')return false;if(!G){G=cook();const step=()=>{const r=G.next();if(r.done)return;const[t,k,x]=r.value,b=c.createBuffer(1,x.length,SR);b.copyToChannel(x,0);if(t==='L'){const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=900;g.gain.value=0;s.connect(f).connect(g).connect(au.m.B.world||au.m.sum);s.start();L[k]={s,f,g}}else(B[k]||=[]).push(b);setTimeout(step,30)};step()}return true};
// 1回の音。水の中は遠くまで届くが、高い音から先に消える。まだ作り終えていなければ false
export function one(au,k,p,{g=0,rate=1,near=.45,delay=0,lp=9000,pan=0}={}){if(au.mute||!ready(au)||!B[k])return false;const c=au.c;let d=0;if(p&&au.cam){const v=vsub(p,au.cam.p);d=len(v)||1;pan=clamp(dot(v,qrot(au.cam.q,[1,0,0]))/d*.9,-.8,.8);d*=near}
 const s=c.createBufferSource(),a=c.createGain(),f=c.createBiquadFilter(),q=c.createStereoPanner();s.buffer=B[k][Rn()*B[k].length|0];s.playbackRate.value=rate*(.95+Rn()*.1);a.gain.value=dB(g)/(1+Math.pow(d/210,1.2));f.type='lowpass';f.frequency.value=Math.max(300,Math.min(lp,lp*Math.exp(-d/260)));q.pan.value=pan;s.connect(f).connect(a).connect(q).connect(au.m.B.world||au.m.sum);s.start(c.currentTime+delay+Math.min(.25,d/1500));return true}
// 毎コマ: 深さで水の圧の太さを、熱水の近さと自機の速さで残りの2つを動かす
export function flowing(au,f,vents,on){if(!ready(au))return;const t=au.c.currentTime,m=on&&!au.mute?1:0,set=(k,v,lp,r)=>{const o=L[k];if(!o)return;o.g.gain.setTargetAtTime(v*m,t,.12);o.f.frequency.setTargetAtTime(lp,t,.15);if(r)o.s.playbackRate.setTargetAtTime(r,t,.3)};const D=sat((900-(f.p?.[1]??900))/520),lo=sat(-(f.h||0)/16);let V=0;for(const[ds,v]of vents||[])V=Math.max(V,sat(v.q)*(.25+.75*sat(v.q-1))*sat(1-Math.abs(ds)/320));
 set('press',.16+.30*D+.22*lo,260+520*(1-D),1.12-.30*D-.12*lo);set('boil',.62*V,420+900*V,.9+.2*V);set('fizz',.05+.13*(f.boost||0),1400+2600*(f.boost||0)+900*(1-D),1)}
