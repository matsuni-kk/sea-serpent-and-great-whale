// 火竜の絵(Tripoで1体丸ごと作った assets/boss/drake)。体の形は drake_body.js が決めた節をそのまま使い、頭・下あご・翼の指を1本ずつ動かす
// 立体の骨: s0..s29=背骨 head jaw armR foreR f0aR f0bR…f3bR(左は L)。寸法は 骨組み.mjs と同じ
import{add,sub,mul,mad,cross,norm,lerp,sat,clamp,qaxis,qmul,qrot}from'../../math.js';import{N}from'./drake.js';
const inv=q=>[-q[0],-q[1],-q[2],q[3]],W=[0,1,0];
// 前(-z)を f、上を u へ向ける回転
const bas=(f,u)=>{const z=mul(f,-1),x=norm(cross(u,z)),y=cross(z,x),t=x[0]+y[1]+z[2];if(t>0){const s=Math.sqrt(t+1)*2;return[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}if(x[0]>y[1]&&x[0]>z[2]){const s=Math.sqrt(1+x[0]-y[1]-z[2])*2;return[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}if(y[1]>z[2]){const s=Math.sqrt(1+y[1]-x[0]-z[2])*2;return[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}const s=Math.sqrt(1+z[2]-x[0]-y[1])*2;return[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]};
const PS=['arm','fore','f0a','f0b','f1a','f1b','f2a','f2b','f3a','f3b'],NX={arm:'fore',fore:null,f0a:'f0b',f1a:'f1b',f2a:'f2b',f3a:'f3b'};
// 骨の先(次の骨の無い所)の元の位置。[頭からの後ろ向き, 横]
const TIP={f0b:[.111,.489],f1b:[-.002,.430],f2b:[-.029,.298],f3b:[.012,.187]},S=273,RIM=.11; // RIM=何も無い時に、溶岩の照り返しで輪郭だけを光らせる強さ
export class Drake{
 constructor(L){this.L=L;this.R=L.R}
 async load(){}
 rest(){const s=this.R.big.S.drake,b=n=>s.h.bones[s.ix[n]].o,o={};for(const e of['R','L'])for(const n of PS){const a=b(n+e),q=n==='fore'?b('f0a'+e):NX[n]?b(NX[n]+e):[(e==='R'?1:-1)*TIP[n][1]*S,a[1],-TIP[n][0]*S],d=norm(sub(q,a));o[n+e]={d,az:Math.atan2(d[2],Math.abs(d[0])),q0:inv(bas(d,W))}}return this.r0=o}
 pose(X,f,dt,time){if(!X||!X.B||X.nd.length!==N){this.S=null;return}const B=this.R.big,s=B.S.drake;if(!s)return;const R0=this.r0||this.rest(),S=this.S||(this.S={fl:0}),nd=X.nd,D=X.B,loc={},st={},die=X.act==='die',dx=X.hv||0,front=1.45*dx+(X.heat>0?.3:0),lamp=die?.4+1.2*Math.random():.85+.25*Math.sin(time*2.1);
  S.fl=Math.max(X.head.flash||0,S.fl-dt*6);const Q=[],ch=D.chest;
  // 胴: 息を吸うと胸がふくらみ、のどへ向かって細くなる。焼けは首から尾へ1秒ほどで広がる(冷える時は尾から戻る)
  for(let i=0;i<N;i++){const n=nd[i],q=bas(n.f,n.u);Q.push(q);const h=die?.9:sat((front-i/N)*3.2)*Math.min(1,dx*2);loc['s'+i]={p:n.p,w:q,s:1+.085*ch*Math.exp(-(((i-6)/3.2)**2))};st['s'+i]=[Math.max(S.fl*.55,RIM),0,lamp*(1+1.6*h),h*(die?.9:.58)]}
  // 頭と下あご。溜めと熱線の間は喉まで光る
  const hf=D.hf,HU=D.hu,gl=Math.max(X.charge||0,X.jaw>.5?X.jaw*.5:0,X.m==='beam'||f.beam?.e===X.head?1:0),hh=die?1:Math.min(1,dx*1.6),rr=(X.roar_||0)*.05*Math.sin(time*46);
  loc.head={p:nd[0].p,w:qmul(bas(hf,HU),qaxis([0,0,1],rr))};loc.jaw={q:qaxis([1,0,0],lerp(.40,-.52,X.jaw)+rr)};st.head=[Math.max(S.fl,RIM),0,lamp*(1+2.5*gl),Math.max(hh*.9,gl*.25)];st.jaw=[Math.max(S.fl,RIM),0,lamp*(1+4*gl),Math.max(hh*.9,gl*.5)];this.hp=mad(nd[0].p,hf,12);this.hf=hf;this.hu=HU;
  // 翼: 肩・肘・指の根元・指先が、高さとたたみ具合を順に遅れて受け取る。引き上げで指先が下がり、膜がたわむ
  const o=n=>s.h.bones[s.ix[n]].o,h=die?.8:sat((front-.3)*3)*Math.min(1,dx*2);
  for(const e of['R','L']){const sg=e==='R'?1:-1,b=nd[4].u,fr=nd[4].f,rt=norm(cross(fr,b)),bk=mul(fr,-1),wg=D.w[e],dir=(az,el)=>add(mul(rt,sg*Math.cos(el)*Math.cos(az)),add(mul(bk,Math.cos(el)*Math.sin(az)),mul(b,Math.sin(el))));
   const put=(n,j,az1,el0,el1)=>{const q=R0[n+e],g=wg[j],F=g.fold,az=lerp(q.az+g.sw,az1,F),el=clamp(lerp(el0,el1,F)+g.el*(1-.88*F)-(j===3?g.sag:0),-1.35,1.45);loc[n+e]={w:qmul(bas(dir(az,el),dir(az,el+1.5708)),q.q0)};st[n+e]=[Math.max(S.fl*.4,RIM*.8),0,lamp*(1+h),h*(die?.55:.22)]};
   put('arm',0,1.15,.14,.62);loc['arm'+e].p=add(nd[4].p,qrot(Q[4],sub(o('arm'+e),o('s4'))));put('fore',1,-1.05,.04,.10);
   [1.42,1.50,1.58,1.68].forEach((z,j)=>{put(`f${j}a`,2,z,.02-.03*j,.16+.05*j);put(`f${j}b`,3,z+.10,-.06-.05*j,0)})}
  B.put('drake',B.pose('drake',X.p,Q[0],1,loc),1,[0,0,lamp,0],st)}
}