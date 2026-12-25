// 仮の効果音。生成した実音が assets/snd/ に入るまでのつなぎで、id は assets/snd/plan.json の素材 id と同じ(末尾の番号が変種)。
// 芯は120〜520Hz、非周期の質感、層と余韻。単発の正弦音・太鼓・高い電子音は使わない。
import{SR,TAU,rand,buf,noise,bands,grains,modal,sub,map,lowpass,highpass,reverse,slap,fin,soft,loopNoise,loopSway,crackle,loopLP,mixTo,peak}from'./snddsp.js';
const N18=1<<18,N17=1<<17;
// 重なる帯域の胴。[Hz,実効値,減衰秒,立ち上がり秒,移る先Hz]
const body=(o,R,L,t=0,q=.8)=>bands(o,R,L.map(([f,g,d,a=.004,f1=f*.7])=>({f:f*R.in(.92,1.08),f1,fd:d*.7,q,g,d,a,t})));
// 打ち始めだけの空気の割れ。これがないと厚い布越しに聞こえる
const air=(o,R,g=.4,f=4200,d=.007,t=0)=>noise(o,R,{f,f1:f*.5,fd:.01,q:.5,g,a:.0004,d,t});
const st=(l,r)=>[l,r],two=(f,R)=>st(f(R),f(R));
const ING={ // 点火の胴。段階ごとに燃え方そのものを変える
 1:(R,o)=>{body(o,R,[[130,1.1,.34,.035],[210,1.2,.30,.03],[360,.9,.22,.02],[640,.4,.14,.012],[1500,.12,.09,.01]]);grains(o,R,{n:70,t1:.7,p:1.6,f:[140,900],d:[.008,.04],g:.35})}, // ガスに火が回る「ぼっ」
 2:(R,o)=>{body(o,R,[[150,1,.36,.012],[250,1.2,.34,.008],[420,1,.26,.006],[900,.36,.16,.004]]);noise(o,R,{f:240,f1:760,fd:.35,q:3.2,g:.7,a:.05,d:.42});grains(o,R,{n:90,t1:.8,f:[200,1400],d:[.005,.03],g:.35})}, // 回転が噛み合って押し出す
 3:(R,o)=>{for(const[t,g]of[[0,.8],[.085,1.15]])body(o,R,[[140,1*g,.34,.006],[230,1.2*g,.34,.005],[400,.9*g,.26,.004],[1050,.3*g,.15,.003]],t);for(const f of[330,520,1180])noise(o,R,{f:f*.8,f1:f,fd:.2,q:5,g:.42,a:.03,d:.5,t:.09,am:[14,.4]});grains(o,R,{n:110,t0:.08,t1:1,f:[250,1800],d:[.004,.025],g:.3})}, // 二段点火
 4:(R,o)=>{const x=buf(o.length/SR);body(x,R,[[120,1,.5,.004],[210,1.3,.5,.004],[380,1.1,.42,.004],[800,.5,.3,.003],[1700,.22,.2,.003]]);crackle(x,.9);map(x,(v,t)=>v*Math.exp(-t/.55));mixTo(o,x,.8);noise(o,R,{f:187,q:9,g:.5,a:.02,d:.6});noise(o,R,{f:271,q:9,g:.4,a:.03,d:.5});grains(o,R,{n:170,t1:1.3,p:1.5,f:[180,2200],d:[.003,.022],g:.45})}, // 空気が裂ける
 5:(R,o)=>{const x=buf(o.length/SR);body(x,R,[[95,1.1,.75,.003],[170,1.4,.8,.003],[300,1.3,.7,.003],[560,.8,.5,.003],[1250,.34,.3,.002],[2300,.12,.16,.002]]);crackle(x,1.15);map(x,(v,t)=>v*Math.exp(-t/.95)*(1+.42*Math.sin(TAU*33*t+2*Math.sin(TAU*2.3*t))*Math.min(1,t*3)));mixTo(o,x);body(o,R,[[150,1.1,.3,.003],[330,1,.24,.003]],.13);grains(o,R,{n:260,t1:2,p:1.3,f:[140,2600],d:[.003,.03],g:.5})}}; // 世界が割れる
const THR=[ // 推進音の帯域[Hz,dB]・裂けの強さ・ざらつき[Hz,深さ]・管の響き[Hz,鋭さ,量]
 {P:[[45,-14],[90,0],[170,2],[300,-3],[600,-13],[1500,-26],[5000,-44]],k:.15,am:[5,.10],r:[[118,5,.2]]},
 {P:[[45,-14],[90,-1],[180,2],[340,1],[700,-9],[1700,-18],[5000,-34]],k:.3,am:[7,.12],r:[[146,6,.25],[298,6,.2]]},
 {P:[[45,-16],[95,-3],[200,1],[400,2],[800,-6],[1900,-13],[5000,-27]],k:.4,am:[9,.13],r:[[220,8,.3],[437,9,.34],[655,9,.18]]},
 {P:[[45,-16],[95,-3],[210,1],[430,2],[950,-3],[2200,-10],[5500,-23]],k:.5,am:[12,.18],r:[[293,9,.26],[521,8,.3],[1130,7,.2]]},
 {P:[[45,-14],[95,-1],[200,2],[420,2],[1000,-3],[2300,-9],[6000,-24]],k:.85,am:[23,.2],r:[[180,14,.34],[187,14,.34],[271,12,.26]]},
 {P:[[45,-12],[90,1],[190,3],[400,3],[1000,-1],[2400,-7],[6000,-23]],k:1.15,am:[34,.32],r:[[98,10,.4],[147,10,.36],[311,8,.3]]}];
const loop=(R,N,P,{k=0,am,lo}={})=>{let x=loopNoise(R,N,P,lo);if(k)x=crackle(x,k);if(am){const m=loopSway(R,N,am[0],am[1]);for(let i=0;i<N;i++)x[i]*=m[i]}return x};
const thr=(n,R)=>{const T=THR[n],x=loop(R,N18,T.P,{k:T.k,am:T.am});for(const[f,q,g]of T.r){const y=loopNoise(R,N18,[[f*(1-1.6/q),-30],[f,0],[f*(1+1.6/q),-30]]);mixTo(x,y,g)}return x};
// 輪の音量は山ではなく実効値でそろえる(裂けの強い音だけ小さく聞こえるのを防ぐ)
const lev=(x,k=.7)=>{let e=0;for(const v of x)e+=v*v;const g=.23*k/Math.sqrt(e/x.length);for(let i=0;i<x.length;i++){const v=x[i]*g,a=Math.abs(v);x[i]=a<.5?v:Math.sign(v)*(.5+.35*Math.tanh((a-.5)/.35))}return x};
const boom=(R,sec,L,k,g)=>{const o=buf(sec);body(o,R,L,.004);const x=buf(sec);body(x,R,L.map(([f,a,d,e])=>[f*1.6,a*.6,d*1.2,e]));crackle(x,k);map(x,(v,t)=>v*Math.exp(-t/(sec*.24)));mixTo(o,x,.55);grains(o,R,{n:g,t1:sec*.8,p:2.2,f:[130,2000],d:[.004,.05],g:.6});return slap(soft(o,2.2),R,{n:14,dur:sec*.45,g:.3,lp:1500})};
const debris=(R,sec,n,f,dM,q)=>{const o=buf(sec);for(let i=0;i<n;i++){const t=Math.pow(R(),1.3)*sec*.72,g=R.in(.25,1)*(1-t/sec*.7),F=R.log(f[0],f[1]);noise(o,R,{f:F*.5,q:1,g:g*.8,a:.001,d:.02,t});const m=buf(.4);modal(m,R,{n:9,f:[F,F*q],d:dM,g,w:.003});const s=t*SR|0;for(let j=0;j<m.length&&s+j<o.length;j++)o[s+j]+=m[j]}return o};
const whoosh=(R,sec,at,F,g=1)=>{const o=buf(sec),k=at*SR;for(const[f,a,w]of F){const x=buf(sec);noise(x,R,{f:f*1.25,f1:f*.62,fd:at*1.6,q:1.1,g:a,a:.001,d:9,am:[18,.25]});for(let i=0;i<x.length;i++){const u=(i-k)/(w*SR);x[i]*=u<0?Math.exp(-u*u*3):Math.exp(-u*u*.9)}mixTo(o,x,g)}return o};
export const SYN={
 ign_in:R=>{const o=buf(.5);noise(o,R,{f:900,f1:150,fd:.12,q:1,g:1,a:.002,d:.13});noise(o,R,{f:360,f1:110,fd:.12,q:1.4,g:1.2,a:.002,d:.16});noise(o,R,{f:2600,f1:900,fd:.05,q:.8,g:.25,a:.001,d:.05});return fin(reverse(o),{peak:.6,out:.012,inn:.05})}, // 吸い込み(末尾が点火の瞬間)
 ign_crack:R=>{const o=buf(.32);noise(o,R,{f:2100,f1:800,fd:.02,q:.5,g:.8,a:.0006,d:.012});noise(o,R,{f:760,f1:300,fd:.03,q:.6,g:1.3,a:.0008,d:.03});noise(o,R,{f:300,q:.8,g:1,a:.001,d:.055});grains(o,R,{n:22,t1:.12,f:[500,2600],d:[.002,.01],g:.6});air(o,R,1);return fin(soft(o,2.4))},
 ign_mech:R=>{const o=buf(.45);modal(o,R,{n:44,f:[170,1500],d:[.07,.018],hits:[[0,.5],[.062,1],[.071,.6],[.15,.35]],g:.8});for(const t of[0,.062,.15])noise(o,R,{f:420,q:.8,g:.5,a:.001,d:.02,t});lowpass(o,4200,1);return fin(o,{peak:.55})}, // 外板が閉じる
 ign_sub:R=>{const o=buf(1.3);sub(o,{f0:105,f1:41,fd:.09,a:.003,d:.34});return fin(lowpass(o,170),{out:.2})},
 ign_tail:R=>two(()=>{const o=buf(3);body(o,R,[[140,1,.85,.09],[260,1,.8,.08],[480,.6,.6,.06],[1000,.22,.4,.05],[2400,.05,.25,.04]],.03,.7);map(o,(v,t)=>v*(1+.35*Math.sin(TAU*(1.7+R()*.0002)*t+R()*.0003)));return fin(slap(o,R,{n:26,dur:1.4,g:.5,lp:1300}),{peak:.5,out:.6})},R),
 brk_on:R=>{const o=buf(.8);noise(o,R,{f:520,f1:190,fd:.12,q:.7,g:1.3,a:.006,d:.15});noise(o,R,{f:210,q:.8,g:1.1,a:.01,d:.2});noise(o,R,{f:1500,f1:600,fd:.08,q:.7,g:.3,a:.004,d:.07});modal(o,R,{n:26,f:[150,1500],d:[.12,.03],hits:[[0,.7],[.045,1]],g:.7});return fin(soft(o,1.6),{out:.15})}, // 板が開いて空気が当たる
 brk_loop:R=>lev(loop(R,N17,[[60,-10],[120,0],[240,3],[430,1],[900,-10],[2500,-24]],{k:.5,am:[17,.42]})),
 rel_body:R=>{const o=buf(1.2);body(o,R,[[130,1.1,.26,.004],[230,1.3,.26,.004],[420,1,.2,.003],[900,.34,.12,.003]]);noise(o,R,{f:300,f1:620,fd:.2,q:2,g:.6,a:.02,d:.25});grains(o,R,{n:60,t1:.6,f:[180,1300],d:[.005,.03],g:.4});return fin(slap(soft(o,2),R,{n:10,dur:.4,g:.3}),{out:.2})},
 stg_down:R=>{const o=buf(1.3);noise(o,R,{f:560,f1:120,fd:.3,q:2.4,g:1.1,a:.01,d:.32});noise(o,R,{f:240,f1:85,fd:.35,q:1.2,g:1.2,a:.01,d:.36});grains(o,R,{n:18,t0:.05,t1:.7,p:1,f:[150,700],d:[.01,.04],g:.8});return fin(soft(o,1.5),{out:.3})}, // 力が抜けて咳き込む
 beam_on:R=>{const o=buf(.42);const x=buf(.16);noise(x,R,{f:1100,f1:260,fd:.05,q:1.6,g:.9,a:.001,d:.05});reverse(x);mixTo(o,x,.55);noise(o,R,{f:680,f1:290,fd:.03,q:.7,g:1.3,a:.0008,d:.04,t:.15});noise(o,R,{f:190,q:.9,g:1.1,a:.001,d:.07,t:.15});noise(o,R,{f:1900,f1:900,fd:.02,q:.7,g:.3,a:.0006,d:.02,t:.15});return fin(soft(o,2))},
 beam_loop:R=>two(()=>{const x=loop(R,N17,[[70,-12],[140,0],[290,2],[520,-1],[1100,-11],[2600,-22],[6000,-42]],{k:.7,am:[46,.35]});for(const[f,g]of[[184,.5],[187,.4],[279,.42],[463,.3]])mixTo(x,loopNoise(R,N17,[[f*.985,-30],[f,0],[f*1.015,-30]]),g);return lev(x,.6)},R),
 beam_hit:R=>{const o=loop(R,N17,[[120,-4],[260,1],[520,2],[1100,-4],[2400,-13],[6000,-32]],{k:1,am:[28,.5]});return lev(o,.6)}, // 溶ける音
 beam_off:R=>{const o=buf(.6);noise(o,R,{f:640,f1:130,fd:.1,q:1.6,g:1.2,a:.003,d:.13});noise(o,R,{f:240,f1:90,fd:.12,q:1,g:1,a:.003,d:.15});return fin(o,{out:.2})},
 msl_launch:R=>{const o=buf(1.7);noise(o,R,{f:260,q:.7,g:1.4,a:.001,d:.035});modal(o,R,{n:18,f:[160,1200],d:[.07,.02],hits:[[0,1]],g:.6});const x=buf(1.7);body(x,R,[[170,1,.42,.02,150],[330,1.2,.4,.015,210],[700,.7,.3,.012,330],[1500,.22,.2,.01,600]],.075);crackle(x,.9);map(x,(v,t)=>v*(t<.07?.05:Math.exp(-(t-.07)/.42)));mixTo(o,x,.9);return fin(soft(o,1.8),{out:.4})},
 xpl_crack:R=>{const o=buf(.4);noise(o,R,{f:1800,f1:500,fd:.025,q:.45,g:.9,a:.0005,d:.016});noise(o,R,{f:520,f1:240,fd:.03,q:.6,g:1.5,a:.0007,d:.04});grains(o,R,{n:30,t1:.2,f:[300,2400],d:[.002,.012],g:.8});air(o,R,1.2,3800,.01);return fin(soft(o,2.8))},
 xpl_body:R=>fin(boom(R,1.7,[[120,1.2,.3,.004],[200,1.4,.28,.004],[340,1.1,.22,.003],[700,.5,.12,.003]],.9,90),{out:.4}),
 xpl_big:R=>fin(boom(R,3.2,[[88,1.2,.62,.006],[150,1.5,.6,.006],[270,1.3,.48,.005],[520,.7,.3,.004],[1100,.25,.16,.003]],1.1,220),{out:.8}),
 xpl_sub:R=>{const o=buf(1.8);sub(o,{f0:88,f1:33,fd:.13,a:.005,d:.5});return fin(lowpass(o,160),{out:.4})},
 xpl_tail:R=>two(()=>{const o=buf(4);body(o,R,[[110,1.1,1.2,.14],[190,1.1,1.1,.12],[340,.7,.8,.1],[720,.22,.5,.08]],.05,.7);grains(o,R,{n:120,t0:.1,t1:3,p:1.5,f:[110,700],d:[.02,.09],g:.35});return fin(slap(o,R,{n:30,dur:1.9,g:.5,lp:900}),{peak:.5,out:1})},R),
 xpl_far:R=>{const o=buf(2.6);body(o,R,[[90,1.2,.6,.03],[150,1.3,.55,.025],[260,.7,.4,.02]],.01,.7);grains(o,R,{n:60,t1:1.8,p:1.6,f:[90,420],d:[.02,.08],g:.4});return fin(lowpass(slap(o,R,{n:16,dur:1.2,g:.5,lp:500}),900,1),{out:.7})},
 deb_metal:R=>fin(debris(R,1.8,15,[190,520],[.09,.02],4.5),{peak:.6,out:.4}),
 deb_rock:R=>fin(debris(R,1.8,20,[120,360],[.022,.008],4),{peak:.6,out:.4}),
 deb_ice:R=>{const o=debris(R,1.5,22,[300,800],[.04,.012],3.4);grains(o,R,{n:60,t1:1.1,p:1.4,f:[500,2600],d:[.002,.012],g:.3});return fin(lowpass(o,5200,1),{peak:.55,out:.4})},
 brk_metal:R=>{const o=buf(.8);modal(o,R,{n:44,f:[130,2300],d:[.17,.022],hits:[[0,1],[R.in(.02,.05),.55],[R.in(.07,.12),.3]],g:.9});noise(o,R,{f:420,f1:200,fd:.04,q:.6,g:1.1,a:.0008,d:.045});grains(o,R,{n:26,t1:.35,f:[250,1900],d:[.004,.02],g:.4});air(o,R,.5);return fin(soft(o,1.7),{out:.2})}, // 板が裂ける
 brk_rock:R=>{const o=buf(.9);noise(o,R,{f:340,f1:150,fd:.05,q:.7,g:1.3,a:.001,d:.06});noise(o,R,{f:170,q:.9,g:1.2,a:.002,d:.1});grains(o,R,{n:70,t1:.6,p:2.4,f:[160,1500],q:[2,6],d:[.004,.03],g:.8});air(o,R,.6,3000,.008);return fin(soft(o,1.8),{out:.25})},
 brk_ice:R=>{const o=buf(.8);noise(o,R,{f:900,f1:380,fd:.02,q:.7,g:1,a:.0006,d:.02});noise(o,R,{f:260,q:.8,g:1.1,a:.001,d:.06});modal(o,R,{n:26,f:[380,3000],d:[.05,.012],hits:[[0,1],[R.in(.015,.04),.7],[R.in(.06,.1),.5]],g:.5});grains(o,R,{n:60,t1:.5,p:2,f:[600,3200],d:[.002,.01],g:.45});air(o,R,.8,4600,.009);return fin(lowpass(soft(o,1.6),5600,1),{out:.2})},
 whoosh_s:R=>fin(whoosh(R,.55,.12,[[330,1.3,.05],[720,.9,.035],[1700,.28,.022]]),{peak:.6,out:.15}),
 whoosh_l:R=>fin(whoosh(R,1.1,.16,[[150,1.3,.13],[280,1.4,.1],[620,.7,.06],[1400,.2,.035]]),{peak:.65,out:.3}),
 gate_pass:R=>two(()=>{const o=whoosh(R,.8,.05,[[210,1.2,.09],[430,1.1,.07],[1000,.3,.04]]);for(const f of[293.7,440])noise(o,R,{f,f1:f,q:28,g:.55,a:.012,d:.2,t:.03});return fin(o,{peak:.55,out:.3})},R), // 空気の輪をくぐる
 gate_ace:R=>two(()=>{const o=buf(1);for(const[f,t]of[[293.7,0],[440,.02],[587.3,.045]])noise(o,R,{f,f1:f,q:30,g:.8,a:.012,d:.26,t});return fin(o,{peak:.45,out:.4})},R),
 gate_miss:R=>{const o=buf(.7);noise(o,R,{f:330,f1:150,fd:.14,q:3,g:1.2,a:.006,d:.14});noise(o,R,{f:170,f1:98,fd:.14,q:3,g:1.2,a:.006,d:.18,t:.1});return fin(soft(o,1.4),{out:.2})},
 breach:R=>{const o=buf(1.4);noise(o,R,{f:260,f1:140,fd:.08,q:.6,g:1.5,a:.001,d:.12});grains(o,R,{n:110,t1:.9,p:2,f:[150,1500],q:[1.5,5],d:[.005,.04],g:.9});noise(o,R,{f:300,f1:700,fd:.18,q:1.6,g:.7,a:.05,d:.2,t:.05});return fin(slap(soft(o,1.9),R,{n:14,dur:.6,g:.35}),{out:.3})},
 scr_loop:R=>{const x=loop(R,N17,[[90,-6],[200,1],[430,2],[900,-3],[1900,-9],[4500,-26]],{k:1.3,am:[31,.6]});for(const f of[263,417,689])mixTo(x,loop(R,N17,[[f*.96,-24],[f,0],[f*1.04,-24]],{am:[19,.7]}),.4);return lev(x,.6)},
 scr_on:R=>{const o=buf(.5);noise(o,R,{f:480,f1:220,fd:.05,q:.7,g:1.3,a:.001,d:.05});modal(o,R,{n:30,f:[160,1700],d:[.11,.02],hits:[[0,1],[.03,.6],[.055,.5]],g:.8});grains(o,R,{n:30,t1:.25,f:[300,2200],d:[.003,.012],g:.5});air(o,R,.38);return fin(soft(o,1.9),{out:.12})},
 hit:R=>{const o=buf(.9);sub(o,{f0:140,f1:60,fd:.04,d:.11,g:.9});noise(o,R,{f:330,f1:170,fd:.05,q:.6,g:1.5,a:.0008,d:.07});modal(o,R,{n:40,f:[120,1500],d:[.2,.03],hits:[[0,1],[.026,.5]],g:.9});air(o,R,.6,3000);return fin(soft(o,2.2),{out:.25})},
 crash:R=>{const o=boom(R,3.4,[[82,1.3,.6,.003],[150,1.5,.6,.003],[280,1.3,.46,.003],[560,.8,.26,.002],[1300,.3,.12,.002]],1.1,200);const m=buf(3.4);modal(m,R,{n:50,f:[95,1500],d:[.4,.04],hits:[[0,1],[.05,.6],[.13,.7],[.31,.5],[.52,.35]],g:.5});mixTo(o,m);air(o,R,.75,3600,.01);mixTo(o,debris(R,3,18,[170,460],[.1,.02],4),.5);return fin(o,{peak:.8,out:.9})},
 count:R=>{const o=buf(.55);noise(o,R,{f:220,f1:220,q:22,g:1.3,a:.006,d:.12});noise(o,R,{f:147,f1:147,q:16,g:1.1,a:.006,d:.15});noise(o,R,{f:440,f1:440,q:20,g:.5,a:.006,d:.07});noise(o,R,{f:700,f1:300,fd:.01,q:.7,g:.5,a:.0008,d:.012});return fin(o,{peak:.55,out:.15})}, // 低い圧の合図(電子音にしない)
 spool:R=>{const o=buf(3);const x=buf(3);for(const[f,g]of[[90,1],[136,.9],[205,.7],[410,.35]])noise(x,R,{f:f*.6,f1:f*2.1,fd:1.6,q:5,g,a:.9,d:9});noise(x,R,{f:200,f1:900,fd:2,q:.8,g:.35,a:1.6,d:9});map(x,(v,t)=>v*Math.pow(t/3,1.5));mixTo(o,x);return fin(o,{peak:.55,out:.03})}, // 発進前に回転が上がる
 fin_pass:R=>two(()=>{const o=whoosh(R,2.8,.1,[[120,1.4,.2],[230,1.4,.16],[520,.8,.1],[1300,.2,.06]]);body(o,R,[[130,.8,.8,.05],[240,.8,.7,.05],[460,.4,.5,.04]],.1);return fin(slap(o,R,{n:24,dur:1.4,g:.5,lp:1400}),{peak:.6,out:.8})},R),
 respawn:R=>{const o=buf(.8);noise(o,R,{f:700,f1:170,fd:.2,q:1.4,g:1,a:.002,d:.2});noise(o,R,{f:260,f1:120,fd:.2,q:1.2,g:1.2,a:.002,d:.22});return fin(reverse(o),{peak:.5,out:.05,inn:.1})},
 wind:R=>two(()=>lev(loop(R,N18,[[70,-8],[180,0],[420,0],[1000,-5],[2200,-10],[5000,-19.5],[9000,-34]],{am:[1.4,.32]}),.6),R),
 wall:R=>lev(loop(R,N17,[[90,-4],[190,2],[380,3],[800,-3],[1800,-11],[4000,-25]],{k:.4,am:[21,.5]}),.6), // 岩肌が細かく通り過ぎる圧
 tunnel:R=>two(()=>{const x=loop(R,N18,[[50,-6],[95,2],[170,1],[320,-4],[800,-15],[2200,-30]],{am:[3,.2]});for(const f of[71,107,143,214])mixTo(x,loopNoise(R,N18,[[f*.97,-26],[f,0],[f*1.03,-26]]),.5);return lev(x,.6)},R)};
// 計器の声: 倍音を胴の響き(420・950Hz)に寄せた短い簧の音。f0→f1へ滑らせる
const reed=(o,R,{t=0,len,f0,f1=f0,fd=.04,g=1})=>{let p=0,q=0;const s=t*SR|0,n=len*SR|0,w=R.in(.4,.8);for(let i=0;i<n&&s+i<o.length;i++){const u=i/SR,f=f1+(f0-f1)*Math.exp(-u/fd),e=Math.min(1,u/.005)*Math.min(1,(len-u)/.03)*(.75+.25*Math.exp(-u/.03));p+=TAU*f/SR;q+=TAU*f*1.004/SR;let v=0;for(let h=1;h<10;h++){const F=f*h;if(F>3400)break;const a=(.35+1.1*Math.exp(-Math.pow(Math.log(F/420)/.5,2))+1.05*Math.exp(-Math.pow(Math.log(F/1150)/.5,2)))/Math.pow(h,.55);v+=a*(Math.sin(p*h+w*h*h)+.5*Math.sin(q*h))}o[s+i]+=v*e*g}};
const warn=(R,L,sec)=>{const o=buf(sec);for(const x of L){reed(o,R,x);noise(o,R,{f:700,f1:350,fd:.01,q:.8,g:.9*(x.g??1),a:.0006,d:.007,t:x.t||0})}return fin(soft(o,1.3),{peak:.6,out:.05,cut:120})};
Object.assign(SYN,{
 // タイトル
 tfl_thin:R=>two(()=>lev(loop(R,N18,[[150,-22],[300,-7],[620,0],[1100,-3],[2300,-13],[6000,-30]],{am:[.7,.42]}),.5),R), // 細い気流
 tfl_body:R=>two(()=>lev(loop(R,N18,[[70,-9],[160,1],[350,2],[800,-5],[1900,-13],[5000,-26]],{am:[1.3,.3]}),.6),R),
 tfl_roar:R=>two(()=>lev(loop(R,N18,[[45,-8],[95,0],[190,3],[420,2],[950,-4],[2200,-11],[5500,-24]],{k:.6,am:[10,.2]}),.6),R),
 ttl_hush:R=>two(()=>{const o=buf(.7);noise(o,R,{f:1500,f1:130,fd:.11,q:1.3,g:1,a:.012,d:.12});noise(o,R,{f:520,f1:75,fd:.14,q:1.1,g:1.3,a:.01,d:.15});return fin(o,{peak:.55,out:.25})},R), // 気流が一点へ吸い込まれて消える
 ttl_boom:R=>two(()=>{const o=buf(3);noise(o,R,{f:620,f1:210,fd:.05,q:.5,g:1.6,a:.0008,d:.05});noise(o,R,{f:230,q:.6,g:2.2,a:.0015,d:.1});body(o,R,[[95,1.2,.7,.004],[165,1.5,.62,.004],[290,1.2,.45,.004],[540,.55,.28,.003],[1200,.16,.14,.002]]);noise(o,R,{f:230,f1:900,fd:.3,q:1.1,g:.55,a:.05,d:.3,t:.03});return fin(slap(soft(o,2),R,{n:24,dur:1.5,g:.42,lp:1400}),{peak:.75,out:.9})},R), // 衝撃波(破片のない、澄んだ圧)
 ttl_ring:R=>two(()=>{const o=buf(2.2);noise(o,R,{f:260,f1:1150,fd:.5,q:1.6,g:1,a:.09,d:.42,am:[9,.3]});noise(o,R,{f:420,f1:240,fd:.6,q:.9,g:.8,a:.12,d:.5});grains(o,R,{n:150,t0:.08,t1:1.7,p:1.5,f:[320,2600],d:[.004,.02],g:.32});return fin(o,{peak:.5,out:.6})},R), // 輪が通った所から黒が剥がれる
 ttl_chord:R=>two(()=>{const o=buf(6);for(const[f,g,d]of[[73.4,.5,2.2],[110,.8,2],[146.8,1,1.9],[220,.9,1.7],[329.6,.55,1.4],[440,.4,1.1],[587.3,.2,.8]])for(const c of[-.004,.003])noise(o,R,{f:f*(1+c),f1:f*(1+c),q:55,g:g*.7,a:.03,d,len:6});return fin(o,{peak:.5,out:1.6})},R), // 題名が決まる広い響き(ニ短調の5度を重ねる)
 ttl_scat:R=>two(()=>{const o=buf(1.2);grains(o,R,{n:260,t0:0,t1:.95,p:1.7,f:[300,3000],q:[1.5,5],d:[.002,.014],g:.8});noise(o,R,{f:900,f1:300,fd:.16,q:.8,g:.7,a:.012,d:.16});noise(o,R,{f:260,f1:180,q:.9,g:.6,a:.02,d:.2});return fin(o,{peak:.5,out:.35})},R), // 粒子が引きちぎられて散る
 ttl_hover:R=>{const o=buf(.18);noise(o,R,{f:460,f1:620,fd:.04,q:1.6,g:1,a:.006,d:.028});noise(o,R,{f:240,q:1,g:.7,a:.004,d:.03});return fin(o,{peak:.45,out:.05})}, // 風がふっと触れる
 ttl_suck:R=>two(()=>{const o=buf(1.2);noise(o,R,{f:1500,f1:170,fd:.3,q:1.3,g:1,a:.002,d:.3});noise(o,R,{f:420,f1:120,fd:.3,q:1.1,g:1.3,a:.002,d:.36});grains(o,R,{n:130,t1:.9,p:1.8,f:[250,2200],d:[.004,.02],g:.4});return fin(reverse(o),{peak:.6,out:.008,inn:.2})},R), // 粒子が噴射口へ吸い込まれる(末尾が点火)
 // 警告
 wrn_pull:R=>warn(R,[{t:0,len:.12,f0:294,f1:440,g:.85},{t:.16,len:.16,f0:294,f1:466}],.38), // 上がる2連: 逃げろ
 wrn_wall:R=>warn(R,[{t:0,len:.07,f0:330,f1:352,fd:.03,g:.8},{t:.09,len:.14,f0:370,f1:450,fd:.09}],.3), // 短い2音: 狙え
 wrn_brake:R=>warn(R,[{t:0,len:.27,f0:440,f1:247,fd:.09},{t:.3,len:.1,f0:247,f1:220,g:.8}],.46)}); // 下がる1音と止め: 落とせ
for(let n=0;n<6;n++)SYN['thr_'+n]=R=>two(()=>lev(thr(n,R),.6),R);
for(let n=1;n<6;n++)SYN['ign_b'+n]=R=>{const o=buf([0,1.5,1.7,1.9,2.2,3][n]);ING[n](R,o);return fin(slap(soft(o,2),R,{n:12,dur:.5,g:.28}),{out:.5,peak:.75})};
// 残響: 坑道(密で長い)と谷(まばらな返り)
const ir=(R,sec,L,taps)=>two(()=>{const o=buf(sec);for(const[f,g,d]of L)noise(o,R,{f,f1:f*.8,q:.7,g,a:.012,d,t:.02});for(let i=0;i<taps[0];i++)o[(.015+taps[1]*Math.pow((i+R())/taps[0],1.4))*SR|0]+=taps[2]*(R()<.5?-1:1)*Math.exp(-i/taps[0]*2);return fin(lowpass(o,taps[3],1),{peak:.5,cut:130,out:.3})},R);
SYN.ir_tunnel=R=>ir(R,2,[[250,1,.42],[520,1,.36],[1100,.7,.26],[2300,.35,.16]],[26,.25,2.2,3800]);
SYN.ir_valley=R=>ir(R,2.6,[[240,.5,.5],[520,.45,.42],[1200,.25,.28]],[15,1.1,2.6,2600]);
// 素材id(例 xpl_body_3)→{sr,ch:[Float32Array,...],loop}
export const LOOPS=new Set(['tfl_thin','tfl_body','tfl_roar','brk_loop','beam_loop','beam_hit','scr_loop','wind','wall','tunnel','thr_0','thr_1','thr_2','thr_3','thr_4','thr_5']);
export function synth(id){const k=SYN[id]?id:id.replace(/_\d+$/,'');if(!SYN[k])return null;const r=SYN[k](rand(id));return{sr:SR,ch:Array.isArray(r)?r:[r],loop:LOOPS.has(k)}}
