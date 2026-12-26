// 火山の効果音。その場で波形を作る(曲は作らない)。溶岩は低く重い音、皮の割れは乾いた短い音、火竜は喉の響きを持つ声
import{sub,dot,len,qrot,clamp}from'../../math.js';
const B={},R=Math.random;
// 1極の低域通過と共鳴
const lp=(k)=>{let y=0;return x=>y+=(x-y)*k},res=(f,q,sr)=>{const w=6.28319*f/sr,r=Math.exp(-w/(2*q)),a=2*r*Math.cos(w),b=-r*r;let y=0,z=0;return x=>{const v=x*(1-r)+a*y+b*z;z=y;y=v;return v}};
const MK={
 // 皮が抜ける: 乾いた割れ2発と、下からの突き上げ
 crack:[.7,sr=>{const a=res(1900,3,sr),b=res(620,4,sr);let p=0;return t=>{const n=R()*2-1,e=Math.exp(-t*60)+.7*Math.exp(-Math.max(0,t-.045)*70)*(t>.045),q=n*e;p+=(48+90*Math.exp(-t*14))/sr;return a(q)*5+b(q)*5+Math.sin(6.28319*p)*Math.exp(-t*7)*.8}}],
 // 1秒の溜め: 泡立ちが速くなり、音程が上がる
 swell:[1.05,sr=>{let p=0,nx=0,f=300,g=0;const l=lp(.05);return t=>{if(t>nx){nx=t+.11-.075*t+R()*.03;f=150+260*t+R()*170;g=1;p=0}g*=1-26/sr;p+=f*(1+(1-g)*.8)/sr;return Math.sin(6.28319*p)*g*.55*(.4+t)+l(R()*2-1)*2.4*t*t}}],
 // 柱が噴く: 低い轟きと、噴き出す荒い息
 erupt:[2.7,sr=>{const a=lp(.012),a2=lp(.02),b=res(190,1.2,sr),c=lp(.25);let p=0;return t=>{const n=R()*2-1,e=Math.min(1,t*22)*(t<1.7?1:Math.exp(-(t-1.7)*3.4)),fl=.75+.25*Math.sin(t*41+3*Math.sin(t*13));p+=(34+70*Math.exp(-t*9))/sr;return a2(a(n))*26*e+b(n)*2.2*e*fl+c(n)*.16*e*fl+Math.sin(6.28319*p)*Math.exp(-t*2.1)*.95}}],
 // 冷えて固まる
 cool:[1.6,sr=>{const h=lp(.5);let g=0,q=0;const c=res(2600,6,sr);return t=>{const n=R()*2-1;if(R()<18/sr*Math.exp(-t))g=1;g*=1-240/sr;q=n-h(n);return q*.30*Math.exp(-t*2.6)*Math.min(1,t*30)+c(n*g)*4}}],
 // 石の柱が折れる
 snap:[1.7,sr=>{const a=res(420,2,sr),b=lp(.03);let g=0,p=0;return t=>{const n=R()*2-1;if(R()<(60*Math.exp(-t*2.5))/sr)g=.5+R()*.5;g*=1-90/sr;p+=(40+60*Math.exp(-t*10))/sr;return a(n*(g+Math.exp(-t*30)*1.4))*7+b(n)*3*Math.exp(-t*2.4)+Math.sin(6.28319*p)*Math.exp(-t*5)*.7}}],
 // 火竜の声: 喉の振動を3つの響きに通し、うなりを混ぜる
 roar:[2.6,sr=>{const F=[res(310,5,sr),res(690,6,sr),res(1450,7,sr)],l=lp(.10);let p=0,q=0;return t=>{const e=Math.min(1,t*7)*(t<1.6?1:Math.exp(-(t-1.6)*3.2)),f=(62+58*Math.max(0,Math.sin(Math.min(1,t/1.5)*3.1415))**.8)*(1+.05*Math.sin(t*31)+.03*(R()-.5));p+=f/sr;q+=f*.503/sr;const s=((p%1)*2-1)*.7+((q%1)*2-1)*.6+(R()*2-1)*.55,x=l(s)*.8+s*.2;return(F[0](x)*3.4+F[1](x)*2.6+F[2](x)*1.7+Math.sin(6.28319*q)*.35)*e}}],
 // 焼けた時の悲鳴
 scream:[1.9,sr=>{const F=[res(520,5,sr),res(1250,7,sr),res(2500,8,sr)];let p=0;return t=>{const e=Math.min(1,t*30)*Math.exp(-Math.max(0,t-.7)*2.8),f=(165+230*Math.exp(-t*2.4))*(1+.07*Math.sin(t*47));p+=f/sr;const s=((p%1)*2-1)+(R()*2-1)*.8;return(F[0](s)*2.6+F[1](s)*2.6+F[2](s)*1.7)*e}}],
 // 溶けた塊が跳ねる
 splash:[1.0,sr=>{const a=lp(.06),b=res(260,2,sr);return t=>{const n=R()*2-1;return a(n)*3.4*Math.exp(-t*5)*Math.min(1,t*40)+b(n)*2.6*Math.exp(-t*8)}}],
 // 冷えた鱗に弾がはね返る
 clank:[.22,sr=>{const a=res(1720,16,sr),b=res(2590,18,sr);return t=>{const n=(R()*2-1)*Math.exp(-t*160);return a(n)*13+b(n)*9}}],
 // 雷
 thunder:[3.4,sr=>{const a=lp(.014),b=lp(.2);let g=1;return t=>{const n=R()*2-1;if(R()<5/sr)g=.6+R()*.8;g+=(.25-g)*3/sr;return a(n)*15*g*Math.exp(-t*1.1)*Math.min(1,t*60)+b(n)*.5*Math.exp(-t*16)}}],
 // 火砕流の唸り(4秒でつながる)
 surge:[4,sr=>{const a=lp(.009),b=res(120,1.2,sr);return t=>{const n=R()*2-1,w=Math.max(0,Math.sin(3.14159*t/4))**.5;return(a(n)*13+b(n)*1.7*(.7+.3*Math.sin(t*9)))*w}}]};
const buf=(au,k,v)=>{const key=k+v;if(B[key])return B[key];const c=au.c,sr=c.sampleRate,[L,mk]=MK[k],n=L*sr|0,b=c.createBuffer(1,n,sr),d=b.getChannelData(0),f=mk(sr);let m=0;for(let i=0;i<n;i++){d[i]=f(i/sr);m=Math.max(m,Math.abs(d[i]))}const g=.85/(m||1);for(let i=0;i<n;i++)d[i]*=g*Math.min(1,(n-i)/(sr*.03));return B[key]=b};
// 遊びが止まらないよう、最初の操作のあと少しずつ作っておく
let W=0;export const warm=au=>{if(W||!au.c)return;W=1;const Q=Object.keys(MK).flatMap(k=>k==='surge'||k==='thunder'?[[k,0]]:[[k,0],[k,1]]);const go=()=>{const q=Q.shift();if(!q)return;try{buf(au,...q)}catch{}setTimeout(go,60)};go()};
// 低い音だけでは遠くでこもるので、噴き出し・割れ・石の明るい層を共通の素材から重ねる
const TOP={erupt:[['launch',{rate:.72,g:3}],['break_rock',{rate:.66,g:-1}]],snap:[['break_rock',{rate:.62,g:3}],['debris_rock',{rate:.8,g:4,delay:.12}]],surge:[['breach',{rate:.62,g:1}],['debris_rock',{rate:.7,g:5,delay:.3}]],splash:[['impact',{rate:.6,g:4}],['debris_rock',{rate:1.3,g:1}]],thunder:[['blast_l',{rate:.72,g:-8}]]};
export function play(au,k,p,{g=0,rate=1,near=.5,delay=0}={}){if(k==='roar'||k==='scream'){au.f('roar',p,{near:Math.min(near,.2),delay,rate:rate*(k==='scream'?1.32:1),g:g-(k==='scream'?6:5)});return null}for(const[q,o]of TOP[k]||[])au.f(q,p,{...o,near:near*.8,delay:delay+(o.delay||0),rate:o.rate*Math.sqrt(rate),g:o.g+g*.6-3});const m=au.m,c=au.c;if(!m||au.mute||c?.state!=='running')return null;try{let pan=0,d=0;if(p&&au.cam){const v=sub(p,au.cam.p);d=len(v)||1;pan=clamp(dot(v,qrot(au.cam.q,[1,0,0]))/d,-.9,.9);d*=near}
  const s=c.createBufferSource(),G=c.createGain(),P=c.createStereoPanner(),f=c.createBiquadFilter();s.buffer=buf(au,k,MK[k][0]>3?0:R()*2|0);s.playbackRate.value=rate*(.96+R()*.08);G.gain.value=.55*Math.pow(10,g/20)/(1+d/90);P.pan.value=pan;f.type='lowpass';f.frequency.value=clamp(16000/(1+d/120),900,16000);s.connect(f).connect(G).connect(P).connect(m.B.world||m.sum);s.start(c.currentTime+delay);return s}catch(e){au.fail?.(k,e);return null}}
