// 溶岩を描く。3つの高さの層: 厚い黒い皮(板) / 割れ目に浮く薄い皮 / いちばん下の明るい流れ。皮は流れで運ばれ、開いた所へ来ると割れて離れる
// ほかに、噴き上がる柱と冷えた石の柱・飛び散る溶けた塊・溶岩の幕・炎の揺らぎ
import{COMMON,GB}from'../../wgsl_common.js';import{VS_FULL}from'../../gfx.js';import{LIB,HD,VT,SM,NS,NV}from'./lib.js';import{at,Z0,zone,lavaW,wind,SPEED,FALL,RL,CR,DS,MOUTH}from'./land.js';import{BLOW}from'./vent.js';import{smooth,lerp,sat}from'../../math.js';
const CO=COMMON.replace('const PI=3.14159265;',m=>m+LIB);
export const TILE=192;
// 皮の割れ方を焼いた1枚: R=大きな板の縁までの距離/8m G=中くらいの板の縁/3m B=板ごとの乱数 A=縄のしわ
const BAKE=/*wgsl*/`@group(0)@binding(0)var o:texture_storage_2d<rgba8unorm,write>;
fn h2(p:vec2i,s:u32)->vec2f{var x=(u32(p.x)*1597334677u)^(u32(p.y)*3812015801u)^(s*2798796415u);x=(x^(x>>15u))*2246822519u;x^=x>>13u;let y=x*3266489917u;return vec2f(f32(y>>16u),f32(y&65535u))/65535.;}
fn g(p:vec2f,per:i32,s:u32)->f32{let i=vec2i(floor(p));let f=fract(p);let u=f*f*(3-2*f);let w=vec2i(per);let a=h2(((i%w)+w)%w,s).x;let b=h2(((i+vec2i(1,0))%w+w)%w,s).x;let c=h2(((i+vec2i(0,1))%w+w)%w,s).x;let d=h2(((i+vec2i(1,1))%w+w)%w,s).x;return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
fn fb(p:vec2f,b:i32,s:u32)->f32{return g(p*f32(b),b,s)*.5+g(p*f32(b*2),b*2,s+1u)*.27+g(p*f32(b*4),b*4,s+2u)*.15+g(p*f32(b*8),b*8,s+3u)*.08;}
// 縁までの距離と番号
fn vo(p:vec2f,n:i32,s:u32)->vec4f{let q=p*f32(n);let i=vec2i(floor(q));let f=fract(q);var m=9.;var mr=vec2f(0);var mc=vec2i(0);let w=vec2i(n);for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let c=vec2i(x,y);let r=vec2f(c)+.08+.84*h2(((i+c)%w+w)%w,s)-f;let d=dot(r,r);if(d<m){m=d;mr=r;mc=c;}}}
 var e=9.;for(var y=-2;y<3;y++){for(var x=-2;x<3;x++){let c=mc+vec2i(x,y);let r=vec2f(c)+.08+.84*h2(((i+c)%w+w)%w,s)-f;let d=r-mr;if(dot(d,d)>1e-4){e=min(e,dot((mr+r)*.5,normalize(d)));}}}let id=((i+mc)%w+w)%w;return vec4f(e/f32(n),h2(id,s+9u),mr.x);}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let p=(vec2f(i.xy)+.5)/1024.;let T=${TILE}.;
 let wa=vec2f(fb(p,8,11u),fb(p,8,31u))-.5;let wb=vec2f(fb(p,32,51u),fb(p,32,71u))-.5;let P=p+wa*.040+wb*.010;
 let a=vo(P,11,1u);let b=vo(p+wa*.020+wb*.008,34,2u);
 // 縄のしわ: 板ごとに向きの違う、弓なりの畳じわ
 let an=(a.y-.5)*2.2;let d=vec2f(cos(an),sin(an));let q=dot(P,d)*T;let c=dot(P,vec2f(-d.y,d.x))*T;let z=fb(p,16,91u);var r=.5+.5*sin((q+.055*pow(abs(c-a.z*40.),1.6)*.5+z*9.)*2.05);r=1-pow(1-r,1.7);let r2=fb(p,96,23u);
 textureStore(o,i.xy,vec4f(clamp(a.x*T/8.,0.,1.),clamp(b.x*T/3.,0.,1.),a.y*.7+b.y*.3,clamp(r*.62+r2*.5-.06,0.,1.)));}`;
const TILE_FN=/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;
// 皮の開き具合。流れと一緒に動かない大きなむら。ここへ来た板が割れる
fn openN(s:f32,u:f32,b:f32)->f32{let a=textureSampleLevel(tNoise,sR,vec2f(s*.0036,u*.0062),0.);let c=textureSampleLevel(tNoise,sR,vec2f(s*.0121+.3,u*.0147),0.);return sat((a.r*.62+c.g*.38-.5)*2.5+b);}
// 高さと熱。xy=(流れに沿う座標,横) O=開き具合
// x=固まりきった黒い岩の原 y=皮の切れた太い流れ
fn zoneN(s:f32,u:f32,b:f32)->vec2f{let a=textureSampleLevel(tNoise,sR,vec2f(s*.00125+.13,u*.0034+.41),0.);let c=textureSampleLevel(tNoise,sR,vec2f(s*.0093+.7,u*.0112),0.);let n=a.g*.72+c.r*.28;return vec2f(smoothstep(.525,.575,n),smoothstep(.435,.375,n))*smoothstep(.12,-.05,b);}
struct HT{h:f32,t:f32,w:f32};
fn ht(x:vec4f,O:f32)->HT{let d1=x.r*8.;let d2=x.g*3.;let w=mix(.10,3.3,O*O);let k=smoothstep(w,w+.55+w*.10,d1+(x.a-.5)*.30);let w2=mix(.22,.95,O);let k2=smoothstep(w2,w2+.35,d2)*step(.30-.22*(1-O),x.b);
 let up=k*(2.05+.8*(x.b-.5)+x.a*.40+.30*smoothstep(1.6,0.,d1-w));let lo=.70*k2+.16*x.a;let h=max(up,lo);
 // 流れの中心ほど明るく、皮に近い縁は暗い。薄い皮は暗い赤
 let mid=1-smoothstep(0.,w+.3,d1);var t=mix(.60,.97,mid)*mix(1.,.80,x.a);t=mix(t,.36+.10*x.a,k2*(1-k));t=mix(t,sat(.55-.62*(h-.2)),k);return HT(h,t,k);}
fn vents(p:vec3f)->vec4f{ // x=盛り上がり y=熱 z=溶けた池 w=黒い輪
 var o=vec4f(0);
 // 火竜が皮を破って出入りする所。溶けた口と、広がる波
 if(length(p.xz-L[64].c.xy)<420.){for(var i=0u;i<8u;i++){let w=L[88u+i].p;if(w.w<=0.){break;}let d=length(p.xz-w.xz);if(d>w.w*3.6){continue;}let z=textureSampleLevel(tNoise,sR,p.xz*.027+w.w,0.);let e=d+(z.r-.5)*w.w*1.3;o.z=max(o.z,smoothstep(w.w*1.15,w.w*.75,e));o.y=max(o.y,smoothstep(w.w*2.3,w.w,e+(z.g-.5)*9.)*.80);o.x=max(o.x,(.5+.5*sin(d*.75-F.cam.w*11.))*1.7*smoothstep(w.w*3.5,w.w*1.1,d));}}let n=i32(L[65].c.x);for(var i=0;i<n;i++){let v=L[${VT}u+u32(i)];let e=p.xz-v.p.xz;let d2=dot(e,e);if(d2>2500.||abs(v.p.y-p.y)>30.){continue;}let d=sqrt(d2);let st=v.p.w;let T=v.c.x;let sd=v.c.y;let a=atan2(e.y,e.x)+sd*6.28;
  let nz=textureSampleLevel(tNoise,sR,e*.021+sd*7.,0.);let ry=abs(fract(a*.9549+(nz.r-.5)*.75+.09*sin(d*.55+sd*9.))-.5)*d*1.047;let r2=abs(d-9.-(nz.g-.5)*7.);let hot=v.c.z;
  if(st<.5){let dome=exp(-d2/95.);o.x=max(o.x,dome*(1.9+1.4*hot));let w=.34+1.35*hot+.5*exp(-d*.25);let len_=smoothstep(17.+5.*hot,7.,d);let ck=(1-smoothstep(w*.4,w+.5,ry))*len_;let cc=(1-smoothstep(w*.3,w+.4,r2))*smoothstep(12.5,9.,d)*.85;o.y=max(o.y,max(max(ck,cc),smoothstep(2.6+3.*hot,.8,d))*(.74+.26*hot));}
  else if(st<1.5){let u=1-T;let dome=exp(-d2/(110.+90.*u));o.x=max(o.x,dome*(3.4+6.5*u*u));let w=.9+2.6*u;let ck=(1-smoothstep(w*.4,w+.5,ry))*smoothstep(23.,8.,d);o.y=max(o.y,max(ck,smoothstep(7.*u+2.,1.,d))*(.90+.10*u));let rg=abs(d-mix(34.,10.,u));o.y=max(o.y,.72*smoothstep(1.3,.2,rg)*u);}
  else if(st<2.5){let u=T;o.z=max(o.z,smoothstep(17.,11.,d+(nz.r-.5)*9.));let wv=.5+.5*sin(d*.62-F.cam.w*15.);o.x=max(o.x,1.6*wv*smoothstep(30.,12.,d));o.y=max(o.y,smoothstep(26.,13.,d+(nz.g-.5)*13.)*(.72+.2*wv));}
  else{let k=exp(-T*.45);o.z=max(o.z,k*smoothstep(15.,10.,d));o.w=max(o.w,(1-k)*smoothstep(17.,12.,d+(nz.r-.5)*7.));o.x=max(o.x,(1-k)*2.2*smoothstep(16.,9.,d));o.y=max(o.y,k*.8*smoothstep(20.,11.,d));}}return o;}`;
const FLOOR=CO+GB+TILE_FN+/*wgsl*/`
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)u:vec2f,@location(2)c:vec4f,@location(3)q:vec4f,@location(4)d:vec2f,@location(5)k:vec2f};
@vertex fn vs(@location(0)p:vec3f,@location(1)u:vec2f,@location(2)d:vec2f,@location(3)k:vec2f)->VO{var o:VO;let r=p-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=p;o.u=u;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(p-F.pcam.xyz,1);o.d=d;o.k=k;return o;}
const TOP=2.9;
@fragment fn fs(i:VO)->GO{let rp=i.w-F.cam.xyz;let D=length(rp);let v=rp/D;let T=i.d;let S=vec2f(-T.y,T.x);let ld=vec3f(dot(v.xz,T),dot(v.xz,S),v.y);let mv=F.cam.w*i.k.x;
 let K=1./${TILE}.;var x0=i.u;let gx=dpdx(i.u);let gy=dpdy(i.u);let fw=max(length(gx),length(gy));let fmin=min(length(gx),length(gy));
 let zn=zoneN(x0.x,x0.y,i.k.y);var O=openN(x0.x,x0.y,i.k.y);O=mix(sat(O+.62*zn.y),0.,zn.x);let vt=vents(i.w);let lv=max(0.,log2(max(fmin*2.,fw*.35)*K*1024.));
 // 皮の厚みの中を光線で進む。皮の切り口と、その奥の流れが見える
 var P=x0;var hit=TOP;let near=1-smoothstep(260.,520.,D);
 if(near>0.&&ld.z<-.01){let N=14;let len=min(TOP/-ld.z,34.);let st=len/f32(N);var pd=0.;var ph=TOP;let j=ign(i.p.xy)*.6;var t=st*j;for(var k=0;k<N;k++){let q=x0+ld.xy*t;let y=TOP+ld.z*t;let c=textureSampleLevel(tC,sR,vec2f(q.x+mv,q.y)*K,lv);let h=ht(c,O).h;if(y<=h){let a=(ph-pd);let b=h-y;let f=a/max(a+b,1e-3);P=mix(q-ld.xy*st*select(1.,j,k==0),q,f);hit=h;break;}pd=h;ph=y;P=q;hit=h;t+=st;}P=mix(x0,P,near);}
 let uv=vec2f(P.x+mv,P.y)*K;let c=textureSampleGrad(tC,sR,uv,gx*K,gy*K);O=openN(P.x,P.y,i.k.y);O=mix(sat(O+.62*zn.y),0.,zn.x);let H=ht(c,O);
 let e=max(.20,fw*.8);let hx=ht(textureSampleGrad(tC,sR,uv+vec2f(e*K,0),gx*K,gy*K),O).h;let hy=ht(textureSampleGrad(tC,sR,uv+vec2f(0,e*K),gx*K,gy*K),O).h;
 let soft=1-smoothstep(300.,1100.,D);var g=-vec2f(hx-H.h,hy-H.h)/e*mix(.35,1.,soft);g=clamp(g,vec2f(-2.4),vec2f(2.4));
 let nz=textureSampleLevel(tNoise,sR,vec2f(i.w.x,i.w.z)*.0107,0.);let nl=textureSampleLevel(tNoise,sR,vec2f(i.w.x,i.w.z)*.00131,0.);
 var t=H.t;var k=H.w;
 // 遠くでは細かい割れ目が見えないので、大きな明るい流れの帯に置き換える
 let far=smoothstep(420.,1500.,D);let big=smoothstep(.50,.78,O+(nz.g-.5)*.5)*(1-zn.x);let kf=mix(.93,.25,big);k=mix(k,kf,far);t=mix(t,mix(.16,.74,big*big),far);
 var al=mix(vec3f(.017,.015,.016),vec3f(.060,.055,.056),c.a*.7+.3*c.b)*(.75+.6*nz.b);al=mix(al,vec3f(.105,.060,.042),smoothstep(.55,.75,nl.g)*.5*k);var r=mix(.62,.40,c.a)-.10*nz.r;var ao=mix(.45,1.,sat(H.h*.5));
 // 固まりきった所: とげだらけの塊が積もった黒い岩。湖では硫黄が吹いて黄ばむ
 {let zK=band(x0.x,10120.,14880.,60.)*step(abs(x0.y),1200.);let q1=textureSampleLevel(tNoise,sR,i.w.xz*.061,max(0.,log2(fw*31.)));let q2=textureSampleLevel(tNoise,sR,i.w.xz*.19,max(0.,log2(fw*97.)));let lm=q1.r*.6+q2.g*.4;let aa=mix(vec3f(.026,.025,.028),vec3f(.105,.098,.098),lm*lm*1.7);var c1=mix(al,aa,zn.x*.9);let su=zK*zn.x*smoothstep(.40,.62,q1.g*.45+nz.r*.35+.25*q2.r);c1=mix(c1,mix(vec3f(.40,.49,.040),vec3f(.46,.55,.30),q2.b)*(.35+.8*lm),su*.80);al=c1;r=mix(r,.93,zn.x);t=t*(1-.93*zn.x*k);ao=mix(ao,mix(.30,1.,smoothstep(.30,.62,lm)),zn.x);g+=vec2f(q1.g-.5,q1.b-.5)*3.4*zn.x*soft+vec2f(q2.r-.5,q2.b-.5)*2.2*zn.x*soft;}
 // 皮の表面にも、しわの奥に消えかけた赤が残る
 let emb=k*smoothstep(.52,.86,O)*smoothstep(.55,.15,c.a)*.34*soft;t=max(t*mix(1.,step(.02,t),1.),emb);
 // 割れ目(撃てる所)
 if(vt.x+vt.y+vt.z+vt.w>.01){let dq=vents(i.w+vec3f(1.2,0,0)).x-vt.x;let dr=vents(i.w+vec3f(0,0,1.2)).x-vt.x;let wg=-vec2f(dq,dr)/1.2;g+=vec2f(dot(wg,T),dot(wg,S));let dk=sat(vt.x*.7);t=t*(1-dk*.75);k=max(k,dk);t=max(t,vt.y);t=mix(t,.93-.18*c.a,vt.z);k=mix(k,0.,vt.z);k=max(k,vt.w);t=mix(t,t*.35,vt.w);}
 let N=normalize(vec3f(T.x*g.x+S.x*g.y,1.,T.y*g.x+S.y*g.y));
 return pack(al,ao,N,r,0.,0.,sat(t),.92,vel(i.c,i.q));}`;
// 柱: 輪切りの筒を頂点で動かす。噴く間は上へ流れ、2.2秒後の形のまま固まって石になる
const COLUMN=CO+GB+/*wgsl*/`
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)a:vec4f,@location(3)c:vec4f,@location(4)q:vec4f,@location(5)@interpolate(flat)k:vec4f};
fn nb(p:vec2f,l:f32)->vec4f{return textureSampleLevel(tNoise,sR,p,l);}
struct Q{p:vec3f,y:f32};
fn shape(a:f32,v:f32,te:f32,h:f32,sd:f32)->Q{let ts=min(te,${BLOW});let H=h*smoothstep(0.,.34,ts)*(1-.38*smoothstep(1.55,${BLOW},ts));let y=v*H;let fl=y-62.*ts+sd*300.;
 let n1=nb(vec2f(a*.318+sd,fl*.0105),0.).r-.5;let n2=nb(vec2f(a*.955+sd*3.,fl*.031),1.).g-.5;let pul=sin(fl*.115+sd*9.)*.5+sin(fl*.071)*.5;
 var r=9.*(.80+.10*v)+3.0*exp(-y*.16)+pul*1.5+n1*8.5+n2*3.4;let end=1-smoothstep(1.4,${BLOW},ts);r*=mix(.80-.32*v,1.,end);r+=5.5*smoothstep(.62,.93,v)*end;r*=sqrt(max(0.,1-pow(max(0.,(v-.86)/.14),2.2)));
 let sw=vec2f(sin(y*.045-ts*5.+sd*7.),cos(y*.038-ts*4.3+sd*5.))*1.7*v*end;return Q(vec3f(cos(a)*r+sw.x,y-2.5,sin(a)*r+sw.y),y);}
fn fell(p:vec3f,k:vec4f,dir:vec2f)->vec3f{if(k.x<.001){return p;}let a=min(k.x*k.x*1.15+k.x*.25,1.75);let c=cos(a);let s=sin(a);let f=dot(p.xz,dir);let sd=dot(p.xz,vec2f(-dir.y,dir.x));let f2=f*c+p.y*s;let y2=p.y*c-f*s;return vec3f(dir.x*f2-dir.y*sd,y2-smoothstep(.9,2.4,k.x)*26.,dir.y*f2+dir.x*sd);}
@vertex fn vs(@location(0)u:vec2f,@builtin(instance_index)ii:u32)->VO{var o:VO;let e=L[${VT}u+ii];let st=e.p.w;if(st<1.5||ii>=u32(L[65].c.x)){o.p=vec4f(0,0,-1,1);return o;}let te=e.c.x+select(0.,${BLOW},st>2.5);let sd=e.c.y;let h=e.c.w;let fa=e.c.z*step(3.5,st);
 let a=u.x*6.2831853;let A=shape(a,u.y,te,h,sd);let B=shape(a+.14,u.y,te,h,sd);let C=shape(a,u.y+.02,te,h,sd);var n=normalize(cross(C.p-A.p,B.p-A.p)+vec3f(0,1e-5,0));
 let di=vec2f(L[70].p.x,L[70].p.y);let k=vec4f(fa,0,0,0);let p=fell(A.p,k,di);n=normalize(fell(A.p+n*.5,k,di)-p);let w=p+e.p.xyz;let r=w-F.cam.xyz;let pr=fell(shape(a,u.y,max(te-F.pcam.w,0.),h,sd).p,vec4f(max(fa-F.pcam.w,0.)*step(1e-4,fa),0,0,0),di)+e.p.xyz;
 o.p=F.vp*vec4f(r,1);o.w=w;o.n=n;o.a=vec4f(u.x,A.y,u.y,A.y-62.*min(te,${BLOW})+sd*300.);o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(pr-F.pcam.xyz,1);o.k=vec4f(st,te,sd,fa);return o;}
@fragment fn fs(i:VO)->GO{let D=length(i.w-F.cam.xyz);let v=normalize(F.cam.xyz-i.w);let px=dpdx(i.w);let py=dpdy(i.w);var fn_=normalize(cross(px,py));fn_=select(fn_,-fn_,dot(fn_,v)<0.);var n=normalize(i.n);n=select(-n,n,dot(n,v)>0.);let te=i.k.y;let A=i.a.x;let fl=i.a.w;let l=log2(max(1.,D*.004));
 let a=textureSampleLevel(tNoise,sR,vec2f(A*2.,fl*.012),l);let b=textureSampleLevel(tNoise,sR,vec2f(A*5.,fl*.034+a.r*.3),l);let c=textureSampleLevel(tNoise,sR,vec2f(A*13.,fl*.11),l);
 if(i.k.x<2.5){ // 噴いている: 明るい芯の上を、冷えかけた黒い膜が引き伸ばされて昇る
  let sk=a.g*.45+b.r*.36+c.b*.19;let cool=smoothstep(.47,.60,sk+.10*smoothstep(.3,1.,i.a.z)-.05);let nv=sat(dot(n,v));var t=mix(.70,1.,pow(nv,.7))-.10*c.g;t=mix(t,.40-.12*c.b,cool*.92);t*=1-.20*smoothstep(1.7,${BLOW},te);return pack(vec3f(.03),1.,n,.6,0.,0.,sat(t),.92,vel(i.c,i.q));}
 // 石の柱: 黒い岩。割れ目の赤が4秒かけて消える
 let ct=te-${BLOW};let ck=abs(fract(b.r*3.1+a.g*2.)-.5);let cr=1-smoothstep(.02,.13,ck);let ho=exp(-ct*.52);let hy=smoothstep(.40,.62,a.g*.5+b.r*.5);var t=max(cr*(.80*ho+.10),(.72-.4*hy)*exp(-ct*1.5));t*=1-.4*c.g;
 n=normalize(n+fn_*.9+(vec3f(b.r,c.g,c.b)-.5)*1.1);let al=mix(vec3f(.030,.027,.028),vec3f(.095,.085,.082),c.r)*(1-.6*cr);return pack(al,.9-.4*cr,n,.72,0.,0.,sat(t),.92,vel(i.c,i.q));}`;
// 飛び散る溶けた塊。時刻と番号だけで場所が決まる
const BLOB=CO+GB+/*wgsl*/`
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)c:vec4f,@location(3)q:vec4f,@location(4)@interpolate(flat)t:vec2f};
const PER=96u;
fn at_(k:u32,te:f32,e:Light)->vec4f{let r=h33(vec3f(f32(k)*1.37,e.c.y*91.,f32(k%7u)*3.1));let r2=h33(r.zxy*37.+f32(k));let t0=r.x*${BLOW}-.02;let t=te-t0;if(t<0.||t>4.2){return vec4f(0,-999,0,0);}let a=r.y*6.2832;let up=mix(26.,78.,r.z)*mix(.75,1.,step(.22,t0));let lat=mix(7.,30.,r2.x*r2.x);let y=up*t-19.*t*t+mix(4.,30.,r2.y)*step(.3,t0);return vec4f(cos(a)*(5.+lat*t),y,sin(a)*(5.+lat*t),t);}
@vertex fn vs(@location(0)p:vec3f,@builtin(instance_index)ii:u32)->VO{var o:VO;let e=L[${VT}u+ii/PER];let k=ii%PER;let st=e.p.w;let te=e.c.x+select(0.,${BLOW},st>2.5);if(ii/PER>=u32(L[65].c.x)||st<1.5||st>3.5||te>5.6){o.p=vec4f(0,0,-1,1);return o;}let q=at_(k,te,e);if(q.y<-3.){o.p=vec4f(0,0,-1,1);return o;}let q0=at_(k,te-.02,e);let r=h33(vec3f(f32(k),e.c.y*13.,2.));
 let vv=(q.xyz-q0.xyz)/.02;let sp=min(length(vv),90.);let d=normalize(vv+vec3f(0,.01,0));let sz=mix(.35,1.9,r.x*r.x*r.x)*smoothstep(0.,.12,q.w)*step(-900.,q0.y);let bump=1+.45*(textureSampleLevel(tNoise,sR,p.xy*.31+r.yz,0.).r-.5)*2.;let al=dot(p,d);let l=(p-d*al)*sz*bump*mix(1.,.72,sat(sp/70.))+d*al*sz*bump*(1+sp*.022);let w=e.p.xyz+q.xyz+l;let R=w-F.cam.xyz;let pw=e.p.xyz+mix(q.xyz,q0.xyz,sat(F.pcam.w/.02)*1.)+l;
 o.p=F.vp*vec4f(R,1);o.w=w;o.n=normalize(p);o.c=F.vpn*vec4f(R,1);o.q=F.pvp*vec4f(pw-F.pcam.xyz,1);o.t=vec2f(mix(.98,.42,sat(q.w*(.30+.25*r.y))),r.z);return o;}
@fragment fn fs(i:VO)->GO{let n=normalize(i.n);let z=textureSampleLevel(tNoise,sR,n.xy*.4+i.t.y,0.);let cool=smoothstep(.46,.60,z.r)*sat((1-i.t.x)*2.4);return pack(vec3f(.03),1.,n,.6,0.,0.,sat(i.t.x*(1-.55*cool)),.92,vel(i.c,i.q));}`;
// 溶岩の幕: 庇の縁から落ちる。重い糸に裂け、間から外の光が見える
const CURT=CO+GB+/*wgsl*/`
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)u:vec4f,@location(2)c:vec4f,@location(3)q:vec4f,@location(4)n:vec3f};
@vertex fn vs(@location(0)p:vec3f,@location(1)u:vec4f,@location(2)n:vec3f)->VO{var o:VO;var w=p;let dr=u.y;let k=sat(dr/12.);let bu=textureSampleLevel(tNoise,sR,vec2f(u.x*.0205+u.z*.37,.23),0.).r;w+=n*smoothstep(0.,26.,dr)*(bu-.42)*30.;w+=n*k*(1.7*sin(u.x*.21+dr*.05-F.cam.w*2.6)+1.1*sin(u.x*.53-dr*.11+F.cam.w*3.7));let r=w-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=w;o.u=u;o.n=n;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(w-F.pcam.xyz,1);return o;}
fn dens(x:f32,dr:f32,ly:f32,l:f32)->vec4f{let tt=sqrt(dr*.11+.4);let T=F.cam.w;let wv=(textureSampleLevel(tNoise,sR,vec2f(x*.006+ly*.4,tt*.3-T*.10),l).g-.5);let sx=x+wv*7.+ly*37.;let a=textureSampleLevel(tNoise,sR,vec2f(sx*.027,tt*.16-T*.054),l);let b=textureSampleLevel(tNoise,sR,vec2f(sx*.093+.2,tt*.24-T*.081+a.r*.03),l);let c=textureSampleLevel(tNoise,sR,vec2f(sx*.31,tt*.42-T*.142),l+.5);let w=textureSampleLevel(tNoise,sR,vec2f(x*.0031+.1,.37+ly*.2),0.).g;return vec4f(a.r*.40+b.g*.36+c.r*.24,w,b.b,c.g);}
@fragment fn fs(i:VO)->GO{let D=length(i.w-F.cam.xyz);let dr=i.u.y;let ly=i.u.z;let x=i.u.x;let l=log2(max(1.,D*.005));let q=dens(x,dr,ly,l);let u=sat(dr/76.);
 // 切れ目(幕が道を横切る所)。縁は垂れた糸でぎざぎざ
 if(i.u.w>.5){let g=L[select(66u,67u,i.u.w>1.5)].p;let e=abs(x-g.x)-g.y+(q.z-.5)*7.;if(e<0.||g.z>.5){discard;}}
 let bu=textureSampleLevel(tNoise,sR,vec2f(x*.0205+ly*.37,.23),0.).r;let th=mix(.33,.455,smoothstep(.02,.8,u))+(q.y-.5)*.30+ly*.05-(bu-.47)*.95*smoothstep(0.,.22,u);if(q.x<th+(ign(i.p.xy)-.5)*.015){discard;}
 let b=sat((q.x-th)/.20);let gx=dens(x+.9,dr,ly,l).x-q.x;let gy=dens(x,dr+1.8,ly,l).x-q.x;
 // 落ちながら表面が冷えて黒い皮になり、引き裂かれて破片になる
 let tt=sqrt(dr*.11+.4);let k1=textureSampleLevel(tNoise,sR,vec2f(x*.17+ly*.3,tt*.40-F.cam.w*.135),l);let k2=textureSampleLevel(tNoise,sR,vec2f(x*.047+.4,tt*.21-F.cam.w*.071),l);let sk=k1.g*.5+k2.r*.38+q.w*.14;let fl=smoothstep(.49,.565,sk)*smoothstep(.02,.22,u);let rim=smoothstep(.43,.49,sk)*(1-fl);
 var t=mix(.34,.86,pow(b,1.7))-.20*u;t*=mix(.72,1.08,smoothstep(.36,.62,bu));t=mix(t,.86,rim*.25*b);t=mix(t,.14+.10*k1.b,fl*.96);let tn=normalize(cross(i.n,vec3f(0,1,0)));let v=normalize(F.cam.xyz-i.w);var n=normalize(i.n*select(-1.,1.,dot(i.n,v)>0.)-tn*gx*11.-vec3f(0,1,0)*gy*6.);return pack(mix(vec3f(.03),vec3f(.055,.048,.047),fl),1.,n,.5,0.,0.,sat(t),.92,vel(i.c,i.q));}`;
// 熱の揺らぎ: 溶岩のすぐ上の低い空気だけで、背景をわずかにずらす
const HAZE=CO+VS_FULL+/*wgsl*/`
@group(1)@binding(0)var tH:texture_2d<f32>;@group(1)@binding(1)var tD:texture_depth_2d;
@fragment fn fs(i:FO)->@location(0)vec4f{let px=vec2i(i.p.xy);let d=textureLoad(tD,px,0);let zs=select(4000.,min(4000.,F.fx2.x/max(d,1e-7)),d>0.);let dir=viewRay(i.uv);let zf=dot(dir,F.cf.xyz);var a=0.;for(var k=0;k<4;k++){let t=(f32(k)+.6)*110.;if(t>zs){break;}let p=F.cam.xyz+dir*t/zf;let q=lavaAt(p);let h=p.y-q.y;a+=q.on*exp(-max(h,0.)/15.)*step(abs(q.u),q.W+20.)*step(-3.,h);}
 let c0=textureLoad(tH,px,0);if(a<.02||zs<60.){return c0;}a=min(a,1.6)*smoothstep(60.,200.,zs);let u=vec2f(dir.x*3.+dir.z*2.,dir.y*7.-F.cam.w*.16);let n=textureSampleLevel(tNoise,sR,u*.9,0.).rg-.5;let m=textureSampleLevel(tNoise,sR,u*3.1+vec2f(0,-F.cam.w*.2),0.).gb-.5;let of_=(n*.0060+m*.0030)*a;let uv=clamp(i.uv+of_,vec2f(.001),vec2f(.999));let d2=textureLoad(tD,vec2i(uv*F.res.xy),0);let z2=select(4000.,F.fx2.x/max(d2,1e-7),d2>0.);return select(c0,textureSampleLevel(tH,sC,uv,0.),z2>90.);}`;
// 帯・円盤・筒・幕の形
const ico=()=>{const t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=Math.hypot(...p);return p.map(x=>x/l)}),f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]],F=[];const mid=(a,b)=>{const p=[0,1,2].map(k=>v[a][k]+v[b][k]),l=Math.hypot(...p);v.push(p.map(x=>x/l));return v.length-1};for(const[a,b,c]of f){const x=mid(a,b),y=mid(b,c),z=mid(c,a);F.push([a,x,z],[b,y,x],[c,z,y],[x,y,z])}return{v:new Float32Array(v.flat()),i:new Uint32Array(F.flat())}};
const BASE=[.30,.44,.62,.56,.24,0,.66]; // 区間ごとの皮の開き
export class Lava{
 constructor(R){this.R=R;this.hd=new Float32Array(8*(SM-HD));this.nv=0;this.vent=[];this.haze=true}
 init(){const R=this.R,g=R.g,C=R.F.course,m=C.main,A=C.AC;
  // 点光源の配列の後ろへ、航路の溶岩を入れる
  R.uL=g.buf((SM+NS)*32,'storage');const x0=at(m,0).x-60,x1=at(m,C.L-1).x+60,dx=(x1-x0)/(NS-1),D=new Float32Array(NS*8);let s=0;const L=C.L-1;
  for(let i=0;i<NS;i++){const x=x0+i*dx;while(s<L&&at(m,s).x<x)s+=2;const a=at(m,Math.min(s,L)),z=zone(a.s??s),w=[62,a.w,118,a.w,Math.max(300,a.w+90),60,a.w+2][zone(s)],off=zone(s)===0?wind(s):zone(s)===2?44*smooth(6500,6900,s):0;const on=smooth(-200,200,s)*(1-smooth(14820,14960,s)*(1-smooth(18640,18760,s)));D.set([a.z+a.hx*off+(x-a.x)*a.hz/(a.hx||1),a.y-a.c,w,s,a.hx,a.hz,SPEED[zone(s)],on],i*8)}
  R.g.d.queue.writeBuffer(R.uL,SM*32,D);this.head=[x0,1/dx,NS,RL,A[0],A[2],CR,1];
  this.tC=g.tex(1024,1024,'rgba8unorm',{storage:true,mips:11});{const l=g.lay('st:rgba8unorm',GPUShaderStage.COMPUTE),p=g.comp(BAKE,[l],'crust'),e=g.d.createCommandEncoder(),c=e.beginComputePass();c.setPipeline(p);c.setBindGroup(0,g.bind(l,this.tC.createView({mipLevelCount:1})));c.dispatchWorkgroups(128,128);c.end();g.d.queue.submit([e.finish()]);g.mips(this.tC)}
  const mb=(v,i,k={})=>({v:g.buf(v.byteLength,'vertex',v),i:g.buf(i.byteLength,'index',i),n:i.length,...k});this.fl=[];
  // 溶岩の帯。区間ごとに分け、600mずつの塊にして見える物だけ描く
  for(let z=0;z<7;z++){if(z===5)continue;const a0=z?Z0[z]:-400,b0=z===6?C.L+290:Z0[z+1]+(z===4?-60:0);for(let a=a0;a<b0;a+=600){const b=Math.min(a+600,b0),v=[],ix=[];let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],n=0;const cols=z===4?12:z===2?6:4,W=lavaW((Z0[z]+Z0[z+1])/2);
    for(let q=a;;q=Math.min(q+(z===4?20:10),b)){const c=at(m,Math.max(0,Math.min(q,L))),ov=q<0?q:q>L?q-L:0,ce=z===0?wind(q):z===2?70:0;for(let k=0;k<=cols;k++){const mo=z===6&&ov>0?smooth(0,200,ov):0,l=ce+(k/cols*2-1)*(W+(mo?MOUTH(ov)+62*smooth(0,110,ov):0)),p=[c.x-c.hz*l+c.hx*ov,c.y-c.c+2.2-.9+(RL-c.y+c.c-.5)*mo/* 火口の池は裂け目の川より8m高いので、出口で川の面を池まで上げる */,c.z+c.hx*l+c.hz*ov];const ed=Math.min(1,Math.min(Math.abs(q-Z0[z]),Math.abs(Z0[z+1]-q))/46);v.push(...p,q,l,c.hx,c.hz,SPEED[z],lerp(BASE[z],.27,mo)+(1-ed)*(z===0&&q<100||z===6&&q>20900||z===4&&q>12e3?0:.75)-.5+.02);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}n++;if(q>=b)break}
    for(let r=0;r<n-1;r++)for(let k=0;k<cols;k++){const o=r*(cols+1)+k;ix.push(o,o+cols+1,o+1,o+1,o+cols+1,o+cols+2)}lo[1]-=3;hi[1]+=6;this.fl.push(mb(new Float32Array(v),new Uint32Array(ix),{lo,hi}))}}
  // 火口の溶岩: 中心から外へ、ゆっくり回る
  {const v=[],ix=[],Nr=10,Na=72;for(let r=0;r<=Nr;r++)for(let k=0;k<=Na;k++){const a=k/Na*6.28319,q=r/Nr*(CR+46);v.push(A[0]+Math.cos(a)*q,RL+1.3,A[2]+Math.sin(a)*q,A[0]+Math.cos(a)*q,A[2]+Math.sin(a)*q,1,0,1.2,.27-.5)}for(let r=0;r<Nr;r++)for(let k=0;k<Na;k++){const o=r*(Na+1)+k;ix.push(o,o+1,o+Na+1,o+1,o+Na+2,o+Na+1)}const q=CR+50;this.fl.push(mb(new Float32Array(v),new Uint32Array(ix),{lo:[A[0]-q,RL-3,A[2]-q],hi:[A[0]+q,RL+6,A[2]+q]}))}
  // 筒
  {const v=[],ix=[],U=40,V=72;for(let y=0;y<=V;y++)for(let x=0;x<=U;x++)v.push(x/U,y/V);for(let y=0;y<V;y++)for(let x=0;x<U;x++){const o=y*(U+1)+x;ix.push(o,o+1,o+U+1,o+1,o+U+2,o+U+1)}this.co=mb(new Float32Array(v),new Uint32Array(ix))}
  {const o=ico();this.bl=mb(o.v,o.i)}
  // 幕。横2枚重ね。[道のり, 落ちた距離, 重なりの番号, 切れ目の番号]
  {const v=[],ix=[];let n=0;const sheet=(N,pt,M,x,ly,gt)=>{const b=n;for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const[p,dr,nn]=pt(i/N,j/M);v.push(...p,x(i/N),dr,ly,gt,...nn);n++}for(let i=0;i<N;i++)for(let j=0;j<M;j++){const o=b+i*(M+1)+j;ix.push(o,o+1,o+M+1,o+1,o+M+2,o+M+1)}};
   const S0=FALL.a-14,S1=FALL.b+10;for(const ly of[0,1])sheet(150,(u,w)=>{const s=lerp(S0,S1,u),a=at(m,s),y0=a.y+66,fl=a.y-a.c,dr=w*(y0-fl),l=FALL.u+5+ly*7+3*Math.sin(s*.021)+1.5*Math.sqrt(dr);return[[a.x-a.hz*l,y0-dr,a.z+a.hx*l],dr,[-a.hz,0,a.hx]]},14,u=>lerp(S0,S1,u),ly,0);
   FALL.gate.forEach(([s],gi)=>{const a=at(m,s),y0=a.y+66,fl=a.y-a.c;for(const ly of[0,1])sheet(26,(u,w)=>{const l=lerp(-78,FALL.u+8,u),dr=w*(y0-fl),q=ly*5+Math.sqrt(dr)*.5;return[[a.x-a.hz*l+a.hx*q,y0-dr,a.z+a.hx*l+a.hz*q],dr,[a.hx,0,a.hz]]},14,u=>lerp(-78,FALL.u+8,u),ly,gi+1)});
   this.cu=mb(new Float32Array(v),new Uint32Array(ix),{});this.cuX=[at(m,S0-900).x,at(m,S1+60).x]}}
 pipes(l0,V6,gt){const g=this.R.g,l=this.l1=g.lay('t');this.g1=g.bind(l,this.tC);const B=(st,...a)=>{let o=0;return[{arrayStride:st,attributes:a.map((f,i)=>{const q={shaderLocation:i,offset:o,format:f===1?'float32':'float32x'+f};o+=f*4;return q})}]};const o={layouts:[l0,l],targets:gt,depth:{}};
  this.pF=g.rend({label:'lava',code:FLOOR,...o,buffers:B(36,3,2,2,2)});this.pC=g.rend({label:'column',code:COLUMN,...o,layouts:[l0],buffers:B(8,2)});this.pB=g.rend({label:'blob',code:BLOB,...o,layouts:[l0],buffers:B(12,3)});this.pU=g.rend({label:'curtain',code:CURT,...o,layouts:[l0],buffers:B(40,3,4,3)});
  this.lH=g.lay('t d');this.pH=g.rend({label:'haze',code:HAZE,layouts:[l0,this.lH],targets:['rgba16float']});for(const x of this.ex||[])x.pipes?.(l0,V6,gt)}
 resize(){const R=this.R;this.gH=R.g.bind(this.lH,R.hdc,R.dp)}
 // 毎コマ。cx=絵の側が用意した値 {vents:[[q,c]…], gate, light, T}
 set(o){const h=this.hd;h.fill(0);h.set(this.head,0);const V=o.vents||[];this.nv=Math.min(V.length,NV);h.set([...(o.bolt||[0,1,0]),o.boltK||0,this.nv,o.pyroS??-1e6,o.glow??1.05,o.open||0],8);(o.gate||[]).forEach((g,i)=>h.set([g.l,g.w,g.gone&&0,0],16+i*8));h.set(o.pyro||[0,-1e5,0,0,0,0,0,0],32);h.set([o.dir?.[0]??1,o.dir?.[1]??0,0,0],48);h.set(o.amb||[1,1,1,1],56);
  for(let i=0;i<this.nv;i++){const[q,c]=V[i],st=c.st,T=st===1?c.T:st===2?BLOW-c.T:st===0?0:(c.ct||0);h.set([q.p[0],q.p[1],q.p[2],st,T,q.sd,st===0?Math.min(1,(c.hot||0)*.8+(c.fl||0)*.35+(c.hl?.55+.25*Math.sin((o.T||0)*14):0)):st===4?(c.fall||0):0,q.h],(VT-HD)*8+i*8)}
  (o.wake||[]).slice(0,8).forEach(([p,r],i)=>h.set([p[0],p[1],p[2],r],(88-HD)*8+i*8));
  this.live=V.slice(0,NV).some(([,c])=>c.st>=2)}
 begin(e,S,vpn){this.R.g.d.queue.writeBuffer(this.R.uL,HD*32,this.hd);for(const x of this.ex||[])x.begin?.(e,S,vpn)}
 shadow(p,i,hit){for(const x of this.ex||[])x.shadow?.(p,i,hit)}
 draw(p,m,n=1){p.setVertexBuffer(0,m.v);p.setIndexBuffer(m.i,'uint32');p.drawIndexed(m.n,n)}
 gbuf(p,vpn){const R=this.R,[x,y,z]=R.cam;p.setPipeline(this.pF);p.setBindGroup(1,this.g1);for(const m of this.fl)if(Math.hypot(Math.max(m.lo[0]-x,x-m.hi[0],0),Math.max(m.lo[2]-z,z-m.hi[2],0))<7000&&R.vis(m.lo,m.hi,vpn,x,y,z))this.draw(p,m);
  if(x>this.cuX[0]&&x<this.cuX[1]){p.setPipeline(this.pU);this.draw(p,this.cu)}
  if(this.live){p.setPipeline(this.pC);this.draw(p,this.co,this.nv);p.setPipeline(this.pB);this.draw(p,this.bl,this.nv*96)}
  for(const x of this.ex||[])x.gbuf?.(p,vpn)}
 after(e,ca){const R=this.R;if(!this.haze)return;e.copyTextureToTexture({texture:R.hdr},{texture:R.hdc},[R.rw,R.rh]);const p=e.beginRenderPass({colorAttachments:[ca(R.hdr,null)]});p.setPipeline(this.pH);p.setBindGroup(0,R.g0);p.setBindGroup(1,this.gH);p.draw(3);p.end()}
 fx(p,B){for(const x of this.ex||[])x.fx?.(p,B)}}
