// 旗艦の姿。Tripoで1隻丸ごと作り、部品に分けた立体(assets/boss/flagship)を、flagship.js の動きに合わせて骨ごとに置く
// 立体の座標: 前=-z 上=+y 右=+x、1単位=1m、原点=艦の中心。胴は前後2本(hull0=艦尾側 hull1=艦首側)で、継ぎ目の輪から折れる。元の立体を左右反転して使う(dev_旗艦を反転.py)
import{add,sub,mul,mad,norm,cross,dot,clamp,lerp,sat,smooth,damp,qrot,qmul,qaxis}from'../../math.js';import{qbasis}from'./plan.js';import{TURP,HATP,GUNP,onShip}from'./flagship.js';
const dist_=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const XA=[1,0,0],YA=[0,1,0],ZA=[0,0,1],HOT=[1,.42,.12],GOLD=[1,.74,.36],R_=Math.random,S_=()=>R_()*2-1,sph=()=>[S_(),S_(),S_()],inv=q=>[-q[0],-q[1],-q[2],q[3]],ez=t=>{t=sat(t);return t*t*(3-2*t)};
let st={};export const flagReset=()=>{st={}};
export const flagGun=i=>{(st.k||={})[i]=0};
// 遅れて付いてくるばね。目標 g、速さ w、止まりやすさ z
const spr=(k,g,w,z,dt)=>{const m=Math.min(dt,.033),v=k+'_v';st[v]=(st[v]||0)+((g-(st[k]||0))*w*w-2*z*w*(st[v]||0))*m;return st[k]=(st[k]||0)+st[v]*m};
// 時間で並べた形をつなぐ [[秒,値],…]。間はなめらか
const seq=(K,t)=>{if(t<=K[0][0])return K[0][1];for(let i=1;i<K.length;i++)if(t<K[i][0])return lerp(K[i-1][1],K[i][1],ez((t-K[i-1][0])/(K[i][0]-K[i-1][0])));return K[K.length-1][1]};
// 砲身: 撃った瞬間0.05秒で深く下がり、少しこらえてから押し出される(m)。架台: 遅れて小さく下がる
const SLIDE=[[0,0],[.05,10.5],[.16,9.8],[.75,1.2],[1.0,-.6],[1.2,0]],SEAT=[[0,0],[.08,2.6],[.2,2.2],[.6,-.4],[.8,0]];
// 狙う組になった時: 錠が外れて沈む→せり上がって行き過ぎる→落ち着く。扉も同じ順
const POP=[[0,0],[.14,-1.5],[.34,-1.5],[.52,3.4],[.70,1.7],[.90,2.2]],DOOR=[[0,0],[.10,0],[.22,-.13],[.46,-.13],[.86,1.95],[1.06,1.62],[1.30,1.78]];
// 主砲: 溜めの間にせり出し(-が前)、放つ0.5秒前に止まる。撃つと奥まで下がり、撃つ間は押し戻されたまま耐える
const GSL=[[0,6],[.5,8],[1.5,-9],[2.6,-15],[3.2,-17]];
// 姿勢を変える噴射口: [どちらの半分, 場所[前,上,右], 炎の向き[前,上,右], 効く向き(右,上,首振り,上げ下げ,傾き)]。炎は動きたい向きの逆へ出る
const JET=[[1,[226,-30,-36],[.1,0,-1],[1,0,1,0,0]],[1,[226,-30,38],[.1,0,1],[-1,0,-1,0,0]],[1,[205,15,0],[0,1,0],[0,-1,0,-1,0]],[1,[215,-49,0],[0,-1,0],[0,1,0,1,0]],[0,[-240,-12,-59],[-.1,0,-1],[1,0,-1,0,0]],[0,[-240,9,61],[-.1,0,1],[-1,0,1,0,0]],[0,[-222,44,0],[0,1,0],[0,-1,0,1,0]],[0,[-232,-53,0],[0,-1,0],[0,1,0,-1,0]],
 [0,[-40,10,46],[0,1,.35],[0,0,0,0,1]],[0,[-40,-42,46],[0,-1,.35],[0,0,0,0,-1]],[0,[-40,10,-46],[0,1,-.35],[0,0,0,0,-1]],[0,[-40,-42,-46],[0,-1,-.35],[0,0,0,0,1]],[1,[96,10,48],[0,1,.35],[0,0,0,0,1]],[1,[96,-44,46],[0,-1,.35],[0,0,0,0,-1]],[1,[96,10,-46],[0,1,-.35],[0,0,0,0,-1]],[1,[96,-44,-46],[0,-1,-.35],[0,0,0,0,1]]],JCOL=[.62,.80,1];
// 船体への命令(S.j。自機から見た向き)を、船から見た向きに直す → [前,右,上,首振り,上げ下げ,傾き]
const cmds=(f,S,T)=>{const j=S.j||{},R=norm(cross(f.f,[0,1,0])),A=add(add(mul(R,j.l||0),[0,j.v||0,0]),mul(f.f,j.x||0)),F=T[1][1],U=T[1][2];return[dot(A,F),dot(A,cross(F,U)),dot(A,U),j.yaw||0,j.pit||0,j.rol||0]};
// 次の発砲まで(秒)。斉射は、撃つ順番から割り出す
const nexts=X=>{const o=Array(6).fill(9);if(!X?.tur)return o;const L=X.tur.filter(e=>e.hp>0),n=L.length,b=X.act!=='flank'?null:X.ra!==undefined&&X.ra<1.05?-X.ra:n>1&&X.sw<2.4?Math.max(0,X.sw)+.8:null;L.forEach((e,j)=>{if(e.on&&!(X.rk>0))o[e.i]=Math.max(0,e.gn);if(b!==null)for(let i=j;i<8;i+=n){const t=b+i*.13;if(t>-.005){o[e.i]=Math.min(o[e.i],t);break}}});return o};
// 胴の半分の幅(艦首側から)。窓の灯を置くのに使う
const WID=[[-258,33],[-226,36],[-96,47],[40,46],[150,51],[240,60]];
const NOZ=[[-296,10,35],[-296,10,-33],[-296,-31,35],[-296,-31,-33]],WG=[[1,1],[-1,1],[1,-1],[-1,-1]];
export function flagDraw(f,cx,put){const{fx,dt,time,R,cam}=cx,B=R.big,g=f.g_,S=g.sh,T=g.T,X=f.X,F=g.fl,M=B?.S.flagship;if(!T||!M||M.c>=M.max)return;
 const D=dt||0,Q=T.map(t=>qbasis(cross(t[1],t[2]),t[2],mul(t[1],-1))),ix=M.ix,O=n=>M.h.bones[ix[n]].o,die=X?.act==='die'?X.t:0,dk=sat(die/5),wv=d=>{const a=time*1.05-d;return Math.sin(a+.45*Math.sin(a))},vf=mul(f.f,f.vs||0),
  drink=F.st==='burn'?1:F.st==='warn'?.35+.4*sat(F.t/3):F.st==='after'?.45*sat(1-F.t/3):0,duel=X?.act==='duel',chg=duel&&X.m==='chg'?X.charge??sat((X.mt||0)/3.8):0,bm=duel&&X.m==='beam'?1:0,wk=X?.wk>0?1:0;
 st.dk=damp(st.dk||0,drink,3,D);st.ch=damp(st.ch||0,Math.max(chg,bm),5,D);
 const blk=die>0&&R_()<.3+.5*dk?.1:1,lamp=(2.6+1.6*st.dk+.5*wv(0))*blk*(1-.75*dk),brk=X?1-X.parts.filter(e=>e.hp>0).length/X.parts.length:0,fl=X?Math.max(0,...X.parts.map(e=>e.flash||0))*.012:0,loc={hull0:{p:T[0][0],w:Q[0]},hull1:{p:T[1][0],w:Q[1]}},
  /* 2つ目(焦げ)は、.98未満だと暗い面が広く赤く燃える式。船体には使わず(全体が溶岩の模様に見えた)、壊れた部品は1にして黒く焦がす */all=[fl,0,lamp,.022*brk*brk+.05*dk],bs={};
 // 沈む時、灯は艦首から艦尾へ順に消える(1秒で約160m)。消える直前に一度またたく
 const lit=x=>{const u=die-(.35+(300-x)/600*3.7);return die<=0||u<-.3?1:u<0?(R_()<.5?.15:1.9):0};if(die>0){const n=[1,0].map(h=>[0,1,2,3,4,5].reduce((a,i)=>a+lit((h?270:-40)-i*48)/6,0));bs.hull1=[fl,all[1],lamp*n[0],all[3]];bs.hull0=[fl,all[1],lamp*n[1],all[3]]}
 if(dt>0)for(const sd of[-1,1])for(let i=0;i<17;i++){const x=258-i*32.5,k=lit(x);if(k)for(const y of[-9,-21])if((i*7+(y<-10?3:0)+(sd>0?1:0))%5)fx.p(8,onShip(T[x>-14?1:0],[x,y,sd*(seq(WID,-x)+1.2)]),vf,.022,1.5,0,[1,.80,.52],2.6*k)}
 // hull の骨の基準点は艦の中心からずれている。姿勢の中心(艦の原点)から置く
 for(const h of[0,1])loc['hull'+h].p=add(T[h][0],qrot(Q[h],O('hull'+h)));
 // 砲塔: ふだんは砲身を伏せて遅く自機を追う。撃つ1.5秒前に首を振り、0.9秒前に止まり、砲身を起こして静止し、撃つと砲身が架台へ沈む。壊れると跳ね上がって傾き、砲身が垂れる
 const NT=nexts(X),b0=O('t0');for(let i=0;i<8;i++){const n='t'+i,bn='b'+i,q=TURP[i],h=i<2?0:1,e=X?.tur?.[i],ot=O(n),B0=M.h.bones[ix[bn]],up=ot[1]>0?1:-1,al=!e||e.hp>0,act=al&&e?.on,sg=i%2?1:-1,l=qrot(inv(Q[h]),norm(sub(f.p,add(T[h][0],qrot(Q[h],ot))))),k=(st.k?.[i]!==undefined?st.k[i]+=D:99),tt=NT[i];
  const rd=X?X.T-(1.5+i*.22):-1,z=al?(st['z'+i]=0):(st['z'+i]=(st['z'+i]||0)+D);if(act&&!st['o'+i])st['u'+i]=0;st['o'+i]=act;st['u'+i]=Math.min(9,(st['u'+i]??9)+D);
  const see=al&&rd>.3&&!die,goal=(see?Math.atan2(-l[0],-l[2])+(tt<1.5||k<.5?0:.30*Math.sin(time*.55+i*1.9)*(act?.5:1)):0)-B0.a;let y=st['y'+i]??-B0.a;const dy=((goal-y+9.42478)%6.28319)-3.14159,sp=al?(k<.35||tt<.9?.30:tt<1.5?2.8:act?1.4:.62):0;st['q'+i]=damp(st['q'+i]||0,al?clamp(dy*6,-sp,sp):(z<D*1.5?sg*2.6:st['q'+i]*.94),tt<.9?22:9,D);y+=st['q'+i]*D;st['y'+i]=y;
  const ea=clamp(Math.asin(clamp(l[1],-1,1)),up>0?-.12:-.62,up>0?.66:.30),low=up>0?-.05:.12,el=spr('e'+i,!al?(up>0?-.20:-.50):die?-.12:!see?0:k<.22?ea+.16*up:tt<.9?ea:k<1.3?low-.05*up:lerp(low,ea,.25),al?(tt<.9?15:k<.22?26:5):4,al?.62:.28,D),rc=al?seq(SLIDE,k):6,se=al?seq(SEAT,k):0;
  const yq=qaxis(YA,y),pop=al?Math.max(seq(POP,rd),0)*(act||rd<1?1:.35)+(st['u'+i]<.9&&rd>1?seq(POP,st['u'+i])-seq(POP,st['u'+i]*.5)*.0:0)*.7:0,hop=al?0:z<.62?15*Math.sin(3.1416*z/.62):z<.9?2.2*Math.sin(3.1416*(z-.62)/.28):0,tl=spr('tl'+i,al?0:.30*sg,7,.34,D),bq=qmul(yq,al?qaxis(XA,.018*se*up):qmul(qaxis(ZA,tl),qaxis(XA,-.12*up*sat(z*2)))),dir=qaxis(YA,B0.a);
  loc[n]={q:bq,o:add([0,up*(pop+hop),0],qrot(yq,qrot(dir,[0,0,se+1.0*(e?.flash||0)])))};loc[bn]={q:qaxis(XA,el),o:qrot(dir,[0,0,rc])};
  const ch=act||tt<.9?sat(1-tt/.9):0,hot=al?1.1*ch**3*(tt<8?1:0)+(k<1.6?1.5*Math.exp(-k*2.6):0):0,hurt=al&&e?.35*sat(1-e.hp/e.max)**2:0;bs[n]=[(e?.flash||0)*.75,al?0:1,al?lamp*(act?1.5:.8):0,al?hurt+(act?.08:0):.6*Math.exp(-z*.5)];bs[bn]=[(e?.flash||0)*.6,al?0:1,0,al?hot:.5*Math.exp(-z*.6)];
  if(e&&!al)burn(fx,add(T[h][0],qrot(Q[h],add(ot,[0,up*(6+hop),0]))),f,dt,...ebb(z,1.4));
  // 砲口: 起こした後の0.4秒は光が縮んで白くなる。撃つと2本が0.07秒ずれて火を噴き、薄い煙が残る
  else if(e&&dt>0&&(ch>.02||k<.34)){const wt=qmul(Q[h],bq),bp=add(add(T[h][0],qrot(Q[h],add(ot,loc[n].o))),qrot(wt,add(sub(B0.o,ot),loc[bn].o))),wb=qmul(wt,loc[bn].q),dw=qrot(wb,qrot(dir,[0,0,-1]));for(const s of[-1,1]){const m=add(bp,qrot(wb,qrot(dir,[s*B0.s,0,-B0.L-1]))),kk=k-(s>0?.07:0);
    if(ch>.02&&k>.5){const w=tt<.4?lerp(1.6,4.2,tt/.4):4.2*sat((.9-tt)/.5);fx.p(8,m,vf,.022,2.2*w,0,HOT,5+7*ch);fx.p(8,m,vf,.022,.8*w,0,[1,.86,.62],14*ch*ch)}
    if(kk>=0&&kk<.13){const u=kk/.13,c=1-u;fx.p(8,mad(m,dw,5),vf,.022,17*c+4,0,HOT,15*c);fx.strip([m,mad(m,dw,9),mad(m,dw,21),mad(m,dw,36+14*u)],j=>[1.6,4.6,3.0,.3][j]*c,[1,.72,.40],j=>[5,4,2,0][j]*c,21,.3)}else if(kk>.13&&kk<.34&&R_()<.5)fx.p(1,mad(m,dw,3),add(vf,add(mul(dw,26),mul(sph(),4))),.7,2.2,5,[.10,.095,.09],.22)}}}
 // 主砲: 溜めで砲身がせり出し、放つ直前は静止。撃つと奥まで沈み、息切れの間は垂れて熱を吐く
 const mt=X?.mt||0,gst=wk?'w':duel?X.m:'';{const e=X?.gun,al=!e||e.hp>0,l=e?qrot(inv(Q[1]),norm(sub(f.p,e.p))):[0,0,-1],aim=duel&&al&&!wk,still=gst==='chg'&&mt>3.2,gy=spr('gy',aim?clamp(Math.atan2(-l[0],-l[2]),-.12,.12):0,still?1.2:3,.9,D),gp=spr('gp',aim?clamp(Math.asin(clamp(l[1],-1,1)),-.05,.05):al&&!wk?0:-.075,wk?2.2:3,.5,D),kg=(st.k?.[9]!==undefined?st.k[9]+=D:99);
  const go=gst==='chg'?seq(GSL,mt):gst==='beam'?14+1.6*Math.sin(time*61)+.9*S_():gst==='w'?8:duel?-6+(kg<1.2?seq(SLIDE,kg)*1.5:0):4,rc=spr('rg',go,gst==='beam'?34:gst==='chg'?7:kg<.2?60:12,.75,D),j=gst==='beam'?.55:0;
  loc.gun={q:qmul(qaxis(YA,gy),qaxis(XA,gp)),o:[j*S_(),j*S_(),rc+2.5*(e?.flash||0)]};bs.gun=[(e?.flash||0)*.6,al?0:1,al?lamp:0,al?.4*sat(1-(e?e.hp/e.max:1))**2*(e?1:0)+.8*(gst==='chg'?sat(mt/3.2)**2:0)+.6*bm+(wk?.9*sat((X.wk||0)/2.2):0)+(kg<1?.7*Math.exp(-kg*3):0):.45]}
 // 噴射口: 艦が動きたい向きへ、先に首を振る。上下の組で0.15秒ずれる
 const A=S.a_||{},C=die?[0,0,0,0,0,0]:cmds(f,S,T),pw=st.pw=damp(st.pw??1,clamp(.72+C[0]*.0075,.34,1.75),7,D),th=pw*(die?(T.length&&X.t>4.5?0:.55+.45*sat(1-die*.3))*(R_()<.3+.1*die?.35:1):1);
 NOZ.forEach((q,i)=>{const n='n'+i,p=onShip(T[0],q),a=spr('nx'+i,clamp((A.v||0)*.010*(1+.2*i),-.20,.20)+.03*wv(i*.5),5.5-(i>1?1.2:0),.45,D),b=spr('ny'+i,clamp(-(A.l||0)*.010-(A.yaw||0)*.5,-.22,.22)+.03*wv(i*.5+1),5.5-(i>1?1.2:0),.45,D);loc[n]={q:qmul(qaxis(YA,b),qaxis(XA,a))};bs[n]=[0,.16*dk,lamp,.9*th*(1-dk)];
  if(dt>0&&!(die>3)){fx.p(8,p,vf,.022,25*th,0,[1,.66,.36],8*th);fx.p(8,mad(p,T[0][1],5),vf,.022,13*th,0,[1,.88,.70],16*th);fx.trail('fe'+i,mad(p,T[0][1],-2),1,10,{w:9.5*Math.sqrt(th),g:-7,c:HOT,k:21,al:2.3*th,L:.12+.16*th})}});
 // 翼: ふだんは閉じ、向き直ると開く。付け根から先へ遅れてしなう。フレアの間は畳んで耐える
 const wo=(X?.act==='turn'&&X.t>2.2||duel)&&(F.st==='idle'||F.st==='after')?1:0;WG.forEach(([s,u],i)=>{const a=spr('w'+i,wo*(u>0?.42:.50)+.10*st.ch*wo-(wk?.30:0)+clamp((S.v_.rol||0)*.12*s,-.1,.1)+.012*wv(i*.35),2.7-.3*(i>>1),.42,D);loc['w'+i]={q:qmul(qaxis(ZA,-s*u*a),qaxis(XA,.05*wo*u))}});
 // 格納庫: 開くと奥に灯がともり、3つの砲が順に光る。壊れると火を噴く
 const op=X&&X.act!=='flank'?X.open||0:0,by=X?.hat?.some(e=>e.hp>0);bs.bay=[X?.hat?Math.max(0,...X.hat.map(e=>e.flash||0))*.35:0,op&&!by?1:0,lamp*(1+2*op),op*(by?.9:.4)];
 if(X?.hat&&(op>.05||!by))X.hat.forEach((e,i)=>{const p=onShip(T[0],HATP[i]);if(e.hp<=0){burn(fx,p,f,dt,...ebb(st['dz'+i]||0,1.3));return}if(dt>0){fx.p(8,p,vf,.022,(7+9*(e.ch||0)+7*(e.flash||0))*op,0,e.flash>.05?[1,.9,.75]:HOT,(7+20*(e.ch||0)**2)*op);fx.p(8,p,vf,.022,3.2*op,0,[1,.88,.66],30*op)}});
 if(op>.05&&dt>0&&by)fx.light(onShip(T[0],[HATP[1][0],HATP[1][1]+6,HATP[1][2]+9]),[5200*op,2600*op,900*op],90,.02);
 // 姿勢の噴射: 命令が出た瞬間に吹き、船体はその後で動く。3つ並びの口から、短く太い青白い噴き出しがまとまって広がる
 if(!die||X.t<2.3)JET.forEach(([h,q,d,w],i)=>{const v=die?(Math.sin(time*(7+i%5)+i*2.4)>.93?.7:0):sat((w[0]*C[1]/75+w[1]*C[2]/62+w[2]*C[3]/.62+w[3]*C[4]/.40+w[4]*C[5]/.95-.12)*1.15),c=st['jt'+i]=damp(st['jt'+i]||0,v,v>(st['jt'+i]||0)?30:12,D);if(!(dt>0)||c<.05)return;const t=T[h],a=onShip(t,q),E=norm(sub(onShip(t,add(q,d)),a)),n=(.82+.18*Math.sin(time*83+i))*Math.sqrt(c),Ln=(12+15*c)*(.9+.2*R_()),sv=smooth(.35,.8,Math.hypot(...cross(E,norm(sub(a,cam.p))))) /* 口がこちらを向いた時は、帯の切り口が板に見えるので消し、光の玉だけにする */,sd=q[2]===0?mul(cross(t[1],t[2]),1):t[1];
  fx.strip([0,.28,.62,1].map(u=>mad(a,E,u*Ln)),j=>[6,9,12,14][j]*(.7+.4*n),JCOL,j=>[1.5,.9,.3,0][j]*n*sv,4);fx.strip([0,.2,.5,.85].map(u=>mad(a,E,u*Ln)),j=>[4.5,6.6,7.5,5][j]*(.7+.4*n),[.80,.91,1],j=>[5.5,3.6,1.2,0][j]*n*sv,4);for(const o of[-1,0,1])fx.p(8,mad(mad(a,sd,o*5.5),E,1.5),vf,.022,4.4+3*n,0,[.85,.93,1],8*n);
  if(R_()<.6)fx.p(8,mad(a,E,Ln*.4),mad(vf,E,50+50*R_()),.18,(7+6*R_())*n,.9,JCOL,1.0*n);
  if(c>.35)fx.light(mad(a,E,9),mul([2600,3400,4400],c),60,.02)});
 // 発着口の扉: 砲1つに上下2枚。錠が外れて沈み、はね上がって開く。前の区画から順に。砲が壊れると上は吹き飛び、下は垂れて焦げる
 if(put)for(let i=0;i<3;i++){const e=X?.hat?.[i],al=!e||e.hp>0,op=X&&X.act!=='flank'?X.act==='shade'?X.t-(1.05+i*.16):9:-1;if(!al)st['dz'+i]=(st['dz'+i]||0)+D;const z=st['dz'+i]||0,c=[-116.4-i*20.9,-23.6,53.2],ju=al?(e?.flash||0)*.05:0;for(const s of[1,-1]){const a=al?seq(DOOR,op-(s<0?.06:0)):s>0?1.8:spr('dr'+i,2.45+.25*Math.sin(time*1.7+i),5,.12,D),sink=a<0?a*9:0;let q=[c[0],s>0?c[1]:-48.6,c[2]+sink+.6];
   const w=qmul(Q[0],qmul(qaxis(ZA,s*Math.max(0,a)+ju),s>0?[0,0,0,1]:qaxis(XA,Math.PI)));if(!al&&s>0){if(z>2.4||die)continue;const r=cross(T[0][1],T[0][2]);if(!st['dp'+i])st['dp'+i]=[onShip(T[0],q),w,add(vf,add(mul(r,34+8*i),add(mul(T[0][2],22),mul(T[0][1],-14*i))))];const v=st['dp'+i];v[0]=mad(v[0],v[2],D);put('s_door',v[0],qmul(qaxis(norm(add(T[0][1],mul(T[0][2],.4))),3.4*z),v[1]),1-sat(z-1.9)*1.9,[1,.3+i*.2,0,1-.5*sat(z)],'dr'+i);continue}
   put('s_door',onShip(T[0],q),w,1,[1+(e?.flash||0)*1.4,.3+i*.2+(s>0?0:.1),(op>.02&&op<.5?3.2*(Math.sin(time*40)>0?1:.2):op>.5?1.5:.25)*(al&&!die?1:0),al?0:.8*Math.exp(-z*.4)],'dq'+i+s)}}
 // 折れ口: 折れ始めると割れ目から火花が漏れ、ちぎれると両方の断面が赤く焼けて、火と火花を吐きながら離れる
 if(die>1.4&&dt>0)for(const h of[0,1]){const t=T[h],br=die>2.35,c=onShip(t,[-14,-9,0]),N=mul(t[1],h?-1:1),o=st['cv'+h],v=o&&D?mul(sub(c,o),1/D):vf,k=br?lerp(.85,.16,sat((die-2.35)/1.5)):.45*sat((die-1.4)/.5),pt=()=>onShip(t,[-14+(h?-1:1)*2,-9+S_()*(br?25:34),S_()*(br?34:44)]);st['cv'+h]=c;
  for(let i=0;i<(br?4:2);i++)fx.p(8,pt(),v,.03,(7+R_()*9)*(.5+.5*k),0,HOT,(3+4*R_())*k);if(R_()<.8*k)fx.p(8,pt(),add(mad(v,N,br?26+40*R_():10),mul(sph(),9)),.30+.3*R_(),(5+6*R_())*k,.6,HOT,3*k);if(R_()<.5*k)fx.p(1,pt(),add(mad(v,N,12),mul(sph(),6)),1.1+R_()*.6,9+R_()*7,4,[.05,.045,.045],.55);
  if(R_()<(br?.55*k+.1:.5))fx.sparks(pt(),br?5:4,norm(add(N,mul(sph(),br?.6:1.2))),br?95:60,GOLD,60);if(br)fx.p(8,c,v,.022,30*k,0,[1,.30,.07],2.2*k);fx.light(mad(c,N,14),mul([9500,3900,1200],k),130,.02)}
 // 縁の光: 恒星は船の奥にあって手前の側面が暗く沈むので、船の上と奥から青い光を当てて、甲板と砲塔の縁を拾う
 if(dt>0){const aw=norm(sub(T[0][0],f.p)),k=die?sat(1-die/4)*.7+.3:1;for(const h of[0,1])fx.light(add(onShip(T[h],[h?130:-150,95,0]),mul(aw,75)),mul([15000,21000,30000],k),330,.02)}
 // 塔の先の灯: 細い光で自機をなめる。撃つ前は自機に合わせて止まる
 if(X&&dt>0&&!die&&X.T>2&&!wk){const a=onShip(T[0],[-173,88,0]),nt=Math.min(...NT),g=add(f.p,mul([Math.sin(time*.9),.6*Math.sin(time*1.37),0],nt<1.5||chg?3:26)),p=st.sl=st.sl?add(add(st.sl,mul(vf,D)),mul(sub(g,add(st.sl,mul(vf,D))),1-Math.exp(-3.2*D))):g,d=norm(sub(p,a)),Ln=dist_(p,a)*.86,al=.16*sat((X.T-2)/.6)*(F.st==='burn'?0:1);fx.p(8,a,vf,.022,7,0,[1,.90,.70],16);fx.strip([a,mad(a,d,Ln*.12),mad(a,d,Ln*.45),mad(a,d,Ln)],j=>[1.0,2.0,4.6,8.5][j],[1,.86,.62],j=>[1.6,.9,.35,0][j]*al,21,.15)}
 B.put('flagship',B.pose('flagship',T[0][0],Q[0],1,loc),1,all,bs,'旗艦');
 // 光を吸う: フレアの間、恒星の側から金の粒が継ぎ目の輪と砲座へ流れ込む
 if(dt>0&&st.dk>.5)for(let i=0;i<3;i++){const q=[[-14,10,30],[-14,-30,28],...TURP][R_()*8|0],p=onShip(T[q[0]>-10?1:0],q),d=norm(sph());fx.p(0,mad(p,d,42),add(vf,mul(d,-100)),.40,.17,0,GOLD,26*st.dk)}
 // 主砲の溜め: 砲口へ粒が集まる
 if(dt>0&&st.ch>.05&&X&&!bm){const p=onShip(T[1],[GUNP[0]+6,GUNP[1],0]);fx.p(8,p,vf,.022,10+26*st.ch,0,HOT,3+10*st.ch);for(let i=0;i<3;i++){const d=norm(sph());fx.p(0,mad(p,d,46),add(vf,mul(d,-120)),.36,.18,0,GOLD,30*st.ch)}}}
// 壊れてからの秒 → [火の大きさ, 勢い]。初めは吹き上がり、2秒でくすぶる
const ebb=(z,a)=>{const k=ez((z-.7)/1.3);return[lerp(a,.34,k),lerp(1,.38,k)]};
const burn=(fx,p,f,dt,z,h=1)=>{if(!(dt>0))return;const v=mul(f.f,(f.vs||0)*.82);if(R_()<.32*h)fx.p(1,add(p,mul(sph(),3*z)),add(v,[S_()*8,10+R_()*8,S_()*8]),.8+R_()*.4,(3+R_()*4)*z,4,[.055,.05,.05],.6);if(R_()<.8)fx.p(8,add(p,mul(sph(),3.5*z)),v,.10,(7+R_()*7)*z,0,HOT,(2.2+R_()*2.4)*(.5+.5*h));if(R_()<.25*h*h)fx.sparks(p,3,norm([S_(),1,S_()]),46,HOT,42)};
