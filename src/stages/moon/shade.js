// 月面の見た目の式: 地面(砂・小さな穴・石と長い影・掘り跡)、黒い空と細かい星・青い地球、基地の材質、影を照らす砂の照り返しと地球の光
import{norm}from'../../math.js';import{at}from'../track.js';
export const SUNV=norm([-.17,.285,-.94]),EARTH=norm([.933,.272,.232]),ER=.172,PORT=norm([.840,.365,-.41]);
const v3=a=>`vec3f(${a.map(x=>x.toFixed(5)).join(',')})`;
// 地面と岩で同じ色を使うための式。広い濃淡(暗い海の跡と明るい高地)と、若い穴から飛び散った明るい筋
const REG=/*wgsl*/`
const SV=${v3(SUNV)};const EV=${v3(EARTH)};
fn reg(p:vec2f)->vec3f{let a=textureSampleLevel(tNoise,sR,p*.00019+.31,0.);let b=textureSampleLevel(tNoise,sR,p*.0017,0.);let k=smoothstep(.36,.64,a.r*.7+b.g*.3);return mix(vec3f(.106,.1075,.111),vec3f(.196,.194,.190),k)*(.84+.32*b.r);}
`;
const TER=/*wgsl*/`${REG}
// 小さな穴の1段。xy=傾き z=新しい穴の明るさ w=底の暗さ
fn crl(p:vec2f,S:f32,k:f32,den:f32)->vec4f{let c=floor(p/S);var g=vec2f(0);var b=0.;var a=0.;
 for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){let q=c+vec2f(f32(i),f32(j));let h=h33(vec3f(q*1.71+k*13.7,k*3.1));if(h.z>den){continue;}let e=fract(h.z*97.31);let r=S*(.07+.30*e*e);let o=p-(q+.5+(h.xy-.5)*.8)*S;let L=length(o);let d=L/r;if(d>2.){continue;}
  let fr=fract(h.z*411.7);let dp=.16+.34*fr;let u=d-1.;let rim=.30*dp*exp(-u*u*12.);var s=-24.*u*rim;if(d<1.){s+=2.*dp*d*smoothstep(1.,.8,d);}g+=o/max(L,1e-3)*s;b+=smoothstep(.62,1.,fr)*smoothstep(2.,.9,d)*(.7+.5*smoothstep(1.3,1.,d));a=max(a,smoothstep(1.,.2,d)*dp);}}
 return vec4f(g,b,a);}
// 石の1段。xy=傾き z=石の上 w=石から伸びる影
fn peb(p:vec2f,S:f32,k:f32,den:f32)->vec4f{let c=floor(p/S);let sd=normalize(-SV.xz);var g=vec2f(0);var on=0.;var sh=0.;
 for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){let q=c+vec2f(f32(i),f32(j));let h=h33(vec3f(q*2.37+k*7.1,k*1.7));if(h.z>den){continue;}let e=fract(h.z*173.1);let r=S*(.025+.085*e*e);let o=p-(q+.5+(h.xy-.5)*.9)*S;let al=dot(o,sd);let pe=abs(dot(o,vec2f(-sd.y,sd.x)));let L=length(o);
  if(L<r){g+=o/r*1.6;on=1.;}sh=max(sh,smoothstep(r,r*.72,pe+max(0.,al-r*1.6)*.22)*step(0.,al)*step(al,r*4.2)*(1-on));}}
 return vec4f(g,on,sh);}
// 割れた岩の塊: xyz=塊ごとの向き w=割れ目までの近さ
fn crk(p:vec3f)->vec4f{let c=floor(p);let f=p-c;var a=9.;var b=9.;var id=vec3f(0);for(var k=-1;k<=1;k++){for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){let o=vec3f(f32(i),f32(j),f32(k));let h=h33(c+o);let r=o+.12+.76*h-f;let d=dot(r,r);if(d<a){b=a;a=d;id=h;}else if(d<b){b=d;}}}}return vec4f(id-.5,sqrt(b)-sqrt(a));}
@fragment fn fs(i:VO)->GO{
 let p=i.w;let px=dpdx(p);let py=dpdy(p);let D=length(p-F.cam.xyz);let fw=max(length(px.xz),length(py.xz));
 var fn_=normalize(cross(px,py));fn_=select(fn_,-fn_,dot(fn_,i.n)<0.);var n=normalize(normalize(i.n)+fn_*.30*(1-smoothstep(300.,900.,D)));
 let nz_=textureSampleLevel(tNoise,sR,p.xz*.0021,0.);let nf=textureSampleLevel(tNoise,sR,p.xz*.021,0.);
 var c=reg(p.xz);var g=vec2f(0);var ao=i.ao;var h=.5;var dark=1.;
 // 大きい穴は遠くだけ(近くは本物の形がある)、小さい穴は近くだけ
 let far=smoothstep(520.,1100.,D);
 if(far>.01){let a=crl(p.xz,520.,9.,.7);let b=crl(p.xz+77.,190.,8.,.7);let q=1-smoothstep(.06,.30,fw/190.);g+=(a.xy*.9+b.xy*.9*q)*far;c*=1+(a.z*.30+b.z*.22*q)*far;}
 {let k=1-smoothstep(.05,.24,fw/34.);if(k>.01){let a=crl(p.xz,34.,1.,.72);g+=a.xy*k*.95;c*=1+a.z*k*.30;dark*=1-a.w*k*.35;}}
 {let k=1-smoothstep(.05,.24,fw/12.);if(k>.01){let a=crl(p.xz+9.,12.,2.,.74);g+=a.xy*k*.9;c*=1+a.z*k*.24;dark*=1-a.w*k*.35;}}
 {let k=1-smoothstep(.05,.24,fw/4.3);if(k>.01){let a=crl(p.xz+3.,4.3,3.,.78);g+=a.xy*k*.8;c*=1+a.z*k*.18;}}
 {let k=1-smoothstep(.05,.24,fw/1.5);if(k>.01){let a=crl(p.xz,1.5,4.,.8);g+=a.xy*k*.6;}}
 let fl=smoothstep(.70,.86,n.y);
 // 石: 自分の影を引く
 {let k=(1-smoothstep(.012,.05,fw/11.))*fl;if(k>.01){let a=peb(p.xz,11.,5.,.55);g=mix(g,a.xy,a.z*k);c*=1+a.z*k*.35;dark*=1-a.w*k*.86;}}
 {let k=(1-smoothstep(.012,.05,fw/3.4))*fl;if(k>.01){let a=peb(p.xz+5.,3.4,6.,.62);g=mix(g,a.xy,a.z*k);c*=1+a.z*k*.28;dark*=1-a.w*k*.80;}}
 {let k=(1-smoothstep(.012,.05,fw/1.25))*fl;if(k>.01){let a=peb(p.xz+2.,1.25,7.,.70);g=mix(g,a.xy,a.z*k);c*=1+a.z*k*.25;dark*=1-a.w*k*.72;}}
 // 細かい砂のざらつき。中くらいの塊は遠くまで残し、のっぺりさせない
 {let f=1-smoothstep(500.,1500.,D);if(f>.01){let q=textureSampleLevel(tNoise,sR,p.xz*.083,max(0.,log2(fw*.083*512.))).rg;let q2=textureSampleLevel(tNoise,sR,p.xz*.31+.3,max(0.,log2(fw*.31*512.))).rg;c*=1+((q.r-.5)*.55+(q2.g-.5)*.60)*f;}}
 if(D<420.){let f=1-smoothstep(120.,420.,D);let t=plane(1,p.xz/6.3,px.xz/6.3,py.xz/6.3);let u=plane(1,p.xz/1.7,px.xz/1.7,py.xz/1.7);c*=mix(1.,.62+lum(t[0])*1.7,.40*f);g+=-(t[1].xy-.5)*.75*f*fl-(u[1].xy-.5)*.55*f*fl;h=mix(.5,t[1].z,f);}
 var N=normalize(vec3f(n.x-g.x*n.y,n.y,n.z-g.y*n.y));
 // 急な斜面: 砂が落ちて、灰色の岩の層と割れた角が出る
 let mt=smoothstep(120.,220.,p.y);let st=1-smoothstep(.60+.11*mt,.80+.11*mt,n.y+(nf.r-.5)*.22+(nz_.g-.5)*.10);
 if(st>.01){let a=tri(0,p,n,px,py,vec2f(47.,31.),1.5);let b=tri(0,p*vec3f(-1,1,-1)+vec3f(13,7,3),n*vec3f(-1,1,-1),px*vec3f(-1,1,-1),py*vec3f(-1,1,-1),vec2f(121.,74.),1.3);var rc=mix(lum(a.c),lum(b.c),.45);var rn=normalize(a.n+b.n*vec3f(-1,1,-1)*.8);var rh=mix(a.h,b.h,.4);
  if(D<300.){let d=tri(0,p+vec3f(5,2.3,9),n,px,py,vec2f(11.3,8.1),.9);let f=1-smoothstep(90.,300.,D);rc*=mix(1.,lum(d.c)*3.2,.5*f);rn=normalize(rn+(d.n-n)*.7*f);rh=mix(rh,d.h,.3*f);}
  let yb=p.y+nz_.r*30.+nf.g*3.;let la=textureSampleLevel(tNoise,sR,vec2f(yb*.011,.13),0.).r;let lb=textureSampleLevel(tNoise,sR,vec2f(yb*.047,.71),0.).g;let wx=n.xz*n.xz/(dot(n.xz,n.xz)+1e-4);let sl=textureSampleLevel(tNoise,sR,vec2f(p.z*.0125,p.y*.0017+.2),0.).r*wx.x+textureSampleLevel(tNoise,sR,vec2f(p.x*.0125+.4,p.y*.0017),0.).r*wx.y;let sm=textureSampleLevel(tNoise,sR,vec2f(p.z*.052,p.y*.0060+.2),0.).g*wx.x+textureSampleLevel(tNoise,sR,vec2f(p.x*.052+.4,p.y*.0060),0.).g*wx.y;let bare=smoothstep(.46,.58,la*.45+nz_.g*.30+nf.g*.25);let mine=(1-smoothstep(245.,300.,p.y))*smoothstep(MX0,MX0+350.,p.x)*(1-smoothstep(MX1-350.,MX1,p.x));
  var rk=mix(vec3f(.170,.170,.171)*(.84+.30*smoothstep(.36,.64,sl*.55+sm*.45)),mix(vec3f(.092,.093,.097),vec3f(.205,.203,.200),smoothstep(.34,.66,lb*.5+rc*1.2))*(.35+rc*2.2),bare);rn=normalize(mix(n,rn,.30+.70*bare));
  // 大小の割れた塊。塊ごとに面の向きと色が少し違い、間に暗い割れ目が入る
  {let f=(1-smoothstep(650.,1400.,D))*(1-.75*mine);if(f>.01){let wv=textureSampleLevel(tNoise,sR,vec2f(p.y*.013+p.x*.004,p.z*.004+.37),0.).rgb-.5;let q=crk((p+(nf.rgb-.5)*26.+wv*34.)/vec3f(15.,31.,15.));let cm=smoothstep(.47,.60,nf.b*.6+wv.g+.70-.30*nz_.b-.30);let cr=mix(1.,mix(.50,1.,smoothstep(.0,.07,q.w)),cm);rk*=mix(1.,(.86+.28*(q.x+.5))*cr,f);rn=normalize(rn+q.xyz*vec3f(.62,.30,.62)*f*(1-.6*smoothstep(260.,620.,D)));rh*=mix(1.,cr,f);}}
  if(D<420.){let f=(1-smoothstep(190.,420.,D))*(1-.75*mine);if(f>.01){let w3=textureSampleLevel(tNoise,sR,vec2f(p.y*.047+p.x*.02,p.z*.02+.11),0.).rgb-.5;let q=crk((p+(nf.gbr-.5)*9.+w3*9.)/vec3f(4.6,8.4,4.6));let cm=smoothstep(.02,.14,w3.b+(nf.g-.5)*.5);rk*=mix(1.,(.90+.20*(q.y+.5))*mix(1.,mix(.55,1.,smoothstep(.0,.08,q.w)),cm),f);rn=normalize(rn+q.zxy*.60*f);}}
  // 採掘場: 掘削機の歯の跡が、斜めの筋になって残る
  if(mine>.01){let t=(p.y+nz_.r*9.+nf.r*1.1)/2.3;let w=abs(fract(t)-.5)*2.;let k=mine*(1-smoothstep(.10,.5,fwidth(t)))*smoothstep(.30,.5,sl);rk*=mix(1.,.76+.40*w,k*.7);rn=normalize(rn+vec3f(0,1,0)*(step(.5,fract(t))-.5)*.42*k);}
  rk*=.68;let k=sat(st*1.5-(1-rh)*.45);c=mix(c,rk,k);N=normalize(mix(N,rn,k));h=mix(h,rh,k);ao*=mix(1.,mix(.45,1.,sat(rh*1.8)),k);}
 return pack(c*dark,ao*mix(1.,dark,.5),N,.95,0.,0.,0.,.2,vel(i.c,i.q));}
`;
// 基地の材質。uv は実寸(m)、i.lp は形の原点(足元=0)からの位置
const MAT=/*wgsl*/`${REG}
fn dust(i:VO,n:vec3f,H:f32)->f32{let a=nz(i.w.xz*.05+i.lp.y*.03);let up=smoothstep(.55,.85,n.y);return sat(smoothstep(H,0.,i.lp.y+(a.r-.5)*H*1.3)*.85+up*(.35+.5*smoothstep(.40,.62,a.g)))*select(1.,0.,i.t.w<-.5);}
fn mm(m:i32,i:VO,n0:vec3f)->Q2{var q:Q2;q.n=n0;q.r=.6;q.ao=1.;let uv=i.uv;let W=i.w;let a=nz(uv*.09);let b=nz(uv*.47);let fx=max(fwidth(uv.x),fwidth(uv.y));let D=length(W-F.cam.xyz);
 switch m{
 case 120:{ // 白い外板: 大小の板・鋲・点検蓋・足元の砂
  let P=vec2f(3.2,2.4);let k=floor(uv/P);let h=h21(k+7.);let f=(fract(uv/P)-.5)*P;let l=max(line_(uv.x/P.x,.006),line_(uv.y/P.y,.008));let sub=step(.55,h)*max(line_(uv.x/P.x*2.,.010),step(.8,h)*line_(uv.y/P.y*3.,.016));let e=P*.5-abs(f);let ed=min(e.x,e.y);let rv=(1-smoothstep(.035,.05,length(vec2f(fract((f.x+f.y*0.)/.40)-.5,0.)*.40+vec2f(0,e.y-.14))))*step(e.y,.24)*(1-smoothstep(.02,.06,fx));
  let ht=step(.90,h)*step(max(abs(f.x)-.75,abs(f.y)-.6),0.);let hl=ht*(1-step(max(abs(f.x)-.66,abs(f.y)-.51),0.));
  q.c=vec3f(.600,.590,.565)*(.84+.24*h)*(.90+.2*b.g);q.c=mix(q.c,vec3f(.17,.172,.18),step(.955,fract(h*7.7))*.85);q.c*=1-.55*max(l,sub*.7);q.c*=1-.35*rv-.6*hl;let w=worn(uv,W,n0);q.c*=1-.22*w.z-.10*w.y;q.r=.46+.2*b.r;q.n=bump(n0,W,-max(l,sub*.6)*.03-hl*.03+rv*.01);
  if(i.t.w>.9){let v=fract(i.t.y*7.31);let bk=floor(uv/vec2f(7.4,5.2)+vec2f(floor(uv.y/5.2)*.43,0.));let hb=h21(bk+i.t.y*19.);let tint=select(select(vec3f(1.),vec3f(.86,.77,.66),v<.42),vec3f(.40,.42,.46),v<.17);q.c*=mix(tint,vec3f(1.),step(.72,hb)*.6)*(.74+.40*hb);let ln2=max(line_(uv.x/7.4+floor(uv.y/5.2)*.43,.010),line_(uv.y/5.2,.012));q.c*=1-.55*ln2;let dr=nz(vec2f(uv.x*.11+i.t.y,uv.y*.006));q.c*=1-.38*smoothstep(.50,.72,dr.g)*step(abs(n0.y),.6);q.n=bump(q.n,W,-ln2*.05);}
  let d=dust(i,n0,6.);q.c=mix(q.c,reg(W.xz)*1.05,d*.85);q.r=mix(q.r,.95,d);}
 case 121:{ // 月の砂を焼き固めて積んだ壁: 水平の層と目地
  let y=i.lp.y/.42;let f=fract(y)-.5;let k=1-smoothstep(.12,.5,fwidth(y));let h=h21(vec2f(floor(y),3.));let u=(uv.x+h*3.)/5.4;let l=line_(u,.004);q.c=mix(vec3f(.150,.143,.134),vec3f(.215,.200,.178),h*k+.5*(1-k))*(.75+.5*b.g)*(.85+.3*a.r);q.c*=1-(smoothstep(.34,.5,abs(f))*.55*k)-l*.5;q.r=.94;q.n=bump(n0,W,(sqrt(max(0.,.25-f*f))*.22*k)*step(abs(n0.y),.8)+b.r*.05-l*.05);let d=dust(i,n0,4.);q.c=mix(q.c,reg(W.xz),d*.6);}
 case 122:{ // 金色の断熱膜: しわと縫い目
  let l=max(line_(uv.x/1.5,.012),line_(uv.y/1.5,.012));let k=1-smoothstep(.05,.4,fx);let c1=nz(uv*.21+b.rg*.12);let c2=nz(uv*.83);q.c=vec3f(.86,.56,.20)*(.55+.7*c1.g);q.me=.72;q.r=.30+.15*c2.r;q.n=bump(n0,W,(abs(c1.r-.5)*1.3+abs(c2.g-.5)*.35)*k-l*.05);q.c*=1-l*.5;let d=dust(i,n0,3.);q.c=mix(q.c,reg(W.xz),d*.7);q.me*=1-d;q.r=mix(q.r,.95,d*.7);}
 case 123:{ // 太陽電池: 細かい升目と銀の線
  let C=vec2f(1.0,1.0);let k=floor(uv/C);let h=h21(k);let l=max(line_(uv.x/C.x,.018),line_(uv.y/C.y,.018));let s=line_(uv.x/C.x*4.,.02)*.35;q.c=mix(vec3f(.010,.018,.052),vec3f(.018,.030,.085),h)*(.8+.4*b.g);q.c=mix(q.c,vec3f(.36,.37,.38),max(l,s));q.me=.55;q.r=mix(.16+.10*h,.45,l);q.n=normalize(n0+(vec3f(h,fract(h*7.),fract(h*31.))-.5)*.035);let d=smoothstep(.55,.72,a.r)*.35;q.c=mix(q.c,vec3f(.13),d);q.r=mix(q.r,.8,d);}
 case 124:{ // 灯りのついた窓: 枠・奥行きのある部屋・暗い部屋
  let bv=fract(i.t.y*13.73);/* 大きく置いた建物は窓を細かく割り、窓の実寸をそろえる */let uv=i.uv*select(select(1.,1.5,i.t.z>1.15),2.,i.t.z>1.65);let C=select(select(vec2f(1.7,1.9),vec2f(3.3,1.3),bv>.42),vec2f(.92,2.3),bv>.74);let k=floor(uv/C);let f=fract(uv/C);let h=h21(k+i.t.y*31.);let e=min(min(f.x,1-f.x)*C.x,min(f.y,1-f.y)*C.y);let fr=1-smoothstep(.16,.16+fx*1.2+.01,e);let V=normalize(W-F.cam.xyz);let t=normalize(vec3f(n0.z,0,-n0.x)+vec3f(1e-5,0,0));let vz=max(abs(dot(V,n0)),.2);let q2=f+vec2f(dot(V,t),V.y)/vz*vec2f(.45,.40);let back=smoothstep(-.4,.2,q2.y)*(1-smoothstep(.9,1.5,abs(q2.x-.5)*2.));let sil=step(.62,h21(floor(vec2f(q2.x*3.,1.)+k*3.)))*step(q2.y,.42);
  let bz=h21(floor(uv/vec2f(6.6,C.y*2.))+i.t.y*53.);let on=step(mix(.22,.86,step(.52,bz)),h);let kl=fract(h*17.3);q.c=select(select(vec3f(1.,.66,.34),vec3f(1.,.84,.62),kl>.5),vec3f(.74,.88,1.),kl>.84);let bl=fract(h*5.31);let bd=step(1-bl*.72,f.y)*step(.35,fract(h*3.7));q.em=(on*(.35+1.1*back)*(1-.75*sil)*(.45+.9*fract(h*9.)))*(1-fr)*mix(1.,.30+.25*step(.5,fract(uv.y*9.)),bd);q.c=mix(q.c,vec3f(.20,.20,.21),max(fr,1-on));if(on<.5){q.c=mix(vec3f(.012,.016,.022),vec3f(.20),fr);}q.r=mix(.10,.6,fr);q.n=bump(n0,W,fr*.08);}
 case 125:{q.c=vec3f(1.,.86,.66);q.em=7.;} // 灯り
 case 126:{ // 月の岩: 欠けた面と小さな穴、上の面に積もった砂
  if(i.t.w>.45&&i.t.w<.5){/* 斜面の岩の棚。i.lp×大きさ=実寸。層の濃淡、割れた面の色むら、くぼみの暗さ、上の面の砂 */let P=i.lp*i.t.z+i.t.y*97.;let t=triS(0,P,i.ln,.024);let u=triS(0,P,i.ln,.13);let v=triS(0,P,i.ln,.61);let nr=1-smoothstep(60.,220.,D);let g=lum(t.rgb)*.5+lum(u.rgb)*.5;let la=nz(vec2f(P.y*.031+P.x*.004,i.t.y*7.)).g;let lb=nz(vec2f(P.y*.13+P.z*.01,i.t.y*3.+.4)).r;let cav=sat(uv.x);
   q.c=mix(vec3f(.070,.0705,.073),vec3f(.215,.211,.204),sat(smoothstep(.10,.44,g)*.62+(la-.5)*.9+(lb-.5)*.5+.12))*(.70+.45*u.w)*mix(1.,.72+.5*v.w,nr);q.c*=mix(.46,1.,cav);q.r=.93;q.ao=mix(.30,1.,cav)*mix(.6,1.,sat(u.w*1.7));q.n=bump(n0,W,t.w*1.5+u.w*.55+v.w*.13*nr);let d=smoothstep(.58,.86,q.n.y+(b.g-.5)*.5)*mix(.35,1.,cav);q.c=mix(q.c,reg(W.xz)*1.03,d*.88);q.c*=i.t.x;break;}
  let s=select(select(5.,17.,i.t.w>.4),1.,i.t.w>.5);let P=i.lp*s+i.t.y*31.;let t=triS(0,P,i.ln,.16);let u=triS(0,P,i.ln,.55);let g=lum(t.rgb)*.6+lum(u.rgb)*.4;q.c=mix(vec3f(.125,.121,.117),vec3f(.300,.280,.250),smoothstep(.12,.42,g))*(.62+.55*u.w);q.r=.92;q.ao=mix(.45,1.,sat(t.w*1.6));q.n=bump(n0,W,(t.w*.5+u.w*.16)*.9);let d=smoothstep(.45,.80,q.n.y)*step(.1,i.t.w);q.c=mix(q.c,reg(W.xz)*1.05,d*.75);q.c*=i.t.x;}
 case 127:{ // 車の通る道: 車ごとに少しずつ違う所を走った轍。重なり、途切れる。uv=(進み,横)
  let v=uv.y;let k=1-smoothstep(.03,.25,fx);var rut=0.;var tk=0.;var bm=0.;
  for(var j=0;j<6;j++){let o=f32(j);let c0=-6.6+o*2.6+(nz(vec2f(uv.x*.0043+o*.37,o*.219+.11)).r-.5)*9.+(nz(vec2f(uv.x*.019+o*.71,o*.533)).g-.5)*2.2;let on=smoothstep(.40,.54,nz(vec2f(uv.x*.0027+o*.43,o*.377+.3)).b);let d=abs(abs(v-c0)-1.3);let r=smoothstep(.44,.24,d+(b.r-.5)*.2)*on;rut=max(rut,r);tk=max(tk,r*k*smoothstep(.22,.5,abs(fract(uv.x/.42+o*.31+abs(v-c0)*.3)-.5)));bm=max(bm,smoothstep(.85,.46,d)*on*(1-r));}
  let ed=smoothstep(9.6,6.2,abs(v)+(a.r-.5)*7.);var c=reg(W.xz)*mix(1.,.80,ed);c*=1-.20*rut-.18*tk;c*=.80+.40*b.g;c*=1+.14*bm;q.c=c;q.r=.95;q.n=bump(n0,W,-rut*.13-tk*.06+bm*.10+b.r*.07+a.r*.10);}
 case 9:{ // 橙の塗装: 擦れて地金、砂をかぶる
  let w=worn(uv,W,n0);let l=max(line_(uv.x/3.,.006),line_(uv.y/3.,.006));q.c=vec3f(.50,.185,.040)*(.75+.4*b.g);q.c=mix(q.c,vec3f(.16,.155,.15),smoothstep(.60,.72,a.g*.6+b.r*.4)*.8);q.c*=1-.25*w.z-l*.5;q.r=.55;q.me=.1;q.n=bump(n0,W,-l*.02);let d=dust(i,n0,5.);q.c=mix(q.c,reg(W.xz),d*.6);q.r=mix(q.r,.95,d);}
 case 10:{ // 発着場の床: 焼いた砂の板・円の印・噴射の焦げ
  let r=length(i.lp.xz);let an=atan2(i.lp.z,i.lp.x);let l=max(line_(i.lp.x/5.,.006),line_(i.lp.z/5.,.006));q.c=vec3f(.185,.178,.168)*(.75+.5*nz(i.lp.xz*.05).g)*(.88+.2*h21(floor(i.lp.xz/5.)));q.c*=1-l*.55;let ring=smoothstep(.5,.35,abs(r-20.))+smoothstep(.4,.25,abs(r-11.))*step(.5,fract(an*1.9099));let cr=smoothstep(.45,.3,min(abs(i.lp.x),abs(i.lp.z)))*step(r,8.);let k=sat(ring+cr)*(.55+.45*smoothstep(.35,.55,b.r));q.c=mix(q.c,vec3f(.56,.53,.48),k*step(n0.y*-1.,-.5));q.c*=1-.72*smoothstep(13.,2.,r+(a.r-.5)*14.)*step(.5,n0.y);q.r=.9;q.n=bump(n0,W,-l*.03+b.r*.02);let d=smoothstep(.50,.66,nz(i.lp.xz*.021).g);q.c=mix(q.c,reg(W.xz),d*.5);}
 case 11:{ // 放熱板: 細い縦の溝
  let y=uv.x/.5;let k=1-smoothstep(.15,.5,fwidth(y));let f=abs(fract(y)-.5)*2.;q.c=vec3f(.66,.655,.64)*mix(.80,.55+.45*f,k)*(.9+.2*a.g);let l=line_(uv.y/4.,.008);q.c*=1-l*.5;q.r=.4;q.n=bump(n0,W,f*.06*k);let d=dust(i,n0,3.);q.c=mix(q.c,reg(W.xz),d*.6);}
 case 12:{ // 温室の硝子: 骨の間に、灯りと畑の緑が見える
  let C=vec2f(3.,3.);let f=fract(uv/C);let l=max(line_(uv.x/C.x,.03),line_(uv.y/C.y,.03));let V=normalize(W-F.cam.xyz);let pp=i.lp+V*8.;let g=nz(pp.xz*.11+pp.y*.05);let rows=pl(pp.x/2.6,.55);q.c=mix(vec3f(.05,.12,.03),vec3f(.20,.26,.07),g.g)*mix(.25,1.,rows*smoothstep(.36,.55,g.r));q.em=1.5*(1-l)*(.55+.9*smoothstep(14.,2.,pp.y));q.c=mix(q.c,vec3f(.58,.57,.55),l);q.em*=1-l;q.r=mix(.07,.5,l);q.n=normalize(bump(n0,W,l*.12)+(h33(vec3f(floor(uv/C),1.))-.5)*.05);}
 case 13:{ // 黒い内側・奥の闇
  q.c=vec3f(.012,.012,.013);q.r=.9;}
 case 14:{ // 機械の鋼: 角の擦れと油じみ
  let w=worn(uv,W,n0);let l=max(line_(uv.x/2.,.006),line_(uv.y/2.,.006));q.c=vec3f(.24,.24,.245)*(.7+.5*b.g);q.c=mix(q.c,vec3f(.42,.41,.40),w.x*.5);q.c*=1-.35*w.z-.5*l;q.me=.55;q.r=.42+.2*a.g;q.n=bump(n0,W,-l*.02);let d=dust(i,n0,3.5);q.c=mix(q.c,reg(W.xz),d*.6);q.me*=1-d;q.r=mix(q.r,.95,d);}
 case 15:{ // 寄せた砂の山(建物の裾)
  let t=triS(1,W,n0,.16);q.c=reg(W.xz)*(.72+.35*b.g+lum(t.rgb)*.5);q.r=.95;q.n=bump(n0,W,t.w*.22+b.r*.25);}
 case 16:{ // 砲の線輪: 溜めるほど赤熱する(明るさは置く時に渡す)
  let k=1-smoothstep(.10,.5,fwidth(uv.y/.62));let w=abs(fract(uv.y/.62)-.5)*2.;q.c=vec3f(1.,.40,.11);q.em=9.*mix(.7,.35+.75*w,k);q.n=n0;}
 case 17:{q.c=vec3f(1.,.075,.10);q.em=8.*(.7+.3*sin(F.cam.w*5.+i.t.y*40.));} // 敵の目
 case 18:{ // 敵の装甲: 暗い灰色の重ね板。角は擦れて明るく、溝は深い
  let P=vec2f(1.9,1.3);let k=floor(uv/P+vec2f(floor(uv.y/P.y)*.37,0.));let h=h21(k+3.);let l=max(line_(uv.x/P.x+floor(uv.y/P.y)*.37,.012),line_(uv.y/P.y,.016));let w=worn(uv*1.6,W,n0);q.c=mix(vec3f(.115,.118,.128),vec3f(.205,.207,.215),h*.8)*(.78+.44*b.g);q.c=mix(q.c,vec3f(.40,.033,.030),step(.90,h));q.c=mix(q.c,vec3f(.46,.45,.44),w.x*.55);q.c*=1-.62*l-.22*w.z;q.me=.35;q.r=.40+.22*b.r;q.n=bump(n0,W,-l*.05+h*.0);}
 case 19:{ // 砲身の鋼: 焼けの色むらと、削った細い筋
  let k=1-smoothstep(.12,.5,fwidth(uv.y/.30));let w=abs(fract(uv.y/.30)-.5)*2.;let w2=worn(uv*.5,W,n0);q.c=mix(vec3f(.155,.158,.170),vec3f(.245,.215,.190),smoothstep(.42,.62,a.r))*(.72+.5*b.g)*mix(1.,.80+.3*w,k);let l=max(line_(uv.x/4.7,.005),line_(uv.y/6.2,.006));q.c*=1-.55*l-.3*w2.z;q.me=.70;q.r=.34+.22*a.g;q.n=bump(n0,W,w*.012*k-l*.05);}
 default:{q.c=vec3f(1,0,1);}}
 q.c*=select(i.t.x,1.,m==126);return q;}
`;
const VSB=/*wgsl*/`@vertex fn vsb(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->VO{var o:VO;let M=I[k];let h=vec4f(p,1);let w=vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));let r=w-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=w;o.n=normalize(vec3f(dot(M.a.xyz,n.xyz),dot(M.b.xyz,n.xyz),dot(M.c.xyz,n.xyz)));o.m=round(n.w*127.);o.uv=uv;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(w-F.pcam.xyz,1);o.t=M.g;o.lp=p;o.ln=n.xyz;return o;}
`;
const SKYF=/*wgsl*/`
const EV=${v3(EARTH)};
// 星: 画面の1画素ほどの点。瞬かない
fn stars(d:vec3f,pa:f32)->vec3f{let a=abs(d);var u:vec2f;var f=0.;if(a.x>a.y&&a.x>a.z){u=d.yz/d.x;f=select(1.,2.,d.x<0.);}else if(a.y>a.z){u=d.xz/d.y;f=select(3.,4.,d.y<0.);}else{u=d.xy/d.z;f=select(5.,6.,d.z<0.);}
 var c=vec3f(0);let mw=exp(-pow(dot(d,normalize(vec3f(-.30,.66,.69)))*3.0,2.));let K=vec3f(38.,95.,210.);
 for(var l=0;l<3;l++){let k=K[l];let q=floor(u*k);let h=h33(vec3f(q+f*61.,f32(l)*9.+f));if(h.z>.40+.40*mw*f32(l)){continue;}let o=(q+.12+.76*h.xy)/k;let e=length(u-o)/pa;let g=fract(h.z*771.3);let b=select(.10+.5*g*g*g*g,.35+2.6*pow(g,7.),l==0)*select(1.,.62,l==2);c+=mix(vec3f(1.,.86,.70),vec3f(.78,.88,1.),fract(h.z*93.))*b*exp(-e*e*select(1.7,1.1,b>1.2));}
 // 天の川: 中心は暖かく、縁は青い。暗い塵の筋が真ん中を割る
 let n=textureSampleLevel(tVol,sR,d*.9,0.);let n2=textureSampleLevel(tVol,sR,d*3.1+.3,0.);let n3=textureSampleLevel(tVol,sR,d*8.3+.7,0.);let w=dot(d,normalize(vec3f(-.30,.66,.69)));let cl=n.r*.5+n2.g*.32+n3.r*.18;let core=exp(-w*w*46.);let du=smoothstep(.40,.60,cl+.10*core)*core;let glow=mw*smoothstep(.26,.72,cl);
 c=c*(1-.6*du)+(vec3f(.011,.014,.021)*glow+vec3f(.040,.033,.027)*core*(.35+.9*glow))*(1-.86*du);return c;}
fn vn(p:vec3f)->f32{let i=floor(p);let f=fract(p);let u=f*f*f*(f*(f*6.-15.)+10.);var o=0.;for(var k=0;k<8;k++){let e=vec3f(f32(k&1),f32((k>>1)&1),f32(k>>2));let h=h33(i+e+7.)*2.-1.;let w=mix(1.-u,u,e);o+=w.x*w.y*w.z*dot(h,f-e);}return o;}
fn fbe(p0:vec3f,n:i32)->f32{var p=p0;var a=.5;var o=0.;for(var i=0;i<n;i++){o+=a*vn(p);p=vec3f(p.y*1.62+p.z*1.23,p.x*-1.62+p.z*1.05+3.7,p.x*-1.23-p.y*1.05+1.9)*.98;a*=.5;}return o;}
fn earthC(dir:vec3f)->vec4f{let m=dot(dir,EV);let R=${ER.toFixed(3)};let a=acos(clamp(m,-1.,1.));let x=a/R;if(x>1.3){return vec4f(0);}let t=(dir-EV*m)/max(sin(a),1e-5);let S=F.sun.xyz;
 let hz=exp(-max(0.,x-1.)*26.);let dl=smoothstep(-.30,.45,dot(t,S));if(x>=1.){return vec4f(vec3f(.16,.42,1.)*hz*dl*1.15,0.);}
 let z=sqrt(max(0.,1-x*x));let n=normalize(t*x-EV*z);let L=dot(n,S);
 // 傾いた軸のまわりにゆっくり回す
 let w=F.cam.w*.004+2.1+F.cam.x*.00016;/* 進むほど回り、区間ごとに違う大陸と雲が見える */let ax=normalize(vec3f(.22,.90,.36));let e1=normalize(cross(ax,vec3f(0,0,1)));let e2=cross(ax,e1);let q0=vec3f(dot(n,e1),dot(n,ax),dot(n,e2));let q=vec3f(q0.x*cos(w)-q0.z*sin(w),q0.y,q0.x*sin(w)+q0.z*cos(w));
 let la=fbe(q*1.55+vec3f(2.3,.4,1.1),3)*1.0+fbe(q*6.3+4.,4)*.30;let land=smoothstep(.030,.048,la);let v2=vn(q*3.1+9.);let v3_=vn(q*11.);
 let dry=smoothstep(.34,.08,abs(abs(q.y)-.36))*smoothstep(-.15,.20,v2);var s=mix(vec3f(.006,.030,.105),vec3f(.014,.095,.185),smoothstep(-.07,.030,la));s=mix(s,mix(vec3f(.030,.066,.024),vec3f(.33,.215,.105),dry)*(1.+.7*v3_),land);s=mix(s,vec3f(.80,.84,.88),smoothstep(.87,.93,abs(q.y)+v2*.10+v3_*.05));
 // 雲: 低気圧の渦で巻き取り、緯度の帯へ流す
 var sw=q;{let C3=array<vec4f,5>(vec4f(.52,.55,-.65,.34),vec4f(-.62,-.50,-.60,.30),vec4f(.10,-.58,-.81,.26),vec4f(-.35,.60,.72,.32),vec4f(.86,-.42,.28,.28));for(var k=0;k<5;k++){let cc=normalize(C3[k].xyz);let e=length(sw-cc)/C3[k].w;if(e<2.4){let an=sign(cc.y)*4.2*exp(-e*e*1.6);sw=sw*cos(an)+cross(cc,sw)*sin(an)+cc*dot(cc,sw)*(1-cos(an));}}}
 let wv=vec3f(vn(sw*2.6+1.),vn(sw*2.6+17.)*.35,vn(sw*2.6+31.));let cq=(sw+wv*.30)*vec3f(1.,1.75,1.);let c1=fbe(cq*2.0+w*.05+11.,3);let c2=fbe(cq*8.5+5.,4);let band=.06*cos(abs(q.y)*8.6-.3)-.05*smoothstep(.30,.10,abs(abs(q.y)-.33));let cv=c1*.95+c2*.52+band;let cl=smoothstep(-.02,.20,cv);
 let sh=smoothstep(-.06,.30,L);var c=s*(1-cl*.6);let H=normalize(S-dir);c+=vec3f(1.,.90,.74)*(pow(sat(dot(n,H)),420.)*.30+pow(sat(dot(n,H)),60.)*.035)*(1-land)*(1-cl);c=mix(c,vec3f(.80,.82,.85)*(.70+.9*sat(cv)+.35*c2),cl*.96);
 c*=mix(vec3f(1.,.55,.32),vec3f(1.,.99,.97),smoothstep(.0,.20,L))*(sat(L)*.94+.06)*sh*4.3;let rim=pow(1-z,2.8);c=mix(c,vec3f(.18,.46,1.)*(sat(L*1.4+.12))*2.4,sat(rim*.80));
 c+=vec3f(1.,.60,.26)*land*(1-cl)*smoothstep(.02,-.18,L)*smoothstep(.10,.32,vn(q*23.)+v2*.4)*.22;return vec4f(c,smoothstep(1.,1.-.010,x));}
fn skyCol(dir:vec3f,uv:vec2f)->vec3f{let pa=length(viewRay(uv+vec2f(0,1/F.res.y))-dir);var c=vec3f(.0010,.0012,.0018)+stars(dir,pa);let e=earthC(dir);c=c*(1-e.a)*(1-sat(lum(e.rgb)*2.))+e.rgb;
 let mu=dot(dir,F.sun.xyz);c+=F.sunc.rgb*900.*smoothstep(.99994,.99997,mu);c+=F.sunc.rgb*(.05*pow(sat(mu),2600.)+.006*pow(sat(mu),160.));return c;}
`;
// 映り込みと周りの明かりのための空: 上は黒と地球、下は日の当たった砂
const CUBE=/*wgsl*/`@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);var c=vec3f(.0015,.0018,.0028);
 let E=${v3(EARTH)};let a=acos(clamp(dot(d,E),-1.,1.));c+=vec3f(.35,.75,1.5)*smoothstep(${(ER*1.05).toFixed(3)},${(ER*.95).toFixed(3)},a)*.8;let g=textureSampleLevel(tN,s,d.xz/max(-d.y,.06)*.05,0.).r;c=mix(c,vec3f(.115,.113,.110)*(.55+.9*g),smoothstep(.01,-.05,d.y));textureStore(o,i.xy,f,vec4f(c,1));}`;
const LIT=/*wgsl*/`
// 影の中の明かり: 日なたの砂からの照り返し(周りが日陰なら消える)と、地球の青い光
fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{let sk=skyVis(p+n*7.);let g=farSh(p+vec3f(0,16,0));let back=.62-.38*n.y;
 return df*ao*(F.sunc.rgb*vec3f(.0150,.0146,.0140)*back*(.12+.88*g)*(.55+.45*sk)+vec3f(.118,.178,.290)*(.30+.70*sat(dot(n,EV)*.8+.35))*(.35+.65*sk));}
`;
// 名前ごとの差し替え。C=航路(採掘場の範囲を地面の式へ渡す)
export function shader(n,c,{swap,rep,has},C){
 if(has(c,'cloudSh'))c=swap(c,'cloudSh','fn cloudSh(p:vec3f)->f32{return 1.;}');if(has(c,'aerial'))c=swap(c,'aerial','fn aerial(col:vec3f,rp:vec3f)->vec3f{return col;}');if(has(c,'fog'))c=swap(c,'fog','fn fog(uv:vec2f,zv:f32)->vec4f{return vec4f(0.,0.,0.,1.);}');if(has(c,'cave'))c=swap(c,'cave','fn cave(p:vec3f)->f32{return 0.;}');
 if(n==='SHADOW')c=rep(c,'let M=I[k];','let M=I[k];if(M.g.w<-.5&&abs(M.g.y-.31)<.001){return vec4f(3.,3.,3.,1.);}');
 // 空気がないので、火花も砂も減速せず、低い重力の弧を描く
 if(n==='PSIM')c=rep(c,'let n=textureSampleLevel(tVol','if(ty==0||ty==20){dr=0.;gr=-9.;tb=0.;}let n=textureSampleLevel(tVol');
 // 減速しない火花は目の前まで届くので、近い物ほど薄くする
 if(n==='PDRAW')c=rep(c,'o.c.a*=select(fade,1.,ty==0||ty==8||ty==20);','o.c.a*=select(fade,select(1.,smoothstep(10.,48.,D),ty==0||ty==20),ty==0||ty==8||ty==20);');
 if(n==='BAKE_SKY')c=swap(c,'main',CUBE);
 if(n==='TERRAIN'){const m=C.main,X=s=>at(m,s).x;c=swap(c,'fs',TER.replaceAll('MX0',X(3400).toFixed(1)).replaceAll('MX1',X(7500).toFixed(1)))}
 if(n==='PROPS'){c=rep(c,'@fragment fn fs(i:VO)->GO{',MAT+VSB+'@fragment fn fs(i:VO)->GO{');c=rep(c,'else if(m>=80){let q=mat2(m,i,n);','else if(m>=120||(m>=9&&m<=19)){let q=mm(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;id=select(.2,.75,m==124||m==12);}\n else if(m>=80){let q=mat2(m,i,n);')}
 if(n==='LIGHT'){c=swap(c,'skyCol',SKYF);c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(0.);}');c=swap(c,'stageLit',LIT);c=rep(c,'if(em>.05&&!cre){','let mix_=gm.a>.66&&gm.a<.9;if(em>.05&&!cre&&!mix_){');c=rep(c,'c+=stageLit(p,rp,n,v,df,f0,r,ao);','c+=stageLit(p,rp,n,v,df,f0,r,ao);if(mix_){c+=al*em;}')}
 // 真空なので、にじむのは本当に光っている物だけ。白い砂は白くにじませず、色づけも灰色のまま
 if(n==='FINAL'){c=rep(c,'c=mix(c,b,.055)+b*.030;','let bk=smoothstep(.9,3.2,lum(b)*E[0]);c=mix(c,b,.012+.043*bk)+b*.034*bk;');c=rep(c,'vec3f(1.035,1.,.985)','vec3f(1.004,1.,1.004)');c=rep(c,'mix(vec3f(.90,.98,1.09),vec3f(1.05,1.0,.94),smoothstep(.08,.62,l))','mix(vec3f(.93,.985,1.06),vec3f(1.022,1.0,.970),smoothstep(.06,.55,l))')}
 return c}
