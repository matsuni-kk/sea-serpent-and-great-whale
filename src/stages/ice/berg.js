// 海と湖の氷山。1つずつ、傾いた台・崩れた縁・尖った峰・波がくり抜いた門を組み合わせる。跳ねない白い氷
import{Kit}from'../../kit.js';import{rng,lerp,norm,add}from'../../math.js';import{M,lump}from'./form.js';import{crag}from'./serac.js';import{bergs,place,faceAt,Z0,LAKE}from'./plan.js';
// a,b=半分の幅 t=高さ an=向き k=0台 1峰 2門
export function berg(K,p,a,b,t,an,k,R){const C=Math.cos(an),S=Math.sin(an),at=(x,z,y=0)=>[p[0]+x*C-z*S,p[1]+y,p[2]+x*S+z*C],mn=Math.min(a,b);
 if(k===2){const g=.60*a,h=t*(1.05+.3*R());crag(K,at(-g,0),a*.40,b*.8,h,an,R,{lean:.22,tilt:.3});crag(K,at(g*1.05,b*.1),a*.34,b*.7,h*.86,an+.2,R,{lean:.26,tilt:.35});crag(K,at(0,0,h*.62),a*.86,b*.46,h*.26,an,R,{lean:.5,tilt:.16,dn:h*.10+2,n:8});crag(K,at(-g*1.5,b*.3),a*.26,b*.4,h*1.35,an,R,{lean:.24,tilt:.7,cut:4})}
 else{crag(K,at(0,0),a*(k?.62:.86),b*(k?.62:.86),t*(k?.66:.92),an,R,{tilt:k?.3:.13,n:8+(R()*4|0),cut:k?4:3});if(!k)crag(K,at(a*(R()-.5)*.7,b*(R()-.5)*.6),a*.56,b*.6,t*(1.05+.25*R()),an+R(),R,{tilt:.2,n:7,cut:3});
  const pk=k?3+(R()*2|0):1+(R()*2|0);for(let i=0;i<pk;i++){const u=(R()-.5)*1.1,v=(R()-.5)*1.0;crag(K,at(a*u,b*v),mn*(.22+.24*R()),mn*(.22+.22*R()),t*(k?1.0+.9*R():1.15+.4*R()),R()*3,R,{lean:.30,tilt:1.0,cut:4+(R()*2|0),n:6})}}
 // 崩れた縁: 高さの違う塔が輪郭を崩し、間に影の割れ目ができる
 const n=9+(R()*6|0);for(let i=0;i<n;i++){const th=(i+R()*.8)/n*6.283,q=.72+.26*R(),r=mn*(.16+.24*R()*R())+1.2,h=t*(.25+.75*R())*(k===2?.45:1);crag(K,at(Math.cos(th)*a*q,Math.sin(th)*b*q),r*(.8+R()*.6),r*(.8+R()*.6),h,R()*3,R,{lean:.24,tilt:.55,cut:3})}
 // 海の氷に落ちた塊
 const c=8+(R()*12|0);for(let i=0;i<c;i++){const th=R()*6.283,q=1.04+R()*R()*.7,r=(.7+R()*R()*3.4)*(mn>40?1.8:1),e=at(Math.cos(th)*a*q,Math.sin(th)*b*q);if(R()<.6)crag(K,e,r,r*(.6+R()*.6),r*(.5+R()*.8),R()*3,R,{lean:.5,tilt:.8,dn:2});else lump(K,[e[0],e[1]+r*.1,e[2]],[r*1.3,r*.6,r*1.3],M.snow,R)}}
export function bergField(F,C,m,out){const R=rng(1207);let K=new Kit(),n=0;const put=(p,a,b,t,an,k,far)=>{berg(K,p,a,b,t,an,k,R);if(far||++n%8===0){out(K,far?7000:3400);K=new Kit()}};
 for(const b of bergs()){if(b.far&&F.land(b.x,b.z)>.01)continue;put([b.x,b.far?.6:.8,b.z],b.a,b.b,b.t,Math.atan2(b.n,b.c),b.k,b.far)}
 // 湖に閉じ込められた氷山。低い物は飛ぶ道の下、高い物は両脇
 for(let s=Z0[4]+760;s<C.L-430;s+=62+R()*56){const low=R()<.50,e=R()<.5?-1:1;let l=low?e*(6+R()*40):e*(78+R()*150);if(!low&&faceAt(s,e,46)&&Math.abs(l)<150)l=e*(150+R()*90);const p=place(m,s,l,0);if(F.lakeD(p[0],p[2])>820)continue;const a=low?3.5+R()*7:9+R()*22,t=low?2.5+R()*6:9+R()*30;put([p[0],LAKE+.3,p[2]],a,a*(.6+.5*R()),t,R()*3,R()<.4?1:R()<.4?2:0)}
 out(K,3400)}
