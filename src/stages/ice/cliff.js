// 跳ねない白い崖。風化した氷の大きな塊が、面を違えて張り出し、影を落とす。磨かれた壁の無い所だけに置く
import{Kit}from'../../kit.js';import{rng,lerp,smooth}from'../../math.js';import{M}from'./form.js';import{at,place,faceAt,roof,zone,Z0}from'./plan.js';import{frame}from'./wall.js';import{stack,crag}from'./serac.js';
// 崖に張り出した小屋と足場の場所 [道のり, 側, 高さ]。ここには塊を置かない
export const PERCH=[[4095,1,4],[4205,1,-9],[4400,1,15],[4880,-1,-6],[5210,-1,14],[5900,1,-2],[6480,-1,8],[7700,1,6],[11960,-1,2],[12950,1,-14],[14060,1,-6],[14250,-1,8],[14480,1,-10],[14800,1,8],[15640,-1,-8]];
export function cliffs(F,m,hit,out){const R=rng(417),R2=rng(733);let K=new Kit(),n=0;K.d=new Kit();
 for(const sd of[-1,1]){let s=Z0[1]+30;while(s<Z0[4]+80){const z=zone(s);if(z===2&&sd>0){s=Z0[3]+10;continue}
  const w=R()<.3?26+R()*20:9+R()*17;let f=null;for(let x=s-14;x<=s+w+14;x+=7)f=f||faceAt(x,sd,0);if(f){s=Math.max(s+2,f.s1+15+R()*4);continue}const pc=PERCH.find(q=>q[1]===sd&&q[0]>s-12&&q[0]<s+w+15);if(pc){s=pc[0]+15;continue}
  const c=at(m,s+w/2).c,rf=roof(s+w/2)>.1,cap=rf?50:z===2?52:z===3?88:84,v0=-c-4,b=v0+(R()<.62?0:R()*46),t=Math.min(cap,b+26+R()*R()*(cap-v0)*1.05);if(R()<.86){let l=1e9;for(let k=0;k<=5;k++)l=Math.min(l,hit(s+w/2,sd,lerp(b,t,k/5))-at(m,s+w/2).w);const o=1.6+R()*4.5,f=frame(m,sd);
   const Tp=stack(K,f,R,{s0:s,s1:s+w,k0:(R()-.5)*.52,k1:(R()-.5)*.52,v0:b,v1:t,off:Math.max(1.2,l-o),near:1.2,mt:M.firn,back:o+12,ice:.40,hollow:.30,foot:0});if(b===v0)for(let i=0,k=1+(R()*4|0);i<k;i++){const r=1.2+R()*R()*5,p=f.pt(s+w*R(),Math.max(.5,l-o-1-R()*7),v0+3);crag(r<2.2?K.d:K,p,r*(.8+R()*.7),r*(.8+R()*.6),r*(.6+R()*.8),R()*3,R,{dn:7,lean:.5,tilt:.8,n:5+(R()*2|0),cut:2})}
   for(let i=0,k=2+(R()*3|0);i<k;i++){const r=1.3+R()*R()*4.4,x=s+w*(i+.2+.6*R())/k,y=Tp(x);crag(K,f.pt(x,Math.max(1.6,l-o+1+R()*6),y-.6),r*(.8+R()*.6),r*(.8+R()*.5),r*(.9+R()*1.1),R()*3,R,{dn:18,lean:.2,tilt:.8})}
   // 崖の足元は雪の坂で、塊の後ろが大きく空く。横腹が見える端だけ、上の縁にそろえて崩れた氷を並べ、無地の三角の面を隠す
   for(const e of[0,1]){const x0=e?s+w:s,q=Math.max(1.2,l-o);if(hit(x0,sd,t-3)-at(m,x0).w-q<o+10)continue;for(let i=0;i<4;i++){const r=(2.8+R2()*2.8)*(1-.08*i),h=2.5+R2()*R2()*13+(i?0:4);crag(K,f.pt(x0+(e?1:-1)*(R2()*2.4-.4),q+1.5+(i+.7*R2())*(o+13)/3.6,Tp(x0)-h-r),r*(.8+R2()*.5),r*(.8+R2()*.5),r*(.8+R2()*.8),R2()*3,R2,{dn:44,lean:.22,tilt:.7,cut:2,mt:R2()<.35?M.wall:M.firn})}}
   if(++n%50===0){out(K,1700);out(K.d,800);K=new Kit();K.d=new Kit()}}
  s+=w*(.72+R()*.5)}}
 buttress(m,hit,K);out(K,1700);out(K.d,800)}
// 空へ抜ける割れ目(13,960〜14,850m)の崖。奥まった岩肌から、氷の柱が7〜16m張り出し、間に深い縦の影を作る
function buttress(m,hit,K){const R=rng(1291),f0=13960,f1=14850;for(const sd of[-1,1]){let s=f0+R()*20;while(s<f1){const w=11+R()*R()*24;let no=roof(s+w/2)>.3||PERCH.some(q=>q[1]===sd&&q[0]>s-13&&q[0]<s+w+13);for(let x=s-10;x<=s+w+10&&!no;x+=7)no=!!faceAt(x,sd,0);if(no){s+=9;continue}
  const a=at(m,s+w/2);let l=1e9;for(const v of[-6,14,34,52])l=Math.min(l,hit(s+w/2,sd,v)-a.w);if(l>8&&l<58){const o=7+R()*9,t=10+R()*78,off=Math.max(3,l-o),Tp=stack(K,frame(m,sd),R,{s0:s,s1:s+w,k0:(R()-.5)*.36,k1:(R()-.5)*.36,v0:-a.c-4,v1:t,off,near:Math.max(2,off-4),mt:M.firn,back:o+9,ice:.45,hollow:.36,foot:0});
   for(let i=0;i<3;i++){const r=1.6+R()*R()*4.6,x=s+w*(i+.2+.6*R())/3;crag(K,frame(m,sd).pt(x,off+2+R()*7,Tp(x)-.8),r*(.8+R()*.6),r*(.8+R()*.5),r*(.9+R()*1.2),R()*3,R,{dn:18,lean:.2,tilt:.8})}}
  s+=w*(.85+R()*.7)+(R()<.3?6+R()*12:0)}}}
