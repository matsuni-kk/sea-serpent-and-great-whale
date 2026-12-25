// 計時ゲート・遮断板・羽根車・機雷・岩・氷・風車の羽根・ミサイル・破片の形と、距離で切り替える描画一覧。
import{Kit,rx,ry,rz}from'./kit.js';import{PM,setPiece}from'./layout.js';import{rng,norm,cross,dot,sub,add,mul,mad,lerp,clamp,qaxis,qmul,qlook,qrot}from'./math.js';import{at,place}from'./course.js';import{n3}from'./noise.js';
const T=Math.PI*2,scale=(M,k)=>{for(let o=0;o<M.v.length;o+=9)for(let i=0;i<3;i++)M.v[o+i]*=k;return M},ring=(c,s)=>[Math.cos(c)*s,Math.sin(c)*s];
// ---- 遮断板(実寸6倍)。x=厚み y=上 z=横 ----
export function panel(kind,far){const M=new Kit();M.fine=!far;
 if(far){M.cb([0,0,0],[.075,.99,.99],80,.05);for(const s of[-1,1]){if(kind===0){M.cb([s*.085,0,0],[.02,.58,.50],82,.03);for(const y of[-.40,.40])M.cb([s*.10,y,0],[.02,.05,.46],81,.01);M.cb([s*.10,0,0],[.02,.05,.18],83,.01)}else if(kind===1){for(const y of[-.76,.76])M.cb([s*.085,y,0],[.02,.055,.72],81,.01);for(const z of[-.34,.34])M.cb([s*.10,0,z],[.02,.09,.08],83,.01)}else if(kind===2)M.lathe([s*.075,0,0],[s,0,0],[[0,.55],[.02,.53],[.03,0]],81,10);else M.lathe([s*.075,0,0],[s,0,0],[[0,.24],[.02,.22],[.03,0]],81,6);for(const y of[-1,1])for(const z of[-1,1])M.cb([s*.10,y*.84,z*.84],[.02,.075,.075],83,.01)}return M.out()}
 for(const s of[-1,1]){M.cb([0,s*.93,0],[.095,.085,.83],82,.018);M.cb([0,0,s*.93],[.095,.83,.085],82,.018)}
 // 四隅の連結錠
 for(const y of[-1,1])for(const z of[-1,1]){const c=[0,y*.875,z*.875];M.lathe([-.125,c[1],c[2]],[1,0,0],[[0,0],[0,.10],[.02,.115],[.23,.115],[.25,.10],[.25,0]],82,8,1,.3927);for(const s of[-1,1]){M.lathe([s*.125,c[1],c[2]],[s,0,0],[[0,.062],[.012,.058],[.012,.036]],86,14);M.lathe([s*.125,c[1],c[2]],[s,0,0],[[.004,.036],[.02,.026],[.024,0]],83,12);for(let k=0;k<4;k++){const a=k*T/4+.785;M.bolt([s*.125,c[1]+Math.cos(a)*.088,c[2]+Math.sin(a)*.088],[s,0,0],.012,82,.012)}}}
 M.cb([0,0,0],[.045,.83,.83],80,.01);
 for(const s of[-1,1]){const X=.045*s;
  if(kind===0){ // 斜めの装甲を重ねた盾
   const O=[[-.34,-.70],[.34,-.70],[.62,-.42],[.62,.42],[.34,.70],[-.34,.70],[-.62,.42],[-.62,-.42]],I=O.map(p=>[p[0]*.82,p[1]*.86]);for(let k=0;k<8;k++){const n=(k+1)%8,a=O[k],b=O[n],c=I[n],d=I[k],P=[[X,a[1],a[0]],[X,b[1],b[0]],[X+s*.055,c[1],c[0]],[X+s*.055,d[1],d[0]]];let N=norm(cross(sub(P[1],P[0]),sub(P[2],P[0])));if(N[0]*s<0)N=mul(N,-1);M.face(P,82,[[0,0],[.5,0],[.45,.1],[.05,.1]],N)}
   M.face(I.map(p=>[X+s*.055,p[1],p[0]]),80,I,[s,0,0]);for(const y of[-.40,.40])M.cb([X+s*.062,y,0],[.012,.045,.46],81,.006);for(const z of[-.36,.36])M.cb([X+s*.066,0,z],[.016,.30,.05],82,.012);M.cb([X+s*.075,0,0],[.025,.15,.24],86,.012);M.cb([X+s*.102,0,0],[.006,.03,.18],83,.003);for(const z of[-.72,.72])for(const y of[-.45,0,.45])M.cb([X+s*.02,y,z],[.022,.035,.075],82,.008);for(let k=0;k<8;k++)M.bolt([X+s*.055,I[k][1]*.93,I[k][0]*.93],[s,0,0],.018,82,.016)}
  else if(kind===1){ // 風を抜く鎧戸
   for(let k=0;k<8;k++)M.cb([X+s*.03,-.63+k*.18,0],[.012,.10,.66],80,.006,rz(s*.62));for(const z of[-.68,0,.68])M.cb([X+s*.035,0,z],[.035,.78,.035],82,.01);for(const y of[-.76,.76])M.cb([X+s*.03,y,0],[.03,.055,.72],81,.01);for(const z of[-.34,.34]){M.cb([X+s*.075,0,z],[.02,.16,.10],81,.01);M.cb([X+s*.098,0,z],[.005,.025,.07],83,.003)}}
  else if(kind===2){ // 円い耐圧扉
   M.lathe([X,0,0],[s,0,0],[[0,.68],[.045,.66],[.06,.62],[.06,.55]],82,32);M.lathe([X,0,0],[s,0,0],[[.06,.55],[.035,.53],[.05,.40],[.085,.22],[.085,0]],81,32);for(let k=0;k<12;k++){const a=k/12*T;M.bolt([X+s*.06,Math.cos(a)*.60,Math.sin(a)*.60],[s,0,0],.024,82,.02)}M.lathe([X+s*.105,0,0],[s,0,0],[[0,.17],[.018,.17],[.018,.145],[0,.145]],101,20);for(let k=0;k<3;k++)M.cb([X+s*.112,0,0],[.008,.15,.014],101,.004,rx(k*T/6));M.lathe([X+s*.085,0,0],[s,0,0],[[0,.05],[.04,.04],[.045,0]],83,12);for(const y of[-.28,.28])M.cb([X+s*.04,y,.70],[.04,.09,.09],86,.012);for(const z of[-.70,.70])for(const y of[-.70,.70])M.cb([X+s*.012,y,z],[.012,.09,.09],81,.005)}
  else{ // 波板と筋交い
   const n=13;for(let k=0;k<n;k++){const z=(k-(n-1)/2)*.123;M.prism([[0,-.05],[0,.05],[.035,.03],[.035,-.03]],-.78,.78,80,(a,b,y)=>[X+s*a,y,z+b])}const L=1.02;for(const q of[-1,1])M.cb([X+s*.055,0,0],[.022,L,.045],82,.01,rx(q*.785));M.lathe([X+s*.05,0,0],[s,0,0],[[0,.24],[.05,.24],[.065,.21],[.065,0]],81,6);M.lathe([X+s*.115,0,0],[s,0,0],[[0,.05],[.012,.04],[.014,0]],83,12);for(let k=0;k<6;k++){const a=k/6*T;M.bolt([X+s*.115,Math.cos(a)*.15,Math.sin(a)*.15],[s,0,0],.02,82,.016)}}
  // 注意書きの銘板と表示
  M.cb([X+s*.012,-.78,kind===2?0:.0],[.012,.035,.16],85,.004);M.text(['NO.4 LOCK','VENT','HATCH','BLAST'][kind],[X+s*.026,-.78,0],[0,0,-s],[0,1,0],.042,1)}
 return M.out()}
// 安全な隙間に面した縁へ付ける案内灯(z=+1の辺)。壁の柱や坑道の灯より青白い
export function guide(){const M=new Kit();M.fine=true;M.cb([0,0,1.0],[.11,.98,.045],86,.012);for(let k=0;k<4;k++){const y=-.72+k*.48;for(const s of[-1,1]){M.cb([s*.10,y,1.0],[.03,.17,.036],85,.01);M.cb([s*.132,y,1.0],[.004,.135,.018],84,.002)}}return M.out()}
// ---- 羽根車。4つの部品が半径方向につながって1枚の翼になる。z=外向き ----
const SEG=8.6,BS=4.6;const chord=r=>r<12?lerp(3.2,5.0,clamp((r-3)/9,0,1)):lerp(5.0,3.0,(r-12)/28),pit=r=>Math.atan(13/(r+4))*.95+.10;
export function blade(k){const M=new Kit(),c0=8+k*SEG,r0=k?c0-SEG/2+.03:3.0,r1=k===3?39.6:c0+SEG/2-.03,J=8,I=22,P=[];const sec=r=>{const c=chord(r),p=pit(r),th=lerp(.24,.09,clamp((r-3)/30,0,1)),o=[];for(let i=0;i<=I;i++){const t=i/I*2,u=t<1?1-t:t-1,s=t<1?1:-1,q=.5*(1-Math.cos(u*Math.PI)),y=5*th*(.2969*Math.sqrt(q)-.126*q-.3516*q*q+.2843*q**3-.1036*q**4)*s+.05*4*q*(1-q),a=(q-.38)*c,b=y*c;o.push([(a*Math.sin(p)+b*Math.cos(p))/BS,(a*Math.cos(p)-b*Math.sin(p))/BS,(r-c0)/BS])}return o};
 for(let j=0;j<=J;j++)P.push(sec(lerp(r0,r1,j/J)));M.grid(P,88,(j,i)=>[(i/I*2<1?1-i/I*2:i/I*2-1)*2,lerp(r0,r1,j/J)],false,true);
 {const v=M.v,mid=[0,0,0];for(let o=0;o<v.length;o+=9){} // 法線の向きを断面の外側へそろえる
  let s=0;const c=P[4].reduce((a,p)=>add(a,p),[0,0,0]).map(x=>x/P[4].length),o=(4*(I+1)+5)*9;s=(v[o]-c[0])*v[o+3]+(v[o+1]-c[1])*v[o+4];if(s<0)for(let q=0;q<v.length;q+=9)for(let i=3;i<6;i++)v[q+i]*=-1}
 for(const[R,s]of[[P[0],-1],[P[J],1]]){const e=R.slice(0,I);M.face(e,107,e.map(p=>[p[0]*BS,p[1]*BS]),[0,0,s])}
 const z=r=>(r-c0)/BS;if(k<3){for(const s of[-1,1]){const p=pit(r1),R=rz(-p+Math.PI/2);M.cb([0,0,z(r1-.25)],[.05,.24,.05],82,.02,rz(-p))}}
 if(k===0){M.lathe([0,0,z(1.6)],[0,0,1],[[0,.42],[.32,.40],[.5,.26],[.72,.20]],82,20)}
 if(k===3){M.cb([0,0,z(39.75)],[.42,.52,.05],82,.02);for(const s of[-1,1])M.cb([s*.44,0,z(39.7)],[.03,.30,.04],83,.01)}
 return M.out()}
export function hub(){const M=new Kit();M.lathe([0,0,0],[1,0,0],[[-3.6,0],[-3.4,.7],[-2.7,1.6],[-1.7,2.3],[-1.6,2.55],[1.6,2.55],[1.7,2.3],[2.7,1.6],[3.4,.7],[3.6,0]],82,32);for(const s of[-1.62,1.62])M.lathe([s,0,0],[1,0,0],[[-.14,2.5],[-.14,2.72],[.14,2.72],[.14,2.5]],81,32);for(let k=0;k<12;k++){const a=k/12*T;for(const s of[-1,1])M.bolt([s*1.95,Math.cos(a)*2.0,Math.sin(a)*2.0],[s*.8,Math.cos(a)*.6,Math.sin(a)*.6],.15,82,.2)}for(const s of[-1,1])M.lathe([s*3.5,0,0],[s,0,0],[[0,.42],[.22,.36],[.3,0]],83,14);return M.out()}
// ---- 機雷。切頂二十面体の装甲板32枚・自由輪・噴射口・触角 ----
const ICO=(()=>{const t=(1+Math.sqrt(5))/2;return{V:[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm),F:[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]}})();
const plate=(M,cs,r,m,k)=>{const c=norm(cs.reduce((a,p)=>add(a,p),[0,0,0])),x=norm(cross(c,Math.abs(c[1])>.9?[1,0,0]:[0,1,0])),y=cross(c,x),O=cs.map(p=>mul(norm(add(mul(norm(p),1-.045),mul(c,.045))),r*.965)),I=cs.map(p=>mul(norm(add(mul(norm(p),1-.15),mul(c,.15))),r));for(let i=0;i<cs.length;i++){const n=(i+1)%cs.length;let N=norm(cross(sub(O[n],O[i]),sub(I[n],O[i])));if(dot(N,O[i])<0)N=mul(N,-1);M.face([O[i],O[n],I[n],I[i]],m,[[0,0],[.3,0],[.28,.06],[.02,.06]],N)}
  const o=M.vert(mul(c,r*1.012),c,m,k,.5),b=M.n;for(const p of I)M.vert(p,norm(add(c,mul(norm(p),1))),m,k+dot(p,x),.5+dot(p,y));for(let i=0;i<cs.length;i++)M.tri(o,b+i,b+(i+1)%cs.length)};
export function mine(far){const M=new Kit();const{V,F}=ICO;M.fine=!far;if(far){for(const f of F)plate(M,f.map(i=>V[i]),.80,89,0)}else{
  M.lathe([0,-.73,0],[0,1,0],[...Array(13)].map((_,k)=>{const a=k/12*Math.PI;return[.73-Math.cos(a)*.73,Math.sin(a)*.73]}),86,28);
  V.forEach((v,i)=>{const nb=V.filter(w=>w!==v&&dot(v,w)>.4),x=norm(cross(v,nb[0])),y=cross(v,x);nb.sort((a,b)=>Math.atan2(dot(a,y),dot(a,x))-Math.atan2(dot(b,y),dot(b,x)));plate(M,nb.map(n=>norm(add(mul(v,2),n))),.80,89,i)});
  F.forEach((f,i)=>{const[a,b,c]=f.map(q=>V[q]);plate(M,[[a,b],[b,a],[b,c],[c,b],[c,a],[a,c]].map(([p,q])=>norm(add(mul(p,2),q))),.80,89,12+i)});
  // 触角(接触信管)と目
  V.forEach((v,i)=>{M.lathe(mul(v,.79),v,[[0,.12],[.03,.115],[.05,.075],[.07,.045],[.22,.030],[.235,.05],[.27,.045],[.29,0]],82,14);if(i%2)M.lathe(mul(v,.995),v,[[0,.034],[.018,.034],[.03,.02],[.032,0]],90,10)});
  for(let k=0;k<20;k+=5){const c=norm(F[k].reduce((a,q)=>add(a,V[q]),[0,0,0]));M.lathe(mul(c,.80),c,[[0,.15],[.05,.14],[.05,.105],[.02,.10]],82,18);M.lathe(mul(c,.80),c,[[.02,.10],[.05,.07],[.062,0]],108,18);M.lathe(mul(c,.862),c,[[0,.026],[.006,.02],[.008,0]],90,10)}}
 // 姿勢を保つ輪と4基の噴射器
 M.lathe([0,0,0],[0,1,0],[[-.055,.90],[-.075,.955],[-.055,1.01],[.055,1.01],[.075,.955],[.055,.90],[-.055,.90]],82,far?18:48);if(!far){M.lathe([0,0,0],[0,1,0],[[-.012,1.012],[.012,1.012]],90,48);for(let k=0;k<4;k++){const a=k*T/4+.4,c=[Math.cos(a)*1.0,0,Math.sin(a)*1.0],R=ry(-a);M.cb(c,[.085,.10,.15],80,.02,R);for(const s of[-1,1]){M.lathe([c[0],s*.10,c[2]],[0,s,0],[[0,.045],[.045,.06],[.045,.045],[.0,.03]],86,12)}M.cb([Math.cos(a)*.86,0,Math.sin(a)*.86],[.07,.035,.05],82,.01,R)}}
 return M.out()}
// ---- 割れた岩: 平面で切り出した多面体。稜からの距離を uv.x に持たせ、欠けと擦れを描く ----
function facets(seed,np,el,rough,edge,fine){const r=rng(seed),pl=[];for(let k=0;k<np;k++){let n;do n=[r()*2-1,r()*2-1,r()*2-1];while(Math.hypot(...n)>1||Math.hypot(...n)<.2);n=norm(n);pl.push([n,(.74+r()*.24)*Math.hypot(n[0]*el[0],n[1]*el[1],n[2]*el[2])])}for(const n of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])pl.push([norm(add(n,[r()*.5-.25,r()*.5-.25,r()*.5-.25])),.93*Math.abs(dot(n,el))]);
 const polys=[];for(const[n,d]of pl){const x=norm(cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),y=cross(n,x),c=mul(n,d);let P=[[-3,-3],[3,-3],[3,3],[-3,3]].map(([a,b])=>add(c,add(mul(x,a),mul(y,b))));for(const[m,e]of pl){if(m===n)continue;const Q=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],u=dot(a,m)-e,v=dot(b,m)-e;if(u<=0)Q.push(a);if((u<0&&v>0)||(u>0&&v<0))Q.push(mad(a,sub(b,a),u/(u-v)))}P=Q;if(P.length<3)break}
   const Q=P.filter((p,i)=>Math.hypot(...sub(p,P[(i+1)%P.length]))>1e-4);if(Q.length>2)polys.push([n,Q])}
 const M=new Kit(),dsp=p=>{const l=Math.hypot(...p)||1,n=norm(p);const s=(p[1]*1.0+p[0]*.25+n3(p[0]*1.5+seed,p[1]*1.5,p[2]*1.5)*.3)*5.5,f=s-Math.floor(s);return mad(p,n,(n3(p[0]*3+seed,p[1]*3,p[2]*3)*.075+n3(p[0]*8,p[1]*8+seed,p[2]*8)*.03-(f<.16?(.16-f)*.16:0))*rough)};
 const G=fine===0?[0,1]:fine?[0,.05,.16,.38,.68,1]:[0,.08,1],el_=fine===0?9:fine?.13:.4;for(const[n,P]of polys){const c=mul(P.reduce((a,p)=>add(a,p),[0,0,0]),1/P.length),E=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],swap=a[0]+a[1]*1.7+a[2]*2.3>b[0]+b[1]*1.7+b[2]*2.3,[A,B]=swap?[b,a]:[a,b],k=Math.max(1,Math.ceil(Math.hypot(...sub(b,a))/el_));for(let q=0;q<k;q++){const t=swap?1-q/k:q/k;E.push(mad(A,sub(B,A),t))}}
  const W=E.length,b=M.n,e=.02,x=norm(cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),y=cross(n,x),size=Math.min(...E.map(p=>Math.hypot(...sub(p,c))));for(const g of G)for(const p0 of E){const p=mad(p0,sub(c,p0),g),q=dsp(p),u=sub(dsp(mad(p,x,e)),dsp(mad(p,x,-e))),v=sub(dsp(mad(p,y,e)),dsp(mad(p,y,-e)));let N=norm(cross(u,v));if(dot(N,n)<0)N=mul(N,-1);if(g===0)N=norm(add(N,mul(norm(p),edge)));M.vert(q,N,104,Math.min(1,g*size*3),0)}
  for(let g=0;g<G.length-1;g++)for(let i=0;i<W;i++){const a=b+g*W+i,d=b+g*W+(i+1)%W;M.i.push(a,d,a+W,d,d+W,a+W)}}
 return M}
export function rock(seed,mat,fine){const ice=mat===105,M=facets(seed,ice?11:15,ice?[.92,1.12,.86]:[1.08,.92,1.0],ice?.35:1,ice?.25:.6,fine);for(let o=6;o<M.v.length;o+=9)M.v[o]=mat;return M.out()}
// 詰め岩。面を多くして角の飛び出しを抑え、当たりの球いっぱいまで大きく置けるようにする
export function filler(mat){const M=facets(mat===105?91:83,46,[1.0,.97,1.02],mat===105?.35:1,.35,0);for(let o=6;o<M.v.length;o+=9)M.v[o]=mat;return M.out()}
const Y=[0,1,0],X=[1,0,0];
// 落石の隙間を埋める小岩のひとかたまり。親の岩と一緒に壊れる
export function scree(seed,mat,n=8,fine=false){const O=new Kit();for(let k=0;k<n;k++){const R=facets(seed+k*7,9,[1.15,.8,1],.8,.5,fine),h=q=>{const v=Math.sin((seed+k*13+q*31)*12.9898)*43758.5453;return v-Math.floor(v)},a=h(1)*T,b=Math.asin(h(2)*1.7-.85),d=.66+h(3)*.30,s=.17+h(4)*h(5)*.34,m=p=>rx(h(6)*T)(ry(h(7)*T)(p)),c=[Math.cos(b)*Math.cos(a)*d,Math.sin(b)*d,Math.cos(b)*Math.sin(a)*d],b0=O.v.length/9,v=R.v;for(let o=0;o<v.length;o+=9){const p=m([v[o]*s,v[o+1]*s,v[o+2]*s]),q=m([v[o+3],v[o+4],v[o+5]]);O.v.push(p[0]+c[0],p[1]+c[1],p[2]+c[2],q[0],q[1],q[2],mat,v[o+7],v[o+8])}for(const i of R.i)O.i.push(i+b0)}return O.out()}
// 落石の見た目の並べ方。当たり(位置・数・半径)はそのままに、大きさ・向き・ずれだけを変え、外周は崩れた山の線にする
export const pile=o=>{if(o.rv)return o.rv;const ls=o.pc.map(q=>q.l),vs=o.pc.map(q=>q.v),a=Math.min(...ls),b=Math.max(...ls),c=Math.min(...vs),d=Math.max(...vs),h=(i,k)=>{const v=Math.sin((i+1)*78.233+k*37.719+o.s*.13)*43758.5453;return v-Math.floor(v)},ph=h(3,9)*6;
 return o.rv=o.pc.map((q,i)=>{const u=(q.l-a)/(b-a||1),w=(q.v-c)/(d-c||1),crest=.80+.16*Math.sin(u*5.1+ph)+.07*Math.sin(u*13+ph*2)-.30*Math.pow(Math.abs(u*2-1),2.2),side=Math.max(0,Math.abs(u*2-1)-.72)/.28,top=clamp((w-crest)/.22,0,1),out=Math.max(top,side*(.35+.65*h(i,1))),core=h(i,2);
  const sg=Math.sign(u-.5),low=clamp((.62+.22*Math.sin(w*7+ph*3+sg)-w)/.35,-1,1),z=side>.3&&!top?lerp(.76,1.16,low*.5+.5)*(.90+.2*h(i,4)):lerp(core>.72?1.42:core>.4?1.12:.84,.70+.18*h(i,4),out),dl=(h(i,5)-.5)*2.4+sg*side*(low>0?1.5*low:.9*low)-sg*2.0*top*side,dv=(h(i,6)-.5)*2.0-1.0*top-1.6*top*side,dw=(h(i,7)-.5)*3*(1-out);
  const Q=o.kind==='ice'?q.q:qmul(qaxis(Y,h(i,8)*T),qmul(qaxis([1,0,0],(h(i,9)-.5)*1.5),qaxis([0,0,1],(h(i,10)-.5)*1.3)));return{z,dl,dv,dw,Q,S:qmul(qaxis(Y,h(i,11)*T),qaxis(X,h(i,12)*T)),F:qmul(qaxis(Y,h(i,13)*T),qaxis(X,h(i,14)*T)),f:.9,n:i%2}})};
// ---- 計時ゲート ----
const strip=(M,r0,r1,x,s,mat,seg,skip)=>{for(let i=0;i<seg;i++){if(skip&&skip(i))continue;const a=i/seg*T,b=(i+1)/seg*T,p=(t,r)=>[x,Math.sin(t)*r,Math.cos(t)*r];M.face([p(a,r0),p(b,r0),p(b,r1),p(a,r1)],mat,[[a*r0,0],[b*r0,0],[b*r1,r1-r0],[a*r1,r1-r0]],[s,0,0])}};
const inner=(M,r,x0,x1,mat,seg)=>{for(let i=0;i<seg;i++){const a=i/seg*T,b=(i+1)/seg*T,p=(t,x)=>[x,Math.sin(t)*r,Math.cos(t)*r],n=t=>[0,-Math.sin(t),-Math.cos(t)],o=M.n;M.vert(p(a,x0),n(a),mat,a*r,0);M.vert(p(b,x0),n(b),mat,b*r,0);M.vert(p(b,x1),n(b),mat,b*r,x1-x0);M.vert(p(a,x1),n(a),mat,a*r,x1-x0);M.i.push(o,o+1,o+2,o,o+2,o+3)}};
const rad=(a,r,x=0)=>[x,Math.sin(a)*r,Math.cos(a)*r],turn=a=>rx(-a); // 局所z→外向き
const board=(M,c,h,s)=>{M.cb(c,[.35,h[0],h[1]],86,.12);for(const q of[-1,1]){const P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[c[0]+q*.37,c[1]+b*h[0]*.84,c[2]+a*h[1]*.92]);M.face(P,87,[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[q>0?-a:a,b]),[q,0,0])}};
export function gateOpen(far){const M=new Kit(),R=37.3;M.fine=!far;const seg=far?48:120;
 // 主環: 面取りした箱断面。外は白い外板、正面に暗い溝と細い導光灯
 M.lathe([0,0,0],[1,0,0],[[-1.0,R-1.15],[-1.35,R-.7],[-1.35,R+.75],[-.8,R+1.25],[.8,R+1.25],[1.35,R+.75],[1.35,R-.7],[1.0,R-1.15]],85,seg);inner(M,R-1.15,-1.0,-.42,85,seg);inner(M,R-1.15,.42,1.0,85,seg);inner(M,R-1.0,-.42,.42,86,seg);
 const w=far?.52:.15,at0=R-.36;for(const s of[-1,1]){if(!far)strip(M,at0-.34,at0+.34,s*1.352,s,86,seg);strip(M,at0-w,at0+w,s*(far?1.38:1.37),s,84,seg,far?null:i=>i%10===0)}
 if(!far){inner(M,R-1.04,-.12,.12,84,seg);for(let k=0;k<24;k++){const a=k/24*T+T/48;M.cb(rad(a,R+.04),[1.46,.42,1.28],82,.06,turn(a-0));for(const s of[-1,1])for(const u of[-.7,.7])M.bolt(add(rad(a,R+u),[s*1.46,0,0]),[s,0,0],.13,82,.14)}
  for(let k=0;k<12;k++){const a=k/12*T;for(const s of[-1,1]){M.cb(add(rad(a+.02,R+.42),[s*1.37,0,0]),[.05,1.1,.18],96,.02,turn(a+.02))}M.cb(rad(a,R+1.33),[.5,1.6,.14],86,.05,turn(a))}
  M.pipe([...Array(61)].map((_,i)=>rad(i/60*T,R+1.45,-.62)),.09,118,5);M.pipe([...Array(61)].map((_,i)=>rad(i/60*T,R+1.42,.62)),.12,113,5)}
 // 揚力を出す4基の縦向きダクトファン。角度を変えられる軸受けで環へつながる
 for(const a of[T*.125,T*.375,T*.625,T*.875]){const c=rad(a,R+5.4),y=c[1],z=c[2];M.lathe([0,y,z],[0,1,0],[[-1.7,2.35],[-1.75,2.6],[-1.1,2.95],[.9,3.05],[1.45,2.85],[1.6,2.6],[1.25,2.45],[-1.7,2.35]],85,far?14:36);M.lathe([0,y,z],[0,1,0],[[-1.45,0],[-1.45,2.36]],110,far?12:28);
  if(!far){M.lathe([0,y,z],[0,1,0],[[.55,.75],[1.3,.6],[1.7,0]],86,16);for(let k=0;k<9;k++){const t=k/9*T;M.cb([Math.cos(t)*1.55,y+.55,z+Math.sin(t)*1.55],[.85,.03,.26],86,.01,v=>ry(-t)(rx(.6)(v)))}for(let k=0;k<4;k++)M.cb([0,y+1.3,z],[2.5,.07,.07],82,.02,ry(k*T/8));M.lathe([0,y,z],[0,1,0],[[-.35,3.02],[-.35,3.12],[.05,3.12],[.05,3.02]],81,36);for(let k=0;k<4;k++){const t=k*T/4+.4;M.lathe([Math.cos(t)*2.9,y-1.1,z+Math.sin(t)*2.9],[Math.cos(t),-.3,Math.sin(t)],[[0,.2],[.35,.3],[.35,.2],[.1,.12]],86,10)}}
  for(const s of[-1,1]){const p=rad(a,R+1.0,s*1.05),q=rad(a,R+3.0,s*1.5);M.rod(p,q,.36,82,far?5:10);M.rod(q,[s*2.0,y,z],.30,82,far?5:10);if(!far){M.lathe(q,[1,0,0],[[-.4,.55],[.4,.55]],86,12);M.rod(rad(a+.045,R+1.1,s*.6),rad(a+.02,R+4.0,s*1.0),.13,95,8)}}}
 // 上の番号表示と計時機、左右の光電管、下の姿勢制御タンク
 board(M,[0,R+4.1,0],[2.0,4.6]);for(const z of[-3,3])M.cb([0,R+1.7,z],[.5,.9,.35],82,.06);if(!far){M.cb([0,R+6.4,0],[.9,.32,4.9],85,.1);for(const z of[-4.2,4.2])M.lathe([0,R+6.7,z],[0,1,0],[[0,.26],[.4,.24],[.55,0]],117,10);M.rod([0,R+6.6,0],[0,R+9.4,0],.07,82,6);M.lathe([0,R+8.2,0],[0,1,0],[[0,.0],[.1,.7],[.18,.7],[.5,0]],85,14)}
 for(const s of[-1,1]){M.cb([0,0,s*(R+2.6)],[1.5,2.6,1.4],85,.22);if(!far){M.cb([0,0,s*(R+4.1)],[1.0,1.7,.12],96,.03);for(const q of[-1,1]){M.lathe([q*1.5,1.0,s*(R+2.6)],[q,0,0],[[0,.62],[.3,.62],[.3,.5]],86,18);M.lathe([q*1.5,1.0,s*(R+2.6)],[q,0,0],[[.12,.5],[.24,.3],[.28,0]],108,18);M.text('IR-2',[q*1.51,-1.2,s*(R+2.6)],[0,0,-q],[0,1,0],.6,1)}for(const y of[-1.7,-.6,.6,1.7]){M.lathe([0,y,s*(R-1.0)],[0,0,-s],[[-.2,.16],[.1,.16],[.1,.1]],86,10)}}}
 M.lathe([0,-R-3.2,-3.6],[0,0,1],[[0,0],[.35,.8],[1.1,1.25],[6.1,1.25],[6.85,.8],[7.2,0]],85,far?12:28);if(!far){for(const z of[-2.2,0,2.2]){M.lathe([0,-R-3.2,z-.18],[0,0,1],[[0,1.27],[0,1.36],[.36,1.36],[.36,1.27]],82,28);M.cb([0,-R-1.6,z],[.35,.8,.25],82,.05)}for(const s of[-1,1])for(const q of[-1,1])M.lathe([q*1.2,-R-3.2,s*2.9],[q,-.3,0],[[0,.22],[.45,.36],[.45,.24],[.1,.14]],86,12);M.rod([0,-R-4.4,0],[0,-R-7.4,0],.06,82,6)}
 return scale(M,1/(34*1.12)).out()}
export function gateTunnel(far){const M=new Kit(),R=25.9,bot=-22.9;M.fine=!far;const seg=far?56:96,keep=t=>Math.sin(t)*R>bot-1.2,pr=[[-.7,R-.7],[-.95,R-.4],[-.95,R+.5],[-.6,R+.8],[.6,R+.8],[.95,R+.5],[.95,R-.4],[.7,R-.7],[.32,R-.7],[.32,R-.58],[-.32,R-.58],[-.32,R-.7],[-.7,R-.7]],mt=[85,85,85,85,85,85,85,85,86,86,86,85];
 for(let i=0;i<seg;i++){const a=i/seg*T,b=(i+1)/seg*T;if(!keep(a)&&!keep(b))continue;for(let j=1;j<pr.length;j++){const[x0,r0]=pr[j-1],[x1,r1]=pr[j],l=Math.hypot(x1-x0,r1-r0),nr=(j<9||j>11?1:1)*(x1-x0)/l,nx=-(r1-r0)/l,t=(a+b)/2;M.face([rad(a,r0,x0),rad(b,r0,x0),rad(b,r1,x1),rad(a,r1,x1)],mt[j-1],[[a*r0,0],[b*r0,0],[b*r1,l],[a*r1,l]],[nx,Math.sin(t)*nr,Math.cos(t)*nr])}
  const w=far?.36:.11,q=R-.12;for(const s of[-1,1])if(far||i%8)M.face([rad(a,q-w,s*.97),rad(b,q-w,s*.97),rad(b,q+w,s*.97),rad(a,q+w,s*.97)],84,[[a*q,0],[b*q,0],[b*q,w*2],[a*q,w*2]],[s,0,0])}
 for(let k=0;k<16;k++){const a=k/16*T+T/32;if(Math.sin(a)*R<bot)continue;if(!far){M.cb(rad(a,R+.05),[1.04,.3,.86],82,.05,turn(a));for(const s of[-1,1])M.bolt(rad(a,R+.45,s*1.04),[s,0,0],.12,82,.12)}}
 // 壁からの支え。側壁へ3本ずつ、天井へ2本。根元に定着板
 for(const e of[-1,1]){for(const[v,w,t]of[[13.5,40.5,.42],[1.5,41,.05],[-10,40.2,-.40]]){const p=[0,Math.sin(t)*(R+.6),e*Math.cos(t)*(R+.6)],q=[0,v,e*(w+.3)];for(const s of[-.6,.6])M.rod([s,p[1],p[2]],[s*1.8,q[1],q[2]],.17,82,far?5:8);if(!far){const d=sub(q,p);for(let k=0;k<6;k++){const f=(k+.2)/6,g=(k+1)/6,z=k%2?1:-1;M.rod([z*.6*(1+f*.8),p[1]+d[1]*f,p[2]+d[2]*f],[-z*.6*(1+g*.8),p[1]+d[1]*g,p[2]+d[2]*g],.07,82,5)}M.cb([0,q[1],q[2]+e*.1],[1.6,1.1,.16],82,.04);for(const a of[-1.2,1.2])for(const b of[-.7,.7])M.bolt([a,q[1]+b,q[2]-e*.06],[0,0,-e],.13,82,.16)}}
  M.rod([0,24.6,e*9.3],[0,30.2,e*12.6],.2,82,8);M.cb([0,30.1,e*12.8],[1.3,.16,.8],82,.04);
  if(!far){M.cb([0,.4,e*(R+1.7)],[1.0,1.5,.8],85,.12);for(const q of[-1,1]){M.lathe([q,1.0,e*(R+1.7)],[q,0,0],[[0,.42],[.2,.42],[.2,.32]],86,14);M.lathe([q,1.0,e*(R+1.7)],[q,0,0],[[.08,.32],[.18,0]],108,14)}}}
 board(M,[0,28.1,0],[1.35,3.3]);
 return scale(M,1/(24*1.12)).out()}
// ゴール: 海から立つ2本の塔が大環を抱え、上に表示橋を渡す
export const GOAL={l:88,top:104};
export function gateGoal(base,far){const M=new Kit(),R=66.0;M.fine=!far;const seg=far?64:180,b=-base-8;
 M.lathe([0,0,0],[1,0,0],[[-1.6,R-2.2],[-2.8,R-1.2],[-2.8,R+1.8],[-1.7,R+3.0],[1.7,R+3.0],[2.8,R+1.8],[2.8,R-1.2],[1.6,R-2.2]],85,seg);inner(M,R-2.2,-1.6,1.6,86,seg);
 for(const s of[-1,1]){strip(M,R-.9,R+1.4,s*2.82,s,86,seg);for(const q of[-.55,1.0])strip(M,R+q-(far?.6:.16),R+q+(far?.6:.16),s*2.86,s,84,seg,far?null:i=>i%15===0)}if(!far){inner(M,R-2.24,-.9,-.7,84,seg);inner(M,R-2.24,.7,.9,84,seg)}
 for(let k=0;k<36;k++){const a=k/36*T+T/72;if(far&&k%3)continue;M.cb(rad(a,R+.2),[2.95,.8,2.7],82,.14,turn(a));if(!far)for(const s of[-1,1])for(const u of[-1.7,2.0])M.bolt(rad(a,R+u,s*2.95),[s,0,0],.26,82,.26)}
 for(const e of[-1,1]){const l=e*GOAL.l,H=GOAL.top;
  // 塔: 根元が太く、海面に防舷の台座
  M.prism([[-9,b],[9,b],[7.2,-10],[5.6,H-14],[4.0,H],[-4.0,H],[-5.6,H-14],[-7.2,-10]],-5.4,5.4,85,(x,y,z)=>[x,y,l+z]);for(const s of[-1,1]){M.prism([[s*9.2,b],[s*9.9,b],[s*8.0,-10],[s*6.3,H-14],[s*4.9,H-2],[s*3.9,H-2],[s*5.4,H-14],[s*7.0,-10]],-1.5,1.5,86,(x,y,z)=>[x,y,l+z])}
  M.lathe([0,b+3,l],[0,1,0],[[0,15.5],[6.5,15.5],[7.6,14.6],[7.6,8]],103,far?12:36);if(!far)for(let k=0;k<18;k++){const a=k/18*T;M.lathe([Math.cos(a)*15.6,b+5.2,l+Math.sin(a)*15.6],[0,1,0],[[0,.0],[0,.75],[4.2,.75],[4.2,0]],118,10)}
  for(let k=0;k<(far?4:9);k++){const y=lerp(b+22,H-20,k/(far?3:8)),w=lerp(8.4,5.4,(y-b)/(H-b));M.cb([0,y,l],[w+.4,.45,5.9],82,.1);if(!far){M.cb([w*.3,y+3,l+e*5.5],[1.0,1.5,.12],102,.04);for(const s of[-1,1])M.cb([s*(w+.9),y+1.3,l],[.05,.05,5.2],101,.02)}}
  // 環を受ける腕
  for(const a of[-.62,0,.62]){const p=[0,Math.sin(a)*(R+2.6),e*Math.cos(a)*(R+2.6)],q=[0,Math.sin(a)*(R+2.6)+Math.sign(a)*7,l-e*5.2];for(const s of[-1,1]){M.rod([s*1.7,p[1],p[2]],[s*3.0,q[1],q[2]],1.05,82,far?6:14);if(!far)M.rod([s*1.7,p[1],p[2]],[-s*3.0,q[1]-3,q[2]],.35,82,8)}M.cb([0,p[1],p[2]],[3.3,2.4,1.1],86,.25,turn(e>0?a:Math.PI-a))}
  M.lathe([0,H,l],[0,1,0],[[0,2.8],[1.2,2.8],[1.6,1.0],[11,.35],[22,.12],[22,0]],86,far?6:14);for(const y of[2,22])M.lathe([y===2?3.2:0,H+y-.4,l],[0,1,0],[[0,.55],[1.0,.5],[1.3,0]],117,10);
  // 灯具(塔の面に縦に並ぶ投光器)
  for(let k=0;k<(far?3:6);k++)for(const s of[-1,1]){const y=30+k*(far?22:11);M.cb([s*(lerp(8.2,5.4,(y-b)/(H-b))+1.2),y,l-e*2.8],[.5,1.0,1.4],86,.1);M.cb([s*(lerp(8.2,5.4,(y-b)/(H-b))+1.72),y,l-e*2.8],[.05,.75,1.15],115,.02)}}
 // 表示橋: 箱トラスと市松の帯
 const y0=78,y1=90,W=GOAL.l-4;for(const s of[-1,1]){for(const y of[y0,y1])M.cb([s*3.4,y,0],[.5,.6,W],82,.12);const n=far?8:20;for(let k=0;k<n;k++){const a=-W+2*W*k/n,c=-W+2*W*(k+1)/n;M.rod([s*3.4,k%2?y0:y1,a],[s*3.4,k%2?y1:y0,c],.34,82,far?4:8)}
  M.cb([s*4.1,84,0],[.35,4.6,30],86,.15);M.text('FINISH',[s*4.5,84,0],[0,0,-s],[0,1,0],7.4,2);for(const z of[-1,1])for(let k=0;k<12;k++)for(let j=0;j<4;j++)if((k+j)%2===0)M.cb([s*4.1,80.9+j*2.05,z*(33+k*2.1)],[.25,1.0,1.02],85,.03);else if(!far)M.cb([s*4.05,80.9+j*2.05,z*(33+k*2.1)],[.2,1.0,1.02],86,.03)}
 for(const y of[y0,y1])if(!far)for(let k=0;k<=20;k++)M.cb([0,y,-W+2*W*k/20],[3.4,.18,.22],82,.04);
 return scale(M,1/(60*1.12)).out()}
// ---- 風車の羽根(半径44m)。根元は円、外へ向かって翼断面になりねじれが戻る ----
export function rotor(){const M=new Kit(),X=-4.75;for(let k=0;k<3;k++){const a=k*T/3,ca=Math.cos(a),sa=Math.sin(a),P=[],I=24,J=26,uv=[];for(let j=0;j<=J;j++){const t=Math.pow(j/J,1.15),r=1.6+t*42.6,b=clamp((t-.03)/.17,0,1),bb=b*b*(3-2*b),c=t<.2?lerp(1.9,3.7,bb):lerp(3.7,.55,Math.pow((t-.2)/.8,.86))*(t>.97?1-(t-.97)*16:1),th=lerp(1,lerp(.34,.15,t),bb),tw=.36*Math.pow(1-t,2)+.02,row=[];for(let i=0;i<=I;i++){const w=i/I*T,q=.5+.5*Math.cos(w),s=Math.sin(w)>=0?1:-1,ny=5*th*(.2969*Math.sqrt(q)-.126*q-.3516*q*q+.2843*q**3-.1036*q**4)*s,cx=lerp(Math.cos(w)*.5,(q-.32),bb)*c,cy=lerp(Math.sin(w)*.5,ny,bb)*c,lx=cy*Math.cos(tw)-cx*Math.sin(tw),lt=cx*Math.cos(tw)+cy*Math.sin(tw),pb=-t*t*1.6;row.push([X+lx+pb,r*ca-lt*sa,r*sa+lt*ca])}P.push(row);uv.push(r)}M.grid(P,106,(j,i)=>[i*.12+1000,uv[j]],false,true);const tip=P[J].slice(0,I);M.face(tip,106,tip.map(()=>[1000,44]),[0,ca,sa]);M.lathe([X,ca*1.25,sa*1.25],[0,ca,sa],[[0,1.02],[.35,1.08],[.45,.98]],82,20)}
 // 断面の外側へ法線をそろえる
 {const v=M.v,o0=9*(25*12+6);}
 M.lathe([-3.05,0,0],[-1,0,0],[[0,1.5],[.35,1.72],[1.5,1.78],[2.6,1.55],[3.5,1.05],[4.1,.45],[4.3,0]],106,32);return scale(M,1/62).out()}
// ---- ミサイル(1.7倍で描く)。-zが頭 ----
export function missile(){const M=new Kit();M.fine=true;const r=.115;M.lathe([0,0,-1.86],[0,0,1],[[0,0],[.02,.028],[.07,.055],[.15,.078]],108,24);M.lathe([0,0,-1.71],[0,0,1],[[0,.078],[.01,.083],[.10,.10],[.24,.112],[.30,r],[.62,r]],109,28);M.lathe([0,0,-1.09],[0,0,1],[[0,r],[0,r+.004],[.03,r+.004],[.03,r]],82,28);M.lathe([0,0,-1.06],[0,0,1],[[0,r],[2.42,r]],109,28);for(const z of[-.42,.30,1.02])M.lathe([0,0,z],[0,0,1],[[0,r+.001],[0,r+.0035],[.018,r+.0035],[.018,r+.001]],82,28);
 M.lathe([0,0,1.36],[0,0,1],[[0,r],[.05,r+.006],[.24,r+.002],[.30,.098],[.30,.082],[.12,.055],[.06,.05]],86,28);M.lathe([0,0,1.42],[0,0,1],[[0,0],[0,.052]],110,16);
 const fin=(a,pts,t,m)=>{const c=Math.cos(a),s=Math.sin(a);const f=(z,q,w)=>[c*q-s*w,s*q+c*w,z];const cen=pts.reduce((u,p)=>[u[0]+p[0]/pts.length,u[1]+p[1]/pts.length],[0,0]);for(const w of[-1,1]){const I=pts.map(p=>[lerp(p[0],cen[0],.14),lerp(p[1],cen[1],p[1]<r+.02?0:.14)]);M.face(I.map(p=>f(p[0],p[1],w*t)),m,I.map(p=>[p[0]*3,p[1]*3]),[-s*w,c*w,0]);for(let k=0;k<pts.length;k++){const n=(k+1)%pts.length,P=[f(...pts[k],0),f(...pts[n],0),f(...I[n],w*t),f(...I[k],w*t)];let N=norm(cross(sub(P[1],P[0]),sub(P[2],P[0])));if(dot(N,[-s*w,c*w,0])<0)N=mul(N,-1);M.face(P,82,[[0,0],[.1,0],[.1,.02],[0,.02]],N)}}};
 for(let k=0;k<4;k++){const a=k*T/4+.785;fin(a,[[.92,r],[1.18,.36],[1.36,.38],[1.42,r]],.009,109);fin(a,[[-.98,r],[-.80,.235],[-.70,.235],[-.66,r]],.007,109);fin(a,[[-.5,r],[-.36,.165],[.62,.165],[.70,r]],.006,82);const c=Math.cos(a),s=Math.sin(a);M.lathe([c*(r+.012),s*(r+.012),1.06],[0,0,1],[[-.1,0],[-.08,.02],[.18,.02],[.22,0]],86,8)}
 M.cb([0,r+.012,.3],[.016,.016,.95],82,.006);for(const z of[-.35,.75])M.cb([0,r+.03,z],[.022,.02,.05],82,.006);
 return M.out()}
// ---- 破片。大きさ1前後で作り、飛ばすときに実寸を掛ける ----
export function shards(){const o={},bent=(m,m2,seed,ribs)=>{const M=new Kit(),r=rng(seed),N=7,pts=[];for(let k=0;k<N;k++){const a=k/N*T,q=.65+r()*.5;pts.push([Math.cos(a)*q,Math.sin(a)*q])}const zf=(x,y)=>.22*x*x-.16*y*x+.10*Math.sin(x*5+seed);for(const s of[-1,1]){const b=M.n;const nz=[0,0,s];M.vert([0,0,zf(0,0)+s*.045],nz,m,0,0);for(const p of pts)for(const q of[.55,1]){const x=p[0]*q,y=p[1]*q,e=.02,g=[-(zf(x+e,y)-zf(x-e,y))/(2*e),-(zf(x,y+e)-zf(x,y-e))/(2*e),1];M.vert([x,y,zf(x,y)+s*.045],norm(mul(g,s)),m,x*3,y*3)}for(let k=0;k<N;k++){const n=(k+1)%N,a=b+1+k*2,c=b+1+n*2;M.i.push(b,a,c,a,a+1,c+1,a,c+1,c)}}for(let k=0;k<N;k++){const a=pts[k],b=pts[(k+1)%N];const P=[[...a,zf(...a)-.045],[...b,zf(...b)-.045],[...b,zf(...b)+.045],[...a,zf(...a)+.045]];M.face(P,107,[[0,0],[1,0],[1,.1],[0,.1]],norm([a[0]+b[0],a[1]+b[1],0]))}
   if(ribs){M.cb([0,.05,zf(0,0)+.1],[.62,.05,.06],m2,.02,rz(.1));for(const x of[-.4,.4])M.bolt([x,.05,.2],[0,0,1],.05,82,.05);M.pipe([[-.5,-.4,.12],[-.7,-.62,.3],[-1.0,-.6,.36]],.03,118,5)}return M.out()};
 o.dPlate=bent(80,82,3,true);o.dHaz=bent(81,82,8,true);o.dMine=bent(89,82,14,false);
 {const M=new Kit();M.cb([0,0,0],[.09,.9,.06],82,.02);M.cb([.05,-.86,0],[.16,.1,.14],107,.02);M.cb([.12,.7,.02],[.16,.05,.05],82,.02,rz(.7));M.bolt([.09,.3,0],[1,0,0],.05,82,.06);o.dBar=M.out()}
 {const M=new Kit(),P=[];for(let j=0;j<=5;j++){const y=-1+j*.4,w=.42*(1-.1*j),tw=j*.12,R=[];for(let i=0;i<=14;i++){const a=i/14*T,x=Math.cos(a)*w,z=Math.sin(a)*w*.16;R.push([x*Math.cos(tw)-z*Math.sin(tw)+j*j*.012,y+Math.sin(i*2.1)*(j===0||j===5?.12:0),x*Math.sin(tw)+z*Math.cos(tw)])}P.push(R)}M.grid(P,88,(j,i)=>[i/7,30+j],false,true);const s=(v=>v[9*(15*2+0)]*v[9*(15*2)+3])(M.v);if(s<0)for(let q=0;q<M.v.length;q+=9)for(let i=3;i<6;i++)M.v[q+i]*=-1;for(const[R,n]of[[P[0],-1],[P[5],1]]){const e=R.slice(0,14);M.face(e,107,e.map(p=>[p[0],p[2]]),[0,n,0])}o.dBlade=M.out()}
 for(const[k,m,s]of[['dIce',105,41],['dIce2',105,57],['dRock',104,63],['dRock2',104,77]]){const M=facets(s,7,m===105?[.55,1.25,.42]:[1,.7,.85],.6,.3,false);for(let q=6;q<M.v.length;q+=9)M.v[q]=m;o[k]=M.out()}
 return o}
// 登録。個別メッシュの表へ足す
// 見える岩が当たりの球の和から1.5mより外へ出ないよう、1個ずつ大きさとずれを詰める(読み込み時に1度だけ)
export function settle(lay){const P={},pts=(k,f)=>P[k]||(P[k]=(m=>{const a=new Float32Array(m.v.buffer),S=new Map();for(let q=0;q<m.n;q++){const p=[a[q*6],a[q*6+1],a[q*6+2]];S.set(p.map(x=>Math.round(x*50)).join(),p)}return[...S.values()].sort((p,q)=>Math.hypot(...q)-Math.hypot(...p)).filter((_,i,A)=>A.length<260||i<220||i%Math.ceil(A.length/220)===0)})(f()));
 for(const o of lay.obs){if(o.kind!=='rubble'&&o.kind!=='ice')continue;const V=pile(o);o.pc.forEach((q,i)=>{const v=V[i],ic=q.mesh===PM.ice,id=i%3===1?(ic?'ice2':q.mesh===PM.rock?'rock3':q.mesh):q.mesh,[,sd,mt]=ROCKS.find(r=>r[0]===id),near=o.pc.filter(b=>Math.hypot(b.l-q.l,b.v-q.v,b.w-q.w)<34);
  const lim=1.25,over=(A,Q,s,t=1)=>{let mx=-9;const c=[q.w+v.dw*t,q.v+v.dv*t,q.l+v.dl*t];for(const p of A){const r=qrot(Q,p),x=r[0]*s+c[0],y=r[1]*s+c[1],z=r[2]*s+c[2];let d=9;for(const b of near){d=Math.min(d,Math.hypot(x-b.w,y-b.v,z-b.l)-b.rad);if(d<=mx)break}if(d>mx)mx=d;if(mx>lim)break}return mx};
  const A=pts('r'+id,()=>rock(sd,mt,false)),B=pts('s'+mt+v.n,()=>scree((ic?9:5)+v.n*40,mt,ic?7:8));for(let k=0;k<16&&over(A,v.Q,q.sc*v.z)>1.15;k++){v.z*=.95;v.dl*=.88;v.dv*=.88;v.dw*=.84}
  v.k=Math.min(1.12,.42+v.z);for(let k=0;k<16&&over(B,v.S,q.sc*v.k)>1.08;k++)v.k*=.94;
  // 詰め岩: 当たりの中心に置き、岩どうしの隙間から向こうが抜けて見えるのを塞ぐ
  const G=pts('f'+mt,()=>filler(mt));v.f=1.36;for(let k=0;k<24&&over(G,v.F,q.sc*v.f,0)>1.25;k++)v.f*=.965})}}
const ROCKS=[[PM.rock,3,104],[PM.rock2,17,104],[PM.ice,29,105],['rock3',43,104],['ice2',61,105]];
export function propMeshes(mb,lay){const m={};settle(lay);for(let k=0;k<4;k++){m['pn'+k]=mb(panel(k));m['pn'+k+'F']=mb(panel(k,true));m['bl'+k]=mb(blade(k))}for(const k of[0,1]){m['sc'+k]=mb(scree(5+k*40,104));m['si'+k]=mb(scree(9+k*40,105,7));m['sc'+k+'F']=mb(scree(5+k*40,104,8,0));m['si'+k+'F']=mb(scree(9+k*40,105,7,0))}m.fr=mb(filler(104));m.fi=mb(filler(105));m.guide=mb(guide());m.hub=mb(hub());m[PM.mine]=mb(mine());m.mineF=mb(mine(true));
 ROCKS.forEach(([k,s,t])=>{m[k]=mb(rock(s,t,true));m[k+'F']=mb(rock(s,t,false))});
 m.gateO=mb(gateOpen());m.gateOF=mb(gateOpen(true));m.gateT=mb(gateTunnel());m.gateTF=mb(gateTunnel(true));const g=lay.gates[lay.gates.length-1];if(g){m.goal=mb(gateGoal(g.p[1]));m.goalF=mb(gateGoal(g.p[1],true))}m.rotor=mb(rotor());const s=shards();for(const k in s)m[k]=mb(s[k]);m[PM.panel]=m.pn0;m[PM.blade]=m.bl2;return m}
// 隙間に面した辺を1度だけ調べる
const edges=o=>{if(o.eg)return o.eg;const S=new Set(o.pc.map(q=>Math.round(q.l*2)+'_'+Math.round(q.v*2))),g=o.eg=[],l=o.pc.map(q=>q.l),v=o.pc.map(q=>q.v),L0=Math.min(...l),L1=Math.max(...l),V0=Math.min(...v),V1=Math.max(...v),has=(a,b)=>S.has(Math.round(a*2)+'_'+Math.round(b*2)),side=o.pc.length;for(const q of o.pc){const open=(a,b,out)=>!has(a,b)&&(out||[...o.pc].some(p=>Math.abs(p.v-b)<1&&(p.l-a)*(q.l-a)<0)||[...o.pc].some(p=>Math.abs(p.l-a)<1&&(p.v-b)*(q.v-b)<0));const c=Math.abs(L0+L1)>12;if(open(q.l+12.2,q.v,c&&Math.abs(q.l-L1)<1&&L1<-L0-6))g.push([q,0]);if(open(q.l-12.2,q.v,c&&Math.abs(q.l-L0)<1&&-L0<L1-6))g.push([q,Math.PI]);const cv=o.kind==='door'||o.s<8000||o.s>15000;if(open(q.l,q.v+12.2,cv&&Math.abs(q.v-V1)<1&&V1<46))g.push([q,-Math.PI/2]);if(open(q.l,q.v-12.2,Math.abs(q.v-V0)<1&&V0>-20&&V0>-8))g.push([q,Math.PI/2])}return g};
// 通れる隙間に左右で接する板(黄土色に塗り、遠くからも縁と分かるようにする)
const rim=o=>o.rim||(o.rim=new Set(edges(o).filter(([,a])=>a===0||a===Math.PI).map(e=>e[0])));
// 障害物・ゲート・風車・ミサイルの描画一覧。s=自機の道のり gate=次のゲート番号
export function drawProps(R,L,s,time,sdt,gate,missiles,jx){const by=new Map(),c=R.cam,put=(k,a)=>(by.get(k)||by.set(k,[]).get(k)).push(a);
 for(const o of L.obs){const d=o.s-s;if(!o.alive||d<-160||d>2700)continue;const y=qaxis(Y,o.yaw);let hubOn=false;
  for(let i=0;i<o.pc.length;i++){const q=o.pc[i];if(!q.a)continue;const p=[q.x,q.y,q.z],D=Math.hypot(q.x-c[0],q.y-c[1],q.z-c[2]);let k=q.mesh,Q;if(o.kind==='fan'){Q=qmul(y,qaxis(X,-(Math.atan2(q.v,q.l)+o.ang)));k='bl'+(i%4);if(i%4===0)hubOn=true}
   else if(q.mesh===PM.panel){Q=y;const a=Math.round((q.l+122)/12.2),b=Math.round((q.v+122)/12.2);k='pn'+(b%3===1?(a%3===1?2:1):(a+b)%2?0:3)+(D>420?'F':'');put(k,[p,Q,q.sc,q.tint,(i*.618)%1,rim(o).has(q)?-3:b%3===1?-1:-2]);continue}
   else{Q=qmul(y,q.q);if(q.mesh===PM.mine){Q=qmul(Q,qaxis(Y,time*.35+i));if(D>420)k='mineF'}else{const v=pile(o)[i],ic=q.mesh===PM.ice;if(i%3===1)k=ic?'ice2':q.mesh===PM.rock?'rock3':q.mesh;if(D>80)k=k+'F';const e=[q.x-o.hz*v.dl+o.hx*v.dw,q.y+v.dv,q.z+o.hx*v.dl+o.hz*v.dw];put((ic?'si':'sc')+v.n+(D>60?'F':''),[e,qmul(y,v.S),q.sc*(v.k||.7),q.tint,(i*.618)%1]);put(k,[e,qmul(y,v.Q),q.sc*v.z,q.tint,(i*.618)%1]);put(ic?'fi':'fr',[p,qmul(y,v.F),q.sc*v.f,q.tint*.92,(i*.37)%1]);continue}}
   put(k,[p,Q,q.sc,q.tint,(i*.618)%1])}
  if(hubOn)put('hub',[[o.x,o.y,o.z],qmul(y,qaxis(X,-o.ang)),1,1,0]);
  if((o.kind==='wall'||o.kind==='door')&&d<1500)for(const[q,a]of edges(o))if(q.a)put('guide',[[q.x,q.y,q.z],qmul(y,qaxis(X,a)),q.sc,1,0])}
 const d2=a=>(a[0][0]-c[0])**2+(a[0][1]-c[1])**2+(a[0][2]-c[2])**2;for(const[k,A]of by)R.batch(k,()=>{for(const[p,q,z,t,r,w]of A.sort((a,b)=>d2(a)-d2(b)))R.inst(p,q,z,p,q,z,[t,r,w||t,0])});
 const G=new Map();for(let i=0;i<L.gates.length;i++){const g=L.gates[i],d=g.s-s;if(d<-90||d>2600)continue;const D=Math.hypot(g.p[0]-c[0],g.p[1]-c[1],g.p[2]-c[2]),k=(g.finish?'goal':g.r<30?'gateT':'gateO')+(D>(g.finish?900:430)?'F':'');(G.get(k)||G.set(k,[]).get(k)).push([g,i<gate?.0:i===gate?1:.55,i+1])}
 for(const[k,A]of G)R.batch(k,()=>{for(const[g,st,n]of A){const q=qaxis(Y,g.yaw);R.inst(g.p,q,g.r*1.12,g.p,q,g.r*1.12,[st,n,1,0])}});
 if(missiles.length)R.batch('missile',()=>{for(const m of missiles)R.inst(m.p,qlook(m.v),2.1,m.pp,qlook(m.v),2.1,[14,5.2,1.6,.4])});
 const T_=L.turb.filter(t=>Math.abs(t.x-jx)<4500);if(T_.length)R.batch('rotor',()=>{for(const t of T_){const q=z=>qmul(qaxis(Y,t.yaw),qaxis(X,t.ph+z*1.7));R.inst([t.x,t.y,t.z],q(time),62,null,q(time-sdt),62)}})}
// 壊れた部品ごとの破片。[形, 実寸, 個数]
export function fragList(e){const s=e.sc;return e.mesh===PM.panel?[['dPlate',s*.42,1],['dHaz',s*.30,1],['dBar',s*.42,1]]:e.mesh===PM.blade?[['dBlade',s*.55,1],['dBlade',s*.32,1]]:e.mesh===PM.mine?[['dMine',s*.42,4],['dBar',s*.3,2]]:e.mesh===PM.ice?[['dIce',s*.34,2],['dIce2',s*.24,2]]:[['dRock',s*.36,1],['dRock2',s*.26,2]]}
