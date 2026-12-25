// 宇宙の面の配置。航路・恒星の向き・岩・沈んだ艦。遊び(world.js)と絵(look.js)の両方がここだけを読む
// 影は「恒星から見た奥行きの地図」1枚で決める。岩と艦の実際の三角形を恒星の側から塗り、JSの判定(lit)とシェーダー(farSh)が同じ地図を同じ式で読む
import{makeCourse,at,place}from'../track.js';import{rng,norm,cross,add,sub,mul,mad,dot,len,qrot,smooth,sat,clamp,lerp,qmul,qaxis,qlook}from'../../math.js';import{n3}from'../../noise.js';
const D2R=Math.PI/180,AZ=24*D2R,EL=12*D2R;
// 恒星の向き。航路の始まり(+x)から右へ24度、上へ12度。SX=横 SY=縦 の面へ影を写す
export const SUN=[Math.cos(EL)*Math.cos(AZ),Math.sin(EL),Math.cos(EL)*Math.sin(AZ)],SX=norm(cross(SUN,[0,1,0])),SY=cross(SX,SUN);
// [長さm, 曲がり角度(右+), 終わりの高さ, 半幅, 上下の余裕, 傾き, 種別] 種別1=沈んだ艦の中
// 向きを区間ごとに大きく変え、恒星と惑星の見える所を入れ替える。漂石帯=逆光 / 砕けた環の中ほど=左からの横光 / 流星群=恒星は右の後ろ・惑星が右半分 / 艦影=逆光
const SEG=[[1500,0,60,90,60,0,0],[900,10,64,90,60,0,0],[1700,0,70,90,60,0,0],[900,-34,84,90,60,0,0],[900,36,70,90,60,0,0],[1700,0,56,90,60,0,0],[1000,74,40,90,60,0,0],[800,-50,52,90,60,0,0],[1600,0,60,90,60,0,0],
 [1000,-62,86,90,60,0,0],[900,-52,70,90,60,0,0],[1700,0,92,90,60,0,0],[1200,62,58,90,60,0,0],[400,0,58,86,56,0,0],[500,0,54,70,42,0,1],[550,0,46,38,26,0,1],[600,0,60,82,50,0,1],[900,30,70,90,60,0,0],[2250,0,70,90,60,0,0],[20000,0,70,90,60,0,0]];
// 点pにいちばん近い航路の場所 [横の距離, 高さの差, 道のり]。曲がった先の航路へ、手前の区間の岩が入り込まないように使う
let NT=null;export function near(C,p,s0,span=5200){const m=C.main;if(!NT){NT=[];for(let u=0;u<m.L;u+=50){const a=at(m,u);NT.push([a.x,a.y,a.z,a.hx,a.hz])}}let b=1e12,k=0;for(let i=Math.max(0,(s0-span)/50|0),e=Math.min(NT.length-1,(s0+span)/50|0);i<=e;i++){const a=NT[i],x=p[0]-a[0],z=p[2]-a[2],d=x*x+z*z;if(d<b){b=d;k=i}}const a=NT[k],x=p[0]-a[0],z=p[2]-a[2],al=x*a[3]+z*a[4];return[Math.abs(al)<60?Math.abs(-x*a[4]+z*a[3]):Math.sqrt(b),p[1]-a[1],k*50+clamp(al,-60,60)]}
// 岩の種類 0=砂をかぶった石 1=汚れた氷 2=鉄さび。区間の変わり目では混ざる
export const kindAt=(s,u)=>s<11200?(u<smooth(5600,7500,s)*(1-smooth(10900,11600,s))?1:0):u<smooth(10700,11700,s)*(1-smooth(15600,18200,s))?2:0;
export const WR=[16200,17850],BOSS=21000;
let CC=null;export const course=()=>{if(CC)return CC;const C=CC=makeCourse(SEG,60);
 // 毎コマ変わる値(恒星の荒れ・割れた岩・旗艦の姿勢)を絵へ渡す8点。描画側が lines[2] の x,y,z を8か所読む(renderer.js の F.cave)
 C.lines[1]=C.main;C.lines[2]={N:801,x:new Float32Array(801),y:new Float32Array(801),z:new Float32Array(801)};return C};
export const slot=i=>Math.round((.09+.82*i/7)*800);
// ---- フレア ---- s=焼け始める地点。影は c0=帯の真ん中(画面の右上+) H=帯の半分の太さ
export const FLARE=[{s:3150,n:1},{s:6700,n:2},{s:10100,n:3},{s:16700,n:4},{s:20300,n:5}];
// ---- 岩の形 ---- 楕円体→うねり→割れ面→くぼみ。sc=縦横の比。向きdの表面の点を返す
const mkShape=(seed,sc,nP,nC,rough)=>{const r=rng(seed),dir=()=>{const z=r()*2-1,a=r()*6.2832,c=Math.sqrt(1-z*z);return[c*Math.cos(a),z,c*Math.sin(a)]},pl=[...Array(nP)].map(()=>{const n=dir(),h=Math.hypot(sc[0]*n[0],sc[1]*n[1],sc[2]*n[2]);return[n,h*(.66+r()*.26),r()*9]}),cr=[...Array(nC)].map((_,i)=>[dir(),(i<2?.42:.16)*(.7+r()*.7),.5+r()*.6]),o=seed*3.17%31;
 const at=d=>{let q=[d[0]*sc[0],d[1]*sc[1],d[2]*sc[2]],k=1+rough*(n3(q[0]*1.5+o,q[1]*1.5,q[2]*1.5)*.34+n3(q[0]*3.3,q[1]*3.3+o,q[2]*3.3)*.15);
  for(const[n,h,z]of pl){const e=dot(q,n)*k,H=h*(1+.05*n3(q[0]*4+z,q[1]*4,q[2]*4));if(e>H)k*=lerp(1,H/e,.94)}
  for(const[c,a,g]of cr){const x=len(sub(d,c))/a;if(x<1.5)k-=a*g*.30*(x<1?(1-x*x)*.9-.25*x*x:-0+Math.max(0,1.5-x)*-.5)}
  k+=rough*(n3(q[0]*7.7+o,q[1]*7.7,q[2]*7.7)*.045+(.5-Math.abs(n3(q[0]*12.1,q[1]*12.1+o,q[2]*12.1)))*.030);return[q[0]*k,q[1]*k,q[2]*k]};
 // 細かい段だけに足す小さな凹凸
 return{at,sc,fine:(d,p)=>{const a=n3(p[0]*23+o,p[1]*23,p[2]*23),b=n3(p[0]*47,p[1]*47+o,p[2]*47);return p.map((v,i)=>v+d[i]*rough*(a*.012+b*.006))}}};
// 割れ残りの段: 空間を塊に分け、塊ごとに少しずつ出っ張りを変える。境目はなだらかにつなぐ(段の縁がのこぎり歯にならない)
const hs=(x,y,z,o)=>{const v=Math.sin(x*127.1+y*311.7+z*74.7+o)*43758.5453;return v-Math.floor(v)};
const step3=(p,o)=>{const b=p.map(v=>Math.floor(v-.5));let d1=9,d2=9,v1=0,v2=0;for(let k=0;k<8;k++){const x=b[0]+(k&1),y=b[1]+(k>>1&1),z=b[2]+(k>>2),a=x+.5+(hs(x,y,z,o)-.5)*.8-p[0],c=y+.5+(hs(y,z,x,o+3)-.5)*.8-p[1],e=z+.5+(hs(z,x,y,o+7)-.5)*.8-p[2],d=a*a+c*c+e*e,v=hs(x+9,y,z,o+11);if(d<d1){d2=d1;v2=v1;d1=d;v1=v}else if(d<d2){d2=d;v2=v}}const e=Math.sqrt(d2)-Math.sqrt(d1);return lerp((v1+v2)/2,v1,smooth(0,.13,e))-.5};
// 平らな面で囲んだ塊: B=[[縦横の半分, 側面の数, 面の傾き, [横のずれ]]…]。塊は中心を含むので、向きごとにいちばん外の面を取れば重なりの段が出る
const mkSlab=(seed,B,col)=>{const r=rng(seed),o=seed*2.71%29,G=B.map(([e,n,tl,sh])=>{const P=[],a0=r()*6.28,add=(v,h)=>P.push([norm(v),h,r()*9]);
  // 柱: 長い軸xのまわりをn枚の面で囲み、両端を斜めに切る。氷の谷の壁に使う
  if(col){for(let i=0;i<n;i++){const a=a0+(i+(r()-.5)*.55)/n*6.2832,c=Math.cos(a),z=Math.sin(a);add([(r()-.5)*tl,c,z],Math.hypot(c*e[1],z*e[2])*(.86+.2*r())+c*sh[0]+z*sh[1])}for(const s of[1,-1]){add([s,(r()-.5)*1.1,(r()-.5)*1.1],e[0]*(.72+.2*r()));add([s,(r()-.5)*2.6,(r()-.5)*2.6],e[0]*(.62+.2*r()))}return P}
 for(const s of[1,-1])add([(r()-.5)*tl*2,s,(r()-.5)*tl*2],e[1]);for(let i=0;i<n;i++){const a=a0+(i+(r()-.5)*.5)/n*6.2832,c=Math.cos(a),z=Math.sin(a),h=1/Math.hypot(c/e[0],z/e[2]);add([c,(r()-.5)*tl*2.4,z],h*(.80+.22*r())+c*sh[0]+z*sh[1])}for(let i=0;i<3;i++){const a=r()*6.2832,s=r()<.5?-1:1,v=norm([Math.cos(a),s*.8,Math.sin(a)]);add(v,Math.hypot(v[0]*e[0],v[1]*e[1],v[2]*e[2])*(.70+.16*r()))}return P});
 const at=d=>{let R=0;for(const P of G){let m=9;const w=col?.030:.014;for(const[n,h,z]of P){const c=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(c>.02){const v=h*(1+(col?.016:.045)*n3(d[0]*3.1+z,d[1]*3.1,d[2]*3.1+o))/c,t=sat(.5+.5*(m-v)/w);m=lerp(m,v,t)-w*t*(1-t)}}R=Math.max(R,m)}if(col){const u=[d[0]*R*2.3,d[1]*R*5.4,d[2]*R*5.4];R*=1+step3(u,o)*.19+step3(u.map(v=>v*2.7),o+5)*.055}R=Math.min(R,1.04);const q=[d[0]*R,d[1]*R,d[2]*R],k=1+(n3(q[0]*7.3+o,q[1]*7.3,q[2]*7.3)*.022+(.5-Math.abs(n3(q[0]*13+o,q[1]*13,q[2]*13)))*.016)*(col?.35:1);return[q[0]*k,q[1]*k,q[2]*k]},sc=[0,1,2].map(i=>Math.min(1,Math.max(...B.map(b=>b[0][i]))));
 return{at,sc,fine:(d,p)=>{const a=n3(p[0]*23+o,p[1]*23,p[2]*23),b=n3(p[0]*47,p[1]*47+o,p[2]*47);return p.map((v,i)=>v+d[i]*(a*.008+b*.004)*(col?.4:1))}}};
// 0〜7=ふつうの岩 8,9=細長い巨岩(フレアの盾) 10=平たい割れ岩
export const SHAPES=[mkShape(11,[1,.78,.86],9,7,1),mkShape(23,[1,.62,.8],11,5,1.1),mkShape(37,[1,.9,.7],13,4,.8),mkShape(41,[1,.55,.62],10,6,1.15),mkShape(59,[1,.72,.95],7,9,.9),mkShape(67,[1,.66,.58],14,3,.85),mkShape(73,[1,.84,.8],8,8,1.2),mkShape(83,[1,.5,.86],12,4,1),mkShape(97,[1,.34,.42],10,10,.75),mkShape(101,[1,.38,.36],12,8,.8),mkShape(113,[1,.30,.78],15,5,.9),
 // 11〜14=角ばった割れ物(板・段割れ・柱・くさび)。平らな面で囲んだ塊をいくつか重ねる
 mkSlab(127,[[[1,.17,.74],6,.10,[0,0]],[[.66,.30,.52],5,.12,[.16,-.1]]]),mkSlab(131,[[[.98,.42,.60],5,.22,[0,0]],[[.56,.74,.48],5,.16,[-.2,.1]],[[.72,.30,.86],4,.18,[.1,.1]]]),mkSlab(139,[[[1,.27,.25],6,.05,[0,0]],[[.70,.38,.22],5,.08,[-.1,.04]],[[.52,.20,.40],5,.08,[.2,0]]]),mkSlab(149,[[[1,.36,.62],4,.42,[0,0]],[[.55,.50,.40],5,.30,[.2,0]]]),
 // 15〜18=氷の柱。太さと長さの違う角柱が束になって割れ残った形
 mkSlab(157,[[[1,.34,.30],5,.10,[0,0]],[[.74,.30,.34],5,.14,[.12,-.10]],[[.50,.44,.30],4,.18,[-.06,.12]]],1),mkSlab(163,[[[1,.26,.40],5,.08,[0,0]],[[.80,.36,.24],4,.12,[-.10,.10]],[[.46,.30,.46],5,.16,[.06,-.06]]],1),mkSlab(173,[[[1,.30,.24],4,.16,[0,0]],[[.66,.24,.42],5,.10,[.08,.08]],[[.84,.20,.30],4,.12,[-.10,-.08]]],1),mkSlab(181,[[[1,.42,.26],6,.10,[0,0]],[[.70,.26,.40],4,.14,[.04,.12]]],1)];
export const LONG=8;
// 正20面体の細分。段は形ごとに使い回す
const ICO=[];export function ico(n){if(ICO[n])return ICO[n];if(!n){const t=(1+Math.sqrt(5))/2;return ICO[0]={V:[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),F:[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]}}
 const{V:A,F}=ico(n-1),V=A.slice(),m=new Map(),G=[],mid=(a,b)=>{const k=a<b?a*1e6+b:b*1e6+a;let i=m.get(k);if(i===undefined){i=V.length;m.set(k,i);V.push(norm([V[a][0]+V[b][0],V[a][1]+V[b][1],V[a][2]+V[b][2]]))}return i};for(const[a,b,c]of F){const x=mid(a,b),y=mid(b,c),z=mid(c,a);G.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}return ICO[n]={V,F:G}}
export const verts=(k,n)=>{const S=SHAPES[k];return ico(n).V.map(d=>{const p=S.at(d);return n>4?S.fine(d,p):p})};
// 3本の軸から四元数
export function qbasis(x,y,z){const t=x[0]+y[1]+z[2];let q;if(t>0){const s=Math.sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return q}
const rq=r=>{const a=r(),b=r()*6.2832,c=r()*6.2832,s=Math.sqrt(1-a),t=Math.sqrt(a);return[s*Math.sin(b),s*Math.cos(b),t*Math.sin(c),t*Math.cos(c)]};
// ---- 岩の配置 ---- {p,q,s(大きさ),k(形),R(半径),id(割れる岩の番号1〜)}
let RK=null;export function rocks(C){if(RK)return RK;const m=C.main,r=rng(2207),L=[];
 const axisClear=(p,R,s)=>{let q=1e9;for(let u=Math.max(0,s-3600);u<=Math.min(m.L,s+3600);u+=40){const a=at(m,u),x=p[0]-a.x,z=p[2]-a.z,al=x*a.hx+z*a.hz,la=-x*a.hz+z*a.hx;if(Math.abs(al)>R*1.1+30)continue;q=Math.min(q,Math.hypot(la/(84+R*1.12),(p[1]-a.y)/(56+R*1.12)))}return q};
 // フレアの盾: 航路が恒星の面に描く斜めの線に沿った、細長い巨岩。ed=影の縁(+なら右側だけ影、-なら左側だけ、0なら道ごと) H=太さの半分 D=恒星側へ離す距離
 const shield=(s0,s1,ed,H,D,k,o={})=>{const f=(l,v,s)=>{const p=place(m,s,l,v);return[dot(p,SX),dot(p,SY)]},a=f(0,0,s0),b=f(0,0,s1),dx=b[0]-a[0],dy=b[1]-a[1],Lg=Math.hypot(dx,dy),t=[dx/Lg,dy/Lg];let n=[-t[1],t[0]];if(n[0]<0)n=[-n[0],-n[1]];const sc=SHAPES[k].sc,S=Math.max(Lg/2*1.12,H/sc[1]*1.08),c0=ed?ed+Math.sign(ed)*S*sc[1]*.9:0;
  const mid=place(m,(s0+s1)/2),w=dot(mid,SUN)+D,u=(a[0]+b[0])/2+n[0]*c0,v=(a[1]+b[1])/2+n[1]*c0,p=add(add(mul(SX,u),mul(SY,v)),mul(SUN,w)),X=add(mul(SX,t[0]),mul(SY,t[1])),Y=cross(SUN,X);
  // 長さと太さの両方を満たす大きさ。形の比(1:.36)より短くはしない
  L.push({p,q:qbasis(X,Y,SUN),s:S,k,R:S,shield:1,at:(s0+s1)/2,...o})};
 shield(2650,4050,0,92,1000,8);                        // 1回目: 航路ごと影に入る。何もしなくても安全
 shield(6350,7500,13,46,1020,9);                       // 2回目: 右上の半分だけ影
 shield(9750,10900,-13,40,1040,8);              // 3回目: 片側は最後まで残る影
 shield(9750,10900,15,36,760,9,{id:1});                //        もう片側は撃たれて割れる影
 // 割れる中くらいの岩(2〜)。道の恒星側に置き、敵の砲撃で減っていく
 for(const[i,s,c,R]of[[2,5450,30,44],[3,7850,-26,42],[5,11450,-30,44],[6,12600,30,40]]){const q=place(m,s),h=at(m,s),sd=Math.sign(-Math.sin(Math.atan2(h.hz,h.hx)-AZ))||1,off=Math.abs(Math.atan2(h.hz,h.hx)-AZ),D=(R+110)/Math.max(.2,Math.sin(off)),p=mad(add(q,mul([-h.hz,0,h.hx],c)),SUN,D);if(axisClear(p,R,s+D)>.92)L.push({p,q:rq(r),s:R*1.05,k:i%8,R,id:i,sd,at:s})}
 // 氷の谷: 割れた巨大な氷塊の間。左の壁はすき間を空けて日を差し込ませ、右の壁はふさいで光を受けさせる。頭上に橋が3本
 const DV=ico(2).V,fit=(s0,q,S,k,dir,l0,v0)=>{const E=DV.map(d=>qrot(q,mul(SHAPES[k].at(d),S))),A=[];for(let u=s0-S-60;u<=s0+S+60;u+=24)A.push(at(m,u));
  for(let t=0;t<60;t++){const c=place(m,s0,l0+dir[0]*t*6,v0+dir[1]*t*6);let ok=1;for(const e of E){const x=c[0]+e[0],y=c[1]+e[1],z=c[2]+e[2];for(const a of A){const X=x-a.x,Z=z-a.z;if(Math.abs(X*a.hx+Z*a.hz)<=13&&Math.hypot((-X*a.hz+Z*a.hx)/60,(y-a.y)/46)<1){ok=0;break}}if(!ok)break}if(ok)return c}return null};
 const wall=(s,k,S,dir,l0,v0,up)=>{const h=at(m,s),f=norm([h.hx+(r()-.5)*.7,(r()-.5)*.5,h.hz+(r()-.5)*.7]),z=norm(cross(up,f)),y=cross(z,up),q=qbasis(up,y,z),p=fit(s,q,S,k,dir,l0,v0);if(p)L.push({p,q,s:S,k,R:S,at:s,wall:1})};
 for(let s=7980,i=0;s<9560;s+=118,i++)for(const sd of[-1,1]){if(sd<0&&i%3===1)continue;const e=Math.sin(Math.PI*sat((s-7800)/1900)),S=lerp(120,215,e)*(.86+.28*r());wall(s+(sd<0?40:0)+(r()-.5)*30,[15,16,17,18][(i*3+(sd>0?1:0))%4],S,[sd,0],sd*50,(r()-.5)*90,norm([(r()-.5)*.7,1,(r()-.5)*.7]))}
 for(const[s,k,S]of[[8230,17,190],[8700,16,220],[9180,15,180]]){const h=at(m,s);wall(s,k,S,[.12,1],(r()-.5)*40,50,norm([-h.hz,(r()-.5)*.5,h.hx]))}
 // 帯: 航路より少し下に厚く、上は薄く空ける。大きいほど遠くへ
 const zone=s=>s<BOSS-900?1-.9*smooth(WR[0]-900,WR[0]-300,s)*(1-smooth(WR[1]+100,WR[1]+700,s)):.16;
 const put=(n,R0,R1,near,far,vs,pw)=>{for(let i=0;i<n;i++){const s=(i+r())/n*(m.L-200)+100;if(r()>zone(s))continue;const R=R0*Math.pow(R1/R0,Math.pow(r(),1.6));for(let t=0;t<8;t++){const sd=r()<.5?-1:1,l=sd*(near+R+(far-near)*Math.pow(r(),pw)),g=(r()+r()+r()-1.5)*vs-.35*vs*.6,p=place(m,s,l,g);if(axisClear(p,R,s)<1)continue;if(L.some(o=>len(sub(o.p,p))<(o.R+R)*(o.shield?1.0:o.wall?.7:.9)))continue;L.push({p,q:rq(r),s:R*1.06,k:s>11100&&s<16100&&i%5!==2?11+(i*3+(i>>2))%4:s>5700&&s<11100&&R>26&&i%5<3?15+(i>>1)%4:R>105?[0,3,4,6,8,1][i%6]:i*7%8,R,at:s});break}}};
 put(46,115,250,230,1500,420,1.3);put(300,34,96,96,1050,330,1.5);put(900,10,32,82,620,230,1.55);
 // 回る街の殻に触れる岩は置かない
 const H=hab(C),iq=[-H.q[0],-H.q[1],-H.q[2],H.q[3]];return RK=L.filter(o=>{if(o.id||o.shield||o.wall)return true;const x=qrot(iq,sub(o.p,H.c)),R=Math.hypot(x[0],x[1]);return Math.hypot(Math.max(0,Math.abs(x[2])-H.w-4),Math.max(0,222-R,R-334))>o.R})}
// ---- 沈んだ艦の殻 ---- 8角形の胴。板を1枚ずつ持ち、抜けた板の穴から日が差す。絵もこの板から作る
export const SEC=s=>{const u=(s-WR[0])/(WR[1]-WR[0]);const k=smooth(.22,.40,u)*(1-smooth(.62,.80,u));return[lerp(76,42,k)+14*smooth(.8,1,u),lerp(46,29,k)+8*smooth(.8,1,u)]};
export const RIB=30;const CH_=.42; // 角を落とす割合
export const ring8=s=>{const[w,c]=SEC(s),a=w*CH_,b=c*CH_*1.2;return[[w,-c+b],[w,c-b],[w-a,c],[-w+a,c],[-w,c-b],[-w,-c+b],[-w+a,-c],[w-a,-c]]}; // [右+, 上+]
let WK=null;export function wreck(C){if(WK)return WK;const r=rng(913),m=C.main,P=[],N=Math.round((WR[1]-WR[0])/RIB);
 // 大きな裂け目: [前後の真ん中, 前後の幅, 面の番号…] 面 0=右 1=右上 2=上 3=左上 4=左 5=左下 6=下 7=右下
 const gash=[[2,3,[1,2]],[9,2.2,[0,1]],[15,1.6,[1,2]],[21,1.2,[0,1]],[26,1.7,[1,2]],[32,1.4,[0,1]],[38,2.4,[1,2,3]],[45,3.2,[0,1,2]],[51,2.6,[1,2,3]]];
 for(let i=0;i<N;i++){const s=WR[0]+i*RIB,A=ring8(s),B=ring8(s+RIB),end=i<2||i>N-3;for(let k=0;k<8;k++){const n=(k+1)%8,sp=Math.max(1,Math.round(Math.hypot(A[n][0]-A[k][0],A[n][1]-A[k][1])/26));for(let j=0;j<sp;j++){const g=gash.some(q=>q[2].includes(k)&&Math.abs(i+.5-q[0])<q[1]*(.8+.4*r())),hole=g||r()<(end?.55:.045)*(k>4?.5:1);const u0=j/sp,u1=(j+1)/sp,mix=(E,u)=>[lerp(E[k][0],E[n][0],u),lerp(E[k][1],E[n][1],u)];P.push({i,k,j,s,hole,g,a:mix(A,u0),b:mix(A,u1),c:mix(B,u1),d:mix(B,u0),r:r()})}}}
 const w=(q,s)=>place(m,s,q[0],q[1]);for(const p of P)p.w=[w(p.a,p.s),w(p.b,p.s),w(p.c,p.s+RIB),w(p.d,p.s+RIB)];return WK=P}
// ---- 回る街 ---- 航路が真ん中を抜ける巨大な輪。輪は回っても外形が変わらないので、影は1つの筒として地図に入れる
let HB=null;export const hab=C=>{if(HB)return HB;const m=C.main,s=6480,h=at(m,s);return HB={s,c:place(m,s,14,6),q:qmul(qlook([h.hx,0,h.hz],0),qmul(qaxis([0,1,0],.20),qaxis([1,0,0],.07))),R0:238,R1:264,w:57}};
// ---- 恒星から見た奥行きの地図 ---- 1マス CELL m。段0=動かない物 段1=割れる岩(番号つき)
export const CELL=4;let SM=null;
export function sunmap(C){if(SM)return SM;const R=rocks(C),W=wreck(C),LV=[0,1,2,3,4].map(n=>n>2?SHAPES.map((_,k)=>null):null);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;const bb=(u,v,r)=>{u0=Math.min(u0,u-r);u1=Math.max(u1,u+r);v0=Math.min(v0,v-r);v1=Math.max(v1,v+r)};
 for(const o of R)bb(dot(o.p,SX),dot(o.p,SY),o.s*1.3);for(const p of W)for(const q of p.w)bb(dot(q,SX),dot(q,SY),8);u0=Math.floor(u0/CELL)*CELL;v0=Math.floor(v0/CELL)*CELL;const w=Math.ceil((u1-u0)/CELL/8)*8,h=Math.ceil((v1-v0)/CELL),A=new Float32Array(w*h*2).fill(-1e6),I=new Uint8Array(w*h);
 // 三角形を塗る。いちばん恒星に近い奥行きだけ残す
 const tri=(a,b,c,id)=>{const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])-.5)),D=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(D)<1e-9)return;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const X=x+.5,Y=y+.5,s=((b[0]-X)*(c[1]-Y)-(b[1]-Y)*(c[0]-X))/D,t=((c[0]-X)*(a[1]-Y)-(c[1]-Y)*(a[0]-X))/D,q=1-s-t;if(s<0||t<0||q<0)continue;const z=s*a[2]+t*b[2]+q*c[2],k=(id?w*h:0)+y*w+x;if(z>A[k]){A[k]=z;if(id)I[y*w+x]=id}}};
 const pr=p=>[(dot(p,SX)-u0)/CELL,(dot(p,SY)-v0)/CELL,dot(p,SUN)];
 for(const o of R){const n=o.R>100?4:3,V=LV[n][o.k]||=verts(o.k,n),Q=V.map(v=>pr(mad(o.p,qrot(o.q,v),o.s)));for(const f of ico(n).F)tri(Q[f[0]],Q[f[1]],Q[f[2]],o.id)}
 {const H=hab(C),n=96,P=(i,R,z)=>{const a=i/n*6.283185;return pr(add(H.c,qrot(H.q,[Math.sin(a)*R,Math.cos(a)*R,z])))},qd=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d)};for(let i=0;i<n;i++){qd(P(i,H.R1,-H.w),P(i+1,H.R1,-H.w),P(i+1,H.R1,H.w),P(i,H.R1,H.w));for(const z of[-H.w,H.w])qd(P(i,H.R0,z),P(i+1,H.R0,z),P(i+1,H.R1,z),P(i,H.R1,z))}}
 for(const p of W)if(!p.hole){const Q=p.w.map(pr);tri(Q[0],Q[1],Q[2]);tri(Q[0],Q[2],Q[3])}
 return SM={u0,v0,w,h,A,I}}
// 日なた=1 影=0。シェーダーの farSh と同じ式: まわり4マスを1つずつ比べて(±6mでなだらかに)から混ぜる。off=割れた岩の番号の集まり(ビット)
const ramp=d=>sat((d+9)/12);
export function lit(C,p,off=0){const M=sunmap(C),x=(dot(p,SX)-M.u0)/CELL-.5,y=(dot(p,SY)-M.v0)/CELL-.5,z=dot(p,SUN),i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;let s=0;for(let b=0;b<2;b++)for(let a=0;a<2;a++){const X=i+a,Y=j+b,w=(a?fx:1-fx)*(b?fy:1-fy);if(X<0||Y<0||X>=M.w||Y>=M.h){s+=w;continue}const k=Y*M.w+X,id=M.I[k];let l=ramp(z-M.A[k]);if(id&&!(off>>id&1))l=Math.min(l,ramp(z-M.A[M.w*M.h+k]));s+=w*l}return s}
// ---- 旗艦 ---- 全長600m。体の座標 x=前 y=上 z=右 を、箱の集まりで持つ。影の判定も絵の外形もこの箱から作る
export const HULL=[ // [真ん中, 半分の大きさ, 前後どちらの半分か 0=艦尾側 1=艦首側]。立体(assets/boss/flagship)の寸法から
 [[-92,-8,-6],[76,38,46],0],[[-222,-6,0],[52,48,54],0],[[-280,-10,0],[22,36,50],0],[[-176,62,0],[42,34,24],0],[[-222,57,33],[46,26,9],0],[[-222,57,-33],[46,26,9],0],[[-212,-74,20],[44,22,10],0],[[-212,-74,-20],[44,22,10],0],
 [[-14,-15,0],[18,27,29],0],[[72,-15,0],[84,30,38],1],[[186,-17,0],[42,28,34],1],[[258,4,0],[42,9,20],1],[[258,-39,0],[42,9,20],1]];
// 点pから恒星へ向かう線が、姿勢 [位置,前,上] の箱を何m通るか。20mから影になり始め、60mで真っ暗(シェーダーの shipSh と同じ式)
export function litShip(p,T){let L=0;for(let h=0;h<2;h++){const q=T[h];if(!q)continue;const F=q[1],U=q[2],Rr=cross(F,U),d=sub(p,q[0]),o=[dot(d,F),dot(d,U),dot(d,Rr)],r=[dot(SUN,F),dot(SUN,U),dot(SUN,Rr)];for(const[c,e,s]of HULL){if(s!==h)continue;let a=0,b=1e9;for(let i=0;i<3;i++){const k=Math.abs(r[i])<1e-5?1e-5:r[i],t0=(c[i]-e[i]-o[i])/k,t1=(c[i]+e[i]-o[i])/k;a=Math.max(a,Math.min(t0,t1));b=Math.min(b,Math.max(t0,t1))}L+=Math.max(0,b-a)}}return 1-smooth(20,60,L)}
// ---- 当たり ---- 岩は楕円体、艦の中は8角形の筒
let GH=null;export function rockDist(C,p,d){if(!GH){GH=new Map();for(const o of rocks(C)){const R=o.s*1.1,a=v=>Math.floor(v/160);for(let x=a(o.p[0]-R);x<=a(o.p[0]+R);x++)for(let z=a(o.p[2]-R);z<=a(o.p[2]+R);z++){const k=x*99991+z;GH.has(k)||GH.set(k,[]);GH.get(k).push(o)}}}
 const L=GH.get(Math.floor(p[0]/160)*99991+Math.floor(p[2]/160));if(L)for(const o of L){const w=sub(p,o.p);if(Math.abs(w[1])>o.s+d)continue;const sc=SHAPES[o.k].sc,x=qrot([-o.q[0],-o.q[1],-o.q[2],o.q[3]],w),k=Math.hypot(x[0]/sc[0],x[1]/sc[1],x[2]/sc[2])/o.s,e=(k-.96)*o.s*Math.min(...sc);if(e<d)d=e}return d}
