// 海の中の音の当て方。浅い爆発=低く膨らむ泡 深い爆発=短く硬い一撃 予兆=探信音ときしみ。合成が済むまでの数秒だけ、共通の素材を低くして代える
import{one}from'./syn.js';
const R=Math.random,r=()=>.95+R()*.1;
export function sound(e,au){const f=(...a)=>au.f(...a),o=(k,p,q,...alt)=>{if(!one(au,k,p,q))for(const a of alt)f(...a)};switch(e.t){
 case'cblast':case'mhit':{const d=e.d||0,big=e.t==='cblast',k=big?1:-4;if(!big&&!au.lim('mhit',.045))return true;const sh=Math.max(0,.5+d*.8),dp=Math.max(0,.5-d*.8);
  if(sh>.1)o('wide',e.p,{rate:(big?.92:1.35)-.10*d,g:k+5*Math.min(1,sh)-3,near:.3},['blast_l',e.p,{rate:.6*r(),g:k,near:.3}]);
  if(dp>.1)o('snap',e.p,{rate:(big?.92:1.18)-.08*d,g:k+6*Math.min(1,dp)-3,near:.3},['blast_m',e.p,{rate:1.3*r(),g:k,near:.3}]);
  if(big)f('blast_m',e.p,{rate:(.62-.25*d)*r(),g:-5,near:.35});return true}
 case'dcboom':o('wide',e.p,{rate:.82,g:5,near:.3},['blast_l',e.p,{rate:.58*r(),g:5,near:.35}]);return true;
 case'dcs':o('ping',null,{rate:.62,g:-6},['launch',null,{rate:.5,g:-3}]);return true;
 case'clang':if(au.lim('clang',.12)){f('break_metal',e.p,{rate:.62*r(),g:-3,near:.4});one(au,'creak',e.p,{rate:1.7,g:-10,near:.4})}return true;
 case'fishwarn':if(one(au,'ping',e.p,{rate:1.42,g:1,near:.4})){one(au,'ping',e.p,{rate:1.42,g:1,near:.4,delay:.13});one(au,'ping',e.p,{rate:1.6,g:1,near:.4,delay:.26})}else f('warn_pull',e.p,{rate:1.7,g:3,near:.5});return true;
 case'fishdash':o('sweep',e.p,{rate:1.5,g:2,near:.4},['pass_large',e.p,{rate:1.25*r(),g:3,near:.4}]);return true;
 case'tubes':o('ping',e.p,{rate:.80,g:3,near:.35},['warn_brake',e.p,{rate:.9,g:2,near:.5}]);one(au,'ping',e.p,{rate:.80,g:3,near:.35,delay:.32});return true;
 case'torpfire':o('tube',e.p,{g:4,near:.35},['launch',e.p,{rate:.62*r(),g:3,near:.4}]);return true;
 case'ventwarn':o('creak',e.p,{rate:.62,g:-1,near:.4},['warn_wall',e.p,{rate:.7,g:0,near:.45}]);return true;
 case'ventblow':o('vent',e.p,{g:4,near:.3},['breach',e.p,{rate:.62*r(),g:2,near:.35}]);return true;
 case'wake':f('warn_wall',e.p,{rate:.55,g:3,near:.4});o('creak',e.p,{rate:.55,g:7,near:.25},['debris_metal',e.p,{rate:.42,g:3,near:.4}]);return true;
 case'slapwarn':f('warn_brake',null,{rate:e.b>0?1.25:.70,g:3});o('creak',e.p,{rate:e.b>0?1.25:.75,g:3,near:.25});return true;
 case'slap':o('sweep',null,{rate:.72,g:9},['pass_large',null,{rate:.55,g:7}]);return true;
 case'gateopen':f('debris_metal',e.p,{rate:.38,g:4,near:.4});o('creak',e.p,{rate:.42,g:8,near:.2},['spool',e.p,{rate:.55,g:4,near:.4}]);return true;
 case'open':f('spool',null,{rate:.62,g:4});one(au,'ping',null,{rate:.5,g:2});return true;
 case'creak':o('creak',e.p,{rate:(.62+.4*R())*(1-.12*e.k),g:3+4*e.k,near:.25},['debris_metal',e.p,{rate:.36,g:4,near:.4}]);if(e.k>.8)f('break_metal',e.p,{rate:.5*r(),g:1,near:.4});return true;
 case'crushstep':f('break_metal',e.p,{rate:.42,g:5,near:.35});o('snap',e.p,{rate:.55,g:8,near:.2},['debris_metal',e.p,{rate:.34,g:6,near:.35}]);one(au,'creak',e.p,{rate:.45,g:6,near:.2,delay:.15});return true;
 case'implode':o('implode',null,{g:11},['blast_xl',null,{rate:.52,g:8}],['breach',null,{rate:.45,g:5,delay:.35}]);f('blast_xl',null,{rate:.42,g:2,delay:.6});return true;
 case'rage':f('warn_wall',null,{rate:.5,g:5});one(au,'creak',null,{rate:.5,g:6});return true}
 return false}
