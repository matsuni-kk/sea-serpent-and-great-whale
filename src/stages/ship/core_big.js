// 炉心の立体 ship_core(Tripoで1体丸ごと作って部品に分けた物)を、core.js と core_move.js の状態どおりに骨へ置く。前=-z、上=+y、1単位=1m、原点=球の中心
// 骨: body=柱 orb=球 eye=目(砲口) u0-2/d0-2=上下の輪(内→外) cu*/cd*=上下のつめ。砲口が伸びる時は、間を送りの輪(b_spin)4枚でつなぐ
import{add,mul,mad,norm,sat,smooth,clamp,lerp,qaxis,qmul}from'../../math.js';import{ringAt,yaw}from'./core.js';import{eyePose,drop,column,END,SPLIT}from'./core_move.js';
const S=()=>Math.random()*2-1,Rn=Math.random,hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
const IDLE={ra:[0,0,0],ro:[1,1,1],T:0};let E={},own,last=null;
export const spr=(o,k,to,w,z,dt)=>{let x=o[k]??to,v=o[k+'v']||0;for(let i=0;i<2;i++){v+=((to-x)*w*w-2*z*w*v)*dt/2;x+=v*dt/2}o[k]=x;o[k+'v']=v;return x};
const RR=[63,87,105],HOT=[1,.62,.26];
// 錠・閉じ合わせ・蒸気・落下の粉。どれも体の横か後ろへ出し、前から見た形を隠さない
function sparks(cx,X,a,u){const M=X.mv,fx=cx.fx,cam=cx.cam,h=M.h[2],at=(az,r,y)=>[a[0]+Math.cos(h+az)*r,a[1]+y,a[2]+Math.sin(h+az)*r],out=(az,v,y=0)=>[Math.cos(h+az)*v,y,Math.sin(h+az)*v],sh=v=>cam.sh=Math.max(cam.sh||0,v),
  jet=(az,r,y,v,vy,n,al=.09)=>{for(let k=0;k<n;k++)fx.p(7,at(az+S()*.03,r,y+S()*2),add(out(az,v*(.5+Rn()*.8),vy*(.5+Rn()*.8)),[S()*4,S()*4,S()*4]),.7+Rn()*.8,4+Rn()*2,11,[.80,.76,.70],al)};
 for(const q of M.hit){const k=sat(q.v/2.4);for(let j=0;j<4+k*10;j++){const az=S()*1.5;fx.p(0,at(az,RR[q.i]+9,S()*2),add(out(az,30+Rn()*60),[0,S()*46,0]),.25+Rn()*.35,.11,0,HOT,9)}if(q.i===2){jet(1.5,112,0,60,0,3,.07);jet(-1.5,112,0,60,0,3,.07)}sh(.10+.22*k)}M.hit.length=0;
 for(const q of M.puff){if(q.k==='fire'){for(const s of[1,-1]){jet(s*1.75,104,8,75,26,4);jet(s*1.75,104,-8,75,-26,4)}sh(.35)}
  else if(q.k==='lock'){for(let j=0;j<8;j++)jet(1.3+j*.5,110,0,48,S()*18,2,.08);sh(.25)}
  else if(q.k==='open'){for(const s of[1,-1]){jet(s*1.62,RR[q.i]+6,14,52,30,3,.08);jet(s*1.62,RR[q.i]+6,-14,52,-30,3,.08);for(let j=0;j<5;j++)fx.p(0,at(s*1.4,RR[q.i],S()*6),add(out(s*1.4,40),[S()*30,S()*50,S()*30]),.4,.10,0,HOT,8)}sh(.22)}
  else if(q.k==='stage'){for(const s of[1,-1])for(const r of[63,87,105])jet(s*1.571,r+8,0,54,S()*20,2,.07);for(let j=0;j<14;j++)fx.p(0,at(S()*.4,46+Rn()*40,S()*50),[S()*40,S()*60,S()*40],.3+Rn()*.3,.11,0,HOT,9);sh(q.n>1?.75:.5)}
  else if(q.k==='muzzle'){const D=[Math.cos(h),0,Math.sin(h)],R=[-D[2],0,D[0]];for(let j=0;j<36;j++){const w=j/36*6.28,c=Math.cos(w),s=Math.sin(w),v=70+Rn()*50;fx.p(0,add(a,[D[0]*118+R[0]*c*100,s*100,D[2]*118+R[2]*c*100]),[R[0]*c*v-D[0]*30,s*v,R[2]*c*v-D[2]*30],.35+Rn()*.4,.13,0,HOT,11)}sh(1)}
  else if(q.k==='col'){/* 輪の内側が柱に当たる所: 流れて来た側の反対 */const z=M.e+q.fi+3.1416,c=add(a,[Math.cos(z)*28,q.y,Math.sin(z)*28]);for(let j=0;j<44;j++)fx.p(0,add(c,[S()*7,S()*9,S()*7]),[Math.cos(z)*(20+Rn()*70)+S()*46,20+S()*70,Math.sin(z)*(20+Rn()*70)+S()*46],.45+Rn()*.7,.14,0,HOT,13);fx.shock(c,46,.28,.5);sh(.8)}
  else if(q.k==='steam')E.vs=.35*q.n;else if(q.k==='light'){for(let j=0;j<26;j++){const w=Rn()*6.28;fx.p(0,at(w,40,S()*20),[S()*20,20+Rn()*60,S()*20],.6+Rn()*.6,.12,0,HOT,9)}fx.shock(a,120,.5,.8)}
  else if(q.k==='burst'){for(let j=0;j<30;j++){const w=Rn()*6.28;fx.p(0,at(w,70,S()*14),add(out(w,60+Rn()*80),[0,S()*70,0]),.4+Rn()*.5,.12,0,HOT,10)}sh(.8)}
  else if(q.k==='wave'){for(let j=0;j<24;j++){const az=S()*2.2;fx.p(0,at(az,104,q.u*12),add(out(az,50),[0,q.u*(30+Rn()*60),0]),.4+Rn()*.4,.12,0,HOT,9)}sh(.55)}
  else if(q.k==='snap'){for(let j=0;j<12;j++)fx.p(0,at(1.9*(j%2?1:-1),RR[q.i],q.s*20),[S()*60,S()*60,S()*60],.4+Rn()*.4,.12,0,HOT,10);sh(.4)}
  else if(q.k==='land'){for(let j=0;j<18;j++){const w=j/18*6.28;fx.p(3,at(w,RR[q.i]+6,-120),add(out(w,34+Rn()*22),[0,8+Rn()*12,0]),1.6+Rn(),9,16,[.46,.40,.34],.16);fx.p(0,at(w,RR[q.i],-116),add(out(w,50),[0,40+Rn()*40,0]),.6,.12,0,HOT,8)}sh(.95)}
  else if(q.k==='break'){for(let j=0;j<110;j++){const w=Rn()*6.28,y=S(),c=Math.sqrt(1-y*y),v=90+Rn()*150;fx.p(0,add(a,[Math.cos(w)*c*30,y*30,Math.sin(w)*c*30]),[Math.cos(w)*c*v,y*v,Math.sin(w)*c*v],.5+Rn()*.8,.17,0,HOT,15)}fx.shock(a,260,.55,1.2);fx.shock(a,130,.35,1);sh(1.6)}}M.puff.length=0;
 // 放った後と、過熱した時の蒸気: 輪の上の口から後ろ斜め上へ抜ける
 if(E.vs>0&&cx.dt>0){E.vs-=cx.dt;for(const s of[1,-1]){jet(s*1.9,96,24,54,62,1,.085);jet(s*2.4,78,-20,54,-40,1,.07)}}}
export function coreBig(cx,X0,gone,a,put){const{f,time,R}=cx,B=R.big,bn=B.S.ship_core.h.bones,dt=Math.min(.05,cx.dt||0);let X=X0;if(X0)last=X0;else if(gone&&last?.mv?.d0)X=last;
 const dead=X?.act==='die'||!!gone,u=gone?END:X?.act==='die'?X.t:0,ch=X&&!dead?X.charge||0:0,op=X?1-(X.fl??1):0,G=X||IDLE,M=X?.mv;
 if(own!==X){own=X;const h0=Math.atan2(-f.f[2],-f.f[0]);E={h:h0,c:{},cl:[{},{},{},{}],sp:0,vs:0}}
 if(!X){if(!E.in){E.in=1;IDLE.T=0;IDLE.ra=[0,1,2].map(i=>E.h+i*1.1)}}
 const P=M?eyePose(X):{h:E.h,ex:2*Math.sin(time),ep:0,er:0,bp:0,br:0,co:.10+.03*Math.sin(time*1.3),cf:0,oz:0,os:0},fl=X?.core?.flash||0,H=M?M.heat:.04,rh=M?M.rh:[.03,.03,.03],loc={},st={},A=[-Math.sin(P.h),0,Math.cos(P.h)],D0=[Math.cos(P.h),0,Math.sin(P.h)],d=[D0[0]*Math.cos(P.ep),Math.sin(P.ep),D0[2]*Math.cos(P.ep)];
 // 力を溜め切った静止の間は震えない。震えるのは、放っている間と壊れる時だけ
 const jit=gone?0:dead?.5*sat(u-1.4):X?.m==='beam'&&!(M?.still>.5)?.9:0,col=dead?column(u):{t:0,y:0},lean=qmul(qaxis(A,-P.bp*.5),qaxis(D0,P.br*.5));
 // 砲口: 自機へ向き、砲身ごと前後にすべる。撃破では首が折れて垂れ、外れて転がり落ちる
 const eo=mul(d,P.ex-2*fl),ew=dead?Math.max(0,u-.95):0,ef=.5*70*ew*ew,eq=qmul(qmul(qaxis(A,P.ep-(dead?1.5*sat(ew*1.1):0)),yaw(P.h)),qaxis([0,0,1],P.er));
 loc.eye=dead?{p:add(a,add(add([0,Math.max(-104,-ef),0],mul(D0,ew*26)),eo)),w:eq,s:gone?.001:1}:{q:eq,o:add(eo,[S()*jit,S()*jit,S()*jit])};st.eye=[fl,dead?sat(u*.5):0,dead?1.4*Math.max(0,1-u*1.4):.9+3.4*H+2.2*ch,dead?0:.05+.75*H+.3*ch];
 // 球: 撃たれると奥へ押される。溜めると膨らむ。撃破では一度消えかけてから、割れ目の光が強くなる
 const s=1+P.os;loc.orb={q:qaxis([.2,1,.1],time*.13),o:add(mul(D0,P.oz),[S()*jit*.7,S()*jit*.7,S()*jit*.7]),s:gone||dead&&u>SPLIT+.10?.001:s*(dead?1+.9*sat((u-SPLIT)/.10):1)};st.orb=[fl*.6,0,dead?lerp(1.6,.30,smooth(.1,.6,u))+4.2*smooth(2.6,SPLIT,u):1.5+1.5*H+1.4*ch+.6*op,dead?.5-.42*smooth(.1,.6,u)+1.1*smooth(2.7,SPLIT,u):.16+.50*H+.45*ch+.30*op];
 // つめ: 自機側から順に波打って動く。撃破では1本ずつ力が抜けて垂れる
 for(const[i,b]of bn.entries()){if(b.n[0]!=='c')continue;const up=b.n[1]==='u',h=norm([b.o[0],0,b.o[2]]),z=hash(i*3.7),q=h[0]*D0[0]+h[2]*D0[2],lim=dead?sat((u-.35-z*.7)*3):0,to=dead?lerp(P.co,up?1.15+.3*z:.95+.25*z,lim)+.10*lim*Math.sin(u*6+z*9)*Math.exp(-Math.max(0,u-1.2)):P.co+P.cf*sat(.25+q)+.035*Math.sin(time*1.7-q*1.6+(up?0:1.4)),an=spr(E.c,b.n,gone?1.2:to,gone?40:(dead?7:12+3*q)*(1-.2*z),.42,gone?.02:dt);
  const fy=dead?Math.max(0,u-SPLIT):0;loc[b.n]={q:qaxis(up?[-h[2],0,h[0]]:[h[2],0,-h[0]],clamp(an+fy*(5+4*z),-.12,1.55+fy*9)),s:gone?.001:1,...(fy?{o:[h[0]*fy*(150+70*z),(up?1:-1)*fy*(60+80*z)-60*fy*fy,h[2]*fy*(150+70*z)]}:{})};st[b.n]=[fl*.3,0,.6+1.2*H,dead?.05+.22*H:.05+.34*H+.2*op]}
 // 輪: 高さ・傾き・切れ目の向きは当たりと同じ計算。撃破では1枚ずつ片側が外れ、ぶら下がり、落ちる
 for(let i=0;i<3;i++)for(const v of[1,-1]){const n=(v>0?'u':'d')+i,g=ringAt(G,i,v),b=bn.find(b=>b.n===n),fr=X?.rf?.[i]||0;let o=[g.o[0]+S()*(fr*1.4+jit*.5),g.y+g.o[1],g.o[2]+S()*(fr*1.4+jit*.5)],q=g.q,bu=0;
  if(dead){const r=drop(u,n,i,v,o[1]),z=P.h+r.fi;o[1]-=r.y;o[0]+=Math.cos(z)*r.x;o[2]+=Math.sin(z)*r.x;q=qmul(qaxis([Math.sin(z),0,-Math.cos(z)],r.tl),q)}
  loc[n]={p:add(a,o),w:q};st[n]=[.02+fr*.8,bu,(dead?.25:.40)+1.8*rh[i]+.3*op+(X?.slip>0?.7*(.5+.5*Math.sin(time*16)):0),rh[i]*(dead?.05:.42)+.3*fr+.03*op]}
 loc.body={q:qmul(qaxis([Math.cos(P.h+.6),0,Math.sin(P.h+.6)],col.t),lean),o:[S()*jit*.3,col.y,S()*jit*.3],s:gone?.001:1};st.body=[0,0,dead?.3+.5*H:.5+1.3*H,dead?.02+.05*H:.02+.16*H];
 B.put('ship_core',B.pose('ship_core',a,[0,0,0,1],1,loc),1,[0,0,.6,0],st);
 // 送りの輪: 砲口に引かれて1枚ずつ遅れて出てくる。隣どうし逆に回る
 E.sp+=dt*(.8+7*H+9*ch);const e0=Math.max(0,P.ex);if(!dead&&M)for(let j=0;j<4;j++){const c=E.cl[j],x=spr(c,'x',e0*(j+.7)/4.4,15-j*1.6,.5,dt),k=sat((x-3)/7);if(k<.05)continue;const an=Math.acos(clamp(d[1],-1,1)),ax=norm([d[2],0,-d[0]]),q=qmul(qaxis(ax,an),qaxis([0,1,0],E.sp*(j%2?-1:1)+j));put('b_spin',add(a,mul(d,33+x)),q,(.62+.05*j)*k,[1,.3+j*.13,.15+1.1*H+.5*ch,0],'bsc'+j)}
 // 柱の端を天井と床までつなぐ。撃破では上がずり落ち、脱出の時は途切れて道が空く
 put('b_col',add(a,[0,44+col.y*.35+(gone?52:0),0]),qaxis([Math.cos(P.h+.6),0,Math.sin(P.h+.6)],col.t*.25),[1,-1.034,1],[1,.4,.12,0]);put('b_col',add(a,[0,gone?-30:0,0]),[0,0,0,1],1,[1,.6,.12,0]);
 if(M&&X0)sparks(cx,X,a,u);
 return add(a,mul(d,50+P.ex))}
