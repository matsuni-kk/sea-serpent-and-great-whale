// 密林の光と空気。林冠が日を遮り、すき間から筋が落ちる。湿った霧が低い所に溜まる。地面は落ち葉・苔・浅い水
import{course,HOL,FALL,at,Z0}from'./plan.js';import{WIND}from'./leaf.js';import{MATS}from'./mats.js';
const f3=a=>`vec3f(${a.map(v=>(+v).toFixed(4)).join(',')})`;
// 場面の値: F.cave[4]=(林冠のおおい, 霧の濃さ, 霧の高さ) [5]=霧の色 [6]=林冠を抜けた光の色 [7]=(濡れ, 赤み, 低い霧の基準の高さ)
let HL=null;const holl=()=>{if(HL)return HL;const m=course().main,a=at(m,HOL[0]-60),n=14,L=HOL[1]-HOL[0]+120,Y=Array.from({length:n},(_,i)=>at(m,HOL[0]-60+L*i/(n-1)).y);return HL=`
const HA=vec2f(${a.x.toFixed(2)},${a.z.toFixed(2)});const HD=vec2f(${a.hx.toFixed(5)},${a.hz.toFixed(5)});const HLn=${L.toFixed(1)};
// 倒れた巨木の座標: x=道のり y=中心からの距離 z=角度
fn hollP(p:vec3f)->vec4f{let q=p.xz-HA;let s=dot(q,HD);let u=dot(q,vec2f(-HD.y,HD.x));var Y=array<f32,${n}>(${Y.map(v=>v.toFixed(1)).join(',')});let k=clamp(s/HLn*${n-1}.,0.,${n-1}.-.001);let i=i32(k);let y=mix(Y[i],Y[i+1],fract(k));let v=(p.y-y)*.94;return vec4f(s,length(vec2f(u,v)),u,v);}
fn holl(p:vec3f)->f32{let h=hollP(p);return smoothstep(20.,90.,h.x)*(1-smoothstep(HLn-120.,HLn-55.,h.x))*(1-smoothstep(47.,58.,h.y));}`};
const VIS=()=>holl()+/*wgsl*/`
fn cover(p:vec3f)->f32{let s=F.cave[1].z;let yb=170.*smoothstep(${(FALL[0]-500).toFixed(1)},${(FALL[0]-150).toFixed(1)},s)*(1-smoothstep(${(FALL[1]-60).toFixed(1)},${(FALL[1]+240).toFixed(1)},s));return F.cave[4].x*(1-smoothstep(150.+yb,235.+yb,p.y));}
fn skyVis(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,mapUV(p),0);let t=sat((p.y-m.x)/120.);let b=mix(m.z,m.w,t);return b*mix(1.,.17+.26*smoothstep(20.,200.,p.y),cover(p))*(1-.95*holl(p));}`;
const CLOUD=/*wgsl*/`fn cloudSh(p:vec3f)->f32{let c=F.cave[4].x*(1-smoothstep(150.,235.,p.y));let q=(p.xz+F.sun.xz/F.sun.y*(1500-p.y))*.00016+vec2f(F.cam.w*.0004,0);let n=textureSampleLevel(tNoise,sR,q,0).r;var cl=mix(.42,1.,smoothstep(.38,.54,1-n+.02));/* 開けた所: 雲の影を100mほどの濃いまだらにして、日だまりと暗い塊に分ける */let m2=textureSampleLevel(tNoise,sR,q*7.3+.21,0.);cl*=mix(.34,1.22,smoothstep(.47,.55,m2.r*.62+m2.b*.38));if(c<.01){return cl;}
 let u=p.xz+F.sun.xz/F.sun.y*(235.-p.y)+F.cave[0].xz*sin(F.cam.w*.8)*2.5;let a=textureSampleLevel(tNoise,sR,u*.0052,0.).r;let b=textureSampleLevel(tNoise,sR,u*.017+.3,0.).g;/* 林冠のすき間: 数を減らし、落ちる所だけを強く */let g=smoothstep(.500,.545,a*.58+b*.42);return mix(1.,mix(.03,1.75,g),c)*mix(cl,1.,c*.7);}`;
// 樹冠を上から見た並び: xy=いちばん近い樹の中心からのずれ z=隣との境までの遠さ w=樹ごとの乱数
const CROWN=/*wgsl*/`
fn crown(q:vec2f)->vec4f{let g0=floor(q);var a=9.;var b=9.;var o=vec2f(0.);var id=0.;for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let g=g0+vec2f(f32(x),f32(y));let r=fract(sin(vec2f(dot(g,vec2f(12.71,31.17)),dot(g,vec2f(26.95,18.33))))*4375.85);let v=q-g-.12-.76*r;let d=length(v)*(.78+.5*fract(r.x*7.3+r.y*3.1));if(d<a){b=a;a=d;o=v;id=fract(r.x*5.7+r.y*9.3);}else if(d<b){b=d;}}}return vec4f(o,b-a,id);}`;
const WOODS=/*wgsl*/`
fn woods(dir:vec3f,uv:vec2f,c0:vec3f,D:f32)->vec3f{let y=F.cam.y;let el=dir.y/max(length(dir.xz),.01);var kk=(1-smoothstep(130.,215.,y))*smoothstep(1050.,1350.,D);/* 行く手は、本物の木と目印を隠さない。ボスの広場だけは全周 */if(F.cave[1].z<${(Z0[6]).toFixed(1)}){kk*=smoothstep(.26,.60,acos(clamp(dot(normalize(dir.xz),normalize(F.cf.xz)),-1.,1.)));}if(kk<.01||el>.42){return c0;}let az=atan2(dir.z,dir.x)/6.2831853;var c=c0;let sky=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb;
 for(var i=0;i<2;i++){let R=select(540.,1000.,i==0);let N=select(11.,17.,i==0);let s0=f32(i)*.37;let a=textureSampleLevel(tNoise,sR,vec2f(az*N,.21+s0),1.);let b=textureSampleLevel(tNoise,sR,vec2f(az*N*4.,el*R*.0036+s0),2.6);let d=textureSampleLevel(tNoise,sR,vec2f(az*N*13.,el*R*.011+s0),3.8);
  let top=(118.+150.*(a.r-.42)+70.*(b.g-.5)-y)/R+(d.r-.5)*.030;var m=smoothstep(top+.010,top-.010,el);
  /* 手前の列は、樹冠の下で幹だけになり、間から奥の列がのぞく */if(i==1){let tk=textureSampleLevel(tNoise,sR,vec2f(az*N*6.,.63),3.).b;let lo=(26.+30.*(d.g-.5)-y)/R;let mid=mix(-y/R,top,.62);m*=max(max(smoothstep(.525,.565,tk),smoothstep(mid-.02,mid+.03,el+(b.r-.5)*.08)),smoothstep(lo+.006,lo-.006,el));}
  let f=fog(uv,R);let lit=sky*mix(vec3f(.010,.013,.006),vec3f(.040,.056,.018),smoothstep(-.09,.01,el-top)*smoothstep(.35,.65,d.b));let hz=mix(lit*1.6,sky*F.cave[5].xyz*.17,select(.48,.78,i==0));c=mix(c,hz*f.a+f.rgb,m*kk);}
 return c;}`;
// 地面と岩
const GROUND=/*wgsl*/`
 let hq=hollP(p);let hin=smoothstep(-20.,20.,hq.x)*(1-smoothstep(HLn-20.,HLn+10.,hq.x))*(1-smoothstep(118.,134.,hq.y));
 {let wetR=.5+.5*smoothstep(.35,.6,nz.g);c=vec3f(lum(c))*mix(vec3f(.62,.58,.52),vec3f(.40,.41,.36),wetR);
  // 根の谷: またぐ根は木肌
  let rk=smoothstep(${(Z0[5]-500).toFixed(1)},${(Z0[5]-100).toFixed(1)},F.cave[1].z);if(rk>.01){let ba=tri(4,p,n,px,py,vec2f(15.),1.);let bb=tri(4,p*1.03+vec3f(3,7,1),n,px,py,vec2f(5.2),.8);c=mix(c,mix(ba.c,bb.c,.4)*mix(vec3f(1.05,.92,.80),vec3f(.72,.74,.66),nz.g)*1.15,rk);N=normalize(mix(N,normalize(ba.n+(bb.n-n)*.7),rk));h=mix(h,mix(ba.h,bb.h,.4),rk);ao=mix(ao,i.ao*mix(.35,1.,sat(h*1.6)),rk);rough=mix(rough,.86,rk);}
  let hiG=smoothstep(240.,290.,p.y);let mo=tri(3,p,n,px,py,vec2f(8.5),1.1);let li=tri(2,p,n,px,py,vec2f(17.),1.);let li2=tri(2,p*.83+vec3f(9,4,2),n,px,py,vec2f(47.),.7);
  let up=n.y+(nf.r-.5)*.34+(h-.5)*.20;let kl=smoothstep(.62,.84,up);var lc=mix(li.c,li2.c,.34)*mix(.74,1.25,nf.g);var ln=normalize(li.n+(li2.n-n)*.5);
  // 苔は、斜めの面と、落ち葉のすき間
  let km=smoothstep(.10,.34,n.y*.9+(nm.g-.5)*1.6+(nf.b-.5)*.9-.08)*(1-.86*kl*smoothstep(.36,.56,nz.r+(nf.g-.5)*.5));let mc=mo.c*mix(vec3f(.85,1.,.75),vec3f(1.25,1.08,.72),nm.r);
  c=mix(c,lc,kl);N=normalize(mix(N,ln,kl));rough=mix(rough,.86,kl);ao=mix(ao,i.ao*mix(.5,1.,li.h),kl);h=mix(h,li.h,kl);let k2=sat(km*1.5-(h-mo.h)*.6);c=mix(c,mc,k2);N=normalize(mix(N,mo.n,k2));rough=mix(rough,.96,k2);ao=mix(ao,i.ao*mix(.5,1.,mo.h),k2);
  // 遠くの林冠: 樹の頭ごとの丸み・色・すき間の暗がり
  if(hiG>.01){let t=textureSampleLevel(tNoise,sR,p.xz*.017,0.);let gc=mix(vec3f(.030,.062,.017),vec3f(.092,.140,.030),smoothstep(.36,.66,t.r*.6+nf.g*.4))*(.55+.75*smoothstep(-.1,.9,N.y));let gk=hiG*smoothstep(.12,.42,n.y);let nr=smoothstep(260.,900.,length(p-F.cam.xyz));/* 近くは、葉の間から落ち葉と苔の暗がりがのぞく */c=mix(c,mix(c*vec3f(.40,.52,.30),mix(gc,vec3f(.17,.075,.032),smoothstep(.63,.70,t.b)*.6),nr),gk);rough=mix(rough,.8,gk);
   let fk=smoothstep(190.,430.,length(p-F.cam.xyz))*hiG*smoothstep(.02,.22,n.y);if(fk>.01){/* 急な斜面は横から当てる。真上からだと縦に伸びて引っかき傷に見える */let sd=n.y<.62;let ax=abs(n.x)>abs(n.z);let cq=select(p.xz,select(p.xy,p.zy,ax),sd);let ft=max(length(select(px.xz,select(px.xy,px.zy,ax),sd)),length(select(py.xz,select(py.xy,py.zy,ax),sd)));let wb=(nz.rg-.5)*9.;let c1=crown((cq+wb)/19.);let c2=crown((cq+wb)/6.3+c1.w*7.);let o3=c1.xy*1.7*(1-smoothstep(4.,11.,ft))+c2.xy*1.1*(1-smoothstep(1.4,3.8,ft));let on=select(vec3f(o3.x,0,o3.y),select(vec3f(o3.x,o3.y,0),vec3f(0,o3.y,o3.x),ax),sd);let k1=1-smoothstep(4.,11.,ft);let k2=1-smoothstep(1.4,3.8,ft);
    let gp=mix(.62,smoothstep(.0,.42,c1.z),k1)*mix(.80,.45+.55*smoothstep(.0,.40,c2.z),k2);let hue=c1.w;var cc=mix(vec3f(.026,.058,.015),vec3f(.088,.128,.026),smoothstep(.15,.95,hue*.7+t.r*.5));cc=mix(cc,vec3f(.150,.066,.026),smoothstep(.90,.95,hue)*.7*k1);cc*=.72+.55*c2.w*k2;
    c=mix(c,cc*(.30+.95*gp),fk);N=normalize(mix(N,normalize(n+on),fk));ao=mix(ao,i.ao*(.30+.70*gp),fk);rough=mix(rough,.88,fk);}}}
 if(hin>.01){let an=atan2(hq.w,hq.z);let r2=max(hq.y*hq.y,1.);let du=vec2f(dot(px.xz,vec2f(-HD.y,HD.x)),px.y*.94);let dv=vec2f(dot(py.xz,vec2f(-HD.y,HD.x)),py.y*.94);let ax=(hq.z*du.y-hq.w*du.x)/r2;let ay=(hq.z*dv.y-hq.w*dv.x)/r2;let sx=dot(px.xz,HD);let sy=dot(py.xz,HD);let inn=1-smoothstep(55.,60.,hq.y+(nf.r-.5)*4.);
  let KU=${(20/6.28318).toFixed(5)};let ks=1/14.;let uv=vec2f(an*KU,hq.x*ks);let gx=vec2f(ax*KU,sx*ks);let gy=vec2f(ay*KU,sy*ks);let l=select(4,5,inn>.5);let A=textureSampleGrad(tA,sR,uv,l,gx,gy).rgb;let B=textureSampleGrad(tN,sR,uv,l,gx,gy);let A2=textureSampleGrad(tA,sR,uv*3.+.3,l,gx*3.,gy*3.).rgb;let B2=textureSampleGrad(tN,sR,uv*3.+.3,l,gx*3.,gy*3.);
  let ta=normalize(vec3f(-HD.y*-sin(an),cos(an),HD.x*-sin(an)));let ts=vec3f(HD.x,0,HD.y);var wc=mix(A,A2,.4);let wh=mix(B.z,B2.z,.4);let q=(B.xy-.5)*2.6+(B2.xy-.5)*1.6;let wn=normalize(n+ta*q.x+ts*q.y);
  let a1=an/6.28318;let g1=textureSampleLevel(tNoise,sR,vec2f(a1*4.,hq.x*.0011+.2),0.);let g2=textureSampleLevel(tNoise,sR,vec2f(a1*11.+.3,hq.x*.0034),0.);let g3=textureSampleLevel(tNoise,sR,vec2f(a1*29.,hq.x*.0105+.6),0.);
  let cr1=1-smoothstep(.0,.030+.03*g3.b,abs(g1.r-.5));let cr2=1-smoothstep(.0,.040,abs(g2.g-.5));let cr3=1-smoothstep(.0,.075,abs(g3.r-.5));let fur=1-sat(cr1*.95+cr2*.70+cr3*.38);
  wc=mix(wc*vec3f(.62,.60,.62),wc*vec3f(1.55,1.42,1.20)+vec3f(.018,.012,.006),smoothstep(.40,.62,g2.r*.55+g1.b*.45));wc*=mix(.13,1.12,fur);
  let burnt=smoothstep(.55,.72,nm.b)*inn;wc=mix(wc,wc*vec3f(.30,.26,.24),burnt);wc*=mix(.62,1.25,nm.r)*vec3f(.84,.80,.74);
  let mo=tri(3,p,n,px,py,vec2f(6.),1.);let km=smoothstep(.12,.40,n.y+(nm.g-.5)*1.3-.18*inn+(g3.g-.5)*1.1);let ms=smoothstep(.40,.60,g2.r*.6+nf.g*.4);wc=mix(wc,mo.c*mix(vec3f(.42,.46,.40),vec3f(1.35,1.18,.80),ms),km*.92*(1.-.75*cr2*(1.-ms)));let hh=mix(wh,mo.h,km);
  c=mix(c,wc,hin);N=normalize(mix(N,mix(wn,mo.n,km),hin));rough=mix(rough,.84,hin);ao=mix(ao,i.ao*mix(.35,1.,sat(hh*1.6))*mix(.30,1.,max(fur,km)),hin);}
 let sn=zH*`;
const WATER=/*wgsl*/`let wet=(1-smoothstep(.6,3.4+nf.g*4.,p.y))*(1-hin);c*=mix(1.,.40,wet);rough=mix(rough,.30,wet*.8);
 let wl=(1-smoothstep(-.30,.05,p.y+(h-.5)*.35))*(1-hin);if(wl>.01){let t=F.cam.w;let w1=textureSampleLevel(tNoise,sR,p.xz*.035+vec2f(t*.012,t*.02),1.).rg-.5;let w2=textureSampleLevel(tNoise,sR,p.xz*.012-vec2f(t*.008,t*.006),0.).rg-.5;c=mix(c,vec3f(.010,.012,.007)+c*.12,wl);N=normalize(mix(N,vec3f((w1.x*.20+w2.x*.16),1.,(w1.y*.20+w2.y*.16)),wl));rough=mix(rough,.05,wl);ao=mix(ao,1.,wl);let fo=textureSampleLevel(tNoise,sR,p.xz*vec2f(.021,.021)+vec2f(.4,t*.004),0.);let lf=smoothstep(.585,.625,fo.r*.6+fo.b*.4+(nf.b-.5)*.22)*wl;c=mix(c,mix(vec3f(.026,.056,.013),vec3f(.070,.044,.016),smoothstep(.50,.66,nf.r)),lf*.9);rough=mix(rough,.55,lf);N=normalize(mix(N,vec3f(0,1,0),lf));}`;
export function shader(n,c,{swap,rep,has}){
 if(has(c,'cloudSh'))c=swap(c,'cloudSh',CLOUD);
 if(has(c,'cave'))c=swap(c,'cave','fn cave(p:vec3f)->f32{return 0.;}');
 if(has(c,'skyVis'))c=swap(c,'skyVis',VIS());
 if(has(c,'redz'))c=swap(c,'redz','fn redz(p:vec3f)->f32{return 0.;}');
 if(n==='TERRAIN'){c+=CROWN;c=rep(c,'c*=tint;c=mix(c,vec3f(lum(c))*tint,.25+.5*zH);','c*=tint;');c=rep(c,'let flat_=smoothstep(.60,.80,n.y+(nf.r-.5)*.34+(h-.5)*.22);','let flat_=0.;');c=rep(c,'let sn=zH*',GROUND);c=rep(c,'let wet=(1-smoothstep(1.5,7.+nf.g*5.,p.y))*(1-sn);c*=mix(1.,.42,wet);rough=mix(rough,.24,wet*.85);',WATER)}
 if(n==='FROX'){c=swap(c,'dens',`fn dens(p:vec3f,cv:f32)->f32{let w=F.cave[0].xyz*F.cam.w;let n=textureSampleLevel(tVol,sR,(p-w*9.)*vec3f(.0019,.0046,.0019),0.);let n2=textureSampleLevel(tVol,sR,(p-w*14.)*.0085,0.);let k=smoothstep(.34,.70,n.r*.72+n2.g*.30);let y=p.y-F.cave[7].z;let cv_=cover(p);
  return .00003+F.cave[4].y*.001*(exp(-max(y,0.)/F.cave[4].z)*(.25+1.6*k)+.16*cv_)+.00085*holl(p)*(.35+k);}`);
  // 筋がはっきり見えるよう、日の当たる霧は強く、日かげの霧は葉を抜けた色にする
  c=rep(c,'*.15*(.12+.88*vis)','*F.cave[5].xyz*.15*(.07+.93*vis)*mix(1.,.42,cover(p))');c=rep(c,'F.sunc.rgb*s*ph+','F.sunc.rgb*mix(vec3f(1.),F.cave[5].xyz,.85)*s*ph*(1.+2.2*cover(p))+')}
 if(n==='LIGHT'){
  // 木立の外は木を植えていない。幹のすき間から空と遠い地面が白く抜けるので、霧に沈んだ奥の森を2枚の影で重ねる
  c+=WOODS;c=rep(c,'fn skyCol(dir:vec3f,uv:vec2f)->vec3f{','fn skyCol(dir:vec3f,uv:vec2f)->vec3f{return woods(dir,uv,skyCol0(dir,uv),1e9);}\nfn skyCol0(dir:vec3f,uv:vec2f)->vec3f{');c=rep(c,'let f=fog(i.uv,zv);return vec4f(c*f.a+f.rgb,0);}','let f=fog(i.uv,zv);let D9=length(rp);c=c*f.a+f.rgb;if(D9>1050.){c=woods(rp/D9,i.uv,c,D9);}return vec4f(c,0);}');
  c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(.20,.22,.10)*.10;}');
  c=rep(c,'var s=sunVis(rp,n,i.p.xy)','var s=sunVis(rp,select(n,-n*2.2,tr>.05&&nl<0.),i.p.xy)');
  // 葉の透け: 裏から日が当たると黄緑に抜ける
  c=rep(c,'c+=F.sunc.rgb*s*al*tr*(.10*sat(-nl*.7+.4)+.35*pow(sat(dot(-v,F.sun.xyz)),5.));','{let tc=normalize(al+vec3f(.004))*vec3f(1.45,1.20,.34)*(.10+1.15*lum(al));c+=F.sunc.rgb*s*tc*tr*(.40*sat(-nl*.85+.22)+.62*pow(sat(dot(-v,F.sun.xyz)),4.)*sat(-nl*.8+.5));}');
  c=swap(c,'stageLit',`fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{let k=cover(p);let up=n.y*.5+.5;let h=holl(p);var a=F.cave[6].xyz*k*.58*mix(.22,1.,up)*(.55+.45*smoothstep(0.,160.,p.y));a+=vec3f(.30,.21,.13)*h*(.45+.55*up);let nv=sat(abs(dot(n,v)));return (df+f0*.4)*a*ao+f0*F.cave[6].xyz*k*pow(1-nv,4.)*ao*.8;}`)}
 if(n==='PROPS')c=MATS(c,rep);
 return c}
