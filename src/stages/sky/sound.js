// 雲の上の面の効果音。放電・落雷・帯電のうなりはその場で合成し、金属と爆発は既にある音を重ねる
import{lerp,sat,rng}from'../../math.js';import{sounds}from'./mobs_look.js';
const R_=Math.random;let B=null,H=null;
const make=c=>{const R=c.sampleRate,buf=(sec,f)=>{const n=R*sec|0,b=c.createBuffer(1,n,R),d=b.getChannelData(0);f(d,n);let m=0;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));for(let i=0;i<n;i++)d[i]*=.9/m*Math.min(1,(n-i)/600);return b};
 // 放電: 細かくちぎれた火花の列。間隔がばらつくのが電気らしさ
 const zap=s=>buf(.30,(d,n)=>{const r=rng(s);let a=0,nx=0,lp=0,hp=0;for(let i=0;i<n;i++){const t=i/R;if(i>=nx){a=(.35+.65*r())*Math.exp(-t*7);nx=i+R*(.0012+.011*r()*r()*(1+t*7))}a*=.9935;const w=(r()*2-1)*a;lp+=(w-lp)*.55;hp+=(lp-hp)*.045;d[i]=Math.tanh(2.4*(lp-hp))+.30*Math.sin(6.2832*(118+40*Math.exp(-t*30))*t)*Math.exp(-t*16)}});
 // 雷鳴: 裂ける音のあと、低い転がりが遅れて何度か寄せる
 const thunder=s=>buf(3.0,(d,n)=>{const r=rng(s),W=[0,.10,.24,.5,.86,1.3].map(t=>[t+r()*.06,.5+.5*r(),1.7+2.5*r()]);let a=0,b=0,e=0,k=0,cr=0,nx=0;for(let i=0;i<n;i++){const t=i/R,w=r()*2-1;if(i>=nx&&t<.34){cr=(.5+.5*r())*Math.exp(-t*8);nx=i+R*(.001+.010*r())}cr*=.993;a+=(w-a)*.055;b+=(a-b)*.05;e+=(b-e)*.12;let g=0;for(const[q,h,v]of W)if(t>q)g+=h*Math.exp(-(t-q)*v)*Math.min(1,(t-q)*26);k+=(w*cr-k)*.6;d[i]=Math.tanh(e*30*g*1.2)*.8+k*.95}});
 return{zap:[1,2,3,4].map(zap),th:[11,12].map(thunder)}};
const play=(au,b,{g=.4,r=1,pan=0,delay=0,lp=0}={})=>{const c=au.c,m=au.m;if(!m||au.mute||c?.state!=='running')return;const s=c.createBufferSource(),v=c.createGain(),p=c.createStereoPanner();s.buffer=b;s.playbackRate.value=r;v.gain.value=g;p.pan.value=Math.max(-.9,Math.min(.9,pan));let o=s;if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o=s.connect(f)}o.connect(v).connect(p).connect(m.B.world||m.sum);s.start(c.currentTime+delay)};
const ok=au=>{if(!au.m||au.c?.state!=='running')return false;B||=make(au.c);return true};
export const zap=(au,o)=>ok(au)&&play(au,B.zap[R_()*4|0],{r:.92+R_()*.16,...o});
export const thunder=(au,o)=>ok(au)&&play(au,B.th[R_()*2|0],{r:.92+R_()*.14,...o});
// 帯電のうなり: 溜まるほど高く、6割を超えると二つの音がぶつかって震える
export function hum(au,e,over,dt){if(!ok(au))return;const c=au.c,t=c.currentTime;if(!H||H.c!==c){const o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';o2.type='sawtooth';f.type='bandpass';f.Q.value=3.2;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g).connect(au.m.B.world||au.m.sum);o.start();o2.start();H={c,o,o2,g,f}}
 const k=sat(e),hz=lerp(150,560,k*k),q=au.mute?0:(k<.05?0:.010+.030*k+(over?.035:0));H.o.frequency.setTargetAtTime(hz,t,.06);H.o2.frequency.setTargetAtTime(hz*(k>=.6?1.034:1.5),t,.06);H.f.frequency.setTargetAtTime(hz*lerp(3.2,6.5,k),t,.06);H.g.gain.setTargetAtTime(q,t,.08)}
export const hush=()=>{if(H)H.g.gain.setTargetAtTime(0,H.c.currentTime,.05)};
let MS=null;
export function sound(e,au,f){if((MS||=sounds(zap))(e,au))return true;const r=.94+R_()*.12;switch(e.t){
 case'ready':zap(au,{g:.30,r:1.25});au.f('gate_center',null,{rate:1.25,g:-1});return true;
 case'over_':au.f('warn_wall',null,{rate:1.35,g:3});zap(au,{g:.4,r:.8});zap(au,{g:.4,r:.9,delay:.4});zap(au,{g:.5,r:1.05,delay:.8});return true;
 case'discharge':zap(au,{g:.55,r:.72});au.f('launch',null,{rate:1.5,g:0});return true;
 case'arc':if(au.lim('arc',.04))zap(au,{g:.5,r:.85+.10*(e.i||0)});return true;
 case'zapn':thunder(au,{g:.34,r:1.35});au.f('blast_m',e.p,{rate:1.2*r,near:.3,g:0});return true;
 case'ward':if(au.lim('ward',.09))zap(au,{g:.13,r:1.7,lp:5200});return true;
 case'wardbreak':au.f('break_ice',e.p,{rate:.8*r,near:.2,g:7});zap(au,{g:.6,r:.6});thunder(au,{g:.40,r:1.1,delay:.05});return true;
 case'pole':if(au.lim('pole',.1)){au.f('warn_brake',null,{rate:1.55,g:0});zap(au,{g:.16,r:1.4,delay:.35});zap(au,{g:.24,r:1.55,delay:.70})}return true;
 case'strike':thunder(au,{g:e.self?.85:.55,r:e.self?.9:1.05});if(e.self)au.f('crash',null,{rate:1.2,g:3});return true;
 case'reveal':thunder(au,{g:.7,r:.72});au.f('pass_large',null,{rate:.40,g:5,delay:.1});au.f('spool',null,{rate:.7,g:2,delay:.25});return true;
 case'rodcharge':zap(au,{g:.34,r:.62});au.f('spool',e.p,{rate:1.15,near:.1,g:2});return true;
 case'gunfire':if(au.lim('gf',.06))au.f('blast_m',e.p,{rate:.8*r,near:.2,g:1});return true;
 case'shieldfall':au.f('break_ice',null,{rate:.5,g:8});thunder(au,{g:.8,r:.8});au.f('breach',null,{rate:.5,g:4,delay:.1});return true;
 case'secfall':au.f('blast_xl',e.p,{rate:.7,near:.12,g:6});au.f('debris_metal',e.p,{rate:.55,near:.15,g:6,delay:.2});return true;
 case'part':au.f('blast_xl',e.p,{rate:e.k==='rod'?1.1:.9,near:.18,g:3});au.f('debris_metal',e.p,{rate:.8,near:.2,g:4});if(e.k==='rod')zap(au,{g:.5,r:.55});return true;
 case'blow':if(au.lim('bl',.08))au.f('blast_l',e.p,{rate:r,near:.15,g:3});return true;
 case'break':au.f('blast_xl',null,{rate:.5,g:8});au.f('debris_metal',null,{rate:.42,g:8,delay:.3});thunder(au,{g:.8,r:.6});return true}
 return false}
