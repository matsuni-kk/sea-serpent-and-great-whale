// 海の中の絵・音・文言。水=water.js 形=solid.js wreck.js forms.js 泡=burst.js
import{SUN,slot,shader,Water}from'./water.js';import{Z0,VENTS,course}from'./plan.js';import{ventState}from'./foes.js';import{frame}from'./keeper.js';import{drawKeeper}from'./keeper_big.js';import{tune,HD}from'./pressure.js';import{sound}from'./sound.js';import{draw as beast,fall,corpses,tidy,clear as beastsOff}from'./beasts.js';import{flowing}from'./syn.js';import{K}from'../../fight.js';
import{add,sub,mul,mad,norm,cross,dot,dist,len,lerp,sat,smooth,clamp,qlook,qmul,qaxis,qrot}from'../../math.js';
const R=Math.random,S=()=>R()*2-1,sph=()=>[S(),S(),S()],TAU=6.2831853,sunc=[15,14.5,12.6],AMB=[1,.52,.16],Z=[0,0,0];
// 区間ごとの水: [光の強さ, 吸い込み, まわりの明るさ, 光の網, 前照灯, 光の筋, 塵, 空, 赤の消えやすさ, 水の色3つ, 露出, 締まり]
// 露出は「手本から取った基準」に合わせて下げる。画面の6割を暗がりにし、日の筋・灯り・割れ目だけを残す
const AIR=[
 [1.20,.0014,.80,.66,0,.62,.8,1.15,2.3,1,.98,1.02,.27,1.35],
 [.88,.0016,.54,.72,.12,.70,1,.8,2.3,.96,.98,.92,.29,1.35],
 [.42,.0021,.44,.46,.45,.75,1.2,.5,3.0,.62,.70,1.16,.52,1.3],
 [.17,.0026,.56,.12,1,.16,1.4,.2,1.5,1.75,.66,.52,.98,1.08],
 [.44,.0019,.62,.12,.50,1.0,1.3,.3,2.3,.95,.84,1.10,.80,1.2],
 [.32,.0012,.25,.32,.30,.36,1.1,.25,1.7,.95,1.0,.92,.82,1.2]];
const air=f=>{if(!f)return AIR[0];const B=Z0,s=f.s,W=420;let u=0;for(let i=1;i<=5;i++)u+=smooth(B[i]-W,B[i]+W*.5,s);const i=Math.min(4,Math.floor(u)),t=u-i;return AIR[i].map((a,k)=>lerp(a,AIR[i+1][k],t))};
const G=cx=>cx.R.xd,cyOf=f=>f.mode==='rail'?f.P(f.s,0,0)[1]:f.ry;
const LINKS=(()=>{const L=[];for(let k=0;k<6;k++){const a=k/6*TAU+.3,up=k%2;L.push([a,up])}return L})();
// 粒と煙を水の中の物へ置き換える(この面の fx だけ)
function wet(cx){const fx=cx.fx;if(fx.deep)return;fx.deep=1;const B=G(cx).X,p0=fx.p.bind(fx);fx.p=(t,p,v,l,s,g,c,a=1)=>{if(t===8)return p0(t,p,v,l,s>=12?s*.8:s,g,c,s>=12?a*.12:s>=5?a*.34:a);if(t===0||t===20)return p0(t,p,mul(v,.5),l*.55,s*.8,g,c,a*.5);if(t===1)return;if(t===2||t===3||t===7||t===21&&s>.7){if(R()<.75)B.fizz(p,mul(v,.35),s*.72,l*1.1,t===2?[.35,.36,.36]:[.9,.95,.95],Math.min(.42,a*.55),0,(g||1)*.7);return}if(t===10||t===11||t===4)return;return p0(t,p,v,l,s,g,c,a)};
 fx.X.boom=(p,k=1,v=Z,o={})=>{const cy=F_.cy,d=clamp((p[1]-cy)/20,-1,1),q=d>0?1+.45*d:1+.35*d,b=B.blast(p,Math.max(5,19*Math.pow(k,.9)*q),d);if(k>1.25)for(let i=0;i<k*3;i++)fx.X.at(.08+R()*.5,()=>B.blast(mad(p,sph(),24*k),(7+R()*9)*k,d*.6));fx.light(p,mul([1,.74,.46],(3000+6500*k)*(d<-.3?1.2:.7)),120+50*k,d<-.3?.16:.30);return b};
 const tr=fx.trail.bind(fx),tl=fx.tail.bind(fx),W_=[.80,.95,1];fx.trail=(id,p,on,max,o)=>{const h=id[0]+(id[1]||'');if(h==='mf'||id[0]==='f')return tr(id,p,on,4,{...o,w:o.w*.55,al:o.al*.5});if(h==='mg'||id[0]==='g'){if(cx.dt>0){const n=1+(R()*2|0);for(let i=0;i<n;i++)B.bub(add(p,mul(sph(),.9)),mul(sph(),2.4),.07+R()*R()*.34,.8+R()*1.1)}return tr(id,p,on,16,{...o,w:.10,g:1.1,c:W_,al:.55,L:.32})}return tr(id,p,on,max,o)};
 fx.tail=(id,p,on,o)=>tl(id,p,on,{...o,w:o.w*.42,g:o.g*.36,c:W_,al:.17,L:.55});
 fx.dust=(p,k,c,n=5,v=Z)=>{for(let i=0;i<n;i++)B.fizz(mad(p,sph(),3*k),add(mul(v,.4),mul(sph(),8*k)),(2.4+R()*3)*k,1.6+R()*1.6,[.62,.58,.48],.42,0,1.6)}}
const F_={cy:0};
export default{id:'deep',big:{deep_squid:{max:30,tex:'deep_foes',det:.2,col:0,sw:[70,190]},deep_angler:{max:5,tex:'deep_foes',det:.2,col:0,sw:[90,240]},deep_eel:{max:10,tex:'deep_foes',det:.2,col:0,sw:[90,240]},deep_keeper:{det:.25,col:0,sw:[330,700]}},title:'海の中　水圧と門番',win:'門番を圧し潰した',sun:SUN,sune:22,sunc,cs:[70,300,1100],dust:[.34,.33,.29],grav:9,indoor:()=>false,canyon:()=>false,expo:cx=>air(cx?.f)[12],grade:cx=>[air(cx?.f)[13],.1,.4,.7],shader,gpu:Water,sound,
 why:{爆雷:'爆雷は浅い側で破裂する。来る前に撃つか、深い側へ潜る',熱水:'根元が光った柱は、すぐ噴き上がる。隣の隙間へ',触手:'触手は、上か下の層をまるごと払う。光った側と反対へ',体:'群れは残すと固まって突っ込む。浅い側の広い爆発でまとめて落とす',光:'炉が溜めている間に、深い側から撃つと止まる',弾:'深い側ほど弾は少ない。詰まったら潜る'},
 marks:(f,win)=>[{n:'門番',s:f.end,done:win,on:!!f.X}],
 units:{
  fish(e,cx){if(beast('fish',e,cx))return;const G_=cx.f.g_.sh?.[e.g],hot=G_?.m==='warn'?1:G_?.m==='dash'?.8:.06;G(cx).S.dyn('fish',e.id,e.p,qlook(e.f||[0,0,1],e.roll||0),1.12,[e.flash||0,0,hot,cx.time*(hot>.5?19:9)+e.id*1.7])},
  skate(e,cx){if(beast('skate',e,cx))return;G(cx).S.dyn('skate',e.id,e.p,qlook(e.f||[0,0,1],(e.roll||0)*1.2),1.15,[e.flash||0,0,.35,cx.time*3.4+e.id])},
  sub(e,cx){if(beast('sub',e,cx)){if(cx.dt>0){const h=1-e.hp/e.max;if(R()<.35)G(cx).X.bub(add(e.nose,mul(sph(),2)),[0,4,0],.10+R()*.3,1.2+R());if(R()<h*.8)G(cx).X.bub(add(e.p,[S()*7,4,S()*7]),[0,4,0],.3+R()*.7,1.6+R())}cx.fx.p(8,e.lure,Z,.022,e.wn?9:4.5,0,AMB,(e.wn?2.6:1.1)*e.lit*.5);return}const f=cx.f,to=norm(sub(f.p,e.p)),rt=norm(cross(to,[0,1,0])),k=.86+.10*Math.sin(cx.time*.5+e.id),d=norm(add(mul(to,Math.sqrt(1-k*k*.72)),mul(rt,(e.sd||1)*k*.85)));d[1]*=.25;e.fd=e.fd?norm([0,1,2].map(i=>lerp(e.fd[i],d[i],.08))):d;const q=qlook(norm(e.fd),.05*Math.sin(cx.time*.7+e.id));G(cx).S.dyn('sub',e.id,e.p,q,1.06,[(e.flash||0)*.6,0,e.wn?1:.03,0]);
   if(cx.dt>0){const b=mad(e.p,norm(e.fd),-25);if(R()<.5)G(cx).X.bub(add(b,mul(sph(),2)),mul(norm(e.fd),-9),.12+R()*.3,1.2+R());const h=1-e.hp/e.max;if(R()<h*.8)G(cx).X.bub(add(e.p,[S()*4,3,S()*4]),[0,4,0],.3+R()*.7,1.6+R())}if(e.wn)cx.fx.p(8,mad(e.p,norm(e.fd),25),Z,.03,7,0,AMB,1.2)},
  torp(e,cx){const d=norm(e.v&&len(e.v)>1?sub(e.v,mul(cx.f.f,(cx.f.vs||0)*.7)):sub(cx.f.p,e.p));if(!e.bio||!beast('torp',e,cx))G(cx).S.dyn('torp',e.id,e.p,qlook(d,cx.time*3),1.25,[e.flash||0,0,1,0]);if(cx.dt>0){const b=mad(e.p,d,-5.5);cx.fx.p(8,mad(e.p,d,5),Z,.022,3.4,0,AMB,8);const X=G(cx).X;for(let i=0;i<2;i++)X.bub(add(b,mul(sph(),.6)),mul(d,-8),.10+R()*.22,.7+R()*.7);X.fizz(b,mul(d,-4),.8,.8+R()*.5,[1,1,1],.34,0,2.4)}},
  dc(e,cx){const q=qmul(qaxis([0,1,0],cx.time*.9+e.id),qaxis([0,0,1],.12*Math.sin(cx.time*2+e.id)));G(cx).S.dyn('dc',e.id,e.p,q,1.5,[e.flash||0,0,1,0]);if(cx.dt>0){if(R()<.7)G(cx).X.bub(add(e.p,[S()*1.4,3.5,S()*1.4]),[0,3,0],.12+R()*.32,1+R());if(e.near)cx.fx.p(8,add(e.p,[0,5,0]),Z,.022,4,0,AMB,6+6*Math.sin(cx.time*30))}}},
 boss(X,cx){const f=cx.f,t=cx.time,sol=G(cx).S,[d,r]=frame(X),b=add(X.p,[0,X.dv,0]),cr=X.crush||0;if(X.fin&&X.t>8.2)return;
  const cp=drawKeeper(X,cx,G(cx).X)||X.core.p;
  // 係留の鎖: 穴の壁へ張られている。潰れる時に切れて垂れる
  LINKS.forEach(([a,up],k)=>{const o=[Math.cos(a),0,Math.sin(a)],A=add(b,add(mul(o,38),[0,up?56:-46,0])),B=add([f.C.AC[0],0,f.C.AC[2]],add(mul(o,470),[0,up?f.ry+150:f.ry-190,0])),n=34,L=dist(A,B),sl=cr>.3?Math.min(160,(X.t-1.5)**2*30):0;let pr=null;for(let i=0;i<=n;i++){const u=i/n,p=A.map((v,j)=>lerp(v,B[j],u));p[1]-=26*4*u*(1-u)+sl*(1-u);if(pr){const m=mul(add(p,pr),.5);sol.dyn('link','k'+k+'_'+i,m,qmul(qlook(norm(sub(p,pr))),qaxis([0,0,1],i%2?1.57:0)),[6.2,6.2,L/n*.44],[0,0,0,i*.37])}pr=p}});
  if(cx.dt>0){const B=G(cx).X;if(R()<.35)B.bub(add(b,[S()*34,72+R()*18,S()*34]),[0,5,0],.3+R()*1.1,2.6+R()*2);if(X.dent>.25&&R()<X.dent*.8){const a=R()*TAU,h=S()*55;B.bub(add(b,[Math.cos(a)*62,h,Math.sin(a)*62]),[Math.cos(a)*9,3,Math.sin(a)*9],.4+R()*1.6,2+R()*2)}if(X.charge>0)for(let i=0;i<3;i++){const o=norm(sph());cx.fx.p(0,mad(cp,o,34),mul(o,-150),.40,.16,0,AMB,30)}}},
 draw(cx){const{f,C,cam,dt,time}=cx,Q=G(cx),B=Q.X,sol=Q.S,F=cx.F||cx.R.F,A=air(f),l=C.lines[2],W=(i,v)=>{const k=slot(C,i);l.x[k]=v[0];l.y[k]=v[1];l.z[k]=v[2]};wet(cx);
  F_.cy=f.o?f.o[1]:cam.p[1];if(cx.cut||f.t<(F_.t||0)){B.clear();beastsOff()}tidy(f);corpses(cx);F_.t=f.t;sunc[0]=15*A[0];sunc[1]=14.5*A[0];sunc[2]=12.6*A[0];F.xMount=F_.cy;F.xHigh=A[1];F.xGorge=A[2];F.xBay=A[3];W(0,[A[4],A[5],A[6]]);W(1,[A[7],1,A[8]]);W(2,[A[9],A[10],A[11]]);sol.z=f.s;
  // 味方の爆雷(見本)
  const D=f.g_.D;if(D)for(const c of D.c)if(!c.done&&c.p&&D.t>c.t0){sol.dyn('ally','al'+c.t0,c.p,qaxis([0,1,0],time*2),1.7,[0,0,0,0]);if(dt>0){B.bub(add(c.p,[S(),4,S()]),[0,2,0],.2+R()*.3,1.2);cx.fx.p(8,add(c.p,[0,5,0]),Z,.022,3,0,[1,.9,.7],8)}}
  // 熱水の柱
  const V=[];if(f.mode==='rail')for(const v of VENTS){const ds=v.s-f.s;if(ds>760||ds<-120)continue;const q=ventState(f,v),p=f.P(v.s,v.l,0),a=C.main,j=Math.min(a.N-1,Math.round(v.s/8));V.push([ds,{p:[p[0],a.y[j]-a.c[j]+11+(v.id%4)*2,p[2]],r:v.r,q:Math.max(.10,q),s:(v.id*.377)%1,h:190}]);if(dt>0&&q>.1&&R()<.7)B.bub([p[0]+S()*4,a.y[j]-a.c[j]+20,p[2]+S()*4],[S()*3,q>1?34:12,S()*3],.2+R()*.8*(q>1?1.4:.6),1.4+R())}
  V.sort((a,b)=>b[0]-a[0]);B.vents(V.slice(-10).map(v=>v[1]));cx.vents=V;
  if(dt>0&&f.phase!=='over'){const J=cx.J,q=J.q,up=J.u,bk=mul(J.f,-1),rt=qrot(q,[1,0,0]),vs=f.vs||140;
   // 噴射: 細かい泡の帯。加速すると太い
   const bo=f.boost||0;for(const e of[-1,1])for(let i=0;i<2+bo*3;i++){const p=add(mad(J.p,bk,9+R()*vs*dt),mul(rt,e*1.45));B.bub(add(p,mul(sph(),.3)),add(mul(bk,-vs*.10),mul(sph(),3)),.05+R()*R()*.20*(1+bo),.5+R()*.7)}if(R()<.6+bo)B.fizz(mad(J.p,bk,13),mul(sph(),2),.9+bo,.7,[1,1,1],.20+.16*bo,0,2.2);
   if(Math.abs(f.vh)>16||Math.abs(f.vl)>30)for(const e of[-1,1])if(R()<.7)B.bub(mad(J.p,rt,e*6.2),mul(sph(),2),.04+R()*.13,.6+R()*.6);
   // 弾の跡
   let n=0;for(const a of f.A){if(a.k===3||n++>9)continue;if(R()<.5)B.bub(mad(a.p,norm(a.v),-R()*13),mul(sph(),2),.05+R()*.14,.35+R()*.4)}
   for(const b of f.B)if(R()<.35)B.bub(b.p.slice(),mul(sph(),1.5),.10+R()*.2,.4+R()*.4);
   if(f.lz?.p&&f.lz.t>.28){const d=f.lz.d,p=f.nose();for(let i=0;i<9;i++){const o=norm(sph());B.bub(add(mad(p,d,8+R()*R()*230),mul(o,3.8)),mul(o,16),.14+R()*.5,.6+R()*.8)}if(R()<.5)B.fizz(mad(p,d,20+R()*160),mul(sph(),5),2.4,.8,[.9,1,1],.26,0,1.8)}}
  // 照準の輪: いまの爆発の広がりと同じ大きさ。広い時は太くゆるい輪、狭い時は細く鋭い輪
  if(f.phase==='play'&&f.aimP&&!f.beam?.cl){const q=tune(f),r=f.lo.ms*q.R,p=f.over?.p||mad(f.p,norm(sub(f.aimP,f.p)),170),v=norm(sub(p,cam.p)),x=norm(cross(v,[0,1,0])),y=cross(x,v),P=[],z=dist(p,cam.p)/170,ro=time*(q.t<0?1.6:.35),k=clamp(sat(Math.abs(q.t)*1.6),.3,1);for(let i=0;i<=48;i++){const a=i/48*TAU;P.push(add(p,add(mul(x,Math.cos(a)*r),mul(y,Math.sin(a)*r))))}cx.fx.strip(P,()=>(q.t>0?.34:.22)*z,[1,.93,.78],()=>(q.t<0?2.6:1.1)*k,21,.3);
   for(let i=0;i<4;i++){const a=ro+i*TAU/4,c=add(mul(x,Math.cos(a)),mul(y,Math.sin(a)));cx.fx.strip([mad(p,c,r*(q.t<0?1.0:.90)),mad(p,c,r*(q.t<0?1.9:1.0))],()=>.30*z,[1,.93,.78],()=>2.2*k,21,.3)}}
  if(dt>0)flowing(cx.au,f,cx.vents,f.phase!=='over');B.step(dt,cam,time)},
 lights(Ls,cx){const f=cx.f,put=(p,c,r)=>{if(Ls.length<62)Ls.push({p,c,r})},LM=G(cx).LM||[];
  // 自機と大きい敵の後ろ上から弱い光。暗い水でも輪郭が残る
  {const J=cx.J,A=air(f),k=1/Math.max(.3,A[12]);if(J&&f.phase!=='over')put(add(J.p,add(mul(J.f,-13),mul(J.u,15))),mul([.55,.95,1],420*k),44);let n=0;for(const e of f.E){if(n>7)break;if(e.k!=='sub'&&e.k!=='skate'||e.gone||e.m==='fix')continue;n++;put(add(e.p,add(mul(norm(sub(e.p,f.p)),14),[0,16,0])),mul([.55,.95,1],(e.k==='sub'?1500:700)*k),e.k==='sub'?70:46)}}
  {const kl=Math.pow(1/Math.max(.3,air(f)[12]),1.05);let a=0,b=LM.length;const s=f.mode==='rail'?f.s:1e9;while(a<b){const m=a+b>>1;LM[m].z<s-30?a=m+1:b=m}for(let i=a,n=0;i<LM.length&&n<8&&LM[i].z<s+330;i++,n++){const e=LM[i],w=.86+.14*Math.sin(cx.time*7+e.t[0]*50)*Math.sin(cx.time*3.1+e.t[0]*90);put(e.lp,mul([1,.56,.22],e.t[2]*(e.w||2600)*w*kl),e.w>4000?170:100)}}for(const[ds,v]of(cx.vents||[]).slice(-5)){const q=v.q;put([v.p[0],v.p[1]+6+sat(q-1)*26,v.p[2]],mul([1,.40,.11],(2600*sat(q)+21000*sat(q-1))*(.85+.15*Math.sin(cx.time*23+v.s*9))),130)}
  for(const e of f.E)if(e.k==='sub'&&e.fd){if(e.lure)put(e.lure,mul(AMB,(e.wn?3600:1100)),e.wn?80:52);else if(e.wn)put(mad(e.p,norm(e.fd),27),mul(AMB,3800),70)}
  const X=f.X;if(X&&!(X.fin&&X.t>4.3)){const lt=X.lit??1,ey=X.eye??1;const[d,r]=frame(X),b=add(X.p,[0,X.dv,0]),k=1-(X.crush||0),fk=.86+.14*Math.sin(cx.time*9)*Math.sin(cx.time*4.3),dm=k*(1-X.dent*.45)*fk;
   for(const[a,y,c]of[[-1.0,62,12000],[1.0,62,12000],[0,-70,11000],[-.9,-44,9000],[.9,-44,9000],[0,96,9000]]){const o=add(mul(d,Math.cos(a)),mul(r,Math.sin(a)));put(add(add(b,mul(o,82)),[0,y,0]),mul([1,.62,.31],c*dm*1.35*lt),150)}const op=X.open||0;if(op>.02)put(add(add(b,mul(d,88)),[0,-4,0]),mul([1,.45,.14],(9000+16000*(X.charge||0))*op*k*fk),210);else if(X.act==='in')put(add(add(b,mul(d,96)),[0,-4,0]),mul([1,.45,.14],7000*ey),170);
   for(const e of X.arm)if(e.on)put(mad(e.p,norm(sub(f.p,e.p)),13),mul([1,.56,.20],1500),46)}},
 ev(e,cx){const{f,fx}=cx,B=G(cx).X,at=(p,r,d)=>{let b=null;for(const q of B.X)if(q.t<.02&&dist(q.p,p)<Math.max(6,r*.6)){b=q;break}if(!b)b=B.blast(p,r,d);b.r=r;b.d=d;b.L=lerp(.62,1.35,sat(d*.8+.6));return b};switch(e.t){
  case'cblast':at(e.p,K.blastR*e.R*.92,e.d);for(let i=0;i<(e.d>0?6:0);i++)B.fizz(mad(e.p,norm(sph()),K.blastR*e.R*.6),[0,4,0],9+R()*7,1.6+R(),[1,1,1],.30);break;
  case'mhit':at(e.p,Math.max(5,e.z*.92),e.d);break;
  case'dcboom':at(e.p,17.5,.85);cx.cam.sh=Math.min(.7,(cx.cam.sh||0)+.18);break;
  case'kill':if(e.e&&e.e.k===e.k)fall(e.e);if(e.k==='fish')at(e.p,5.5,.35);else if(e.k==='torp')at(e.p,9,.1);else if(e.k==='dc')at(e.p,17,.8);else if(e.k==='skate')at(e.p,10,.2);else if(e.k==='sub'){at(e.p,30,-.25);for(let i=0;i<5;i++)fx.X.at(.10+i*.11,()=>B.blast(mad(e.p,norm(sph()),18),8+R()*8,.2));for(let i=0;i<9;i++)B.fizz(mad(e.p,sph(),18),[0,-3,0],10+R()*8,3+R()*2,[.40,.37,.31],.5,0,1.4)}break;
  case'clang':fx.sparks(e.p,9,norm(sub(f.p,e.p)),80,[1,.80,.5],40);for(let i=0;i<5;i++)B.bub(e.p.slice(),mul(sph(),9),.1+R()*.25,.8);break;
  case'dcs':break;case'tubes':for(let i=0;i<6;i++)B.bub(add(e.p,mul(sph(),4)),[0,3,0],.2+R()*.4,1.2);break;
  case'torpfire':for(let i=0;i<16;i++)B.bub(add(e.p,mul(sph(),6)),mul(sph(),9),.2+R()*.7,1.2+R());B.fizz(e.p,Z,7,1.2,[1,1,1],.36);break;
  case'fishdash':for(let i=0;i<20;i++)B.bub(add(e.p,mul(sph(),14)),mul(sph(),6),.15+R()*.3,1+R()*.6);break;
  case'ventblow':for(let i=0;i<5;i++)B.fizz(add(e.p,[S()*6,R()*8,S()*6]),[S()*4,26+R()*20,S()*4],7+R()*5,1.6+R(),[.7,.6,.5],.5);cx.cam.sh=Math.min(.5,(cx.cam.sh||0)+.08);break;
  case'slap':for(let i=0;i<60;i++){const l=S()*90;B.bub(add(add(f.p,mul(f.rt,l)),[0,e.b*13+S()*5,0]),[S()*8,e.b*3,S()*8],.2+R()*.9,1+R()*1.2)}for(let i=0;i<8;i++)B.fizz(add(add(f.p,mul(f.rt,S()*70)),[0,e.b*14,0]),Z,8,1.1,[1,1,1],.3);cx.cam.sh=Math.min(1,(cx.cam.sh||0)+.5);break;
  case'creak':for(let i=0;i<14;i++)B.bub(add(e.p,mul(sph(),6)),mul(sph(),10),.4+R()*1.6,1.8+R()*1.6);B.blast(e.p,9*e.k,-.7,[1,.7,.4]);cx.cam.sh=Math.min(.8,(cx.cam.sh||0)+.22*e.k);break;
  case'crushstep':cx.cam.sh=Math.min(1,(cx.cam.sh||0)+.6);B.blast(e.p,60,-.6);break;
  case'implode':{B.blast(e.p,130,-1,[1,.80,.55],1.6);fx.light(e.p,[52000,36000,22000],700,.5);cx.cam.sh=1.5;for(let i=0;i<9;i++)fx.X.at(.32+i*.13,()=>B.blast(mad(e.p,sph(),56),24+R()*26,i<4?-.5:.7));for(let i=0;i<70;i++)fx.X.at(.35+R()*.8,()=>B.bub(mad(e.p,sph(),50),add(mul(sph(),44),[0,24,0]),1+R()*3.6,3+R()*3));for(let i=0;i<9;i++)fx.X.at(.4+R()*.5,()=>B.fizz(mad(e.p,sph(),70),add(mul(sph(),26),[0,70,0]),18+R()*16,2.4+R()*1.6,[.6,.58,.52],.2));break}}},
 hint(f,q){if(f.X&&f.X.T>(f.X.lim||132)-12&&f.X.act!=='die')return[null,f.X.act==='arm'?'水圧が限界に近い: 浅い側の広い爆発で触手を外す':'水圧が限界に近い: 炉を急いで壊す',-1];const u=f.g_;if(!u||f.mode!=='rail')return null;if(u.D)return[null,'浅い所では広がり、深い所では一点に潰れる',-1];if(f.s>1080&&f.s<2000&&!q.up_){if(f.h>6&&f.ch>.4)q.up_=1;return[q.K||0,'上へ寄って撃つ: 群れをまとめて',0]}if(f.s>1560&&f.s<2600&&!q.dn_){if(f.h<-6&&f.ch>.4)q.dn_=1;return[q.K||0,'下へ寄って撃つ: 装甲を抜く',0]}return null}};
