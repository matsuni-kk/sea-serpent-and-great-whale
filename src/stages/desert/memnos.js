// 巨像メムノス。Tripoで1体丸ごと作って部品に分けた立体(assets/boss/memnos)を、boss.js の骨組み X.J に合わせて置く。当たりも絵も同じ骨組みを使う
// 立体の座標は 前=-z、上=+y、1単位=1m、原点は股の高さ。胸の扉はちょうつがいで開き、奥に引っ込んでいた炉がせり出す
import{add,sub,mul,norm,cross,dot,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qnorm}from'../../math.js';
const inv=q=>[-q[0],-q[1],-q[2],q[3]],rx=a=>qaxis([1,0,0],a),ry=a=>qaxis([0,1,0],a),rz=a=>qaxis([0,0,1],a),DN=[0,-1,0],FW=[0,0,-1];
const bas=(d,u)=>{const z=norm(d),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return qnorm(q)};
const spr=(z,k,g,w,c,dt)=>{const n=dt*w>.5?2:1,m=Math.min(dt,.05)/n,v=k+'_';z[k]??=g;z[v]??=0;for(let i=0;i<n;i++){z[v]+=((g-z[k])*w*w-2*c*w*z[v])*m;z[k]+=z[v]*m}return z[k]};
// 元の姿勢で骨が向いている方(d0)を、骨組みの「付け根から先へ -Y、前が -Z」へ合わせる
let T0=null;const LIMB=[['ua','fa','uarm'],['fa','ha','farm'],['th','sh','thigh'],['sh','ft','shin']];
const table=S=>T0||(T0=Object.fromEntries(LIMB.flatMap(([a,b])=>['L','R'].map(k=>[a+k,inv(bas(sub(S.h.bones[S.ix[b+k]].o,S.h.bones[S.ix[a+k]].o),FW))]))));
export const EYE=[4.9,17.9,-18.5];
// J=骨組み z=ばねの入れ物 o={op:扉の開き 0..1, fl:{骨:白く光る}, burn:{骨:焦げ}, hot:割れ目の赤み, lamp:炉の明るさ}
export function figure(R,J,z,dt,o={},id='m'){const B=R.big;if(!B?.has('memnos'))return;const S=B.S.memnos,T=table(S),loc={},st={},base=(n,x=0)=>[o.fl?.[n]||0,o.burn?.[n]||o.burn?.all||0,x,o.hot||0];
 for(const[a,,j]of LIMB)for(const i of[0,1]){const k=a+(i?'R':'L'),q=J[j][i].q;loc[k]={w:qmul(bas(qrot(q,DN),qrot(q,FW)),T[k])};st[k]=base(j+i)}
 loc.chest={w:J.chest.q};loc.head={w:J.head.q};
 // 足首: 曲がる範囲を超えたぶんは、足がすねについて傾く(上げた足はつま先が下がる)。超えたまま水平に保つと、すねの裾と足が割れて見える
 for(const i of[0,1]){const F=J.foot[i],a=qrot(F.q,DN),b=qrot(J.shin[i].q,DN),g=Math.acos(clamp(dot(a,b),-1,1)),ex=g-lerp(.55,.16,F.k||0);loc[i?'ftR':'ftL']={w:ex>.001?qmul(qaxis(norm(cross(a,b)),ex),F.q):F.q}}
 // 扉: 閉じると胸のくぼみに収まる。開く時は行き過ぎて跳ね返り、炉は扉に0.15秒遅れてせり出す
 const op=spr(z,'op',o.op||0,8.5,.34,dt),co=spr(z,'co',op,7,.55,dt),a=lerp(.70,-1.12,op);loc.dR={q:ry(a)};loc.dL={q:ry(-a)};loc.core={o:[0,-1.5*(1-co),17*(1-co)]};st.core=[o.fl?.core||0,0,o.lamp??1,0];st.chest=base('chest');st.dR=st.dL=base('chest');st.head=base('head');
 // 腰布の石板: 前へ出たももに押し上げられ、体の揺れに遅れて振れる
 const pi=inv(J.pel.q),up=[0,1].map(i=>{const d=qrot(pi,qrot(J.thigh[i].q,DN));return Math.atan2(-d[2],-d[1])}),v=clamp((z.py===undefined?0:J.pel.p[1]-z.py)/Math.max(dt,1e-3)/60,-1,1);z.py=J.pel.p[1];const sw=spr(z,'sw',-v*.55,5.2,.22,dt),lf=(k,g,w)=>spr(z,k,g,w,.42,dt),f=i=>lf('f'+i,Math.max(0,up[i]-.16),8);
 loc.kFR={q:rx(f(1)+sw)};loc.kFL={q:rx(f(0)+sw)};loc.kF={q:rx(lf('fc',Math.max(0,Math.max(up[0],up[1])*.8-.16),6)+sw*1.2)};loc.kB={q:rx(-lf('bk',Math.max(0,-Math.min(up[0],up[1])-.10),6)-sw*.8)};loc.kSR={q:qmul(rx(.4*z.f1),rz(.05+Math.abs(sw)*.6))};loc.kSL={q:qmul(rx(.4*z.f0),rz(-.05-Math.abs(sw)*.6))};
 B.put('memnos',B.pose('memnos',J.pel.p,J.pel.q,1,loc),1,base('pel'),st,id)}
