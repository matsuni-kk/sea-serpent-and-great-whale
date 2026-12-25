// 地下の光・空気・岩。場所の表(mood.js)を、位置から引く地図(tMap)で読む。日差しは天井の穴の形のまま入り、影は本物の影の地図で落とす
import{DAY,FLOOD,M,BOX,MW,SL,wgsl3,wgsl1}from'./mood.js';import{course,holes,Z0,RY,RC}from'./cave.js';import{MATS}from'./mats.js';
const n=x=>{const s=String(+(+x).toFixed(5));return/[.e]/.test(s)?s:s+'.'},v3=a=>`vec3f(${a.map(n).join(',')})`;
const C=course(),HL=holes(C),NH=HL.length,A=C.AC;
// どのシェーダーからも使う: 場所の番号・水面・天井の穴・環境光
export const ZONE=/*wgsl*/`
const ZB=array<f32,8>(${Z0.map(n).join(',')});
${wgsl3('ZUP',M.up)}${wgsl3('ZDN',M.dn)}${wgsl3('ZFG',M.fog)}${wgsl1('ZDE',M.den)}${wgsl1('ZWT',M.wat)}${wgsl1('ZRY',M.ray)}
const ZH=array<vec4f,${NH}>(${HL.map(h=>`vec4f(${h.slice(0,4).map(n).join(',')})`).join(',')});
const DAYV=${v3(DAY)};
// x=飛ぶ線の高さ-768 y=道のり/16 z=横 w=床までの深さ
fn gm(p:vec3f)->vec4f{return textureSampleLevel(tMap,sC,(p.xz-vec2f(${n(BOX[0])},${n(BOX[1])}))/vec2f(${n(BOX[2])},${n(BOX[3])}),0.);}
fn gz(m:vec4f)->f32{let s=m.y*16.;var z=0.;for(var i=1;i<8;i++){z+=smoothstep(ZB[i]-70.,ZB[i]+70.,s);}return min(z,6.999);}
fn zAt(p:vec3f)->f32{return gz(gm(p));}
fn zUp(z:f32)->vec3f{let k=i32(z);return mix(ZUP[k],ZUP[min(k+1,7)],fract(z));}
fn zDn(z:f32)->vec3f{let k=i32(z);return mix(ZDN[k],ZDN[min(k+1,7)],fract(z));}
fn zFg(z:f32)->vec3f{let k=i32(z);return mix(ZFG[k],ZFG[min(k+1,7)],fract(z));}
fn zDe(z:f32)->f32{let k=i32(z);return mix(ZDE[k],ZDE[min(k+1,7)],fract(z));}
fn wlv(m:vec4f)->f32{let z=gz(m);let k=i32(z);let a=ZWT[k];let b=ZWT[min(k+1,7)];return m.x+768.-m.w+mix(a,b,smoothstep(.25,.75,fract(z)));}
fn slitW(s:f32)->f32{return select(${n(SL[0])}+${n(SL[1])}*sin(s/${n(SL[2])}+${n(SL[3])})+${n(SL[4])}*sin(s/${n(SL[5])}),-6.,s<40.||s>2230.);}
fn slitU(s:f32,v:f32)->f32{return (.24*sin(s/330.+.6)+.10)*(v-6.);}
fn zAmb(z:f32,d:vec3f)->vec3f{return mix(zDn(z),zUp(z),smoothstep(-1.,1.,d.y));}
// その点から太陽(または投光器)が見えるか。天井の穴の縁の形がそのまま光の筋になる
fn cloudSh(p:vec3f)->f32{let m=gm(p);let s=m.y*16.;let yl=m.x+768.;
 if(s>${n(Z0[4]-40)}&&s<${n(Z0[5]+60)}){let q=textureSampleLevel(tNoise,sR,vec2f(s*.0016,p.y*.006),1.).r;return F.zone.y*smoothstep(.30,.62,q+.12)*(1-smoothstep(${n(Z0[5]-160)},${n(Z0[5]+40)},s));}
 if(F.zone.x<=0.){return 0.;}
 if(s<${n(Z0[1]+40)}){let q=p+DAYV*((yl+104.-p.y)/DAYV.y);let b=gm(q);let t=b.y*16.;let lf=textureSampleLevel(tNoise,sR,q.xz*.019,1.).r*.6+textureSampleLevel(tNoise,sR,q.xz*.067,1.).g*.4;return F.zone.x*smoothstep(-1.,2.5,slitW(t)*.5+9.-abs(b.z-slitU(t,104.))-smoothstep(.42,.66,lf)*13.);}
 var g=0.;for(var i=0;i<${NH};i++){let h=ZH[i];let o=p.xz-h.xy-DAYV.xz/DAYV.y*(p.y-h.z);if(dot(o,o)<(h.w+6.)*(h.w+6.)){g=max(g,1-smoothstep(h.w*.80,h.w*1.04,length(o)+(textureSampleLevel(tNoise,sR,o*.012+h.xy*.01,2.).r-.5)*h.w*.5));}}return F.zone.x*g;}
fn farSh(p:vec3f)->f32{return 1.;}
fn skyVis(p:vec3f)->f32{return 1.;}
fn cave(p:vec3f)->f32{return 0.;}
`;
const AERIAL=/*wgsl*/`
// 天窓から落ちる光の柱。視線と斜めの筒の交わりを画素ごとに解く。筒の断面で決まる濃淡がそのまま光の筋になる
fn beams(rp:vec3f)->vec3f{if(F.zone.x<=0.){return vec3f(0.);}let L_=length(rp);let d=rp/max(L_,.001);let K=DAYV.xz/DAYV.y;let od=d.xz-K*d.y;let a=max(dot(od,od),1e-5);var s=0.;let j=ign(vec2f(d.x*811.+d.y*613.,d.z*977.+d.y*389.)*37.);
 for(var i=0;i<${NH};i++){let h=ZH[i];let R=h.w*.98;let o0=F.cam.xz-h.xy-K*(F.cam.y-h.z);let b=dot(o0,od);let q=b*b-a*(dot(o0,o0)-R*R);if(q<=0.){continue;}let sq=sqrt(q);var t0=max((-b-sq)/a,0.);var t1=min((-b+sq)/a,L_);if(d.y>.001){t1=min(t1,(h.z+5.-F.cam.y)/d.y);}if(t1<=t0){continue;}
  var g=0.;for(var k=0;k<5;k++){let t=mix(t0,t1,(f32(k)+j)/5.);let o=o0+od*t;let e=length(o)/R;let y=F.cam.y+d.y*t;let n1=textureSampleLevel(tNoise,sR,o*.0125+vec2f(F.cam.w*.0016,f32(i)*.37),0.).r;let n2=textureSampleLevel(tNoise,sR,o*.041+vec2f(f32(i)*.21,-F.cam.w*.003),0.).g;let n3=textureSampleLevel(tNoise,sR,o*.15+vec2f(.4,f32(i)*.13),0.).b;let hz=textureSampleLevel(tVol,sR,(F.cam.xyz+d*t)*.011+vec3f(0.,F.cam.w*.008,0.),0.).g;
   g+=(1-smoothstep(.62,1.,e+(n1-.5)*.55))*mix(.06,1.15,smoothstep(.40,.62,n1*.42+n2*.36+n3*.22))*mix(.55,1.35,hz)*exp(-max(h.z-y,0.)/150.)*smoothstep(h.z+6.,h.z-22.,y+(n1-.5)*26.);}
  s+=g/5.*(1-exp(-(t1-t0)*.0125*min(1.,30./R)))*(.55+.75*pow(sat(dot(d,DAYV)*.5+.5),3.));}
 return F.sunc.rgb*vec3f(.80,1.,1.24)*(F.zone.x*s*.145);}
fn aerial(col:vec3f,rp:vec3f)->vec3f{let d=length(rp);let za=gz(gm(F.cam.xyz+rp*.9));let zb=gz(gm(F.cam.xyz+rp*.4));let fg=mix(zFg(za),zFg(zb),.45);let T=exp(-vec3f(1.10,1.,.90)*d*mix(zDe(za),zDe(zb),.5));return col*T+fg*(1-T)+beams(rp);}`;
export function common(c,{swap}){c=swap(c,'cave','');c=swap(c,'cloudSh','');c=swap(c,'farSh','');c=swap(c,'skyVis','');return swap(c,'aerial',ZONE+AERIAL)}
// ---- 位置の地図: 航路のいちばん近い所の [高さ, 道のり, 横, 床までの深さ] ----
const PL=(()=>{const m=C.main,o=[];for(let i=0;i<m.N;i+=10)o.push([m.x[i],m.z[i],m.y[i],i*8,m.c[i]]);const e=m.N-1;o.push([m.x[e],m.z[e],m.y[e],e*8,m.c[e]]);return o})();
const MAPB=/*wgsl*/`@group(0)@binding(0)var<storage,read> H:array<f32>;@group(0)@binding(1)var o:texture_storage_2d<rgba16float,write>;@group(0)@binding(2)var<uniform> U:array<vec4f,2>;
const PN=${PL.length};var<private> PA:array<vec4f,${PL.length}>=array<vec4f,${PL.length}>(${PL.map(p=>`vec4f(${n(p[0])},${n(p[1])},${n(p[2])},${n(p[3])})`).join(',')});var<private> PC:array<f32,${PL.length}>=array<f32,${PL.length}>(${PL.map(p=>n(p[4])).join(',')});
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)g:vec3u){if(any(vec2f(g.xy)>=U[0].xy)){return;}let p=vec2f(${n(BOX[0])},${n(BOX[1])})+(vec2f(g.xy)+.5)*vec2f(${n(BOX[2])},${n(BOX[3])})/U[0].xy;var b=1e12;var r=vec4f(0.);
 for(var i=0;i<PN-1;i++){let A=PA[i];let B=PA[i+1];let d=B.xy-A.xy;let t=clamp(dot(p-A.xy,d)/dot(d,d),0.,1.);let q=p-A.xy-d*t;let D=dot(q,q);if(D<b){b=D;let h=normalize(d);r=vec4f(mix(A.z,B.z,t)-768.,mix(A.w,B.w,t)/16.,-(p.x-A.x)*h.y+(p.y-A.y)*h.x,mix(PC[i],PC[i+1],t));}}
 let c=p-vec2f(${n(A[0])},${n(A[2])});if(length(c)<${n(RC-22)}){r=vec4f(${n(RY-768)},${n((C.L+500)/16)},length(c),112.);}
 textureStore(o,g.xy,r+vec4f(H[0]*0.));}`;
// ---- 影: 光の入り口より上の岩は影を落とさない(穴の外の岩が全部を覆ってしまうため) ----
const CUT=/*wgsl*/`
fn cutP(p:vec3f)->bool{let m=gm(p);let v=p.y-m.x-768.;let z=gz(m);let H=array<f32,8>(60.,46.,26.,104.,58.,30.,30.,150.);if(z>3.5&&z<4.5&&abs(m.z)>116.){return true;}return v>H[i32(z+.5)];}
fn sp(r:vec3f)->vec4f{var q=F.cas[C.x]*vec4f(r,1);if(cutP(r+F.cam.xyz)){q.z=-1.;}return q;}`;
// ---- 岩肌。場所ごとに 地層の色・濡れ・苔・石灰の流れ・掘った跡 を変える ----
export const ROCKC=/*wgsl*/`
// 割れ岩: 空間をばらけた点の「いちばん近い点」で多面体に分け、面ごとに向きと明るさを変える。境目はまっすぐな平面どうしの折れ目になる。返す値=(面ごとの乱数, 折れ目までの距離m)
const RJ=array<f32,8>(.92,.50,.62,.92,.86,.75,.70,.80);
fn fct(p:vec3f,H:f32,sd:f32)->vec4f{let q=p/H*vec3f(1.,1.55,1.)+sd*7.31;let b=floor(q-.5);var d1=9.;var d2=9.;var c1=vec3f(0.);var c2=vec3f(0.);var r1=vec3f(0.);
 for(var i=0;i<8;i++){let g=b+vec3f(f32(i&1),f32((i>>1)&1),f32(i>>2));let r=h33(g+sd*3.7);let c=g+.14+.72*r;let e=q-c;let d=dot(e,e);if(d<d1){d2=d1;c2=c1;d1=d;c1=c;r1=r;}else if(d<d2){d2=d;c2=c;}}
 return vec4f(r1-.5,dot(q-.5*(c1+c2),normalize(c1-c2+vec3f(1e-4,0.,0.)))*H);}
struct Rk{c:vec3f,n:vec3f,ao:f32};
fn chunk(c0:vec3f,n0:vec3f,ng:vec3f,p0:vec3f,D:f32,k:f32)->Rk{var o:Rk;let p=p0+(textureSampleLevel(tVol,sR,p0*.0075,0.).rgb-.5)*7.;let g=fct(p,25.,9.);let a=fct(p,8.6,1.);
 // 面の向きは、もとの面から大きく外れない範囲で傾ける(手前へ倒れた面は明るく、奥へ倒れた面は暗い)
 var t=g.xyz*.95+a.yzx*.75;t-=ng*dot(t,ng)*.6;var n=normalize(n0+t*k);var c=c0*mix(1.,mix(.66,1.36,g.x+.5)*mix(.78,1.24,a.y+.5),k);
 let wg=.22+D*.0010;let wa=.12+D*.0009;let lg=(1-smoothstep(wg*.4,wg*1.8,g.w))*k;let la=(1-smoothstep(wa*.4,wa*1.8,a.w))*k*smoothstep(-.15,.20,g.z);
 c*=(1-.52*lg)*(1-.42*la);var ao=mix(1.,mix(.66,1.,smoothstep(0.,4.5,g.w))*mix(.74,1.,smoothstep(0.,1.7,a.w)),k);
 c*=1+.34*k*smoothstep(wa*1.6,wa*2.6,a.w)*(1-smoothstep(wa*3.,wa*6.,a.w))*smoothstep(-.1,.5,n0.y+.25); // 上を向いた角は擦れて明るい
 if(D<300.){let f=(1-smoothstep(120.,300.,D))*k;let b=fct(p+37.,2.9,5.);let wb=.05+D*.0008;let lb=(1-smoothstep(wb*.4,wb*1.8,b.w))*f*smoothstep(-.10,.25,a.z);c*=mix(1.,mix(.84,1.16,b.x+.5),f)*(1-.34*lb);var u=b.yzx*.55;u-=ng*dot(u,ng)*.6;n=normalize(n+u*f);ao*=1-.2*lb;}
 o.c=c;o.n=n;o.ao=ao;return o;}
${wgsl3('RA',M.r0)}${wgsl3('RB',M.r1)}${wgsl3('RD',M.r2)}${wgsl1('RW',M.wet)}${wgsl1('RM',M.moss)}${wgsl1('RF',M.flow)}${wgsl1('RQ',M.cut)}
fn strata(p:vec3f,z:f32,nz:f32,nm:f32)->vec3f{let k=i32(z+.5);let y=p.y+nz*34.+nm*8.+(p.x*.05-p.z*.03);let b1=textureSampleLevel(tNoise,sR,vec2f(y*.0061,.13+z*.07),0.).r;let b2=textureSampleLevel(tNoise,sR,vec2f(y*.021,.71),0.).g;let b3=textureSampleLevel(tNoise,sR,vec2f(y*.071,.37),1.).b;
 var c=mix(RB[k],RA[k],smoothstep(.44,.58,b1*.7+b2*.3));c=mix(c,RD[k],smoothstep(.54,.66,b2)*.85);return c*mix(.78,1.16,smoothstep(.35,.65,b3));}`;
const FS=/*wgsl*/`@fragment fn fs(i:VO)->GO{
 let p=i.w;let px=dpdx(p);let py=dpdy(p);let D=length(p-F.cam.xyz);
 var fn_=normalize(cross(px,py));fn_=select(fn_,-fn_,dot(fn_,i.n)<0.);var n=normalize(normalize(i.n)+fn_*.60*(1-smoothstep(500.,1600.,D)));
 let m=gm(p);let z=gz(m);let kz=i32(z+.5);let v=p.y-m.x-768.;
 let nz=textureSampleLevel(tNoise,sR,p.xz*.0023,0.);let nm=textureSampleLevel(tNoise,sR,vec2f(p.x+p.z*.6,p.y*1.7)*.009,0.);let nf=textureSampleLevel(tNoise,sR,p.xz*.021,0.);
 let a=tri(0,p,n,px,py,vec2f(41.,37.),1.0);let b=tri(0,p*vec3f(-1,1,-1)+vec3f(13,7,3),n*vec3f(-1,1,-1),px*vec3f(-1,1,-1),py*vec3f(-1,1,-1),vec2f(103.,88.),1.05);let bn=b.n*vec3f(-1,1,-1);
 let sw=smoothstep(.36,.64,nm.b+(b.h-a.h)*.55+(nz.g-.5)*.5);var tx=mix(a.c,b.c,sw);var h=mix(a.h,b.h,sw);var N=normalize(mix(a.n,bn,sw)+(bn-n)*.45*(1-sw));tx*=mix(1.,smoothstep(.0,.75,b.h)*1.25+.25,.55*(1-sw));
 if(D<340.){let d=tri(0,p+vec3f(5,2.3,9),n,px,py,vec2f(11.3,9.1),.5);let f=1-smoothstep(110.,340.,D);tx*=mix(1.,lum(d.c)*3.3,.42*f);h=mix(h,d.h,.25*f);N=normalize(N+(d.n-n)*.55*f);}
 let gr=pow(lum(tx)*2.6,.88);var c=strata(p,z,nz.r-.5,nm.g-.5)*gr*mix(vec3f(1.),tx/max(lum(tx),.02),.35);
 var rough=.88-h*.12;var ao=i.ao*mix(.34,1.,sat(h*1.9));var em=0.;
 {let q=chunk(c,N,n,p,D,RJ[kz]*(1-smoothstep(.80,.95,n.y)*.7));c=q.c;N=q.n;ao*=q.ao;}
 // 石灰の流れ: 壁を伝って垂れた白い膜。床では段になる
 let fl=RF[kz];if(fl>.02){let u=p.x-p.z;let a1=textureSampleLevel(tNoise,sR,vec2f(u*.017,p.y*.0021),0.).b;let a2=textureSample(tNoise,sR,vec2f(u*.071,p.y*.0068)).g;let k=smoothstep(.50,.66,a1*.62+a2*.40+(nm.r-.5)*.25)*fl*smoothstep(.95,.5,abs(n.y));let dr=textureSample(tNoise,sR,vec2f(u*.23,p.y*.013)).r;
  c=mix(c,mix(vec3f(.52,.45,.34),vec3f(.80,.77,.69),dr)*(.62+.45*h),k*.88);rough=mix(rough,.34,k*.8);N=normalize(mix(N,n,k*.55));ao=mix(ao,i.ao,k*.6);}
 // 掘った跡: 水平の段と、発破の縦穴
 let ct=RQ[kz];if(ct>.02&&abs(n.y)<.6){let y=v+(nf.r-.5)*2.;let g1=abs(fract(y/6.)-.5)*2.;let lat=p.x*fn_.z-p.z*fn_.x;let hl=(1-smoothstep(.05,.13,abs(fract(lat/2.6)-.5)*2.))*step(.42,textureSampleLevel(tNoise,sR,vec2f(floor(lat/2.6)*.13,floor(y/6.)*.21),0.).r)*(1-smoothstep(160.,420.,D));c*=1-ct*(.42*smoothstep(.86,.98,g1)+.38*hl);c+=RA[kz]*.10*ct*smoothstep(.18,.0,g1);}
 // 平らな面には砂利と粉が溜まる
 let fl_=smoothstep(.55,.82,n.y+(nf.r-.5)*.34+(h-.5)*.22);if(fl_>.01){let g=tri(1,p,n,px,py,vec2f(17),.9);let g2=tri(1,p+31.,n,px,py,vec2f(67),.7);let gc=mix(lum(g.c),lum(g2.c),.45)*2.6*mix(mix(RB[kz],RA[kz],nf.g),vec3f(.40,.39,.37)*(.7+.6*nz.g),.55*RQ[kz])*.82;let k=sat(fl_*1.6-(h-g.h)*.8);c=mix(c,gc,k*.85);N=normalize(mix(N,normalize(g.n+g2.n),k*.8));rough=mix(rough,.94,k);ao=mix(ao,i.ao*mix(.7,1.,g.h),k*.7);}
 // 苔: 光の入る所の上を向いた面と、水の染みる筋
 let mo=RM[kz];if(mo>.02){let ms=textureSample(tNoise,sR,p.xz*.09+p.y*.05);let k=mo*smoothstep(.10,.75,n.y+(nf.b-.5)*1.3+(ms.g-.5)*.8)*smoothstep(.40,.58,nz.b*.5+nm.b*.5);c=mix(c,mix(vec3f(.055,.070,.022),vec3f(.17,.165,.050),ms.r)*(.7+.8*ms.g),k*.9);rough=mix(rough,.95,k);N=normalize(mix(N,n,k*.4));}
 // 水の染み
 let we=RW[kz];let st=textureSampleLevel(tNoise,sR,vec2f((p.x-p.z)*.013,p.y*.0019),0.).b;let stf=textureSample(tNoise,sR,vec2f((p.x-p.z)*.061,p.y*.0063)).r;var w=we*smoothstep(.50,.66,st*.66+stf*.36)*smoothstep(.8,.2,n.y);
 let wl=wlv(m);let hw=p.y-wl;w=max(w,step(-30.,hw)*(1-smoothstep(.6,3.8+nf.g*3.,hw)));c*=mix(1.,.40,w);rough=mix(rough,.17+.20*h,w*.9);
 // 水ぎわの白い線
 c=mix(c,vec3f(.60,.57,.50),(1-smoothstep(.10,.55,abs(hw-3.4-nf.g*1.6)))*.5*step(wl,m.x+740.));
 // 暗がり: 天井と壁の高い所に、糸を垂らす虫の灯
 if(z>1.5&&z<2.5&&n.y<.35){var e=0.;for(var q=0;q<2;q++){let sc=select(2.6,6.1,q==1);let P=p/sc+f32(q)*3.7;let ce=floor(P);let r3=h33(ce);let d=length((fract(P)-.2-.6*r3)*sc);let den=smoothstep(.36,.58,textureSampleLevel(tVol,sR,p*.0062,0.).g+(.35-n.y)*.10+.03*v*.05);let pxs=D*.0011;let R=max(select(.12,.24,q==1),pxs*1.05);let on=step(1-.92*den,fract(r3.x*7.13+r3.z*3.1));e+=on*(1-smoothstep(R*.4,R,d))*min(1.,select(.12,.24,q==1)*2.4/R)*(.4+1.4*r3.y*r3.y)*(.75+.25*sin(F.cam.w*(.6+r3.x)+r3.y*30.));}if(e>.02){c=mix(c,vec3f(.70,.86,1.),sat(e*2.));em=e*40.;}}
 return pack(c,ao,N,rough,0.,em,0.,0.,vel(i.c,i.q));}`;
// ---- 光 ----
const LIT=/*wgsl*/`fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{
 // 前照灯: 自機の少し前から進む向きへ広がる白い光。暗い所だけ強い
 let zq=gz(gm(p));let dk=mix(1.,.30,F.zone.z)*(1.+1.2*(1-smoothstep(0.,.3,F.zone.z)));let o=F.jet.xyz+F.jetu.xyz*2.;let q=o-p;let d=length(q);let l=q/max(d,.1);let sp=smoothstep(.55,.97,dot(-l,F.jetf.xyz));let E=vec3f(.86,.93,1.04)*(sp*4300.*dk/(d*d+3600.)*exp(-d*.0026));let x=sat(dot(n,l));var c=E*(df/PI*x+ggx(n,v,l,max(r,.22),f0)*.7)*ao;
 // 日だまりの照り返し: 天窓の真下の明るい床が、まわりの岩を下から照らす
 if(F.zone.x>0.){let m=gm(p);for(var i=0;i<${NH};i++){let h=ZH[i];if(abs(h.x-p.x)>260.||abs(h.y-p.z)>260.){continue;}let fy=m.x+768.-m.w+3.;let b=vec3f(h.x+DAYV.x/DAYV.y*(fy-h.z),fy,h.y+DAYV.z/DAYV.y*(fy-h.z));let e=b-p;let d2=dot(e,e);let k=F.zone.x*h.w*h.w*.55/(d2+h.w*h.w*1.4);c+=df*F.sunc.rgb*k*sat(dot(n,e/sqrt(d2))*.6+.4)*ao*vec3f(.34,.35,.33);}}
 return c;}`;
const DENS=/*wgsl*/`fn dens(p:vec3f,cv:f32)->f32{let m=gm(p);let z=gz(m);let n1=textureSampleLevel(tVol,sR,p*vec3f(.0031,.0062,.0031)+vec3f(F.cam.w*.004,0,F.cam.w*.003),0.);let n2=textureSampleLevel(tVol,sR,p*.0125+vec3f(0,F.cam.w*.01,0),0.);let k=smoothstep(.36,.74,n1.r*.75+n2.g*.28);let hw=p.y-wlv(m);let mist=exp(-max(hw,0.)/7.)*smoothstep(-20.,0.,hw)*step(-50.,ZWT[i32(z+.5)]);return zDe(z)*(.55+1.9*k)+.0042*mist*k;}`;
export function shader(name,c,h){const{swap,rep,has}=h;
 if(name==='BAKE_SKY'){const i=c.indexOf('@compute');return c.slice(0,i)+`@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);let k=d.y*.5+.5;let c=mix(vec3f(.040,.040,.044),vec3f(.070,.085,.105),k);textureStore(o,i.xy,f,vec4f(c+hold(d)*0.,1));}
fn hold(d:vec3f)->vec3f{return textureSampleLevel(tV,s,d,0.).rgb+textureSampleLevel(tN,s,d.xz,0.).rgb+vec3f(U[0].w);}`}
 if(name==='BAKE_MAP')return MAPB;
 if(/fn cave\(/.test(c))c=common(c,h);
 if(name==='SHADOW')c=swap(c,'sp',CUT);
 if(name==='LIGHT'){
  // 穴の外は、かすんだ明るい空
  c=swap(c,'skyCol',`fn skyCol(dir:vec3f,uv:vec2f)->vec3f{let k=sat(dot(dir,DAYV));let f=fog(uv,500.);return (vec3f(1.15,1.28,1.42)*(1.6+2.2*k*k*k)*smoothstep(-.1,.5,dir.y))*max(F.zone.x,.15)*f.a+f.rgb+beams(dir*700.);}`);
  c=swap(c,'bounceK',`fn bounceK(p:vec3f)->vec3f{return vec3f(0.);}`);c=swap(c,'stageLit',LIT);
  c=rep(c,'let irr=textureSampleLevel(tIrr,sC,n,0.).rgb*warm;','let zq_=zAt(p);let irr=zAmb(zq_,n);');
  c=rep(c,'var sp=textureSampleLevel(tSpec,sC,R,r*5.).rgb*mix(sv,1.,sat(R.y)*.35*(1-cv));','var sp=zAmb(zq_,R)*1.15;')}
 if(name==='FROX'){c=swap(c,'dens',DENS);c=rep(c,'*cloudSh(p);}let mu','*cloudSh(p)*ZRY[i32(zAt(p)+.5)];}let mu');c=rep(c,'w*w/(r2+30.)*.08;','w*w/(r2+60.)*.026;');c=rep(c,'var L_=F.sunc.rgb*s*ph','var L_=F.sunc.rgb*vec3f(.80,1.,1.24)*s*ph');
  c=rep(c,'textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*.15*(.12+.88*vis)*mix(vec3f(1),vec3f(.98,.74,.55),redz(p)*(1-vis))*(1-cv)+caveA(p)*.30*cv','zFg(gz(gm(p)))*.55')}
 // 目の慣れを弱める。灯した時と消えた時の差を画面に残す
 // 煙と土ぼこり: 狭い穴の中では、近くの爆発の灯で真っ白に飛ぶ。明るさに頭打ちを付けて、煙の形を残す
 if(name==='PDRAW')c=rep(c,'c+=i.c.rgb*L[k].c.rgb*w*w/(r2+60.)*.10;}','c+=i.c.rgb*L[k].c.rgb*w*w/(r2+60.)*.10;}{let pk=max(c.r,max(c.g,c.b));c/=1.+max(0.,pk-.30)*2.0;}');
 if(name==='FINAL')c=rep(c,'c*=E[0]*F.ex[1].z;','c*=mix(1.45,clamp(E[0],.4,2.6),.18)*F.ex[1].z;');
 if(name==='PROPS')c=rep(c.replace('@fragment fn fs(i:VO)->GO{',()=>ROCKC+MATS.fns+'@fragment fn fs(i:VO)->GO{'),' else if(m==20||m==21){',MATS.sel+' else if(m==20||m==21){');
 if(name==='TERRAIN')c=swap(c,'fs',ROCKC+FS);
 return c}
