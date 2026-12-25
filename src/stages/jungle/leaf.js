// 密林の描画。葉のかたまり(インスタンス)・幹と太枝・渡る蔓・ボスの根。風は1つの式を全部で読む
import{COMMON,GB}from'../../wgsl_common.js';import{clumps,plant,lianas,Tube,IF,NT,NOM}from'./grow.js';import{bake}from'./bake.js';import{build}from'./fire.js';import{BURN,EMB}from'./fire.js';import{sub,len,add,norm,dist,qrot}from'../../math.js';import{RRAD,rootQ}from'./roots.js';import{Falls}from'./falls.js';
// ---- 共通: 風・燃え方
export const WIND=/*wgsl*/`
fn windD(p:vec3f)->vec3f{if(abs(F.cave[2].z)>.001){let q=p-F.cave[3].xyz;let l=max(length(q.xz),1.);return vec3f(-q.z,0.,q.x)/l*F.cave[2].z;}return F.cave[0].xyz;}
// 風の強さの波。風の向きへ流れていく
fn gust(p:vec3f,w:vec3f,t:f32)->f32{let q=(p.xz-w.xz*t*26.)*.0031;let a=textureSampleLevel(tNoise,sR,q,1.).r;let b=textureSampleLevel(tNoise,sR,(p.xz-w.xz*t*38.)*.011,1.).g;return smoothstep(.34,.66,a*.68+b*.34);}
// 葉の裏返りが風上から順に走る
fn flipA(p:vec3f,sd:f32)->f32{let f=F.cave[1].x;return smoothstep(sd*.55,sd*.55+.4,f);}
fn qr(q:vec4f,v:vec3f)->vec3f{return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
// 燃え方: 着火からの秒 → x=火の縁 y=炎 z=炭の赤み w=焼け落ちた割合
fn burnS(a:f32)->vec4f{if(a<0.){return vec4f(0.);}return vec4f(smoothstep(0.,.10,a)*(1-smoothstep(.35,.7,a)),smoothstep(.12,.34,a)*(1-smoothstep(${BURN.toFixed(2)}-.15,${BURN.toFixed(2)}+.5,a)),smoothstep(.5,1.,a)*(1-smoothstep(2.,${EMB.toFixed(1)}+1.,a)),smoothstep(.55,1.7,a));}
`;
const LVS=/*wgsl*/`
struct In{p:vec4f,q:vec4f,t:vec4f};struct LU{k:vec4f,c:vec4u};
@group(1)@binding(0)var<storage,read> I:array<In>;@group(1)@binding(1)var<storage,read> X:array<u32>;@group(1)@binding(2)var<storage,read> B:array<f32>;@group(1)@binding(3)var<uniform> U:LU;
struct P{r:vec3f,b:vec3f,n:vec3f,a:f32,k:f32};
fn keepK(s:f32,d:f32)->f32{return clamp(pow(U.k.x*s/max(d,1.),1.45),U.k.y,1.);}
fn leafP(a:vec4f,o:vec4f,n:vec4f,u:vec4f,ii:u32)->P{let M=I[X[ii]];let c=M.p.xyz-F.cam.xyz;let d=length(c);let k=keepK(M.p.w,d);let s=M.p.w*(1.+.24*smoothstep(1000.,1500.,d)+.34*smoothstep(1800.,2400.,d))*(1.+.20*f32(U.c.x));let wood=u.w>.5;var g=1.;if(!wood){g=min(1/sqrt(k),select(select(4.6,2.3,U.c.y==7u),1.35,U.c.y==6u))*smoothstep(1.,.84,a.w/k);}else if(k<.16){g=0.;}
 let node=i32(M.t.y);var bs=vec4f(0.);var age=-1.;if(node>=0){let t0=B[node+4];if(t0>=0.){age=B[0]-t0-o.w*.30-.012*abs(a.y)*s*2.;bs=burnS(age);}}
 var og=o.xyz*2.;var an=a.xyz*2.;var nn=n.xyz;
 // 焼けた葉: 縮れて、多くは落ちる
 if(age>0.&&!wood){let gone=step(.42,fract(a.w*7.13));g*=mix(1.,select(.62,.0,gone>.5),bs.w);let cu=bs.w*(.6+.8*o.w);og=mix(og,vec3f(og.x*.55,og.y*.4-length(og)*.45,og.z*.55),cu*.8);}
 let w=windD(M.p.xyz);let sd=fract(M.t.x)+o.w;let gu=gust(M.p.xyz,w,F.cam.w);let fl=flipA(M.p.xyz,fract(M.t.x*3.7));
 let L=length(og);og.y+=L*fl*.55;nn=normalize(nn+vec3f(0,-.9,0)*fl*step(.0,nn.y));
 let wo=qr(M.q,(an+og*g)*s);let hang=max(-a.y,0.)*step(4.5,f32(U.c.y))*step(f32(U.c.y),5.5);
 var o1=vec3f(0.);var o0=vec3f(0.);for(var j=0;j<2;j++){let t=F.cam.w-f32(j)*F.pcam.w;let ph=fract(M.t.x)*6.28+dot(M.p.xz,vec2f(.021,.017));let am=M.t.z*s*(.028+.105*gu);
  // 枝ごとの揺れ + 風下へのしなり + 葉1枚のはためき
  let br=w*am*(.85+.65*sin(t*1.35+ph)+.25*sin(t*2.9+ph*2.3))+vec3f(0,-1,0)*am*.25*(1.+sin(t*1.7+ph*1.7));let reach=.35+.65*sat(length(an));let fu=select(L*s*g*(.06+.20*gu),0.,wood);let fq=5.+4.*o.w;let ff=vec3f(sin(t*fq+sd*41.),cos(t*fq*.83+sd*29.),sin(t*fq*1.13+sd*17.))*fu;let v=br*reach+ff;if(j==0){o1=v;}else{o0=v;}}
 var q:P;q.r=c+wo+o1;q.b=M.p.xyz-F.pcam.xyz+wo+o0;q.n=qr(M.q,nn);q.a=age;q.k=k;return q;}
`;
const LEAF=COMMON+GB+WIND+LVS+/*wgsl*/`
struct VO{@builtin(position)p:vec4f,@location(0)n:vec3f,@location(1)l:vec4f,@location(2)c:vec4f,@location(3)q:vec4f,@location(4)@interpolate(flat)t:vec4f,@location(5)r:vec3f,@location(6)o:vec3f,@location(7)@interpolate(flat)sd:f32};
@vertex fn vs(@location(0)a:vec4f,@location(1)o:vec4f,@location(2)n:vec4f,@location(3)u:vec4f,@builtin(instance_index)ii:u32)->VO{var v:VO;let M=I[X[ii]];let q=leafP(a,o,n,u,ii);v.p=F.vp*vec4f(q.r,1);v.c=F.vpn*vec4f(q.r,1);v.q=F.pvp*vec4f(q.b,1);v.n=q.n;v.l=vec4f(n.w,u.x,u.y,u.z);v.t=vec4f(M.t.x,q.a,select(M.t.w,-1.,u.w>.5),q.k);v.r=q.r;v.o=qr(M.q,normalize(a.xyz+vec3f(0,.16,0)));v.sd=o.w;return v;}
// 表の色・裏の色・透けた色
fn pal(k:i32,i:i32)->vec3f{let T=array<vec3f,33>(
 vec3f(.030,.066,.019),vec3f(.075,.115,.055),vec3f(.34,.46,.035), vec3f(.050,.103,.021),vec3f(.110,.155,.062),vec3f(.42,.54,.035), vec3f(.095,.158,.026),vec3f(.165,.205,.070),vec3f(.56,.60,.045), vec3f(.026,.070,.036),vec3f(.095,.130,.085),vec3f(.28,.44,.070),
 vec3f(.300,.190,.060),vec3f(.360,.255,.105),vec3f(.80,.50,.110), vec3f(.660,.625,.555),vec3f(.600,.565,.500),vec3f(.90,.82,.66), vec3f(.170,.165,.050),vec3f(.225,.205,.085),vec3f(.62,.52,.10), vec3f(.210,.060,.030),vec3f(.230,.110,.060),vec3f(.75,.18,.050),
 vec3f(.058,.130,.021),vec3f(.105,.165,.055),vec3f(.44,.58,.030), vec3f(.120,.078,.040),vec3f(.160,.110,.062),vec3f(.42,.25,.09), vec3f(.300,.120,.040),vec3f(.640,.520,.360),vec3f(.80,.48,.20));return T[k*3+i];}
@fragment fn fsC(i:VO,@builtin(front_facing)ff:bool)->GO{let x=i.l.x;let y=i.l.y;let hx=x*8.+i.sd*7.;let id=floor(hx);let w=fwidth(hx);let len=.62+.38*h21(vec2f(id,floor(i.sd*977.)));let th=mix(1.2,.16,smoothstep(.06,len*.9,y));if(ign(i.p.xy+vec2f(i.sd*61.,id*7.))<.80*smoothstep(.30,1.,y/len)){discard;}let a=abs(fract(hx)-.5)*2.;
 if((w<.7&&(y>len||a>th+w*.6))||(w>=.7&&ign(i.p.xy)>th*.72)){discard;}return lit(i,ff);}
@fragment fn fs(i:VO,@builtin(front_facing)ff:bool)->GO{return lit(i,ff);}
fn lit(i:VO,ff:bool)->GO{let k=i32(floor(i.t.x));let sd=fract(i.t.x);var N=normalize(i.n);let V=-normalize(i.r);let D=length(i.r);let bk=dot(N,V)<0.;let fl=flipA(i.r+F.cam.xyz,fract(i.t.x*3.7));
 let x=i.l.x;let y=i.l.y;let hu=i.l.w;var c:vec3f;var tr=.75;var ro=.46;var ao=i.l.z*mix(.42,1.,sat(i.t.z));
 if(i.t.z<-.5){c=mix(vec3f(.060,.042,.028),vec3f(.090,.085,.040),hu);tr=0.;ro=.85;ao=.75;if(k==5){c=vec3f(.10,.075,.05);}}
 else{let fx=fwidth(x);let nr=1-smoothstep(.10,.55,fx);let c0=pal(k,0);let c1=pal(k,1);let under=max(select(0.,1.,bk),fl*.85);
  c=mix(c0,c1,under);c*=.66+.68*hu;c=mix(c,c*vec3f(1.55,1.22,.62),smoothstep(.70,1.,fract(hu*3.7+sd*5.)) *.55);
  // 葉脈: 中央の筋と、斜めの細い筋
  let rib=(1-smoothstep(.03,.03+max(.05,fx*1.4),abs(x)))*nr;let ve=smoothstep(.34,.5,abs(fract(y*7.5-abs(x)*1.25)-.5))*nr;c*=1+.55*rib-.20*ve;let T=normalize(cross(N,vec3f(.31,.9,.27)));N=normalize(N+T*((ve-.3)*.16*nr));
  // 縁の傷み
  let dm=smoothstep(.72,1.,abs(x)*.55+y*.42+i.sd*.30)*step(.52,fract(sd*7.+i.sd*3.));c=mix(c,vec3f(.135,.085,.035),dm*.65*step(f32(k),3.5));
  ro=mix(.40,.62,under);if(k==5){ro=.95;c=mix(vec3f(.58,.48,.35),vec3f(.80,.74,.63),smoothstep(0.,.8,y))*(.86+.20*hu);tr=.62;}if(k==10){let rg=.5+.5*sin(y*30.+hu*9.);let tp=mix(vec3f(.20,.075,.026),vec3f(.46,.20,.060),rg*.6+.2*hu);c=mix(mix(tp,vec3f(.80,.64,.42),smoothstep(.72,.93,y)),vec3f(.60,.49,.34)*(.85+.15*rg),under);tr=.18*smoothstep(.6,1.,y);ro=.62;}if(U.c.y==7u&&hu<.75){c*=mix(vec3f(.34,.46,.40),vec3f(1.12,1.04,.92),smoothstep(0.,.62,y));}if(k==6){c=mix(c,vec3f(.60,.47,.26)*(.75+.4*y),smoothstep(.78,.90,hu));ro=.8;}}
 var em=0.;
 if(i.t.y>=0.){let b=burnS(i.t.y);let nz=textureSampleLevel(tVol,sR,(i.r+F.cam.xyz)*.16,0.);let fr=sat(i.t.y*3.4+nz.g*.55-.35-.25*(1-y));// 焦げが先から広がる
  c=mix(c,vec3f(.016,.013,.011)*(1.+1.6*nz.r),fr);let ash=smoothstep(3.,8.,i.t.y)*smoothstep(.45,.62,nz.r+N.y*.18);c=mix(c,vec3f(.17,.165,.16),ash*.75);tr*=1-fr;ro=mix(ro,.92,fr);
  let ed=(1-smoothstep(.0,.22,abs(fr-.42)))*step(i.t.y,1.5);let gl=smoothstep(.46,.68,nz.b+.10*sin(F.cam.w*3.+nz.r*20.))*b.z;let e=ed*9.+b.y*(2.5+7.*smoothstep(.35,.7,nz.g))+gl*4.2;if(e>.10){em=e;c=mix(vec3f(1.,.10,.012),vec3f(1.,.46,.10),sat(e*.12));}}
 // かたまりの丸みを向きに混ぜる
 let g=select(N,-N,dot(N,V)<0.);let sm=normalize(mix(g,normalize(i.o),select(mix(.42,.72,smoothstep(120.,700.,D)),.88,k==5)));
 return pack(c,ao,select(sm,normalize(sm+F.sun.xyz*.40+vec3f(0,.10,0)),k==5),ro,0.,em,tr*(1-fl*.3),0.,vel(i.c,i.q));}
`;
const LSH=COMMON+WIND+LVS+/*wgsl*/`@vertex fn vs(@location(0)a:vec4f,@location(1)o:vec4f,@location(2)n:vec4f,@location(3)u:vec4f,@builtin(instance_index)ii:u32)->@builtin(position)vec4f{let q=leafP(a,o,n,u,ii);return F.cas[U.c.x]*vec4f(q.r,1);}@fragment fn fs(){}`;
// ---- 幹・枝・蔓
const WVS=/*wgsl*/`
struct Tr{p:vec4f,k:vec4f}; // p=根元と向き k=(横の倍率, 縦の倍率, 種類, 種)
@group(1)@binding(0)var<storage,read> T:array<Tr>;@group(1)@binding(1)var<storage,read> X:array<u32>;@group(1)@binding(2)var<storage,read> B:array<f32>;@group(1)@binding(3)var<uniform> U:vec4u;`;
const WFS=/*wgsl*/`
@group(1)@binding(4)var tA:texture_2d_array<f32>;@group(1)@binding(5)var tN:texture_2d_array<f32>;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)u:vec2f,@location(3)c:vec4f,@location(4)q:vec4f,@location(5)ao:f32,@location(6)@interpolate(flat)k:vec4f,@location(7)h:f32,@location(8)bn:vec2f};
struct Lk{c:vec3f,h:f32,n:vec2f};
fn lay(l:i32,u:vec2f,dx:vec2f,dy:vec2f)->Lk{let a=textureSampleGrad(tA,sR,u,l,dx,dy).rgb;let n=textureSampleGrad(tN,sR,u,l,dx,dy);return Lk(a,n.z,(n.xy-.5)*2.);}
// k.z: 0巨木 1中木 2突き出た木 3枯れ木 4蔓 5ボスの根 6燃える綱
@fragment fn fs(i:VO)->GO{let n=normalize(i.n);let p=i.w;let D=length(p-F.cam.xyz);let dp=dpdx(p);let dq=dpdy(p);let ux=dpdx(i.u);let uy=dpdy(i.u);
 // uvから接線を作る
 let r1=cross(dq,n);let r2=cross(n,dp);let T=r1*ux.x+r2*uy.x;let Bt=r1*ux.y+r2*uy.y;let iv=1/sqrt(max(max(dot(T,T),dot(Bt,Bt)),1e-12));let k=i32(i.k.z);
 let u=i.u;let nz=textureSampleLevel(tNoise,sR,p.xz*.013+p.y*.0041+i.k.w,0.);let nf=textureSampleLevel(tVol,sR,p*.021,0.);let n4=textureSampleLevel(tVol,sR,p*.083,0.);
 let a=lay(4,u,ux,uy);let s3=select(2.7,1.7,k==4);let d=lay(4,u*s3+.37,ux*s3,uy*s3);var c=mix(a.c,d.c,.42);var h=mix(a.h,d.h,.38);var nn=a.n*1.2+d.n*.75;var ro=.88;var ao=i.ao*mix(.30,1.,sat(h*1.7));
 let tn=mix(vec3f(1.05,.98,.90),vec3f(.80,.86,.80),nz.g);c*=tn*mix(.78,1.35,nf.r);if(k==1){c=mix(c,vec3f(.30,.285,.245)*(.4+h),.55*smoothstep(.40,.60,nf.g+.1));}if(k==3||k==5){c*=vec3f(1.05,.88,.74);c=mix(c,vec3f(.36,.31,.25)*(.35+.9*h),.45*smoothstep(.42,.62,nz.b));}if(k==4){c*=vec3f(.92,.86,.70);}
 // 地衣: 白っぽい斑
 let li=smoothstep(.61,.67,n4.r*.62+nf.b*.40)*step(f32(k),4.5);c=mix(c,vec3f(.270,.310,.245)*(.55+.6*h),li*.62);
 // 水の筋
 let st=textureSampleLevel(tNoise,sR,vec2f(i.u.x*.23+i.k.w,p.y*.0032),0.).b;let we=smoothstep(.52,.68,st)*step(f32(k),3.5);c*=1-.45*we;ro=mix(ro,.42,we*.8);
 // 苔: 上を向く面・日かげ側・根元。溝より出っぱりに厚い
 let sh=.5-.5*dot(normalize(n.xz+vec2f(1e-4)),normalize(F.sun.xz));let low=1-smoothstep(20.,150.,i.h);var ms=n.y*1.15+sh*.42+low*.40+(nf.g-.5)*1.7+(h-.5)*.45-.36;if(k==3){ms-=.45;}if(k==5||k==6){ms=-1.;}if(k==4){ms+=.22;}ms=smoothstep(.05,.34,ms);
 if(ms>.01){let mu=u*vec2f(2.3,2.3);let m=lay(3,mu,ux*2.3,uy*2.3);let m2=lay(3,mu*3.1,ux*7.1,uy*7.1);let mc=mix(m.c,m2.c,.4)*mix(vec3f(.80,.95,.72),vec3f(1.35,1.12,.72),nz.r);let kk=sat(ms*1.5-(h-m.h)*.5);c=mix(c,mc,kk);nn=mix(nn,m.n*1.5+m2.n*.8,kk);ro=mix(ro,.97,kk);ao=mix(ao,i.ao*mix(.45,1.,m.h),kk);}
 if(k==4){c*=mix(.26,1.,smoothstep(.10,.75,i.ao));}
 var N=normalize(n+(T*nn.x+Bt*nn.y)*iv*mix(1.,.45,smoothstep(150.,900.,D)));
 // 近くだけ: 溝の凹凸を細かく
 var em=0.;
 if(i.bn.x>=0.){let b=burnS(i.bn.x);let nb=textureSampleLevel(tVol,sR,p*.055,0.);let fr=sat(i.bn.x*2.2+nb.g*.7-.45);c=mix(c,vec3f(.015,.012,.010)*(.6+1.6*h),fr);let ash=smoothstep(3.,9.,i.bn.x)*smoothstep(.42,.6,nb.r+N.y*.2);c=mix(c,vec3f(.20,.19,.18)*(.6+.6*h),ash*.7);
  let crk=smoothstep(.42,.12,h);let ed=(1-smoothstep(0.,.2,abs(fr-.4)))*step(i.bn.x,1.8);let e=ed*8.+crk*(b.y*13.+b.z*6.5*smoothstep(.35,.6,nb.b+.1*sin(F.cam.w*2.6+nb.r*18.)))+b.y*smoothstep(.45,.7,nb.g)*6.;if(e>.10){em=e;c=mix(vec3f(1.,.085,.010),vec3f(1.,.44,.09),sat(e*.09));}}
 if(i.bn.y>.01){let e=i.bn.y*smoothstep(.45,.10,h);if(e>.06){em=max(em,e*9.);c=mix(c,vec3f(1.,.17,.03),sat(e*3.));}}
 return pack(c,ao,N,ro,0.,em,0.,0.,vel(i.c,i.q));}
`;
const TVS=/*wgsl*/`fn place(p:vec3f,M:Tr)->vec3f{let c=cos(M.p.w);let s=sin(M.p.w);return vec3f((p.x*c+p.z*s)*M.k.x,p.y*M.k.y,(-p.x*s+p.z*c)*M.k.x)+M.p.xyz;}`;
const TRUNK=COMMON+GB+WIND+WVS+TVS+WFS+/*wgsl*/`@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)u:vec2f,@builtin(instance_index)ii:u32)->VO{var o:VO;let M=T[X[ii]];let w=place(p,M);let c=cos(M.p.w);let s=sin(M.p.w);let r=w-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=w;o.n=normalize(vec3f((n.x*c+n.z*s)/M.k.x,n.y/M.k.y,(-n.x*s+n.z*c)/M.k.x));o.u=u;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(w-F.pcam.xyz,1);o.ao=n.w;o.k=M.k;o.h=p.y*M.k.y;o.bn=vec2f(-1.,0.);return o;}`;
const TSH=COMMON+WVS+TVS+/*wgsl*/`@vertex fn vs(@location(0)p:vec3f,@builtin(instance_index)ii:u32)->@builtin(position)vec4f{return F.cas[U.x]*vec4f(place(p,T[X[ii]])-F.cam.xyz,1);}@fragment fn fs(){}`;
const VINEW=COMMON+GB+WIND+WVS+WFS+/*wgsl*/`@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)u:vec2f)->VO{var o:VO;let r=p-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=p;o.n=n.xyz;o.u=u;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(p-F.pcam.xyz,1);o.ao=n.w;o.k=vec4f(1.,1.,4.,.3);o.h=p.y;o.bn=vec2f(-1.,0.);return o;}`;
const VSH=COMMON+WVS+/*wgsl*/`@vertex fn vs(@location(0)p:vec3f)->@builtin(position)vec4f{return F.cas[U.x]*vec4f(p-F.cam.xyz,1);}@fragment fn fs(){}`;
// ボスの根: 毎コマの中心線24点から管を起こす。Rp=(x,y,z,太さ) 前コマの分は後ろ半分
const NP=24;const ROOTV=/*wgsl*/`@group(1)@binding(6)var<storage,read> R:array<vec4f>;
fn rp(i:i32,j:i32,h:i32)->vec4f{return R[h*${NP*8}+i*${NP}+clamp(j,0,${NP-1})];}
fn sp(i:i32,u:f32,h:i32)->vec4f{let x=u*${NP-1}.;let j=i32(floor(min(x,${NP-1}.-.001)));let t=x-f32(j);let a=rp(i,j-1,h);let b=rp(i,j,h);let c=rp(i,j+1,h);let d=rp(i,j+2,h);return .5*(2.*b+(c-a)*t+(2.*a-5.*b+4.*c-d)*t*t+(3.*b-a-3.*c+d)*t*t*t);}
fn rootV(i:i32,u:f32,a:f32,h:i32)->array<vec3f,2>{let c=sp(i,u,h);let e=sp(i,min(u+.012,1.),h).xyz-sp(i,max(u-.012,0.),h).xyz;let t=normalize(e+vec3f(1e-5));let x=normalize(cross(t,vec3f(.08,0.,1.)+vec3f(0.,.02,0.)));let y=cross(t,x);let tw=a+u*5.+f32(i);
 // 何本もの根がよじれて1本になっている
 let rr=c.w*(1.+.17*cos(tw*4.)+.07*cos(tw*9.+2.*u));let dr=-c.w*(.68*sin(tw*4.)+.63*sin(tw*9.+2.*u));let o=x*cos(a)+y*sin(a);let g=-x*sin(a)+y*cos(a);return array<vec3f,2>(c.xyz+o*rr,normalize(o*rr-g*dr));}`;
const ROOT=COMMON+GB+WIND+WVS+WFS+ROOTV+/*wgsl*/`@vertex fn vs(@builtin(vertex_index)v:u32,@builtin(instance_index)ii:u32)->VO{var o:VO;let s=28u;let q=v%6u;let e=v/6u;var a=e%s;var j=e/s;if(q==1u||q==3u||q==4u){a+=1u;}if(q==2u||q==4u||q==5u){j+=1u;}let u=f32(j)/60.;let an=f32(a)/28.*6.28318;let i=i32(ii);let P=rootV(i,u,an,0);let b=rootV(i,u,an,1);let r=P[0]-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=P[0];o.n=P[1];o.u=vec2f(f32(a)/28.*3.,u*13.+f32(i)*.37);o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(b[0]-F.pcam.xyz,1);o.k=vec4f(1.,1.,5.,f32(i)*.13);o.h=P[0].y;let t0=B[u32(B[1])+4u+u32(i)];o.ao=select(1.,.42,t0<-1.5);o.bn=vec2f(select(-1.,B[0]-t0-abs(u-.6)*.7,t0>=0.),B[2]*step(abs(f32(i)-B[3]),.1)*smoothstep(.5,1.,u));return o;}`;
const RSH=COMMON+GB+WVS+ROOTV+/*wgsl*/`@vertex fn vs(@builtin(vertex_index)v:u32,@builtin(instance_index)ii:u32)->@builtin(position)vec4f{let s=12u;let q=v%6u;let e=v/6u;var a=e%s;var j=e/s;if(q==1u||q==3u||q==4u){a+=1u;}if(q==2u||q==4u||q==5u){j+=1u;}let P=rootV(i32(ii),f32(j)/30.,f32(a)/12.*6.28318,0);return F.cas[U.x]*vec4f(P[0]-F.cam.xyz,1);}@fragment fn fs(){}`;
export const SRC={LEAF,LSH,TRUNK,TSH,VINEW,VSH,ROOT,RSH};
export const KBN=[1,.72,.52,.37,.26,.18,.125,.085,.055];const KB=[1,.72,.52,.37,.26,.18,.125,.085,.055],KA=4.4,KMIN=.045,KT=[1,1,1,1,1,1,2.4,1.1,1.6]/* 種類ごとの細かさ */;
const AKW=[1,.52,.36,.27]; // 影の段は粗く
const KM=[KMIN,KMIN,KMIN,KMIN,KMIN,KMIN,.36,.10,.3];const keep=(a,s,d,m)=>Math.min(1,Math.max(m,Math.pow(a*s/Math.max(d,1),1.45))),bk=k=>{let i=0;while(i<KB.length-1&&KB[i+1]>=k)i++;return i};
export class Jungle{
 constructor(R){this.R=R;this.g=R.g;this.C=R.F.course;Jungle.I=this}
 async init(){const g=this.g,f=this.C,R=this.R;await bake(R);
  const ML=clumps(),vs=[],is=[];let nv=0,ni=0;this.M=ML.map(m=>{const o={bv:nv,fi:ni,c:KB.map(k=>m.count(k)-(k<.15?m.wood:0)),w:KB.map(k=>k<.15?m.wood:0),wd:m.wood};vs.push(m.v);is.push(m.i);nv+=m.nv;ni+=m.ni;return o});const V=new Uint8Array(nv*24),X=new Uint32Array(ni);let o=0;for(const a of vs){V.set(a,o);o+=a.length}o=0;for(const a of is){X.set(a,o);o+=a.length}this.vL=g.buf(V.length,'vertex',V);this.iL=g.buf(X.byteLength,'index',X);
  // 節の場所は計算部と同じ物を使う
  const N=this.N=build({C:this.C,P:(s,l,v)=>R.look.P0(this.C,s,l,v)});const P=this.P=plant(this.C,R.F,N);this.bI=g.buf(P.D.byteLength,'storage',P.D);this.G=P.G;
  // 幹
  const tv=[],ti=[];nv=0;ni=0;this.S=P.SP.map(a=>a.map(s=>s.lod.map(l=>{const q={bv:nv,fi:ni,n:l.ni};tv.push(l.v);ti.push(l.i);nv+=l.nv;ni+=l.ni;return q})));const cat=(A,T)=>{let n=0;for(const a of A)n+=a.length;const r=new T(n);n=0;for(const a of A){r.set(a,n);n+=a.length}return r};const a=cat(tv,Uint8Array),b=cat(ti,Uint32Array);this.vT=g.buf(a.length,'vertex',a);this.iT=g.buf(b.byteLength,'index',b);
  this.TR=P.trunks.sort((p,q)=>p.k-q.k||p.v-q.v);const D=new Float32Array(this.TR.length*8);this.TR.forEach((q,i)=>D.set([q.t.x,q.t.y,q.t.z,q.t.a,q.kx,q.ky,q.k,(q.t.seed*.37)%1],i*8));this.bT=g.buf(D.byteLength,'storage',D);
  // 渡る蔓。64本ずつの塊に
  const LI=lianas(this.C,R.F,N,P),ch=new Map();for(const l of LI){const c=l[0][l[0].length>>1],k=Math.floor(c[0]/260)*999+Math.floor(c[2]/260);(ch.get(k)||ch.set(k,[]).get(k)).push(l)}this.LC=[];const lv=[],li=[];nv=0;ni=0;for(const A of ch.values()){const T=new Tube();for(const[Q,r,sd,,ao]of A)T.add(Q,typeof r==='function'?j=>r(j/(Q.length-1)):j=>r*(1+.12*Math.sin(j*1.7+sd*9)),ao?11:typeof r==='function'?9:r>1?8:6,ao||(()=>.9),sd*7);const q=T.out(),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<T.f.length;i+=9)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],T.f[i+j]);hi[j]=Math.max(hi[j],T.f[i+j])}lv.push(q.v);li.push(q.i);this.LC.push({bv:nv,fi:ni,n:q.ni,lo,hi,c:lo.map((v,j)=>(v+hi[j])/2),R:len(sub(hi,lo))/2});nv+=q.nv;ni+=q.ni}const lV=cat(lv,Uint8Array),lX=cat(li,Uint32Array);this.vV=g.buf(lV.length,'vertex',lV);this.iV=g.buf(lX.byteLength,'index',lX);
  this.nN=N.N.length;this.fire=new Float32Array(this.nN+4).fill(-1);this.bB=g.buf(this.fire.byteLength,'storage',this.fire);this.xi=new Uint32Array(520000);this.bX=g.buf(this.xi.byteLength,'storage');this.xt=new Uint32Array(this.TR.length*8);this.bXT=g.buf(this.xt.byteLength,'storage');this.rp=new Float32Array(NP*8*4*2);this.bR=g.buf(this.rp.byteLength,'storage');
  this.L=[0,1,2,3].map(()=>Array.from({length:NT},()=>KB.map(()=>[])));this.TL=[0,1,2,3].map(()=>P.SP.map(a=>a.map(()=>[[],[],[]])))}
 after(e,ca){const f=this.f;if(f&&f.mode==='rail'&&!f.X)this.FA.draw(e,ca,f.s)}
 pipes(l0,V6,gt){(this.FA=new Falls(this.R)).pipes(l0);const g=this.g,R=this.R,l1=g.lay('r r r u'),l2=g.lay('r r r u a a r'),VB=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'snorm16x4'},{shaderLocation:1,offset:8,format:'snorm16x4'},{shaderLocation:2,offset:16,format:'snorm8x4'},{shaderLocation:3,offset:20,format:'unorm8x4'}]}],VT=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'snorm8x4'},{shaderLocation:2,offset:16,format:'float32x2'}]}],VP=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}],sd={write:true,cmp:'less',bias:2,slope:2.2};
  this.pLc=g.rend({label:'綿',code:R.sh('LEAF',LEAF),fs:'fsC',layouts:[l0,l1],buffers:VB,targets:gt,depth:{},cull:'none'});this.pL=g.rend({label:'葉',code:R.sh('LEAF',LEAF),layouts:[l0,l1],buffers:VB,targets:gt,depth:{},cull:'none'});this.pLs=g.rend({label:'葉影',code:R.sh('LEAF',LSH),layouts:[l0,l1],buffers:VB,depth:sd,cull:'none'});
  this.pT=g.rend({label:'幹',code:R.sh('WOOD',TRUNK),layouts:[l0,l2],buffers:VT,targets:gt,depth:{},cull:'none'});this.pV=g.rend({label:'蔓',code:R.sh('WOOD',VINEW),layouts:[l0,l2],buffers:VT,targets:gt,depth:{},cull:'none'});this.pTs=g.rend({label:'幹影',code:R.sh('WOOD',TSH),layouts:[l0,l2],buffers:VP,depth:sd,cull:'none'});this.pVs=g.rend({label:'蔓影',code:R.sh('WOOD',VSH),layouts:[l0,l2],buffers:VP,depth:sd,cull:'none'});
  this.pR=g.rend({label:'根',code:R.sh('WOOD',ROOT),layouts:[l0,l2],targets:gt,depth:{},cull:'none'});this.pRs=g.rend({label:'根影',code:R.sh('WOOD',RSH),layouts:[l0,l2],depth:sd,cull:'none'});
  // 描く回ごとの定数: 間引きの強さと、影の段・葉の種類
  this.gL=[0,1,2,3].map(w=>Array.from({length:NT},(_,t)=>{const u=new ArrayBuffer(32);new Float32Array(u,0,2).set([KA*AKW[w]*KT[t],KM[t]]);new Uint32Array(u,16,2).set([Math.max(0,w-1),t]);return g.bind(l1,this.bI,this.bX,this.bB,g.buf(32,'uniform',new Uint8Array(u)))}));
  this.gT=[0,1,2,3].map(w=>g.bind(l2,this.bT,this.bXT,this.bB,g.buf(16,'uniform',new Uint32Array([Math.max(0,w-1),0,0,0])),R.tA,R.tN,this.bR))}
 begin(e,S,vpn){const q=this.g.d.queue,cam=this.cam=S.cam.p,cs=this.R.look.cs,m=vpn,pl=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>{const v=[0,1,2,3].map(j=>m[3+j*4]+(a?a*m[j*4]:b*m[1+j*4])),l=Math.hypot(v[0],v[1],v[2]);return v.map(x=>x/l)});const see=this.see=(c,R)=>{const x=c[0]-cam[0],y=c[1]-cam[1],z=c[2]-cam[2];for(const a of pl)if(a[0]*x+a[1]*y+a[2]*z+a[3]<-R)return false;return true};
  for(const L of this.L)for(const t of L)for(const b of t)b.length=0;for(const L of this.TL)for(const a of L)for(const b of a)for(const c of b)c.length=0;const D=this.P.D;
  for(const G of this.G){const x=G.c[0]-cam[0],y=G.c[1]-cam[1],z=G.c[2]-cam[2],dc=Math.sqrt(x*x+y*y+z*z),d=Math.max(1,dc-G.R);if(d>(G.th?this.far||G.far:G.far))continue;const gn=!G.th||d<1200?G.n:Math.ceil(G.n*(d<2100?.62:.36));const vis=see(G.c,G.R);
   for(let w=0;w<4;w++){if(w===0?!vis:d>cs[w-1]*(w===3?.8:1.15))continue;if(w&&G.ty===6||w===3&&(G.far<1000||G.ty===4||G.ty===5||G.ty===7))continue;const gw=w<2||G.n<6?gn:Math.ceil(gn*(w===2?.72:.55));const a=KA*AKW[w]*KT[G.ty],L=this.L[w][G.ty];
    if(G.n>3&&G.R>26&&d<420&&w<2){for(let i=0,o=G.o;i<G.n;i++,o++){const p=o*IF,s=D[p+3],u=D[p]-cam[0],v=D[p+1]-cam[1],t=D[p+2]-cam[2],di=Math.sqrt(u*u+v*v+t*t);if(w===0&&!see([D[p],D[p+1],D[p+2]],s*1.5))continue;L[bk(keep(a,s,di,KM[G.ty]))].push(o,1)}}
    else L[bk(keep(a,G.s,d,KM[G.ty]))].push(G.o,gw)}}
  const X=this.xi;let n=0;this.cL=this.L.map(L=>L.map(t=>t.map(b=>{const o=n;for(let i=0;i<b.length;i+=2)for(let j=0;j<b[i+1];j++)X[n++]=b[i]+j;return[o,n-o]})));q.writeBuffer(this.bX,0,X,0,Math.min(n,X.length));this.nx=n;
  // 幹
  this.TR.forEach((t,i)=>{const T=t.t,H=T.h*.5,c=[T.x,T.y+H,T.z],R=H+T.r*2.5,d=Math.hypot(T.x-cam[0],T.z-cam[2]);if(d>(t.k===1?900:4400))return;const l=t.k===1?(d<90?0:d<260?1:2):d<190?0:d<620?1:2;if(see(c,R))this.TL[0][t.k][t.v][l].push(i);for(let w=1;w<4;w++)if(d<cs[w-1]*1.1+T.r*3)this.TL[w][t.k][t.v][Math.max(l,w===3?2:1)].push(i)});
  const Y=this.xt;n=0;this.cT=this.TL.map(L=>L.map(a=>a.map(b=>b.map(c=>{const o=n;for(const i of c)Y[n++]=i;return[o,n-o]}))));q.writeBuffer(this.bXT,0,Y,0,n);
  // 火
  const f=S.f||this.f;if(f?.g_?.F){const W=f.g_.F,B=this.fire;B[0]=f.t;B[1]=this.N.R[0].i;const X_=f.X;B[2]=X_?.lane?Math.min(1,X_.lane.t/.8):0;B[3]=X_?.lane?.i??-1;for(let i=0;i<this.nN;i++)B[i+4]=W.t0[i];if(X_)for(const n of W.L.R)if(n.k===2&&n.wet_)B[n.i+4]=-2;q.writeBuffer(this.bB,0,B);
   /* 根は、届いた立体(jungle_root)で描く。無い時だけ、管で描く */this.rt=0;if(X_&&!this.R.big?.has('jungle_root')){const P=this.rp,h=NP*32;P.copyWithin(h,0,h);const o=[0,0,0];for(let i=0;i<8;i++)for(let j=0;j<NP;j++){const u=j/(NP-1);rootQ(X_,i,u,o);P.set([o[0],o[1],o[2],RRAD(u)],(i*NP+j)*4)}if(!this.rh){this.rh=1;P.copyWithin(h,0,h)}q.writeBuffer(this.bR,0,P);this.rt=8}else this.rh=0}
  this.tri=0}
 leaves(p,w,pipe){p.setPipeline(pipe);p.setVertexBuffer(0,this.vL);p.setIndexBuffer(this.iL,'uint32');for(let t=0;t<NT;t++){let set=0;for(let b=0;b<KB.length;b++){const[o,n]=this.cL[w][t][b];if(!n)continue;if(!set){set=1;if(!w&&t===6)p.setPipeline(this.pLc);p.setBindGroup(1,this.gL[w][t])}const m=this.M[t],sk=w>1&&t!==5&&t!==8&&!m.w[b]?m.wd:0,c=m.c[b]-sk;p.drawIndexed(c,n,m.fi+m.w[b]+sk,m.bv,o);this.tri+=c/3*n}if(set&&!w&&t===6)p.setPipeline(pipe)}}
 trunks(p,w,pipe,pv,pr){p.setBindGroup(1,this.gT[w]);p.setPipeline(pipe);p.setVertexBuffer(0,this.vT);p.setIndexBuffer(this.iT,'uint32');this.cT[w].forEach((a,k)=>a.forEach((b,v)=>b.forEach(([o,n],l)=>{if(!n)return;const m=this.S[k][v][l];p.drawIndexed(m.n,n,m.fi,m.bv,o);this.tri+=m.n/3*n})));
  p.setPipeline(pv);p.setVertexBuffer(0,this.vV);p.setIndexBuffer(this.iV,'uint32');const lim=w?this.R.look.cs[w-1]*1.1:1500;if(w<3)for(const c of this.LC){const d=dist(c.c,this.cam)-c.R;if(d<lim&&(w||this.see(c.c,c.R))){p.drawIndexed(c.n,1,c.fi,c.bv);this.tri+=c.n/3}}
  if(this.rt){p.setPipeline(pr);p.draw(w?12*30*6:28*60*6,8);this.tri+=w?5760:26880}}
 shadow(p,i){this.trunks(p,i+1,this.pTs,this.pVs,this.pRs);this.leaves(p,i+1,this.pLs)}
 gbuf(p){this.triS=this.tri;this.tri=0;this.trunks(p,0,this.pT,this.pV,this.pR);this.leaves(p,0,this.pL);this.R.stats.tri+=this.tri+this.triS}
}
