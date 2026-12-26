// 嵐の海の効果音。海・砲・船体の音は自作(snd.js)、爆発と予告の輪郭は共通の素材を重ねる
import{one,now}from'./snd.js';import{mobs}from'./mobs_look.js';
const MB=mobs({});
// 自作の低い音だけでは、こもって軽く聞こえる。砲口の破裂と鉄のきしみを上に重ねる(自作の音の準備中も無音にならない)
const TOP={gun:[['launch',.95,-3],['impact',.7,-4]],groan:[['debris_metal',.55,-5]],bell:[['debris_metal',.9,-12]]};
const R=Math.random;
export function sound(e,au){const r=.94+R()*.12,p=e.p,g=now.f?.g_,sh=g&&g.hid>0?900:18000,o=(k,q,a)=>{for(const[c,x,y]of TOP[k]||[])au.f(c,q,{rate:x*Math.sqrt(a.rate||1),g:y+(a.g||0)-(a.lp<2e3?10:0),near:a.near,delay:a.delay||0});return one(au,k,q,a)};if(MB.sound(e,au,o))return true;switch(e.t){
 // 痛い物の前ぶれ: 0.6秒以上前。一斉射は低く二度、巡航弾は高く一度
 case'aimS':au.f('warn_wall',null,{rate:.82,g:2});au.f('warn_brake',p,{rate:.62,g:0,near:.2,delay:.42});return true;
 case'samwarn':au.f('warn_pull',p,{rate:1.35,g:2,near:.4});return true;
 case'spoutin':au.f('inhale',p,{rate:.7,g:4,near:.4});return true;
 // 砲。波の陰に居る間は、こもって遠くに聞こえる
 case'muz':if(au.lim('mz',.08))o('gun',p,{rate:1.12*r,g:-1,near:.34,lp:sh});return true;
 case'volleyS':for(let i=0;i<3;i++)o('gun',p,{rate:(.80-.05*i)*r,g:3-i,near:.34,delay:i*.055,lp:sh});return true;
 case'col':if(au.lim('cl',e.sh?.045:.10))o('col',p,{rate:(e.sh?.92:1.5)*r,g:e.sh?0:-9,near:.42});return true;
 case'pit':if(au.lim('pit',.12))o('col',p,{rate:2.1*r,g:-17,near:.5});return true;
 case'lzsea':if(au.lim('lzs',.12))o('col',p,{rate:.8*r,g:-5,near:.4});return true;
 case'wall':o('wall',p,{rate:r,g:4,near:.4});return true;
 case'wallhit':if(au.lim('wh',.06))o('col',p,{rate:1.25*r,g:-1,near:.35});return true;
 case'crest':o('crest',null,{rate:r,g:-3+4*(e.k||0)});return true;
 case'slam':if(au.lim('sl',.5)){o('slam',p,{rate:1.35*r,g:0,near:.5});if(R()<.5)o('groan',p,{rate:1.3*r,g:-4,near:.5})}return true;
 case'skislam':if(au.lim('sk',.1))o('col',p,{rate:1.3*r,g:-7,near:.4});return true;
 case'samup':au.f('missile',p,{rate:.8*r,g:2,near:.35});return true;
 case'samhit':au.f('blast_s',p,{rate:r,g:0,near:.3});if(e.w)o('col',p,{rate:.9*r,g:-2,near:.4});return true;
 case'sink':au.f('blast_xl',p,{rate:.75,g:-1,near:.35});o('groan',p,{rate:.9,g:-2,near:.4,delay:.7});o('slam',p,{rate:.95,g:-5,near:.5,delay:1.5});return true;
 case'sinkboom':au.f('blast_l',p,{rate:r,g:0,near:.3});return true;
 case'turdie':au.f(e.big?'blast_l':'blast_m',p,{rate:.9*r,g:2,near:.3});au.f('break_metal',p,{rate:.7,g:1,near:.3});return true;
 case'spouthit':o('slam',null,{rate:1.4,g:1});return true;
 case'thunder':o('thun',null,{rate:r,g:-1,delay:e.d,pan:(R()-.5)*1.2,lp:e.d>1.6?700:2600});return true;
 case'bell':o('bell',p,{rate:r,g:-17,near:.7});return true;
 // 巨大空母
 case'lift':o('groan',p,{rate:.66*r,g:5,near:.24});return true;
 case'bslam':o('slam',p,{rate:.74*r,g:7*e.k-4,near:.26});o('groan',p,{rate:.8*r,g:-3,near:.3,delay:.5});return true;
 case'dud':if(au.lim('dud',.1))o('col',p,{rate:.62*r,g:-3,near:.45});return true;
 case'dudblow':au.f('blast_l',p,{rate:.62,g:3*e.k-2,near:.24});o('slam',p,{rate:.9,g:-2,near:.26,delay:.06});o('groan',p,{rate:.74,g:-2,near:.26,delay:.3});return true;
 case'surge':o('slam',null,{rate:1.2,g:3});return true;
 case'launch':au.f('launch',p,{rate:.85,g:2,near:.35});return true;
 case'eyedie':au.f('blast_xl',p,{rate:.92,g:-1,near:.2});au.f('break_metal',p,{rate:.5,g:0,near:.2});o('groan',p,{rate:.8,g:-1,near:.25,delay:.35});return true;
 case'stun':au.f('warn_wall',null,{rate:.62,g:3,delay:.5});return true;
 case'bblow':au.f(e.k>1.4?'blast_l':'blast_m',p,{rate:.86*r,g:1,near:.25});return true;
 case'crack':o('crack',p,{rate:.92,g:3,near:.18});au.f('blast_xl',p,{rate:.6,g:0,near:.2});o('slam',p,{rate:.62,g:0,near:.2,delay:1.7});return true;
 case'rage':o('groan',null,{rate:.55,g:5});au.f('warn_wall',null,{rate:.7,g:2});return true}}
