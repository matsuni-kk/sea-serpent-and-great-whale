// 門番の体の動き。keeper.js は「いつ・何をするか」、ここは「どんな形で動くか」、keeper_big.js は絵。的の場所も絵も、ここで計算した同じ節を使う
//  形(shape)=胴の行き先と、触手ぜんぶの構え。行動ごとに形を選ぶだけで、力は胴→付け根→爪の順に遅れて伝わる
//  触手は8つの点の鎖。行きたい形へばねで追いつく。胴が急に動くと水に引かれて置いていかれ、胴が止まると前へ行き過ぎる。limp=1で力が抜け、水の中を沈む
import{clamp,lerp,sat,smooth,add,sub,mul,mad,dot,norm,len,dist,cross,mix3,qaxis,qmul,qrot,qlook}from'../../math.js';import{blow,mixP,Springs,Past,spread}from'../../motion.js';
const DEG=Math.PI/180,X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],S=Math.sin;
export const N=8,LAG=.17,CORE=[0,0,-72]; // 1本の点の数・爪の先が付け根より遅れる秒・炉の場所(胴から)
// 立体の付け根(胴から見た場所。右+ 上+ 後ろ+)と、撃たれない時の寝かせた形。[付け根, 左右の角度, 1節m]
const ROOT=[[-57,-38,-43],[12.6,-41,-61],[55,-39,-48],[-34.5,-40,-61.6],[-13.3,-42.6,-71.7],[35,-40.3,-65.6],[-73.5,-43,-18],[68,-43.7,-27.7],[-70.5,-42.8,24.3]],REST=[-40,1,33,-24,-11,14,-53,62,-97],
 // 構えた時の仰角(付け根→先)と左右の角度、1節の長さ。上の3本は鎌首、下の3本は手前へ反り、横の3本は回り込んで前へ出る
 READY=[[[68,70,16,-50],[-52,2,2,-4],25],[[54,72,14,-56],[34,2,2,4],24.5],[[70,68,14,-48],[50,-6,-2,6],25],[[-34,2,40,66],[-34,-26,-4,10],19],[[-42,-14,30,72],[-14,-4,4,2],21],[[-34,2,42,64],[32,24,4,-10],19],[[30,46,20,-30],[-66,-42,14,34],30],[[-14,6,34,30],[72,40,-14,-34],30],[[-30,-20,14,40],[-84,-30,24,20],33]],
 // 大きく開いた形(吠える・放つ・振りかぶる)と、口の前へ巻き込んだ形(縮む・光をためる)。足し算で開くと真上へ立って口を隠すので、9本ぶんの形で持つ
 OPEN=[[[14,56,60,-34],[-84,-80,-34,26],24],[[-40,-8,40,34],[60,38,8,-22],20],[[24,66,44,-42],[82,74,26,-28],25],[[-26,-4,40,56],[-70,-64,-48,-14],21],[[-68,-58,-24,26],[-40,-46,-34,-8],19],[[-24,0,44,50],[66,60,46,12],21],[[8,30,46,2],[-98,-82,-50,-6],25],[[-4,20,52,12],[98,86,46,2],25],[[40,62,30,-30],[-112,-92,-62,-20],28]],
 WRAP=[[[24,58,46,-14],[-34,14,52,78],20],[[-24,30,72,64],[14,2,-10,-22],17],[[18,54,38,-22],[36,-12,-54,-80],20],[[-30,14,58,66],[-34,2,24,34],17],[[-40,4,54,74],[-8,4,10,8],16],[[-28,18,60,62],[36,0,-24,-36],17],[[10,30,18,-6],[-54,-8,30,54],20],[[2,20,14,-10],[54,10,-30,-54],20],[[58,40,-4,-30],[-62,-4,22,34],29]],
 REAR=[[[63.5,-34.6,12.5],[101.4,-43.4,28.8],[139.3,-52.2,45.1]],[[45,-36.3,39],[67,-44.4,70],[88.9,-52.5,101]],[[9.2,-34.2,59],[21.3,-41.3,95.6],[33.4,-48.4,132.2]],[[-21,-36,48.8],[-20.2,-44.4,89.5],[-19.4,-52.9,130.2]],[[-55,-34.8,50.2],[-74.3,-45.1,72.9],[-93.7,-55.4,95.6]]];
const KEY=['fwd','up','side','lean','twist','roll','lift','curl','fan','len','limp','shake','back','open','wrap'];
// 形。fwd=自機へ寄るm up side=上下左右m lean=前へ傾く度 twist=右へひねる度 roll=横に傾く度
//  lift=触手を付け根から持ち上げる度 curl=先を巻き上げる度 fan=左右へ開く割合 len=長さ limp=力の抜け shake=震え back=後ろへ吹き流される割合 open=大きく開いた形 wrap=口の前へ巻き込んだ形
export const shape=(o={})=>KEY.map(k=>o[k]??(k==='len'?1:0));
export const F={
 IDLE:shape(),
 // 弾: 引いて、銃口ごと乗り出し、撃った勢いで押し返される
 PULL:shape({fwd:-32,up:-7,lean:-11,lift:10,curl:14,fan:.12,len:.94}),SHOVE:shape({fwd:50,up:5,lean:7,lift:-6,curl:-12,fan:-.1,len:1.06}),
 PULL2:shape({fwd:-46,up:-10,lean:-18,wrap:.62,lift:6,shake:.3}),SHOVE2:shape({fwd:84,up:6,lean:14,open:.95,back:.12,len:1.08}),
 // 光: 触手を口の前へ集めて縮こまり、放つと前へ押し出しながら触手が後ろへ吹き流される
 GATHER:shape({fwd:-24,up:-6,lean:-7,open:.55,wrap:.35,shake:.15}),CLENCH:shape({fwd:-54,up:-14,lean:-16,wrap:.95,shake:1}),
 BLAST:shape({fwd:66,up:4,lean:9,open:.8,len:1.1,shake:.7,back:.7}),SPENT:shape({fwd:18,up:-16,lean:15,lift:-24,curl:-26,fan:.05,limp:.5}),
 // 溜めを止められた: のけぞって力が抜ける
 THROWN:shape({fwd:-26,up:14,lean:-21,roll:24,twist:16,open:1,limp:.6}),HANG:shape({fwd:14,up:-20,lean:11,roll:-12,twist:-6,lift:-30,curl:-20,limp:.85}),
 // 弱点が開く: 反り返って震え、前へうなだれる
 PRY:shape({fwd:24,up:12,lean:-11,roll:5,open:1.05,len:1.08,shake:1.1}),SLUMP:shape({fwd:44,up:-20,lean:12,roll:-6,lift:-30,curl:-24,limp:.6}),
 // 目を覚ます・吠える: 小さく縮んでから、ぜんぶ開いて前へ出る
 CROUCH:shape({fwd:-44,up:-24,lean:14,wrap:1,len:.9,shake:.25}),FLARE:shape({fwd:54,up:8,lean:-12,open:1,len:1.08,shake:.8}),
};
// 薙ぎ払いの形。b=払う層(1上 -1下) g=払う向き(1=右へ)
export const slapW=(b,g)=>shape({fwd:-40,up:b*10-4,side:-g*30,lean:b>0?-19:4,twist:-g*40,roll:-g*11,open:.5,wrap:.12,lift:b>0?6:0}),slapS=(b,g)=>shape({fwd:104,up:b>0?-14:12,side:g*22,lean:b>0?23:-7,twist:g*44,roll:g*17,open:.2,back:.6,len:1.05});
// 時刻ごとの形の並び。[秒, 形, 進み方] 進み方 e=だんだん速く o=だんだん遅く 無し=なめらか
export const keys=(t,L)=>{let a=L[0];if(t<=a[0])return a[1];for(let i=1;i<L.length;i++){const b=L[i];if(t<b[0]){const u=(t-a[0])/(b[0]-a[0]),k=b[2]==='e'?u*u*u*.75+u*.25:b[2]==='o'?1-(1-u)**2.6:u*u*(3-2*u);return a[1].map((v,j)=>lerp(v,b[1][j],k))}a=b}return a[1]};
export const plus=(a,b,k=1)=>a.map((v,i)=>i===9?v*lerp(1,b[i],k):v+b[i]*k);
const dirOf=(el,az)=>{const c=Math.cos(el);return[S(az)*c,S(el),-Math.cos(az)*c]};
export class Body{
 constructor(X,A){this.A=A;this.sp=new Springs(KEY.length,9,.62).set(shape());this.bp=A.slice();this.q=qlook([1,0,0],0);this.bs=1;this.t=0;this.a=[];
  for(let i=0;i<9;i++)this.a.push({i,el:new Springs(9,11,.72).set(this.rest(i)),past:new Past(.6),P:null,V:null,seg:10,k:0});this.r=REAR.map(p=>({p,P:null,V:null}))}
 rest(i){return[-24,-17,-19,-26,REST[i],REST[i],REST[i],REST[i],10.6]}
 // 撃った・撃たれた勢い。[前後,上下,左右](m/秒) と傾き(度/秒)
 push(v,lean=0,roll=0,twist=0){const s=this.sp;s.push(0,v[0]);s.push(1,v[1]);s.push(2,v[2]);s.push(3,lean);s.push(4,twist);s.push(5,roll)}
 W(v){return add(this.bp,qrot(this.q,mul(v,this.bs)))}
 // T=今の形 w=追いつく速さ o={yaw 向き, lead:{i,el,az,seg,k,h,pull} 打つ1本, on:i=>構えの割合0..1, cut:i=>外れてからの秒(0=付いている), gaze:ひねりの足し(度)}
 step(dt,X,T,w,z,o){this.t+=dt;const t=this.t,x=this.sp.step(T,dt,w,z),sk=x[11],c=Math.cos(o.yaw),s=S(o.yaw),d=[c,0,s],r=[-s,0,c],cr=o.crush||0;
  // 待機の息: 4.2秒に1度、胴が水を押して一気に浮き、残りの時間でゆっくり沈む。触手は胴に遅れて閉じ、沈む間にまた開く。左右へも流れ、鎖に引かれて傾く
  const br=(o.calm??1)*(1-.8*sat(x[10])),ph=t/4.2%1,kk=smooth(0,.20,ph)*(1-smooth(.20,1,ph));this.kk=br*kk;const up=x[1]+br*(17*kk-7+2*S(t*.53)),sd=x[2]+br*12*S(t*.47+1),n=sk*S(t*71)*.9+sk*S(t*47+2)*.8;
  this.bs=1-.24*cr;this.d=d;this.r_=r;this.bp=add(add(this.A,add(mul(d,x[0]+n*.7),mul(r,sd))),[0,up-4+n*.6,0]);
  this.q=qmul(qlook(d,0),qmul(qaxis(Y_,-(x[4]+(o.gaze||0)+br*2.4*S(t*.47+.2))*DEG),qmul(qaxis(X_,-(x[3]+br*(1.5-6*kk)+n*.5)*DEG),qaxis(Z_,(x[5]+br*4*S(t*.47-.5)+(o.bank||0)+n*.6)*DEG))));
  for(const a of this.a)this.arm(a,dt,x,o);this.rear(dt,x)}
 arm(a,dt,x,o){const i=a.i,g=REST[i]<0?-1:1,t=this.t,on=o.on(i),L=o.lead&&o.lead.i===i?o.lead:null,k=L?L.k:0,cut=o.cut(i),q=1-k,R=this.rest(i),Y=READY[i],ph=i*2.399;
  // 9本が同時に揺れない。2〜3本ずつ順に大きくうねり、ほかはほとんど止まっている
  const act=smooth(.25,.95,S(t*.58+ph)),A=(6+24*act)*(on>.5?i<3?.75:i>5?1.35:.85:1),fl=a.fl=Math.max(0,(a.fl||0)-dt*(.5+2.2*(a.fl||0))),fan=x[8],op=clamp(x[13],-.1,1.12),wr=clamp(x[14],-.1,1.1),kk=this.kk*(1-op)*(1-wr),T=[];
  for(let j=0;j<4;j++){let e=lerp(R[j],Y[0][j],on),z=lerp(R[4+j],Y[1][j],on);e=lerp(lerp(e,OPEN[i][0][j],op),WRAP[i][0][j],wr);z=lerp(lerp(z,OPEN[i][1][j],op),WRAP[i][1][j],wr);T[j]=e+q*(x[6]*[1,.95,.7,.45][j]+x[7]*[0,.35,.9,1.35][j]*(on>.5&&i<3&&op<.5?-1:1)+A*[.3,.7,1,1.1][j]*S(t*1.15-j*.95+ph)+act*(1-on)*[26,16,8,-14][j]+kk*[-16,-20,-14,-6][j]+fl*[2,14,44,78][j]);
   const f=fan>0?z+(g*(i===1?55:100)-z)*fan*[.75,.7,.6,.5][j]:z+(-g*8-z)*-fan*[.35,.7,1,1.1][j];T[4+j]=f+q*A*.5*S(t*.83-j*.8+ph*1.7)}
  T[8]=lerp(lerp(lerp(R[8]*(1+.22*(1-on)),Y[2],on),OPEN[i][2],op),WRAP[i][2],wr)*x[9]*(1-.22*fl);if(L)for(let j=0;j<4;j++){T[j]=lerp(T[j],L.el[j],k);T[4+j]=lerp(T[4+j],L.az[j],k)}if(L)T[8]=lerp(T[8],L.seg,k);
  const E=a.el.step(T,dt,L?lerp(11,24,k):o.aw||8,L?.8:.62);a.past.add(E,dt);const seg=a.seg=E[8]*this.bs,lag=u=>u*LAG*(L?1:1.5);
  // 行きたい形: 付け根から角度をたどる。先ほど少し前の角度を使うので、力が先へ流れる
  const root=this.W(ROOT[i]),G=[root];let l=[0,0,0];for(let m=1;m<N;m++){const u=(m-.5)/(N-1),D=lag(u),e=spread([0,1,2,3].map(j=>a.past.at(D,j)),u)*DEG,z=spread([0,1,2,3].map(j=>a.past.at(D,4+j)),u)*DEG,b=x[12]*(1-k)*u;let v=dirOf(e,z);if(b>.01)v=norm(mix3(v,[g*.5,.12+.2*S(t*9-m+ph),1],b));l=mad(l,v,seg);G.push(add(root,qrot(this.q,l)))}
  if(L&&L.pull>0){const v=sub(L.h,G[N-1]);for(let m=1;m<N;m++)G[m]=mad(G[m],v,L.pull*Math.pow(m/(N-1),1.5))}
  this.chain(a,G,dt,seg,cut>0?Math.max(.12,1-.72*wr-.62*x[12]):x[10],u=>L?lerp(lerp(11,28,k),lerp(4.6,17,k),u):lerp(11,cut>0?3:4.6,u),L?lerp(.42,.6,k):.42,x[11]*(1-k),cut)}
 rear(dt,x){for(const[i,a]of this.r.entries()){const up=x[6]*.35+4*S(this.t*.9+i*1.3),G=a.p.map((p,m)=>this.W([p[0],p[1]+m*(up*.6),p[2]]));this.chain(a,G,dt,dist(G[1],G[2]),x[10],u=>lerp(10,4.4,u),.45,x[11],0)}}
 // 点の列を行き先へ追わせ、長さと曲がりの限りを守り、胴の中へは入れない
 chain(a,G,dt,seg,limp,w,z,sh,cut){const n=G.length,C=this.bp;if(!a.P){a.P=G.map(p=>p.slice());a.V=G.map(()=>[0,0,0])}if(!(dt>0))return;const O=a.P,P=[G[0]],J=[],lp=sat(limp),t=this.t;
  for(let m=1;m<n;m++){const u=m/(n-1),lm=lp*smooth(0,.30,u),k=w(u)*Math.sqrt(1-.985*lm),den=1+dt*(2*z*k+1.5*lm)+dt*dt*k*k;let v=a.V[m];v=[0,1,2].map(j=>(v[j]+dt*(k*k*(G[m][j]-O[m][j])+(j===1?-(cut>0?88:46)*lm:lm*24*S(t*(j?.61:.47)+m*.55+G[0][0]*1.7))))/den);if(sh>.01)v=add(v,[S(t*83+m*2+G[0][0])*30*sh*u,S(t*67+m*3)*34*sh*u,S(t*91+m)*30*sh*u]);let p=mad(O[m],v,dt),d=norm(sub(p,P[m-1]));const p0=p;
   if(m>1){const b=norm(sub(P[m-1],P[m-2])),c=dot(b,d);if(c<.5){const e=mad(d,b,-c),l=len(e)||1;d=norm(add(mul(b,.5),mul(e,.866/l)))}}
   const L=n>4?seg:dist(G[m],G[m-1]);p=mad(P[m-1],d,L);J[m]=sub(p,p0);const e=sub(p,C),h=(e[0]*e[0]+e[2]*e[2])/(69*69)+e[1]*e[1]/(66*66),f=this.bs*this.bs;if(h<f&&m>1)p=add(C,mul(e,Math.sqrt(f/Math.max(h,.05))));P.push(p)}
  // 長さを合わせるために子の点を引いた分は、親の点へ反作用として返す。返さないと力が勝手に増えて、先が細かく暴れる
  for(let m=1;m<n;m++){let v=mul(sub(P[m],O[m]),1/dt);if(m<n-1)v=mad(v,J[m+1],-.92/dt);v=mix3(v,m>1?a.V[m-1]:v,Math.min(.5,dt*3));const l=len(v);a.V[m]=l>620?mul(v,620/l):v}a.V[0]=[0,0,0];a.P=P}
 // 撃たれた触手は縮んで巻き上がる(k=0..1)
 flinch(i,k){const a=this.a[i];a.fl=Math.min(1.1,(a.fl||0)+k)}
 kick(i,v){const a=this.a[i];if(a.V)for(let m=2;m<N;m++)a.V[m]=mad(a.V[m],v,m/(N-1))}
}
export{blow,mixP};
