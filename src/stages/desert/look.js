// 砂漠の絵と音。柱は計算側と同じ pieces() で置くので、見た目と当たりがずれない。風の向きは全部ひとつ(WIND)
import{meshes,statics,place,has,WIND}from'./form.js';import{shader,HOLE,SUNB,TW}from'./shade.js';import{A,GAP}from'./plan.js';import{pieces,lintel,PL,fallDir}from'./pillars.js';import{hs,HALL,at}from'./terrain.js';import{SUN}from'../../renderer.js';
import{titan,titanEv,roam}from'./titan.js';import{looks}from'./mobs_look.js';import{sound}from'./sound.js';import{aimDir}from'./boss.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook,qbasis,qnorm}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0],UP=[0,1,0],WD=[WIND[0],0,WIND[1]];
export const SANDC=[.60,.44,.27],STONEC=[.62,.50,.36],HOT=[1,.52,.18],MARK=[1,.14,.20],GOLD=[1,.74,.34];
const SUN0=norm([.676,.29,-.676]);let SUNH=SUN0;
// 道のりごとの露出。日なたの砂が画面の大半を占める砂丘と尾根はいちばん絞り、影の多い大通りと都、もやの砂嵐は少し開ける
const EXK=[[0,.245],[900,.25],[2200,.335],[3300,.36],[3900,.43],[5000,.38],[6700,.37],[7300,.41],[9000,.355],[10700,.315],[12400,.26],[16700,.26],[17500,.262],[19200,.305]],EXs=f=>{if(!f||f.mode!=='rail')return .30;let i=0;while(i<EXK.length-2&&f.s>EXK[i+1][0])i++;const[a,x]=EXK[i],[b,y]=EXK[i+1];return lerp(x,y,smooth(a,b,f.s))};
// 締まり: [暗い側の沈み, 影の色]。影は青紫のまま。神殿の中は元から暗いので弱く
const GR=[1.5,.5,.42,.7],GI=[1.12,.7,.45,.4];
let HK=0;let Q=new Map(),pv=new Map(),nx=new Map();
// まとめて置く。id があれば前のコマの場所も渡す(速く動く物のぶれ)
export const put=(m,p,q,s=1,t=1,id)=>{const o=id!==undefined?pv.get(id):null;let L=Q.get(m);if(!L)Q.set(m,L=[]);L.push([p,q,s,o?.[0]||p,o?.[1]||q,o?.[2]||s,Array.isArray(t)?t:[t,(typeof id==='number'?id*.377:.3)%1,0,0]]);if(id!==undefined)nx.set(id,[p,q,s])};
const lit=e=>1+(e.flash||0)*2.2;
const toUp=u=>{const w=1+u[1];return w<1e-4?[1,0,0,0]:qnorm([u[2],0,-u[0],w])}; // 真上 → u の最小の回転
let PT=null,FI=null,WV=[],BOLT=null,nb=2,rn=0;
// 砂の波: 倒れた柱の両側へ走る畝
const wave=(p,n,L,h,sp,T)=>{WV.push({p:p.slice(),n,L,h,sp,T,t:0});if(WV.length>26)WV.shift()};
// ---- 柱1本 ----
const KIND={col:['col','col'],bud:['bud','col'],pier:['pier','pier'],ob:['ob','ob']};
function pillar(q,cx,g){const P=q.P,cam=cx.cam,d=Math.hypot(P.x-cam.p[0],P.z-cam.p[2]),w=[P.r/8,P.h0/100,P.r/8],rnd=(P.sd_*7.3+P.id*.37)%1,vr=hs(P.id,P.ri,61),qt=P.ty==='ob'?0:P.ty==='pier'?(vr<.5?0:-P.sd):vr*4|0,q0=qt?qmul(qlook(P.F,0),qaxis(UP,-qt*1.5708)):qlook(P.F,0);
 const T=P.ty==='ob'?[1,rnd,14,14]:P.ty==='pier'?[1,rnd,30,11]:[.92+.2*rnd,rnd,0,0];
 if(P.ch==='s'){put(d<520?'d_seat':'d_seat1',[P.x,P.y-1.5,P.z],qlook(mul(P.R,-P.sd),0),.72,[1,rnd,0,3.2]);return}
 if(P.ch==='b'){const k=P.h/(58*P.h0/100);put(d<230?'d_stub':'d_stubL',[P.x,P.y-Math.max(0,1-k)*58*P.h0/100,P.z],qmul(q0,qaxis(UP,rnd*6.28)),[w[0],w[1]*Math.max(1,k),w[2]],T);return}
 const sink=q.up_!==undefined&&q.up_<1?(1-smooth(0,1,q.up_))*P.h*.97:0,[k0,k1]=KIND[P.ty==='col'&&hs(P.id,P.ri,62)<.38?'bud':P.ty==='bud'&&hs(P.id,P.ri,62)<.30?'col':P.ty];
 if(q.st==='up'){const sh=q.shk>0?Math.sin(cx.time*61)*.010*q.shk:0;put(d<235?'d_'+k0+'0':'d_'+k0+'1',[P.x,P.y-sink-.6,P.z],sh?qmul(qaxis(P.R,sh),q0):q0,w,T,sink||sh?'P'+P.id:undefined);if(P.crk||P.ring)crack(q,cx,qlook(P.F,0),w,sink,rnd,d);return}
 const C=PL.cut,pc=pieces(q,g);for(const c of pc){const o=c.k?mad(c.a,c.u,-C[c.k-1]*P.h):[P.x,P.y-.6,P.z],n=c.k===3?k0+'D':k1+'ABC'[c.k];put('d_'+n,o,c.k?qmul(toUp(c.u),q0):q0,w,T,'P'+P.id+'_'+c.k)}}
// ひび: 撃てる側に貼る。溜まると奥から光り、倒れる先が砂の上に出る
function crack(q,cx,q0,w,sink,rnd,d){if(d>900||sink>4)return;const P=q.P,f=cx.f,flat=P.ty==='pier'||P.ty==='ob',ring=P.ring;const L=ring?[0]:P.crk;for(const sd of L){const e=q.posts?.find(e=>e.sd===sd||ring),on=e?.on?1:0,k=q['g'+sd]=lerp(q['g'+sd]||0,on,Math.min(1,cx.dt*9+.001)),dm=e?1-sat(e.hp/e.max):0;
  const fd=ring?norm([f.p[0]-P.x,0,f.p[2]-P.z]):norm(add(mul(P.R,sd*.62),mul(P.F,-.78))),t=[1+k*.3,rnd,k*(.8+.2*Math.sin(cx.time*9))+dm*1.5,0],y=P.y-.6;
  if(flat&&!ring)put('d_crkf',add([P.x,y,P.z],mul(P.R,sd*P.r*.47)),q0,[w[0]*.52,w[1],w[2]],t);else put('d_crk',[P.x,y,P.z],qlook(fd,0),w,t);
  if(k>.05&&e){const dir=ring?aimDir(f,q):fallDir(P,sd);aimLine(cx,q,dir,k,e)}}}
// 倒れる先の予告: 砂の上に、柱の長さの2本線と先の矢
function aimLine(cx,q,dir,k,e){const{fx,F,time}=cx,P=q.P,n=[-dir[2],0,dir[0]],pt=(r,s)=>{const x=P.x+dir[0]*r+n[0]*s,z=P.z+dir[2]*r+n[2]*s;return[x,F.height(x,z)+1.6,z]},L=P.h*1.02,c=e.hit?.()?[1,.86,.42]:[1,.70,.36];
 for(const s of[-1,1]){const A=[];for(let i=0;i<=9;i++)A.push(pt(P.r+4+(L-P.r-4)*i/9,s*P.r*.95));fx.strip(A,()=>.55,c,i=>k*(.7+.2*i),21,.3)}
 for(let j=0;j<3;j++){const u=(time*.9+j/3)%1,r=lerp(P.r+8,L,u),a=k*2.6*Math.sin(3.1416*u);fx.strip([pt(r-7,-P.r*.8),pt(r,0),pt(r-7,P.r*.8)],()=>.8,c,()=>a,21,.3)}}
const beamQ=(x,y0)=>{const z=norm(cross(x,y0)),y=cross(z,x);return qbasis(x,y,z)};
function lintels(q,q2,cx,g){const o=lintel(q,q2,g);if(!o)return;const P=q.P,wd=P.ty==='pier'?1.12:1,t=[1,(P.sd_*5.1)%1,0,-2.2];if(o.st<2){const w=sub(o.b,o.a),l=len(w)||1,x=mul(w,1/l),mv=o.st?1:0,k=l/GAP;put('d_beam',o.a,beamQ(x,UP),[k,wd,wd],t,mv?'Lb'+P.id:undefined);put('d_beam',o.b,beamQ(mul(x,-1),UP),[k,wd,wd],t,mv?'Lc'+P.id:undefined);return}
 const s=o.sp;for(const h of[-1,1]){const tl=h*Math.min(.5,s*.55),x=norm(add(mul(o.u,-h),[0,-h*Math.sin(tl)*.6*(o.dn?.35:1),0])),e=mad(o.c,o.u,h*(28+s*5));put('d_beam',[e[0],Math.max(e[1],g(e[0],e[2])+2.2),e[2]],qmul(beamQ(x,UP),qaxis([1,0,0],h*s*.7)),[1,wd,wd],t,'L'+(h<0?'b':'c')+P.id)}}
// ---- 風景 ----
function world(cx,hall){const{f,cam,time}=cx,F=f.f,cp=cam.p,ring=f.mode!=='rail';for(const o of PT){const inH=o.S>=A[4]&&o.S<A[5];if(hall?!inH&&(o.S<A[4]||o.S>A[5]+1200||f.s<A[5]-1300):inH&&(f.s<A[4]-800||f.s>A[5]))continue;const x=o.p[0]-cp[0],z=o.p[2]-cp[2],D=Math.hypot(x,z);if(D>o.far)continue;const s=o.pole?1:Array.isArray(o.s)?Math.abs(o.s[1]):o.s,k=x*F[0]+z*F[2];if(!ring&&k<-(90+70*s))continue;
  if(o.pole){put('d_pole',o.p,[0,0,0,1],[.75,o.h,.75],[1,.3,0,0]);if(D<1500)flag(o,time,D);continue}
  put(o.m[D>o.sw&&o.m[1]?1:0],o.p,o.q,o.s,o.t);if(o.fire){const w=fireW(o,time);put('d_flame',[o.p[0],o.p[1]+11.2,o.p[2]],qaxis(UP,o.fire*1.7),[11,15*w,11],[1,(o.fire*.37)%1,2,0]);if(cx.dt>0&&D<520&&R_()<.22)cx.fx.p(0,add(o.p,[S()*3,16+R_()*6,S()*3]),[S()*5,12+R_()*12,S()*5],.7+R_()*.9,.06+R_()*.06,0,[1,.50,.14],16)}}}
const fireW=(o,t)=>.88+.10*Math.sin(t*9.1+o.fire*2.3)+.07*Math.sin(t*15.7+o.fire*5.1)+.05*Math.sin(t*3.3+o.fire);
// 火皿の光。自機の少し後ろから先の、近い順に10個まで
function lights(Ls,cx){const f=cx.f;if(f.mode!=='rail'||!FI||f.s<A[4]-900||f.s>A[5])return;let n=0;for(const o of FI){if(o.S<f.s-70)continue;if(n++>=10||Ls.length>=58)break;const w=fireW(o,cx.time);Ls.push({p:[o.p[0],o.p[1]+18,o.p[2]],r:96,c:[2100*w,960*w,265*w]})}}
// 吹き流し: 根元から先へ波が走る
function flag(o,time,D){const n=D<420?18:D<900?9:5,L=o.L/n;let p=[o.p[0],o.p[1]+o.h-4,o.p[2]],a0=Math.atan2(WD[2],WD[0]);const w=o.id*.7;for(let i=0;i<n;i++){const k=i/n,gu=.75+.25*Math.sin(time*.6+w),a=a0+(.10+.5*k)*Math.sin(time*3.4-k*6.5+w)*gu,b=-.10-.34*(1-gu)-.20*k+.16*Math.sin(time*2.5-k*5+w*2),d=[Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)];put('d_flag',p,qlook(mul(d,-1),0),[1,9,L*1.03],[1,(w%1+1)%1,k,1/n],'F'+o.id+'_'+i);p=mad(p,d,L)}}
// 風: 地面を這う砂の筋、砂丘の頂からたなびく砂煙
function wind(cx,hall,storm){const{f,fx,F,dt,cam}=cx;if(dt<=0)return;const v=mul(WD,34+30*storm);if(hall>.5){if(R_()<.5){const p=f.P(f.s+60+R_()*340,S()*46,20+R_()*50);fx.p(6,p,[S()*2,-1.5,S()*2],3,.12+R_()*.2,0,[1,.84,.58],1.4)}return}
 for(let i=0;i<2+storm*4;i++){const p=add(cam.p,add(mul(f.f,30+R_()*300),mul(f.rt,S()*150)));p[1]=F.height(p[0],p[2])+1+R_()*R_()*9;fx.p(23,p,add(v,[S()*6,R_()*3,S()*6]),1.1+R_()*.9,.09+R_()*.12,0,[1,.82,.55],1.5)}
 if(R_()<.35+.5*storm){const p=add(cam.p,add(mul(f.f,90+R_()*420),mul(f.rt,S()*210)));p[1]=F.height(p[0],p[2])+2;fx.p(3,p,add(v,[0,2,0]),2.2+R_()*1.4,5+R_()*6,1.9,SANDC,.11+.10*storm)}
 if(storm>.05)for(let i=0;i<2;i++)if(R_()<storm*.7){const p=add(cam.p,add(mul(f.f,45+R_()*190),mul(f.rt,S()*95)));p[1]=F.height(p[0],p[2])+1.5+R_()*2.5;fx.p(3,p,add(mul(v,1.25),[S()*5,1.5,S()*5]),1.0+R_()*.7,3.2+R_()*4.2,2.4,SANDC,.20)} // 手前をはって流れる砂煙
 for(let i=0;i<5;i++){const p=add(cam.p,add(mul(f.f,130+R_()*760),mul(f.rt,S()*430))),h=F.height(p[0],p[2]),a=F.height(p[0]-WD[0]*9,p[2]-WD[2]*9),b=F.height(p[0]+WD[0]*9,p[2]+WD[2]*9);if(h-b>3.4&&h-a>-1.2&&h-a<3.6){for(let j=0;j<2;j++)fx.p(3,[p[0]+S()*9,h+1.2,p[2]+S()*9],add(mul(v,.75+R_()*.4),[0,5+R_()*4,0]),1.8+R_()*1.6,3.5+R_()*4.5,2.3,[.74,.57,.37],.16);break}}}
// 砂の竜巻: 砂嵐の中と、砂丘の海の遠くを歩く。[出る道のり, 消える道のり, いる道のり, 左右m, 高さ, 太さ]
function twist(cx){const{f,fx,F,time,dt}=cx;if(f.mode!=='rail')return;for(let i=0;i<TW.length;i++){const[a,b,s,l,H,w]=TW[i];if(f.s<a||f.s>b)continue;const k=smooth(a,a+260,f.s),p=f.P(Math.min(cx.C.L-5,s+60*Math.sin(time*.11+i)),l+70*Math.sin(time*.17+i*2),0);p[1]=F.height(p[0],p[2])-3;put('d_twist',p,qaxis(UP,time*.23+i*2),[w*k,H*(.35+.65*k),w*k],[1,.3+i*.17,1,0],'TW'+i);put('d_twist',p,qaxis(UP,-time*.13+i*3),[w*1.65*k,H*(.30+.62*k),w*1.65*k],[1,.6+i*.13,1,1],'TX'+i);if(dt>0)for(let j=0;j<3;j++){const g=R_()*6.28,r=w*(.05+.34*R_()**1.6);fx.p(3,[p[0]+Math.cos(g)*r,p[1]+4,p[2]+Math.sin(g)*r],[-Math.sin(g)*26,12+R_()*16,Math.cos(g)*26],2.4+R_()*1.6,(10+R_()*16)*w/330,2.2,SANDC,.30)}}}
// 砂嵐の稲妻: 一瞬だけ、遺跡が黒い輪郭で浮かぶ
function storm(cx,k){const{f,fx,dt,au,time}=cx;if(BOLT){BOLT.t+=dt;const t=BOLT.t,e=t<.07?1:t<.13?.25:t<.21?.9:Math.exp(-(t-.21)*7)*.7;if(t<.34)for(const L of BOLT.L)fx.strip(L.P,()=>L.w,[.72,.80,1],()=>e*L.a,20,BOLT.s);if(t>1.2)BOLT=null;return k*e}
 if(k>.5&&f.phase==='play'&&(nb-=dt)<=0){nb=2.6+R_()*2.6;const l=S()*300,b=f.P(f.s+520+R_()*260,l,0),L=[],mk=(a,z,n,w,al)=>{const P=[a];for(let i=1;i<n;i++){const u=i/n;P.push(add(add(mul(a,1-u),mul(z,u)),mul(sph(),Math.min(46,dist(a,z)*.10))))}P.push(z);L.push({P,w,a:al});return P};b[1]=cx.F.height(b[0],b[2]);const top=add(b,[S()*160,520,S()*160]),M=mk(top,b,15,2.4,26);for(let i=0;i<4;i++){const p=M[3+(R_()*9|0)];mk(p,add(p,[S()*150,-60-R_()*90,S()*150]),6,.9,11)}BOLT={t:0,L,s:R_()};fx.light(add(b,[0,120,0]),[90000,105000,150000],900,.24);au.f('blast_xl',b,{rate:.42,g:-1,delay:.45+R_()*.5,near:.6});au.f('blast_l',b,{rate:.7,g:-5,delay:.4,near:.6})}return 0}
// 影の中の鳥の群れ: 大きさの比べ物
function birds(cx){const{f,time}=cx;if(f.mode==='rail'&&f.s>A[4]-200&&f.s<A[5]+60)return;const n=f.mode==='rail'?11:14,s0=Math.floor(f.s/900)*900+760;for(let i=0;i<n;i++){const a=time*.16+i*.57,r=52+13*(i%4),c=f.mode==='rail'?f.P(Math.min(s0,cx.C.L-20),(Math.floor(f.s/900)&1?-1:1)*150,96):[f.AC[0]+160,210,f.AC[2]-120],p=add(c,[Math.cos(a)*r,(i%5)*7+4*Math.sin(time*.5+i),Math.sin(a)*r*.8]),d=[-Math.sin(a),0,Math.cos(a)],fl=Math.sin(time*(2.2+.3*(i%3))+i*2)*(Math.sin(time*.4+i)>.1?.55:.10)+.12;for(const w of[-1,1]){const q=qmul(qlook(d,-.35),qaxis([0,0,1],w*fl));put('d_wing',p,q,[w*2.6,1,1.5],[1,.3,0,0],'B'+i+w)}}}
export const dustAt=(fx,p,n,v,sz,al,c=SANDC,L=1.6)=>{for(let i=0;i<n;i++){const d=norm([S(),.35+R_()*.6,S()]);fx.p(3,add(p,mul(sph(),sz*.6)),mul(d,v*(.4+R_()*.9)),L*(.7+R_()*.8),sz*(.6+R_()*.8),1.9,c,al)}};
export const chunks=(fx,p,n,r,v,sp,s0=1,L=2.4)=>{if(fx.deb.length>420)return;for(let i=0;i<n;i++){const d=norm(add(sph(),[0,.35,0])),q=qnorm([S(),S(),S(),S()]),a=add(p,mul(sph(),r));fx.deb.push({p:a,pp:a,q,pq:q,v:add(v,mul(d,sp*(.35+R_()))),w:mul(sph(),7),s:s0*(.35+R_()*R_()*1.5),mesh:'d_rk'+(R_()*3|0),t:0,L:L*(.7+R_()*.6),tint:.9})}};
const MOB=looks({put,wave,chunks,dustAt,WD});
export default{id:'desert',big:{memnos:{max:1,det:.3,col:0,sw:[330,900]},desert_fish:{max:16,tex:'desert_foes',det:.2,col:0,sw:[70,190]},desert_scorpion:{max:6,tex:'desert_foes',det:.2,col:0,sw:[90,240]},desert_cobra:{max:6,tex:'desert_foes',det:.2,col:0,sw:[90,240]}},title:'砂漠　石柱と巨像',win:'巨像メムノスを撃破',sun:[.676,.29,-.676],sune:25,sunc:[30,24,15.8],cs:[80,330,1250],dust:SANDC,grav:34,expo:cx=>lerp(EXs(cx?.f),.84,HK),grade:()=>GR.map((v,i)=>lerp(v,GI[i],HK)),indoor:f=>f.mode==='rail'&&f.s>A[4]&&f.s<A[5],canyon:()=>false,
 why:{柱:'倒れて来る柱は、横転でかわすか、くぐる',砂の波:'足踏みの砂の波は、高く飛んで越える',投石:'投げられた岩は撃ち落とせる',体:'石柱から離れて飛ぶ'},shader,
 meshes(){const o=meshes();if(!o.d_wing)o.d_wing=o.d_flag;return o},statics,
 init(cx){PT=place(cx.C,cx.F);FI=PT.filter(o=>o.fire);const a=at(cx.C.main,A[4]+1500);SUNH=norm([a.hx*.40-a.hz*.24,.90,a.hz*.40+a.hx*.24]);WV=[];BOLT=null},
 units:{...MOB.units,post(){},shin(){},core(){},
  scarab(e,cx){const q=qlook(e.f,e.roll);put('d_scarab',e.p,q,1,lit(e),e.id);if(cx.dt>0&&R_()<.6)cx.fx.p(8,add(e.p,qrot(q,[0,0,7])),mul(e.f,-30),.05,2.0,0,HOT,7)},
  falcon(e,cx){const q=qmul(qlook(e.f,e.roll),qaxis([1,0,0],.05*Math.sin(cx.time*4+e.id)));put('d_falcon',e.p,q,1,lit(e),e.id);for(const x of[-9,9])cx.fx.trail('fa'+e.id+x,add(e.p,qrot(q,[x,0,5])),1,14,{w:.5,g:-.3,c:GOLD,k:21,al:1.6,L:.32})},
  bull(e,cx){const q=qlook(e.f,e.roll||0),{fx,dt}=cx;put('d_bull',add(e.p,[0,-8,0]),q,1,[lit(e),(e.id*.37)%1,e.wn?1:.25,0],e.id);if(dt>0){for(const x of[-9,9])if(R_()<.7)fx.p(3,add(e.p,qrot(q,[x,-7,11])),add(mul(e.f,-16),[S()*6,7+R_()*8,S()*6]),1.1+R_()*.9,2.6+R_()*2.4,2.2,SANDC,.30)}if(e.wn){fx.p(8,add(e.p,[0,9,0]),Z,.03,6,0,MARK,3)}},
  burrow(e,cx){const{fx,dt,time}=cx,q=qlook(e.f,0),y=e.gy??e.p[1];if(e.up>0){const v=e.u0<.5?-.9*(1-e.u0/.5):e.up<.5?.9*(1-e.up/.5):0;put('d_burrow',e.p,qmul(q,qaxis([1,0,0],v*-1)),1,lit(e),e.id);if(dt>0&&R_()<.8)fx.p(3,add(e.p,mul(sph(),9)),[S()*4,-10,S()*4],.9,1.8+R_()*2,1.6,SANDC,.34)}
   const k=1-sat((e.up>0?1:0)*1.2*sat(e.u0/.3)),h=1+.12*Math.sin(time*7+e.id);if(k>.05||e.up>0)put('d_mound',[e.p[0],y-.8,e.p[2]],q,[13,Math.max(3,11*h*(e.up>0?.5:1)),14],[1,(e.id*.31)%1,0,0],e.id+.5);
   if(dt>0&&!(e.up>0)){for(let i=0;i<2;i++)fx.p(3,[e.p[0]+S()*9,y+4+R_()*3,e.p[2]+S()*7],add(mul(WD,14),[S()*4,6+R_()*7,S()*4]),.9+R_()*.8,2.2+R_()*2.2,2.2,SANDC,.30)}if(e.wu>0){fx.p(8,[e.p[0],y+7,e.p[2]],Z,.03,3+6*e.wu,0,MARK,2+3*e.wu)}},
  barge(e,cx){put('d_barge',e.p,qlook(e.f,e.roll*.4),1,[lit(e),.4,2,0],e.id);const{fx,dt}=cx;if(dt>0&&R_()<.8)fx.p(3,add(e.p,add(mul(sph(),14),[0,-16,0])),[S()*8,-24,S()*8],1.2,3+R_()*3,2,SANDC,.18)},
  stone(e,cx){const q=qaxis(e.ax,e.t*e.w),{fx,dt}=cx;put('d_rk'+(e.id%3),e.p,q,e.rk*1.05,[lit(e),.4,0,0],e.id);const f=cx.f,d=dist(e.p,f.p),P=[];for(let i=0;i<=30;i++){const a=i/30*6.2832,r=e.rk+2+d*.05;P.push(add(add(e.p,mul(f.rt,Math.cos(a)*r)),mul(f.up,Math.sin(a)*r)))}fx.strip(P,()=>.35,MARK,()=>3,21,.3);if(dt>0){fx.p(3,add(e.p,mul(sph(),e.rk*.6)),mul(sph(),6),1.1,2.6+R_()*2,1.8,STONEC,.34)}}},
 boss(X,cx){titan(X,cx)},
 draw(cx){const{f,fx,R,time,dt,cam,F}=cx,D=f.d_;if(!D||!D.Q||!PT)return;const g=D.g,s=f.s,rail=f.mode==='rail',in_=rail?smooth(A[4]-6,A[4]+90,s)*(1-smooth(A[5]-60,A[5]+20,s)):0,stIn=rail?smooth(A[3]-30,A[3]+420,s)*(1-smooth(A[4]-40,A[4]+60,s)):0,stOn=rail?smooth(6900,8700,s)*(1-smooth(A[4]+20,A[4]+140,s)):0;
  // 面のシェーダーへ渡す4つの値: 砂嵐の中 / 砂嵐がある / 神殿の中 / 稲妻
  R.F.xHigh=!rail||s>A[4]+190?-1:stOn;R.F.xMount=stIn;HK=in_;R.F.xGorge=in_;R.F.xBay=storm(cx,stIn);
  // 神殿の中だけ太陽の向きをゆっくり変え、天井の穴の光が床まで落ちるようにする(穴のない所で変わり終える)
  {const k=rail?smooth(A[4]+30,A[4]+190,s)*(1-smooth(A[5]-300,A[5]-110,s)):0,v=norm(mad(mul(!rail||s>A[4]+900?SUNB:SUN0,1-k),SUNH,k));for(let j=0;j<3;j++)SUN[j]=v[j]}
  world(cx,in_>.02&&s>A[4]+30&&s<A[5]-20);birds(cx);twist(cx);roam(cx);wind(cx,in_,stIn);
  // 柱
  const far=stIn>.6?950:1750,cp=cam.p,ff=f.f;for(const q of rail?D.O:[...(f.X?.pl||[])]){const P=q.P,x=P.x-cp[0],z=P.z-cp[2],d=Math.hypot(x,z);if(d>far||rail&&x*ff[0]+z*ff[2]<-150)continue;if(q.shk>0)q.shk-=dt*1.6;pillar(q,cx,g);if(P.next&&P.ty!=='ob'){const q2=D.Q[P.next.id];lintels(q,q2,cx,g)}}
  // 倒れている最中: 折れ目と根元から砂と石がこぼれる
  if(dt>0)for(const q of D.act){const T=q.n?PL.T2:PL.T1;if(q.t>T+.3)continue;const pc=pieces(q,g);if(q.t>T*.32)for(const c of pc)if(c.k&&R_()<.55){const u=R_(),p=add(mad(c.a,c.u,u*dist(c.a,c.b)),mul(sph(),c.r));fx.p(3,p,add(mul(q.d,8),[S()*3,-6,S()*3]),1.0+R_()*.8,2.0+R_()*2.2,2.0,STONEC,.24);if(R_()<.35)chunks(fx,c.a,1,c.r*.8,mul(q.d,10),12,.9,2)}if(q.t<.8&&R_()<.5)dustAt(fx,[q.P.x,q.P.y+4,q.P.z],2,20,4.5,.36,STONEC,1.6)}
  // 砂の波
  for(const w of WV){w.t+=dt;const u=w.t/w.T,r=w.sp*(1-Math.exp(-2.6*w.t))/2.6,p=mad(w.p,w.n,r),h=w.h*Math.min(1,w.t*9)*(1-smooth(.45,1,u)),y=F.height(p[0],p[2]);if(h>.2)put('d_ridge',[p[0],y-.4,p[2]],qlook(w.n,0),[w.L*(.5+.25*u),h,h*1.7+4],[1,.3,0,0]);if(dt>0&&u<.8){const X=[-w.n[2],0,w.n[0]];for(let i=0;i<3;i++){const a=mad(p,X,S()*w.L*.5);a[1]=F.height(a[0],a[2])+h*.7;fx.p(3,a,add(mul(w.n,w.sp*.34*(1-u)),[S()*4,9+R_()*9,S()*4]),1.3+R_()*1.3,3.2+R_()*3.4,2.4,SANDC,.36)}}}WV=WV.filter(w=>w.t<w.T);
  for(const[m,A_]of Q)if(R.m[m])R.batch(m,()=>{for(const a of A_)R.inst(...a)});Q=new Map();pv=nx;nx=new Map()},
 ev(e,cx){const{f,fx,gd,cam,F}=cx,sc=gd.sc,sh=v=>cam.sh=Math.max(cam.sh||0,sc.shake(v)),near=(p,r)=>sat(1.15-dist(p,f.p)/r);if(titanEv(e,cx,{sh,near,wave}))return;MOB.ev(e,cx);switch(e.t){
  case'stray':{for(let i=0;i<30;i++)fx.p(0,e.p,mul(norm(sph()),40+R_()*110),.4+R_()*.5,.10,0,HOT,20);fx.X.boom(e.p,.7,Z,{air:1,few:1});break}
  case'ptop':{const P=e.q.P,b=[P.x,P.y+P.h*.10,P.z];chunks(fx,b,e.n?9:16,P.r,mul(e.d,-10),34,1.5,2.6);dustAt(fx,[P.x,P.y+3,P.z],e.n?7:14,30,5.5,.46,STONEC,1.8);if(!e.n){fx.shock(b,70,.35,.9);sh(.45*near(b,420)+.15)}for(let i=0;i<14;i++)fx.p(0,add(b,mul(sph(),P.r)),mul(norm(sph()),30+R_()*60),.4+R_()*.5,.10,0,[1,.82,.55],7);break}
  case'pland':{const u=norm([e.u[0],0,e.u[2]]),n=[-u[2],0,u[0]],L=dist(e.a,e.b),b=near(e.p,520);for(const s of[-1,1])wave(e.p,mul(n,s),L*1.25,7.5+e.r*.45,132,1.35);
   for(let i=0;i<26;i++){const t=R_(),p=mad(e.a,e.u,t*L),s=R_()<.5?-1:1;p[1]=F.height(p[0],p[2])+1;fx.p(3,mad(p,n,s*e.r*.7),add(mul(n,s*(18+R_()*44)),add(mul(u,S()*8),[0,8+R_()*26,0])),1.5+R_()*1.5,3.6+R_()*4.6,2.7,SANDC,.62)}
   for(let i=0;i<22;i++){const p=mad(e.a,e.u,R_()*L),s=S();fx.p(23,p,add(mul(n,s*70),[0,30+R_()*60,0]),1.2+R_()*.8,.16+R_()*.2,0,[1,.82,.55],1.6)}chunks(fx,e.p,8,e.r*1.4,[0,16,0],38,1.5,2.6);if(e.k===3){for(let i=0;i<8;i++){const a=R_()*6.28,p=e.b;fx.p(3,p,[Math.cos(a)*46,6+R_()*8,Math.sin(a)*46],1.7+R_(),5+R_()*4,2.4,SANDC,.5)}wave(e.b,u,30,8,110,1.2)}
   if(e.k===1)fx.shock(e.p,120,.4,1);sh((e.k===1?.95:.5)*b+.08);sc.push([0,-1,0],(e.k===1?1.5:.7)*b);break}
  case'phit':fx.sparks(e.p,e.big?26:10,[0,1,0],110,HOT,40);chunks(fx,e.p,4,4,Z,40,.9,1.6);sh(e.big?.4:.12);break;
  case'phold':e.q.shk=1;dustAt(fx,e.p,12,10,5,.45,STONEC,2.4);chunks(fx,e.p,4,6,Z,8,.8,2.2);break;
  case'pguard':fx.p(3,e.p,mul(sph(),8),.6,1.2,2,STONEC,.4);fx.sparks(e.p,3,norm(sub(f.p,e.p)),40,[1,.7,.4],16);break;
  case'mark':fx.p(8,add(e.p,[0,6,0]),Z,.10,9,.4,MARK,5);break;
  case'popup':case'dive':{const k=e.t==='popup'?1:.6;for(let i=0;i<26*k;i++){const a=R_()*6.28,r=R_()*9;fx.p(3,[e.p[0]+Math.cos(a)*r,e.p[1]+1,e.p[2]+Math.sin(a)*r],[Math.cos(a)*(10+R_()*18),(22+R_()*40)*k,Math.sin(a)*(10+R_()*18)],1.2+R_()*1.1,2.8+R_()*3.2,2.2,SANDC,.6)}for(let i=0;i<30*k;i++)fx.p(23,e.p,[S()*46,50+R_()*70,S()*46],1.4+R_()*.6,.14+R_()*.2,0,[1,.82,.55],1.6);for(let i=0;i<3;i++){const a=i*2.094+R_();wave(e.p,[Math.cos(a),0,Math.sin(a)],24,4.5*k,70,.8)}sh(.25*near(e.p,300));break}
  case'spit':dustAt(fx,e.p,7,22,3,.5);break}},
 hint(f,q){if(f.phase!=='play')return null;const D=f.d_;if(!D?.Q)return null;if(f.mode==='rail'&&D.used<1&&f.s>1900&&f.s<4400&&D.W.some(q=>q.st==='up'&&q.P.crk&&q.P.s-f.s<520&&q.P.s-f.s>60))return[0,f.ch>=1?'柱のひびへ向けて離すと、反対側へ倒れる':'溜め撃ちで柱のひびを撃つ　反対側へ倒れる',0];
  if(f.mode!=='rail'&&f.X?.cyc===0&&f.X.act==='walk'&&D.used<2&&f.X.T>4)return[0,'柱を倒して、巨像の足に当てる',0];return null},
 lights,sound:(e,au)=>MOB.sound(e,au)||sound(e,au)};
