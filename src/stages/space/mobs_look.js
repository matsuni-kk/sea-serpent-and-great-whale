// 道中だけの敵3種類(sail・guard・mimic)の骨の動き・合図・音・仮の形。動きは mobs.js
// 本番の姿は Tripoの立体(assets/boss/space_<種>)を R.big で置く。look.js の big: に無い時と、同時の最大数を超えた時は、いまある部品の寄せ集めで描く
import{add,sub,mul,mad,norm,dist,clamp,sat,smooth,lerp,qrot,qmul,qaxis,qlook,qslerp}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,Z=[0,0,0],XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],AMB=[1,.62,.22],HOT=[1,.42,.12],GOLD=[1,.74,.36],sin=Math.sin,rx=a=>qaxis(XA,a),ry=a=>qaxis(YA,a),rz=a=>qaxis(ZA,a),sph=()=>{let a;do a=[S(),S(),S()];while(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]>1);return a};
export const SIZE={sail:.8,guard:1.7,mimic:1.3};
// 見た目だけのばね: 目標 g へ速さ w で寄る。c が小さいほど行き過ぎてから戻る。値は e.z に置く(残骸は毎コマ写しで渡ってくるため、同じ入れ物を指す必要がある)
const spr=(z,k,g,w,c,dt)=>{const n=dt*w>.5?2:1,m=Math.min(dt,.05)/n,v=k+'_';z[k]??=g;z[v]??=0;for(let i=0;i<n;i++){z[v]+=((g-z[k])*w*w-2*c*w*z[v])*m;z[k]+=z[v]*m}return z[k]};
const ez=t=>{t=sat(t);return t*t*(3-2*t)},wv=a=>sin(a+.5*sin(a));
// 撃つ: 奥へ引いて止まった所(1)から0.07秒で突き出し、反動で深く下がり、0.8秒で戻る
const KICK=[[0,1],[.07,-.5],[.16,1.7],[.26,1.5],[1,0]],kick=t=>{for(let i=1;i<KICK.length;i++)if(t<KICK[i][0]){const[a,u]=KICK[i-1],[b,v]=KICK[i];return lerp(u,v,ez((t-a)/(b-a)))}return 0};
// 1機ごとの入れ物。弾が当たると、当たった側へ傾いて揺れ戻る。倒れたあとは残骸の場所を進め、爆発もそこで起こす
const own=(e,dt)=>{const z=e.z||(e.z={op:0,so:0,gr:0,gl:0,fl:0,fl_:0,kt:0});if(e.hz!==z.hz){z.hz=e.hz;z.fl_=clamp(z.fl_+(e.hx||1)*9,-11,11)}spr(z,'fl',0,24,.28,dt);if(e.kv){z.kp||=e.kv.p.slice();z.kt+=dt;z.kp=mad(z.kp,e.v||Z,.62*dt);for(let i=0;i<3;i++)e.kv.p[i]=z.kp[i]}return z};
// 残骸から漏れる火と煙
const ooze=(fx,p,e,dt,k)=>{if(!(dt>0))return;const v=mul(e.v||Z,.6);fx.p(8,add(p,mul(sph(),2.5*k)),v,.05,(5+R_()*5)*k,0,HOT,5);if(R_()<.7)fx.p(1,add(p,mul(sph(),2*k)),v,.5+R_()*.3,(2+R_()*2)*k,3,[.06,.055,.05],.6);if(R_()<.5)fx.sparks(p,3,norm(sph()),60,GOLD,46)};
// put=部品を置く tn=色 flame=噴射 plates=破片 rock=岩を置く shards=岩の破片
export const looks=({put,tn,flame,plates,rock,shards,sunAt})=>{
 const big=(cx,e,p,q,loc,all,st)=>{const B=cx.R?.big,k='space_'+e.k;if(!B?.has?.(k))return false;const s=B.S[k];if(s.c>=s.max)return false;B.put(k,B.pose(k,p,q,1,loc),1,all,st||{},e.z);return true};
 return{units:{
  // 帆は後ろへ傾けて広い面を見せ、恒星の光を受けて金に光る。機体ごとに違う速さでたわむ。畳む時は一度大きく反ってから、背中で合わさる
  sail(e,cx){if(e.nw)return;const{f,fx,time,dt}=cx,z=own(e,dt),K=e.kv?ez(z.kt/.3):0,sg=e.id&1?1:-1,op=spr(z,'op',e.kv?.6:e.op??1,e.kv?13:e.fd?22:6.2,e.fd||e.kv?.6:.40,dt),w=(e.t-.1-e.i*.23)*e.fr+e.ph,pre=e.fd?sin(3.1416*sat(e.fd/.22)):0,L=z.lt=lerp(z.lt??1,sunAt(f,e.p),1-Math.exp(-6*dt)),fire=e.lit||e.kv?1:0,fw=e.kv?.7*sat(1-z.kt/.1):e.flash||0;
   // 胴(w)が先に動き、帆の付け根は0.13秒、反対の帆は0.2秒遅れる
   const a=(.10+.16*wv(w-.5))*op-.30*pre+1.42*(1-op)*(1-.03*sin(time*31+e.ph))-.5*z.fl+(sg>0?.75*K:0),b=(.10+.16*wv(w-.75))*op-.30*pre+1.42*(1-op)+.5*z.fl+(sg<0?.75*K:0),q=qmul(qlook(e.f,e.roll*1.2+.10*wv(w*.5)+.8*z.fl+sg*1.5*K),rx((.52+.10*wv(w-.25))*op+.22*pre+.5*K)),p=e.kv?z.kp:add(e.p,[0,.4*wv(w)*op,0]);
   if(!big(cx,e,p,q,{wR:{q:rz(a)},wL:{q:rz(-b)}},[fw,fire*.55,e.kv?(R_()<.4?1.6:.1):.7+1.5*L*op+(e.fd&&op<.5?2.2:0),fire*.9])){const t=tn(e,.3+.5*L,fire*.7);put('s_core',p,q,[.42,.42,.95],t,e.id);for(const x of[1,-1]){const h=qmul(q,rz(x*(x>0?a:b))),c=add(add(p,qrot(q,[x*1.4,0,.5])),qrot(h,[x*2.9,0,0]));put('s_bit0',c,qmul(h,rx(1.5708)),[2.4,3.6,.5],t,e.id+(x>0?.1:.2))}}
   const tip=x=>add(add(p,qrot(q,[x*1.4,0,.5])),qrot(qmul(q,rz(x*(x>0?a:b))),[x*5.4,.1,1.5]));
   if(e.kv)return ooze(fx,p,e,dt,.8);
   if(op>.5)for(const x of[-1,1])fx.trail('sl'+e.id+x,tip(x),.8,10,{w:.12,g:.2,c:GOLD,k:0,al:.35+.7*L,L:.42});
   const tail=add(p,qrot(q,[0,.1,4.6]));if(op<.5)flame(fx,tail,mul(e.f,-1),e.v||Z,dt,1.5,1.15,'sf'+e.id);else if(dt>0)fx.p(8,tail,e.v||Z,.022,1.3,0,HOT,7);
   if(dt>0){if(e.fd&&!e.dq)fx.p(8,add(p,qrot(q,[0,.1,-4.6])),e.v||Z,.022,1.2+1.8*sin(3.1416*sat(e.fd/.65)),0,AMB,12);if(fire){fx.p(20,add(tip(R_()<.5?1:-1),mul(sph(),2)),add(mul(e.v||Z,.6),mul(sph(),16)),.35+R_()*.3,.09,0,[1,1,1],50);fx.p(8,p,e.v||Z,.022,9,0,HOT,3)}}},
  // 閉じた盾は左右が前で合わさり、灯りを隠す。開くと左右へ引いて回り、奥の灯りが溜まる。割れたあとは芯だけでふらつく
  guard(e,cx){if(e.nw)return;const{f,fx,time,dt}=cx,z=own(e,dt),K=e.kv?ez(z.kt/.42):0,sg=e.id&1?1:-1,far=e.t-e.i*1.1<1.05&&!e.kv,ch=e.ch||0,tk=e.tk||0,w=time*(3.4+.5*(e.ph%1))+e.ph,kk=e.ft===undefined?9:e.t-e.ft,rc=spr(z,'rc',kk<1?kick(kk):ez(ch*1.9),46,.9,dt),rt=spr(z,'rt',far?-.42:0,9,.4,dt);
   // 盾は開いたまま来て、構える所で打ち合わせて閉じる(跳ね返って戻る)
   let o=spr(z,'so',e.kv?1.5:far?.6:e.op||0,e.kv?9:17,.45,dt);if(o<0){o=z.so=0;z.so_=Math.abs(z.so_)*.42}const c=1-o,fw=e.kv?.7*sat(1-z.kt/.1):e.flash||0;
   const q=qmul(qlook(norm(sub(f.p,e.p)),(e.st>0?e.st*e.st*7:0)+.07*wv(w*.5)-.25*(e.roll||0)+.6*z.fl+sg*1.1*K),rx(.04*wv(w-.3)+rt+.09*rc*o-.07*tk+.45*K)),p=add(e.kv?z.kp:add(e.p,[0,.35*wv(w),0]),qrot(q,[0,0,2.3*rc*(e.br?.7:1)])),gone=e.br?0:1,la=e.kv?(R_()<.4?2:.1):(e.br?1.2:0)+.05+.12*tk+(1.9+.3*wv(w))*o+4.5*ch*(.8+.2*sin(time*40));
   const th=x=>-(.95*o+.05*wv(w-.5-.2*x)*(.4+o)+.07*Math.max(0,rc)*o+.35*Math.max(0,x*z.fl)),of=x=>[x*(-3.3*c+.7*o+.12*sin(time*50)*ch+5*K),0,-3.1*c-1.6*rc*o+.5*tk-x*.12*c];
   if(!big(cx,e,p,q,{sR:{q:ry(th(1)),o:of(1),s:gone},sL:{q:ry(-th(-1)),o:of(-1),s:gone}},[fw,e.br||e.kv?.35:0,la,e.br||e.kv?.3:0],{sR:[Math.max(tk*.5,fw*.4),.3*K,.6+la*.2,.2*K],sL:[Math.max(tk*.5,fw*.4),.3*K,.6+la*.2,.2*K]})){put('s_core',p,q,1.25,tn(e,sat(.2+ch+.3*o),e.br?.4:0),e.id);if(gone)for(const x of[1,-1])for(let k=0;k<3;k++){const h=qmul(q,ry(x*th(x))),y=[-3.7,0,3.7][k],d=add(add(p,qrot(q,add([x*2.7,0,0],of(x)))),qrot(h,[x*(k===1?3.4:2.4),y,-2]));put('s_bit'+k,d,qmul(h,rz(k*.4*x)),[2.6,2.5,1.4],[1+tk*1.6,.35,.3,0],e.id+.1*k+(x>0?.05:.35))}}
   if(e.kv)return ooze(fx,p,e,dt,1.2);
   const m=add(p,qrot(q,[0,.1,-3.3]));if(dt>0){if(ch>.02)fx.p(8,m,e.v||Z,.022,1.5+3.4*ch,0,AMB,6+10*ch);else if(o>.3||e.br)fx.p(8,m,e.v||Z,.022,2.2,0,AMB,7);if(e.br&&R_()<.35){fx.p(3,add(p,mul(sph(),2)),mul(e.v||Z,.4),.5+R_()*.4,1.1+R_(),2.4,[.09,.08,.08],.5);fx.sparks(p,2,norm(sph()),60,HOT,40)}}
   for(const x of[-1,1])fx.trail('gd'+e.id+x,add(p,qrot(q,[x*1.7,-2.2,2.6])),1,9,{w:.34,g:-.2,c:HOT,k:21,al:2.2,L:.15})},
  // 眠っている間は、まわりと同じ岩そのもの(岩の皮をかぶっている)。ときどき割れ目から灯りが漏れる。起きると皮が砕け、殻を羽のように上げ、脚を広げてから飛びつく
  mimic(e,cx){const{f,fx,time,dt}=cx,z=own(e,dt),K=e.kv?ez(z.kt/.36):0,sg=e.id&1?1:-1,on=e.wk||e.kv,o=Math.max(0,spr(z,'so',e.kv?1.2:e.op||0,13,.40,dt)),gR=spr(z,'gr',e.kv?.3:e.lg||0,12,.40,dt),gL=spr(z,'gl',e.kv?.3:e.lg||0,10.4,.40,dt),lt=e.lp_?e.lp_.t:0,lp=e.lp_?ez(lt/.22):0,tk=e.tk||0,w=time*(3.5+.5*(e.ph%1))+e.ph,ch=e.ch||0,
    // 飛びつく前に0.3秒かけて後ろへ引き、頭を上げて止まる。飛ぶ瞬間に一気に伸びる
    rc=spr(z,'rc',e.kv?0:e.lp_?lerp(-1.3,-.4,sat((lt-.1)/.3)):ez((ch-.42)/.32),34,.8,dt),pt=spr(z,'pt',e.kv?.4:e.lp_?.18:-.20*(e.lg||0)-.16*ez((ch-.42)/.32),17,.5,dt);
   const q0=qaxis(norm([sin(e.j)*.5,1,Math.cos(e.j)*.5]),e.j+time*.16),q1=qmul(qlook(norm(sub(f.p,e.p)),.08*wv(w*.5)+.6*z.fl+sg*1.2*K),rx(pt)),q=on?qslerp(q0,q1,e.kv?1:smooth(0,.55,e.st>0?1:Math.max(e.lg||0,e.op||0))):q0,sh=e.wk&&!e.lp_&&(e.op||0)<.5?.35*S():0,p=add(e.kv?z.kp:add(e.p,[sh,sh*.6+.3*wv(w)*(e.lg||0),0]),qrot(q,[0,0,on?3.4*rc:0]));
   const pulse=Math.pow(.5+.5*sin(time*1.15+e.ph),6),fw=e.kv?.7*sat(1-z.kt/.1):e.flash||0,la=e.kv?(R_()<.4?2.4:.1):e.wk?1.4+5.5*ch*(.85+.15*sin(time*44)):.15+1.3*pulse,wm=e.kv?0:.012*(e.op||0)+.05*ch*(.6+.4*sin(time*38))/* 1つ目(白く光る)と4つ目(赤熱)は面全体を橙に塗る。強くすると質感が消えるので、縁に残る分だけ */,s=1.20*o,O_=x=>o*(1+.07*wv(w-.45-.3*x))+.03*sin(time*37+x)*ch+.4*Math.max(0,x*z.fl),
    leg=x=>{const g=x>0?gR:gL;return qmul(ry(x*(.10+.55*lp-.25*g*(1-lp)-.16*rc*(1-lp)+.07*wv(w-.4-.35*x))),rz(x*(-.95*(1-g)+.12*wv(w-.7-.35*x)*g-.5*K)))},
    // 殻は甲虫の羽。前の付け根を軸に外へ開き、後ろが上がる
    shl=x=>{const a=O_(x);return qmul(ry(x*.42*a),qmul(rx(-.42*a),rz(-x*.34*a)))};
   if(!on)rock('mm'+e.id,p,q,10.8,e.id%6,.4,.012+.07*pulse+(e.flash||0)*.6);else if(!big(cx,e,p,q,{sR:{q:shl(1)},sL:{q:shl(-1)},gR:{q:leg(1),s:lerp(.72,1,sat(gR))},gL:{q:leg(-1),s:lerp(.72,1,sat(gL))}},[Math.max(fw,wm),.3*K,la,.035*sat(o)],{sR:[Math.max(tk*.4,fw*.5,wm*.5),.3*K,la*.5,.09*sat(o)],sL:[Math.max(tk*.4,fw*.5,wm*.5),.3*K,la*.5,.09*sat(o)]})){const k=e.id%6;{for(const x of[1,-1]){const h=qmul(q,rz(x*s));rock('mm'+e.id+x,add(p,qrot(h,[x*3.6,2.2,.6])),h,5.6,(k+(x>0?0:1))%8,.4,.05+(e.flash||0)*.5)}put('s_core',p,q,1.15,tn(e,.4+.6*(e.ch||0),0),e.id);for(const x of[1,-1])put('s_shell',add(p,qrot(q,[x*4*(x>0?gR:gL),-1,0])),qmul(q,qmul(leg(x),rz(-x*1.6))),[.35,.5,.95],tn(e),e.id+(x>0?.1:.2))}}
   if(e.kv)return ooze(fx,p,e,dt,1.1);
   if(dt>0){const m=add(p,qrot(q,[0,.4,-8]));if(!e.wk){if(pulse>.55&&dist(p,f.p)<620)fx.p(8,add(p,mul(norm(sub(f.p,p)),8.4)),Z,.022,1.5*pulse,0,AMB,6*pulse)}else{fx.p(8,m,e.v||Z,.022,1.3+1.9*(e.ch||0),0,AMB,6+8*(e.ch||0));if(o>.05&&o<.95&&R_()<.8)fx.p(3,add(p,mul(sph(),6)),mul(e.v||Z,.5),.7,1.4+R_()*1.5,1.8,[.26,.24,.22],.35)}
    if(e.lp_)for(const x of[-1,1])fx.p(8,add(p,qrot(q,[x*2,.2,8.6])),e.v||Z,.022,2.6,0,HOT,12)}
   if(e.lp_)fx.trail('mm'+e.id,add(p,qrot(q,[0,.2,8.6])),1,14,{w:1.1,g:-.7,c:HOT,k:21,al:3,L:.24})}},
 ev(e,cx){const{f,fx,cam}=cx,run=mul(f.f,(f.vs||0)*.6),sh=v=>cam.sh=Math.max(cam.sh||0,v);switch(e.t){
  case'sl_fold':fx.p(8,e.p,run,.10,9,.3,AMB,7);break;
  case'sl_down':fx.sparks(e.p,e.c?22:14,norm(sph()),80,GOLD,52);fx.shock(e.p,26+5*Math.min(e.c,7),.26,.5+.06*Math.min(e.c,7));if(e.op>.5&&e.c)fx.light(e.p,[7000,3800,1300],110,.15);break;
  case'kill':if(e.hd&&e.k==='guard')fx.X.at(e.hd,()=>{fx.X.boom(e.p,1.4,run,{air:1,few:1});fx.shock(e.p,100,.42,1.2);sh(.35)});else if(e.hd&&e.k==='mimic')fx.X.at(e.hd,()=>{shards(e.p,9,6,run,70,.5,1.9,.4);fx.shock(e.p,70,.32,1)});break;
  case'gd_shot':fx.p(8,mad(e.p,norm(sub(f.p,e.p)),5),run,.07,17,.2,AMB,9);fx.shock(e.p,34,.2,.7);break;
  case'gd_break':plates(fx,e.p,run,18,2.1,95);fx.shock(e.p,90,.36,1.3);fx.sparks(e.p,44,mul(e.f,-1),130,GOLD,64);fx.light(e.p,[8200,5200,2200],120,.16);fx.p(8,e.p,run,.10,26,.3,AMB,8);sh(.35);break;
  case'gd_down':plates(fx,e.p,run,8,1.2,70);fx.sparks(e.p,30,norm(sph()),110,GOLD,60);fx.shock(e.p,46,.22,.9);break;
  case'mm_wake':case'mm_crack':shards(e.p,e.t==='mm_crack'?18:15,8,run,e.t==='mm_crack'?70:42,.7,3.4,e.t==='mm_crack'?.6:.12);fx.dust(e.p,3,[.20,.19,.18],12);fx.p(8,e.p,run,.12,15,.4,AMB,5);if(e.t==='mm_crack'){fx.shock(e.p,60,.3,1);fx.sparks(e.p,24,norm(sph()),90,GOLD,52)}break;
  case'mm_leap':fx.shock(e.p,54,.28,1);fx.p(8,e.p,run,.08,14,.2,HOT,8);break;
  case'mm_down':shards(e.p,6,5,run,50,.5,1.4,.3);fx.sparks(e.p,18,norm(sph()),90,GOLD,52);fx.shock(e.p,40,.2,.8);break}},
 // 今ある音の高さと重ね方だけで作る。出現・合図・撃破に1つずつ
 sound(e,au){const r=.94+R_()*.12;switch(e.t){
  // 壊れる音がすぐ鳴り、爆発の音は残骸が弾ける時に合わせる
  case'kill':if(!e.hd)return false;au.f('break_metal',e.p,{rate:1.5*r,g:-3});au.f('blast_m',e.p,{rate:(e.k==='guard'?.85:1.05)*r,delay:e.hd});au.f('debris_metal',e.p,{rate:r,delay:e.hd+.05});return true;
  case'sl_in':if(e.i===0)au.f('pass_large',e.p,{rate:1.7,g:2,near:.3});return true;
  case'sl_fold':if(au.lim('slf',.09)){au.f('warn_brake',e.p,{rate:1.9*r,g:-3,near:.3});au.f('pass_large',e.p,{rate:1.5*r,g:1,near:.25,delay:.5})}return true;
  case'sl_down':if(e.c&&au.lim('sld',.05))au.f('break_ice',e.p,{rate:1+.07*Math.min(e.c,8),g:-2,near:.3});return true;
  case'gd_in':au.f('pass_large',e.p,{rate:.8,g:3,near:.3});return true;
  case'gd_open':au.f('warn_pull',e.p,{rate:1.25,g:1,near:.3});return true;
  case'gd_shot':au.f('blast_s',e.p,{rate:.8*r,g:2,near:.3});return true;
  case'gd_break':au.f('break_metal',e.p,{rate:.7*r,g:6,near:.35});au.f('blast_m',e.p,{rate:.9,g:3,near:.3});au.f('debris_metal',e.p,{rate:.9,g:3,near:.3,delay:.12});return true;
  case'gd_down':au.f('blast_l',e.p,{rate:1.05,g:2,near:.25,delay:.5});return true;
  case'mm_wake':if(au.lim('mmw',.1)){au.f('break_rock',e.p,{rate:.9*r,g:4,near:.35});au.f('warn_pull',e.p,{rate:1.5*r,g:3,near:.3,delay:.12})}return true;
  case'mm_crack':au.f('break_rock',e.p,{rate:.7*r,g:6,near:.35});au.f('break_metal',e.p,{rate:1.1,g:1,near:.3});return true;
  case'mm_leap':au.f('launch',e.p,{rate:1.5*r,g:2,near:.3});return true;
  case'mm_down':au.f('break_rock',e.p,{rate:1.1*r,g:3,near:.3});au.f('debris_rock',e.p,{rate:1.1,g:1,near:.3,delay:.08});return true}}}};
