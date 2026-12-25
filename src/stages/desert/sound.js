// 効果音。大きな石は低くゆっくり、砂は高く薄く。1つの出来事を2〜4枚重ねて作る
const R_=Math.random;
export function sound(e,au){const r=.94+R_()*.12,p=e.p;switch(e.t){
 case'stray':au.f('blast_m',p,{rate:1.1*r,g:0,near:.4});return true;
 case'ptop':{// 根元が砕ける → 石がきしむ → 風を切って倒れる
  const n=e.n||0;if(n&&!au.lim('pt',.12))return true;au.f('break_rock',p,{rate:.74*r,g:n?0:4,near:.4});au.f('debris_rock',p,{rate:.82*r,g:n?-2:2,near:.4,delay:.05});if(!n){au.f('breach',p,{rate:.62,g:-2,near:.45});au.f('warn_pull',p,{rate:.36,g:-3,near:.5,delay:.18});au.f('pass_large',p,{rate:.55,g:2,near:.45,delay:1.15})}return true}
 case'pland':if(e.k===1){au.f('blast_xl',p,{rate:.60*r,g:3,near:.4});au.f('crash',p,{rate:.62*r,g:1,near:.4});au.f('debris_rock',p,{rate:.66*r,g:3,near:.4,delay:.12})}else if(au.lim('pl',.10)){au.f('blast_l',p,{rate:.62*r,g:0,near:.4});au.f('debris_rock',p,{rate:.8*r,g:0,near:.4,delay:.06})}return true;
 case'phit':if(au.lim('ph',.05)){au.f('break_metal',p,{rate:.86*r,g:e.big?4:1,near:.4});au.f('blast_s',p,{rate:.9*r,g:0,near:.4})}return true;
 case'phold':au.f('break_rock',p,{rate:.55,g:-1,near:.5});return true;
 case'pguard':if(au.lim('pg',.07))au.f('debris_rock',p,{rate:1.7*r,g:-8,near:.4});return true;
 case'mark':if(au.lim('mk',.2))au.f('warn_wall',null,{rate:1.15,g:-2});return true;
 case'popup':au.f('breach',p,{rate:1.0*r,g:2,near:.35});au.f('debris_rock',p,{rate:1.35*r,g:0,near:.35});return true;case'dive':au.f('breach',p,{rate:1.25*r,g:-4,near:.4});return true;
 case'spit':au.f('launch',p,{rate:.8*r,g:-3,near:.4});return true;
 case'heave':au.f('warn_pull',p,{rate:.45,g:3,near:.3});au.f('debris_rock',p,{rate:.6,g:-1,near:.4});return true;
 case'stomp':if(e.hv){au.f('blast_xl',p,{rate:.44,g:6,near:.25});au.f('crash',p,{rate:.5,g:3,near:.3});au.f('breach',p,{rate:.6,g:4,near:.3,delay:.05})}else{au.f('blast_l',p,{rate:.42*r,g:e.k?-3:1,near:.35});au.f('debris_rock',p,{rate:.55*r,g:-2,near:.4,delay:.08})}return true;
 case'wpass':au.f('pass_large',null,{rate:.8,g:3});return true;
 case'trip':au.f('break_rock',p,{rate:.5,g:7,near:.2});au.f('blast_xl',p,{rate:.7,g:4,near:.25});return true;
 case'kneefall':au.f('blast_xl',p,{rate:.36,g:7,near:.2});au.f('crash',p,{rate:.4,g:5,near:.25});au.f('debris_rock',p,{rate:.5,g:4,near:.3,delay:.2});return true;
 case'roar':au.f('warn_pull',p,{rate:.26,g:7,near:.15});au.f('breach',p,{rate:.36,g:4,near:.2});au.f('blast_xl',p,{rate:.28,g:2,near:.2,delay:.1});return true;
 case'raise':au.f('breach',p,{rate:.55,g:1,near:.4});au.f('debris_rock',p,{rate:.6,g:0,near:.4});return true;case'risen':au.f('crash',p,{rate:.9,g:-5,near:.4});return true;
 case'gaze':if(au.lim('gz',.4))au.f('warn_wall',null,{rate:.7,g:0});return true;
 case'windup':au.f('warn_pull',p,{rate:.8,g:2,near:.3});return true;case'throw':au.f('pass_large',p,{rate:.7,g:4,near:.3});return true;
 case'cbreak':if(au.lim('cb',.06))au.f('break_rock',p,{rate:1.2*r,g:0,near:.35});return true;
 case'seg':au.f('blast_xl',p,{rate:.8,g:6,near:.15});au.f('break_rock',p,{rate:.55,g:6,near:.2});au.f('debris_rock',p,{rate:.6,g:4,near:.2,delay:.2});return true;
 case'blow':if(au.lim('bl',.09))au.f('blast_l',p,{rate:.8*r,g:2,near:.25});return true;
 case'collapse':au.f('blast_xl',p,{rate:.30,g:9,near:.1});au.f('crash',p,{rate:.34,g:7,near:.15,delay:.15});au.f('blast_xl',p,{rate:.42,g:5,near:.15,delay:.5});au.f('debris_rock',p,{rate:.42,g:6,near:.2,delay:.6});return true}
 return false}
