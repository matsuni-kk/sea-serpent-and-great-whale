// 火竜の体。腰(ROOT番目の節)を根にした首側と尾側の2本の鎖。行動は「形」(角度の並び)と腰の行き先だけを決め、力は付け根から先へ遅れて伝わる
// 2つの動かし方: 形(pose)=立ち上がる・溜める・振る・羽ばたく  跡(lead)=先頭の通った跡をたどる(泳ぐ・突っ込む)。切り替えても今の体の形と勢いから続く
// 当たり判定も絵もここで決めた節 X.nd を使う。絵だけのずらしは無い
import{add,sub,mul,mad,dot,cross,norm,len,lerp,clamp,sat,smooth,damp,mix3,dist,qaxis,qrot}from'../../math.js';import{Springs,Past,Limb,Trail,flap,lift,up_,spread}from'../../motion.js';
export const ROOT=10,RADN=Math.PI/180;const W=[0,1,0];
// lean=立った体を左右へ傾ける角度[腰から胸・首の先](尾は反対へ)
// 形の数。角度は度。front=腰・胸・首の付け根の仰角 bend=その横曲げ tail=尾の付け根・中・先の仰角 sway=その横曲げ
const I={front:0,bend:3,tail:6,sway:9,nod:12,turn:13,tilt:14,gaze:15,jaw:16,wing:17,beat:18,fold:19,sweep:20,chest:21,bank:22,lift:23,look:24,wave:25,flail:26,lean:27},NP=29;
export const IX=I;
const REST={front:[62,80,16],bend:[0,0,0],tail:[-55,4,48],sway:[0,0,0],nod:0,turn:0,tilt:0,gaze:.8,jaw:.08,wing:8,beat:1,fold:0,sweep:0,chest:0,bank:0,lift:0,look:0,wave:0,flail:0,lean:[0,0]};
// 書いた所だけ変えた形を作る
export const shape=(o={},b=REST_)=>{const a=b.slice();for(const k in o){const v=o[k];if(v.length)v.forEach((x,i)=>a[I[k]+i]=x);else a[I[k]]=v}return a};
const REST_=new Array(NP).fill(0);REST_.splice(0,NP,...shape(REST,REST_));export const rest=REST_;
const FD=.016,TD=.019,WD=[0,.07,.15,.25]; // 1節ごとの遅れ[秒] 首側・尾側、翼の 肩・肘・指の根元・指先
const tip=(v,a,y)=>Math.abs(a)<.05?v:qrot(qaxis([Math.cos(y),0,Math.sin(y)],a*RADN),v); // 向いている方を軸に、横へ倒す
export class Body{
 constructor(N,seg){this.N=N;this.seg=seg;this.S=new Springs(NP,12,.62);this.S.set(REST_);this.H=new Past(1);this.fr=new Limb(ROOT,seg);this.tl=new Limb(N-1-ROOT,seg);this.T=new Trail(1);this.r=[0,0,0];this.rv=[0,0,0];this.q=[0,0,0];this.qv=[0,0,0];this.yaw=0;this.yv=0;this.mode='';this.R=[];this.hf=[0,1,0];this.ph=0;this.t=0;this.nd=[];this.kick=0;this.bw=0}
 // 始まり: 頭が p、体は下へまっすぐ
 place(p,face){const P=[];for(let i=0;i<this.N;i++)P.push(mad(p,W,-i*this.seg));this.nodes(P);this.yaw=Math.atan2(face[2],face[0]);this.q=p.slice();this.R=P.map(()=>norm(cross(face,W)));this.T.from(P);this.mode='lead';return this}
 nodes(P){const o=this.nd;this.nd=P.map((p,i)=>({p,pp:o[i]?.p||p,f:[0,1,0],u:[0,0,1]}))}
 P(){return this.nd.map(n=>n.p)}
 go(m){if(this.mode===m)return;const P=this.P();if(m==='pose'){this.r=P[ROOT].slice();this.rv=this.nv||[0,0,0];this.fr.from(P.slice(0,ROOT+1).reverse());this.tl.from(P.slice(ROOT))}else{this.T.from(P);this.q=P[0].slice();this.qv=this.hv||[0,0,0]}this.mode=m;this.mt=0}
 dir(p,y,h){const c=Math.cos(p),a=h+y;return[Math.cos(a)*c,Math.sin(p),Math.sin(a)*c]}
 // M={mode, shape:形, sw:形の速さ, sz:粘り, face:向く先の点, fw:向く速さ, 形:to=腰の行き先 rw=腰の速さ rz=粘り bob=羽ばたきの上下m, 跡:to=先頭の行き先 w=速さ mx=最高速 / at=先頭の位置そのもの, hz=羽ばたきの1周秒, look=見る先}
 step(M,f,dt){this.t+=dt;this.go(M.mode);this.mt+=dt;const S=this.S,A=M.shape.slice(),D=this.dir;
  // 息と、休む間のゆっくりした揺れ。周期を3つずらし、同じ形に戻らないようにする
  const t=this.t,br=Math.sin(t*1.92);A[I.front+1]+=2.6*br;A[I.front+2]-=3.4*Math.sin(t*1.92-.7);A[I.chest]+=.22*(.5+.5*br);A[I.bend+1]+=5*Math.sin(t*.83);A[I.bend+2]-=7*Math.sin(t*.83-.6);A[I.sway]+=9*Math.sin(t*.97-1);A[I.sway+1]+=16*Math.sin(t*.97-1.9);A[I.sway+2]+=26*Math.sin(t*.97-2.9);A[I.tail+2]+=10*Math.sin(t*.71);
  S.step(A,dt,M.sw||11,M.sz||.62);const x=S.x;
  // 体の向き。先に頭が見て、腰が後からそちらへ回る
  if(M.face){const d=sub(M.face,this.mode==='pose'?this.r:this.nd[0].p),y=Math.atan2(d[2],d[0]);let e=(y-this.yaw+Math.PI)%6.2831853;if(e<0)e+=6.2831853;e-=Math.PI;const k=M.fw||3.2,q=1+2*dt*.8*k+dt*dt*k*k;this.yv=(this.yv+dt*k*k*e)/q;this.yaw+=this.yv*dt}
  this.ph+=dt*6.2831853/(M.hz||2.3);const ph=this.ph,bt=x[I.beat];this.H.add([...x,this.yaw,ph],dt);const H=this.H,YW=NP,PH=NP+1;let P;
  if(this.mode==='pose'){const to=[M.to[0],M.to[1]+lift(ph)*(M.bob??9)*sat(bt)*(1-sat(x[I.fold])),M.to[2]],k=M.rw||2.6,z=M.rz||.8,q=1+2*dt*z*k+dt*dt*k*k;let a=mul(sub(to,this.r),k*k*dt);const L=len(a),mx=(M.ra||420)*dt;if(L>mx)a=mul(a,mx/L);this.rv=mul(add(this.rv,a),1/(1+2*dt*z*k));this.r=mad(this.r,this.rv,dt);
   const af=[],at=[],nT=this.N-1-ROOT;for(let i=0;i<ROOT;i++){const d=i*FD,u=(i+.5)/ROOT,g=(b)=>spread([H.at(d,b),H.at(d,b+1),H.at(d,b+2)],u)*RADN;af.push(tip(D(g(I.front),g(I.bend),H.at(d,YW)),lerp(H.at(d,I.lean),H.at(d,I.lean+1),smooth(.25,.9,u)),H.at(d,YW)))}
   for(let i=0;i<nT;i++){const d=i*TD,u=(i+.5)/nT,g=b=>spread([H.at(d,b),H.at(d,b+1),H.at(d,b+2)],u)*RADN;at.push(tip(D(g(I.tail),Math.PI-g(I.sway),H.at(d,YW)),.7*H.at(d,I.lean)*(1-u),H.at(d,YW)))}
   const ease=smooth(0,.55,this.mt);const F=this.fr.step(this.r,af,dt,i=>lerp(6,(M.fk||30)*(1-.03*i),ease),.7,.35),T=this.tl.step(this.r,at,dt,i=>lerp(2.5,lerp(15,6.2,i/nT),ease),.42,1);P=[...F.slice(1).reverse(),...T]}
  else{if(M.at){this.qv=mul(sub(M.at,this.q),1/Math.max(dt,1e-4));this.q=M.at.slice()}else{const k=M.w||3,ax=sub(mul(sub(M.to,this.q),k*k*4),mul(this.qv,3.6*k)),a=len(ax),m=(M.mx||170)*(M.ga||3);this.qv=mad(this.qv,ax,(a>m?m/a:1)*dt);const s=len(this.qv);if(s>(M.mx||170))this.qv=mul(this.qv,M.mx/s);this.q=mad(this.q,this.qv,dt)}
   this.T.lead(this.q);P=this.T.pts(this.N,this.seg);
   // 跡の上で、首を持ち上げて獲物へ向ける・体を波打たせる。節の間隔は変えない
   const lf=x[I.lift]*RADN,wv=x[I.wave]*RADN,lk=x[I.look],d=[];for(let i=0;i<this.N-1;i++)d.push(sub(P[i],P[i+1]));const to=norm(sub(M.look||f.p,P[3]));
   if(Math.abs(lf)>1e-3||lk>1e-3||Math.abs(wv)>1e-3){for(let i=0;i<this.N-1;i++){const l=len(d[i]);let v=l>1e-3?mul(d[i],1/l):W;const g=i<7?(1-i/7)**1.3:0;if(lk>0&&g)v=norm(mix3(v,to,g*lk));if(lf&&g){const y=clamp(Math.asin(clamp(v[1],-1,1))+lf*g,-1.5,1.5),h=norm([v[0],0,v[2]]);v=[h[0]*Math.cos(y),Math.sin(y),h[2]*Math.cos(y)]}if(wv){const s=cross(v,W),L=len(s);if(L>.2)v=norm(mad(v,s,wv*Math.sin(t*7.5-i*.5)*sat(i/5)/L))}d[i]=mul(v,this.seg)}
    // 7番目の節を動かさずに、前と後ろへつなぎ直す
    const b=Math.min(7,this.N-1);for(let i=b-1;i>=0;i--)P[i]=add(P[i+1],d[i]);if(wv)for(let i=b;i<this.N-1;i++)P[i+1]=sub(P[i],d[i])}}
  const o=this.nd;this.nodes(P);const nd=this.nd,N=this.N;for(let i=0;i<N;i++){const q=sub(P[Math.max(0,i-1)],P[Math.min(N-1,i+1)]),l=len(q);nd[i].f=l>.01?mul(q,1/l):o[i].f}
  this.nv=mul(sub(P[ROOT],o[ROOT].p),1/Math.max(dt,1e-4));this.hv=mul(sub(P[0],o[0].p),1/Math.max(dt,1e-4));
  // 体のひねり。右の向きを節ごとに持ち、曲がる方へ傾ける
  {const h0=nd[0].f,h4=nd[5].f,c=h4[0]*h0[2]-h4[2]*h0[0];this.bw=damp(this.bw,this.mode==='lead'?clamp(c*1.1,-.9,.9):0,3,dt)}
  for(let i=0;i<N;i++){const F=nd[i].f,pose=this.mode==='pose',dl=Math.abs(i-ROOT)*(i<ROOT?FD:TD);let rt=pose?(y=>[-Math.sin(y),0,Math.cos(y)])(H.at(dl,YW)):cross(F,W),hz=pose?1:len(rt);if(hz<.02)rt=this.R[i];const bk=H.at(dl,I.bank)*RADN+this.bw*Math.exp(-i/14);
   rt=norm(mad(rt,F,-dot(rt,F)));if(bk)rt=add(mul(rt,Math.cos(bk)),mul(cross(F,rt),Math.sin(bk)));let r=this.R[i];r=norm(mad(r,F,-dot(r,F)));const a=Math.atan2(dot(cross(r,rt),F),dot(r,rt)),k=a*(1-Math.exp(-dt*(pose?7:5)*smooth(.1,.5,hz)));r=add(mul(r,Math.cos(k)),mul(cross(F,r),Math.sin(k)));this.R[i]=r=norm(r);nd[i].u=cross(r,F)}
  // 頭。獲物を見続けるが、首の向きから68度より外へは回らない
  {const n=nd[0],to=norm(sub(M.look||f.p,n.p)),R=this.R[0],a=qrot(qaxis(R,x[I.nod]*RADN),qrot(qaxis(W,-x[I.turn]*RADN),n.f));let h=norm(mix3(a,to,sat(x[I.gaze])*(dot(a,to)>-.6?1:.4)));const c=dot(h,n.f),m=Math.cos(68*RADN);if(c<m){const s=norm(mad(h,n.f,-c));h=add(mul(n.f,m),mul(s,Math.sin(68*RADN)))}if(x[I.nod]||x[I.turn])h=qrot(qaxis(R,x[I.nod]*.6*RADN),qrot(qaxis(W,-x[I.turn]*.6*RADN),h));this.hf=norm(mix3(this.hf,h,1-Math.exp(-dt*(M.hk||11))));let u=cross(norm(cross(this.hf,n.u)),this.hf);const q=x[I.tilt]*RADN;this.hu=norm(add(mul(u,Math.cos(q)),mul(cross(this.hf,u),Math.sin(q))))}
  // 翼。肩→肘→指の根元→指先の順に、高さとたたみ具合が遅れて届く
  // 高さは世界の上下で決める。体が立っている時は、翼の付け根を頭の方へ振ると上がる
  const wg={R:[],L:[]},sp=clamp(nd[5].f[1],0,1),cp=Math.sqrt(1-sp*sp)*.9+.1;for(const[k,sg]of[['R',1],['L',-1]])for(let j=0;j<4;j++){const d=WD[j]+(sg<0?.02:0),b=H.at(d,I.beat),p=H.at(d,PH)+(sg<0?.9*sat(H.at(d,I.flail)):0),fl=H.at(d,I.flail),h=(H.at(d,I.wing)*[.75,.85,.95,1.1][j]+flap(p)*[34,36,33,44][j]*b+(fl?fl*29*Math.sin(t*(9.3+sg)+j*1.1+sg):0))*RADN;wg[k].push({el:h*cp-.04*sp+sg*H.at(d,I.bank)*.35*RADN,fold:sat(H.at(d,I.fold)+.34*sat(b)*up_(p)),sw:H.at(d,I.sweep)*RADN-clamp(h*sp*.85,-.75,.62+.12*j),sag:.20*sat(b)*up_(p)})}
  this.w=wg;this.jaw=sat(x[I.jaw]);this.chest=x[I.chest];return this}
 // 撃たれた・ぶつかった時の揺れ。k=強さ
 hit(k){const s=(this.kick=-this.kick||1);this.S.push(I.bend+2,s*150*k);this.S.push(I.bend+1,s*60*k);this.S.push(I.front+2,110*k);this.S.push(I.tilt,-s*120*k);this.S.push(I.jaw,2.2*k);this.S.push(I.wing,-60*k)}
}
