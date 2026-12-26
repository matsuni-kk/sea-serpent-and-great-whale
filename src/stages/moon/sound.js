// 月面の効果音。空気がないので、離れた爆発は低くこもらせ、機体に伝わる音(瓦礫が弾を受ける・砂粒が当たる・巨砲の電磁のうなり)だけをはっきり鳴らす
import{rng}from'../../math.js';import{HUSK}from'../../feel.js';import{PODS}from'./road.js';
const R_=Math.random;let B=null;
const make=c=>{const R=c.sampleRate,buf=(sec,f)=>{const n=R*sec|0,b=c.createBuffer(1,n,R),d=b.getChannelData(0);f(d,n);let m=1e-6;for(let i=0;i<n;i++)m=Math.max(m,Math.abs(d[i]));for(let i=0;i<n;i++)d[i]*=.9/m*Math.min(1,(n-i)/500);return b};
 // 機体を叩く音: 金属の胴の鳴り(いくつかの固有の高さ)と、当たった瞬間の硬い音
 const knock=(s,hz,len)=>buf(len,(d,n)=>{const r=rng(s),M=[1,1.58,2.24,2.92,4.1,5.43].map((q,i)=>[hz*q*(1+.05*(r()-.5)),(1/(1+i*.65))*(.7+.6*r()),(5+i*4.2)/len*.62,r()*6.28]);let lp=0;for(let i=0;i<n;i++){const t=i/R,w=r()*2-1;lp+=(w-lp)*.34;let o=lp*Math.exp(-t*95)*1.3+(w-lp)*Math.exp(-t*420)*.8;for(const[h,a,k,p]of M)o+=Math.sin(6.2832*h*t+p)*a*Math.exp(-t*k)*.55;d[i]=Math.tanh(o*1.25)}});
 // 砂粒と小石が外板に当たる: まばらな粒の列
 const patter=s=>buf(1.15,(d,n)=>{const r=rng(s),G=[];for(let t=.02;t<1.02;){t+=.004+.055*r()*r()*(1+t*1.6);G.push([t*R|0,(.25+.75*r()*r())*Math.exp(-t*2.0),900+r()*3300,r()<.18])}for(const[i0,a,h,big]of G){const L=R*(big?.05:.016)|0,f=big?h*.22:h;for(let i=0;i<L&&i0+i<n;i++){const t=i/R;d[i0+i]+=a*(big?1.5:1)*(Math.sin(6.2832*f*t)*Math.exp(-t*(big?90:320))+(r()*2-1)*.5*Math.exp(-t*900))}}});
 // 線輪の通電: 5つの節が根元から順に入り、そのたびに唸りが一段上がる
 const coil=(len,top)=>buf(len,(d,n)=>{let p=0,p2=0,lp=0;const N=5;for(let i=0;i<n;i++){const t=i/R,u=t/len,k=Math.min(N-1,Math.floor(u*N*1.05)),f0=(u*N*1.05-k),hz=92*Math.pow(top,k/(N-1))*(1+.05*Math.min(1,f0*3));p+=hz/R;p2+=hz*1.012/R;const s=(p%1)*2-1,s2=(p2%1)*2-1,am=.35+.65*Math.exp(-f0*2.6);lp+=((s+s2)*.5-lp)*(.05+.16*u);const cl=Math.exp(-f0*30)*Math.sin(6.2832*(160+k*40)*t);d[i]=(Math.tanh(lp*2.4)*am*(.35+.65*u)+cl*.55)*Math.min(1,t*30)*(u>.97?(1-u)/.03:1)}});
 // 足元から来る一撃: 低く落ちる音と、遅れて返る地鳴り
 const thud=s=>buf(1.5,(d,n)=>{const r=rng(s);let p=0,a=0,b=0;for(let i=0;i<n;i++){const t=i/R,w=r()*2-1;p+=(31+86*Math.exp(-t*13))/R;a+=(w-a)*.045;b+=(a-b)*.05;d[i]=Math.tanh(Math.sin(6.2832*p)*Math.exp(-t*4.2)*1.7+b*22*Math.exp(-t*2.3)*Math.min(1,t*16)+a*5*Math.exp(-t*36))}});
 return{kn:[knock(1,188,.42),knock(2,214,.40),knock(3,168,.46),knock(4,236,.38)],kb:[knock(7,84,.95),knock(8,97,.90)],pt:[patter(11),patter(12),patter(13)],co:coil(1.55,4.2),cl:coil(3.4,6.4),th:[thud(21),thud(22)]}};
const ok=au=>{if(!au.m||au.mute||au.c?.state!=='running')return false;B||=make(au.c);return true};
const play=(au,b,{g=.4,r=1,pan=0,delay=0,lp=0}={})=>{const c=au.c,s=c.createBufferSource(),v=c.createGain(),p=c.createStereoPanner();s.buffer=b;s.playbackRate.value=r;v.gain.value=g;p.pan.value=pan;let o=s;if(lp){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o=s.connect(f)}o.connect(v).connect(p).connect(au.m.B.world||au.m.sum);s.start(c.currentTime+delay)};
const one=(au,k,o={})=>{if(ok(au)){const L=B[k];play(au,Array.isArray(L)?L[R_()*L.length|0]:L,{r:.94+R_()*.12,...o})}};
// 遠い音: 距離を大きく見せて低くこもらせ、聞こえなくならないだけ持ち上げる
const far=(au,cue,p,o={})=>au.f(cue,p,{near:1.35,...o,g:(o.g||0)+6});
export function sound(e,au){const r=.94+R_()*.12;switch(e.t){
 // 瓦礫: 生まれる・弾を受ける・押し出す・砲弾になる
 case'cborn':far(au,'debris_rock',e.p,{rate:.8*r,g:0,near:.8});if(au.lim('cb0',.5))one(au,'pt',{g:.20,delay:.18});return true;
 case'cguard':if(au.lim('cg',.05))one(au,'kn',{g:.55,r:1.0+R_()*.25,pan:(R_()-.5)*.5});return true;
 case'bigguard':one(au,'kb',{g:.62,r:1.0});one(au,'th',{g:.50,r:1.15});one(au,'pt',{g:.42,delay:.10});au.f('debris_rock',null,{rate:.9*r,g:4});return true;
 case'cpush':if(au.lim('cp',.07))one(au,'kn',{g:.24,r:1.55,pan:(R_()-.5)*.3});return true;
 case'cgo':one(au,'kb',{g:.34,r:1.45});au.f('release',null,{rate:1.0*r,g:0});return true;
 case'cshell':one(au,'kb',{g:.55,r:1.2});one(au,'th',{g:.40,r:1.5});au.f('launch',null,{rate:1.0,g:3});au.f('release',null,{rate:.8,g:2});return true;
 case'cback':one(au,'kb',{g:.45,r:1.6});au.f('launch',null,{rate:1.3,g:2});au.f('gate_center',null,{rate:1.4,g:1});return true;
 case'chit':au.f('break_rock',e.p,{rate:(e.big?.8:1.15)*r,near:.25,g:e.big?4:0});far(au,e.big?'blast_l':'blast_m',e.p,{rate:.85*r,near:1.0});if(e.hard)au.f('break_metal',e.p,{rate:.62*r,near:.2,g:4});return true;
 case'cbreak':if(au.lim('cb',.06))au.f('break_rock',e.p,{rate:1.2*r,g:-2,near:.3});if(e.why==='held'||e.why==='guard')one(au,'pt',{g:.22});return true;
 case'kill':{const k=e.k;if(k==='bullet')return false;const dl=au.feel?HUSK[k]||0:0,heavy=k==='crawler'||k==='dozer'||k==='armor'||k==='muzzle';au.f('break_metal',e.p,{rate:(heavy?.6:1.15)*r,g:heavy?4:-1,near:.25,delay:dl});far(au,heavy?'blast_xl':k==='hopper'?'blast_s':'blast_m',e.p,{rate:(heavy?.75:.82)*r,delay:dl,near:heavy?.7:1.1,g:heavy?-2:0});if(heavy){one(au,'th',{g:.42});au.f('debris_metal',e.p,{rate:.7,g:4,near:.4})}return true}
 // 敵の合図
 case'heave':far(au,'spool',e.p,{rate:1.5,g:-9,near:.3});return true;
 // 跳ね玉の着地・反射鏡が光を束ねる・もぐらの砂
 case'sk_land':if(au.lim('sk',.09))one(au,'th',{g:.10,r:1.7+(e.n||0)*.06});return true;
 case'mr_aim':far(au,'spool',e.p,{rate:1.9,g:-6,near:.4});one(au,'kn',{g:.20,r:2.6});return true;
 case'mr_burn':au.f('blast_m',null,{rate:1.5*r,g:-1});one(au,'th',{g:.34,r:1.6});return true;
 case'mr_break':au.f('break_ice',e.p,{rate:1.3*r,g:4,near:.3});one(au,'kn',{g:.30,r:1.9});return true;
 case'ml_boil':one(au,'pt',{g:.34,r:.8});return true;
 case'ml_up':one(au,'th',{g:.40,r:1.05});one(au,'pt',{g:.34,delay:.05});far(au,'debris_rock',e.p,{rate:.7*r,near:.5,g:2});return true;
 case'ml_down':one(au,'th',{g:.22,r:1.3});return true;
 case'mob_down':au.f(e.k_==='mirror'?'break_ice':'break_metal',e.p,{rate:(e.k_==='skip'?1.4:.8)*r,g:e.k_==='skip'?-3:3,near:.3});return true;
 case'throw':au.f('warn_pull',null,{rate:1.2,g:-1});return true;
 case'stray':far(au,'blast_l',e.p,{rate:.9*r,near:.8});return true;
 case'spot':one(au,'kn',{g:.22,r:2.3});one(au,'kn',{g:.22,r:2.3,delay:.11});au.f('warn_pull',null,{rate:.9,g:1});return true;
 case'hide':au.f('respawn',null,{rate:1.5,g:-5});return true;
 case'mark':if(e.shot){one(au,'co',{g:.52,r:Math.max(.72,1.55/(e.T||1.55)),pan:0});return true}if(au.lim('mk',.2))au.f('warn_wall',null,{rate:1.2,g:-2});return true;
 case'rail':{if(ok(au))play(au,B.co,{g:.30,r:1.55/PODS.lead,pan:[-.6,0,.6][e.ln]||0});au.f('warn_wall',null,{rate:1.5,g:-5,pan:[-.6,0,.6][e.ln]||0});au.f('pass_large',null,{rate:1.2,g:4,delay:PODS.lead-.35,pan:[-.6,0,.6][e.ln]||0});one(au,'th',{g:.22,delay:PODS.lead-.05});return true}
 case'strike':if(e.col){one(au,'th',{g:.34,r:1.25});if(au.lim('sp',.25))one(au,'pt',{g:.30,delay:.12})}else{one(au,'th',{g:.55});au.f('blast_l',e.p,{rate:r,near:.4,g:1})}return true;
 case'dig':one(au,'pt',{g:.34,delay:.15});far(au,'debris_rock',e.p,{rate:.6,near:.5,g:0});return true;
 // 巨砲
 case'cannon':one(au,'th',{g:.60,r:.82});far(au,'blast_xl',e.p,{rate:.62,near:.9,g:1});au.f('break_metal',null,{rate:.42,g:-3,delay:.05});return true;
 case'loft':one(au,'th',{g:.50,r:.9});far(au,'blast_xl',e.p,{rate:.7,near:.8,g:-1});if(ok(au))play(au,B.co,{g:.12,r:.62,delay:.3});return true;
 case'open':if(ok(au))play(au,B.cl,{g:.21,r:.80});au.f('warn_brake',null,{g:-3});return true;
 case'quake':one(au,'th',{g:.40,r:.66});one(au,'pt',{g:.30,delay:.2});return true;
 case'jam':one(au,'kb',{g:.7,r:.62});one(au,'th',{g:.6,r:.8});au.f('blast_xl',null,{rate:.85,g:0});au.f('debris_metal',null,{rate:.7,g:5,delay:.12});return true;
 case'seg':au.f('break_metal',null,{rate:.5,g:6});au.f('blast_xl',e.p,{rate:.95,near:.2,g:4});one(au,'kb',{g:.6,r:.8,delay:.06});au.f('debris_metal',e.p,{rate:.6,near:.2,g:5,delay:.15});return true;
 case'rage':one(au,'th',{g:.6,r:.6});au.f('breach',null,{rate:.5,g:3});au.f('warn_wall',null,{rate:.7,g:2});return true;
 case'blow':if(au.lim('bl',.09)){far(au,e.k>1.4?'blast_l':'blast_m',e.p,{rate:.85*r,near:.6});one(au,'th',{g:.14,r:1.4})}return true;
 case'magazine':one(au,'th',{g:.75,r:.55});one(au,'kb',{g:.55,r:.5,delay:.08});au.f('blast_xl',null,{rate:.55,g:2});au.f('debris_metal',null,{rate:.45,g:3,delay:.3});one(au,'pt',{g:.6,delay:.5});one(au,'pt',{g:.4,delay:1.3});return true}
 return false}
