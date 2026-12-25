// 旗艦の姿。Tripoで1隻丸ごと作り、部品に分けた立体(assets/boss/flagship)を、flagship.js の動きに合わせて骨ごとに置く
// 立体の座標: 前=-z 上=+y 右=+x、1単位=1m、原点=艦の中心。胴は前後2本(hull0=艦尾側 hull1=艦首側)で、継ぎ目の輪から折れる。元の立体を左右反転して使う(dev_旗艦を反転.py)
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,qrot,qmul,qaxis}from'../../math.js';import{qbasis}from'./plan.js';import{TURP,HATP,GUNP,onShip}from'./flagship.js';
const XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],HOT=[1,.42,.12],GOLD=[1,.74,.36],R_=Math.random,S_=()=>R_()*2-1,sph=()=>[S_(),S_(),S_()],inv=q=>[-q[0],-q[1],-q[2],q[3]],ez=t=>{t=sat(t);return t*t*(3-2*t)};
let st={};export const flagReset=()=>{st={}};
export const flagGun=i=>{(st.k||={})[i]=0};
// 遅れて付いてくるばね。目標 g、速さ w、止まりやすさ z
const spr=(k,g,w,z,dt)=>{const m=Math.min(dt,.033),v=k+'_v';st[v]=(st[v]||0)+((g-(st[k]||0))*w*w-2*z*w*(st[v]||0))*m;return st[k]=(st[k]||0)+st[v]*m};
// 撃つ部位: 溜めの前半で奥へ引いて止まる(1) → 撃った瞬間0.07秒で突き出す → 反動で深く下がる → 0.8秒で戻る
const KICK=[[0,1],[.07,-.4],[.17,1.6],[.26,1.45],[1.05,0]],kick=t=>{for(let i=1;i<KICK.length;i++)if(t<KICK[i][0]){const[a,u]=KICK[i-1],[b,v]=KICK[i];return lerp(u,v,ez((t-a)/(b-a)))}return 0};
const NOZ=[[-296,10,35],[-296,10,-33],[-296,-31,35],[-296,-31,-33]],WG=[[1,1],[-1,1],[1,-1],[-1,-1]];
export function flagDraw(f,cx){const{fx,dt,time,R}=cx,B=R.big,g=f.g_,S=g.sh,T=g.T,X=f.X,F=g.fl,M=B?.S.flagship;if(!T||!M||M.c>=M.max)return;
 const D=dt||0,Q=T.map(t=>qbasis(cross(t[1],t[2]),t[2],mul(t[1],-1))),ix=M.ix,O=n=>M.h.bones[ix[n]].o,die=X?.act==='die'?X.t:0,dk=sat(die/5),wv=d=>{const a=time*1.05-d;return Math.sin(a+.45*Math.sin(a))},vf=mul(f.f,f.vs||0),
  drink=F.st==='burn'?1:F.st==='warn'?.35+.4*sat(F.t/3):F.st==='after'?.45*sat(1-F.t/3):0,duel=X?.act==='duel',chg=duel&&X.m==='chg'?X.charge??sat((X.mt||0)/3.8):0,bm=duel&&X.m==='beam'?1:0,wk=X?.wk>0?1:0;
 st.dk=damp(st.dk||0,drink,3,D);st.ch=damp(st.ch||0,Math.max(chg,bm),5,D);
 const blk=die>0&&R_()<.3+.5*dk?.1:1,lamp=(2.6+1.6*st.dk+.5*wv(0))*blk*(1-.75*dk),brk=X?1-X.parts.filter(e=>e.hp>0).length/X.parts.length:0,fl=X?Math.max(0,...X.parts.map(e=>e.flash||0))*.012:0,loc={hull0:{p:T[0][0],w:Q[0]},hull1:{p:T[1][0],w:Q[1]}},
  /* 2つ目(焦げ)は、.98未満だと暗い面が広く赤く燃える式。船体には沈む時だけ少し使い、壊れた部品は1にして黒く焦がす */all=[fl,.16*dk,lamp,.022*brk*brk+.30*dk],bs={};
 // hull の骨の基準点は艦の中心からずれている。姿勢の中心(艦の原点)から置く
 for(const h of[0,1])loc['hull'+h].p=add(T[h][0],qrot(Q[h],O('hull'+h)));
 // 砲塔: 自機を追う。溜めで奥へ引いて止まり、撃つと突き出て深く下がる。壊れると下を向いて焦げ、煙を引く
 for(let i=0;i<8;i++){const n='t'+i,q=TURP[i],h=i<2?0:1,e=X?.tur?.[i],up=O(n)[1]>0?1:-1,al=!e||e.hp>0,act=al&&e?.on,p=e?.p||add(T[h][0],qrot(Q[h],O(n))),l=qrot(inv(Q[h]),norm(sub(f.p,p))),wy=!al?st['y'+i]||0:act?Math.atan2(-l[0],-l[2]):.10*wv(i*.7)+(q?-.5:.3)*(X?1:0),we=!al?-.42*up:act?clamp(Math.asin(clamp(l[1],-1,1)),up>0?-.12:-.6,up>0?.6:.12):0;
  let y=st['y'+i]??wy;const dy=((wy-y+9.42478)%6.28319)-3.14159;y+=clamp(dy,-1.7*D,1.7*D);st['y'+i]=y;const el=spr('e'+i,we,al?7:3.2,al?.8:.4,D),k=st.k?.[i];if(k!==undefined)st.k[i]+=D;
  const rc=spr('r'+i,!al?.5:k<1.05?kick(k):act?ez((e.ch||0)*1.9):0,46,.9,D),bq=qmul(qaxis(YA,y),qmul(qaxis(XA,el+.10*(e?.flash||0)),al?[0,0,0,1]:qaxis(ZA,.24*(i%2?1:-1))));
  loc[n]={q:bq,o:qrot(qaxis(YA,y),[0,0,4.6*rc+1.4*(e?.flash||0)])};bs[n]=[(e?.flash||0)*.75,al?0:1,al?lamp:0,al?.35*sat(1-(e?e.hp/e.max:1))**2*(e?1:0)+(act?.10+1.3*ez((e.ch||0)*1.2)**2+(k<1?1.2*Math.exp(-k*9):0):0):.4*Math.exp(-(st['z'+i]=(st['z'+i]||0)+D)*.35)];
  if(e&&!al)burn(fx,p,f,dt,1);else if(act&&e.ch>.05&&dt>0){const qg=qmul(Q[h],bq);for(const s of[-1,1])fx.p(8,add(p,qrot(qg,[s*2,0,-27])),e.v||vf,.022,2.5+7*e.ch*e.ch,0,HOT,2+11*e.ch)}}
 // 主砲: 溜めで奥へ引いて震え、撃つ間は突き出たまま暴れる。壊れると垂れる
 {const e=X?.gun,al=!e||e.hp>0,l=e?qrot(inv(Q[1]),norm(sub(f.p,e.p))):[0,0,-1],aim=duel&&al,gy=spr('gy',aim?clamp(Math.atan2(-l[0],-l[2]),-.10,.10):0,3,.9,D),gp=spr('gp',aim?clamp(Math.asin(clamp(l[1],-1,1)),-.035,.035):al?0:-.05,3,.7,D),kg=st.k?.[9];if(kg!==undefined)st.k[9]+=D;const rc=spr('rg',bm?-.5+.5*S_():kg<1.05?kick(kg)*.6:ez(chg*1.6),40,.8,D),j=chg*.5+bm*.8;
  loc.gun={q:qmul(qaxis(YA,gy),qaxis(XA,gp)),o:[j*S_(),j*S_(),13*rc+2.5*(e?.flash||0)]};bs.gun=[(e?.flash||0)*.6,al?0:1,al?lamp:0,al?.4*sat(1-(e?e.hp/e.max:1))**2*(e?1:0)+.65*chg*chg+.45*bm+(duel?.04:0):.45]}
 // 噴射口: 艦が動きたい向きへ、先に首を振る。上下の組で0.15秒ずれる
 const A=S.a_||{},th=clamp(.75+S.v_.x*.004,.45,1.5)*(X?.act==='turn'?1.35:1)*(die?Math.max(0,1-die*.3)*(R_()<.4?.3:1):1);
 NOZ.forEach((q,i)=>{const n='n'+i,p=onShip(T[0],q),a=spr('nx'+i,clamp((A.v||0)*.010*(1+.2*i),-.20,.20)+.03*wv(i*.5),5.5-(i>1?1.2:0),.45,D),b=spr('ny'+i,clamp(-(A.l||0)*.010-(A.yaw||0)*.5,-.22,.22)+.03*wv(i*.5+1),5.5-(i>1?1.2:0),.45,D);loc[n]={q:qmul(qaxis(YA,b),qaxis(XA,a))};bs[n]=[0,.16*dk,lamp,.9*th*(1-dk)];
  if(dt>0&&!(die>3)){fx.p(8,p,vf,.022,25*th,0,[1,.66,.36],8*th);fx.p(8,mad(p,T[0][1],5),vf,.022,13*th,0,[1,.88,.70],16*th);fx.trail('fe'+i,mad(p,T[0][1],-2),1,10,{w:9.5*th,g:-7,c:HOT,k:21,al:2.3*th,L:.26})}});
 // 翼: ふだんは閉じ、向き直ると開く。付け根から先へ遅れてしなう。フレアの間は畳んで耐える
 const wo=(X?.act==='turn'&&X.t>2.2||duel)&&(F.st==='idle'||F.st==='after')?1:0;WG.forEach(([s,u],i)=>{const a=spr('w'+i,wo*(u>0?.42:.50)+.10*st.ch*wo-(wk?.30:0)+clamp((S.v_.rol||0)*.12*s,-.1,.1)+.012*wv(i*.35),2.7-.3*(i>>1),.42,D);loc['w'+i]={q:qmul(qaxis(ZA,-s*u*a),qaxis(XA,.05*wo*u))}});
 // 格納庫: 開くと奥に灯がともり、3つの砲が順に光る。壊れると火を噴く
 const op=X&&X.act!=='flank'?X.open||0:0,by=X?.hat?.some(e=>e.hp>0);bs.bay=[X?.hat?Math.max(0,...X.hat.map(e=>e.flash||0))*.35:0,op&&!by?1:0,lamp*(1+2*op),op*(by?.9:.4)];
 if(X?.hat&&(op>.05||!by))X.hat.forEach((e,i)=>{const p=onShip(T[0],HATP[i]);if(e.hp<=0){burn(fx,p,f,dt,1.3);return}if(dt>0){fx.p(8,p,vf,.022,(7+9*(e.ch||0)+7*(e.flash||0))*op,0,e.flash>.05?[1,.9,.75]:HOT,(7+20*(e.ch||0)**2)*op);fx.p(8,p,vf,.022,3.2*op,0,[1,.88,.66],30*op)}});
 if(op>.05&&dt>0&&by)fx.light(onShip(T[0],[HATP[1][0],HATP[1][1]+6,HATP[1][2]+9]),[5200*op,2600*op,900*op],90,.02);
 B.put('flagship',B.pose('flagship',T[0][0],Q[0],1,loc),1,all,bs,'旗艦');
 // 光を吸う: フレアの間、恒星の側から金の粒が継ぎ目の輪と砲座へ流れ込む
 if(dt>0&&st.dk>.5)for(let i=0;i<3;i++){const q=[[-14,10,30],[-14,-30,28],...TURP][R_()*8|0],p=onShip(T[q[0]>-10?1:0],q),d=norm(sph());fx.p(0,mad(p,d,42),add(vf,mul(d,-100)),.40,.17,0,GOLD,26*st.dk)}
 // 主砲の溜め: 砲口へ粒が集まる
 if(dt>0&&st.ch>.05&&X&&!bm){const p=onShip(T[1],[GUNP[0]+6,GUNP[1],0]);fx.p(8,p,vf,.022,10+26*st.ch,0,HOT,3+10*st.ch);for(let i=0;i<3;i++){const d=norm(sph());fx.p(0,mad(p,d,46),add(vf,mul(d,-120)),.36,.18,0,GOLD,30*st.ch)}}}
const burn=(fx,p,f,dt,z)=>{if(!(dt>0))return;const v=mul(f.f,(f.vs||0)*.82);if(R_()<.32)fx.p(1,add(p,mul(sph(),3*z)),add(v,[S_()*8,10+R_()*8,S_()*8]),.8+R_()*.4,(3+R_()*4)*z,4,[.055,.05,.05],.6);if(R_()<.8)fx.p(8,add(p,mul(sph(),3.5*z)),v,.10,(7+R_()*7)*z,0,HOT,2.2+R_()*2.4);if(R_()<.25)fx.sparks(p,3,norm([S_(),1,S_()]),46,HOT,42)};
