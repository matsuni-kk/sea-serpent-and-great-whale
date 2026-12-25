import{COMMON,GB}from'./wgsl_common.js';import{PAL_WGSL}from'./seakit.js';import{GBITS}from'./kit.js';
// ---- 海の波。タイルに収まる波を直接足し合わせて、高さ・傾き・波頭の折り重なりを毎フレーム作る。
// 層0・1は細かさが要らないので2段目(128)から作る。層0=うねり(620m) 層1=風波(148m) 層2=さざ波(31m)。粗い段は、その画素より細かい波を式で弱めてから足すので、遠くでちらつかない
export const TILE=[620,148,31],NW=48,OCN=256,OCM=8;
export const OCEAN=/*wgsl*/`
@group(0)@binding(0)var<uniform> U:vec4f; // 1辺の画素数, 1辺のm, 層, とがり
@group(0)@binding(1)var<uniform> T:vec4f;
@group(0)@binding(2)var<storage,read> W:array<vec4f>;
@group(0)@binding(3)var o:texture_storage_2d_array<rgba16float,write>;
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)g:vec3u){if(f32(g.x)>=U.x||f32(g.y)>=U.x){return;}let px=U.y/U.x;let x=(vec2f(g.xy)+.5)*px;let b=u32(U.z)*${NW*2}u;var q=x;
 let itn=select(2,1,U.z>1.5);for(var it=0;it<itn;it++){var d=vec2f(0);for(var i=0u;i<${NW}u;i++){let w=W[b+i*2u];let e=W[b+i*2u+1u];let th=dot(w.xy,q)-w.z*T.x+e.x;d+=w.xy*(e.y*w.w*exp(-e.z*px*px)*sin(th));}q=x+d*U.w;}
 var h=0.;var s=vec2f(0);var J=vec3f(1,1,0);for(var i=0u;i<${NW}u;i++){let w=W[b+i*2u];let e=W[b+i*2u+1u];let th=dot(w.xy,q)-w.z*T.x+e.x;let a=w.w*exp(-e.z*px*px);let c=cos(th)*a;h+=c;s-=w.xy*(sin(th)*a);let j=c*e.y*U.w;J-=vec3f(w.x*w.x*j,w.y*w.y*j,w.x*w.y*j);}
 let det=J.x*J.y-J.z*J.z;let id=1/max(det,.18);let sl=vec2f(J.y*s.x-J.z*s.y,J.x*s.y-J.z*s.x)*id;textureStore(o,g.xy,i32(U.z),vec4f(h,sl,det));}`;
// ---- 水面の計算(wgsl_light.js の WATER)へ差し込む部分 ----
export const SEAW=/*wgsl*/`
struct SeaU{r0:vec4f,r1:vec4f,b0:vec4f,b1:vec4f,vr:vec4f,am:vec4f};
@group(1)@binding(3)var tOc:texture_2d_array<f32>;@group(1)@binding(4)var tSm:texture_2d_array<f32>;@group(1)@binding(5)var<uniform> SE:SeaU;
const SR1=mat2x2f(.891,.454,-.454,.891);const SR2=mat2x2f(.588,-.809,.809,.588);
// 海の地図: x=航跡の泡 y=岩や脚への近さ z=外海の計算を使う割合 w=波の高さの倍率。渓谷は0
fn seaMap(p:vec2f)->vec4f{let q=vec3f(p,1);if(p.x<4300.){return textureSampleLevel(tSm,sC,vec2f(dot(q,SE.r0.xyz),dot(q,SE.r1.xyz)),0,0.);}if(p.x>F.zone.w+200.){return textureSampleLevel(tSm,sC,vec2f(dot(q,SE.b0.xyz),dot(q,SE.b1.xyz)),1,0.);}return vec4f(0);}
fn seaH(p:vec2f,l0:f32,l1:f32)->f32{return textureSampleLevel(tOc,sR,p/620.,0,l0).x+textureSampleLevel(tOc,sR,SR1*p/148.,1,l1).x;}
// 視線と波面の交点。上下の限りの間を刻み、最後に割線で詰める
fn seaHit(dir:vec3f)->f32{let tp=-F.cam.y/dir.y;let A=seaMap(F.cam.xz+dir.xz*min(tp,2500.)).w;let near=sat(1.6-tp/1500.);let am=A*near*sat((F.cam.y-1.)/5.);if(am<.02){return tp;}
 let hi=min(4.3*am,F.cam.y*.9);let lo=3.6*am;var a=(F.cam.y-hi)/-dir.y;let b=(F.cam.y+lo)/-dir.y;let n=9;let dt=(b-a)/f32(n);let l0=max(1.,log2(dt*.10/2.42));let l1=max(1.,log2(max(dt*.10,tp*.0012)/.58));var pd=hi;var t=a;
 for(var i=1;i<=n;i++){t=a+dt*f32(i);let p=F.cam.xyz+dir*t;let d=p.y-seaH(p.xz,l0,l1)*am;if(d<0.){let k=pd/max(pd-d,1e-4);var u=t-dt+dt*k;let p2=F.cam.xyz+dir*u;let d2=p2.y-seaH(p2.xz,l0,l1)*am;if(d2<0.){u=t-dt+dt*k*(pd/max(pd-d2,1e-4));}else{u=u+(t-u)*(d2/max(d2-d,1e-4));}return u;}pd=d;}return t;}
struct SeaS{s:vec2f,h:f32,j:f32,r:f32,g:f32};
fn seaS(p:vec2f,t:f32,dy:f32,sm:vec4f)->SeaS{var o:SeaS;let fp=t*1.05/F.res.y;let f2=fp*pow(max(-dy,.02),-.62);let l=max(vec3f(1.,1.,0.),log2(vec3f(f2)/vec3f(2.42,.58,.121)));let gs=textureSampleLevel(tNoise,sR,p*.00083+vec2f(F.cam.w*.0011,0),0.).r;let gu=mix(.55,1.5,smoothstep(.34,.66,gs));o.g=gu;
 let a=textureSampleLevel(tOc,sR,p/620.,0,l.x);let q1=SR1*p;let b=textureSampleLevel(tOc,sR,q1/148.,1,l.y);let q2=SR2*p;let c=textureSampleLevel(tOc,sR,q2/31.,2,l.z);let A=sm.w;let w1=mix(sqrt(A),A,.5);let w2=mix(.85,1.,sqrt(A))*gu;
 o.s=a.yz*A+transpose(SR1)*b.yz*w1+transpose(SR2)*c.yz*w2;o.h=a.x*A+b.x*w1;o.j=1-(1-a.w)*A-(1-b.w)*w1*1.1-(1-c.w)*w2*.25;
 // 見えなくなった細かい波の傾きのばらつきは、照り返しの広がりへ移す
 let lost=(1-exp2(-(l-vec3f(1.,1.,0.))*vec3f(.55,.75,.95)))*SE.vr.xyz;let v=lost.x*A*A+lost.y*w1*w1+lost.z*w2*w2;o.r=clamp(sqrt(.0024+v*1.9),.05,.42);return o;}
// 泡の網目。3つの大きさの筋を重ね、量(k 0〜1)が減るほど細く切れていく
fn rdg(n:f32,l:f32)->f32{return mix(1-sat(abs(n-.5)*7.),.47,smoothstep(4.5,7.,l));}
fn fpat(u:vec2f,k:f32,lod:f32)->f32{if(k<.02){return 0.;}let w=textureSampleLevel(tNoise,sR,u*.013+vec2f(F.cam.w*.003,0),max(0.,lod+2.7)).rg-.5;let q=u+w*22.;let la=lod+3.7;let lb=lod+5.3;let lc=lod+7.;
 let a=rdg(textureSampleLevel(tNoise,sR,q*.026,max(0.,la)).g,la);let b=rdg(textureSampleLevel(tNoise,sR,q*.079+.3,max(0.,lb)).r,lb);let c=textureSampleLevel(tNoise,sR,q*.26,max(0.,lc)).b;let d=textureSampleLevel(tNoise,sR,q*.0071+.6,max(0.,lod+1.9)).b;
 var fine=0.;if(lod<2.5){fine=((textureSampleLevel(tNoise,sR,q*.93,max(0.,lod+8.9)).g-.5)*.9+(textureSampleLevel(tNoise,sR,u*2.7,max(0.,lod+10.4)).r-.5)*.6)*(1-smoothstep(.5,2.5,lod));}
 let r=a*.40+b*.34+(c-.5)*.95+(d-.5)*.8+.13+fine;return smoothstep(1.02-k*1.12,1.42-k*1.05,r);}
// 砕ける波頭・泡の筋・航跡・岩に寄せる波の泡
fn seaFoam(p:vec2f,t:f32,sm:vec4f,S:SeaS,lod:f32)->f32{let D=1-smoothstep(1800.,4200.,t);if(D<=0.){return sat(sm.x*.35);}
 let A=smoothstep(.30,.80,sm.w);var f=0.;if(A>.01){let wd=vec2f(dot(p,vec2f(.94,.34)),dot(p,vec2f(-.34,.94)));let dj=(1-S.j)/SE.am.x+(S.g-1.)*.9;let cap=smoothstep(1.05,2.6,dj)*A;if(cap>.01){f=max(smoothstep(.55,1.,cap)*.9,fpat(vec2f(wd.x*1.5,wd.y)*1.7,.22+.70*cap,lod+.7)*sat(cap*2.4));}
  // 砕けた後に残る泡。波の背に広がって薄くなる
  let bp=SR1*(p+vec2f(7.,2.5))/148.;let br=textureSampleLevel(tOc,sR,bp,1,3.).w;let old=smoothstep(.6,2.6,(1-br)/SE.am.x)*A*S.g;f=max(f,fpat(vec2f(wd.x*.50,wd.y)*1.2,old*.72,lod)*.58);
  let wr=textureSampleLevel(tNoise,sR,vec2f(wd.x*.0021,wd.y*.013)+.3,max(0.,lod+2.7)).g;f=max(f,fpat(vec2f(wd.x*.42,wd.y)*1.7,smoothstep(.50,.74,wr)*.34,lod+.5)*.30*A);}
 if(sm.x>.01){let k=sm.x;f=max(f,fpat(p*1.15,k*1.02,lod)*mix(.55,1.,k));f=max(f,smoothstep(.74,1.,k)*.75);f=max(f,k*.14);}
 if(sm.y>.02){let k=sm.y;let n=textureSampleLevel(tNoise,sR,p*.012,0.).r;let w=fract(k*2.6+F.cam.w*.11+n*1.6);let ban=smoothstep(.0,.10,w)*(1-smoothstep(.10,.75,w));f=max(f,fpat(p*1.3,smoothstep(.10,.9,k)*(.50+.45*ban),lod)*.9);f=max(f,smoothstep(.82,.98,k+n*.14)*.80);}
 return f*mix(.75,1.,D);}
// 波頭を透ける日光と、深い海の色
fn seaGlow(p:vec3f,dir:vec3f,n:vec3f,S:SeaS,sm:vec4f,sv:f32,irr:vec3f)->vec3f{let up=sat((S.h+.6)*.30);let bk=pow(sat(dot(normalize(dir.xz),normalize(F.sun.xz))*.5+.5),3.);let steep=sat(dot(n.xz,-dir.xz)*1.6+.25);let k=up*up*(.25+1.5*bk)*mix(.35,1.,steep)*smoothstep(.05,.7,sm.w);
 return vec3f(.010,.115,.088)*F.sunc.rgb*sv*k*.34+vec3f(.010,.090,.085)*(F.sunc.rgb*sv*.10+irr*.35)*sat(sm.y*1.1+sm.x*.55);}
`;
// ---- 船・構造物・港の材質 130〜169 ----
const HEAD=COMMON+GB+PAL_WGSL+/*wgsl*/`
struct Inst{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,g:vec4f};
@group(1)@binding(0)var<storage,read> I:array<Inst>;
fn mat_(w:f32)->f32{let m=round(w*127.);return select(m,m+256.,m<0.);}
fn flap(m:f32,p:vec3f,k:u32,t:f32)->vec3f{if(m!=149.){return p;}let s=f32(k)*1.7;let g=smoothstep(-.35,.25,sin(t*.7+s));let a=sin(t*8.5+s)*.55*g+.12;let z=abs(p.z);return vec3f(p.x,p.y+sin(a)*min(z,.62)+sin(a*1.5-.25)*max(z-.62,0.),p.z*mix(1.,.86,abs(a)));}`;
export const SEA_SH=HEAD+/*wgsl*/`
@group(1)@binding(1)var<uniform> C:vec4u;
@vertex fn vs(@location(0)p0:vec3f,@location(1)n:vec4f,@builtin(instance_index)k:u32)->@builtin(position)vec4f{let M=I[k];let h=vec4f(flap(mat_(n.w),p0,k,F.cam.w),1);return F.cas[C.x]*vec4f(dot(M.a,h),dot(M.b,h),dot(M.c,h),1);}`;
export const SEA_MAT=HEAD+/*wgsl*/`
@group(1)@binding(1)var tA:texture_2d_array<f32>;
@group(1)@binding(2)var tNr:texture_2d_array<f32>;
const GB_=array<u32,${GBITS.length}>(${GBITS.map(x=>x+'u').join(',')});
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)uv:vec2f,@location(3)@interpolate(flat)m:f32,@location(4)c:vec4f,@location(5)q:vec4f,@location(6)@interpolate(flat)t:vec4f,@location(7)lp:vec3f,@location(8)ln:vec3f};
@vertex fn vs(@location(0)p0:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->VO{var o:VO;let M=I[k];o.m=mat_(n.w);let h=vec4f(flap(o.m,p0,k,F.cam.w),1);let h1=vec4f(flap(o.m,p0,k,F.cam.w-F.pcam.w),1);let w=vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));let pw=vec3f(dot(M.d,h1),dot(M.e,h1),dot(M.f,h1));
 o.p=F.vp*vec4f(w,1);o.w=w+F.cam.xyz;o.n=normalize(vec3f(dot(M.a.xyz,n.xyz),dot(M.b.xyz,n.xyz),dot(M.c.xyz,n.xyz)));let id=floor(uv.x/512.);let at=floor(uv.y/1024.);o.uv=vec2f(uv.x-id*512.-256.,uv.y-at*1024.-64.);if(o.m==133.&&uv.x<0.){o.uv=uv;}
 o.c=F.vpn*vec4f(w,1);o.q=F.pvp*vec4f(pw,1);o.t=vec4f(id,at,M.g.x,M.g.y);o.lp=p0;o.ln=n.xyz;return o;}
fn line_(x:f32,w:f32)->f32{let f=fwidth(x)+1e-5;let d=abs(fract(x-.5)-.5);return (1-smoothstep(w,w+f*1.5,d))*sat(w*2.5/f);}
fn pl(x:f32,W:f32)->f32{let f=max(fwidth(x),1e-4);let a=x-f*.5;let b=x+f*.5;return sat(((floor(b)*W+min(fract(b),W))-(floor(a)*W+min(fract(a),W)))/f);}
fn bump(n:vec3f,p:vec3f,h:f32)->vec3f{let dx=dpdx(p);let dy=dpdy(p);let r1=cross(dy,n);let r2=cross(n,dx);let det=dot(dx,r1);let g=(dpdx(h)*r1+dpdy(h)*r2)*sign(det);return normalize(abs(det)*n-clamp(g,vec3f(-1.)*abs(det),vec3f(1.)*abs(det)));}
fn N2(p:vec2f)->vec4f{return textureSample(tNoise,sR,p);}
struct CM{c:vec3f,r:f32,me:f32,em:f32,ao:f32,tr:f32,n:vec3f};
// 面の向きに合わせた局所の座標 (横, 高さ)。上向きの面では (前後, 左右)
fn suv(i:VO)->vec2f{let a=abs(i.ln);if(a.y>.75){return i.lp.xz;}return vec2f(select(i.lp.x,i.lp.z,a.x>a.z),i.lp.y);}
// 錆と雨だれ。縦に長く伸び、強さは場所でばらつく。x=錆 y=汚れ
fn rust(s:vec2f,sd:f32,k:f32)->vec2f{let a=N2(vec2f(s.x*.075+sd,s.y*.0085+sd*.3));let b=N2(vec2f(s.x*.31+sd*1.7,s.y*.024));let c=N2(s*.045+sd);let r=smoothstep(.60-.05*k,.76,a.g*.5+b.r*.36+c.b*.22);return vec2f(r*k,smoothstep(.44,.72,b.g*.6+c.r*.4));}
// 船体の鋼板。溶接の継ぎ目と、肋骨の間がわずかにへこんだ面
fn plates(s:vec2f,n:vec3f,i:VO,k:f32)->vec3f{let near=1-smoothstep(120.,420.,length(i.w-F.cam.xyz));if(near<=0.){return n;}let j=max(line_(s.x/11.8,.0022),line_(s.y/2.7+.3,.006));let ce=vec2f(floor(s.x/11.8),floor(s.y/2.7+.3));let d=sin(s.x*3.927)*.5+.5;let nz=N2(s*.052).r;return bump(n,i.w,(-j*.018+d*d*.010+(nz-.5)*.09)*k*near);}
fn win(i:VO,n:vec3f,o0:CM)->CM{ // 上部構造。0居住区 1客室のバルコニー 2操舵室の帯窓 3倉庫の外板 4艦の外板 / 上位=色ちがい
 var o=o0;let st=i32(i.t.y)&7;let vr=f32(i32(i.t.y)>>3);let s=suv(i);let sd=i.t.z;let D=length(i.w-F.cam.xyz);let g=N2(s*.021+sd);let rs=rust(s,sd,select(.55,1.,st==0));var c=vec3f(.72,.72,.70);o.r=.42;
 if(st==4){c=SPA[1].rgb;}if(st==3){c=select(select(vec3f(.46,.50,.52),vec3f(.52,.47,.38),vr==1.),vec3f(.20,.30,.38),vr==2.);let cg=pl(s.x/.62,.5);let fd=1-smoothstep(60.,160.,D);c*=mix(.93,mix(.80,1.06,cg),fd);o.n=normalize(n+vec3f(0));c*=1-.5*line_(s.y/6.,.004);let dq=vec2f(fract(s.x/14.)*14.-7.,s.y-5.2);let door=step(abs(dq.x),3.)*step(dq.y,5.4);c=mix(c,vec3f(.30,.32,.33)*(.8+.3*pl(s.y/.3,.5)),door);}
 c*=.88+.24*g.r;c=mix(c,c*vec3f(.52,.50,.46),rs.y*.32);c=mix(c,vec3f(.23,.095,.04),rs.x*select(.72,.12,st==1));
 var wn=0.;var wc=vec3f(.03,.04,.05);let H=2.85;let fy=s.y/H;
 if(st==0){let fx=s.x/2.3;let W_=vec2f(.42,.40);let a=pl(fx+.21,W_.x);let b=pl(fy-.36,W_.y);wn=a*b*.92;let h=h21(floor(vec2f(fx+.21,fy-.36))+sd);let lit=step(.86,h)*sat(1.5-fwidth(fx)*2.);wc=mix(wc,vec3f(.75,.60,.38),lit*.7);let dk=line_(fy,.030);c*=1-.45*dk;}
 else if(st==1){let fx=s.x/2.9;let a=pl(fx+.06,.86);let b=pl(fy-.10,.78);wn=a*b;c=mix(c,vec3f(.86),.5);let rl=pl(fy-.10,.36);let h=h21(floor(vec2f(fx,fy))+sd);let v=normalize(i.w-F.cam.xyz);let sh=sat(.55-.5*fract(fy-.1));wc=mix(vec3f(.018,.024,.030),vec3f(.20,.19,.17),sh*.25+.22*h);wc=mix(wc,vec3f(.09,.15,.17),rl*.7);wc=mix(wc,vec3f(.8,.62,.40),step(.90,h)*.5);}
 else if(st==2){let b=smoothstep(.0,.12,i.uv.y-floor(i.uv.y))*1.;let ry=fract((s.y)/1000.);let a=pl(s.x/1.55+.05,.90);let q=pl(s.y/3.6+.12,.44);wn=a*q;wc=vec3f(.018,.026,.032);}
 else if(st==4){let j=max(line_(s.x/6.,.003),line_(s.y/2.9,.006));c*=1-.35*j;let ce=floor(vec2f(s.x/6.,s.y/2.9));let h=h21(ce+sd+3.);let q=vec2f(fract(s.x/6.),fract(s.y/2.9));let hatch=step(.72,h)*step(abs(q.x-.5),.10)*step(abs(q.y-.45),.36);c=mix(c,c*.62,hatch);let port=step(.80,h21(ce+9.))*(1-smoothstep(.10,.12,length((q-vec2f(.3,.6))*vec2f(2.,1.))));c=mix(c,vec3f(.03),port);}
 if(abs(n.y)<.75){o.c=mix(c,wc,wn);o.r=mix(o.r,.07,wn);}else{o.c=c;}return o;}
fn seaM(m:i32,i:VO,ni:vec3f)->CM{var o:CM;var n=ni;let at=i32(i.t.y);let sd=i.t.z;let s=suv(i);o.c=vec3f(.5);o.r=.6;o.me=0.;o.em=0.;o.ao=1.;o.tr=0.;o.n=n;let D=length(i.w-F.cam.xyz);let g=N2(s*.019+sd);let g2=N2(s*.13+sd*.7);
 if(m==130){ // 船体・脚。喫水線の下は船底塗料、水際に濡れと藻、上は錆の垂れ
  let P=SPA[at];let y=i.lp.y;let rs=rust(s,sd,1.)*select(1.,.30,at==0);var c=P.rgb*(.86+.26*g.r);let ce=floor(vec2f(s.x/11.8,s.y/2.7+.3));c*=.93+.14*h21(ce+sd);c=mix(c,mix(c,vec3f(lum(c)+.03),.4)*1.12,rs.y*.35);let sc=smoothstep(.60,.70,N2(vec2f(s.x*.013+sd,s.y*.11)).b)*smoothstep(9.,3.,y);c=mix(c,vec3f(.27,.25,.23),sc*.42);
  let up=smoothstep(1.2,6.,y);c=mix(c,vec3f(.22,.088,.035),rs.x*mix(.95,.62,up));let bt=1-smoothstep(1.45,1.52,y+(g2.r-.5)*.05);let wl=smoothstep(1.52,1.60,y)*(1-smoothstep(1.95,2.03,y));c=mix(c,vec3f(.62,.62,.60),wl*.8*(1-rs.x));c=mix(c,vec3f(.19,.045,.030)*(.7+.5*g.g),bt);
  let sl=smoothstep(1.1+(g2.g-.5)*1.6,.1,y);c=mix(c,vec3f(.030,.045,.020),sl*.75);let wet=smoothstep(3.1+(g.b-.5)*5.,.8,y);c*=mix(1.,.55,wet*.8);o.r=mix(P.w+.16*(g2.r-.5),.20,wet);o.r=mix(o.r,.85,rs.x*(1-wet)*.8);
  // 喫水標
  let dm=abs(s.x-floor(s.x/130.)*130.-52.);let tick=step(dm,.42)*step(fract(y),.42)*step(1.5,y)*step(y,8.);c=mix(c,vec3f(.66),tick*sat(1.3-fwidth(y)*2.)*.8);o.c=c;o.n=plates(s,n,i,1.);o.ao=mix(.55,1.,smoothstep(-.5,3.,y));}
 else if(m==131){let P=SPA[at];let l=max(line_(i.lp.x/12.,.0016),line_(i.lp.z/3.,.006));let st=smoothstep(.5,.72,g.b*.6+g2.r*.4);var c=P.rgb*(.72+.5*g.g)*(.9+.2*g2.g);c=mix(c,vec3f(.17,.085,.05),st*.4);c*=1-l*.4;let pd=smoothstep(.60,.68,g.r*.7+g2.b*.3);o.c=c*mix(1.,.6,pd);o.r=mix(P.w,.22,pd*.8);}
 else if(m==132||m==142){let P=SPA[select(at,14,m==142)];let rs=rust(s,sd,select(.8,1.6,m==142));var c=P.rgb*(.86+.26*g.g);c=mix(c,c*.62,rs.y*.35*step(abs(i.ln.y),.8));c=mix(c,vec3f(.23,.09,.036),rs.x*.8);if(m==142){c*=.7+.6*g2.g;}let und=smoothstep(-.3,-.95,i.ln.y);c*=1-und*.35;let y=i.w.y;let wet=smoothstep(2.8,.4,y);c=mix(c,vec3f(.04,.05,.028),wet*.7);o.c=c;o.r=mix(P.w+.16*(g2.r-.5),.8,rs.x);o.me=SPM[at]*(1-rs.x);}
 else if(m==133){ // コンテナ。uv=1個ぶんの実寸。積みごとに色が変わる
  let k=at;var q=i.uv;let sz=vec2f(select(2.44,12.2,k==0||k==2),select(2.6,2.44,k==2));let ce=floor(q/sz);let f=q-ce*sz;let id=i.t.x;let h=h21(vec2f(ce.y*3.1+id*7.7,id*1.31+sd*91.));let h2=h21(vec2f(id*3.7+ce.y,ce.y*5.3+sd*17.));
  let CL=array<vec3f,12>(vec3f(.40,.045,.030),vec3f(.028,.075,.21),vec3f(.60,.60,.57),vec3f(.045,.16,.10),vec3f(.62,.20,.025),vec3f(.10,.26,.36),vec3f(.24,.055,.045),vec3f(.045,.055,.07),vec3f(.55,.38,.06),vec3f(.30,.31,.31),vec3f(.015,.17,.21),vec3f(.44,.23,.14));var c=CL[i32(h*11.99)];c=mix(c,vec3f(lum(c)),.18+.25*h2)*(.78+.40*h2);
  let e=min(min(f.x,sz.x-f.x),min(f.y,sz.y-f.y));let px=fwidth(q.x)+fwidth(q.y);let fr=1-smoothstep(.10,.10+px,e);let gap=(1-smoothstep(.02,.02+px,e))*sat(.35/max(px,.12));
  if(k==1){let dv=max(line_((f.x-1.22)/2.44,.006),line_((f.x-.55)/1.34+.0,.012));c*=1-.5*dv;c=mix(c,vec3f(.5),line_((f.x-.42)/.8,.018)*.5*step(f.x,2.0));}else{let cor=1-smoothstep(25.,110.,D);let w=abs(fract(f.x/.28)-.5)*4.-1.;o.n=normalize(n+normalize(vec3f(n.z,0,-n.x)+vec3f(1e-5,0,0))*clamp(w*3.,-1.,1.)*.30*cor*(1-fr));if(k==0){let lg=step(.55,h2)*step(abs(f.x-6.1),2.3)*step(abs(f.y-1.4),.62);let gl=h21(floor(vec2f(f.x/.55,1.))+id);let bar=step(.22,fract(f.x/.55+.1))*lg*step(.18,gl);c=mix(c,select(vec3f(.72),vec3f(.03,.05,.12),lum(c)>.3),bar*.85*sat(1.4-px*1.5));}}
  let r=smoothstep(.56,.74,N2(vec2f(f.x*.12+h*9.,f.y*.05+h2*5.)).g*.7+N2(q*.4+id).r*.3);c=mix(c,vec3f(.21,.085,.038),r*(.55+.45*h2));c*=mix(1.,.62,fr);c*=1-gap*.85;o.c=c;o.r=.50+.25*r;o.ao=1-gap*.6;}
 else if(m==134){o=win(i,n,o);}
 else if(m==136){o.c=vec3f(.10,.16,.18);o.me=.55;o.r=.06;}
 else if(m==137){ // コンクリート。0岸壁 1縁石 2消波・岩礁
  var c=vec3f(.42,.41,.385)*(.72+.5*g.g)*(.88+.24*g2.r);let sk=smoothstep(.48,.78,N2(vec2f((i.lp.x+i.lp.z)*.21,i.lp.y*.03)+sd).b);c*=mix(1.,.62,sk*step(abs(n.y),.6));if(at==2){c=mix(vec3f(.30,.285,.26),vec3f(.44,.42,.38),g2.g)*(.7+.5*g.r);}else{let l=max(line_((i.lp.x+i.lp.z)/6.,.003),line_(i.lp.y/2.4,.006));c*=1-l*.45;}
  let y=i.w.y+(g2.b-.5)*1.6;let wet=smoothstep(2.9,1.5,y);c*=mix(1.,.42,wet);c=mix(c,vec3f(.035,.05,.022),smoothstep(1.8,.5,y)*.85);if(at==1){c=mix(c,vec3f(.60,.42,.05),step(.5,fract((i.lp.x+i.lp.z)/3.))*step(.8,n.y)*.8);}o.c=c;o.r=mix(.86,.30,wet);o.n=bump(n,i.w,g2.r*.05);}
 else if(m==138){let k=at;o.c=select(select(select(vec3f(.80,.92,1.),vec3f(1.,.09,.04),k==1),vec3f(1.,.84,.58),k==3),vec3f(1.,.95,.80),k==4);let bl=pow(.5+.5*sin(F.cam.w*2.4+sd*40.),4.);o.em=select(select(9.,3.+34.*bl,k==1),select(4.,60.,k==4),k>=3);}
 else if(m==140){o.c=vec3f(.42,.43,.43)*(.8+.3*g.g);o.r=.45;o.me=.35;}
 else if(m==143){ // 対岸の建物。窓は遠くで平均の色へ落ち着く
  let id=i.t.x;let q=i.uv/vec2f(3.2+f32(at%3)*.8,3.6);let a=pl(q.x+.1,.62);let b=pl(q.y+.2,.58);let w=a*b;let h=fract(f32(at)*.618+id*.2913+.13);let CW=array<vec3f,6>(vec3f(.60,.58,.53),vec3f(.44,.40,.34),vec3f(.30,.34,.37),vec3f(.66,.65,.62),vec3f(.36,.24,.18),vec3f(.50,.52,.53));var c=CW[i32(h*5.99)]*(.85+.3*g.g);let r=h21(floor(q)+id);let gz=h>.42;let tone=array<vec3f,4>(vec3f(.045,.085,.125),vec3f(.060,.105,.100),vec3f(.100,.072,.045),vec3f(.035,.045,.060))[i32(fract(h*17.3)*3.99)];let gl=select(vec3f(.055,.075,.09),tone,gz);
  let fl=1.-smoothstep(.055,.075,fract(i.uv.y/47.+h*3.));let pier=select(0.,pl(i.uv.x/(9.5+4.*fract(h*7.))+.1,.17),fract(h*31.)>.45); // 機械室の帯と、縦に通る柱
  var ww=w;if(gz){ww=mix(b*.94,w,.18);}if(gz){ww=mix(ww,.86,.6);}c=mix(c*select(1.,.72,gz),gl*(.55+.7*r)*(.8+.5*g2.g),ww*mix(.86,.96,h));c=mix(c,vec3f(.52,.50,.46)*(.7+.5*h),pier*.8);c=mix(c,vec3f(.05),fl*.75);c*=.72+.28*smoothstep(0.,30.,i.w.y);
  o.c=c;o.r=mix(.7,select(.24,.13,gz),ww*(1-pier)*sat(1.25-fwidth(q.x)*.5));o.me=select(.25,.55,gz)*ww*(1-pier);}
 else if(m==144){ // 対岸の山。急な所は岩、緩い所は林、高い所に雪
  let k=i.w.xz;let a=N2(k*.00071);let b=N2(k*.0053);let c0=N2(k*.027+i.w.y*.01);let sl=1-n.y;let rock=smoothstep(.24,.46,sl+(b.r-.5)*.30);var c=mix(vec3f(.060,.085,.034),vec3f(.120,.125,.055),b.g)*(.55+.8*c0.g);c=mix(c,vec3f(.33,.285,.235)*(.6+.7*c0.r),rock);let gl=N2(vec2f(k.x*.0031+a.g,k.y*.0031+i.w.y*.0011)).g;let sn=smoothstep(880.,1250.,i.w.y+(a.r-.5)*500.+(gl-.5)*900.)*smoothstep(.60,.30,sl+(b.g-.5)*.5);c=mix(c,vec3f(.80,.84,.88),sn);let sh=smoothstep(16.,4.,i.w.y);c=mix(c,vec3f(.42,.38,.30),sh);o.c=c;o.r=.92;o.n=bump(n,i.w,(b.r*46.+c0.g*11.+N2(k*.0019).g*70.)*.8);o.ao=.72+.28*a.g;}
 else if(m==145){let y=i.lp.z;var c=vec3f(.075,.075,.077)*(.8+.4*g.g);let x=i.lp.x;let ln=pl(x/9.+.2,.45);let e=fwidth(y)+.01;let d=abs(fract(abs(y)/3.6)-.5)*3.6;c=mix(c,vec3f(.62),(1-smoothstep(.08,.08+e,1.8-d))*ln*.8);o.c=c;o.r=.85;}
 else if(m==146){ // 飛行甲板。0空母 1艦の後部 2円い離着陸台
  let p=i.lp;var c=vec3f(.092,.094,.098)*(.72+.5*g.g)*(.86+.3*g2.g);var mk=0.;var ye=0.;var re=0.;
  if(at==0){let e=fwidth(p.z)+.02;let ex=fwidth(p.x)+.02;let tm=N2(vec2f(p.x*.0042,p.z*.19));c*=mix(1.,.48,smoothstep(.45,.7,tm.g)*smoothstep(15.,4.,abs(p.z)));let ck=abs(fract(p.z/.0+0.)-.5);let pd=max(line_(p.x/3.8,.012),line_(p.z/3.8,.012));c*=1-.18*pd;let td=length(fract(p.xz/3.8)-.5)*3.8;c*=1-.55*(1-smoothstep(.12,.15+e,td));
   for(var k=-1;k<=1;k+=2){let z=p.z-f32(k)*7.4;mk=max(mk,(1-smoothstep(.34,.34+e,abs(z)))*step(-150.,p.x));let tz=abs(p.z-f32(k)*8.9);re=max(re,(1-smoothstep(.20,.20+e,tz))*pl(p.x/5.,.5));}
   let rail=1-smoothstep(.42,.42+e,abs(p.z));c=mix(c,vec3f(.018),rail);c=mix(c,vec3f(.30,.31,.31),(1-smoothstep(.10,.10+e,abs(abs(p.z)-.55))));
   let ang=dot(p.xz-vec2f(-190.,6.),normalize(vec2f(.165,1.)));mk=max(mk,step(p.z,-9.4)*max(1-smoothstep(.35,.35+e,abs(ang+4.)),(1-smoothstep(.35,.35+e,abs(ang+27.))))*step(p.x,60.));mk=max(mk,step(p.z,-9.4)*(1-smoothstep(.25,.25+e,abs(ang+15.5)))*pl(p.x/14.,.55)*step(p.x,60.));
   ye=max(ye,(1-smoothstep(.22,.22+e,abs(p.z-20.5)))*step(p.x,90.));mk=max(mk,(1-smoothstep(.6,.6+ex,abs(p.x-203.)))*step(abs(p.z),14.));let hz=step(200.8,p.x)*0.;for(var k=0;k<4;k++){let x=-150.+f32(k)*13.;c=mix(c,vec3f(.03),(1-smoothstep(.10,.10+ex,abs(p.x-x)))*step(p.z,-6.));}
   let ch=step(150.,p.x)*pl((abs(p.z)*1.4+p.x)/9.,.34)*step(10.8,abs(p.z));ye=max(ye,ch*.8);}
  else if(at==1){let q=vec2f(p.x+66.,p.z);let e=fwidth(q.x)+fwidth(q.y)+.01;let R=length(q);mk=max(1-smoothstep(.14,.14+e,abs(R-5.2)),(1-smoothstep(.14,.14+e,abs(q.y)))*step(abs(q.x),9.));mk=max(mk,(1-smoothstep(.16,.16+e,abs(abs(q.y)-8.2))));}
  else{let q=vec2f(p.x+select(46.,60.,abs(p.y-60.)<6.),p.z-select(66.,-40.,abs(p.y-60.)<6.));let e=fwidth(q.x)+fwidth(q.y)+.01;let R=length(q);c=vec3f(.05,.12,.09)*(.8+.4*g.g);ye=1-smoothstep(.4,.4+e,abs(R-8.));let u=abs(q);mk=max(max(step(abs(u.x-1.9),.45)*step(u.y,3.),step(u.x,1.9)*step(u.y,.45)),1-smoothstep(.3,.3+e,abs(R-12.4)));}
  let wr=.55+.45*smoothstep(.30,.55,g2.r);c=mix(c,vec3f(.66,.66,.63),mk*wr*.86);c=mix(c,vec3f(.66,.42,.04),ye*wr*.85);c=mix(c,vec3f(.52,.05,.03),re*wr*.85);let oil=smoothstep(.58,.72,g.r*.6+g2.b*.4);o.c=c*mix(1.,.55,oil);o.r=mix(.88,.34,oil*.8);o.n=bump(n,i.w,g2.g*.012);}
 else if(m==147){ // 港の地面。0舗装 1土と草 2造船所
  let p=i.lp.xz;let a=N2(p*.0021);let b=N2(p*.019);let c0=N2(p*.11);var c=vec3f(.235,.232,.225)*(.72+.4*b.g)*(.86+.28*c0.g);if(at==1){c=mix(vec3f(.10,.13,.05),vec3f(.30,.26,.19),smoothstep(.4,.62,a.g*.6+b.r*.4))*(.7+.6*c0.g);}else{let l=max(line_(p.x/24.,.0012),line_(p.y/24.,.0012));c*=1-l*.5;let ty=smoothstep(.50,.70,N2(vec2f(p.x*.0016,p.y*.055)).r);c*=1-ty*.35;let ln=max(line_(p.y/95.+.1,.0022),line_(p.x/170.+.35,.0014));c=mix(c,vec3f(.62,.50,.12),ln*.7);if(at==2){c=mix(c,vec3f(.21,.12,.075),smoothstep(.45,.7,a.r*.5+b.b*.5)*.6);}let wt=smoothstep(.60,.70,a.b*.5+b.r*.5);c*=mix(1.,.6,wt);o.r=mix(.88,.28,wt*.8);}o.c=c;if(at==1){o.r=.92;}}
 else if(m==148){let CC=array<vec3f,6>(vec3f(.76,.76,.73),vec3f(.74,.74,.70),vec3f(.70,.70,.66),vec3f(.74,.74,.71),vec3f(.62,.05,.035),vec3f(.60,.04,.03));let k=(at+i32(sd*7.))%6;o.c=CC[select(k,at,at==5)]*(.90+.12*g.g);let l=line_(i.lp.y/2.6+i.lp.x*.03,.006);o.c*=1-l*.25;o.r=.8;o.tr=.8;}
 else if(m==149){o.c=select(vec3f(.62,.63,.64),vec3f(.80),at==1);o.c=mix(o.c,vec3f(.05),step(1.18,abs(i.lp.z)));o.r=.8;o.tr=.5;}
 else if(m==150){let gx=floor(i.uv.x*.5);let f=vec2f(i.uv.x-gx*2.,i.uv.y);let b=GB_[clamp(i32(gx),0,${GBITS.length-1})];let q=vec2i(clamp(f*vec2f(5.,6.),vec2f(0),vec2f(4.99,5.99)));let on=((b>>u32((5-q.y)*5+4-q.x))&1u)==1u;let w=N2(i.lp.xz*.3+i.lp.y*.21);if(!on||w.g<.30){discard;}let P=SPA[at];o.c=P.rgb*(.8+.3*w.r);o.r=.5;}
 else if(m==151){let P=SPA[at];let a=atan2(i.ln.z,i.ln.x);let q=vec2f(a*8.,i.lp.y);let rs=rust(q*vec2f(1.6,1.),sd+f32(at),.75);var c=P.rgb*(.88+.2*g.g);let l=max(line_(i.lp.y/3.6,.004),line_(q.x/3.2+floor(i.lp.y/3.6)*.5,.003));c*=1-l*.28;c=mix(c,c*.60,rs.y*.35);c=mix(c,vec3f(.25,.11,.05),rs.x*.6);o.c=c;o.r=P.w+.08;o.n=bump(n,i.w,-l*.02);}
 else if(m==152){let R=length(i.lp.yz);var c=vec3f(.74,.75,.75)*(.92+.12*g.g);c=mix(c,vec3f(.60,.05,.03),step(104.,R)*(1-step(113.,R)));c*=1-.35*smoothstep(.5,.75,N2(vec2f(R*.02,i.ln.x*.3)).r)*smoothstep(30.,110.,R);o.c=c;o.r=.36;}
 else if(m==153){let P=SPA[at];let cg=pl(s.x/.8,.5);var c=P.rgb*(.8+.3*g.g);c*=mix(1.,mix(.86,1.05,cg),1-smoothstep(60.,170.,D));let r=smoothstep(.52,.72,N2(vec2f(s.x*.05,s.y*.012)+sd).g);c=mix(c,vec3f(.25,.12,.06),r*.5);o.c=c;o.r=.5;o.me=.1;}
 return o;}
@fragment fn fs(i:VO)->GO{let q=seaM(i32(i.m),i,normalize(i.n));return pack(q.c,q.ao,q.n,q.r,q.me,q.em,q.tr,.2,vel(i.c,i.q));}
@fragment fn fsA(i:VO)->GO{var n=normalize(i.n);if(dot(n,i.w-F.cam.xyz)>0.){n=-n;}let at=i32(i.t.y);let uv=i.uv;var a=1.;var c=SPA[at].rgb;
 if(i.m==141.){a=max(max(pl(uv.y/.36+.1,.12),pl(uv.x/1.8+.02,.035)),step(1.04,uv.y));c=vec3f(.55,.56,.56);}
 else if(i.m==135.){let u=uv.x;let w=max(abs(u),1.);let y=uv.y/7.;let x=fract(uv.x/8.);let f=fract(y);let tri_=abs(abs(f*2.-1.)-x);let px=fwidth(y)+fwidth(uv.x/8.);a=max((1-smoothstep(.05,.05+px,tri_))*sat(.12/px),pl(y+.02,.07));a=max(a,.10);}
 if(ign(i.p.xy)>a*.98+.004){discard;}return pack(c,.95,n,.5,.1,0.,0.,.2,vel(i.c,i.q));}`;
// ---- しぶき・水煙・煙。1枚ごとに位置と大きさを渡す ----
export const SEA_FX=COMMON+/*wgsl*/`
struct Sp{p:vec4f,a:vec4f,c:vec4f}; // 位置,回転 / 半幅,半高,コマ,柔らかさ / 色,濃さ
@group(1)@binding(0)var<storage,read> S:array<Sp>;@group(1)@binding(1)var tP:texture_2d<f32>;@group(1)@binding(2)var tD:texture_depth_2d;
struct VO{@builtin(position)p:vec4f,@location(0)uv:vec2f,@location(1)@interpolate(flat)k:u32,@location(2)r:vec3f};
@vertex fn vs(@builtin(vertex_index)v:u32,@builtin(instance_index)k:u32)->VO{let s=S[k];let q=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[v];let c=cos(s.p.w);let n=sin(s.p.w);let h=q*s.a.xy;let e=vec2f(h.x*c-h.y*n,h.x*n+h.y*c);var o:VO;o.r=s.p.xyz+F.cr.xyz*e.x+mix(F.cu.xyz,vec3f(0,1,0),select(0.,.6,s.p.w==0.))*e.y;o.p=F.vpn*vec4f(o.r,1);o.uv=q;o.k=k;return o;}
@fragment fn fs(i:VO)->@location(0)vec4f{let s=S[i.k];let fr=clamp(floor(s.a.z*63.),0.,63.);let u=(vec2f(fr%8.,floor(fr/8.))+clamp(vec2f(i.uv.x,-i.uv.y)*.5+.5,vec2f(.01),vec2f(.99)))/8.;let t=textureSampleLevel(tP,sC,u,1.);let d=textureLoad(tD,vec2i(i.p.xy),0);let zs=select(1e9,F.fx2.x/max(d,1e-9),d>0.);let z=dot(i.r,F.cf.xyz);var ta=t.a;if(s.a.w<0.){let nu=i.uv*vec2f(.27,.085)+vec2f(s.a.z*1.7+s.p.x*.013*0.+f32(i.k%7u)*.137,-F.cam.w*.35);let nz=textureSampleLevel(tNoise,sR,nu,1.).r*.6+textureSampleLevel(tNoise,sR,nu*2.7,1.).g*.4;let ed=1-dot(i.uv,i.uv);ta=sat(ed*1.3)*sat(ed*1.3)*smoothstep(.62-.34*sat(ed),1.02-.34*sat(ed),nz);}var a=ta*s.c.w*sat((zs-z)/abs(s.a.w))*smoothstep(3.,14.,z);if(a<.004){discard;}
 let p=i.r+F.cam.xyz;let sx=dot(F.sun.xyz,F.cr.xyz);var L=mix(t.b,t.r,sx*.5+.5)*.75+t.g*F.sun.y*.8;let bk=pow(sat(dot(normalize(i.r),F.sun.xyz)),6.)*(1-t.a*.6);let irr=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb;if(s.a.w<0.){L=.75;}var c=s.c.rgb*(F.sunc.rgb*cloudSh(p)*(L*.24+bk*.35)+irr*.85);if(s.c.r>1.5){c=s.c.rgb*(t.g*.7+.5);}c=aerial(c,i.r);return vec4f(c*a,a);}`;
