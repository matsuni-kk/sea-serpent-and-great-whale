// 点火・噴射・爆発の専用の描画。共通の小さな関数は wgsl_surge_lib.js
import{COMMON}from'./wgsl_common.js';import{VS_FULL}from'./gfx.js';import{FOGAP}from'./wgsl_light.js';import{SMASK}from'./wgsl_surge_lib.js';import{JET_NOZZLE}from'./jetrig.js';
const CUBE='array<u32,36>(0,3,1,0,2,3,4,7,6,4,5,7,0,5,4,0,1,5,2,7,3,2,6,7,0,6,2,0,4,6,1,7,5,1,3,7)';
// ---- 噴射。段階ごとに長さ・太さ・衝撃波の模様・芯・筋が変わる ----
const NOZ=`
const NZ=vec3f(${JET_NOZZLE.x.toFixed(3)},${JET_NOZZLE.y.toFixed(3)},${JET_NOZZLE.z.toFixed(3)});const NP=6.36; // 出口の位置と、首振りの軸の位置
fn exax()->vec3f{let a=vec3f(F.sg[7].z,F.sg[9].z,F.sg[11].z);return select(F.jetf.xyz,-normalize(a+vec3f(0,0,1e-9)),dot(a,a)>.5);}`; // 噴射の向き(前向き)。噴射口の首振りに従う
export const PLUME=COMMON+NOZ+/*wgsl*/`
@group(1)@binding(0)var tD:texture_depth_2d;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)@interpolate(flat)o:vec3f,@location(2)@interpolate(flat)b:vec4f};
@vertex fn vs(@builtin(vertex_index)v:u32,@builtin(instance_index)n:u32)->VO{let c=${CUBE}[v];let x=vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u));let f0=F.jetf.xyz;let u0=F.jetu.xyz;let sd=select(-1.,1.,n==1u);let f=exax();let r=normalize(cross(f,u0));let u=cross(r,f);let o=F.jet.xyz-F.cam.xyz+cross(f0,u0)*NZ.x*sd+u0*NZ.y-f0*NP-f*(NZ.z-NP);let fl=F.sg[2].w;let pl=1-.86*F.sg[3].w;let L_=F.sg[1].x*(1+.55*fl)*pl;let w=o+(r*(x.x*2-1)+u*(x.y*2-1))*F.sg[1].y*(3.4+2.2*fl)-f*(x.z*L_-.35);return VO(F.vp*vec4f(w,1),w,o,vec4f(L_,fl,sd,pl));}
@fragment fn fs(i:VO)->@location(0)vec4f{let f=exax();let r=normalize(cross(f,F.jetu.xyz));let u=cross(r,f);let dir=normalize(i.w);let L_=i.b.x;let fl=i.b.y;let W=F.sg[1].y*(1+.75*fl);let cell=F.sg[1].z;let core=F.sg[1].w;let tur=F.sg[2].x;let sw=F.sg[2].y;let dm=F.sg[2].z;let col=pow(F.sg[0].rgb,vec3f(1.45))*1.12;let T=F.cam.w;
 let d=textureLoad(tD,vec2i(i.p.xy),0);let zs=select(1e9,F.fx2.x/max(d,1e-9),d>0.)/max(dot(dir,F.cf.xyz),.1);
 // 軸を含む円柱と視線の交わる区間だけを積分する
 let da=dot(dir,f);let oa=dot(-i.o,f);let dp=dir-f*da;let op=-i.o-f*oa;let RM=W*(2.6+.8*fl);let A=max(dot(dp,dp),1e-6);let Bq=dot(op,dp);let C=dot(op,op)-RM*RM;let D=Bq*Bq-A*C;if(D<=0.){discard;}let sq=sqrt(D);var t0=(-Bq-sq)/A;var t1=(-Bq+sq)/A;let ia=select(1/da,1e6,abs(da)<1e-6);let za=(.3-oa)*ia;let zb=(-L_-oa)*ia;t0=max(max(t0,min(za,zb)),.1);t1=min(min(t1,max(za,zb)),zs);if(t1<=t0){discard;}
 let N=28;let dt=(t1-t0)/f32(N);var c=vec3f(0);let j=ign(i.p.xy);let mc=max(col.r,max(col.g,col.b));let hue=col/max(mc,1e-4);let deep=pow(hue,vec3f(1.55))*mc;let hot=mix(hue,vec3f(1.),.62)*mc;let axis=.34+.66*sqrt(max(1-da*da,0.));
 for(var k=0;k<N;k++){let p=dir*(t0+(f32(k)+j)*dt)-i.o;let z=-dot(p,f);let q=p+f*z;let R=length(q);let x=sat(z/L_);let qx=dot(q,r);let qy=dot(q,u);
  let n=textureSampleLevel(tVol,sR,vec3f(qx*.34+i.b.z*.3,qy*.34,z*.026-T*4.4),0.);let n2=textureSampleLevel(tVol,sR,vec3f(qx*.95,qy*.95+i.b.z*.2,z*.060-T*8.5),0.);let nn=(n.r-.5)*1.25+(n2.g-.5)*.85;
  // 外の炎: 根元は噴射口いっぱい、先は細い筋に裂けて消える。明るさは細かい流れの筋でむらになる
  let rr=W*(1.04+.34*x)*(1-.55*x*x);let e=R/rr+nn*tur*(.16+1.25*x);let tear=smoothstep(1.02,.50,x*1.06+(n.g-.52)*1.5*x);let sh=smoothstep(1.22,.30,e)*tear;let st=.35+1.5*smoothstep(.36,.74,n2.r*.6+n.b*.4);
  c+=dt*mix(deep,hue*mc,sat(1-e*1.1)*(1-x)*.8)*sh*st*(1.10-.40*x)*(1.05+core*.34);
  // 中の炎: 噴射口から先へ細くなる、白い針
  let zi=z/(L_*.50);if(zi<1.){let ri=W*.60*pow(1-zi,1.05);let ie=R/max(ri,.001)+(n2.r-.5)*.34*(.3+zi);let inn=smoothstep(1.06,.52,ie);c+=dt*mix(hue*mc,vec3f(mc),.80*pow(1-zi,1.6))*inn*(1.9+core*1.8)*(1-.35*zi);}
  // 衝撃波の円盤は噴射口に近い3つだけ。離れるほど間が詰まり、弱くなる
  let ph=z/cell*(1+.09*z/cell);let id=floor(ph+.5);if(id>.5&&id<3.5){let dz=(ph-id)*cell/(W*.60);let w=W*(.34-.06*id);c+=dt*mix(hot,vec3f(mc),.7)*exp(-dz*dz-R*R/(w*w))*exp(-(id-1.)*.75)*dm*core*1.15;}
  // らせんの筋と放電
  if(sw>0.){let a=atan2(qy,qx)*i.b.z;let h1=pow(.5+.5*cos(a*2.-z*1.25+T*58.),14.);let rg=exp(-pow((R-rr*.98)/(.075+.05*x),2.));c+=dt*hot*h1*rg*tear*(1-x)*sw*5.;let ri=1-abs(n.r*2.-1.);let el=pow(ri,26.)*step(.55,n2.r)*exp(-pow((R-rr*1.25)/(.42*W),2.));c+=dt*hot*el*(1-x)*max(sw-.7,0.)*30.;}
  // 噴射口の白い芯
  c+=dt*mix(hot,vec3f(mc),.85)*exp(-R*R/(W*W*.24))*exp(-z*1.5/W)*(1.5+core*1.3)*(1+fl*.8);}
 return vec4f(c*axis*F.fx2.y*(1+fl*.5)*mix(.25,1.,sat(i.b.w)),0);}`;
// ---- 立体の煙: 爆発・水蒸気・水しぶき。半分の解像度で積分し、手前の物の輪郭に合わせて戻す ----
export const VOL=COMMON+/*wgsl*/`
struct Vo{c:vec4f,k:vec4f,a:vec4f,d:vec4f}; // c=中心,半径 k=種類,経過,寿命,乱数 a=(熱の長さ,濃さ,上昇,渦) d=煙の色または向き,強さ
@group(1)@binding(0)var<storage,read> V:array<Vo>;@group(1)@binding(1)var tD:texture_depth_2d;@group(1)@binding(2)var tFog:texture_3d<f32>;
${FOGAP}
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)@interpolate(flat)id:u32,@location(2)@interpolate(flat)l0:vec4f,@location(3)@interpolate(flat)l1:vec4f,@location(4)@interpolate(flat)l2:vec4f,@location(5)@interpolate(flat)l3:vec4f,@location(6)@interpolate(flat)l4:vec4f,@location(7)@interpolate(flat)l5:vec4f,@location(8)@interpolate(flat)l6:vec4f,@location(9)@interpolate(flat)m:vec4f};
fn grow(v:Vo)->f32{return (1-exp(-v.k.y/(.045+v.c.w*.0026)))*(.86+.34*sqrt(v.k.y/v.k.z));}
fn lobe(v:Vo,i:f32,e:f32)->vec4f{let h=h33(vec3f(v.k.w*91.7+i*13.1,i*7.7+3.,v.k.w*37.+i));let g=h33(vec3f(i*3.3+v.k.w*53.,v.k.w*17.+i*9.1,5.));let R=v.c.w;let an=i*2.39996+v.k.w*6.283;var d=normalize(vec3f(cos(an),.15+h.y*.95-.35*step(5.,i),sin(an))+(h-.5)*.6);let up=smoothstep(0.,1.6+R*.02,v.k.y);let fin=step(4.5,i);return vec4f(d*R*e*mix(.34+.24*g.x,.70+.25*g.x,fin)+vec3f(0,1,0)*up*R*v.a.z*(.25+.75*g.y),R*e*mix(.40+.17*g.z,.20+.10*g.z,fin)*(1+.18*up));}
@vertex fn vs(@builtin(vertex_index)vi:u32,@builtin(instance_index)ii:u32)->VO{let q=${CUBE}[vi];let x=vec3f(f32(q&1u),f32((q>>1u)&1u),f32(q>>2u))*2-1;let v=V[ii];var o:VO;o.id=ii;let k=i32(v.k.x);var h=vec3f(v.c.w);var c=v.c.xyz;let e=grow(v);
 if(k==0){let R=v.c.w;h=vec3f(R*e*1.22,R*(e*1.12+v.a.z*.62),R*e*1.22);c.y+=R*v.a.z*.55;o.l0=lobe(v,0.,e);o.l1=lobe(v,1.,e);o.l2=lobe(v,2.,e);o.l3=lobe(v,3.,e);o.l4=lobe(v,4.,e);o.l5=lobe(v,5.,e);o.l6=lobe(v,6.,e);}
 var w=c+x*h-F.cam.xyz;if(k==3){let f=vec3f(v.d.x,0,v.d.z);let s=vec3f(-f.z,0,f.x);w=v.c.xyz-f*(x.z*.5+.5)*v.c.w+s*x.x*(10.+v.c.w*.34)+vec3f(0,(x.y*.5+.5)*(7.+v.d.w*11.),0)-F.cam.xyz;}
 o.w=w;o.p=F.vp*vec4f(w,1);o.m=vec4f(e,0,0,0);return o;}
fn smin(a:f32,b:f32,k:f32)->f32{let h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
fn sdL(p:vec3f,i:VO,R:f32)->f32{let k=R*.20;var s=length(p-i.l0.xyz)-i.l0.w;s=smin(s,length(p-i.l1.xyz)-i.l1.w,k);s=smin(s,length(p-i.l2.xyz)-i.l2.w,k);s=smin(s,length(p-i.l3.xyz)-i.l3.w,k);s=smin(s,length(p-i.l4.xyz)-i.l4.w,k);s=smin(s,length(p-i.l5.xyz)-i.l5.w,k);return smin(s,length(p-i.l6.xyz)-i.l6.w,k);}
fn box(o:vec3f,d:vec3f,lo:vec3f,hi:vec3f)->vec2f{let i=1/d;let a=(lo-o)*i;let b=(hi-o)*i;let n=min(a,b);let f=max(a,b);return vec2f(max(max(n.x,n.y),n.z),min(min(f.x,f.y),f.z));}
fn bb(T:f32)->vec3f{return vec3f(1.,.40*T+.035,.15*T*T*T+.004)*pow(T,2.6);}
@fragment fn fs(i:VO)->@location(0)vec4f{let v=V[i.id];let k=i32(v.k.x);let px=vec2i(i.p.xy)*2;let d=textureLoad(tD,clamp(px,vec2i(0),vec2i(F.res.xy)-1),0);let dir=normalize(i.w);let cz=max(dot(dir,F.cf.xyz),.1);let ts=select(1e9,F.fx2.x/max(d,1e-9),d>0.)/cz;let jit=ign(i.p.xy);let ctr=v.c.xyz-F.cam.xyz;let sun=F.sun.xyz;let age=v.k.y;let lf=age/v.k.z;
 var C=vec3f(0);var T=1.;var ta=0.;var tw=0.;let pc=v.c.xyz;let irr=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*skyVis(pc+vec3f(0,8,0))*(1-cave(pc))+cave(pc)*.06;let SL=F.sunc.rgb*farSh(pc+vec3f(0,v.c.w*.4,0))*cloudSh(pc)*(1-cave(pc));let mu=dot(dir,sun);
 if(k==0){let R=v.c.w;let e=i.m.x;let h=vec3f(R*e*1.22,R*(e*1.12+v.a.z*.62),R*e*1.22);let oc=-(ctr+vec3f(0,R*v.a.z*.55,0));let b=box(oc,dir,-h,h);let t0=max(b.x,.2);let t1=min(b.y,ts);if(t1<=t0){discard;}
  let S=clamp(i32((t1-t0)/R*13.),8,25);let dt=(t1-t0)/f32(S);let Re=R*e;let th=v.a.x;let hq=age/th;let sg=8.5/Re*v.a.y;let late=smoothstep(.45,1.,lf);let ph=.55+.9*pow(sat(mu*.5+.5),6.);
  // 機体が突き抜けた跡: 軸のまわりに煙を巻き、中心を抜く
  let ja=F.jetf.xyz;let jo=F.jet.xyz-pc;let wk=v.a.w;
  for(var n=0;n<S;n++){let t=t0+(f32(n)+jit)*dt;var p=dir*t-ctr;var hole=1.;if(wk>0.){let r=p-jo;let al=-dot(r,ja);if(al>-12.){let q=r+ja*al;let q2=length(q);let g=exp(-q2*q2/(100.+al*1.2))*wk*exp(-max(al,0.)/320.);let an=g*3.4*clamp(dot(q,cross(ja,F.jetu.xyz))/7.,-1.,1.);let c_=cos(an);let s_=sin(an);p+=(q*c_+cross(ja,q)*s_-q);hole=1-.92*sat(exp(-q2*q2/(24.+max(al,0.)*.35))*wk*1.3);}}
   let s=sdL(p,i,Re);if(s>Re*.34){continue;}
   let up=vec3f(0,age*.045,0);let a=textureSampleLevel(tVol,sR,p/Re*.34+v.k.w*7.-up,0.);let b2=textureSampleLevel(tVol,sR,p/Re*1.05+v.k.w*3.-up*2.2,0.);let bi=a.g*.66+b2.g*.42;
   if(-s/Re*3.1+(bi-.56)*2.9+.40-late*1.6<=0.){continue;}let b3=textureSampleLevel(tVol,sR,p*.021+v.k.w*5.-vec3f(0,age*.05,0),0.);let b4=textureSampleLevel(tVol,sR,(p+vec3f(.35,1.,.25)*Re*.17)/Re*.34+v.k.w*7.-up,0.);let bump=sat(.5+(a.g-b4.g)*2.6+(b2.g-.5)*.45);let sh=-s/Re;let hh=sh*3.1+(bi-.56)*2.9+(b3.g-.55)*.9-late*1.6;if(hh<=0.){continue;}let den=sat(hh*3.6)*hole*(1-smoothstep(.72,1.,lf))*smoothstep(1.,18.,t);if(den<=.003){continue;}
   // 影: 太陽へ3歩
   var od=0.;for(var m=1;m<=3;m++){let q=p+sun*Re*(.10*f32(m*m));let s2=sdL(q,i,Re);od+=sat(-s2/Re*3.2+.10)*(.10*f32(2*m-1));}let shd=exp(-od*7.)*.86+exp(-od*1.6)*.14;let pw=1-.62*exp(-hh*2.2);
   // 熱: 内側と、煤の割れ目が最後まで明るい
   let crust=(bi-.40)*2.5*(.28+.72*smoothstep(.0,.95,hq))+hq*.60;let Tm=sat(1.10+sh*.70-crust);let nr=smoothstep(4.,48.,t);let em=bb(Tm)*40.*(1-smoothstep(1.4,2.4,hq))*(.10+.90*nr);
   let core=p+vec3f(0,Re*.22,0);let inn=exp(-dot(core,core)/(Re*Re*.34))*exp(-hq*.85)*sat(1.45-bi);let al=mix(v.d.rgb,v.d.rgb*.42,sat(1.1-hq*.5));
   let c=al*(SL*shd*pw*ph*.40*(.45+1.1*bump)+(mix(vec3f(lum(irr)),irr,.45)*(.32+.55*sat(p.y/Re*.6+.5))+SL*vec3f(1.,.72,.50)*.035)*(.22+.78*sat(1.35-hh*.62))*(.30+2.4*bump*bump))*(.22+1.75*smoothstep(.34,.80,b2.g*.55+b3.g*.45))+vec3f(1.,.33,.08)*inn*3.6*(.35+.65*sat(.4-p.y/Re))*smoothstep(.70,.40,bi)*(.4+1.2*bump)+em;
   let x=exp(-den*sg*dt);C+=T*c*(1-x);ta+=t*T*(1-x);tw+=T*(1-x);T*=x;if(T<.015){break;}}}
 else if(k==1||k==2){ // 1=機体を包む水蒸気の円すい 2=点火の雲の輪
  let R=v.c.w;let ax=v.d.xyz;let b=box(-ctr,dir,vec3f(-R),vec3f(R));var t0=max(b.x,.2);var t1=min(b.y,ts);var S=18;if(k==2){let hz=R*.030+R*.080*sat(age*3.);let da=dot(dir,ax);let oa=dot(ctr,ax);let ia=1/select(da,1e-4,abs(da)<1e-4);let sa=(oa-hz*2.4)*ia;let sb=(oa+hz*2.4)*ia;t0=max(t0,min(sa,sb));t1=min(t1,max(sa,sb));S=10;}if(t1<=t0){discard;}let dt=(t1-t0)/f32(S);let uu=normalize(cross(ax,vec3f(.13,.97,.2)));let vv=cross(ax,uu);
  for(var n=0;n<S;n++){let t=t0+(f32(n)+jit)*dt;let p=dir*t-ctr;let z=dot(p,ax);let q=p-ax*z;let r=length(q);let an=atan2(dot(q,vv),dot(q,uu));var den=0.;let cs=vec2f(cos(an),sin(an));
   if(k==2){let RM=R*(.16+.66*(1-exp(-age*7.5)));let mr=R*(.030+.080*sat(age*3.));let w=length(vec2f(r-RM,z*.8));if(w>mr*2.6){continue;}let nz=textureSampleLevel(tVol,sR,vec3f(cs*.62,z/R*1.1+r/R*.8-age*.9)+v.k.w,0.);let nf=textureSampleLevel(tVol,sR,vec3f(cs*2.3,z/R*2.6+age*1.3)+v.k.w*3.,0.);den=sat((1-w/mr)*1.35+(nz.g-.60)*2.6+(nf.g-.55)*1.5)*pow(max(1-lf,0.),1.4)*smoothstep(5.,26.,t);}
   else{let zz=-z;let L_=R*.92;let y=sat(zz/L_+.10);let rc=R*(.20+.62*pow(y,.8));let nz=textureSampleLevel(tVol,sR,vec3f(cs*.75,zz*.045-F.cam.w*2.7),0.);let nz2=textureSampleLevel(tVol,sR,vec3f(cs*1.6,zz*.11-F.cam.w*5.),0.);let w=(r-rc)/(R*(.035+.10*y));den=exp(-w*w)*smoothstep(.16,.42,y)*pow(1-y,1.15)*smoothstep(.40,.74,nz.r*.65+nz2.g*.42)*step(-R*.1,zz);}
   if(den<.004){continue;}let c=vec3f(.86,.89,.92)*(SL*(.13+.20*pow(sat(mu),5.))+irr*.62)+F.sg[0].rgb*v.a.x*exp(-r/R*2.2);let x=exp(-den*v.d.w*v.a.y*dt/R*9.);C+=T*c*(1-x);ta+=t*T*(1-x);tw+=T*(1-x);T*=x;}}
 else{ // 3=水面すれすれの水しぶきの壁。機体の後ろへV字に開く
  let f=vec3f(v.d.x,0,v.d.z);let sd=vec3f(-f.z,0,f.x);let H=7.+v.d.w*11.;let W=10.+v.c.w*.34;let o=-ctr;let ol=vec3f(-dot(o,f),o.y,dot(o,sd));let dl=vec3f(-dot(dir,f),dir.y,dot(dir,sd));let b=box(ol,dl,vec3f(0,0,-W),vec3f(v.c.w,H,W));let t0=max(b.x,.2);let t1=min(b.y,ts);if(t1<=t0){discard;}let S=22;let dt=(t1-t0)/f32(S);let ws=dot(pc,f);
  for(var n=0;n<S;n++){let t=t0+(f32(n)+jit)*dt;let p=ol+dl*t;let al=p.x;let la=abs(p.z);let wx=vec3f((ws-al)*.085,p.y*.10-F.cam.w*.2,p.z*.12);let a_=al/v.c.w;let cen=3.4+al*.27;let lean=p.y*.22;let w=(la-cen-lean)/(.7+al*.040+p.y*.10);if(w*w>4.5){continue;}let nz=textureSampleLevel(tVol,sR,wx+vec3f(0,-F.cam.w*.35,0),0.);let hh=H*(.40+.60*smoothstep(10.,70.,al))*(1-.5*a_)*(.25+1.5*nz.r);if(p.y>hh*1.1){continue;}let nz2=textureSampleLevel(tVol,sR,wx*3.1-vec3f(0,F.cam.w*.8,0),0.);var den=exp(-w*w)*sat(1.10-p.y/hh)*sat(al*.16)*(1-a_*a_)*smoothstep(2.,11.,t);den*=smoothstep(.46,.76,nz.g*.45+nz2.g*.65+.12*(1-p.y/hh));if(den<.004){continue;}
   let c=vec3f(.80,.86,.88)*(SL*(.15+.26*pow(sat(mu),4.))+irr*.66)+F.sg[0].rgb*3.2*exp(-al*.05)*exp(-la*.16)*F.sg[5].w;let x=exp(-den*(.35+v.d.w*.5)*dt);C+=T*c*(1-x);ta+=t*T*(1-x);tw+=T*(1-x);T*=x;if(T<.02){break;}}}
 let A=1-T;if(A<.004){discard;}let tm=ta/max(tw,1e-4);let rp=dir*tm;let g=fog(vec2f(px)*F.res.zw,tm*cz);return vec4f((aerial(C/A,rp)*g.a+g.rgb)*A,A);}`;
export const VOLUP=COMMON+VS_FULL+/*wgsl*/`
@group(1)@binding(0)var tV:texture_2d<f32>;@group(1)@binding(1)var tD:texture_depth_2d;
@fragment fn fs(i:FO)->@location(0)vec4f{let R=vec2i(F.res.xy);let H=vec2i(textureDimensions(tV));let ip=vec2i(i.p.xy);let z=1/max(textureLoad(tD,ip,0),1e-7);let g=i.p.xy*.5-.5;let b=vec2i(floor(g));let f=g-floor(g);var c=vec4f(0);var w=0.;for(var k=0;k<4;k++){let o=vec2i(k&1,k>>1u);let q=clamp(b+o,vec2i(0),H-1);let zq=1/max(textureLoad(tD,min(q*2,R-1),0),1e-7);let bw=mix(1-f.x,f.x,f32(o.x))*mix(1-f.y,f.y,f32(o.y))+.02;let e=bw/(1+60.*abs(zq-z)/min(z,zq));c+=textureLoad(tV,q,0)*e;w+=e;}c/=w;if(c.a<.003&&lum(c.rgb)<.0005){discard;}return c;}`;
// ---- 焼け跡。奥行きから場所を戻して、岩や床の形どおりに貼る ----
export const SCORCH=COMMON+/*wgsl*/`
struct Dc{a:vec4f,b:vec4f,c:vec4f}; // a=始点,半径 b=終点,経過 c=種類,寿命,乱数,強さ  種類0=ビーム 1=爆発
@group(1)@binding(0)var<storage,read> S:array<Dc>;@group(1)@binding(1)var tD:texture_depth_2d;
struct VO{@builtin(position)p:vec4f,@location(0)@interpolate(flat)id:u32};
@vertex fn vs(@builtin(vertex_index)vi:u32,@builtin(instance_index)ii:u32)->VO{let q=${CUBE}[vi];let x=vec3f(f32(q&1u),f32((q>>1u)&1u),f32(q>>2u));let s=S[ii];let lo=min(s.a.xyz,s.b.xyz)-s.a.w;let hi=max(s.a.xyz,s.b.xyz)+s.a.w;return VO(F.vp*vec4f(mix(lo,hi,x)-F.cam.xyz,1),ii);}
@fragment fn fs(i:VO)->@location(0)vec4f{let s=S[i.id];let d=textureLoad(tD,vec2i(i.p.xy),0);if(d<=0.){discard;}let rp=relPos(i.p.xy*F.res.zw,d);let p=rp+F.cam.xyz;let e=s.b.xyz-s.a.xyz;let t=sat(dot(p-s.a.xyz,e)/max(dot(e,e),1e-4));let r=length(p-s.a.xyz-e*t)/s.a.w;if(r>1.){discard;}
 let n=textureSampleLevel(tVol,sR,p*.11+s.c.z,0.);let n2=textureSampleLevel(tVol,sR,p*.45,0.);let u=r+(n.g-.5)*.35+(n2.g-.5)*.22;let ag=s.b.w;let fd=(1-smoothstep(.6,1.,ag/s.c.y))*s.c.w;let blk=(1-smoothstep(.30,1.,u))*.86*fd;
 var em=vec3f(0);if(s.c.x<.5){let h=exp(-ag*1.5);let ln=exp(-pow(u/.17,2.));let rim=exp(-pow((u-.26-.08*h)/.07,2.));let T=(ln*h+rim*exp(-ag*.8)*.75)*(.55+.9*n2.r);em=vec3f(1.,.38*T+.04,.14*T*T)*pow(T,1.7)*38.;}else{let h=exp(-ag*1.1);let cr=smoothstep(.55,.80,n2.g*.6+n.g*.5)*(1-smoothstep(.2,.8,u));em=vec3f(1.,.26,.05)*cr*h*7.;}
 return vec4f(em*fd,blk);}`;
// ---- 点火のぼけ。半分の解像度で2回。1回目=放射状に流して色を分ける 2回目=隙間を埋めてピントを外す ----
const SB=COMMON+VS_FULL+/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;@group(1)@binding(1)var tD:texture_depth_2d;
${SMASK}`;
export const SURGE1=SB+/*wgsl*/`
@fragment fn fs(i:FO)->@location(0)vec4f{let s=F.sg[3];let c=F.sg[4].zw;let v=i.uv-c;let m=smask(i.uv);if(m<.002){return vec4f(textureSampleLevel(tC,sC,i.uv,0.).rgb,1);}let L_=s.x*(.13+.30*m);var o=vec3f(0);var w=vec3f(0);for(var k=0;k<11;k++){let t=(f32(k)+.5)/11.;let u=c+v*(1-L_*(t-.28));if(any(u<vec2f(.001))||any(u>vec2f(.999))){continue;}let j=1-jetPx(u);let ch=vec3f(exp(-pow((t-.22)*2.6,2.)),exp(-pow((t-.5)*2.6,2.)),exp(-pow((t-.78)*2.6,2.)));let g=mix(vec3f(1),ch*1.6,sat(s.z))*(j+.0005);o+=min(textureSampleLevel(tC,sC,u,0.).rgb,vec3f(90.))*g;w+=g;}return vec4f(o/max(w,vec3f(1e-4)),1);}`;
export const SURGE2=SB+/*wgsl*/`
@fragment fn fs(i:FO)->@location(0)vec4f{let s=F.sg[3];let c=F.sg[4].zw;let v=i.uv-c;let m=smask(i.uv);if(m<.002){return vec4f(textureSampleLevel(tC,sC,i.uv,0.).rgb,1);}let L_=s.x*(.13+.30*m)/11.;let a=vec2f(F.out.y/F.out.x,1.);let r=s.x*(.004+.013*m);var o=vec3f(0);var w=0.;for(var k=0;k<11;k++){let t=(f32(k)+.5)/11.;let an=f32(k)*2.39996;let u=clamp(i.uv-v*L_*(t-.5)+vec2f(cos(an),sin(an))*sqrt(t)*r*a,vec2f(.001),vec2f(.999));let x=textureSampleLevel(tC,sC,u,0.).rgb;let g=1/(1+lum(x)*.02);o+=x*g;w+=g;}return vec4f(o/w,1);}`;
