// 効果音: 火・根・虫。曲には触れない。既にある音を高さと重ね方で作り替える
import{sound as mob}from'./mobs_look.js';
const R=Math.random;
export function sound(e,au){const f=(...a)=>au.f(...a),r=()=>.94+R()*.12;if(mob(e,f,au))return true;switch(e.t){
 // 着火: 火打ちの硬い音 → 燃え上がる低い息。燃え広がりは間を空けて重ねる
 case'ember':f('launch',e.p,{rate:.8,g:0,near:.3});f('break_metal',e.p,{rate:.5,g:-4,near:.3});return true;
 case'ign':if(e.first){f('release',e.p,{rate:.70*r(),g:3,near:.35});f('launch',e.p,{rate:.62*r(),g:2,near:.3});f('debris_rock',e.p,{rate:1.7*r(),g:-5,near:.3,delay:.10})}else if(au.lim('ig',.07)){f('launch',e.p,{rate:(.78+.4*R()),g:-8,near:.3});if(R()<.4)f('debris_ice',e.p,{rate:.55*r(),g:-9,near:.3})}return true;
 case'windw':f('pass_large',null,{rate:.40,g:3});f('debris_ice',null,{rate:.42,g:-6,delay:.15});f('warn_wall',null,{rate:.70,g:-4});return true;
 case'windc':f('pass_large',null,{rate:.62,g:5});return true;
 case'wake':if(au.lim('wk',.08)){f('warn_pull',e.p,{rate:1.4*r(),g:4,near:.45});f('break_metal',e.p,{rate:1.5,g:-4,near:.4})}return true;
 case'leap':f('pass_small',e.p,{rate:.72,g:4,near:.4});return true;
 case'lit':f('blast_m',e.p,{rate:.62,g:3,near:.3});f('launch',e.p,{rate:.5,g:4,near:.3});return true;
 case'rootf':f('launch',e.p,{rate:.48*r(),g:5,near:.3});f('break_rock',e.p,{rate:.62*r(),g:3,near:.3,delay:.1});return true;
 case'drink':f('beam_end',e.p,{rate:.6,g:1,near:.3});f('debris_ice',e.p,{rate:.5,g:0,near:.3});return true;
 case'drinkall':f('beam_start',null,{rate:.38,g:4});f('debris_ice',null,{rate:.40,g:5,delay:.3});f('spool',null,{rate:.5,g:2,delay:.4});return true;
 case'quake':f('breach',null,{rate:.40,g:6});f('debris_rock',null,{rate:.45,g:6,delay:.2});return true;
 case'topple':f('break_rock',null,{rate:.40,g:7});f('blast_xl',null,{rate:.55,g:5,delay:.72});f('debris_rock',null,{rate:.42,g:7,delay:.8});return true;
 case'slam':f('blast_l',e.p,{rate:.60,g:5,near:.3});f('debris_rock',e.p,{rate:.62,g:5,near:.3,delay:.08});return true;
 case'mouth':f('blast_m',e.p,{rate:.75,g:1,near:.3});return true;
 case'puffs':f('pass_large',e.p,{rate:.75,g:1,near:.3});return true;
 case'rage':f('warn_wall',null,{rate:.55,g:5});return true;
 case'blow':f('blast_m',e.p,{rate:.8*r(),g:2,near:.25});return true}
 return false}
