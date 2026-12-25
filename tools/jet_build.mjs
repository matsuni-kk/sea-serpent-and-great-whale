// 機体「二枚刃」とミサイルを作り assets/jet_mesh.bin へ書き出す。 実行: node tools/jet_build.mjs
// 座標: x右 y上 -z前。右半分だけ作り、左は読み込み時に鏡像で足す(動く部品は描画時に反転)
import{writeFileSync,mkdirSync,readFileSync}from'node:fs';import{gzipSync}from'node:zlib';
import{add,sub,mul,mad,dot,cross,norm,len,lerp,mix3,clamp,smooth,qaxis,qrot}from'../src/math.js';
import{JM,MAT,tab,lin,BVH,bakeAO,tris,pack}from'./jetkit.mjs';
const M_=MAT,T0=Date.now(),fine=new JM(),RIG={},PARTS={};function PART(n,M,o={}){PARTS[n]={M,o}}
const uniq=a=>[...new Set(a.map(x=>+x.toFixed(4)))].sort((x,y)=>x-y);
const stations=(br,mx)=>{const o=[];br=uniq(br);for(let k=0;k<br.length-1;k++){const n=Math.max(1,Math.ceil((br[k+1]-br[k])/mx));for(let i=0;i<n;i++)o.push(lerp(br[k],br[k+1],i/n))}o.push(br.at(-1));return o};
const seg=(br,z)=>{let k=0;while(k<br.length-1&&z>=br[k+1]-1e-4)k++;return k};
// 断面の角の列から、面取りつきの列を作る
function section(Cf,ch,sub_,bul,k0=0,k1){k1??=ch.length-1;const D=[],tag=[];for(let k=k0;k<=k1;k++){if(k>k0&&ch[k]>0){D.push([k,-1]);tag.push('e'+k)}else if(k>k0){}
  if(k<k1){D.push([k,0,0]);for(let q=0;q<sub_[k];q++){tag.push('s'+k);if(q<sub_[k]-1)D.push([k,0,(q+1)/sub_[k]])}}else{D.push([k,-2])}}
 // 列の数と札の数を合わせる: D[i]〜D[i+1] が tag[i]
 const cor=(C,k)=>C[k],L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const P=(i,z)=>{const C=Cf(z),d=D[i],k=d[0];const mv=(a,b,c)=>{const l=L(a,b)||1e-6,t=Math.min(c,l*.3)/l;return[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]};if(d[1]===-2)return[...cor(C,k),z];if(d[1]===-1)return[...mv(C[k],C[k-1],ch[k]),z];const A=ch[k]>0&&k>k0?mv(C[k],C[k+1],ch[k]):C[k],B=ch[k+1]>0&&k+1<k1?mv(C[k+1],C[k],ch[k+1]):C[k+1];const t=d[2],l=L(A,B),b=(bul?bul(z,k):0)*l*4*t*(1-t),nx=(B[1]-A[1])/(l||1),ny=-(B[0]-A[0])/(l||1);return[lerp(A[0],B[0],t)-nx*b,lerp(A[1],B[1],t)-ny*b,z]};
 return{n:D.length,tag,P}}
const outOf=(cx,cy)=>p=>[p[0]-cx,p[1]-cy,0];
// ==== 中央胴体 ====
const body=new JM();body.fine=fine;
const FT=[//  z    yt   r    xs   ys    w    yc    xb   yl    kw   yb
 [-8.45,-.03,.006,.012,-.04,.018,-.05,.012,-.06,.004,-.07],[-7.6,.075,.02,.11,.02,.18,-.045,.11,-.12,.03,-.155],[-6.6,.20,.035,.22,.11,.32,-.03,.21,-.21,.06,-.265],[-5.5,.36,.05,.32,.23,.45,-.01,.31,-.29,.10,-.36],[-4.7,.66,.075,.37,.32,.52,.01,.36,-.33,.12,-.41],[-3.9,.89,.095,.385,.40,.565,.03,.39,-.36,.14,-.45],[-3.1,.98,.095,.37,.47,.585,.05,.40,-.37,.16,-.47],[-2.2,.97,.08,.35,.54,.575,.06,.40,-.37,.17,-.47],[-.6,.91,.06,.33,.55,.54,.06,.38,-.35,.17,-.45],[1.6,.82,.05,.30,.50,.49,.06,.34,-.32,.16,-.41],[4.0,.64,.04,.25,.40,.40,.05,.28,-.26,.13,-.33],[5.9,.42,.025,.17,.27,.27,.04,.19,-.17,.08,-.21],[7.0,.22,.012,.08,.15,.12,.04,.08,-.06,.03,-.08],[7.72,.085,.004,.012,.07,.016,.045,.012,.02,.004,.01]];
const fC=z=>{const[yt,r,xs,ys,w,yc,xb,yl,kw,yb]=tab(FT,z),e=Math.min(.03,w*.12);return[[0,yt],[r,yt],[xs,ys],[w,yc+e],[w,yc-e],[xb,yl],[kw,yb],[0,yb]]};
const fS=section(fC,[0,.012,.028,.010,.010,.028,.014,0],[1,5,3,1,3,2,1],(z,k)=>k===1?lerp(.035,.075,smooth(-5.6,-4,z)*(1-smooth(-2.4,-1,z))):k===2||k===4?.02:0);
{const TB=[-8.45,-7.9,-7.3,-5.62,-5.28,-4.30,-4.18,-2.42,-2.24,-1.5,-.8,1.5,3.35,4.9,5.8,6.8,7.72],SB=[-8.45,-7.9,-5.6,-2.2,1.5,5.1,7.72],LB=[-8.45,-7.9,-5.4,-1.2,3.0,7.72];
 const Z=stations([...TB,...SB,...LB],.24),sk=z=>z<-7.5?0:z<-2?.85:z<6?.55:0;const X=i=>z=>Math.abs(fS.P(i,z)[0]);
 const P=Z.map(z=>[...Array(fS.n)].map((_,i)=>fS.P(i,z+sk(z)*X(i)(z)*(z>7.6?0:1))));
 const reg=(j,i)=>{const t=fS.tag[i],z=(Z[j]+Z[j+1])/2,tb=seg(TB,z),sb=seg(SB,z),lb=seg(LB,z);
  if(z<-7.9)return{k:'nose'+(t[0]==='e'?'':''),m:M_.edge,g:.004,c:.004,d:.01,bolt:0};
  if(t==='s1'&&tb===11)return null; // 制動板の格納庫
  if(tb===4||tb===6){if(t==='s0'||t==='s1'||t==='e1')return{k:'gl'+tb,m:M_.glass,e:M_.edge,g:.004,c:.012,h:.006,d:.02}} // 風防
  if(t==='e1')return{k:'e1'+tb,m:M_.edge,g:.003,c:0,d:.012,h:.004};
  if(t==='s0')return{k:'r'+tb,m:tb>=12?M_.edge:M_.paint2,g:.003,c:0,d:.012,h:.006,bolt:0};
  if(t==='s1'){if(tb===3||tb===5||tb===7)return{k:'fr'+tb,m:M_.edge,h:.022,g:.005,c:.014};return{k:'t'+(tb===8||tb===9?8:tb>=13?13:tb),h:tb===10?.014:tb===8||tb===9?.004:0,m:tb===8||tb===9?M_.carbon:0}}
  if(t==='e2')return{k:'e2'+sb,m:M_.edge,g:.004,c:0,d:.012};
  if(t==='s2')return{k:'s'+sb,h:sb===3?.012:0,m:0};
  if(t==='e3'||t==='s3'||t==='e4')return{k:'c'+(sb>>1),m:M_.edge,g:.004,c:0,d:.01};
  if(t==='s4')return{k:'l'+lb,h:[.012,0][lb%2],m:lb%3===2?M_.carbon:0};if(t==='e5')return{k:'e5',m:M_.edge,g:.004,c:0,d:.01};if(t==='s5')return{k:'b'+lb,h:[0,.014][lb%2],m:M_.paint2};return{k:'k'+lb,m:M_.edge,g:.004,c:0,d:.012}};
 body.sheet(P,reg,outOf(0,.05));
 // 制動板: 胴体上面の左右1枚ずつ。前縁を軸に起きる
 const js=[];Z.forEach((z,j)=>{if(z>=1.5-1e-4&&z<=3.35+1e-4)js.push(j)});const is=[];fS.tag.forEach((t,i)=>{if(t==='s1')is.push(i)});is.push(is.at(-1)+1);const Q=js.map(j=>is.map(i=>P[j][i]));tray(body,Q,.13,M_.louv);
 for(let r=1;r<7;r++){const a=Q[Math.round(r*(Q.length-1)/7)],n=[.8,.6,0];body.pipe(a.map(p=>mad(p,n,-.105)),.014,M_.hw,5)}
 const o=mix3(Q[0][0],Q[0].at(-1),.5),ax=norm(sub(Q[0].at(-1),Q[0][0])),nn=norm(cross(ax,sub(Q.at(-1)[2],Q[0][2])));RIG.brk={o:mad(o,nn[1]<0?mul(nn,-1):nn,-.02),ax};const bk=new JM();bk.fine=fine2('brk',RIG.brk.o);leaf(bk,Q.map(R=>R.map(p=>sub(p,RIG.brk.o))),.035,{m:0,h:.012},.012);
 {const a=sub(mix3(Q[Math.round(Q.length*.62)][0],Q[Math.round(Q.length*.62)].at(-1),.5),RIG.brk.o),nd=nn[1]<0?mul(nn,-1):nn,b=mad(mix3(Q[Math.round(Q.length*.30)][0],Q[Math.round(Q.length*.30)].at(-1),.5),nd,-.115);RIG.brkArm={on:mad(a,nd,-.045),base:b};bk.cb(RIG.brkArm.on,[.03,.03,.05],M_.hw,.006);body.lathe(mad(b,ax,-.06),ax,[[0,0],[0,.035],[.12,.035],[.12,0]],M_.hw,10)}
 PART('brk',bk);
 // 機首の計測管・下面の光学窓・背の灯
 body.lathe([0,-.05,-8.75],[0,0,1],[[0,0],[.01,.006],[.16,.009],[.18,.016],[.32,.019]],M_.hw,8);
 body.cb([0,-.245,-6.35],[.075,.05,.20],M_.sens,.03,v=>v,M_.edge);
 body.lathe([0,.955,-1.6],[0,1,.12],[[0,.03],[.05,.026],[.06,.015],[.06,0]],M_.hw,8);}
function fine2(n,o){const f=new JM();(fine2.L||=[]).push([n,o,f]);return f}
// 面の一部を沈めて箱状のくぼみにする
function tray(M,Q,d,m,mw){const J=Q.length,I=Q[0].length,nAt=(j,i)=>{const a=Q[Math.min(J-1,j+1)][i],b=Q[Math.max(0,j-1)][i],c=Q[j][Math.min(I-1,i+1)],e=Q[j][Math.max(0,i-1)];let n=norm(cross(sub(a,b),sub(c,e)));return n[1]<0?mul(n,-1):n};const S=Q.map((R,j)=>R.map((p,i)=>mad(p,nAt(j,i),-d)));for(let j=0;j<J-1;j++)for(let i=0;i<I-1;i++)M.poly([S[j][i],S[j][i+1],S[j+1][i+1],S[j+1][i]],m,{d:nAt(j,i),par:.5});const c=mix3(Q[0][0],Q[J-1][I-1],.5);const w=(a,b,x,y)=>M.poly([a,b,y,x],mw??M_.cav,{d:sub(c,a)});for(let j=0;j<J-1;j++)for(const i of[0,I-1])w(Q[j][i],Q[j+1][i],S[j][i],S[j+1][i]);for(let i=0;i<I-1;i++)for(const j of[0,J-1])w(Q[j][i],Q[j][i+1],S[j][i],S[j][i+1]);return S}
// 面の一部を厚みのある1枚の板にする(縁は面取り、裏は肋つき)
function leaf(M,Q,t,r,gap=.012){const J=Q.length,I=Q[0].length;const nAt=(j,i)=>{const a=Q[Math.min(J-1,j+1)][i],b=Q[Math.max(0,j-1)][i],c=Q[j][Math.min(I-1,i+1)],e=Q[j][Math.max(0,i-1)];let n=norm(cross(sub(a,b),sub(c,e)));return n[1]<0?mul(n,-1):n};
 const c=mix3(Q[0][0],Q[J-1][I-1],.5),inn=(p,j,i,g)=>{let v=[0,0,0];if(j===0)v=add(v,norm(sub(Q[1][i],Q[0][i])));if(j===J-1)v=add(v,norm(sub(Q[J-2][i],Q[J-1][i])));if(i===0)v=add(v,norm(sub(Q[j][1],Q[j][0])));if(i===I-1)v=add(v,norm(sub(Q[j][I-2],Q[j][I-1])));return mad(p,v,g)};
 const h=r.h||0,ch=.012,A=[],B=[],C=[];for(let j=0;j<J;j++){A.push([]);B.push([]);C.push([]);for(let i=0;i<I;i++){const n=nAt(j,i),p=Q[j][i];A[j].push(mad(inn(p,j,i,gap+ch),n,h));B[j].push(mad(inn(p,j,i,gap),n,h-ch));C[j].push(mad(inn(p,j,i,gap),n,h-t))}}
 for(let j=0;j<J-1;j++)for(let i=0;i<I-1;i++){const n=nAt(j,i);M.poly([A[j][i],A[j][i+1],A[j+1][i+1],A[j+1][i]],r.m||0,{d:n});M.poly([C[j][i],C[j][i+1],C[j+1][i+1],C[j+1][i]],M_.carbon,{d:mul(n,-1)})}
 const rim=(j,i,a,b)=>{const n=nAt(j,i),o=sub(mix3(Q[j][i],Q[a][b],.5),c);M.poly([A[j][i],A[a][b],B[a][b],B[j][i]],M_.edge,{soft:true,d:add(n,mul(norm(o),.4))});M.poly([B[j][i],B[a][b],C[a][b],C[j][i]],M_.edge,{d:o})};for(let j=0;j<J-1;j++){rim(j,0,j+1,0);rim(j,I-1,j+1,I-1)}for(let i=0;i<I-1;i++){rim(0,i,0,i+1);rim(J-1,i,J-1,i+1)}
 for(let k=1;k<4;k++){const j=Math.round(k*(J-1)/4);M.pipe(C[j].slice(0),.012,M_.hw,4)}}
// ==== ナセル(右) ====
const NT=[//  z    H            A            A2           B            C            D             E             F
 [-6.35,1.355,.10,1.36,.106,1.362,.106,1.368,.10,1.37,.094,1.368,.09,1.362,.088,1.357,.09],
 [-4.6,1.12,.175,1.255,.29,1.305,.29,1.58,.165,1.64,.09,1.6,-.2,1.35,-.25,1.12,-.2],
 [-2.8,.94,.30,1.10,.475,1.19,.475,1.80,.27,1.93,.07,1.80,-.62,1.36,-.71,.96,-.62],
 [-.8,.83,.36,1.05,.64,1.17,.64,1.86,.38,2.01,.08,1.80,-.66,1.34,-.80,.86,-.66],
 [1.2,.76,.38,1.02,.72,1.15,.72,1.84,.44,2.02,.08,1.80,-.67,1.32,-.83,.80,-.67],
 [3.6,.70,.36,1.02,.73,1.17,.73,1.80,.45,1.98,.05,1.78,-.68,1.31,-.86,.76,-.68],
 [5.0,.62,.30,1.00,.68,1.26,.70,1.78,.42,1.99,.0,1.80,-.64,1.30,-.89,.72,-.62],
 [5.95,.52,.18,.96,.64,1.38,.695,1.80,.51,2.075,-.02,1.86,-.66,1.28,-.90,.70,-.66]];
const nC=z=>{const v=tab(NT,z),o=[];for(let k=0;k<8;k++)o.push([v[k*2],v[k*2+1]]);o.push(o[0]);return o};
const nb=(z,k)=>lerp(k===2?.03:.015,.085,smooth(4.6,5.95,z)),nch=[0,.02,.02,.03,.02,.03,.03,.02,0];
const uS=section(nC,nch,[2,1,5,3],nb,0,4),lS=section(nC,nch,[2,1,5,3,5,3,3,4],nb,4,8);
const ZE=5.95,LOUV=[2.35,4.15],VENT=[-1.15,-.15];
{const TB=[-6.35,-5.2,-3.7,-2.15,VENT[0],VENT[1],.75,LOUV[0],LOUV[1],5.05,5.6,ZE],SB=[-6.35,-2.6,.75,4.9,ZE],Z=stations([...TB,...SB],.24);
 const sk=z=>z<-6?0:z<-2?.5:z<4?.45:z<5.5?.2:0;const P=Z.map(z=>[...Array(uS.n)].map((_,i)=>{const p=uS.P(i,z),k=Math.abs(p[0]-1.12);return uS.P(i,Math.min(ZE,z+sk(z)*k))}));
 const reg=(j,i)=>{const t=uS.tag[i],z=(Z[j]+Z[j+1])/2,tb=seg(TB,z),sb=seg(SB,z);
  if(z<-5.2&&t[0]==='s')return{k:'p'+(t),m:M_.edge,g:.004,c:.004,d:.01,bolt:0};
  if(t==='s2'&&(tb===7||tb===4))return null;
  if(t==='s1')return{k:'n1'+tb,m:M_.edge,g:.003,c:0,d:.01,h:.004,bolt:0};if(t[0]==='e')return{k:t+(t==='e3'?tb:sb),m:M_.edge,g:.004,c:0,d:.012,h:t==='e3'?.006:0};
  if(t==='s2')return{k:'n2'+tb,h:tb===5||tb===9?.026:[.0,.014][tb%2],m:tb===9?M_.paint2:tb===6?M_.carbon:0};
  if(t==='s0')return{k:'n0'+sb,h:0,m:0};return{k:'n3'+sb,h:sb===1?.012:0,m:0}};
 body.sheet(P,reg,outOf(1.36,-.05));
 const sub_=(a,b)=>{const js=[];Z.forEach((z,j)=>{if(z>=a-1e-4&&z<=b+1e-4)js.push(j)});const is=[];uS.tag.forEach((t,i)=>{if(t==='s2')is.push(i)});is.push(is.at(-1)+1);return js.map(j=>is.map(i=>P[j][i]))};
 // 冷却の溝: 沈めた受け皿の上に羽板
 {const Q=sub_(...LOUV),S=tray(body,Q,.11,M_.louv),nS=9,A=k=>{const f=(k+.5)/nS*(Q.length-1),j=Math.floor(f),t=f-j,g=R=>mix3(Q[j][R],Q[Math.min(Q.length-1,j+1)][R],t);return[g(0),g(Q[0].length-1)]};const n0=norm([.38,.92,0]);for(let k=0;k<nS;k++){const[a,b]=A(k),ax=norm(sub(b,a)),fw=norm(cross(n0,ax)),L=len(sub(b,a)),aft=fw[2]>0?fw:mul(fw,-1);const u=norm(add(mul(aft,.82),mul(n0,.57))),w=norm(cross(ax,u));body.slab([[.012,-.095],[L-.012,-.095],[L-.012,.085],[.012,.085]],.016,k%1?0:M_.paint,.004,(x,y,z)=>add(mad(mad(a,ax,x),n0,-.030),add(mul(u,y),mul(w,z))),M_.edge)}}
 // 補助吸気の小窓(低速で開く)。くぼみ・整流格子・3枚の羽
 {const Q=sub_(...VENT);tray(body,Q,.10,M_.cav);const J=Q.length-1,I=Q[0].length-1,g=(u,v)=>{const a=v*J,j=Math.min(J-1,Math.floor(a)),b=u*I,i=Math.min(I-1,Math.floor(b));return mix3(mix3(Q[j][i],Q[j][i+1],b-i),mix3(Q[j+1][i],Q[j+1][i+1],b-i),a-j)};const n0=norm([.36,.93,0]);RIG.vent=[];const vm=new JM();for(let k=0;k<3;k++){const u0=k/3+.012,u1=(k+1)/3-.012,a=g(u0,.03),b=g(u1,.03),c=g(u1,.97),d=g(u0,.97);const o=mix3(a,b,.5);RIG.vent.push({o:mad(o,n0,-.012),ax:norm(sub(b,a))});if(k===1){const f=[a,b,c,d].map(p=>sub(p,RIG.vent[1].o));const x=norm(sub(f[1],f[0])),N=norm(cross(x,sub(f[2],f[1])))[1]<0?mul(norm(cross(x,sub(f[2],f[1]))),-1):norm(cross(x,sub(f[2],f[1]))),y=norm(cross(N,x));const pl=f.map(p=>[dot(p,x),dot(p,y)]),h=dot(f[0],N);vm.slab(pl,.022,0,.006,(u,v,w)=>add(add(mul(x,u),mul(y,v)),mul(N,h+w-.002)),M_.edge)}body.pipe([mad(d,n0,-.06),mad(c,n0,-.06)],.01,M_.hw,4)}for(let r=1;r<5;r++)body.pipe([mad(g(.02,r/5),n0,-.075),mad(g(.98,r/5),n0,-.075)],.008,M_.hw,4);PART('vent',vm)}
 // 上唇の下面(圧縮面)と吸気口
 const jm=Z.findIndex(z=>z>=-2.6-1e-4),last=uS.n-1;{const R=[];for(let j=0;j<=jm;j++){const a=P[j][0],b=P[j][last];R.push([...Array(6)].map((_,i)=>{const t=i/5,p=mix3(a,b,t);p[1]-=.10*Math.sin(Math.PI*t)*smooth(-6.35,-4,p[2]);return p}))}body.sheet(R,(j)=>({k:'rp'+(Z[j]<-4.4?0:1),m:Z[j]<-4.4?M_.paint2:M_.carbon,g:.004,c:.004,d:.01}),()=>[0,-1,0])}
 // 下の外板。口は後ろ下がりに切る
 const LB=[-2.8,-1.2,1.4,4.3,ZE],LZ=stations([...LB,...SB.filter(z=>z>-2.8)],.24),rake=(z,y)=>clamp((.075-y)/.70,0,1.12)*1.55*smooth(.9,-2.8,z);
 const LP=LZ.map(z=>[...Array(lS.n)].map((_,i)=>{const p=lS.P(i,z);if(p[1]>.07&&i>lS.n/2){/* 内側の上角は上唇の内縁へ合わせる */}return lS.P(i,Math.min(ZE,z+rake(z,p[1])+(z>-2.6&&z<5.5?.35*Math.abs(p[0]-1.3)*smooth(.2,-.5,p[1]):0)))}));
 body.sheet(LP,(j,i)=>{const t=lS.tag[i],z=(LZ[j]+LZ[j+1])/2,lb=seg(LB,z);if(t[0]==='e')return{k:t+(lb>>1),m:M_.edge,g:.004,c:0,d:.012};return{k:t+lb,h:[.013,0,.02][(lb+(+t[1]))%3],m:lb===0?M_.paint2:lb===4&&t==='s5'?M_.carbon:0}},outOf(1.36,-.2));
 // 口の縁と内側の通路
 const rim=[...P[jm].slice().reverse().slice(0,1),...LP[0]];const cen=[1.40,-.24,-1.9],lip=LP[0],in1=lip.map(p=>{const d=sub(p,cen);return[p[0]-d[0]*.075,p[1]-d[1]*.075,p[2]+.05]});for(let i=0;i<lip.length-1;i++)body.poly([lip[i],lip[i+1],in1[i+1],in1[i]],M_.edge,{d:[0,0,-1]});
 const duct=[in1];for(let k=1;k<=7;k++){const t=k/7;duct.push(in1.map((p,i)=>{const a=Math.atan2(p[1]+.24,p[0]-1.40),r=.47,q=[1.34+Math.cos(a)*r,-.12+Math.sin(a)*r,.9];return[lerp(p[0],q[0],smooth(0,1,t)),lerp(p[1],q[1],smooth(0,1,t)),lerp(p[2],q[2],t)]}))}
 for(let k=0;k<7;k++)for(let i=0;i<lip.length-1;i++)body.poly([duct[k][i],duct[k][i+1],duct[k+1][i+1],duct[k+1][i]],k<2?M_.paint2:M_.cav,{d:sub([1.38,-.18,duct[k][i][2]],duct[k][i])});
 {const Uc=P[jm][0],Ub=P[jm][last];/* 上面: 圧縮面の後ろへ続く天井 */const a=[...Array(6)].map((_,i)=>{const t=i/5,p=mix3(Uc,Ub,t);p[1]-=.10*Math.sin(Math.PI*t);return p}),b=a.map((p,i)=>[lerp(.98,1.74,i/5),.27,.9]);for(let i=0;i<5;i++)body.poly([a[i],a[i+1],b[i+1],b[i]],M_.paint2,{d:[0,-1,0]})}
 for(const y of[-.18,-.40]){body.slab([[.95+.03,-1.55-(y+.4)*2.0],[1.80,-1.55-(y+.4)*2.0],[1.72,.5],[1.0,.5]],.022,M_.carbon,.007,(x,z,w)=>[x,y+w,z],M_.edge)}
 body.lathe([1.34,-.12,.55],[0,0,1],[[-.28,0],[-.2,.06],[0,.13],[.05,.14]],M_.hw,14);for(let k=0;k<22;k++){const a=k/22*6.2832,x=[Math.cos(a),Math.sin(a),0],y=[-Math.sin(a),Math.cos(a),0];body.poly([[.12,-.03,0],[.47,-.05,.03],[.47,.05,.14],[.12,.03,.10]].map(q=>add([1.34,-.12,.55],add(add(mul(x,q[0]),mul(y,q[1])),[0,0,q[2]]))),M_.burnt,{d:[0,0,-1]})}
 body.lathe([1.34,-.12,.75],[0,0,-1],[[0,.5],[0,0]],M_.cav,16);
 // 胴体とのすき間: 梁・配管・光る溝
 {const z0=-1.3,z1=5.05;body.cb([.62,-.36,(z0+z1)/2],[.26,.07,(z1-z0)/2],M_.paint2,.02,v=>v,M_.edge);for(let z=z0+.35;z<z1-.2;z+=1.15)body.cb([.62,-.272,z],[.17,.022,.035],M_.hw,.008);for(const[a,b]of[[2.35,3.05],[3.45,4.05],[4.40,4.80]]){body.cb([.62,-.284,(a+b)/2],[.007,.008,(b-a)/2],M_.glow,.002);for(const e of[-1,1])body.cb([.62+e*.026,-.262,(a+b)/2],[.008,.034,(b-a)/2+.03],M_.edge,.003)}for(const[x,r]of[[.545,.022],[.70,.016]])body.pipe([[x,-.262,z0+.1],[x,-.262,z1-.1]],r,M_.hw,7);body.cb([.60,-.05,-1.05],[.22,.24,.10],M_.paint2,.03,v=>v,M_.edge)}
 // 刃の軸受。胴側の軸筒と、軸に沿う光の溝
 RIG.blade={o:[1.90,.505,0]};{const[x,y]=RIG.blade.o;const zs=[[.95,1.30],[2.0,2.30],[3.05,3.35],[4.05,4.35]];for(const[a,b]of zs){body.lathe([x,y,a],[0,0,1],[[0,0],[0,.05],[.012,.062],[b-a-.012,.062],[b-a,.05],[b-a,0]],M_.hw,14);body.cb([x-.07,y-.055,(a+b)/2],[.075,.05,(b-a)/2-.02],M_.edge,.012,v=>{const q=qrot(qaxis([0,0,1],-.35),v);return q})}
  
  RIG.arm=[1.64,3.70].map(z=>({base:[1.985,.10,z],on:[.42,-.055,z]}));for(const a of RIG.arm){body.lathe([a.base[0],a.base[1],a.base[2]-.06],[0,0,1],[[0,0],[0,.045],[.12,.045],[.12,0]],M_.hw,10);body.cb([a.base[0]-.02,a.base[1]-.03,a.base[2]],[.06,.05,.085],M_.edge,.014)}}
 // 腹びれ
 {const o=[1.74,-.64,0],d=norm([.62,-.78,0]),n=norm([.78,.62,0]);body.slab([[0,3.2],[.46,4.75],[.46,5.35],[0,5.55]],.05,M_.carbon,.02,(u,z,w)=>add(add(o,mul(d,u)),add(mul(n,w),[0,0,z])),M_.edge)}
 // 噴射口の付け根: 焼けた輪・締結・冷却孔
 const c=[1.28,-.10,0];body.lathe([...c.slice(0,2),5.9],[0,0,1],[[0,.80],[.02,.818],[.10,.818],[.115,.80],[.16,.80],[.175,.812],[.36,.795],[.385,.775],[.385,.70]],[M_.edge,M_.edge,M_.cav,M_.cav,M_.edge,M_.burnt,M_.burnt,M_.edge],48,{par:[.1,.1,.1,.1,.1,.15,.3,.4,.5]});for(let k=0;k<24;k++){const a=k/24*6.2832,x=[Math.cos(a),Math.sin(a),0];body.bolt(add([c[0],c[1],6.02],mul(x,.80)),x,.014,M_.hw,.012)}}
RIG.noz=[1.28,-.10,6.36];
// ==== 翼の共通形 ====
const SH=[[0,.06],[.02,.30],[.06,.52],[.16,.82],[.32,1],[.60,.94],[.80,.60],[1,.10]];
function foil(T,x,c,s){const a=lin(T.le,x),b=lin(T.te,x),C=b-a,q=typeof c==='string'?eval_(c,C):c,t=Math.max(lin(T.t,x)*lin(SH,q),.008);return[x,lin(T.y,x)+s*t/2,lerp(a,b,q)]}
const eval_=(c,C)=>c[0]==='L'?Math.min(.12,+c.slice(1)/C):1-Math.min(.12,+c.slice(1)/C);
function wing(M,T,X,Cc,reg,o={}){const P={};for(const s of[1,-1]){P[s]=X.map(x=>Cc.map(c=>foil(T,x,c,s)));M.sheet(P[s],(j,i)=>reg(j,i,s),()=>[0,s,0])}
 for(let j=0;j<X.length-1;j++){for(const i of[0,Cc.length-1])if(reg(j,Math.min(i,Cc.length-2),1))M.poly([P[1][j][i],P[1][j+1][i],P[-1][j+1][i],P[-1][j][i]],M_.edge,{soft:i===0,d:[0,0,i?1:-1]})}for(const j of o.caps||[X.length-1])for(let i=0;i<Cc.length-1;i++)M.poly([P[1][j][i],P[1][j][i+1],P[-1][j][i+1],P[-1][j][i]],M_.edge,{d:[j?1:-1,0,0]});return P}
// 下翼
const WT={le:[[1.55,-3.1],[2.0,-2.55],[2.75,-.75],[6.05,3.85],[6.5,5.05]],te:[[1.55,5.7],[2.4,5.62],[3.3,5.10],[4.6,5.02],[5.5,5.50],[6.5,6.95]],t:[[1.55,.36],[2.0,.33],[3.3,.24],[5.4,.105],[6.5,.02]],y:[[1.55,.03],[2.4,-.02],[4.4,-.24],[5.5,-.44],[6.5,-.80]]};
const HX=[2.45,5.15],HC=.80;
{const X=uniq([1.6,1.9,2.2,HX[0],2.75,3.05,3.3,3.6,3.95,4.3,4.6,4.9,HX[1],5.4,5.65,5.9,6.15,6.35,6.5]),Cc=[0,'L.05',.13,.24,.36,.48,.58,.69,HC,.90,'T.03',1],XB=[1.6,3.3,5.4,6.6],CB=[0,1,5,8,10,11];
 const reg=(j,i,s)=>{const x=(X[j]+X[j+1])/2,xb=seg(XB,x),cb=seg(CB,i+.01);if(i>=8&&x>HX[0]&&x<HX[1])return null;if(i===0)return{k:'LE'+(xb>>1),m:M_.edge,g:.004,c:0,d:.012,h:.002};if(i===10)return{k:'TE'+xb,m:M_.edge,g:.003,c:0,d:.006};
  if(s>0&&i===7&&x>2.2&&x<5.4)return{k:'gs',m:0,h:0,g:.012,c:.005,d:.02,bolt:0};
  return{k:'w'+xb+cb,h:(xb===1&&cb===1)||(xb===0&&cb===2)?.012:0,m:xb>=2?M_.carbon:0}};
 const P=wing(body,WT,X,Cc,reg,{caps:[X.length-1]});
 // 舵の受け側をふさぐ
 const ja=X.indexOf(HX[0]),jb=X.indexOf(HX[1]);for(let j=ja;j<jb;j++)body.poly([P[1][j][8],P[1][j+1][8],P[-1][j+1][8],P[-1][j][8]],M_.cav,{d:[0,0,1]});for(const j of[ja,jb])for(let i=8;i<11;i++)body.poly([P[1][j][i],P[1][j][i+1],P[-1][j][i+1],P[-1][j][i]],M_.edge,{d:[j===ja?1:-1,0,0]});
 // 舵(前縁を丸めた別部品)
 const e=new JM(),mid=x=>{const p=foil(WT,x,HC,1),q=foil(WT,x,HC,-1);return mix3(p,q,.5)},o=mid(HX[0]),b=mid(HX[1]);RIG.elev={o,ax:norm(sub(b,o))};e.fine=fine2('elev',o);const g=.014,EX=uniq([HX[0]+g,2.9,3.3,3.7,4.1,4.55,4.9,HX[1]-g]),EC=[HC+.012,.86,.92,'T.03',1],Tm={...WT};const EP=wing(e,Tm,EX,EC,(j,i,s)=>i===3?{k:'t',m:M_.edge,g:.003,c:0,d:.006}:{k:'e'+(EX[j]<3.6?0:1),m:M_.carbon,h:0,g:.006,c:.005,d:.012},{caps:[0,EX.length-1]});
 e.F.forEach(f=>f.p=f.p.map(p=>sub(p,o)));if(e.fine)e.fine.F.forEach(f=>f.p=f.p.map(p=>sub(p,o)));for(let j=0;j<EX.length-1;j++){const h=x=>{const u=foil(WT,x,HC+.012,1),d=foil(WT,x,HC+.012,-1);return[sub(mix3(u,d,.5),o),len(sub(u,d))/2]};const[a,ra]=h(EX[j]),[c,rc]=h(EX[j+1]);for(let k=0;k<5;k++){const f=(p,r,t)=>add(p,[0,Math.cos(t*Math.PI)*r,-Math.sin(t*Math.PI)*r*.55]);e.poly([f(a,ra,k/5),f(c,rc,k/5),f(c,rc,(k+1)/5),f(a,ra,(k+1)/5)],M_.edge,{d:[0,Math.cos((k+.5)/5*Math.PI),-1]})}}PART('elev',e);
 // 舵の作動覆い(下面)
 for(const x of[3.2,4.5]){const p=foil(WT,x,.72,-1);body.slab([[-.55,0],[-.2,.075],[.32,.07],[.55,.0]],.07,0,.018,(z,y,w)=>[p[0]+w,p[1]-y+.015,p[2]+z],M_.edge)}
 // 翼端の灯
 body.cb([6.49,-.795,5.35],[.012,.010,.10],M_.navG,.003)}
// 上刃。軸(z方向)からの張り出し方向をxとする
const BT={le:[[.0,.86],[.35,1.05],[1.1,1.95],[4.1,5.70],[4.42,6.30]],te:[[.0,4.45],[.35,4.42],[1.0,4.30],[2.3,4.95],[4.42,7.05]],t:[[0,.085],[.12,.15],[.5,.17],[1.4,.13],[3.4,.055],[4.42,.012]],y:[[0,0],[4.42,0]]};
{const b=new JM();b.fine=fine2('blade',[0,0,0]);const X=uniq([.075,.2,.35,.6,.85,1.1,1.4,1.75,2.1,2.45,2.8,3.15,3.5,3.8,4.1,4.3,4.42]),Cc=[0,'L.045',.14,.27,.42,.56,.70,.82,.92,'T.025',1],XB=[0,.6,1.75,2.8,3.8,4.6];
 const reg=(j,i,s)=>{const x=(X[j]+X[j+1])/2,xb=seg(XB,x);if(i===0)return{k:'LE',m:M_.edge,g:.004,c:0,d:.01,h:.002};if(i===9)return{k:'TE',m:s<0?M_.glow:M_.edge,g:.003,c:0,d:.005};if(s>0&&xb>=1&&xb<=3&&i>=3&&i<6)return{k:'in',m:M_.carbon,h:-.006,g:.008,c:.006,d:.012,e:M_.edge};if(xb===0)return{k:'rt',m:0,h:.014,g:.006,c:.012};return{k:'b'+xb+(i<4?0:1),h:[.009,0][xb%2],m:xb===4?M_.carbon:s<0?M_.paint2:0}};
 wing(b,BT,X,Cc,reg,{caps:[0,X.length-1]});
 for(const[a,c]of[[1.32,1.98],[2.32,3.03],[3.37,4.03]]){b.lathe([0,0,a],[0,0,1],[[0,.02],[0,.047],[.01,.057],[c-a-.01,.057],[c-a,.047],[c-a,.02]],M_.edge,14);b.cb([.07,0,(a+c)/2],[.07,.032,(c-a)/2-.02],M_.edge,.012)}
 for(const a of RIG.arm)b.cb([a.on[0],-.075,a.on[2]],[.05,.028,.045],M_.hw,.008);PART('blade',b)}
// 作動筒: 長さ1の筒と棒。根元が原点、-zへ伸びる
{const a=new JM();a.lathe([0,0,0],[0,0,-1],[[-.03,0],[-.03,.026],[0,.034],[.50,.034],[.52,.026],[.52,.017]],[M_.hw,M_.hw,M_.paint2,M_.edge,M_.edge],10);PART('cyl',a);const r=new JM();r.lathe([0,0,0],[0,0,-1],[[0,.016],[1,.016]],M_.hw,8);r.lathe([0,0,-1],[0,0,1],[[-.03,0],[-.03,.026],[.03,.026],[.03,0]],M_.hw,8);PART('rod',r)}
// ==== 噴射口 ====
{const n=new JM();n.lathe([0,0,0],[0,0,1],[[-.10,.70],[-.10,.755],[-.02,.772],[.055,.765],[.075,.745],[.075,.69]],[M_.cav,M_.burnt,M_.burnt,M_.edge,M_.cav],48,{par:[.3,.35,.4,.45,.5,.5]});for(let k=0;k<16;k++){const a=(k+.5)/16*6.2832,x=[Math.cos(a),Math.sin(a),0];n.cb(mul(x,.755).map((v,i)=>i===2?.035:v),[.05,.022,.045],M_.hw,.008,v=>qrot(qaxis([0,0,1],a+Math.PI/2),v))}
 // 内筒: 波板の輪が奥へ重なる
 const pr=[[.09,.685]];for(let k=0;k<11;k++){const z=.05-k*.115,r=.665-k*.012;pr.push([z,r],[z-.085,r-.004],[z-.09,r-.026])}n.lathe([0,0,0],[0,0,1],pr,M_.flame,40,{par:pr.map((p,i)=>clamp(i/pr.length,0,1))});
 n.lathe([0,0,-1.22],[0,0,1],[[0,.54],[0,0]].reverse().map(p=>[p[0],p[1]]),M_.hot,32,{par:[1,.6]});n.F.slice(-32).forEach(f=>f.p.reverse());
 for(const[r,z]of[[.20,-.86],[.38,-.92]])n.lathe([0,0,z],[0,0,1],[[0,r-.022],[.05,r],[0,r+.022],[-.03,r],[0,r-.022]],M_.flame,28,{par:[.8,.8,.8,.8,.8]});for(let k=0;k<9;k++){const a=k/9*6.2832,x=[Math.cos(a),Math.sin(a),0];n.pipe([mul(x,.08).map((v,i)=>i===2?-.94:v),mul(x,.555).map((v,i)=>i===2?-.90:v)],.013,M_.flame,5)}n.lathe([0,0,-1.2],[0,0,1],[[0,.12],[.16,.09],[.30,.03],[.32,0]],M_.flame,14,{par:[1,.9,.8,.8]});PART('noz',n);
 // 花弁: 軸元が原点、+zへ伸び、+yが外。主板と、半ピッチずらして内側に重なる封板
 const p=new JM(),NP=16,R0=.735,L=1.18,W=Math.PI*2/NP;RIG.petal={n:NP,r:R0,z:.075,L};const arc=(a,z,dr,k)=>{const R=lerp(R0,.60,z/L)+dr;return[Math.sin(a)*R*k,Math.cos(a)*R-lerp(R0,.60,z/L),z]};
 const plate=(a0,w,t,dr,z0,z1,tip,m,mi,n)=>{const zs=stations([z0,(z0+z1)*.42,(z0+z1)*.46,z1],.22),g=s=>zs.map((z,j)=>[...Array(n+1)].map((_,i)=>{const u=i/n*2-1,e=j===zs.length-1?tip*(1-Math.abs(u)):0;return arc(a0+u*w/2,z+e,dr+(s>0?t:0),1)}));const O=g(1),I_=g(-1),q=(z)=>z/L;p.sheet(O,(j,i)=>({k:zs[j]<.5?'a':'b',m,g:.005,c:.006,d:.008,h:0,par:P=>q(P[2])*.85+.15,e:m,gm:M_.cav}),()=>[0,1,0]);const J=zs.length-1;for(let j=0;j<J;j++)for(let i=0;i<n;i++)p.poly([I_[j][i],I_[j][i+1],I_[j+1][i+1],I_[j+1][i]],mi,{d:[0,-1,0],par:[q(zs[j]),q(zs[j]),q(zs[j+1]),q(zs[j+1])]});
  const e=(a,b,c,d,dd,z)=>p.poly([a,b,c,d],M_.burnt,{d:dd,par:clamp(q(z),0,1)});for(let j=0;j<J;j++){e(O[j][0],O[j+1][0],I_[j+1][0],I_[j][0],[-1,0,0],zs[j]);e(O[j][n],O[j+1][n],I_[j+1][n],I_[j][n],[1,0,0],zs[j])}for(let i=0;i<n;i++){e(O[J][i],O[J][i+1],I_[J][i+1],I_[J][i],[0,0,1],L);e(O[0][i],O[0][i+1],I_[0][i+1],I_[0][i],[0,0,-1],0)}};
 plate(0,W*.90,.026,0,0,L,.075,M_.burnt,M_.flame,4);plate(W/2,W*.34,.014,-.016,.05,L*.97,.03,M_.burnt,M_.flame,2);
 for(const u of[0])p.slab([[.05,0],[.10,.030],[.50,.026],[.58,0]],.055,M_.burnt,.004,(z,y,w)=>{const c=arc(u*W,z,.024+y,1);return[c[0]+w,c[1],c[2]]},M_.burnt);p.lathe([-.05,0,0],[1,0,0],[[0,0],[0,.022],[.10,.022],[.10,0]],M_.hw,8);p.F.forEach(f=>{if(!f.par)f.par=f.p.map(q_=>clamp(q_[2]/L,0,1))});PART('petal',p)}
// ==== ミサイル(-zが前。全長約3.5) ====
{const m=new JM(),hx=(z,r,y=0,rf=.62)=>{const C=[];for(let k=0;k<6;k++){const a=k/6*6.2832+Math.PI/6;C.push([Math.cos(a)*r,Math.sin(a)*r*rf*1.25+y,z])}return C};
 const S=[[-1.9,.006],[-1.78,.030],[-1.45,.075],[-1.05,.112],[-.98,.118],[-.35,.120],[.55,.120],[1.15,.118],[1.42,.105],[1.52,.095]];const ring=([z,r])=>{const c=hx(z,r),o=[];const ch=.16;for(let k=0;k<6;k++){const a=c[k],b=c[(k+1)%6];o.push(mix3(a,b,ch),mix3(a,b,1-ch))}o.push(o[0]);return o};const P=S.map(ring);
 m.sheet(P,(j,i)=>i%2?{k:'e'+i+(j<3?0:1),m:M_.edge,g:.0015,c:0,d:.003}:{k:(j<2?'s':j<4?'a':j<5?'b':j<6?'c':j<8?'d':'f')+(j<2?0:i),m:j<2?M_.glass:j===4||j===7?M_.carbon:j<4?M_.paint2:0,g:.003,c:.004,d:.007,h:j===5?.004:0},p=>[p[0],p[1],0],{closed:true});
 for(const e of[-1,1]){m.cb([e*.108,0,.1],[.006,.007,.42],M_.glow,.002);// 前へ伸びる吸気の刃
  m.slab([[.095,-1.02],[.128,-1.30],[.150,-.62],[.150,.15],[.105,.42]],.05,M_.paint2,.014,(x,z,w)=>[e*x,w-.01,z],M_.edge);
  m.slab([[.10,.30],[.42,.86],[.42,1.02],[.10,1.10]],.014,0,.005,(x,z,w)=>[e*x,-.05-(x-.1)*.30+w,z],M_.edge);m.slab([[.09,.62],[.36,1.14],[.36,1.32],[.09,1.34]],.012,M_.carbon,.004,(x,z,w)=>[e*(x*.80+w*.6),.03+x*.62+w*.8,z],M_.edge)}
 m.lathe([0,0,1.52],[0,0,1],[[-.05,.085],[0,.095],[.05,.092],[.22,.074],[.22,.060],[.02,.045],[-.10,.03]],[M_.edge,M_.edge,M_.burnt,M_.burnt,M_.flame,M_.flame],24,{par:[.1,.2,.4,1,.9,.6,.6]});m.lathe([0,0,1.46],[0,0,1],[[0,0],[0,.045]],M_.hot,16,{par:[1,1]});m.F.slice(-16).forEach(f=>{f.p.reverse()});for(const z of[-.2,.62])m.cb([0,.115,z],[.018,.018,.05],M_.hw,.005);PART('missile',m)}
PART('body',body);PART('bodyF',fine);for(const[n,o,f]of fine2.L||[]){PARTS[n+'F']={M:f,o:{}}}
// ==== 小さな表示。外板へ上・横・下から投影して貼る(左右それぞれ正しい向き) ====
const pg=readFileSync(new URL('./jet_marks.pgm',import.meta.url)),MK=JSON.parse(readFileSync(new URL('./jet_marks.json',import.meta.url))),AT=[1024,512];
function marks(occ){const D=new JM(),S=new JM();const put=(M,k,c,dir,ux,h,o={})=>{const[x,y,w,hh]=MK[k],W=h*w/hh,uy=norm(cross(dir,ux)),nx=Math.max(1,Math.ceil(W/.05)),ny=Math.max(1,Math.ceil(h/.05)),G=[];for(let j=0;j<=ny;j++){G.push([]);for(let i=0;i<=nx;i++){const q=add(add(c,mul(ux,(i/nx-.5)*W)),mul(uy,(.5-j/ny)*h)),dd=o.d??1.2,t=occ.ray(mad(q,dir,dd),mul(dir,-1).map(v=>v||1e-9),3);G[j].push(t>1e8?null:mad(mad(q,dir,dd-t),dir,.0045))}}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=[G[j][i],G[j][i+1],G[j+1][i+1],G[j+1][i]];if(p.some(v=>!v))continue;M.poly(p,M_.decal,{d:dir,ao:.9,uv:[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[(x+a/nx*w)/AT[0],(y+b/ny*hh)/AT[1]])})}};
 for(const e of[1,-1]){const U=norm([.38*e,.92,0]),Sd=norm([e,.05,0]),fz=[0,0,-e],up=[0,1,0];// 上から読む字は機首側が上
  put(D,'07',[e*1.55,.6,5.33],U,norm([.92,-.38*e,0]),.20);put(D,'bar',[e*1.50,.6,-1.55],U,norm([.92,-.38*e,0]),.018);
  put(S,'nostep',[e*3.6,0,2.05],up,norm([.62*1,0,.78*e]),.075);put(S,'nostep',[e*2.55,0,4.1],up,[1,0,0],.07);put(S,'dash',[e*3.75,0,3.35],up,norm([1,0,.02]),.02);put(S,'n1',[e*4.6,0,3.2],up,[1,0,0],.05);put(S,'n3',[e*5.9,0,4.95],up,[1,0,0],.05);
  put(S,'intake',[e*1.9,.16,-2.0],norm([.8*e,.5,0]),fz,.06);put(S,'tri',[e*1.9,.17,-2.75],norm([.8*e,.5,0]),fz,.10);put(S,'blade',[e*1.62,.6,.86],U,norm([.92,-.38*e,0]),.045);put(S,'hot',[e*1.45,.7,5.68],U,norm([.92,-.38*e,0]),.05);
  put(S,'rescue',[e*.52,.25,-3.05],norm([.8*e,.55,0]),fz,.085);put(S,'pull',[e*.52,.25,-2.55],norm([.8*e,.55,0]),fz,.04);put(S,'oxy',[e*.5,.2,-1.75],norm([.8*e,.55,0]),fz,.045,{d:.18});put(D,'ml',[e*.42,.12,-5.0],norm([.8*e,.55,0]),fz,.10);put(S,'sn',[e*.45,.22,-3.9],norm([.8*e,.55,0]),fz,.035);put(S,'n2',[e*.5,.24,1.15],norm([.8*e,.55,0]),fz,.05,{d:.18});put(S,'lift',[e*1.92,-.3,2.6],Sd,fz,.10);put(S,'gnd',[e*1.92,-.3,3.05],Sd,fz,.045);put(S,'n3',[e*1.92,-.25,-.3],Sd,fz,.05)}
 // 点検口: 面に沿わせた薄い蓋。4mm浮かせ、縁の面取り・ゴムの縁取り・締結を付ける
 const hatch=(c,dir,ux,w,h,o={})=>{dir=norm(dir);ux=norm(sub(ux,mul(dir,dot(ux,dir))));const uy=norm(cross(dir,ux)),cc=o.cc??Math.min(w,h)*.22,H=.0045,hit=(u,v,k)=>{const q=add(add(c,mul(ux,u)),mul(uy,v)),t=occ.ray(mad(q,dir,o.d??1),mul(dir,-1).map(z=>z||1e-9),2.5);return t>1e8?null:mad(mad(q,dir,(o.d??1)-t),dir,k)};
  const W=w/2,V_=h/2,us=[-W,-W+cc];const n=Math.max(1,Math.ceil((w-2*cc)/.07));for(let i=1;i<n;i++)us.push(-W+cc+(w-2*cc)*i/n);us.push(W-cc,W);const m=Math.max(1,Math.ceil(h/.07)),G=(g,k)=>us.map((u,i)=>{const e=i===0||i===us.length-1?V_-cc:V_;const uu=u+(i===0?-g:i===us.length-1?g:0),ee=e+(i===0||i===us.length-1?g*.41:g);return[...Array(m+1)].map((_,j)=>hit(uu,lerp(-ee,ee,j/m),k))}),A=G(-.004,H),B=G(0,H*.35),C=G(.009,.0012),Q=(p,mt,q={})=>{if(p.every(Boolean))S.poly(p,mt,{d:dir,ao:.92,rnd:o.rnd??.5,...q})};
  const L=us.length-1;for(let i=0;i<L;i++)for(let j=0;j<m;j++){const b=(a,e)=>a===0||a===L||e===0||e===m?1:0;Q([A[i][j],A[i+1][j],A[i+1][j+1],A[i][j+1]],o.m??0,{par:[b(i,j),b(i+1,j),b(i+1,j+1),b(i,j+1)]})}
  const loop=[];for(let i=0;i<=L;i++)loop.push([i,0]);for(let j=1;j<=m;j++)loop.push([L,j]);for(let i=L-1;i>=0;i--)loop.push([i,m]);for(let j=m-1;j>=0;j--)loop.push([0,j]);
  for(let k=0;k<loop.length-1;k++){const[a,b]=loop[k],[e,f]=loop[k+1];Q([A[a][b],A[e][f],B[e][f],B[a][b]],M_.edge,{ao:.9});Q([B[a][b],B[e][f],C[e][f],C[a][b]],M_.cav,{ao:.55})}
  const nb_=Math.max(2,Math.round(w/.11)),mb=Math.max(2,Math.round(h/.11));const bs=[];for(let i=0;i<nb_;i++){const u=lerp(-W+cc,W-cc,i/(nb_-1));bs.push([u,-V_+.018],[u,V_-.018])}for(let j=0;j<mb;j++){const v=lerp(-V_+cc,V_-cc,j/(mb-1));bs.push([-W+.018,v],[W-.018,v])}
  for(const[u,v]of bs){const p=hit(u,v,H+.0009);if(!p)continue;const q6=(k,R)=>add(p,add(mul(ux,Math.cos(k*1.0472)*R),mul(uy,Math.sin(k*1.0472)*R)));Q([0,1,2,3,4,5].map(k=>q6(k,.0075)),M_.hw,{ao:.7,par:1,rnd:Math.abs(Math.sin(u*91+v*47))});for(let k=0;k<6;k++)Q([q6(k,.0075),q6(k+1,.0075),q6(k+1,.017),q6(k,.017)].map((z,i)=>mad(z,dir,-.0004)),M_.halo,{par:[0,0,1,1]})}
  if(o.latch)for(const e of[-1,1]){const p=hit(e*W*.45,0,H);if(p)S.cb(p,[.022,.0035,.011],M_.hw,.002,v=>add(add(mul(ux,v[0]),mul(dir,v[1])),mul(uy,v[2])))}};
 for(const e of[1,-1]){const U=[.38*e,.92,0],Sd=[.8*e,.55,0],zz=[0,0,-e];
  hatch([e*.5,.2,-3.35],Sd,zz,.34,.17,{rnd:.7,latch:1});hatch([e*.5,.2,-5.45],Sd,zz,.26,.13,{rnd:.2});hatch([e*.5,.24,.7],Sd,zz,.34,.14,{rnd:.85,latch:1,d:.18});hatch([e*.42,.2,2.4],Sd,zz,.30,.12,{rnd:.3,d:.18});
  hatch([e*1.5,.6,-3.05],U,zz,.40,.20,{rnd:.75,latch:1});hatch([e*1.52,.6,.42],U,zz,.36,.20,{rnd:.25,m:M_.paint2});hatch([e*1.5,.6,4.62],U,zz,.34,.22,{rnd:.6});
  hatch([e*2.62,0,.95],[0,1,0],[1,0,-.9*e],.44,.22,{rnd:.7,latch:1});hatch([e*3.0,0,2.75],[0,1,0],[1,0,0],.36,.20,{rnd:.3});hatch([e*3.9,0,3.0],[0,1,0],[1,0,0],.26,.16,{rnd:.65});hatch([e*2.95,0,3.0],[0,-1,0],[1,0,0],.5,.24,{rnd:.6,latch:1});
  hatch([e*1.9,-.3,1.75],[e,.05,0],zz,.46,.22,{rnd:.8,latch:1});hatch([e*1.9,-.3,4.6],[e,.05,0],zz,.30,.18,{rnd:.35});hatch([e*1.9,-.3,.35],[e,.05,0],zz,.24,.14,{rnd:.55})}
 return[D,S]}
// ==== 遮蔽・書き出し ====
const out={parts:{},rig:RIG},V=[],I=[];let vo=0,io=0;const sol={};for(const n in PARTS)sol[n]=PARTS[n].M.solve();
const mir=T=>{const o=new Float32Array(T.length*2);o.set(T);for(let i=0;i<T.length;i+=3){o[T.length+i]=-T[i];o[T.length+i+1]=T[i+1];o[T.length+i+2]=T[i+2]}return o};
const join=(...a)=>{const o=new Float32Array(a.reduce((s,x)=>s+x.length,0));let k=0;for(const x of a){o.set(x,k);k+=x.length}return o};
const bodyT=mir(join(tris(sol.body),tris(sol.noz,p=>add(p,RIG.noz))));const oB=new BVH(bodyT);
const petals=(open)=>{const a=[];for(let k=0;k<RIG.petal.n;k++){const q=qaxis([0,0,1],-k/RIG.petal.n*Math.PI*2),h=qaxis([1,0,0],open);a.push(tris(sol.petal,p=>add(qrot(q,add(qrot(h,p),[0,RIG.petal.r,RIG.petal.z])),[0,0,0])))}return join(...a)};
{const[a,b]=marks(oB);for(const[n,m]of[['dec',a],['decF',b]]){PARTS[n]={M:m};sol[n]=m.solve()}
// 刃の先の識別(左右対称の印だけ)
const c=new JM(),[x,y,w,h]=MK.chev;for(let j=0;j<4;j++)for(let i=0;i<3;i++){const P=(a,b)=>{const u=3.05+a*.30,t=lerp(lin(BT.le,u),lin(BT.te,u),.60)+(b-.5)*.26;return[u,lin(BT.t,u)*.47+.004,t]};const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];c.poly(q.map(([a,b])=>P(a/3,b/4)),M_.decal,{d:[0,1,0],ao:.9,uv:q.map(([a,b])=>[(x+a/3*w)/AT[0],(y+b/4*h)/AT[1]])})}PARTS.bladeD={M:c};sol.bladeD=c.solve()}
let nt=0;for(const n in sol){const S=sol[n];let oc=null,f=null;if(n==='body'||n==='bodyF')bakeAO(S,oB,{R:1.8,n:n==='body'?64:16});else if(n==='noz')bakeAO(S,new BVH(join(tris(S),petals(0))),{R:1.2});else if(n==='petal'){const c=new BVH(join(petals(0),tris(sol.noz)));S.V.forEach(v=>{v.q=v.p;v.p=add(v.p,[0,RIG.petal.r,RIG.petal.z])});bakeAO(S,c,{R:.7});S.V.forEach(v=>v.p=v.q)}else if(!n.endsWith('F'))bakeAO(S,new BVH(tris(S)),{R:.6,n:40});
 const p=pack(S);out.parts[n]=[vo,S.V.length,io,S.I.length];V.push(p.v);I.push(p.i);vo+=S.V.length;io+=S.I.length;nt+=S.I.length/3;console.log(n.padEnd(9),'頂点',S.V.length,'三角形',S.I.length/3)}
out.nv=vo;out.ni=io;out.atlas=AT;const hd=Buffer.from(JSON.stringify(out,(k,v)=>typeof v==='number'?+v.toFixed(5):v));const pad=Buffer.alloc((4-(hd.length+4)%4)%4,32),h=Buffer.concat([hd,pad]),L=Buffer.alloc(4);L.writeUInt32LE(h.length);
const bin=Buffer.concat([L,h,...V.map(x=>Buffer.from(x.buffer)),...I.map(x=>Buffer.from(x.buffer)),pg.subarray(pg.length-AT[0]*AT[1])]),gz=gzipSync(bin,{level:9});mkdirSync(new URL('../assets/',import.meta.url),{recursive:true});writeFileSync(new URL('../assets/jet_mesh.bin',import.meta.url),gz);
let lo=[9,9,9],hi=[-9,-9,-9];for(const v of sol.body.V)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],v.p[a]);hi[a]=Math.max(hi[a],v.p[a])}
console.log('合計三角形(部品1回ずつ)',nt,'容量',(gz.length/1e6).toFixed(2)+'MB','外形',lo.map(x=>x.toFixed(2)),hi.map(x=>x.toFixed(2)),((Date.now()-T0)/1e3).toFixed(1)+'秒');
