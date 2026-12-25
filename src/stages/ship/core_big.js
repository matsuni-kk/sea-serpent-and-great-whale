// 炉心の立体 ship_core(Tripoで1体丸ごと作って部品に分けた物)を、core.js の状態どおりに骨へ置く。前=-z、上=+y、1単位=1m、原点=球の中心
// 骨: body=柱 orb=球 eye=目 u0-2/d0-2=上下の輪(内→外) cu*/cd*=上下のつめ
import{add,mul,norm,sat,smooth,clamp,qaxis,qmul}from'../../math.js';import{ringAt,yaw}from'./core.js';
const wrap=d=>d-Math.round(d/6.28318531)*6.28318531,S=()=>Math.random()*2-1,hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
const IDLE={ra:[0,0,0],ro:[1,1,1],T:0};let E={},own;
export const spr=(o,k,to,w,z,dt)=>{let x=o[k]??to,v=o[k+'v']||0;for(let i=0;i<2;i++){v+=((to-x)*w*w-2*z*w*v)*dt/2;x+=v*dt/2}o[k]=x;o[k+'v']=v;return x};
export function coreBig(cx,X,gone,a,put){const{f,time,R}=cx,dt=Math.min(.05,cx.dt||0),B=R.big,bn=B.S.ship_core.h.bones,dead=X?.act==='die'||!!gone,u=X?.act==='die'?X.t:gone?3.4:0,ch=X?.charge||0,beam=X?.m==='beam'?1:0,op=X?1-(X.fl??1):0,G=X||IDLE;if(own!==X){own=X;E={h:X?f.th:f.a0??Math.atan2(-f.f[2],-f.f[0]),sh:X?.k||0,c:{}}}
 if(!X){IDLE.T=time;[.12,-.09,.06].forEach((w,i)=>IDLE.ra[i]=time*w+i*1.1)}
 const fan=X&&!dead&&X.m==='fan'&&X.ex<=0&&!(X.wk>0)&&X.mt<3.4?1-smooth(.06,.50,X.gun??1):0,fl=X?.core?.flash||0,loc={},st={};
 // 目: 遅れて自機へ向く。撃つ前に奥へ引いて止まり、撃つと突き出して戻る
 const th=X?f.th:E.h;E.h+=wrap(th-E.h)*(1-Math.exp(-(3.2+5*ch)*dt));if(X&&X.k!==E.sh){E.sh=X.k;E.kv=(E.kv||0)+240;E.puff=1}if(beam&&!E.bm)E.kv=(E.kv||0)+360;E.bm=beam;E.puff=Math.max(0,(E.puff||0)-dt*4);
 const d=[Math.cos(E.h),0,Math.sin(E.h)],k=spr(E,'k',beam?7:-8*Math.max(fan,smooth(0,.3,ch)),24,.42,dt),jit=gone?0:dead?u*.5:ch*.25;
 loc.eye={q:yaw(E.h),o:mul(d,k-3.5*fl),s:gone?.001:1+.03*op*Math.sin(time*11)};st.eye=[fl,dead?sat(u*.3):0,.8+2.6*Math.max(fan,ch)+1.6*beam,.5*ch+.4*op];
 // 球: 撃たれると自機と逆へ押され、溜める間は細かく震える。止まる時は膨らんで割れる
 const br=Math.sin(time*2.9+.5*Math.sin(time*2.9));loc.orb={q:qaxis([.2,1,.1],time*.13),o:add(mul(d,-3*fl),[S()*jit,S()*jit,S()*jit]),s:gone?.001:1+.008*br+.02*ch+(dead?.16*sat(u/3.4)**2+.03*Math.sin(u*23)*sat(u):0)};st.orb=[fl*.6,0,1+1.8*ch+op,dead?.5+1.6*sat(u/3):.10+.05*br+.75*ch+.5*op];
 // つめ: 1本ずつ少し違う速さで息をし、溜める間は球を締め、弁が開くと内から花のように開く
 for(const[i,b]of bn.entries()){if(b.n[0]!=='c'||b.n==='core')continue;const up=b.n[1]==='u',n=+b.n.slice(2),h=norm([b.o[0],0,b.o[2]]),z=hash(i*3.7),w=dead?(u>.4+z*1.5?1.15+.2*z:.1):op>.4?.72+.10*z:-.07*smooth(0,.3,ch)-.04*fan+.03+.03*Math.sin(time*(1.55+z*.3)+n*.63+(up?0:1.2))+.16*E.puff,an=spr(E.c,b.n,gone?1.25:w,gone?99:(dead?5:9.5)*(1-.25*z),.40,gone?.02:dt)+S()*.012*ch;loc[b.n]={q:qaxis(up?[-h[2],0,h[0]]:[h[2],0,-h[0]],clamp(an,-.1,1.5))};st[b.n]=[fl*.3,dead?sat(u*.35-z*.3):0,.6+ch,.10+.5*op+.4*ch]}
 // 輪: 高さ・傾き・切れ目の向きは当たりと同じ計算(core.js の ringAt)
 for(let i=0;i<3;i++)for(const s of[1,-1]){const n=(s>0?'u':'d')+i,g=ringAt(G,i,s),b=bn.find(b=>b.n===n),fr=X?.rf?.[i]||0,t=dead?Math.max(0,u-.25-i*.4-(s<0?.2:0)):0,fall=Math.min(1,t*t*.45),bo=fall>=1?Math.exp(-(t-1.49)*3)*Math.abs(Math.sin((t-1.49)*9))*.06:0;
  loc[n]={o:[S()*fr*1.4,g.y-b.o[1]-(s>0?[4,10,24][i]:[56,44,24][i])*(fall-bo),S()*fr*1.4],q:qmul(qaxis([Math.cos(i*2.1+s),0,Math.sin(i*2.1+s)],(fall-bo)*(.16+.05*i)),g.q)};st[n]=[.025+fr*.8,dead?sat(fall*.8):0,.55+.9*ch+.5*op+(X?.slip>0?.9*(.5+.5*Math.sin(time*16)):0),.012+.3*fr+.10*op]}
 st.body=[0,dead?.3*sat(u/3):0,.6+.8*ch+.6*op,.045+.25*ch+.2*op];
 B.put('ship_core',B.pose('ship_core',a,[0,0,0,1],1,loc),1,[0,0,.6,0],st);
 // 柱の端を天井と床までつなぐ
 put('b_col',add(a,[0,44,0]),[0,0,0,1],[1,-1.034,1],[1,.4,.12,0]);put('b_col',a,[0,0,0,1],1,[1,.6,.12,0]);
 return add(a,mul(d,50+k))}
