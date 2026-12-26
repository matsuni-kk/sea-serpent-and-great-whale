// 鳴り続ける音(推進・風・壁際・坑道・ブレーキ・ビーム・擦れ)。すべて音量0で回しておき、毎回の状態から音量と高さを決める
import{clamp,lerp}from'./math.js';
const dB=v=>Math.pow(10,v/20);
export class Craft{
 constructor(m,bank){this.m=m;this.bank=bank;this.L={};this.N=[];for(const q of bank.plan.cues)if(q.loop_driver)for(const l of q.layers)this.N.push([l.set,q,l])}
 // 用意できた輪から、1回に1本ずつ回し始める
 build(){if(!this.N.length)return;let one=false;this.N=this.N.filter(([k,q,l])=>{if(one)return true;const b=this.bank.pick(k);if(!b)return true;one=true;const c=this.m.c,a=this.bank.A.get(k),lp=a?.loop_s,s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner(),f=c.createBiquadFilter();s.buffer=b;s.loop=true;if(lp){s.loopStart=lp[0];s.loopEnd=lp[1]}g.gain.value=0;f.type='lowpass';f.frequency.value=18000;f.Q.value=.5;s.connect(f).connect(g).connect(p).connect(this.m.B[q.bus]);if(q.reverb>.02){const x=c.createGain();x.gain.value=q.reverb;p.connect(x);x.connect(this.m.rev)}s.start(0,Math.random()*b.duration*.5);this.L[k]={s,g:g.gain,p:p.pan,r:s.playbackRate,f:f.frequency,b:dB(q.gain_db+l.g),v:{}};return false})}
 set(k,g,r=1,pan=0,f=18000,tc=.06){const L=this.L[k];if(!L)return;const t=this.m.now,V=L.v,w=(n,p,v,e,c)=>{if(V[n]===undefined||Math.abs(V[n]-v)>e||(v===0&&V[n]!==0)){p.setTargetAtTime(v,t,c);V[n]=v}};w('g',L.g,g*L.b,L.b*.012,tc);if(g>0||V.r===undefined){w('r',L.r,r,.004,.08);w('p',L.p,pan,.03,.05);w('f',L.f,f,120,.08)}}
 // S: v,stage,on,braking,charge,skim,side,g,laser,hit,hitD,hitPan,tunnel,scrape,scrPan,quiet
 update(S){this.build();const on=S.on?1:0,u=clamp((S.v-150)/670,0,1.1),qu=S.quiet??1,base=on*qu*(.62+.38*u)*(S.braking?.5:1);
  for(let n=0;n<6;n++)this.set('thr_'+n,n===S.stage?base:n===S.stage-1?base*.22:0,.92+.16*u+(S.charge||0)*.04,0,S.braking?1100:18000,n===S.stage?.03:.14);
  // 炎の荒さと吸気: 段と速さで明るく大きくなる。巡航では控えめにして、点火で一気に前へ出す
  {const j=[.10,.18,.30,.55,1,1.3][S.stage]||.3;this.set('jet_fire',base*j,.80+.30*u+.04*Math.max(0,S.stage-2),0,S.braking?1200:[3200,4200,6000,9500,15000,18000][S.stage]||6000,S.stage>(this.sg||0)?.05:.28);this.set('jet_in',base*(.35+.65*u)*(.5+.5*j),.86+.34*u,0,9000,.15);this.sg=S.stage}
  this.set('wind',on*qu*(.12+Math.pow(u,1.5)*.95+Math.min(.3,Math.max(0,S.g-1)*.025)),.8+.5*u);
  this.set('wall',on*Math.pow(S.skim,1.3),.8+.45*u,S.side*.8,18000,.05);this.set('tunnel',on*qu*(S.tunnel?.45+.55*u:0),.9+.2*u,0,18000,S.tunnel?.12:.2);
  this.set('brk_loop',on*(S.braking?.4+.6*S.charge:0),.82+.5*(S.charge||0),0,18000,S.braking?.05:.012);
  this.set('bml',on*(S.laser?1:0),1,0,18000,.02);this.set('beam_hit',on*(S.laser&&S.hit?1/(1+Math.pow(S.hitD/230,1.2)):0),1,S.hitPan,Math.max(700,16000*Math.exp(-S.hitD/420)),.025);
  this.set('scr_loop',on*(S.scrape?1:0),.85+.3*u,S.scrPan*.8,18000,S.scrape?.015:.05)}}
