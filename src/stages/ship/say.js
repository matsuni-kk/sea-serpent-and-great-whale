// 艦内の音と言葉。空気が抜けると音がこもり、隔壁が閉まると戻る
import{S_}from'./plan.js';import{sat,lerp,damp,clamp,smooth}from'../../math.js';
const R=Math.random,r=()=>.95+R()*.1;
export function sound(e,au){const f=(...a)=>au.f(...a);switch(e.t){
 // 割れる: 硝子か外板の破裂 → 低い裂け目の音 → 空気が走る
 case'dec':{const w=e.q.k==='win',g=e.auto?-5:0;f(w?'break_ice':'break_metal',e.p,{rate:w?.62*r():.55*r(),g:7+g,near:.15});f('breach',null,{rate:.82,g:4+g});f('inhale',null,{rate:.55,g:7+g,delay:.05});if(e.k>1)f('blast_l',e.p,{rate:.9,g:3,near:.2});return true}
 case'vent':f('break_metal',e.p,{rate:.5,g:8,near:.12});f('breach',null,{rate:.72,g:5});f('inhale',null,{rate:.5,g:8,delay:.05});return true;
 case'grab':if(au.lim('grab',.09))f('pass_small',e.p,{rate:1.5*r(),g:-5,near:.3});return true;
 case'out':if(au.lim('out',.07))f('blast_s',e.p,{rate:.62*r(),g:-4,near:.4});return true;
 // 隔壁: 警報 → 重い板が動く → 閉まる
 case'dwarn':f('warn_wall',null,{rate:e.D?.esc?1.35:1.15,g:e.D?.esc?2:5});f('warn_brake',null,{rate:1.2,g:0,delay:.34});return true;
 case'dmove':f('debris_metal',e.p,{rate:.34,g:6,near:.25});f('spool',e.p,{rate:.55,g:2,near:.3});return true;
 case'dshut':f('blast_l',e.p,{rate:.52,g:5,near:.2});f('break_metal',e.p,{rate:.42,g:8,near:.15});return true;
 case'dpass':f('pass_large',null,{rate:1.35,g:5});f('gate_center',null,{rate:1.05+.5*(1-(e.g||0)),g:2,delay:.05});return true;
 case'jam':f('break_metal',e.p,{rate:.48,g:7,near:.2});f('gate_center',null,{rate:1.25,g:3,delay:.08});return true;
 case'launch':if(au.lim('launch',.16))f('pass_small',e.p,{rate:.72*r(),g:2,near:.3});return true;
 case'push':f('warn_wall',null,{rate:.62,g:6});f('debris_metal',e.p,{rate:.45,g:4,near:.3});return true;
 case'stray':f('missile',e.p,{rate:.7,g:4,near:.2});return true;
 // 足した敵: 出てくる音と倒した音
 case'crabin':for(let i=0;i<4;i++)f('debris_metal',e.p,{rate:1.7+i*.12,g:-3,near:.35,delay:i*.11});f('spool',e.p,{rate:1.35,g:-1,near:.3});return true;
 case'crabgo':if(au.lim('crabgo',.12))f('break_metal',e.p,{rate:1.9*r(),g:-6,near:.3});return true;
 case'arc':if(au.lim('arc',.05))f('break_ice',e.p,{rate:1.6*r(),g:-5,near:.3});return true;
 case'ramin':f('spool',e.p,{rate:.42,g:6,near:.35});f('debris_metal',e.p,{rate:.3,g:7,near:.35});return true;
 case'ramop':f('gate_center',e.p,{rate:.62,g:3,near:.35});f('debris_metal',e.p,{rate:.5,g:3,near:.35});return true;
 case'ramgo':f('warn_wall',null,{rate:.78,g:4});f('launch',e.p,{rate:.62,g:5,near:.3});return true;
 case'leaf':f('break_metal',e.p,{rate:.5,g:7,near:.2});f('gate_center',null,{rate:1.15,g:1,delay:.05});return true;
 case'swell':f('inhale',e.p,{rate:1.5,g:2,near:.4});return true;
 case'burst_':f('breach',e.p,{rate:1.5,g:1,near:.3});f('break_metal',e.p,{rate:.8,g:3,near:.3});return true;
 case'kill':if(e.k==='crab'){f('blast_s',e.p,{rate:1.25*r(),near:.3});f('debris_metal',e.p,{rate:1.5*r(),g:-4,near:.3});return true}if(e.k==='ram'){f('blast_l',e.p,{rate:.7,g:5,near:.2});f('debris_metal',e.p,{rate:.42,g:6,near:.25,delay:.08});return true}if(e.k==='weld'){f('blast_m',e.p,{rate:1.1*r(),g:1,near:.3});f('breach',e.p,{rate:1.9,g:-3,near:.35});return true}if(e.k==='seam')return true;return false;
 // 炉
 case'cfan':f('launch',e.p,{rate:1.7*r(),g:-5,near:.2});return true;
 case'cwave':f('warn_wall',null,{rate:e.up>0?1.0:.72,g:4});f('spool',e.p,{rate:1.5,g:1,near:.2});return true;
 case'cans':f('gate',null,{rate:.62,g:-5});f('debris_metal',e.p,{rate:.7,g:-2,near:.3});return true;
 case'slip':f('break_metal',e.p,{rate:.45,g:8,near:.15});f('gate_center',null,{rate:.85,g:4,delay:.06});return true;
 case'vshut':f('blast_l',e.p,{rate:.52,g:4,near:.2});f('break_metal',e.p,{rate:.42,g:6,near:.2});return true;
 case'escape':f('blast_xl',null,{rate:.62,g:5});f('launch',null,{rate:.6,g:5});f('warn_wall',null,{rate:1.3,g:3,delay:.5});return true}
 return false}
// 空気の濃さ(1=満ちている 0=ない)に合わせて、機体の外の音だけこもらせる。警報と合図(ui)はそのまま
let air=1,shut=9;
export function breath(au,f,dt,t){const g=f.g_,m=au?.m;if(!m?.D||!g)return;try{if(!m.ship_){const c=m.c,F=c.createBiquadFilter();F.type='lowpass';F.Q.value=.6;F.frequency.value=2e4;for(const b of['world','craft','hero'])if(m.D[b]){m.D[b].disconnect();m.D[b].connect(F)}F.connect(m.sum);m.ship_=F}
 let to=1;if(f.phase==='play'&&!t){for(const d of g.dec){const D=g.door[d.q.d];if(d.t<2.7)to=Math.min(to,d.auto?.45:.10);else if(!d.auto&&D&&!D.bang)to=Math.min(to,.20)}if(f.X?.ex>0)to=.16;if(f.mode==='rail'){if(f.s<880)to=Math.min(to,.42);else if(f.s>S_.hole-40)to=Math.min(to,.06);else if(g.esc)to=Math.min(to,lerp(1,.45,sat((f.s-S_.out)/2600)))}}
 air=to<air?damp(air,to,4.2,dt):damp(air,to,16,dt);const q=Math.round(2e4*Math.pow(.026,1-air));if(Math.abs((m.ship_.q||0)-q)>q*.03){m.ship_.q=q;m.ship_.frequency.setTargetAtTime(q,m.c.currentTime,.02)}}catch(e){au.fail?.('breath',e)}}
// 出来事の言葉。短く、次にする事だけ
export function hudEv(e,h,c){switch(e.t){
 case'decend':if(e.n>=3)h.toast(e.n+'機を吸い出した',c.amb,e.sc?'+'+e.sc.toLocaleString():'');return true;
 case'dwarn':if(!e.D?.esc)h.toast('隔壁が閉まる',c.red,'赤い縁のすき間へ');return true;
 case'rimn':h.toast('引かれるまま削られた',c.red,e.n>1?'続くほど傷が深い　逆へ舵を':'逆へ舵を切ると浅く済む');return true;
 case'leaf':h.toast('真ん中が開いた',c.amb,'+1100');return true;
 case'jam':h.toast('隔壁を止めた',c.amb,'+500');return true;
 case'vent':h.toast('炉がむき出し',c.amb,'今なら大きく効く');return true;
 case'slip':h.toast('防壁が止まった',c.amb,'切れ目から炉を撃つ');return true;
 case'escape':h.toast('脱出する',c.red,'奥の穴から宇宙へ');return true}
 return false}
export function hint(f){const g=f.g_;if(!g||f.phase!=='play')return null;const X=f.X;
 if(X){if(X.act!=='on')return null;if(X.vn<1&&!(X.ex>0)&&X.vent.some(v=>v.on))return[null,'黄の縞の弁を溜め撃ちで割る　炉がむき出しになる',0];if(X.T<14&&!X.slip&&f.E.some(e=>e.k==='can'))return[null,'縞の冷却筒を全部壊すと、防壁が止まる',0];return null}
 const d=g.dec.find(d=>!d.auto&&d.t<2.4&&d.s>f.s-30);if(d&&g.brks<3)return[null,d.sd>0?'右へ引かれる　左へ逃げる':'左へ引かれる　右へ逃げる',-1];
 if(g.brks<2){const q=g.pane.find(q=>!q.auto&&!q.open&&q.s-f.s<460&&q.s-f.s>70);if(q)return[null,'縞の枠を溜め撃ちで割る　敵も弾も外へ吸い出される',0]}
 for(const[k,t]of[['ram','扉が開いたら　間の光る継ぎ目を撃つ　割れば真ん中を抜けられる'],['weld','ふくらんだ継ぎ手を先に撃つ　周りも巻き込む'],['crab','天井のレールを撃つ　隣へ火花がうつって落ちる']])if(!g.kk[k]&&f.E.some(e=>e.k===k&&e.hp>0&&!e.gone&&(k!=='weld'||e.o.sw>0)))return[null,t,0];
 if(g.esc&&f.s<S_.out+1100)return[null,'縞のタンクを撃つと、隔壁が止まる',0];return null}
// 引かれている側の画面の端に、流れる山形を出す
export function hud(h,f,dt,c){const g=f.g_;if(!g||f.phase!=='play')return;const x=f.ex?.[0]||0;h.shp=damp(h.shp||0,sat(Math.abs(x)/70),7,dt);const k=h.shp;if(k<.05)return;if(Math.abs(x)>1)h.shd=x>0?1:-1;const G=h.g,W=h.W,H=h.H,u=h.U,sd=h.shd||1,t=(h.sht=(h.sht||0)+dt*(1.2+2.2*k)),X=W/2+sd*W*.30,Y=H*.5;G.save();G.lineJoin='miter';for(let i=0;i<4;i++){const q=(i/4+t)%1,x0=X+sd*q*W*.13,s=(15+9*k)*u,a=Math.sin(q*3.1416)*k;const pa=()=>{G.beginPath();G.moveTo(x0-sd*s*.5,Y-s);G.lineTo(x0+sd*s*.5,Y);G.lineTo(x0-sd*s*.5,Y+s)};G.lineWidth=7*u;G.strokeStyle=c.blk(.36*a);pa();G.stroke();G.lineWidth=3.2*u;G.strokeStyle=c.ink(.92*a);pa();G.stroke()}G.restore()}
