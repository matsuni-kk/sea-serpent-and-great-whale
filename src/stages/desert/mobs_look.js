// 道中だけの敵3種類(fish・scorp・cobra)の骨の動き・合図・音・仮の形。動きは mobs.js
// 部位は胴 → 付け根 → 先の順に0.1〜0.2秒ずつ遅らせ、ばねで行き過ぎてから戻す。look.js の big: に立体が無い時と、最大数を超えた時は、今ある部品で描く
import{add,sub,mul,mad,norm,cross,dist,dot,clamp,sat,smooth,lerp,qrot,qmul,qaxis,qlook,qbasis}from'../../math.js';import{SIZE,bend}from'./mobs.js';
const R_=Math.random,S=()=>R_()*2-1,Z=[0,0,0],AMB=[1,.62,.22],HOT=[1,.44,.13],GOLD=[1,.74,.34],SAND=[.60,.44,.27],sin=Math.sin,rx=a=>qaxis([1,0,0],a),ry=a=>qaxis([0,1,0],a),rz=a=>qaxis([0,0,1],a),sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},ez=t=>{t=sat(t);return t*t*(3-2*t)},wv=a=>sin(a+.5*sin(a));
// 見た目だけのばね: 目標 g へ速さ w で寄る。c が小さいほど行き過ぎる
const spr=(z,k,g,w,c,dt)=>{const n=dt*w>.5?2:1,m=Math.min(dt,.05)/n,v=k+'_';z[k]??=g;z[v]??=0;for(let i=0;i<n;i++){z[v]+=((g-z[k])*w*w-2*c*w*z[v])*m;z[k]+=z[v]*m}return z[k]};
// 1体ごとの入れ物。弾が当たると当たった側へ傾いて戻る。倒れた後は残骸の場所を進め、爆発もそこで起こす
const own=(e,dt,fall)=>{const z=e.z||(e.z={kt:0,fl:0,fl_:0});if(e.hz!==z.hz){z.hz=e.hz;z.fl_=clamp(z.fl_+(e.hx||1)*8,-10,10)}spr(z,'fl',0,22,.28,dt);if(e.kv){z.kp||=(e.b?.p||e.kv.p).slice();z.kt+=dt;z.kp=add(mad(z.kp,e.kv.v||Z,1.7*dt),[0,-fall*z.kt*dt,0]);const o=e.b?[0,3,0]:Z;for(let i=0;i<3;i++)e.kv.p[i]=z.kp[i]+o[i]}return z};
const ooze=(fx,p,dt,k)=>{if(!(dt>0))return;fx.p(8,add(p,mul(sph(),3*k)),Z,.05,(6+R_()*5)*k,0,HOT,5);if(R_()<.8)fx.p(1,add(p,mul(sph(),3*k)),[0,8,0],.6+R_()*.4,(2.5+R_()*2)*k,3,[.06,.05,.045],.6);if(R_()<.5)fx.sparks(p,3,norm(sph()),60,GOLD,44)};
// 敵の名前 → 立体の名前(look.js の big と assets/boss の名前)。食い違うと、黙って仮の形になる
export const BODY={fish:'desert_fish',scorp:'desert_scorpion',cobra:'desert_cobra'};
export const looks=({put,wave,chunks,dustAt,WD})=>{
 const big=(cx,e,p,q,loc,all,st)=>{const B=cx.R?.big,k=BODY[e.k];if(!B?.has?.(k))return false;const s=B.S[k];if(s.c>=s.max)return false;B.put(k,B.pose(k,p,q,SIZE[e.k],loc),SIZE[e.k],all,st||{},e.z);return true};
 // 砂しぶき: 輪に広がる砂と、高く飛ぶ粒、低い畝
 const splash=(fx,p,k,sd)=>{for(let i=0;i<9*k;i++){const a=R_()*6.28,r=R_()*5*k;fx.p(3,[p[0]+Math.cos(a)*r,p[1]+1,p[2]+Math.sin(a)*r],[Math.cos(a)*(8+R_()*16),(16+R_()*34)*k,Math.sin(a)*(8+R_()*16)],.9+R_()*.9,(2.2+R_()*2.4)*k,2.2,SAND,.55)}for(let i=0;i<10*k;i++)fx.p(23,p,[S()*36,40+R_()*56*k,S()*36],1.1+R_()*.6,.13+R_()*.18,0,[1,.82,.55],1.6);if(sd)wave(p,[WD[0],0,WD[2]],15*k,3*k,52,.7)};
 // 管: 点の列に沿って節を並べる。先へ細る節を重ね、鱗のように見せる
 const tube=(P,r,id,t)=>{for(let i=0;i<P.length-1;i++){const d=sub(P[i+1],P[i]),L=Math.hypot(...d)||1,y=mul(d,1/L),x=norm(cross(y,Math.abs(y[1])>.9?[1,0,0]:[0,1,0]));put('d_snk',P[i],qbasis(x,y,cross(x,y)),[r(i),L*1.28,r(i)],t,id+'_'+i)}};
 return{units:{
  fish(e,cx){if(e.nw)return;const{fx,time,dt}=cx,z=own(e,dt,60),K=e.kv?ez(z.kt/.28):0,sg=e.id&1?1:-1,w=time*(6.4+1.6*(e.ph%1))+e.ph,gy=e.gy;
   if(!e.kv&&e.dp<9){const k=1-smooth(-1,9,e.dp);put('d_mound',[e.p[0],gy-.7,e.p[2]],qlook(norm([e.f[0],0,e.f[2]]),0),[5.4,5*k,7.5],[1,(e.id*.31)%1,0,0],e.id+.5);if(dt>0)for(let i=0;i<2;i++)fx.p(3,[e.p[0]+S()*4,gy+2,e.p[2]+S()*4],add(mul(WD,10),[S()*4,5+R_()*7,S()*4]),.6+R_()*.6,1.5+R_()*1.6,2.2,SAND,.32)}
   if(e.dp<-4&&!e.kv)return;const op=spr(z,'op',e.kv?.25:e.op||0,15,.36,dt),fw=e.kv?.7*sat(1-z.kt/.1):e.flash||0,p=e.kv?z.kp:e.p,q=qmul(qlook(e.f,(e.roll||0)+.7*z.fl+sg*2.2*K),rx(.05*wv(w*.5)));
   // 胴 → ひれ(0.1秒遅れ) → 尾の付け根 → 尾びれ。跳ねている間は大きく打ち、いちばん高い所で張ったまま滑る
   const a=x=>-1.15*(1-op)+op*(.10+.26*wv(w-.6-.25*x))+.45*Math.max(0,x*z.fl)-(x*sg>0?.8*K:-.3*K);
   if(!big(cx,e,p,q,{wR:{q:rz(a(1))},wL:{q:rz(-a(-1))},s1:{q:ry(.24*wv(w-.9)+.3*K*sg)},tail:{q:ry(.42*wv(w-1.7)+.5*K*sg)}},[fw,e.kv?.5:0,e.kv?2:.9+.5*op,e.kv?.5:0]))put('d_scarab',p,q,.9,1+fw*2,e.id);
   if(e.kv)return ooze(fx,p,dt,.8);if(dt>0&&R_()<.75)fx.p(3,add(p,qrot(q,[S()*2,-1,3+R_()*4])),mul(e.f,-10),.5+R_()*.5,.8+R_()*1.1,2,SAND,.40);
   if(op>.4)for(const x of[-1,1])fx.trail('fs'+e.id+x,add(p,qrot(qmul(q,rz(x*a(x))),[x*9.9,0,.7])),.8,9,{w:.28,g:.1,c:GOLD,k:0,al:1.5*op,L:.34})},
  // 尾は節ごとに0.1秒ずつ遅れて曲がる。はさみは、溜める間は開いて止まり、撃つ瞬間に閉じる。脚は左右交互にこぐ
  scorp(e,cx){if(e.nw||!e.b)return;const{fx,time,dt}=cx,z=own(e,dt,34),K=e.kv?ez(z.kt/.45):0,sg=e.id&1?1:-1,S1=SIZE.scorp,st=e.st>0?1:0,w=time*(8.2+(e.ph%1))+e.ph,b=time*3.6+e.ph,A=e.kv?.02:bend(e),fw=e.kv?.7*sat(1-z.kt/.1):e.flash||0,ch=e.ch||0;
   const t1=spr(z,'t1',A,24,.5,dt),t2=spr(z,'t2',z.t1,30,.5,dt),t3=spr(z,'t3',z.t2,30,.45,dt),t4=spr(z,'t4',z.t3+.10*ch,30,.4,dt),rc=spr(z,'rc',e.kv?0:.8*(e.op||0)*(1-ch*.4)-1.5*(e.wh||0),20,.5,dt),cl=spr(z,'cl',e.kv?.9:st?-.25:.16+.42*(e.op||0)-.5*(e.wh||0),18,.45,dt),jt=ch*.02*sin(time*46);
   const p=add(e.kv?z.kp:e.b.p,add([0,.28*wv(b)-st*1.6-1.2*Math.max(0,rc)*.5,0],qrot(e.b.q,[0,0,-1.6*Math.min(0,rc)-.8*(e.tk||0)]))),q=qmul(e.b.q,qmul(rz(.35*z.fl+.05*sin(w*.5)+sg*.9*K+st*.10*sin(time*17)),rx(-.07*rc+.03*wv(b-.4))));
   const leg=x=>qmul(ry(x*(st||e.kv?.3:.17*wv(w+(x>0?0:3.14)))),rz(x*(-.10+.10*Math.max(0,sin(w+(x>0?1.2:4.3)))+.5*K+.22*st))),claw=x=>qmul(ry(-x*(cl+.05*wv(b-.8-.4*x))),rx(.12*(e.op||0)+.06*wv(b-1.1-.4*x)-.3*st)),ti=(a,k)=>qmul(rx(-(a+jt)),ry((1-(e.op||0)*.7)*.09*wv(b-.5*k)+.10*z.fl)),nl=e.kv?(R_()<.4?3:.2):st?.25+.4*(R_()<.3):.8+1.6*(e.op||0)+7*ch*(.85+.15*sin(time*42));
   if(!big(cx,e,p,q,{gR:{q:leg(1)},gL:{q:leg(-1)},cR:{q:claw(1)},cL:{q:claw(-1)},t1:{q:ti(t1,1)},t2:{q:ti(t2,2)},t3:{q:ti(t3,3)},sting:{q:ti(t4,4)}},[fw,e.kv?.55:st*.25,e.kv?1.2:.7,e.kv?.5:.12*st],{t3:[Math.max(fw*.5,ch*.12),0,nl,.5*ch]})){put('d_bull',add(p,[0,-5,0]),q,.9,[1+fw*2,.3,e.nd?1:.2,0],e.id)}
   const n=e.p;if(e.kv)return ooze(fx,p,dt,1.4);
   if(dt>0){for(const x of[-1,1])if(R_()<.5)fx.p(3,add([p[0],e.gy+1,p[2]],qrot(e.b.q,[x*9*S1,0,S()*8])),[S()*6,4+R_()*7,S()*6],.7+R_()*.7,1.6+R_()*1.8,2.2,SAND,.30);if(e.nd){fx.p(8,n,Z,.05,5.5+6*ch,0,AMB,9+16*ch);fx.p(8,n,Z,.05,1.8+1.6*ch,0,[1,.9,.7],16+20*ch);if(ch>.1&&R_()<ch){const d=norm(sph());fx.p(0,mad(n,d,13),mul(d,-46),.26,.10,0,AMB,22)}}if(st){if(R_()<.5)fx.sparks(n,2,norm(sph()),50,HOT,36);if(R_()<.4)fx.p(1,add(p,mul(sph(),5)),[0,9,0],.8,2+R_()*2,2.6,[.08,.07,.06],.45)}}
   // 開いている節の印: 細い輪が縮んで、撃つまでの残りを知らせる
   if(e.nd){const P=[],r=(6+9*(1-ch));for(let i=0;i<=22;i++){const a=i/22*6.2832;P.push(add(n,add(mul(cx.f.rt,Math.cos(a)*r),mul(cx.f.up,sin(a)*r))))}fx.strip(P,()=>.55,AMB,()=>3.2+4*ch,21,.3)}},
  cobra(e,cx){if(e.nw||!e.b||!e.hq)return;const{fx,time,dt}=cx,z=own(e,dt,50),K=e.kv?ez(z.kt/.4):0,sg=e.sg,b=time*(3.2+.6*(e.ph%1))+e.ph,P=e.hq.P,{k,ph,W}=e.b,S1=SIZE.cobra,ch=e.ch||0,fw=e.kv?.7*sat(1-z.kt/.1):e.flash||0;
   const op=spr(z,'op',e.kv?.35:e.op||0,13,.34,dt),hd=spr(z,'hd',e.kv?.8:(e.sk||0)*.9,17,.38,dt),p=e.kv?z.kp:e.b.p,q=qmul(e.b.q,qmul(rz(.30*z.fl-sg*1.1*K),rx(.03*wv(b)-.5*K))),fold=x=>qmul(ry(-x*(1.28*(1-op)-.10*op+.07*wv(b-.5-.3*x)*op+.22*Math.max(0,hd)+.35*Math.max(0,x*z.fl))),rx(.05*wv(b-.9)));
   const ht=e.kv?(R_()<.4?2.4:.1):.8+.8*op+6*ch*(.85+.15*sin(time*44));
   if(!big(cx,e,p,q,{hR:{q:fold(1)},hL:{q:fold(-1)},head:{q:qmul(rx(-.22*hd+.05*wv(b-.7)+.5*K),ry(.05*wv(b*.7-.6)))}},[fw,e.kv?.55:0,ht,e.kv?.4:0]))put('d_burrow',p,q,1,1+fw*2,e.id);
   if(e.kv){ooze(fx,p,dt,1.2);if(z.kt>.05)return}
   // 首から下: 柱を1周半巻いた胴と、そこから首へ渡る曲がった管。伸びる時は巻きが柱の上を滑る
   const R=mul(P.R,e.sg),Fw=mul(P.F,-1),at=(a,r,y)=>[P.x+(Fw[0]*Math.cos(a)+R[0]*sin(a))*r,y,P.z+(Fw[2]*Math.cos(a)+R[2]*sin(a))*r],L=[],a0=ph+.75;for(let j=17;j>=0;j--)L.push(at(a0+j*.52,W+.12*wv(b-j*.5),e.Y-9-4*(1-k)-j*1.75));
   tube(L,i=>lerp(.7,2.7,sat(i/9)),'cbc'+e.id,[1,.4,0,0]);
   const c0=L[L.length-1],c1=at(a0-.62,W+2,e.Y-8),n1=add(p,qrot(q,[0,-10.6*S1,0])),n0=sub(n1,qrot(q,[0,7,0])),N=[];for(let i=0;i<=6;i++){const u=i/6,v=1-u;N.push(add(add(mul(c0,v*v*v),mul(c1,3*v*v*u)),add(mul(n0,3*v*u*u),mul(n1,u*u*u))))}tube(N,i=>lerp(2.8,3.3,i/6),'cbn'+e.id,[1,.4,0,0]);
   if(dt>0){if(e.a<1||e.a>2.9)for(let i=0;i<2;i++){const q_=L[R_()*L.length|0];fx.p(3,q_,[S()*3,-12,S()*3],1,1.3+R_()*1.4,1.8,[.62,.50,.36],.36)}if(ch>0)fx.p(8,add(p,qrot(q,[0,2.4*S1,-3.6*S1])),Z,.022,2.5+4.5*ch,0,AMB,7+10*ch)}}},
 ev(e,cx){const{f,fx,cam}=cx,sh=v=>cam.sh=Math.max(cam.sh||0,v);switch(e.t){
  case'fs_out':splash(fx,e.p,.85,e.i%2===0);break;case'fs_in':splash(fx,e.p,.65,0);break;
  case'fs_down':fx.sparks(e.p,12,norm(sph()),80,GOLD,46);dustAt(fx,e.p,3,16,2.4,.4);break;
  case'sc_in':splash(fx,e.p,2,1);fx.shock(e.p,70,.35,.8);sh(.25);break;
  case'sc_up':dustAt(fx,e.p,5,12,3,.4);break;
  case'sc_shot':fx.p(8,e.p,Z,.08,18,.2,AMB,9);fx.shock(e.p,40,.22,.8);break;
  case'sc_stop':chunks(fx,e.p,9,4,[0,14,0],60,.8,1.7);fx.shock(e.p,80,.34,1.2);fx.sparks(e.p,40,[0,1,0],120,GOLD,60);fx.light(e.p,[8200,5000,1900],120,.16);fx.p(8,e.p,Z,.10,22,.3,AMB,8);sh(.3);break;
  case'sc_down':chunks(fx,e.p,8,6,[0,18,0],50,1,2);dustAt(fx,e.p,8,26,5,.5);break;
  case'cb_out':dustAt(fx,e.p,6,12,4,.4,[.62,.50,.36]);chunks(fx,e.p,3,8,Z,10,.7,1.8);break;
  case'cb_shot':fx.p(8,e.p,Z,.08,16,.2,AMB,8);fx.shock(e.p,36,.2,.7);break;
  case'cb_down':chunks(fx,e.p,7,5,[0,8,0],46,.9,1.9);fx.sparks(e.p,20,norm(sph()),90,GOLD,50);break;
  case'kill':if(e.hd&&e.k==='scorp')fx.X.at(e.hd,()=>{fx.X.boom(e.p,1.3,Z,{air:1,few:1});fx.shock(e.p,100,.42,1.2);sh(.35)});break}},
 // 今ある音の高さと重ね方だけで作る
 sound(e,au){const r=.94+R_()*.12,p=e.p;switch(e.t){
  case'kill':if(!e.hd||!['fish','scorp','cobra'].includes(e.k))return false;au.f('break_metal',p,{rate:(e.k==='fish'?1.4:.9)*r,g:-2});au.f('blast_m',p,{rate:(e.k==='scorp'?.8:1.1)*r,delay:e.hd});au.f(e.k==='fish'?'debris_metal':'debris_rock',p,{rate:r,delay:e.hd+.05});return true;
  case'fs_out':if(au.lim('fso',.10)){au.f('breach',p,{rate:1.7*r,g:-3,near:.35});if(e.i===0)au.f('pass_large',p,{rate:1.6,g:0,near:.3})}return true;
  case'fs_in':if(au.lim('fsi',.14))au.f('breach',p,{rate:2.1*r,g:-8,near:.4});return true;case'fs_down':return true;
  case'sc_in':au.f('breach',p,{rate:.8*r,g:3,near:.35});au.f('debris_rock',p,{rate:1.1*r,g:1,near:.35});return true;
  case'sc_up':au.f('warn_pull',p,{rate:1.15,g:1,near:.3});return true;
  case'sc_shot':au.f('launch',p,{rate:1.1*r,g:1,near:.3});au.f('blast_s',p,{rate:.8*r,g:1,near:.3});return true;
  case'sc_stop':au.f('break_metal',p,{rate:.72*r,g:6,near:.35});au.f('blast_m',p,{rate:.95,g:3,near:.3});au.f('debris_metal',p,{rate:.9,g:2,near:.3,delay:.1});return true;
  case'sc_down':au.f('blast_l',p,{rate:1.0,g:2,near:.25,delay:.55});return true;
  case'cb_out':if(au.lim('cbo',.15)){au.f('debris_rock',p,{rate:.8*r,g:1,near:.35});au.f('warn_pull',p,{rate:.85*r,g:1,near:.3,delay:.2})}return true;
  case'cb_shot':au.f('launch',p,{rate:1.3*r,g:1,near:.3});return true;
  case'cb_down':au.f('break_rock',p,{rate:1.1*r,g:2,near:.3});return true}return false}}};
