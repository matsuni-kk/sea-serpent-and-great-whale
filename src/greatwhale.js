// 大ボス「大鯨」の動きと体の曲げ。fight.js から whaleIn / whale / whalePoint、gdraw.js から bend、bigboss.js から GW_WGSL を呼ぶ
// 体は背骨11本(頭3・胸・尾7)と胸びれ片側3本。場面ごとに「形」の角度だけを決め、頭→胴→尾の先へ遅れて伝える。弱点・目・水・絵は同じ骨で曲げる
// 行動: in=海を割って跳び、立ち上がって吠える sac=腹を見せて泳ぎ、尾の打ち下ろしと胸びれで撃つ dive=背を丸めて潜る back=背を丸めて伸び、潮と一緒に撃つ rise=2度目の跳躍
//  brow=正面。fan=首を引いて打ち出す chg=3段でのけぞり、のどがふくらむ beam=体ごと前へ吐く / 弱点が開く=のけぞって力が抜ける die=反って震え、力が抜けて傾き、海へ倒れ込む
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,cross,norm,qrot,qmul,qaxis,qlook,rng}from'./math.js';import{WP,WS}from'./fight.js';import{Springs,Past,blow,mixP}from'./motion.js';
const RAD=Math.PI/180,soft=(x,m)=>m*Math.tanh(x/m);
// 重さのある追従: 狙いが飛んでも、位置・速さ・加速度が続く
const foll=(o,k,g,w,dt,z=1,f=0,L=10)=>{o[k]??=0;const V=o.v_,A=o.a_,a=w*w*(g-o[k])-2*z*w*(V[k]||0)+f;A[k]=damp(A[k]||0,a,L,dt);V[k]=(V[k]||0)+A[k]*dt;return o[k]+=V[k]*dt};

// ==== 体 ==== 単位は体長。-zが頭、+yが背
const J=[[0,-.075,-.285],[0,-.09,-.215],[0,-.10,-.14],[0,-.105,-.05],[0,-.105,.05],[0,-.10,.13],[0,-.075,.205],[0,-.015,.265],[0,.065,.315],[0,.145,.36],[0,.215,.40]],R0=3; // 背骨の関節。R0=胸(動かない基準)
const BD=[-.285,-.215,-.14,.05,.13,.205,.267,.362,.455,.535],BW=.055; // 体に沿った長さuでの、骨の境目と、混ぜる幅
const FO=[.100,-.155,-.105],FA=[.5198,-.5701,.6372],FB=[.12,.22],SPN=J.length,NB=SPN+6; // 胸びれの付け根・向き・関節
const TY=.845,TZ=.535;
const hz=(x,a,b)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)},uOf=p=>{const k=hz(p[2],.14,.32);return p[2]*(1-k)+k*(.30+p[1]*TY+(p[2]-.30)*TZ)};
const mat=(q,P,j)=>{const[x,y,z,w]=q,r=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],o=[];for(let i=0;i<3;i++)o.push(r[i*3],r[i*3+1],r[i*3+2],P[i]-r[i*3]*j[0]-r[i*3+1]*j[1]-r[i*3+2]*j[2]);return o};
const ap=(M,i,p)=>{const o=i*12;return[0,1,2].map(k=>M[o+k*4]*p[0]+M[o+k*4+1]*p[1]+M[o+k*4+2]*p[2]+M[o+k*4+3])};
// 静止した体の点pを、今の姿勢の点へ。GW_WGSL の gw と同じ計算
const spine=(M,q,u)=>{let o=[0,0,0],a=1;for(let i=0;i<SPN;i++){const b=i<BD.length?hz(u,BD[i]-BW,BD[i]+BW):0,w=a-b;if(w>1e-4)o=mad(o,ap(M,i,q),w);a=b}return o};
export function bend(W,p,j=1){const G=W.gw;if(!G)return p.slice();const M=G.M,[th,zc,jw,fk]=G.x;let q=p.slice();const x=p[0]-.005;
 if(th){const d=(p[2]-zc)/.115,b=th*hz(-p[1],.05,.17)*Math.exp(-d*d);q[1]-=.085*b;q[0]+=x*.42*b}
 if(j<0&&jw){const a=jw*.62*hz(-p[2],.248,.340),v=q[1]+.112,w=q[2]+.25;q[1]=-.112+v*Math.cos(a)+w*Math.sin(a);q[2]=-.25+w*Math.cos(a)-v*Math.sin(a)}
 const u=uOf(p);if(fk){const b=fk*hz(u,.50,.60)*(x/.19)**2*.075;q[1]+=b*TZ;q[2]-=b*TY}
 let o=spine(M,q,u);const m=hz(Math.abs(x),.108,.136)*(1-hz(p[2],.17,.24));if(m>0){const sd=x<0?-1:1,b=SPN+(sd<0?0:3),s=(x-FO[0]*sd)*FA[0]*sd+(p[1]-FO[1])*FA[1]+(p[2]-FO[2])*FA[2],a=hz(s,FB[0]-.05,FB[0]+.05),c=hz(s,FB[1]-.05,FB[1]+.05);let f=mul(ap(M,b,q),1-a);f=mad(f,ap(M,b+1,q),a-c);f=mad(f,ap(M,b+2,q),c);o=mad(mul(o,1-m),f,m)}return o}
const f_=v=>v.toFixed(5);
// 絵の側の曲げ。GW=今と1つ前の骨(1本=3行)と[のど,のどの位置,あご,尾びれのしなり]
export const GW_N=NB*3+1,GW_WGSL=B=>/*wgsl*/`
@group(1)@binding(${B})var<storage,read> GW:array<vec4f>;
fn gwm(i:u32,p:vec3f)->vec3f{let h=vec4f(p,1);return vec3f(dot(GW[i],h),dot(GW[i+1u],h),dot(GW[i+2u],h));}
fn gw(p:vec3f,j:f32,O:u32)->vec3f{let X=GW[O+${NB*3}u];var q=p;let x=p.x-.005;
 {let d=(p.z-X.y)/.115;let b=X.x*hz(-p.y,.05,.17)*exp(-d*d);q.y-=.085*b;q.x+=x*.42*b;}
 if(j<0.&&X.z!=0.){let a=X.z*.62*hz(-p.z,.248,.340);let v=vec2f(q.y+.112,q.z+.25);q.y=-.112+v.x*cos(a)+v.y*sin(a);q.z=-.25+v.y*cos(a)-v.x*sin(a);}
 let k=hz(p.z,.14,.32);let u=p.z*(1-k)+k*(.30+p.y*${TY}+(p.z-.30)*${TZ});{let r=x/.19;let b=X.w*hz(u,.50,.60)*r*r*.075;q.y+=b*${TZ};q.z-=b*${TY};}
 var o=vec3f(0);var a=1.;var E=array<f32,${SPN}>(${[...BD,9].map(f_)});for(var i=0u;i<${SPN}u;i++){let b=hz(u,E[i]-${BW},E[i]+${BW});let w=a-b;if(w>1e-4){o+=w*gwm(O+i*3u,q);}a=b;if(b<=0.){break;}}
 let m=hz(abs(x),.108,.136)*(1-hz(p.z,.17,.24));if(m>0.){let sd=sign(x);let b=O+select(${SPN*3+9}u,${SPN*3}u,sd<0.);let s=dot(p-vec3f(.005+${FO[0]}*sd,${FO[1]},${FO[2]}),vec3f(${FA[0]}*sd,${FA[1]},${FA[2]}));let a1=hz(s,${f_(FB[0]-.05)},${f_(FB[0]+.05)});let a2=hz(s,${f_(FB[1]-.05)},${f_(FB[1]+.05)});o=mix(o,(1-a1)*gwm(b,q)+(a1-a2)*gwm(b+3u,q)+a2*gwm(b+6u,q),m);}
 return o;}
fn dfm(p:vec3f,k:i32,ph:f32,am:f32,s:f32,j:f32,c:vec4f,d:vec4f)->vec3f{return gw(p,j,select(0u,${GW_N}u,d.w>1.5));}
`;

// ==== 形 ==== 角度は度。+は反る向き(頭も尾も背の側へ上がる)、-は背を丸める向き
// hp=首 hy=首の左右 bp=胴 tp=尾の付け根 tq=尾の先 tf=尾びれ by=胴の左右 ty=尾の左右 tw=ねじり fl,fr=胸びれの上げ fs=ひれをたたむ fc=ひれ先の反り jw=口 th=のど zc=ふくらみの位置(0=のど奥 1=あご先)
const I={hp:0,hy:1,bp:2,tp:3,tq:4,tf:5,by:6,ty:7,tw:8,fl:9,fr:10,fs:11,fc:12,jw:13,th:14,zc:15},NP=16,P=(o,b)=>{const a=b.slice();for(const k in o)a[I[k]]=o[k];return a};
// 立体の尾は休みの形で背の側へ58度上がっている。tp+tq が -58 で、頭から尾まで一直線
const BASE=P({jw:.05,fl:6,fr:6,fs:.10,zc:.3,tp:-26,tq:-14},new Array(NP).fill(0));
const Q={HUMP:{hp:-32,bp:-30,tp:-62,tq:-36,tf:-22,fl:-26,fr:-26,fs:.45,jw:0,th:.15}, // 背を丸めて縮む
 LONG:{hp:10,bp:8,tp:-40,tq:-24,tf:-16,fl:-30,fr:-30,fs:1,jw:0}, // 一直線に伸びて跳ぶ
 ARCH:{hp:38,bp:30,tp:-38,tq:-18,tf:6,fl:62,fr:62,fs:.05,fc:22,jw:.12,th:.35}, // 立ったまま反り返り、ひれを開く
 ROAR:{hp:32,bp:22,tp:-46,tq:-20,tf:-10,fl:48,fr:48,fc:26,jw:1.16,th:.55,zc:.55},
 TUP:{hp:-20,bp:10,tp:10,tq:10,tf:26,fl:30,fr:30,fc:-10,jw:.02,th:.2}, // 尾を高く上げる
 TDN:{hp:20,bp:-14,tp:-74,tq:-44,tf:-46,fl:-30,fr:-30,fc:24,jw:.34}, // 尾を打ち下ろす
 FUP:{hp:18,bp:12,tp:-34,tq:-6,tf:12,fl:66,fr:66,fc:-16,hy:0,jw:.1,th:.3}, // 胸びれを振り上げる
 FDN:{hp:-16,bp:-16,tp:-14,tq:-22,tf:-22,fl:-50,fr:-50,fc:30,jw:.42},
 HEAVE:{hp:24,bp:26,tp:-18,tq:-30,tf:-34,fl:34,fr:34,fc:20,jw:.36}, // 丸めた背を一気に伸ばす
 REAR:{hp:44,bp:24,tp:-46,tq:-4,tf:16,fl:46,fr:46,fc:-14,jw:.16,th:.75,zc:.1}, // 首を引いてのけぞる
 THRUST:{hp:-20,bp:-16,tp:-10,tq:-24,tf:-34,fl:-46,fr:-46,fs:.55,fc:26,jw:1.0,th:.05,zc:.9}, // 体ごと前へ打ち出す
 SPEW:{hp:-10,bp:-14,tp:-58,tq:-10,tf:24,fl:-34,fr:-34,fs:.35,fc:30,jw:1.22,th:.42,zc:.7}, // 尾で踏ん張って吐き続ける
 PANT:{hp:-20,bp:-10,tp:-40,tq:-24,tf:-6,fl:-16,fr:-16,fc:-8,jw:.55,th:.2},
 JOLT:{hp:50,bp:30,tp:0,tq:4,tf:34,fl:70,fr:70,fc:34,jw:1.2,th:.1}, // 撃ち抜かれて跳ね上がる
 LIMP:{hp:-32,bp:-18,tp:-58,tq:-36,tf:-22,fl:26,fr:20,fc:24,jw:.78,tw:6}, // 力が抜けて頭も尾も垂れる
 FLUKE:{hp:-14,bp:-10,tp:-24,tq:-6,tf:-8,fl:-20,fr:-20,fs:.8,jw:0}, // 尾を立てて沈む
 DROP:{hp:26,bp:16,tp:0,tq:4,tf:32,fl:74,fr:64,fc:32,jw:.9}, // 落ちる体に、頭・ひれ・尾が置いていかれる
 FIN:{hp:6,bp:4,tp:-40,tq:-14,tf:10,fl:70,fr:70,fs:0,fc:-8,jw:.5}}; // 横倒し。上のひれだけが空を指す
for(const k in Q)Q[k]=P(Q[k],BASE);
// 骨: [どの角度の何割か…, 頭からの遅れ秒, 泳ぎのうねりの大きさ(度), うねりの遅れ]
const HB=[[.36,.04],[.34,.08],[.30,.12]],TB=[[2,.42,.16,2.0,.3],[2,.58,.21,2.6,.7],[3,.45,.27,4.0,1.1],[3,.55,.33,5.0,1.5],[4,.5,.40,5.5,1.9],[4,.5,.47,6,2.3],[5,1,.55,13,1.2]];
function rig(W,dt){const H=W.H,at=(d,k)=>H.at(d,I[k]),q=[],p=[],X=[1,0,0],Y=[0,1,0],Zz=[0,0,1],wv=W.wv,ph=W.ph;q[R0]=[0,0,0,1];p[R0]=J[R0].slice();
 for(let i=R0-1,n=0;i>=0;i--,n++){const[k,d]=HB[n],e=(at(d,'hp')*k-wv*(1.1+n*.5)*Math.sin(ph+.5-n*.35))*RAD,y=at(d,'hy')*k*RAD;q[i]=qmul(q[i+1],qmul(qaxis(Y,-y),qaxis(X,e)));p[i]=add(p[i+1],qrot(q[i+1],sub(J[i],J[i+1])))}
 for(let n=0;n<TB.length;n++){const i=R0+1+n,[c,k,d,a,f]=TB[n],e=(H.at(d*.8,c)*k+wv*a*Math.sin(ph-f))*RAD,y=(n<2?at(d,'by')*.5:at(d*.8,'ty')*.25*(n<6?1:0)+wv*.5*Math.sin(ph*.5-f))*RAD,r=at(d,'tw')*.2*RAD;q[i]=qmul(q[i-1],qmul(qaxis(Y,y),qmul(qaxis(X,-e),qaxis(Zz,r))));p[i]=add(p[i-1],qrot(q[i-1],sub(J[i],J[i-1])))}
 const M=[];for(let i=0;i<SPN;i++)M.push(...mat(q[i],p[i],J[i]));
 const qb=(()=>{const a=q[2],s=dot(a,q[3])+a[3]*q[3][3]<0?-1:1,m=a.map((v,k)=>v*s+q[3][k]),l=Math.hypot(...m);return m.map(v=>v/l)})();
 for(const sd of[-1,1]){const A=[FA[0]*sd,FA[1],FA[2]],K=norm([-A[2]*A[0],-A[2]*A[1],1-A[2]*A[2]]),u=mul(cross(K,A),sd),au=cross(A,u),ak=cross(A,K),k=sd<0?'fl':'fr',o0=[.005+FO[0]*sd,FO[1],FO[2]];let qq=qb,pp=spine(M,o0,uOf(o0)),oj=o0;
  for(let i=0;i<3;i++){const d=[.14,.26,.40][i]+(sd>0?.03:0),e=(at(d,k)*[.58,.27,.15][i]-at(d,'fc')*[0,.35,.65][i]+wv*[4,5,7][i]*Math.sin(ph*.5+.4-i*.6-(sd>0?.3:0)))*RAD,s=at(d,'fs')*[.42,.26,.2][i];if(i){const nj=mad(o0,A,FB[i-1]);pp=add(pp,qrot(qq,sub(nj,oj)));oj=nj}qq=qmul(qq,qmul(qaxis(ak,s),qaxis(au,e)));M.push(...mat(qq,pp,oj))}}
 const v=H.at(.50,I.tf)-H.at(.32,I.tf);W.gw={M,x:[Math.max(0,at(.10,'th')),lerp(-.13,-.36,at(.06,'zc')),clamp(at(.05,'jw'),0,1.3),soft(v*.035+wv*.35*Math.sin(ph-2.6),.9)]}}
// ==== 場面ごとの形 ====
const SH={w:.95,s:.38,h:.42,r:1.0},LD=.20,LT=.62,LF=.42; // 一撃の溜め・振り・止め・戻り(秒)。巨体なので小さいボスより長い。LD LT LF=胴・尾・ひれを何秒早く動かし始めるか(先まで届くのに時間がかかるので、撃つ瞬間に先が水を打つように)
export const whalePoint=(F,o)=>add(F.W.p,qrot(F.W.q,mul(bend(F.W,o),WS)));
function pose(F,W,dt){const a=W.act,t=W.t,T=W.T,V=W.v_,L=[],put=(k,n)=>{if(k>.001)L.push([k,Q[n]])},st=W.wk>0,shot=a==='sac'||a==='back'||a==='brow'&&!st&&W.m!=='beam',
  bl=ld=>{if(!shot)return[0,0];const p=blow(ld-Math.max(0,W.gun),{at:0,...SH}),q=blow(T-(W.ft??-9)+ld,{at:0,...SH})[1];return[p[0]*(1-q*.6),Math.max(p[1],q)]},[wi,sw]=bl(LD),pre=blow(LT-Math.max(0,W.gun),{at:0,...SH}),odd=((W.add||0)+(pre[0]>0||pre[1]>0?1:0))%2;
 let w=8,z=.60,wv=.45+.55*Math.max(0,W.swp),sk=0,fr=0,hit=null;W.wi=wi;W.hitk=sw;W.kd=0;
 if(a==='in'||a==='rise'){const u=W.lf?t-W.lf:-1;wv=.25;if(u<0)put(1.1*smooth(0,.5,t),'HUMP');else{put(1.1*(1-smooth(.02,.40,u)),'HUMP');put(smooth(.05,.42,u)*(1-smooth(1.15,1.8,u)),'LONG');put(smooth(1.15,1.8,u)*(1-smooth(1.9,2.25,u)),'ARCH');const r=smooth(1.9,2.2,u)*(1-smooth(2.9,3.35,u));put(r*1.05,'ROAR');sk=1.6*r;put(smooth(2.95,3.35,u)*(1-smooth(3.45,3.65,u))*.7,'TUP');put(smooth(3.45,3.7,u)*.8,'TDN')}}
 else if(a==='sac'){wv*=1-.6*Math.max(wi,sat(sw));hit=odd?['FUP','FDN',1.05,1]:['TUP','TDN',1,1];W.kd=odd?2:1}
 else if(a==='back'){wv*=1-.6*Math.max(wi,sat(sw));hit=['HUMP','HEAVE',1.05,1]}
 else if(a==='dive'){wv=.3;put(smooth(0,.4,t)*(1-smooth(.5,.95,t))*.75,'REAR');put(smooth(.5,1.0,t)*(1-smooth(1.2,1.8,t)),'HUMP');put(smooth(1.15,1.8,t)*(1-smooth(3.0,3.8,t)),'FLUKE')}
 else if(a==='brow'){wv*=.7;if(st){const u=2.2-W.wk;put(smooth(0,.10,u)*(1-smooth(.38,.85,u)),'JOLT');put(smooth(.45,1.05,u)*(1-smooth(1.6,2.2,u)),'LIMP');w=u<.4?13:6.5;z=.5;wv=.15}
  else if(W.m==='chg'){const c=W.charge,g=.40*smooth(.0,.10,c)+.30*smooth(.34,.44,c)+.34*smooth(.66,.76,c);z=.48;wv=.3;put(g,'REAR');hit=['REAR','FDN',.35*(1-g),.42];sk=.9*smooth(.76,.84,c)*(1-smooth(.95,.98,c));fr=g}
  else if(W.m==='beam'){const b=F.beam,on=b?.on||b?.cl;wv=.1;if(on){put(1,'SPEW');w=13;sk=1.0}else if(b){put(1.12,'REAR');w=6}else put(.8,'PANT')}
  else hit=['REAR','THRUST',1.05,1.05];
  const e=T-(W.be??-9);if(e<1.5&&!st&&W.m!=='beam')put(smooth(0,.2,e)*(1-smooth(.7,1.5,e)),'PANT')}
 else if(a==='die'){wv=.05;const c=Math.exp(-t*1.5);put(smooth(0,.10,t)*(1-smooth(1.0,1.6,t))*1.05,'JOLT');put(smooth(1.15,1.9,t)*(1-smooth(2.2,2.8,t)),'LIMP');put(smooth(2.2,2.8,t)*(1-smooth(3.4,3.9,t)),'DROP');put(smooth(3.4,4.1,t),'FIN');sk=t<1.5?3.2*c:0;w=t<.5?14:t<2.2?5.5:4.5;z=.5}
 const mx=ld=>{if(!hit)return mixP(BASE,...L);const[x,y]=bl(ld);return mixP(BASE,...L,[x*hit[2],Q[hit[0]]],[y*hit[3],Q[hit[1]]])},A=mx(LD);if(hit){let B=mx(LT);for(const i of[3,4,5])A[i]=B[i];B=mx(LF);for(const i of[9,10,11,12])A[i]=B[i]}
 const hu=T-(W.hurt??-9);if(hu<1.4){const k=smooth(0,.08,hu)*(1-smooth(.3,1.4,hu)),s=W.hs||1;A[0]+=22*k;A[1]+=26*k*s;A[4]+=20*k;A[6]-=16*k*s;A[7]-=34*k*s;A[8]+=10*k*s;A[13]=Math.max(A[13],.7*k)}
 // 息。のどがゆっくりふくらみ、ひれが遅れて上下する
 const br=Math.sin(T*.95);A[0]+=2.2*br;A[2]+=1.6*Math.sin(T*.95-.5);A[14]+=.10*(1+br);A[1]+=4*Math.sin(T*.53);A[7]+=5*Math.sin(T*.41+1);
 if(sk){A[0]+=sk*Math.sin(T*31);A[1]+=sk*1.6*Math.sin(T*23+1);A[13]+=sk*.045*Math.sin(T*37);A[14]+=sk*.10*Math.sin(T*27)}if(W.kd===2){const s=W.sd<0?-1:1,k=wi-sat(sw);A[8]+=12*k*s;A[6]+=10*k*s}
 // 体が急に上がれば頭・尾・ひれは置いていかれ、曲がる側と逆へ尾が遅れる。傾きは胸びれで支える
 const ay=soft((W.a_.y||0)*.10,13),yw=V.yaw||0,ro=soft(((V.roll||0)*.5+yw*.4)/RAD,16);A[0]-=ay*.5;A[3]-=ay*.7;A[4]-=ay;A[9]-=ay*1.6-ro;A[10]-=ay*1.6+ro;A[6]-=soft(yw*16,12);A[7]-=soft(yw*46,30);
 W.wv=damp(W.wv??.5,wv,2.5,dt);if(!W.Sp){W.Sp=new Springs(NP,8,.6);W.Sp.set(A);W.H=new Past(1)}W.H.add(W.Sp.step(A,dt,w,z),dt);rig(W,dt);const g=W.gw.x;W.ps={jaw:sat(g[2]),th:g[0]}}

// ==== 戦い ====
export function whaleIn(F){const W=F.W={act:'in',t:0,T:0,p:[F.AC[0],-190,F.AC[2]],yaw:0,pitch:0,roll:0,ph:0,wet:1,look:0,a:1.2,took:0,sp:1,charge:0,y:-190,stage:0,gun:2,v_:{},a_:{},R:0,swp:.3,pg:.9,sw:1,am:.6,uu:1,rr:rng((F.play*60|0)+5)},mk=(k,L,hp,rad)=>L.map(o=>F.unit(k,{own:W,o,hp,on:false,rad}));W.sac=mk('sac',WP.sac,52,12);W.back=mk('plate',WP.back,42,11);W.brow=mk('brow',WP.brow,720,19);W.q=[0,0,0,1];F.emit('boss',{k:'whale'})}
export function whale(F,dt){const W=F.W;W.t+=dt;W.T+=dt;W.look=damp(W.look,1,.8,dt);
  // 98秒を超えると怒り、弾が少しずつ増える。弱点を狙わず粘るだけでは勝てない
  if(W.T>98&&W.act!=='die'&&W.act!=='in'&&F.phase==='play'){if(!W.rage){W.rage=1;W.rg=1.6;F.emit('rage',{p:W.p.slice()})}if((W.rg-=dt)<=0){if(W.y>-25){W.rg=Math.max(.75,2.1-(W.T-98)*.025);F.fan(W.brow[0].p,1.95,3,11,4)}else W.rg=.3}}
  const C=F.AC,to=norm([F.o[0]-W.p[0],0,F.o[2]-W.p[2]]);let ty=100,pt=0,rl=0,face=false,rate=.13,set=null,ay=null,pw=null,wy=1.15,zy=.62,wp=1.5,zp=.7,wr=1.15,lg=0,wl=2.4;
  const go=a=>{W.act=a;W.t=0;W.took=0;W.sub=0},left=L=>L.filter(e=>e.hp>0).length,t=W.t,V=W.v_,nose=W.y+129*Math.sin(W.pitch),out=k=>{if(!W.sub&&W.y>-60){W.sub=1;F.emit('breach',{p:[W.p[0],0,W.p[2]],k})}};
  // 海から出る: 深い所で尾を溜め、打って加速し、出た後は重さで減速して、行き過ぎてから沈む
  const leap=(t0,top,a0,g,h)=>{if(W.hv_)return;if(t<t0){ay=a0;pw=.35}else if(!W.lf&&W.y<-40){ay=(Math.sqrt(2*g*(top+40))-(V.y||0))*3.6;pw=2.1}else{if(!W.lf)W.lf=t;if(V.y>2||W.y>h){ay=-g*(V.y>0?1:1.25)*(.50+.50*smooth(18,70,Math.abs(V.y)));pw=1.1*smooth(W.lf+1.4,W.lf,t)+.2}else W.hv_=1}pt=W.lf?1.32*(1-smooth(2.75,3.75,t-W.lf)):1.2;wp=2.8;zp=.8};W.up=damp(W.up||0,(W.act==='in'||W.act==='rise')&&W.lf?1.2*sat(W.y/90):W.act==='die'?1.1*smooth(.2,.9,W.t)*(1-smooth(2.0,3.0,W.t)):0,2.2,dt);
  if(W.act==='in'){leap(.75,104,70,70,92);out(2.0);if(W.lf){const u=t-W.lf;rl=.5*smooth(0,.6,u)*(1-smooth(.9,2.0,u));wr=2.2}lg=-85*smooth(0,1.4,t)*(1-smooth(4.4,5.3,t));if(t>=5.4){go('sac');W.gun=1.6}}
  else if(W.act==='sac'){ty=100;rl=.55;set=W.sac;if(!left(W.sac)||t>38)go('dive')}
  else if(W.act==='dive'){// 潜る: 頭を上げて尾を持ち上げる溜め → 頭から落ちる → 水の重さで止まる
   if(t<.5){ty=W.y0+18;wy=2.6;pt=.26;wp=2.6;pw=1.5}else if(t<3.1){pt=t<.8?-.35:t<2.5?-1.22:-.7;wp=2.7;zp=.8;pw=.9;if(W.y>-70)ay=t<.95?-40:V.y<-112?0:-190;else{ty=-168;wy=2.0;zy=1}}else{ty=-6;wy=1.75;zy=1;pt=.10;pw=1.2}if(!W.sub&&(nose<4||t>2)){W.sub=1;F.emit('breach',{p:[W.p[0],0,W.p[2]],k:.8})}if(t>3.1&&W.sub<2){W.sub=2;W.stage++;if(W.stage===2)go('rise')}if(W.act==='dive'&&t>4.8)go('back');W.wet=1}
  else if(W.act==='back'){ty=2;rl=-.42;rate=.17;set=W.back;if(!left(W.back)||t>38)go('dive')}
  else if(W.act==='rise'){leap(.45,108,60,78,88);out(2.2);W.wet=1;lg=-90*smooth(0,1.2,t)*(1-smooth(3.5,4.2,t));if(t>=4.3){go('brow');W.n=0;W.m='fan';W.mt=0}}
  else if(W.act==='brow'){face=true;ty=84;pt=-.10;set=W.brow;const e=W.brow[0];if(e.hp>0)F.maw(W,e,dt,{tf:2.4,tc:5.8,need:120,fan:()=>{}});if(W.wk>0){const u=2.2-W.wk;pt=u<.35?.30:W.wk>.7?-.20:-.04;ty=u<.35?96:W.wk>.7?66:82;wy=u<.35?2.4:1.5;wp=u<.35?3.2:1.7;zp=.5;pw=W.wk>.8?.08:.9;lg=u<.35?-34:-14;wl=u<.35?5:1.6}else if(W.m==='chg'){const c=W.charge,g=.4*smooth(0,.10,c)+.3*smooth(.34,.44,c)+.3*smooth(.66,.76,c);pt=-.10+.16*g;ty=84+12*g;pw=.35-.2*c;lg=-26*g;wp=2.2;wl=2.2}else if(W.m==='beam'){const on=F.beam?.on||F.beam?.cl;pt=on?-.13:.10;ty=on?84:97;pw=on?.75:.1;lg=on?34:-30;wp=on?4.2:2.2;zp=.6;wl=on?5.5:2.4}if(!left(W.brow)){go('die');W.charge=0;F.B=[];F.beam=null;F.E=F.E.filter(e=>e.own);F.ts=.25;F.tsT=1.3;F.tsD=0;V.pf=1.6;F.emit('bossdie',{k:'whale',p:W.brow[0].p})}}
  else if(W.act==='die'){// 撃ち抜かれて海の上に立ち上がり、空を仰いで固まる → 力が抜けて頭が垂れ、横へ倒れ込む → 全長で海を打つ → 上のひれだけが空を指したまま沈む
   face=true;lg=-100*smooth(.1,.8,t);wl=2.0;W.ya=1.25*smooth(1.7,3.3,t)*(W.sd<0?-1:1);rl=.25*smooth(.9,1.7,t)+1.35*smooth(1.9,3.4,t);wr=1.8;pt=t<1.7?.35+.80*smooth(.1,1.0,t):lerp(1.15,-.10,smooth(1.7,3.1,t));wp=3;zp=.6;pw=.05;
   if(!W.fz){if(t<1.85){ty=104;wy=2.0;zy=.8}else if(W.y>-4)ay=-66;else W.fz=1}if(W.fz){ty=t<5.0?-30:-160;wy=t<5.0?1.7:.75;zy=t<5.0?.42:1.1}
   if((W.bt=(W.bt||0)-dt)<=0&&t<3.6){W.bt=t<1.0?.34:.65;const s=F.r()<.5?-1:1,z=-.40+F.r()*.75,o=[s*(.085+F.r()*.03),-.02-F.r()*.18+(z>.25?.16:0),z];F.emit('blow',{p:F.wp(o),k:.30+F.r()*.32,o})}
   if(W.sub<3&&t>2.6){const e=[[0,-.20,-.36],[0,-.22,.02],[0,.10,.34]],n=e.findIndex((o,i)=>!(W.hs_>>i&1)&&F.wp(o)[1]<2);if(n>=0){W.hs_|=1<<n;W.sub++;const p=F.wp(e[n]);F.emit('breach',{p:[p[0],0,p[2]],k:n===1?1.2:.6})}}
   if(t>6.4){F.score+=50000+F.shield*3000;F.phase='clear';F.emit('clear',{})}}
  if(W.act!==W.pa){W.pa=W.act;W.y0=W.y;W.hs_=0;W.hv_=0;W.lf=0}
  // 泳ぎ: 数回打っては滑る。打つたびに進み、滑ると遅くなって沈む。間の長さは毎回違う
  if((W.sw-=dt)<=0){W.gd=!W.gd;W.sw=W.gd?lerp(1.4,3.2,W.rr()):lerp(2.6,5.2,W.rr());W.pg=W.gd?.12:lerp(.8,1.15,W.rr())}
  foll(W,'swp',pw??W.pg,3.2,dt,1,0,14);const P=Math.max(0,W.swp);W.ph+=dt*(.70+1.45*P);W.am=.34+.86*P;W.sp=.4+P;const cs=Math.cos(W.ph-2.4),q=W.uu=damp(W.uu,.48+.80*P*2*cs*cs,1.2,dt);
  // 撃つ前に身を締め、撃つと反動で浮く。弱点を失うと身をよじる
  const L_=left(W.sac)+left(W.back);if(W.ll!==undefined&&L_<W.ll){W.hs=W.rr()<.5?-1:1;W.hurt=W.T;V.rf=W.hs*2.2;V.pf=(V.pf||0)+.9;V.yf=(V.yf||0)-50}W.ll=L_;const st=W.wk>0,bn=!!F.beam?.on&&W.act==='brow';if(st&&!W.st_){V.pf=2.6;V.yf=120;V.rf=(W.rr()<.5?-1:1)*1.3}if(bn&&!W.bn_){V.pf=1.2;V.yf=70}if(!bn&&W.bn_)W.be=W.T;W.st_=st;W.bn_=bn;V.pf=damp(V.pf||0,0,5,dt);V.yf=damp(V.yf||0,0,5,dt);V.rf=damp(V.rf||0,0,5,dt);if(set&&!st&&W.m!=='beam'){const wi=W.wi||0,sw=sat(W.hitk||0);wp=Math.max(wp,2.6);wy=Math.max(wy,W.act==='back'?2.8:1.9);zy=.55;wl=3.4;if(W.act==='sac'){const o=W.kd===2;pt+=o?.16*wi-.10*sw:-.26*wi+.18*sw;ty+=o?14*wi-16*sw:10*wi-12*sw;lg=-16*wi+30*sw}else if(W.act==='back'){pt+=-.05*wi+.16*sw;ty+=36*wi+6*sw;lg=-10*wi+24*sw}else{const k=W.op?1:1.7;pt+=(.14*wi-.12*sw)*k;ty+=(9*wi-7*sw)*k;lg=(-30*wi+42*sw)*k}}
  if(set)ty+=(set===W.back?4:8)*(q-1)*1.1+(set===W.back?1.5:3)*Math.sin(W.T*.37+1);
  if(ay!==null){W.a_.y=damp(W.a_.y||0,ay,7,dt);V.y=(V.y||0)+W.a_.y*dt;W.y+=V.y*dt}else foll(W,'y',ty,wy,dt,zy,V.yf,7);foll(W,'pitch',pt,wp,dt,zp,V.pf,9);
  // 泳ぐ輪。見せたい面を自機へ向ける。正面を向く場面の前は、水の中で向き直っておく
  if(W.act==='rise'||W.act==='dive'&&W.stage>=1&&t>1.5)face=true;W.a+=rate*q*dt;foll(W,'R',face&&W.act!=='dive'?20:62,.75,dt,1,0,8);foll(W,'lg',lg,wl,dt,.72,0,14);W.nr=damp(W.nr||0,W.act==='brow'?52:0,.55,dt);W.p=[C[0]+Math.cos(W.a)*W.R+Math.cos(W.yaw)*W.nr+to[0]*W.lg,W.y-1.3*W.am*Math.sin(W.ph-2),C[2]+Math.sin(W.a)*W.R+Math.sin(W.yaw)*W.nr+to[2]*W.lg];
  const wrap=d=>d-Math.round(d/6.28318531)*6.28318531,h=face?Math.atan2(to[2],to[0])+(W.ya||0):W.a+Math.PI/2,k0=W.hk;if(k0===undefined)W.yaw=h;W.hk=h;W.hf=face!==W.fc||k0===undefined?0:damp(W.hf||0,dt>0?clamp(wrap(h-k0)/dt,-.5,.5):0,3,dt);W.fc=face;const wq=W.act==='die'?2.6:face?1.75:1.3;foll(W,'yaw',W.yaw+wrap(h-W.yaw),wq,dt,.95,2*.95*wq*W.hf*.9,8);
  const f0=[Math.cos(W.yaw),0,Math.sin(W.yaw)],rt=cross(f0,[0,1,0]),sd=clamp(dot(rt,to)*3,-1,1);W.sd=W.act==='die'?W.sd??sd:sd;foll(W,'roll',rl*-(W.act==='die'?W.sd<0?-1:1:W.sd)-soft((V.yaw||0)*.45,.3),wr,dt,.8,V.rf,8);
  pose(F,W,dt);
  const pc=W.pitch+.020*W.am*Math.sin(W.ph-2),cp=Math.cos(pc);W.f=[f0[0]*cp,Math.sin(pc),f0[2]*cp];W.q=qlook(W.f,W.roll);W.wet=damp(W.wet,W.act==='sac'||W.act==='brow'?.25:1,W.act==='sac'||W.act==='brow'?.16:3,dt);
  for(const L of[W.sac,W.back,W.brow])for(const e of L){e.p=F.wp(e.o);const v=sub(F.p,W.p),lv=[dot(v,qrot(W.q,[1,0,0])),dot(v,qrot(W.q,[0,1,0]))];let vis=true;if(L===W.sac)vis=lv[1]<60||lv[0]*e.o[0]>0;if(L===W.back)vis=e.p[1]>1;e.on=L===set&&e.hp>0&&vis&&(L!==W.brow||W.op)&&(L!==W.sac||F.grp(W,L,3)===e.w)}
  if(set&&W.act!=='die'){const rg=sat((W.T-88)/70);W.gun-=dt*(1+rg*1.3);if(W.gun<=0){W.ft=W.T;const A=set.filter(e=>e.hp>0),g=()=>{const e=A[Math.floor(F.r()*A.length)]||set[0];return F.wp([e.o[0]*1.3,e.o[1],e.o[2]])},ok=()=>W.act!=='die'&&F.phase==='play';W.add=(W.add||0)+1;
    if(W.act==='sac'){F.fan(g(),2.2,5,W.add%2?30:18,W.add%2?0:12);W.gun=2.5}
    else if(W.act==='back'){for(let i=0;i<7;i++)F.Q.push({t:i*.17,f:()=>ok()&&F.shoot(g(),2.1,(F.r()-.5)*12,(F.r()-.5)*10)});W.gun=2.9}
    else if(W.m==='beam'||W.wk>0)W.gun=1;else{if(!W.op)for(let i=0;i<2;i++)F.Q.push({t:i*.8,f:()=>ok()&&F.fan(W.brow[0].p,2.0,7+Math.round(rg*8),i?24:36,i?10:-6)});else{F.fan(W.brow[0].p,2.2,3+Math.round(rg*6),16);if(rg>.3)for(let i=0;i<3;i++)F.Q.push({t:.5+i*.3,f:()=>ok()&&F.shoot(W.brow[0].p,1.5,(F.r()-.5)*30,(F.r()-.5)*24)})}W.gun=W.op?2.4:3.0}
    if(W.add%5===3)F.squad('ray',W.act==='brow'?4:6,'sky',F.dir_,F.shield<=3&&(W.sup=(W.sup||0)+1)<=2?'S':'B')}}}
