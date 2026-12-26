// 火山の岩。レースの玄武岩(六角の柱・さび・焼けた赤い層)を火山全体へ作り替えた。区間ごとに 柱状節理 / 磨かれた洞 / 灰 / 溶結した層 を切り替える
import{COMMON,GB}from'../../wgsl_common.js';import{LIB}from'./lib.js';
export const TERRAIN=COMMON.replace('const PI=3.14159265;',m=>m+LIB)+GB+/*wgsl*/`
@group(1)@binding(0)var tA:texture_2d_array<f32>;
@group(1)@binding(1)var tN:texture_2d_array<f32>;
const CA=vec3f(.394,.311,.235);const SA=vec3f(.344,.298,.263);
fn hu(a:i32,b:i32,c:i32)->u32{var h=(u32(a)*374761393u)^(u32(b)*668265263u)^(u32(c)*1274126177u);h=(h^(h>>13u))*1103515245u;return h^(h>>16u);}
fn hs3(a:i32,b:i32,c:i32)->f32{return f32(hu(a,b,c))/4294967296.;}
fn hv3(a:i32,b:i32,c:i32)->vec3f{let h=hu(a,b,c)*2654435761u;return vec3f(f32(h&1023u),f32((h>>10u)&1023u),f32((h>>20u)&1023u))/1023.;}
fn nzl(p:vec2f)->vec4f{return textureSampleLevel(tNoise,sR,p,0.);}
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)ao:f32,@location(3)c:vec4f,@location(4)q:vec4f};
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f)->VO{var o:VO;let r=p-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=p;o.n=n.xyz;o.ao=n.w;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(p-F.pcam.xyz,1);return o;}
struct S{c:vec3f,h:f32,n:vec3f};
fn plane(l:i32,uv:vec2f,dx:vec2f,dy:vec2f)->array<vec3f,2>{return array<vec3f,2>(textureSampleGrad(tA,sR,uv,l,dx,dy).rgb,textureSampleGrad(tN,sR,uv,l,dx,dy).rgb);}
fn tri(l:i32,p:vec3f,n:vec3f,px:vec3f,py:vec3f,k:f32,str:f32,o:vec2f)->S{
 var w=pow(abs(n),vec3f(8.));w/=w.x+w.y+w.z;w=max(w-.12,vec3f(0));w/=w.x+w.y+w.z;var c=vec3f(0);var h=0.;var N=vec3f(0);
 if(w.x>0.){let s=sign(n.x);let t=plane(l,vec2f(p.z*s,-p.y)*k+o,vec2f(px.z*s,-px.y)*k,vec2f(py.z*s,-py.y)*k);c+=t[0]*w.x;h+=t[1].z*w.x;let q=(t[1].xy-.5)*2*str;N+=w.x*vec3f(n.x,n.y-q.y,n.z+q.x*s);}
 if(w.z>0.){let s=-sign(n.z);let t=plane(l,vec2f(p.x*s,-p.y)*k+o+.37,vec2f(px.x*s,-px.y)*k,vec2f(py.x*s,-py.y)*k);c+=t[0]*w.z;h+=t[1].z*w.z;let q=(t[1].xy-.5)*2*str;N+=w.z*vec3f(n.x+q.x*s,n.y-q.y,n.z);}
 if(w.y>0.){let t=plane(l,p.xz*k+o,px.xz*k,py.xz*k);c+=t[0]*w.y;h+=t[1].z*w.y;let q=(t[1].xy-.5)*2*str;N+=w.y*vec3f(n.x+q.x,n.y,n.z+q.y);}
 return S(c,h,normalize(N));}
fn crack(d:f32,w:f32,f:f32)->f32{return (1-smoothstep(w*.5,w+f,abs(d)))*sat(w*2.2/(w+f));}
var<private> gF:f32;
fn nzm(p:vec2f,s:f32)->vec4f{return textureSampleLevel(tNoise,sR,p,max(0.,log2(gF*s*512.)-.7));}
@fragment fn fs(i:VO)->GO{
 let p=i.w;let px=dpdx(p);let py=dpdy(p);let D=length(p-F.cam.xyz);let fw=max(length(px),length(py));gF=fw;
 var fn_=normalize(cross(px,py));fn_=select(fn_,-fn_,dot(fn_,i.n)<0.);let n0=normalize(i.n);var n=normalize(n0+fn_*.45*(1-smoothstep(400.,1400.,D)));
 let q=lavaAt(p);let s=q.s;let au=abs(q.u);let hL=p.y-q.y;let inn=1-smoothstep(420.,640.,au); // 航路のまわり
 let cr=1-smoothstep(560.,600.,length(p.xz-L[64].c.xy));
 let zP=(1-smoothstep(2540.,2680.,s))*inn;let zT=band(s,8480.,10120.,40.)*inn;let zK=band(s,10120.,14880.,60.);let zA=band(s,14880.,18700.,90.)*inn;let zR=max(smoothstep(18660.,18760.,s)*inn,cr);
 let nz=nzl(p.xz*.0021);let nf=nzm(p.xz*.021,.021);let nm=nzm(vec2f(p.x+p.z*.6,p.y*1.3)*.0087,.0087);let nn_=nzm(vec2f(p.x-p.z,p.y*1.15)*.031,.031);let ns=max(abs(n.x),abs(n.z));let wall=smoothstep(.80,.45,abs(n.y));
 // ---- 岩肌の絵 ----
 var N=n;var c=vec3f(1);var h=.5;
 {let A=tri(2,p,n,px,py,1./43.,1.55,vec2f(0));c=A.c;h=A.h;N=A.n;
  if(D<480.){let f=1-smoothstep(260.,480.,D);let q2=tri(2,p.zyx+vec3f(3.1,1.7,8.3),n.zyx,px.zyx,py.zyx,1./12.7,1.35,vec2f(.21));let k=f*.62;c=mix(c,c*q2.c/CA,k);h=mix(h,q2.h,.55*f);N=normalize(N+(q2.n.zyx-n)*.95*f);}
  if(D<90.){let q2=tri(2,p,n,px,py,1./2.9,.8,vec2f(.3));let f=1-smoothstep(35.,90.,D);c*=mix(1.,lum(q2.c)*3.05,.6*f);h=mix(h,q2.h,.3*f);N=normalize(N+(q2.n-n)*.7*f);}}
 let tr_=c/CA;var d=mix(vec3f(lum(tr_)),tr_,.14);d=pow(max(d,vec3f(.02)),vec3f(1.55));
 let tw=select(p.x,p.z,abs(n.x)>abs(n.z));let s1=nzm(vec2f(tw*.021+nm.r*.35,p.y*.009+nn_.g*.10+.2),.021);let s2=nzm(vec2f(tw*.093+nn_.r*.3,p.y*.045+.6),.093);let lf=1-smoothstep(.5,2.5,fw);
 var ao=i.ao;var rough=.86-h*.08;var gl=0.;
 // ---- 六角の柱 ----
 let hy=p.y+(nm.g-.5)*9.;let yb=fract(hy/46.);let ent=smoothstep(.60,.66,yb)*(1-smoothstep(.84,.88,yb))*.40;var rk:vec3f;
 let colm=(1-zA)*(1-zT)*(1-zR)*(1-zP*.25)*(1-zK*.8);
 var b0=mix(vec3f(.036,.038,.045),vec3f(.112,.110,.115),nm.r*.8+.2*nf.g)*mix(vec3f(1),d,mix(.85,.45,colm*wall));var gp=0.;
 if(colm>.01){let R=4.8;let lw=nzl(vec2f(p.y*.004+p.x*.006,p.z*.006));let qx=(p.xz+(lw.rg-.5)*1.6+(nn_.rg-.5)*4.*ent)/vec2f(R,R*.866);let r0=round(qx.y);let odd=abs(r0-2.*round(r0*.5));let cx=round(qx.x-odd*.5)+odd*.5;var bp=vec2f(cx,r0);var bd2=9.;var sd2=9.;for(var a_=-1;a_<=1;a_++){for(var b_=-1;b_<=1;b_++){let ry=r0+f32(b_);let oo=abs(ry-2.*round(ry*.5));let cc=vec2f(round(qx.x-oo*.5)+oo*.5+f32(a_),ry);let e=(cc-qx)*vec2f(R,R*.866);let dd=dot(e,e);if(dd<bd2){sd2=bd2;bd2=dd;bp=cc;}else if(dd<sd2){sd2=dd;}}}
  let ed=(sqrt(sd2)-sqrt(bd2));let cf=1-smoothstep(.55,1.9,fw);let hc=hv3(i32(bp.x*2.),i32(bp.y),i32(floor(hy/46.)));let dir=(qx-bp)*vec2f(1.,.866);let colw=wall*(1-.55*ent)*colm;
  let an=atan2(dir.y,dir.x);let sa_=(floor(an/1.0472)+.5)*1.0472;let fd=vec2f(cos(sa_),sin(sa_));let nc=vec3f(mix(n.x,fd.x,.72*colw*cf),n.y*.8+(hc.x-.5)*.12,mix(n.z,fd.y,.72*colw*cf));
  gp=(1-smoothstep(.03,.22+fw*.8,ed+(h-.5)*.35))*colw*mix(.35,1.,cf);let jl=3.2+hc.x*5.2;let jq=(p.y+dot(dir,vec2f(hc.z-.5,hc.y-.5))*1.6)/jl+hc.y+.5;let hj=hv3(i32(bp.x*2.),i32(bp.y),i32(floor(jq))+77);let jy=crack((fract(jq)-.5)*jl+(h-.5)*.6,.16,fw)*colw*mix(.4,1.,cf);let chip=smoothstep(.62,.80,hj.z)*colw;
  b0*=mix(1.,mix(.60,1.35,hc.y*cf+.5*(1-cf)),colm)*mix(1.,.50+1.0*hj.x,colw*mix(.45,1.,cf));let pit=smoothstep(.50,.30,h)*colm*wall;b0*=1-.45*pit;let rb=smoothstep(.90,.93,yb+(nn_.b-.5)*.05)*(1-smoothstep(.985,1.,yb))*smoothstep(.40,.62,nm.b+.1);b0=mix(b0,vec3f(.115,.040,.026)*d,rb*.8*colm);
  b0*=1-gp*.84;b0*=1-jy*.70;N=normalize(mix(N,normalize(nc+(N-n)*.95+vec3f(hj.x-.5,(hj.y-.5)*1.3,hj.z-.5)*.34*colw*mix(.4,1.,cf)),colm));ao*=1.-.45*jy-.25*chip;ao*=1.-.65*gp;}
 // 鉄さび・水と硫黄の筋
 b0=mix(b0,vec3f(.120,.050,.028)*d,smoothstep(.62,.78,s1.b*.7+s2.g*.3)*.5*(1-gp));let wetb=smoothstep(.50,.68,s1.g+s2.r*.2-.06)*wall;b0*=mix(1.,.50,wetb*.8*(1-zA));rough=mix(rough,.40,wetb*.7);
 rk=b0;
 // ---- 溶岩洞: 天井と壁に溶けた岩が垂れて固まった、つやのある釉。水平の段は昔の溶岩の高さ ----
 if(zT>.01){let yw=hL+(nn_.r-.5)*1.8+(nm.g-.5)*4.;let ly=fract(yw/4.3);let li=hs3(i32(floor(yw/4.3)),4,4);let sh=smoothstep(.0,.08,ly)*(1-smoothstep(.70,1.,ly));let low=1-smoothstep(26.,38.,hL);let fine=nzm(vec2f(q.s*.006,yw*.33),.33).r;let drip=smoothstep(.40,.66,s2.b*.6+nzm(vec2f(tw*.31,p.y*.009),.31).g*.4);let rv=nzm(vec2f(tw*.21,p.y*.030),.21);
  var g=mix(vec3f(.009,.010,.014),vec3f(.032,.024,.027),drip);g=mix(g,vec3f(.070,.021,.012),smoothstep(.55,.72,nm.b*.6+nn_.g*.4)*.6);g*=mix(1.,(.45+.75*sh)*(.55+.9*li)*(.6+.8*fine),low*wall);g*=mix(vec3f(1),d,.22);rk=mix(rk,g,zT);
  N=normalize(mix(N,normalize(n+(N-n)*.18+(vec3f(rv.r,rv.g,rv.b)-.5)*vec3f(1.0,.5,1.0)+vec3f(0,(smoothstep(.0,.10,ly)*(1-smoothstep(.10,.9,ly))-.4)*1.1*low*wall,0)),zT));rough=mix(rough,mix(.50,.20,drip),zT);
  // 天井の割れ目: 上を流れる溶岩が透けて赤い
  let v=abs(nzm(p.xz*.0115+nf.rg*.012,.0115).g-.5);let hi=smoothstep(16.,30.,hL);let m=smoothstep(.46,.62,nz.b*.6+nzm(p.xz*.0043,.0043).r*.4);let lw=.007+fw*.004;let k=(1-smoothstep(lw,lw*2.4,v))*m*hi*zT;gl=max(gl,k*(.50+.30*nf.b));rk=mix(rk,vec3f(.12,.03,.012),(1-smoothstep(lw,lw*7.,v))*m*hi*zT*.6);}
 // ---- 裂け目と火口: 火の粉が積もって溶けた層。赤・黒・黄土の縞 ----
 if(zR>.01){let th=mix(17.,21.,cr);let ya=hL+8.+7.*sin(s/310.)*(1-cr)+(nn_.g-.5)*2.6;let bi=i32(floor(ya/th));let f=fract(ya/th);let a=hs3(bi,3,9);let sb=ya/2.3+(nf.r-.5)*.5;let a2=hs3(i32(floor(sb)),5,2);let sf=fract(sb);let fine=nzm(vec2f(tw*.0045,ya*.21),.21);
  var g=mix(vec3f(.070,.058,.058),vec3f(.225,.066,.036),smoothstep(.30,.42,a));g=mix(g,vec3f(.300,.170,.085),smoothstep(.70,.78,a));g=mix(g,vec3f(.034,.031,.034),smoothstep(.35,.10,f)*.55);
  // 細かい層と、縦の割れ目で塊に分かれる
  g*=mix(1.,(.45+1.0*a2)*(1-.55*smoothstep(.80,.97,sf)),lf*wall)*(.62+.76*fine.r);let jb=tw/(5.5+5.*hs3(bi,8,1))+hs3(bi,6,6)*7.+(nn_.b-.5)*.35;let jv=(1-smoothstep(.02,.055+fw*.05,abs(fract(jb)-.5)))*step(.30,hs3(i32(floor(jb+.5)),bi,5))*wall*(1-smoothstep(.6,2.2,fw));g*=1-.75*jv;g*=mix(.78,1.22,hs3(i32(floor(jb+.5)),bi,7));
  g=mix(g,vec3f(.42,.33,.08),smoothstep(.62,.76,s1.g*.5+nm.b*.5)*cr*.55);g*=mix(vec3f(1),d,.45);g=mix(g,vec3f(.24,.225,.22),smoothstep(.55,.85,n0.y)*.55*(1-cr*.5));rk=mix(rk,g,zR);N=normalize(mix(N,normalize(n+(N-n)*.5+vec3f(0,(smoothstep(.0,.5,sf)-smoothstep(.75,1.,sf)-.4)*.5*lf*wall,0)),zR));ao*=mix(1.,mix(.50,1.,smoothstep(0.,.30,f)),zR*wall);ao*=1-.5*jv*zR;}
 // ---- 溶岩湖の岩: 薄い板が重なった黒い岩に、硫黄の黄色い皮がこびり付く。流れた所は白と橙 ----
 if(zK>.01){let ya=p.y+(nm.r-.5)*20.+dot(p.xz,vec2f(.21,.13));let sb=ya/3.1+(nf.r-.5)*.6;let a2=hs3(i32(floor(sb)),15,2);let sf=fract(sb);var g=mix(vec3f(.048,.043,.042),vec3f(.125,.105,.090),nm.r)*(.5+.9*a2)*(1-.6*smoothstep(.78,.97,sf))*mix(vec3f(1),d,.6);let st_=nzm(vec2f(tw*.045+nm.g*.2,p.y*.0065),.045);let su=smoothstep(.44,.60,st_.r*.55+nf.g*.25+nz.g*.30+.30*(n0.y-.3)+.20*smoothstep(46.,4.,hL)-.02);var y_=mix(vec3f(.47,.585,.045),vec3f(.56,.68,.42),smoothstep(.45,.70,nn_.r*.6+st_.g*.4));y_=mix(y_,vec3f(.50,.20,.030),smoothstep(.56,.72,s1.g*.6+nf.b*.4)*.8);g=mix(g,y_*mix(vec3f(1),d,.35),su);rk=mix(rk,g,zK);N=normalize(mix(N,normalize(n+(N-n)*.7+vec3f(0,(smoothstep(.0,.5,sf)-smoothstep(.78,1.,sf)-.4)*.45*lf*wall*(1-su*.6),0)),zK));rough=mix(rough,.80,zK);gl=0.;}
 // ---- 平らな面: 砕けた黒い岩くず / 灰 ----
 let up=n0.y+(nf.r-.5)*.26+(h-.5)*.16;let fk=smoothstep(.56,.76,up)*(1-zT*.8);
 if(fk>.01||zA>.01){var g=S(SA,.5,n);if(D<260.){g=tri(3,p,n,px,py,1./9.,1.1,vec2f(0));}var g2=S(SA,.5,n);if(D>90.){g2=tri(3,p.zyx+7.,n.zyx,px.zyx,py.zyx,1./31.,1.,vec2f(0));}let k2=smoothstep(90.,260.,D);let gm=mix(g.c,g2.c,k2)/SA;let gd=mix(vec3f(lum(gm)),gm,.3);
  // 黒い原は、縄状に固まった溶岩と、とげだらけの塊の原がまだらに並ぶ
  let aa=smoothstep(.44,.58,nz.r*.6+nf.b*.4);var gc=mix(vec3f(.046,.044,.047),vec3f(.020,.019,.021),aa)*gd*(.75+.5*nf.g);gc=mix(gc,vec3f(.100,.040,.024)*gd,smoothstep(.58,.74,nz.g*.55+nm.b*.45)*.5);
  let ropy=sin(dot(p.xz,vec2f(.83,.56))*1.9+nn_.r*26.+nf.g*9.);let rf=(1-aa)*(1-smoothstep(.25,.9,fw))*(1-zA);gc*=1+.35*ropy*rf;
  let kk=sat(fk*1.5-(h-mix(g.h,g2.h,k2))*.7);var gn=normalize(g.n+(g2.n-n)*k2);gn=normalize(gn+vec3f(.83,0,.56)*cos(dot(p.xz,vec2f(.83,.56))*1.9+nn_.r*26.+nf.g*9.)*.45*rf);
  // 灰: 雨の溝が走る、粉っぽい明るい灰色。焼け残った黒い石が顔を出す
  let ash=mix(vec3f(.31,.308,.310),vec3f(.60,.588,.575),nm.r*.5+nf.g*.5)*(.80+.30*lum(gd));let rill=smoothstep(.45,.62,nzm(vec2f(tw*.055+nm.g*.15,p.y*.006+q.s*.0011),.055).r);let sb=(p.y+(nm.r-.5)*12.)/2.7+(nf.r-.5)*.7;let a2=hs3(i32(floor(sb)),25,2);let sf=fract(sb);let stone=smoothstep(.70,.50,n0.y+(nn_.b-.5)*.36+(nf.b-.5)*.20);let bould=smoothstep(.66,.71,nn_.g*.6+nf.g*.4)*.7;let as_=mix(ash*mix(.50,1.,rill)*mix(.78,1.16,nm.g),mix(vec3f(.060,.056,.060),vec3f(.150,.128,.118),a2)*(1-.6*smoothstep(.76,.96,sf))*mix(vec3f(1),d,.8),max(stone,bould)*.92);
  c=mix(rk,gc,kk);N=normalize(mix(N,gn,kk));rough=mix(rough,.92,kk);ao=mix(ao,i.ao*mix(.55,1.,sat(g.h*1.6)),kk);
  c=mix(c,as_,zA*(1-.15*wall));N=normalize(mix(N,normalize(n+(g.n-n)*.5),zA*(1-max(stone,bould))));rough=mix(rough,.96,zA);
  // 火口に近い岩棚・湖の島には灰が積もる
  let du=smoothstep(.62,.86,n0.y+(nf.r-.5)*.3)*(1-zA)*smoothstep(8.,22.,hL)*(.95-.80*zK-.35*zR);c=mix(c,ash*.40,du*.85);}
 // ---- 溶岩の際: 割れ目の奥が赤く焼け、飛び散った溶岩がこびり付く ----
 let on=q.on*step(au,q.W+70.);if(on>.01&&hL<14.){let e=hL+(nn_.r-.5)*4.+(nf.g-.5)*2.;let bk=1-smoothstep(1.,9.,e);c*=mix(1.,.45,bk*on);let vn=abs(nn_.g+nf.r*.5-.75);let ck=(1-smoothstep(.012,.05,vn))*smoothstep(8.,1.,e);gl=max(ck*.62,smoothstep(1.7,.2,e)*.62*smoothstep(.42,.60,nz.g*.6+nf.b*.4)*smoothstep(.985,.93,n0.y))*on*(.6+.8*(1-h));}
 // 黒い原と湖の岸: 皮の下を流れた細い溶岩が、枝分かれして地面を走る。縁は焼けて黒い
 let pl=max(zP*1.,zK*.35)*smoothstep(1.5,5.,hL)*smoothstep(60.,34.,hL)*smoothstep(.70,.90,n0.y);if(pl>.01){let a=nzm(p.xz*.0036+nf.rg*.006,.0036);let b=nzm(p.zx*.0091+.3+nf.gb*.008,.0091);let lw=.010+fw*.006;let v1=abs(a.g-.5);let v2=abs(b.r-.5);let m1=smoothstep(.40,.56,nz.b*.7+a.b*.3);let k1=(1-smoothstep(lw,lw*2.6,v1))*m1;let k2=(1-smoothstep(lw*1.2,lw*3.,v2))*smoothstep(.16,.02,v1)*m1;let k=max(k1,k2*.8);let cu=nzm(p.xz*.06+vec2f(F.cam.w*.02,0.),.06).r;gl=max(gl,k*pl*(.26+.55*cu)*(.7+.4*(1-h)));c*=1-.6*pl*max(1-smoothstep(lw,lw*7.,v1),0.)*m1;}
 // 火口の壁: 縁の切れ目から溶岩が筋になって流れ落ちる。中ほどは明るく、縁は黒い皮になる
 if(cr>.01&&hL>-2.){let dc=p.xz-L[64].c.xy;let a=atan2(dc.y,dc.x)/6.28319+.5;let k=floor(a*11.);let r1=hs3(i32(k),7,3);let r2=hs3(i32(k),2,8);let me=13.*sin(p.y*.019+k*2.7)+4.5*sin(p.y*.051+k*5.1)+(nn_.g-.5)*2.4;let x=((a*11.-k)-.5)*220.+(r1-.5)*90.+me;let w=mix(3.4,11.,r2*r2)*mix(1.9,.62,sat(hL/105.))+1.6*sin(p.y*.037+k*4.)+(nf.r-.5)*1.6;let e=abs(x)/w;let fl=nzm(vec2f(x*.055,p.y*.0075+F.cam.w*.028*(1.+r1)),.055);let fl2=nzm(vec2f(x*.16+.4,p.y*.022+F.cam.w*.07),.16);let on2=step(.22,r1)*cr*smoothstep(1.,.80,e);let cu=smoothstep(.42,.62,fl.r*.62+fl2.g*.38+(e-.55)*.30);let t2=mix(.86,.30,cu)*(1.-.35*e);gl=max(gl,on2*t2);c=mix(c,vec3f(.022,.018,.018),on2);let ha=exp(-max(0.,abs(x)-w)/9.)*step(.22,r1)*cr*(1.-on2);gl=max(gl,ha*.20*(.4+.9*(1.-h)));}
 // 遠い山: 流れ下った溶岩の筋が、暗い斜面に細く光る
 {let far=smoothstep(700.,1200.,D)*(1-inn*.9);if(far>.01){let dc=p.xz-L[64].c.xy;let r=length(dc);let a=atan2(dc.y,dc.x);let w1=nzl(vec2f(a*1.9+nz.r*.05,r*.00011)).r;let str=1-smoothstep(.004,.016+r*.0000012,abs(w1-.5));let m=band(r,620.,5200.,300.)*str*smoothstep(.42,.6,nzl(vec2f(a*.7+.3,.2)).g);gl=max(gl,m*far*.74);}}
 c*=mix(1.05,.52,smoothstep(700.,2600.,D)*(1-zA));ao*=mix(1.,mix(.42,1.,sat(h*1.9)),1-.8*max(zT,colm*wall));
 return pack(c,ao,N,rough,0.,0.,sat(gl),select(0.,.92,gl>.01),vel(i.c,i.q));}
`;
