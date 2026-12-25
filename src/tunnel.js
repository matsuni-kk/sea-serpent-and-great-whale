// 坑道の内部・坑口・遮断壁の受け枠・風車の塔。線形に沿う局所座標 [進行方向s, 上v, 右l] で作ってから曲げる。
import{Kit,rx,ry,rz}from'./kit.js';import{at,place}from'./course.js';import{BRACE,TUN,PM}from'./layout.js';import{rng,lerp,clamp,smooth,norm}from'./math.js';import{n2}from'./noise.js';
const{hw,hh,r:RR,cy}=TUN,FY=-22.9,NT=88;
// 当たりの断面。高さvでの半幅、横lでの上下の限り
const bx=v=>{const q=Math.abs(v-cy)-(hh-RR);return q<=0?hw:q>=RR?0:hw-RR+Math.sqrt(RR*RR-q*q)};
const sd=(l,v,d)=>{const x=Math.abs(l)-(hw+d)+(RR+d),y=Math.abs(v-cy)-(hh+d)+(RR+d);return Math.hypot(Math.max(x,0),Math.max(y,0))+Math.min(Math.max(x,y),0)-(RR+d)};
const cache=new Map();
// 断面: 角度ごとの半径。d=当たりの面から外へ下げる量
const radial=d=>{if(cache.has(d))return cache.get(d);const o=[];for(let k=0;k<=NT;k++){const a=Math.PI/2-k/NT*Math.PI*2,c=Math.cos(a),s=Math.sin(a);let lo=10,hi=80;for(let i=0;i<30;i++){const m=(lo+hi)/2;sd(c*m,s*m,d)<0?lo=m:hi=m}o.push(lo)}cache.set(d,o);return o};
const ANG=[...Array(NT+1)].map((_,k)=>{const a=Math.PI/2-k/NT*Math.PI*2;return[Math.cos(a),Math.sin(a)]});
// 区間。A:覆工 B:掘削中の荒い区間 C:機械室 D:覆工(出口側)
export const zones=L=>[['A',L.T0,12040],['B',12040,12970],['C',12970,13560],['D',13560,L.T1]];
export const zoneAt=(L,s)=>zones(L).find(z=>s<z[2])||zones(L)[3];
const FAN=[11560,12380,13060,13180];
export function tunnel(course,L){const m=course.main,out=[];const push=(M,s0,far,near=0,c)=>{if(M.i.length)out.push({...M.bend(m,s0).out(),far,near,c,ns:true})};
 const R0=rng(88);
 for(const[z,a,b]of zones(L)){
  const cuts=[a];for(let s=Math.ceil(a/96)*96;s<b;s+=96)if(s>a+8&&s<b-8)cuts.push(s);cuts.push(b);
  for(let q=0;q<cuts.length-1;q++){const s0=cuts[q],s1=cuts[q+1],S=new Kit(),E=new Kit(),D=new Kit();shell(S,z,s0,s1);trim(S,E,D,z,s0,s1);const c=place(m,(s0+s1)/2,0,0),W=new Kit();shell(W,z,s0,s1,3);rough_(W,z,s0,s1);push(S,s0,560,0,c);push(W,s0,s0<L.T0+1400?3200:1850,560,c);push(E,s0,480);push(D,s0,380)}}
 // 断面の変わり目をふさぐ隔壁
 for(const s of[12040,12970,13560]){const M=new Kit(),A=radial(0),B=ANG.map(()=>47.5);for(const e of[-.6,.6]){for(let k=0;k<NT;k++){const p=(r,i)=>[e,ANG[i][1]*r,ANG[i][0]*r];if(ANG[k][1]*A[k]<FY&&ANG[k+1][1]*A[k+1]<FY)continue;M.face([p(A[k],k),p(A[k+1],k+1),p(B[k+1],k+1),p(B[k],k)],81,[[k*.9,0],[k*.9+.9,0],[k*.9+.9,5],[k*.9,5]],[Math.sign(e),0,0])}}
  for(let k=0;k<NT;k++)M.face([[-.6,ANG[k][1]*A[k],ANG[k][0]*A[k]],[.6,ANG[k][1]*A[k],ANG[k][0]*A[k]],[.6,ANG[k+1][1]*A[k+1],ANG[k+1][0]*A[k+1]],[-.6,ANG[k+1][1]*A[k+1],ANG[k+1][0]*A[k+1]]],82,[[0,0],[1.2,0],[1.2,3],[0,3]],[0,-ANG[k][1],-ANG[k][0]]);push(M,s,3200)}
 for(const s of FAN){const M=new Kit();fanBay(M,zoneAt(L,s)[0]);push(M,s,1600)}
 return out;
 function offs(z){return z==='B'?2.7:z==='C'?4.6:1.6}
 // 遠い区間の簡略形: 支保の内面・灯具の列・太い管と通路だけ残す
 function rough_(M,z,s0,s1){const free=s=>!FAN.some(f=>Math.abs(s-f)<6.5)&&s<s1-.01,g=z==='B'?6:16,A=radial(z==='B'?.05:.05),w=z==='B'?.42:.55,n=s1-s0;
  if(z!=='C')for(let s=Math.ceil(s0/g)*g;s<s1;s+=g){if(!free(s))continue;for(let k=0;k<NT;k+=4){const j=Math.min(NT,k+4);if(ANG[k][1]*A[k]<FY&&ANG[j][1]*A[j]<FY)continue;const p=(e,i)=>[s-s0+e*w,ANG[i][1]*A[i],ANG[i][0]*A[i]];M.face([p(-1,k),p(1,k),p(1,j),p(-1,j)],99,[[0,k],[1,k],[1,j],[0,j]],[0,-ANG[k][1],-ANG[k][0]])}}
  else for(let s=Math.ceil(s0/16)*16;s<s1;s+=16)if(free(s))for(const e of[-1,1])M.cb([s-s0,-1,e*42.4],[.75,20.5,1.4],93,0);
  const q=e=>rx(-e*.65);for(let s=Math.ceil((s0-8)/16)*16+8;s<s1;s+=16)if(free(s))for(const e of[-1,1]){M.cb([s-s0,z==='B'?24.4:24.55,e*35.4],[z==='B'?2.6:5.4,.18,.55],7,0,q(e));M.cb([s-s0,25,e*35.8],[z==='B'?3:5.8,.36,.85],z==='B'?101:86,0,q(e))}
  if(z==='C')for(let s=Math.ceil((s0-8)/16)*16+8;s<s1;s+=16)if(free(s))for(const l of[-13,13])M.cb([s-s0,31.9,l],[.9,.1,.9],115,0);
  for(let a=s0;a<s1-.01;){const b=Math.min(s1,Math.floor(a/16+1.0001)*16);if(!FAN.some(f=>Math.abs((a+b)/2-f)<14)){const P=(v,l)=>[[a-s0,v,l],[b-s0,v,l]];if(z==='B')M.rod(...P(-1.4,41.9),.36,113,5);else if(z!=='C'){M.rod(...P(1.6,41.85),.42,113,5);M.cb([(a+b)/2-s0,30.95,0],[(b-a)/2,.75,2.7],91,0)}if(z==='B')M.rod(...P(31.6,8),1.4,119,7)}a=b}}
 function shell(M,z,s0,s1,lo=1){const d=offs(z),rough=z==='B',st=(rough?2.4:8)*lo,n=Math.max(1,Math.round((s1-s0)/st)),mat=rough?92:z==='C'?93:91,base=radial(d);
  const rad=(s,k)=>{let r=base[k];if(rough){r+=n2(s*.21,k*.55)*.75+n2(s*.6+9,k*1.3)*.35}if(z==='C'){const c=ANG[k][1];if(c>.35)r=Math.min(46,r+smooth(.35,.75,c)*14)}
   return r};const per=[0];for(let k=1;k<=NT;k++)per.push(per[k-1]+Math.hypot(ANG[k][0]*base[k]-ANG[k-1][0]*base[k-1],ANG[k][1]*base[k]-ANG[k-1][1]*base[k-1]));
  const inFan=s=>FAN.find(f=>Math.abs(s-f)<4.01),kn=[];for(let j=0;j<=n;j++){const s=s0+(s1-s0)*j/n;kn.push(s)}for(const f of FAN)for(const e of[-4,4])if(f+e>s0&&f+e<s1)kn.push(f+e);kn.sort((a,b)=>a-b);
  const P=(s,k)=>{const r=rad(s,k%NT);return[s-s0,ANG[k][1]*r,ANG[k][0]*r]},near=(j,k)=>{const s=kn[j],e=.6,k0=(k+NT-1)%NT,k1=(k+1)%NT,A=P(s-e,k),B=P(s+e,k),C=P(s,k0),E=P(s,k1);const u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[E[0]-C[0],E[1]-C[1],E[2]-C[2]],c=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...c),g=c[1]*ANG[k][1]+c[2]*ANG[k][0]>0?-1/l:1/l;return[c[0]*g,c[1]*g,c[2]*g]};
  const id=[],K2=lo>1?2:1;for(let j=0;j<kn.length;j++){const r=[];for(let k=0;k<=NT;k++){if(k%K2){r.push(-1);continue}const p=P(kn[j],k);r.push(M.vert(p,near(j,k%NT),mat,kn[j],per[k]-per[NT]/2))}id.push(r)}
  for(let j=0;j<kn.length-1;j++){if(kn[j+1]-kn[j]<.01||inFan((kn[j]+kn[j+1])/2))continue;for(let k=0;k<NT;k+=K2){const h=k+K2;if(ANG[k][1]*base[k]<FY-1.6&&ANG[h][1]*base[h]<FY-1.6)continue;M.i.push(id[j][k],id[j+1][k],id[j+1][h],id[j][k],id[j+1][h],id[j][h])}}
  // 路面と側溝・縁石
  for(let j=0;j<kn.length-1;j++){if(kn[j+1]-kn[j]<.01||inFan((kn[j]+kn[j+1])/2))continue;const a=kn[j]-s0,b=kn[j+1]-s0;const ls=[-28.2,-17,0,17,28.2];for(let q=0;q<4;q++)M.face([[a,FY,ls[q]],[b,FY,ls[q]],[b,FY,ls[q+1]],[a,FY,ls[q+1]]],94,[[kn[j],ls[q]],[kn[j+1],ls[q]],[kn[j+1],ls[q+1]],[kn[j],ls[q+1]]],[0,1,0]);
   for(const e of[-1,1]){const Q=[[28.2,FY],[28.4,FY+.55],[29.7,FY+.7],[29.9,FY+.35],[34.6,FY+.35]];let w=0;for(let k=1;k<Q.length;k++){const[p,u]=Q[k-1],[p2,u2]=Q[k],l=Math.hypot(p2-p,u2-u);M.face([[a,u,e*p],[b,u,e*p],[b,u2,e*p2],[a,u2,e*p2]],100,[[kn[j],w],[kn[j+1],w],[kn[j+1],w+l],[kn[j],w+l]],[0,(p2-p)/l,-e*(u2-u)/l]);w+=l}}}}
 function trim(S,E,D,z,s0,s1){const free=s=>!FAN.some(f=>Math.abs(s-f)<6.5)&&s>s0-.01&&s<s1-.01,step=(g,ph=0)=>{const o=[];for(let s=Math.ceil((s0-ph)/g)*g+ph;s<s1;s+=g)if(free(s))o.push(s);return o},d=offs(z);
  const arc=(M,s,w,r0,r1,mat,v0=FY)=>{ // 当たりの断面に沿う帯(支保)。r0=内面 r1=外面
   const A=radial(r0),B=radial(r1),x=s-s0;let L0=0;for(let k=0;k<NT;k++){const y=ANG[k][1]*A[k],y2=ANG[k+1][1]*A[k+1];if(y<v0&&y2<v0)continue;const p=(R,i,e)=>[x+e*w,ANG[i][1]*R[i],ANG[i][0]*R[i]],l=Math.hypot(ANG[k+1][0]*A[k+1]-ANG[k][0]*A[k],y2-y),nn=[0,-(ANG[k][1]+ANG[k+1][1])/2,-(ANG[k][0]+ANG[k+1][0])/2];
     M.face([p(A,k,-1),p(A,k,1),p(A,k+1,1),p(A,k+1,-1)],mat,[[0,L0],[2*w,L0],[2*w,L0+l],[0,L0+l]],nn);for(const e of[-1,1])M.face([p(A,k,e),p(B,k,e),p(B,k+1,e),p(A,k+1,e)],mat,[[0,L0],[r1-r0,L0],[r1-r0,L0+l],[0,L0+l]],[e,0,0]);L0+=l}};
  const lamp=(s,e,len)=>{const x=s-s0,q=rx(-e*.62);S.cb([x,24.55,e*35.35],[len,.16,.5],7,.05,q);S.cb([x,25.0,e*35.75],[len+.4,.34,.85],86,.08,q)};
  const lo=[],pipeRow=(P,r,mat,M=S)=>{for(let j=0;j<P.length-1;j++)M.rod(P[j],P[j+1],r,mat,8)};
  const kn=[];{const g=8;let s=s0;kn.push(s);while(s<s1-.01){s=Math.min(s1,Math.floor(s/g+1.0001)*g);kn.push(s)}}
  const run=(v,l,r,mat,M=r<.3?E:S)=>{let P=[];for(const s of kn){P.push([s-s0,v,l])}for(let j=0;j<P.length-1;j++)if(free((kn[j]+kn[j+1])/2))M.rod(P[j],P[j+1],r,mat,r>.3?12:7)},bar=(v,l,hv,hl,mat,M=S)=>{for(let j=0;j<kn.length-1;j++)if(free((kn[j]+kn[j+1])/2))M.cb([(kn[j]+kn[j+1])/2-s0,v,l],[(kn[j+1]-kn[j])/2,hv,hl],mat,.04,undefined,kn[j])};
  // 灯具の列: どの区間も続くが、器具と間隔を変える
  if(z==='B'){for(const s of step(16,8))for(const e of[-1,1]){S.cb([s-s0,24.4,e*35.5],[2.6,.2,.62],7,.05,rx(-e*.7));S.cb([s-s0,24.95,e*35.95],[3.0,.42,.9],101,.08,rx(-e*.7));D.rod([s-s0-1.5,25.2,e*36],[s-s0-1.5,27.6,e*36.6],.07,82,6);D.rod([s-s0+1.5,25.2,e*36],[s-s0+1.5,27.6,e*36.6],.07,82,6)}for(const e of[-1,1])run(25.9,e*36.3,.10,118)}
  else{for(const s of step(16,8))for(const e of[-1,1]){lamp(s,e,5.4);for(const u of[-3.6,3.6])D.cb([s-s0+u,25.7,e*36.2],[.12,.5,.5],82,.03,rx(-e*.62))}for(const e of[-1,1])run(26.0,e*35.9,.07,118)}
  if(z==='A'||z==='D'){
   for(const s of step(16)){arc(S,s,.55,.05,.35,99);arc(E,s,.16,.35,1.7,99);arc(D,s,.55,1.25,1.6,99)}
   // 天井の換気ダクト(中央)と吊り金具
   bar(30.95,0,.75,2.7,91);for(const s of step(8,4)){for(const e of[-1,1]){D.cb([s-s0,30.75,e*2.76],[1.3,.38,.06],96,.02)}D.cb([s-s0,30.16,0],[1.6,.05,.9],96,.02)}
   for(const s of step(192,60))for(const e of[-1,1]){jetfan(E,s-s0,31.35,e*9.5,.95)}
   // 右壁: 消火管・給水・圧縮空気 / 左壁: ケーブルラック2段
   run(1.6,41.85,.42,113);run(.45,41.95,.24,95);run(-.35,42.0,.18,114);run(-.95,42.0,.14,112);
   for(const v of[5.4,3.6]){bar(v,-41.85,.035,.55,96);bar(v+.16,-41.32,.13,.03,96);for(let k=0;k<4;k++)run(v+.14,-41.6-k*.21,.075+.02*(k%3),118,D)}
   for(const s of step(4)){D.cb([s-s0,.4,42.35],[.09,1.7,.10],82,.02);for(const[v,r]of[[1.6,.5],[.45,.31],[-.35,.25]])D.cb([s-s0,v-r-.05,42.1],[.09,.05,.45],82,.02);D.cb([s-s0,4.4,-42.35],[.07,1.5,.09],82,.02);for(const v of[5.33,3.53])D.cb([s-s0,v-.06,-41.9],[.07,.05,.5],82,.02)}
   for(const s of step(48,20)){D.lathe([s-s0,1.6,41.85],[1,0,0],[[-.25,.42],[-.25,.62],[.25,.62],[.25,.42]],82,14);D.rod([s-s0,1.6,41.85],[s-s0,2.6,41.85],.1,82,8);D.lathe([s-s0,2.6,41.85],[0,1,0],[[-.04,.34],[.04,.34]],113,14)}}
  if(z==='B'){
   for(const s of step(6)){arc(S,s,.42,.05,.16,99);arc(E,s,.07,.16,.62,99);arc(D,s,.42,.62,.73,99)}
   // 支保どうしをつなぐ桟と、下部の矢板
   for(const[v,l]of[[14,40.2],[8,41.7],[-3,41.7],[-9,40.9],[27.5,29.2]])for(const e of[-1,1])run(v,e*l,.075,113,D);
   for(const s of step(6))for(const e of[-1,1])for(let k=0;k<4;k++){const v=-19+k*1.15,l=bx(v)+.95;D.cb([s-s0+3,v,e*l],[2.95,.5,.09],k%2?113:82,.03,rx(e*(.95-k*.1)))}
   for(const s of step(3,1.5))for(const v of[19,11,4,-6])for(const e of[-1,1]){const l=bx(v)+2.35,j=((s*7+v*3)%5)*.12;D.cb([s-s0+j,v+j,e*l],[.24,.24,.05],82,.02,rx(-e*Math.max(0,v-11)*.05));D.bolt([s-s0+j,v+j,e*(l-.05)],[0,0,-e],.1,82,.24)}
   // 布の送風管と電線
   for(const e of[1])for(let j=0;j<kn.length-1;j++)if(free((kn[j]+kn[j+1])/2)){const x=kn[j]-s0,L_=kn[j+1]-kn[j],nn=Math.max(1,Math.round(L_/2));for(let k=0;k<nn;k++){const a=x+k*L_/nn,b=L_/nn;S.lathe([a,31.6,e*8],[1,0,0],[[0,1.28],[.12,1.36],[b/2,1.44],[b-.12,1.36],[b,1.28]],119,18)}}
   run(33.2,8,.06,82);run(-1.4,41.9,.36,113);run(-2.3,42.0,.2,95);for(let k=0;k<3;k++)for(let j=0;j<kn.length-1;j++)if(free((kn[j]+kn[j+1])/2)){const a=kn[j]-s0,w=kn[j+1]-kn[j],sag=.5+.25*k;let P=[];for(let u=0;u<=4;u++)P.push([a+w*u/4,6.6+k*.35-sag*Math.sin(u/4*Math.PI),-41.75]);D.pipe(P,.07,118,5)}
   for(const s of step(48,30)){const x=s-s0;for(const e of[-1,1]){/* 資材: 鋼材の束・ドラム */const b=e>0;if(b){for(let k=0;k<6;k++)D.rod([x-3,FY+.7+Math.floor(k/3)*.34,31.2+(k%3)*.36],[x+3,FY+.7+Math.floor(k/3)*.34,31.2+(k%3)*.36],.17,113,7)}else D.lathe([x,FY+1.25,-31.8],[0,0,1],[[-.6,0],[-.6,.9],[-.5,.9],[-.5,.55],[.5,.55],[.5,.9],[.6,.9],[.6,0]],118,18)}}}
  if(z==='C'){
   // 柱と走行梁・天井トラス・頭上クレーン
   for(const s of step(16)){const x=s-s0;for(const e of[-1,1]){S.cb([x,-3,e*42.6],[.75,20.5,1.4],93,.12);S.cb([x,12,e*41.45],[1.15,.5,.36],82,.05);S.cb([x,18.4,e*42.3],[1.0,1.0,1.7],93,.1)}
    const TR=k=>{const a=k/12*Math.PI,l=Math.cos(a)*36,v=27+Math.sin(a)*14.5;return[x,v,l]};for(let k=0;k<12;k++){const a=TR(k),b=TR(k+1);if(Math.min(a[1],b[1])<30.4&&Math.max(Math.abs(a[2]),Math.abs(b[2]))<34)continue;S.rod(a,b,.34,99,6);const c=[x,(a[1]+b[1])/2+2.2,(a[2]+b[2])/2*1.05];E.rod(a,c,.16,99,5);E.rod(c,b,.16,99,5)}}
   for(const e of[-1,1]){bar(19.9,e*41.9,.55,.5,99);bar(20.55,e*41.9,.10,.12,82);bar(-7.0,e*43.4,.14,1.7,96);run(-5.9,e*41.75,.05,101);run(-6.4,e*41.75,.035,101);for(const s of step(4,2))D.rod([s-s0,-6.9,e*41.75],[s-s0,-5.85,e*41.75],.045,101,6)}
   for(const s of step(16,8)){const x=s-s0,k=Math.round(s/16);for(const e of[-1,1])machine(S,D,x,e,(k+(e>0?2:0))%4)}
   for(const s of step(16,8))for(const l of[-13,13]){S.lathe([s-s0,32.2,l],[0,1,0],[[-.4,1.15],[.2,.8],[.9,.35],[1.2,.35],[1.2,0]],86,16);S.lathe([s-s0,31.85,l],[0,1,0],[[0,0],[0,1.05]],115,16);D.rod([s-s0,33.4,l],[s-s0,39.4,l],.06,82,5)}
   for(const s of step(320,13320-12800)){const x=s-s0;for(const u of[-1.7,1.7]){S.cb([x+u,33.2,0],[.45,1.3,32],101,.08)}S.cb([x,32.6,9],[2.6,1.1,2.2],86,.1);for(const u of[-.7,.7])S.rod([x+u,31.5,9],[x+u,30.6,9],.07,118,5);S.cb([x,30.9,9],[.8,.5,.5],81,.06)}}
  // 点検通路と手すり(A,B,D)
  if(z!=='C'){for(const e of[-1,1]){bar(-13.1,e*40.55,.07,1.05,96);bar(-13.45,e*41.4,.25,.12,82);if(z!=='B'||e>0){run(-11.95,e*39.85,.05,101);run(-12.5,e*39.7,.035,101);for(const s of step(4,2))D.rod([s-s0,-13.1,e*39.75],[s-s0,-11.95,e*39.85],.05,101,6)}for(const s of step(4)){D.prism([[39.6,-13.2],[41.8,-13.2],[41.0,-15.0]],-.06,.06,82,(l,v,w)=>[s-s0+w,v,e*l])}}}
  // 非常口・消火栓・距離標
  const cL=z==='C'?-6.86:-13.03,face=d+.0;
  for(const s of step(240,130))for(const e of[-1,1]){const x=s-s0,l=bx(cL+2)+Math.min(d,1.9)-.35,U=[-e,0,0],V=[0,1,0];
   S.cb([x,cL+2.2,e*l],[2.6,2.3,.34],91,.08);D.cb([x,cL+1.35,e*(l-.36)],[1.25,1.35,.07],102,.04);D.cb([x+.9,cL+1.3,e*(l-.47)],[.06,.3,.06],82,.02);S.cb([x,cL+3.55,e*(l-.4)],[1.9,.45,.12],116,.03);D.text('EXIT',[x,cL+3.55,e*(l-.535)],U,V,.62,0);
   D.cb([x+3.6,cL+1.5,e*(l+.05)],[.6,.8,.3],113,.05);D.text('SOS',[x+3.6,cL+1.75,e*(l-.27)],U,V,.42,0);S.cb([x+3.6,cL+2.65,e*(l)],[.5,.16,.2],117,.03)}
  for(const s of step(128,40))for(const e of[-1,1]){const x=s-s0,v=11.5,l=bx(v)+.12,U=[-e,0,0],V=[0,1,0],k=Math.round(s-L.T0);S.cb([x,v,e*l],[3.1,1.25,.09],102,.03);D.text(((k/1000)|0)+'.'+String(k%1000/100|0)+'KM',[x,v+.38,e*(l-.115)],U,V,1.05,0);D.text((e>0?'->EXIT':'EXIT->'),[x,v-.62,e*(l-.115)],U,V,.62,0);for(const u of[-2.4,2.4])D.rod([x+u,v,e*l],[x+u,v,e*(l+d)],.07,82,6)}}
 function jetfan(M,x,v,l,r){M.lathe([x,v,l],[1,0,0],[[-3.2,r*.86],[-3.2,r],[-2.6,r*1.02],[2.6,r*1.02],[3.2,r],[3.2,r*.86]],95,20);M.lathe([x,v,l],[1,0,0],[[3.0,r*.9],[2.2,r*.86],[2.2,.22],[2.9,.05]],86,20);M.lathe([x,v,l],[1,0,0],[[-3.0,r*.9],[-2.2,r*.86],[-2.2,.22],[-2.9,.05]],86,20);for(const u of[-1.8,1.8])M.cb([x+u,v+r*.9+.25,l],[.1,.45,r*.9],82,.03)}
 function machine(S,D,x,e,k){const f=(a,b,c)=>[x+a,b,e*c]; // 柱の間の機械。l=41.4〜45.6
  if(k===0){S.lathe(f(0,-14.5,43.6),[1,0,0],[[-5.2,0],[-5.2,1.5],[-4.6,2.05],[4.6,2.05],[5.2,1.5],[5.2,0]],95,22);for(const u of[-3,3])S.cb(f(u,-17.4,43.4),[.35,1.4,1.8],82,.06);S.pipe([f(0,-12.5,43.6),f(0,-9.4,43.6),f(3,-9.4,43.6),f(3,-7.2,43.6)],.3,113,10);D.lathe(f(-5.3,-14.5,43.6),[-1,0,0],[[0,.7],[.15,.7],[.15,0]],82,16)}
  else if(k===1){for(const u of[-4,0,4]){S.cb(f(u,-12.4,44.0),[1.85,5.2,1.5],85,.08);D.cb(f(u,-9.0,42.46),[1.2,.7,.05],108,.02);for(let q=0;q<3;q++)D.cb(f(u-1+q,-11.0,42.45),[.16,.16,.06],q===1?83:116,.02);D.cb(f(u,-14.4,42.46),[1.3,1.8,.05],96,.02)}}
  else if(k===2){for(const u of[-4.2,-1.4,1.4,4.2]){S.rod(f(u,-18.5,43.9),f(u,18,43.9),.55,u>0?114:95,12);D.lathe(f(u,-11.5,43.9),[0,1,0],[[-.3,.55],[-.3,.85],[.3,.85],[.3,.55]],82,16);D.lathe(f(u,4,43.9),[0,1,0],[[-.3,.55],[-.3,.85],[.3,.85],[.3,.55]],82,16);D.rod(f(u,-14.6,43.4),f(u,-14.6,42.4),.09,82,6);D.lathe(f(u,-14.6,42.4),[0,0,-e],[[0,.45],[.08,.45],[.08,.36]],113,14)}}
  else{S.cb(f(0,-12.6,43.9),[5.4,5.4,1.5],93,.1);for(let q=0;q<5;q++)S.lathe(f(-4.2+q*2.1,-9.6,42.4),[0,0,-e],[[-.1,.85],[.05,.85],[.05,.70],[-.12,.66],[-.12,0]],86,16);S.cb(f(0,-14.6,42.36),[4.6,2.0,.06],96,.02)}
  // 上の階: 制御室の窓・盤・横引き管
  if(k%2===0){S.cb(f(0,-3.2,44.2),[5.6,3.0,1.2],93,.08);S.cb(f(0,-2.7,42.98),[4.8,1.3,.05],108,.02);for(const u of[-2.4,0,2.4])D.cb(f(u,-2.7,42.9),[.07,1.35,.08],82,.02)}else{for(let q=0;q<3;q++)S.rod(f(-6.5,3.2+q*1.3,43.6),f(6.5,3.2+q*1.3,43.6),.38-.07*q,[113,95,112][q],10);S.cb(f(-2,-4.4,43.8),[2.6,2.2,1.4],85,.08);D.cb(f(-2,-4.0,42.37),[2.1,1.2,.04],96,.02)}
  S.cb(f(0,13.6,43.5),[6.6,1.0,1.3],96,.06)}
 // 羽根車の溝。天井と床の奥で外周の輪が回転を支える
 function fanBay(M,z){const A=radial(z==='B'?2.7:z==='C'?4.6:1.6),R=ANG.map((a,k)=>Math.max(41.8,A[k]));const P=(x,r,k)=>[x,ANG[k][1]*r,ANG[k][0]*r];let u=0;
  for(let k=0;k<NT;k++){const n=[0,-ANG[k][1],-ANG[k][0]],w=Math.hypot(ANG[k+1][0]*R[k+1]-ANG[k][0]*R[k],ANG[k+1][1]*R[k+1]-ANG[k][1]*R[k]);M.face([P(-4,R[k],k),P(4,R[k],k),P(4,R[k+1],k+1),P(-4,R[k+1],k+1)],82,[[0,u],[8,u],[8,u+w],[0,u+w]],n);
   for(const e of[-1,1]){const lo=q=>Math.min(ANG[q][1]<0?-FY/Math.max(.001,-ANG[q][1]):99,A[q]);if(R[k]>lo(k)+.02)M.face([P(e*4,lo(k),k),P(e*4,R[k],k),P(e*4,R[k+1],k+1),P(e*4,lo(k+1),k+1)],91,[[u,0],[u,R[k]-lo(k)],[u+w,R[k+1]-lo(k+1)],[u+w,0]],[-e,0,0]);
    // 溝の口を縁取る警告色の枠と、外周の電動機
    const I=radial(.06);const y0=ANG[k][1]*I[k],y1=ANG[k+1][1]*I[k+1];if(y0>FY||y1>FY){M.face([P(e*4,I[k],k),P(e*5.2,I[k],k),P(e*5.2,I[k+1],k+1),P(e*4,I[k+1],k+1)],81,[[0,u],[1.2,u],[1.2,u+w],[0,u+w]],n);M.face([P(e*4,I[k],k),P(e*4,I[k]+1.6,k),P(e*4,I[k+1]+1.6,k+1),P(e*4,I[k+1],k+1)],82,[[0,u],[1.6,u],[1.6,u+w],[0,u+w]],[-e,0,0]);M.face([P(e*5.2,I[k],k),P(e*5.2,I[k]+4.7,k),P(e*5.2,I[k+1]+4.7,k+1),P(e*5.2,I[k+1],k+1)],91,[[u,0],[u,4.7],[u+w,4.7],[u+w,0]],[e,0,0])}
    M.face([P(e*2.4,40.4,k),P(e*3.6,40.4,k),P(e*3.6,40.4,k+1),P(e*2.4,40.4,k+1)],86,[[0,u],[1.2,u],[1.2,u+w],[0,u+w]],n);M.face([P(e*2.4,40.4,k),P(e*2.4,41.8,k),P(e*2.4,41.8,k+1),P(e*2.4,40.4,k+1)],86,[[0,u],[1.4,u],[1.4,u+w],[0,u+w]],[-e,0,0])}
   if(k%4===2&&ANG[k][1]*41>FY)for(const e of[-1,1])M.cb(P(e*3,40.2,k),[.5,.12,.3],83,.03,rx(Math.atan2(ANG[k][0],ANG[k][1])));u+=w}
  for(const e of[-1,1])for(const l of[-24,-12,0,12,24])M.cb([e*4.3,FY+.03,l],[.3,.05,1.8],83,.02)}
}
// ---- 坑口: 岩にはめ込んだ擁壁・控え壁・庇・銘板・橋台 ----
export function portals(course,L){const m=course.main,out=[],bxs=[];const A=radial(.02);
 for(const[s0,o,name,no]of[[L.T0,-1,'MACH TUNNEL','NO.1 / 2988M'],[L.T1,1,'MACH TUNNEL','NO.2 / 2988M']]){const M=new Kit(),D=new Kit(),X=v=>o*v,U=[0,0,-o],V=[0,1,0];
  const add=(x,v,l,hx,hv,hl,mat=103,b=.35,K=M)=>K.cb([X(x),v,l],[hx,hv,hl],mat,b);
  const box=(x,v,l,hx,hv,hl)=>{const p=place(m,s0+X(x),l,v),a=at(m,s0+X(x));bxs.push({x:p[0],y:p[1],z:p[2],yaw:Math.atan2(-a.hz,a.hx),hu:hx,hv,hl,mat:-1,nodraw:true})};
  // 開口のまわりの正面壁(岩に食い込む大きさ)と、奥へ段になった抱き
  const rim=(x0,x1,R0,R1,mat)=>{let u=0;for(let k=0;k<NT;k++){const p=(x,R,i)=>[X(x),ANG[i][1]*R[i],ANG[i][0]*R[i]],w=Math.hypot(ANG[k+1][0]*R1[k+1]-ANG[k][0]*R1[k],ANG[k+1][1]*R1[k+1]-ANG[k][1]*R1[k]);if(R0!==R1)M.face([p(x1,R0,k),p(x1,R1,k),p(x1,R1,k+1),p(x1,R0,k+1)],mat,[0,0,1,1].map((q,i)=>{const kk=q?k+1:k,Rr=(i===0||i===3)?R0:R1;return[ANG[kk][0]*Rr[kk],ANG[kk][1]*Rr[kk]+80]}),[o,0,0]);M.face([p(x0,R0,k),p(x1,R0,k),p(x1,R0,k+1),p(x0,R0,k+1)],mat,[[0,u],[x1-x0,u],[x1-x0,u+w],[0,u+w]],[0,-ANG[k][1],-ANG[k][0]]);u+=w}};
  const off=d=>radial(d);rim(-2,1.4,A,off(2.2),103);rim(1.4,3.4,off(2.2),off(4.0),103);rim(3.4,6.0,off(4.0),ANG.map((a,k)=>Math.min(74,Math.max(off(4.0)[k]+.1,Math.min(51.9/Math.max(.001,Math.abs(a[0])),(a[1]>0?50:62)/Math.max(.001,Math.abs(a[1])))))),103);
  for(let k=0;k<NT;k+=2){const R=off(3.1);if(ANG[k][1]*R[k]<FY)continue;D.cb([X(3.5),ANG[k][1]*R[k],ANG[k][0]*R[k]],[.14,.42,.42],82,.05)}
  // 開口を縁取る誘導灯: 連続した帯でなく、1つずつ庇の付いた灯具
  for(let k=0;k<NT;k+=4){const R=off(1.1);if(ANG[k][1]*R[k]<FY)continue;const p=[X(1.62),ANG[k][1]*R[k],ANG[k][0]*R[k]];M.lathe(p,[o,0,0],[[-.2,.52],[.12,.52],[.18,.42]],86,14);M.lathe(p,[o,0,0],[[.13,.40],[.20,.30],[.22,0]],115,14)}
  // 控え壁(4本)。上ほど細く、足元は谷まで下りる
  for(const e of[-1,1])for(const[l,w,t]of[[49.5,2.6,15]]){M.prism([[-3,-66],[t+5,-66],[t+3.5,-30],[t+.6,-8],[t-.4,28],[t-1.6,44],[-3,44]],-w,w,103,(x,v,z)=>[X(x),v,e*l+z]);box(t*.35+5,-10,e*l,t*.35,54,w);for(let q=0;q<5;q++){const v=-22+q*11,x=v<-8?lerp(t+3.5,t+.6,(v+30)/22):lerp(t+.6,t-.4,(v+8)/36);M.cb([X(x+.1),v,e*l],[.55,1.25,1.25],103,.22);D.lathe([X(x+.62),v,e*l],[o,0,0],[[0,.62],[.3,.62],[.55,.34],[.55,0]],82,12)}}
  for(const e of[-1,1])M.cb([X(-3),-6,e*60],[2.2,58,9],103,.3);
  // 庇と水切り、上の胸壁と落石よけの柵
  M.prism([[4,33.5],[18,35.4],[18.6,36.0],[18.6,38.4],[17.6,38.8],[4,40.5]],-54,54,103,(x,v,z)=>[X(x),v,z]);box(11.5,37,0,7,3.2,54);for(let l=-44;l<=44;l+=11){M.prism([[4,27.5+Math.abs(l)*0],[6,31.2],[15.5,34.8],[4,34.0]],-.55,.55,103,(x,v,z)=>[X(x),v+3.2,l+z])}
  add(5.5,46.5,0,7,6.2,56,103,.5);box(8.5,46.5,0,4,6.4,56);add(5.8,53.2,0,7.9,.7,57,103,.3);add(5.7,40.7,0,7.5,.5,56.6,103,.2);for(let l=-50;l<=50;l+=4)if(Math.abs(l)>29)M.cb([X(12.55),46.8,l],[.28,4.6,.55],103,.14);for(let l=-48;l<=48;l+=12)D.lathe([X(12.4),52.0,l],[o,-.25,0],[[0,.22],[1.0,.22],[1.0,.16],[0,.16]],82,10);
  for(let l=-54;l<=54;l+=6){D.cb([X(12.6),55.4,l],[.12,1.7,.12],99,.03)}for(const v of[54.4,55.3,56.2,56.9])M.rod([X(12.6),v,-54],[X(12.6),v,54],.06,82,5);
  // 銘板と標識灯
  M.cb([X(12.7),46.6,0],[.26,3.3,27.4],82,.12);M.cb([X(12.9),46.6,0],[.18,3.0,27],86,.12);M.text(name,[X(13.12),47.4,0],U,V,3.0,0);M.text(no,[X(13.12),44.9,0],U,V,1.15,0);for(const l of[-22,-11,0,11,22]){D.rod([X(12.4),50.6,l],[X(14.8),51.4,l],.09,82,6);D.cb([X(15.0),51.2,l],[.35,.22,1.0],86,.05);D.cb([X(14.9),50.95,l],[.25,.05,.85],115,.02)}
  // 信号灯(進入可)と警告灯
  for(const e of[-1,1]){M.cb([X(19.0),33.2,e*36],[.5,1.9,1.1],86,.1);M.lathe([X(19.5),34.1,e*36],[o,0,0],[[0,.62],[.15,.62],[.15,0]],116,18);M.lathe([X(19.5),32.4,e*36],[o,0,0],[[0,.62],[.08,.62],[.08,0]],108,18);M.lathe([X(16.5),39.2,e*52],[0,1,0],[[0,.5],[.9,.45],[1.1,0]],117,12)}
  // 路面の高さの橋台・張り出し床・防護柵。谷底から受ける
  M.prism([[-2,-31],[30,-31],[30,-27.2],[26,-24.2],[-2,-24.2]],-42,42,103,(x,v,z)=>[X(x),v,z]);box(14,-27.6,0,16,3.4,42);M.face([[X(-2),FY-.6,-28],[X(30),FY-.6,-28],[X(30),FY-.6,28],[X(-2),FY-.6,28]],94,[[2,-28],[34,-28],[34,28],[2,28]],[0,1,0]);M.cb([X(14),-24.0,0],[15.9,.45,29],103,.1);
  for(const e of[-1,1]){M.prism([[-2,-66],[24,-66],[20,-40],[14,-31],[-2,-31]],-3.4,3.4,103,(x,v,z)=>[X(x),v,e*30+z]);box(9,-49,e*30,10,17,3.4);M.cb([X(14),-22.6,e*30],[15.8,1.1,.35],103,.12);for(let x=0;x<30;x+=3)D.rod([X(x),-21.6,e*30],[X(x),-20.2,e*30],.06,101,6);M.rod([X(0),-20.2,e*30],[X(29.5),-20.2,e*30],.07,101,6);
   for(let x=2;x<30;x+=7)M.cb([X(x),-21.4,e*29.5],[.3,.12,.12],83,.03);
   // 外階段
   for(let q=0;q<26;q++)D.cb([X(25.5-q*.0),-27-q*1.0,e*(37+(q%13)*.6)],[1.2,.06,.42],96,.02);for(const v of[-27,-40]){M.cb([X(25.5),v,e*36.5],[1.4,.1,1.2],96,.03)}
   // 控え壁の間を締めるアンカー
   for(let q=0;q<7;q++){const v=-44+q*12,l=e*55.2;M.cb([X(6.4),v,l],[.55,1.6,1.6],103,.25);D.lathe([X(6.9),v,l],[o,0,0],[[0,.55],[.25,.55],[.45,.3],[.45,0]],82,12)}}
  for(const[K,far]of[[M,1e5],[D,700]])out.push({...K.bend(m,s0).out(),far,near:0})}
 return{out,bxs}}
// ---- 遮断壁の受け: 岩に沿わせた取付梁・控え・定着板・巻上げ機 ----
export function wallFrames(F,L){const out=[],col=F.newCol(),den=(m,s,l,v)=>{const p=place(m,s,l,v);return F.density(p[0],p[1],p[2],F.column(p[0],p[2],col))};
 for(const o of L.obs){if(o.kind!=='wall'&&o.kind!=='door')continue;const m=L_(F,o.line),M=new Kit(),D=new Kit(),s0=o.ls;
  if(o.kind==='door'){door(M,D);for(const[K,far]of[[M,2600],[D,420]])out.push({...K.bend(m,s0).out(),far,near:0,ns:true});continue}
  const vs=[...new Set(o.pc.map(q=>q.v))].sort((a,b)=>a-b),v0=vs[0]-6.1,v1=vs[vs.length-1]+6.1;
  for(const e of[-1,1]){const edge=v=>{const q=o.pc.filter(p=>Math.abs(p.v-v)<7&&p.l*e>-99);let mx=-1e9;for(const p of q)mx=Math.max(mx,p.l*e);return mx+6.1};
   const pt=[];for(let v=v0;v<=v1+.1;v+=6.1){let l=2;const lim=edge(clamp(v,vs[0],vs[vs.length-1]));while(l<lim+4&&den(m,s0,e*l,v)>0)l+=1;pt.push(l<lim+1?l:null)}
   let run=0;for(let k=0;k<pt.length;k++){const v=v0+k*6.1;if(pt[k]===null){run=0;continue}const l=pt[k]-1.0;if(l>edge(clamp(v,vs[0],vs[vs.length-1]))-1.5){run=0;pt[k]=null;continue}
    // 定着板と油圧の控え。板の裏側(奥)に置き、通る側を狭めない
    M.cb([1.9,v,e*(l+1.1)],[1.7,2.0,1.4],103,.3);M.cb([1.2,v,e*(l-.1)],[1.0,1.3,.35],82,.08);for(const[a,b]of[[-.6,-.9],[.6,-.9],[-.6,.9],[.6,.9]])D.bolt([1.2+a,v+b,e*(l-.42)],[0,0,-e],.17,82,.22);
    M.rod([4.2,v,e*(l+2)],[1.0,v,e*(l-4.6)],.34,82,10);M.rod([3.0,v,e*(l-.4)],[1.7,v,e*(l-3.2)],.5,95,12);D.lathe([1.0,v,e*(l-4.6)],[0,1,0],[[-.55,.5],[.55,.5]],86,12);
    if(k&&pt[k-1]!==null){const a=[.95,v-6.1,e*(pt[k-1]-1.2)],b=[.95,v,e*l-e*.2],mid=[0,1,2].map(i=>(a[i]+b[i])/2),an=Math.atan2(b[2]-a[2],b[1]-a[1]),h=Math.hypot(b[1]-a[1],b[2]-a[2])/2;M.cb(mid,[.5,h+.2,.6],99,.08,rx(an));M.cb([-mid[0],mid[1],mid[2]],[.42,h+.2,.5],99,.08,rx(an));M.cb([-mid[0]-.46,mid[1],mid[2]],[.05,h,.22],81,.03,rx(an));run++}
    M.cb([-1.0,v,e*(l+.2)],[.95,1.1,.4],82,.08);M.cb([-1.25,v,e*(l+1.6)],[1.0,1.5,1.1],103,.3);for(const a of[-1.55,-.5])for(const b of[-.75,.75])D.bolt([a,v+b,e*(l-.2)],[0,0,-e],.17,82,.24);M.rod([-1.2,v+2.6,e*(l-.1)],[-.75,v+.2,e*(l-2.6)],.16,82,8);
    if(k%3===1){M.cb([2.4,v+3,e*(l+.6)],[1.1,.9,1.0],85,.12);M.lathe([1.0,v+3.4,e*(l-.2)],[-1,0,0],[[0,.3],[.35,.28],[.45,0]],117,12)}}
  }
  if(o===L.obs.find(q=>q.kind==='wall'))for(const[t,g]of[[L.T0,-1],[L.T1,1]])nails(t,g);
  suspend(M,D,o,m,s0,v1);brace(M,D,o,s0,v0,v1);
  for(const[K,far]of[[M,2600],[D,420]])if(K.i.length)out.push({...K.bend(m,s0).out(),far,near:0})}
 return out;
 // 吊り構造: 両岸の岩に留めた主索から、列ごとの吊り材で板を下げる。岩の無い所は板の外側に立つ柱で受ける
 function suspend(M,D,o,m,s0,v1){const cols=new Map();for(const q of o.pc)cols.set(Math.round(q.l*2)/2,Math.max(cols.get(Math.round(q.l*2)/2)??-1e9,q.v));const ls=[...cols.keys()].sort((a,b)=>a-b),W=Math.max(...ls.map(Math.abs));const end=e=>{let l=W*.3,v=v1+17;while(l<230&&den(m,s0,e*l,v)>0)l+=1.5;return l<230?l:null};let E=[-1,1].map(end);const city=s0>23480;const Ms=city?L.masts.filter(q=>q.s===s0):[];if(city)E=[-1,1].map(e=>{const q=Ms.find(q=>q.e===e);return q.ok?null:q.l});
  const ml=e=>city?Ms.find(q=>q.e===e).l:W+10,mast=e=>E[e<0?0:1]===null,edge=e=>e<0?ls[0]-6.1:ls[ls.length-1]+6.1;
  const top=[-1,1].map((e,i)=>mast(e)?[e*ml(e),v1+17]:[e*E[i],v1+17]);
  for(const e of[-1,1]){const[l,v]=top[e<0?0:1];if(mast(e)){const p=at(m,s0),b=-p.y-6;for(const x of[-1.5,1.5])for(const z of[-1.5,1.5])M.rod([x,b,l+z],[x*.6,v+3,l+z*.6],.28,82,8);for(let y=b+2,k=0;y<v+2;y+=5,k++){const f=1-.4*(y-b)/(v+3-b),g=1-.4*(y+5-b)/(v+3-b);for(const s of[-1,1]){const d=k%2?1:-1;D.rod([s*1.5*f,y,l-d*1.5*f],[s*1.5*g,y+5,l+d*1.5*g],.11,82,5);D.rod([-d*1.5*f,y,l+s*1.5*f],[d*1.5*g,y+5,l+s*1.5*g],.11,82,5)}D.cb([0,y,l],[1.5*f,.1,1.5*f],99,.03)}M.cb([0,v+3,l],[1.6,.5,1.6],86,.1);M.lathe([0,v+3.4,l],[0,1,0],[[0,.4],[.6,.36],[.8,0]],117,12);M.lathe([0,b,l],[0,1,0],[[0,5],[9,5],[9.8,4.2],[9.8,0]],103,20);for(const x of[-1,1])M.rod([x,v+2,l],[x*4,v1-40,l+e*30],.13,118,6)}
   else{M.cb([0,v,l+e*1.2],[3.2,3.0,2.6],103,.5);M.cb([0,v,l-e*1.5],[2.0,1.6,.3],82,.1);for(const a of[-1.4,1.4])for(const b of[-1,1])D.bolt([a,v+b,l-e*1.8],[0,0,-e],.26,82,.4);for(const x of[-.7,.7])D.lathe([x,v,l-e*1.6],[0,0,-e],[[0,.45],[1.2,.36],[1.6,.24]],82,12)}}
  const[a,b]=top,cen=(ls[0]+ls[ls.length-1])/2,C=l=>{const t=clamp((l-a[0])/(b[0]-a[0]),0,1),c=clamp((cen-a[0])/(b[0]-a[0]),.12,.88),q=t<c?1-t/c:(t-c)/(1-c);return lerp(v1+3.2,a[1],q*q)};
  for(const x of[-.7,.7]){const P=[];for(let i=0;i<=44;i++){const l=lerp(a[0],b[0],i/44);P.push([x,C(l),l])}M.pipe(P,.20,118,7)}
  for(const l of ls){const y=C(l),t=cols.get(l)+(cols.get(l)>45?7.5:6);if(y-t<.6)continue;for(const x of[-.7,.7]){for(const z of[-4.6,4.6])M.rod([x,C(l+z*.4),l+z*.4],[x*.6,t,l+z],.075,82,5);D.cb([x,C(l),l],[.3,.34,.8],82,.06)}D.cb([0,C(l),l],[.75,.12,.14],82,.03);for(const z of[-4.6,4.6])D.cb([0,t+.1,l+z],[.6,.3,.3],82,.05)}
  // 上端の桁: 上下の板と腹板、補強の縦板、吊り金具の台
  for(const g of L.girders.filter(g=>g.s===s0)){const c=(g.l0+g.l1)/2,h=(g.l1-g.l0)/2;for(const y of[-.62,.62])M.cb([0,g.v+y,c],[.88,.08,h],82,.03);for(const x of[-.5,.5])M.cb([x,g.v,c],[.06,.56,h],99,.02);for(let l=g.l0+1.5;l<g.l1;l+=3.05)for(const x of[-.7,.7])D.cb([x,g.v,l],[.16,.55,.05],82,.02);for(const l of[g.l0+.5,g.l1-.5])M.cb([0,g.v,l],[.92,.66,.46],81,.06);for(let l=g.l0+6.1;l<g.l1;l+=12.2){M.cb([-.72,g.v,l],[.10,.22,.7],86,.04);D.cb([-.84,g.v,l],[.03,.10,.52],115,.01)}}
  // 下端を谷底・海へ張る控え索
  const vb=Math.min(...o.pc.map(q=>q.v))-6;for(const l of[ls[0],ls[ls.length-1]])for(const x of[-1,1]){let k=0;const q=t=>[x*(.5+t*.55),vb-t,l+(l===ls[0]?-1:1)*t*.45];while(k<90&&den(m,s0+q(k)[0],q(k)[2],q(k)[1])>0&&at(m,s0).y+q(k)[1]>-3)k+=2;if(k>4)M.rod(q(0),q(k),.10,118,6)}}
 // 坑口のまわりの岩を縫う岩盤アンカーと落石よけの索。実際の岩面を探して置く
 function nails(t,g){const M=new Kit(),m=F.course.main,hit=(l,v)=>{let x=44;while(x>-6&&den(m,t+g*x,l,v)>0)x-=.4;return x>-6&&x<43?x:null};const row=[];
  for(let v=-22,j=0;v<92;v+=9,j++){let prev=null;for(let l=-88+(j%2)*4.5;l<=88;l+=9){if(Math.abs(l)<57.5&&v<62){prev=null;continue}const x=hit(l,v);if(x===null){prev=null;continue}const a=hit(l+1.2,v),b=hit(l,v+1.2),n=norm([g,(b===null?0:-(b-x)/1.2),(a===null?0:-(a-x)/1.2)]);if(Math.abs(n[0])<.45){prev=null;continue}const p=[g*(x+.15),v,l];M.lathe(p,n,[[-.6,1.15],[.35,1.05],[.42,.95],[.42,.5]],103,8,1,.39);M.lathe([p[0]+n[0]*.42,p[1]+n[1]*.42,p[2]+n[2]*.42],n,[[0,.55],[.10,.55],[.10,.2],[.42,.2],[.46,0]],82,8);if(prev&&Math.abs(prev[0]-p[0])<4)M.rod([prev[0]+g*.5,prev[1],prev[2]],[p[0]+g*.5,v,l],.07,82,5);prev=p}}
  out.push({...M.bend(m,t).out(),far:900,near:0})}
 // 閉じた側の岩へ渡す支え: 岩に打った台座・平行弦の腕・板の端を受ける縦の柱。どれも板の裏に置き、当たりは layout の BRACE
 function brace(M,D,o,s0,v0,v1){for(const e of[-1,1]){const rs=BRACE.filter(b=>b[0]===o.ls&&b[1]===e);if(!rs.length)continue;const W=rs[0][2],X0=2.6,vs=rs.map(b=>b[3]),a=Math.min(...vs)-3,b=Math.max(...vs)+3,lc=e*(W-.75);
   if(rs.some(q=>q[4]-W>1.5)){const l=e*(W+.65),y0=v0,y1=v1+(v1>51?1.4:0);for(const x of[-.78,.78])M.cb([x,(y0+y1)/2,l],[.10,(y1-y0)/2,.52],82,.03);M.cb([0,(y0+y1)/2,l],[.70,(y1-y0)/2,.10],82,.02);M.cb([-.9,(y0+y1)/2,l],[.03,(y1-y0)/2,.16],81,.01);for(let v=y0+1.5;v<y1-1;v+=3.05)D.cb([0,v,l],[.70,.06,.46],82,.02);for(let v=y0+6.1;v<y1-3;v+=12.2){M.cb([1.4,v,l],[.9,.5,.4],82,.08);M.cb([-1.0,v,l],[.14,.30,.34],86,.05);D.cb([-1.16,v,l],[.03,.16,.20],115,.01)}}
   if(rs.some(q=>q[4]-W>1.5)){for(const x of[-.55,.55])M.cb([X0+x,(a+b)/2,lc],[.09,(b-a)/2,.62],82,.03);M.cb([X0,(a+b)/2,lc],[.5,(b-a)/2,.09],82,.02);for(let v=a+3;v<b-1;v+=6.1){D.cb([X0,v,lc],[.5,.07,.58],82,.02);D.cb([X0-.95,v,lc],[.45,.34,.3],86,.06);D.lathe([X0-1.4,v,lc-e*.36],[0,0,e],[[0,0],[0,.3],[.72,.3],[.72,0]],82,12)}
    for(const v of[a,b]){M.cb([X0,v,lc],[.8,.3,.9],82,.08);M.lathe([X0,v+(v===b?.3:-.3),lc],[0,v===b?1:-1,0],[[0,.3],[.35,.28],[.45,0]],117,12)}}
   for(const[,,w,v,r]of rs){const L=r-w;if(L<=1.5)continue;const l0=e*(w-.2),l1=e*(r+2),n=Math.max(2,Math.round((L+2)/2.6));
    for(const x of[-1,1])for(const y of[-1,1])M.rod([X0+x*1.05,v+y*1.05,l0],[X0+x*1.05,v+y*1.05,l1],.17,95,8);
    for(let i=0;i<=n;i++){const l=lerp(l0,l1,i/n),q=lerp(l0,l1,(i+1)/n),t=i%2?1:-1;for(const x of[-1,1]){D.rod([X0+x*1.05,v-1.05,l],[X0+x*1.05,v+1.05,l],.085,95,6);D.rod([X0-1.05,v+x*1.05,l],[X0+1.05,v+x*1.05,l],.085,95,6);if(i<n){D.rod([X0+x*1.05,v-t*1.05,l],[X0+x*1.05,v+t*1.05,q],.085,95,6);D.rod([X0-t*1.05,v+x*1.05,l],[X0+t*1.05,v+x*1.05,q],.085,95,6)}}}
    D.cb([X0,v+1.24,(l0+l1)/2],[.42,.03,Math.abs(l1-l0)/2],96,.01);D.rod([X0-.9,v+2.2,l0],[X0-.9,v+2.2,l1],.04,101,6);for(let i=0;i<=n;i++)D.rod([X0-.9,v+1.05,lerp(l0,l1,i/n)],[X0-.9,v+2.2,lerp(l0,l1,i/n)],.035,101,5);
    M.cb([X0,v,e*(w-.1)],[1.35,1.35,.16],82,.05);
    // 岩側: 台座・鋼板・締付けボルト・斜めの岩盤アンカー・水のしみを受ける笠
    const f=r-.9;M.cb([X0,v,e*(f+2.4)],[2.6,2.8,2.6],103,.35);M.cb([X0,v,e*(f-.28)],[1.9,2.0,.14],82,.05);for(const x of[-1.55,1.55])for(const y of[-1.6,0,1.6])D.bolt([X0+x,v+y,e*(f-.42)],[0,0,-e],.2,82,.3);for(const x of[-1,1])for(const y of[-1,1])D.cb([X0+x*1.05,v+y*1.45,e*(f-.7)],[.05,.32,.42],82,.02);
    if(L>7)M.rod([X0,v-1.0,e*(w+L*.42)],[X0,v-1-Math.min(7,L*.4),e*(r+1.5)],.24,95,10)}}}
 function door(M,D){const A=radial(.05),B=radial(1.5);let u=0;for(let k=0;k<NT;k++){const y=ANG[k][1]*A[k],y1=ANG[k+1][1]*A[k+1],P=(x,R,i)=>[x,ANG[i][1]*R[i],ANG[i][0]*R[i]],w=Math.hypot(ANG[k+1][0]*A[k+1]-ANG[k][0]*A[k],y1-y),n=[0,-ANG[k][1],-ANG[k][0]];if(y<FY&&y1<FY)continue;
   for(const[x0,x1,mat]of[[-3.2,-1.3,81],[-1.3,1.3,82],[1.3,3.2,99]])M.face([P(x0,A,k),P(x1,A,k),P(x1,A,k+1),P(x0,A,k+1)],mat,[[0,u],[x1-x0,u],[x1-x0,u+w],[0,u+w]],n);for(const e of[-1,1])M.face([P(e*3.2,A,k),P(e*3.2,B,k),P(e*3.2,B,k+1),P(e*3.2,A,k+1)],82,[[0,u],[1.5,u],[1.5,u+w],[0,u+w]],[e,0,0]);
   if(k%4===0&&ANG[k][1]*A[k]>FY+2){for(const e of[-1,1]){M.cb([e*2.3,ANG[k][1]*(A[k]+.12),ANG[k][0]*(A[k]+.12)],[.55,.16,.9],82,.05,rx(Math.atan2(ANG[k][0],ANG[k][1])));D.bolt([e*2.3,ANG[k][1]*A[k],ANG[k][0]*A[k]],n,.2,82,.2)}}u+=w}
  M.cb([0,FY+.02,0],[3.2,.08,28],82,.03);for(const e of[-1,1])M.cb([e*2.6,FY+.06,0],[.35,.07,28],81,.03);
  for(const e of[-1,1]){for(const v of[-7,13]){M.lathe([-3.3,v,e*(bx(v)+.7)],[-1,0,0],[[0,.42],[.4,.4],[.55,0]],117,14)}}}
}
const L_=(F,i)=>F.course.lines[i];
// ---- 風車の塔: 実際の地面から建てる ----
export function towers(F,L){const out=[],col=F.newCol(),D=(x,y,z)=>F.density(x,y,z,F.column(x,z,col));
 for(const t of L.turb){let g=t.y;while(g>t.y-150&&D(t.x,g,t.z)>0)g-=1;const h=t.y-g,M=new Kit(),K=new Kit();const w=(M,far)=>{const c=Math.cos(t.yaw),s=Math.sin(t.yaw),v=M.v;for(let o=0;o<v.length;o+=9){const x=v[o],z=v[o+2],a=v[o+3],b=v[o+5];v[o]=t.x+x*c+z*s;v[o+1]+=g;v[o+2]=t.z-x*s+z*c;v[o+3]=a*c+b*s;v[o+5]=b*c-a*s}out.push({...M.out(),far,near:0})};
  const r=y=>lerp(2.5,1.42,clamp(y/h,0,1)),pr=[];for(let k=0;k<=4;k++){const y=k/4*(h-2.2);if(k){pr.push([y-.09,r(y)],[y-.09,r(y)+.05],[y+.09,r(y)+.05])}pr.push([y+(k?.09:0),r(y)])}M.lathe([0,0,0],[0,1,0],pr,106,32);
  M.lathe([0,-9,0],[0,1,0],[[0,7.4],[8.2,7.4],[8.9,6.6],[9.3,3.5],[9.5,3.3],[9.5,2.3]],103,20);for(let k=0;k<24;k++){const a=k/24*6.283;K.bolt([Math.cos(a)*2.95,.45,Math.sin(a)*2.95],[0,1,0],.09,82,.2)}
  // 入口: 扉・踊り場・階段・手すり・変圧器
  K.cb([2.45,4.0,0],[.16,1.25,.62],102,.05);K.cb([2.62,5.45,0],[.4,.05,.8],82,.02);K.cb([3.35,2.7,0],[.95,.06,.95],96,.02);for(let q=0;q<10;q++)K.cb([4.45+q*.28,2.5-q*.26,0],[.15,.03,.7],96,.01);for(const e of[-1,1]){K.rod([2.6,3.8,e*.9],[4.2,3.8,e*.9],.03,101,6);K.rod([4.2,3.8,e*.75],[7.1,1.2,e*.75],.03,101,6);for(const q of[0,3,6,9])K.rod([4.45+q*.28,2.5-q*.26,e*.75],[4.45+q*.28,3.6-q*.26,e*.75],.025,101,6);K.rod([4.2,.4,e*.7],[4.2,2.7,e*.7],.07,82,6)}
  M.cb([-1.5,1.2,5.2],[1.5,1.3,1.0],85,.08);K.cb([-1.5,1.2,6.23],[1.2,.9,.04],96,.02);
  // ナセル(前=-x)。上にのせた冷却器・風向計・航空障害灯
  const N=[[-3.0,1.42,1.5],[-2.2,1.95,1.95],[-.5,2.12,2.1],[3.5,2.1,2.05],[6.2,1.9,1.85],[7.6,1.5,1.45],[8.2,.9,.9]],sec=([x,b,c])=>{const o=[];for(let i=0;i<=28;i++){const a=i/28*6.28318,C=Math.cos(a),S=Math.sin(a),p=.55;o.push([x,h+.1+Math.sign(S)*Math.pow(Math.abs(S),p)*c,Math.sign(C)*Math.pow(Math.abs(C),p)*b])}return o};M.grid(N.map(sec),106,(j,i,p)=>[p[0]+20,p[1]-h+p[2]*.3+300],true,true);{const e=sec(N[6]);M.face(e.slice(0,28),106,e.slice(0,28).map(p=>[p[2],p[1]-h+300]),[1,0,0]);const f=sec(N[0]);M.face(f.slice(0,28),82,f.slice(0,28).map(p=>[p[2],p[1]-h]),[-1,0,0])}
  M.lathe([0,h-2.6,0],[0,1,0],[[0,1.42],[.2,1.7],[.9,1.7]],82,24);M.cb([5.6,h+2.75,0],[1.0,.75,1.5],106,.12);K.cb([6.62,h+2.75,0],[.04,.6,1.3],96,.01);K.rod([3.4,h+2.1,.8],[3.4,h+3.6,.8],.035,82,6);K.rod([3.4,h+3.3,.5],[3.4,h+3.3,1.1],.025,82,5);for(const z of[-.9,.9]){M.lathe([1.6,h+2.1,z],[0,1,0],[[0,.24],[.12,.24],[.12,.18],[.5,.18],[.6,0]],117,12)}for(const e of[-1,1]){K.rod([-.8,h+3.0,e*1.5],[4.4,h+3.0,e*1.5],.03,101,6);for(const x of[-.8,1.8,4.4])K.rod([x,h+2.0,e*1.5],[x,h+3.0,e*1.5],.03,101,6)}
  w(M,1e5);w(K,420)}
 return out}
