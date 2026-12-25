// 氷の面の表面と光(WGSL)。磨かれた青い氷=弾が跳ねる面。白い雪と荒れた氷=跳ねない面
import{course,FACES,ROOF,place,hole}from'./plan.js';import{MAP}from'./mapbox.js';
const C=course(),fx=v=>{const s=(+v).toFixed(2);return s},L=C.lake;
// 鏡面の帯を 24m ごとの線分にする: 始点xz 終点xz と、帯の上端の高さ
const seg=(()=>{const A=[];for(const q of FACES){const n=Math.ceil((q.s1-q.s0)/24);for(let i=0;i<n;i++){const a=q.s0+(q.s1-q.s0)*i/n,b=q.s0+(q.s1-q.s0)*(i+1)/n,P=s=>{const w=wid(s)+7;return place(C.main,s,q.sd*w,q.v1)},p=P(a),r=P(b),dn=(k)=>k<1?52:k<2?14:0;A.push([p[0],p[2],r[0],r[2],p[1]-5-dn(Math.min(i,n-i)),r[1]-5-dn(Math.min(i+1,n-i-1))])}}return A})();
function wid(s){const m=C.main,i=Math.min(m.N-1,Math.max(0,Math.round(s/8)));return m.w[i]}
// 氷の洞の中心線。線分ごとに 始点xz 終点xz と、飛ぶ高さ
const cav=ROOF.filter(q=>q[1]-q[0]>200).map(([a,b])=>{const A=[],n=6;for(let i=0;i<n;i++){const p=place(C.main,a+(b-a)*i/n,0,0),q=place(C.main,a+(b-a)*(i+1)/n,0,0);A.push([p,q])}return A});
// 天窓の真下。落ちて来る昼の光で、床と霧が丸く明るむ
const HL=ROOF.filter(q=>q[1]-q[0]>200).flatMap(([a,b])=>{const A=[];for(let c=a+190,i=0;c<b-90;c+=236,i++)A.push(place(C.main,c,i%2?9:-11,0));return A});
// 定数の表を添字で引くと、画素ごとに表を写す分だけ重くなる。だから全部を1行ずつ書き並べる(2026-12-26 の測定で1コマ約5ミリ秒)
const CAVEA=/*wgsl*/`fn cvH(p:vec3f,h:vec3f)->f32{let d=p-h;let r=length(d.xz)/(17.+.16*max(70.-d.y,0.));return exp(-r*r*1.7)*smoothstep(110.,60.,d.y);}
fn caveA(p:vec3f)->vec3f{return vec3f(.024,.170,.232)+vec3f(1.90,1.92,1.74)*(${HL.map(q=>`cvH(p,vec3f(${q.map(fx)}))`).join('+')});}`;
const CAVE=/*wgsl*/`fn cvS(p:vec3f,a:vec2f,u:vec2f,l:f32,y0:f32,dy:f32)->f32{let k=clamp(dot(p.xz-a,u)*l,0.,1.);return (1-smoothstep(44.,74.,length(p.xz-a-u*k)))*(1-smoothstep(92.,112.,p.y-y0-dy*k));}
fn cave(p:vec3f)->f32{var r=0.;${cav.map(A=>`if(length(p.xz-vec2f(${fx(A[3][0][0])},${fx(A[3][0][2])}))<620.){${A.map(([a,b])=>{const x=b[0]-a[0],z=b[2]-a[2];return`r=max(r,cvS(p,vec2f(${fx(a[0])},${fx(a[2])}),vec2f(${fx(x)},${fx(z)}),${(1/(x*x+z*z)).toFixed(9)},${fx(a[1])},${fx(b[1]-a[1])}));`}).join('')}}`).join('')}return r*.92;}`;
// 遠くの地図: x=一番上の高さ y=影の高さ z=空の見え方 w=磨かれた帯の上端(無ければ -999)
export const mapCode=(c,{swap,rep})=>{c=rep(c,'fn hh(p:vec2f)->f32{',`const SA=array<vec4f,${seg.length}>(${seg.map(q=>`vec4f(${q.slice(0,4).map(fx)})`).join(',')});const SB=array<vec2f,${seg.length}>(${seg.map(q=>`vec2f(${fx(q[4])},${fx(q[5])})`).join(',')});
fn band(p:vec2f)->f32{var o=-999.;for(var i=0;i<${seg.length};i++){let a=SA[i];let u=a.zw-a.xy;let k=dot(p-a.xy,u)/dot(u,u);if(k<-.02||k>1.02){continue;}let d=length(p-a.xy-u*k);if(d<19.){o=max(o,mix(SB[i].x,SB[i].y,k));}}return o;}
fn hh(p:vec2f)->f32{`);return rep(c,'vec4f(h0,s,v0/12.,v1/12.)',`vec4f(h0,s,v0/12.,band(vec2f(${fx(MAP.box[0])},${fx(MAP.box[1])})+p*c))`)};
const LIB=/*wgsl*/`
const LK=vec4f(${fx(L[0])},${fx(L[1])},${fx(L[2])},${fx(L[3])});
fn lakeD(p:vec2f)->f32{let u=LK.zw-LK.xy;let k=clamp(dot(p-LK.xy,u)/dot(u,u),0.,1.);return length(p-LK.xy-u*k);}
const WD=vec2f(.349,.937);const WP=vec2f(-.937,.349);
fn bandTop(p:vec3f)->f32{return textureSampleLevel(tMap,sC,mapUV(p),0.).w;}
`;
const SURF=/*wgsl*/`${LIB}
struct M{c:vec3f,n:vec3f,r:f32,ao:f32,tr:f32,id:f32};
fn ng(uv:vec2f,dx:vec2f,dy:vec2f)->vec4f{return textureSampleGrad(tNoise,sR,uv,dx,dy);}
// 高さの模様から傾きを出す。遠くでは模様ごと平らになる
fn gr(uv:vec2f,dx:vec2f,dy:vec2f)->vec3f{let e=2./512.;let h=ng(uv,dx,dy).r;return vec3f(ng(uv+vec2f(e,0),dx,dy).r-h,ng(uv+vec2f(0,e),dx,dy).r-h,h)/vec3f(e,e,1.);}
fn vor(q:vec2f)->vec4f{let g=floor(q);let f=fract(q);var m=9.;var mr=vec2f(0);var mg=vec2f(0);for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){let k=vec2f(f32(i),f32(j));let o=vec2f(h21(g+k),h21(g+k+37.7))*.86+.07;let r=k+o-f;let d=dot(r,r);if(d<m){m=d;mr=r;mg=k;}}}var e=9.;for(var j=-2;j<=2;j++){for(var i=-2;i<=2;i++){let k=mg+vec2f(f32(i),f32(j));let o=vec2f(h21(g+k),h21(g+k+37.7))*.86+.07;let r=k+o-f;let d=r-mr;if(dot(d,d)>1e-5){e=min(e,dot(.5*(mr+r),normalize(d)));}}}return vec4f(e,h21(g+mg+5.3),mr);}
// 雪。風が削った筋を3つの大きさで重ねる
fn snowS(p:vec3f,px:vec3f,py:vec3f,n:vec3f,D:f32,ao:f32)->M{
 let a=vec2f(dot(p.xz,WD),dot(p.xz,WP));let ax=vec2f(dot(px.xz,WD),dot(px.xz,WP));let ay=vec2f(dot(py.xz,WD),dot(py.xz,WP));
 let bend=textureSampleLevel(tNoise,sR,p.xz*.0032,0.);let w=vec2f(0,(bend.r-.5)*15.);
 let s0=vec2f(.0075,.021);let s1=vec2f(.017,.088);let s2=vec2f(.052,.155);
 let g0=gr((a+w)*s0,ax*s0,ay*s0);let g1=gr((a+w)*s1+.31,ax*s1,ay*s1);let q2=textureSampleGrad(tN,sR,(a+w)*s2,1,ax*s2,ay*s2);let g2=(q2.xy-.5)*2.;
 let k=smoothstep(.36,.60,bend.g);
 let fl_=smoothstep(.925,.992,n.y);let cm_=smoothstep(.40,.60,textureSampleLevel(tNoise,sR,p.xz*.0013+.37,0.).r);var g=g0.xy*s0*4.6+g1.xy*s1*mix(.07,.62,k)*mix(.28,1.,cm_)*mix(.16,1.,fl_)*(1.+smoothstep(.45,.62,g1.z))+vec2f(g2.x*.35,g2.y)*mix(.05,.24,k);let sm_=smoothstep(.43,.58,textureSampleLevel(tNoise,sR,p.xz*vec2f(.0046,.0061)+.83,0.).b);g*=mix(mix(.16,1.,sm_),1.,fl_);g=clamp(g,vec2f(-.8),vec2f(.8));
 let up=smoothstep(.25,.7,n.y);let N=normalize(n-vec3f(WD.x*g.x+WP.x*g.y,0.,WD.y*g.x+WP.y*g.y)*up);
 let h=g1.z*.55+q2.z*.45;var c=mix(vec3f(.66,.75,.86),vec3f(.91,.92,.93),smoothstep(.28,.62,h));
 // 風で磨かれた硬い雪は少し暗く青い
 let crust=smoothstep(.55,.70,bend.b+(h-.5)*.5);c=mix(c,vec3f(.52,.67,.80),crust*.6);
 // 粒のきらめき。近くだけ、日の側で光る向きの粒が点になって光る
 var rg_=mix(.80,.42,crust);var N2=N;if(D<120.){let cs=max(.10,D*.0016);var q=floor(p.xz/cs);q-=floor(q/2048.)*2048.;let r1=h21(q);if(r1>.978){let hv=normalize(F.sun.xyz-(p-F.cam.xyz)/D);let r2=vec2f(h21(q+7.1),h21(q+13.7))-.5;let gl=(1-smoothstep(60.,120.,D))*up;N2=normalize(mix(N,normalize(hv+vec3f(r2.x,0.,r2.y)*1.1),gl*.8));rg_=mix(rg_,.16,gl);}}
 // 風に掃かれて出た、古い氷の床。暗い灰青で、白いひびが走る
 if(p.y>33.){let b0=textureSampleLevel(tNoise,sR,p.xz*.0083+.7,0.);let q=smoothstep(.555,.600,b0.r*.62+g1.z*.22+q2.z*.16)*smoothstep(.94,.985,n.y);if(q>.01){let u=vor((p.xz+(b0.gb-.5)*26.)/9.5);let fw=D*.0010/9.5;let ln=(1-smoothstep(.010+fw,.030+fw*2.,u.x))*step(.35,u.y)*min(1.,.02/max(fw,.02));var ci=mix(vec3f(.085,.235,.345),vec3f(.24,.45,.57),b0.b*.6+u.y*.4);ci=mix(ci,vec3f(.70,.82,.89),ln*.7);c=mix(c,ci,q*.86);rg_=mix(rg_,.20+.2*q2.z,q);N2=normalize(mix(N2,n,q*.7));}}
 // 氷河の床の割れ目。細く長く、底は青い
 var tr=0.;var ck=0.;if(p.y>33.){let b=textureSampleLevel(tNoise,sR,p.xz*.0037+.2,0.);let b2=textureSampleLevel(tNoise,sR,p.xz*.0009+.6,0.);let gk=dot(p.xz,vec2f(.86,.51))/38.+(textureSampleLevel(tNoise,sR,p.xz*.0037+.2,4.5).g-.5)*1.5+(textureSampleLevel(tNoise,sR,p.xz*.011,2.5).r-.5)*.10;let kk=floor(gk+.5);let hh=h21(vec2f(kk,4.));let q=abs(gk-kk)*38.;let mk=step(.30,hh)*smoothstep(.47,.54,b.r);let w=.10+.75*hh*hh*smoothstep(.47,.62,b.r)+D*.0008;ck=mk*(1-smoothstep(w*.7,w*1.3,q))*smoothstep(.42,.52,b2.g)*up*(1-smoothstep(500.,900.,D));let lip=mk*(1-smoothstep(w*1.2,w*3.4,q))*smoothstep(.42,.52,b2.g)*up;c=mix(c,vec3f(.94,.95,.96),lip*.6);c=mix(c,vec3f(.030,.19,.34),ck);rg_=mix(rg_,.4,ck);}
 return M(c,N2,rg_,ao*mix(.72,1.,smoothstep(.2,.55,h))*(1-.45*ck),ck*.8,0.);}
// 縁のまっすぐな割れ方。向きの違う3組の面で空間を不ぞろいに切り、縁までの長さ(m)と、かけらごとの乱数を返す
fn shard(p:vec3f,S:vec3f,w:vec3f)->vec4f{let a0=dot(p,vec3f(.735,.286,.615))/S.x+w.x;let i0=floor(a0);let a1=dot(p,vec3f(-.592,.367,.717))/S.y+w.y+h21(vec2f(i0,3.1))*7.;let i1=floor(a1);let a2=dot(p,vec3f(.21,-.93,.30))/S.z+w.z+h21(vec2f(i0*1.7+i1*3.3,8.7))*7.;let i2=floor(a2);
 let f=vec3f(a0-i0,a1-i1,a2-i2);let e=min(f,1.-f)*S;let id=vec2f(i0*1.31+i2*7.7,i1*2.17+i2*3.1);return vec4f(min(e.x,min(e.y,e.z)),h21(id),h21(id+17.3),h21(id+41.9));}
// 荒れた氷河の氷。縦長の塊に割れ、塊ごとに面の向きが違う。割れ目の奥ほど青く、出っ張りに雪が乗る。跳ねないので、つやを消して白くする
fn firnS(p:vec3f,px:vec3f,py:vec3f,n:vec3f,D:f32,ao:f32,top:f32)->M{
 let wv=textureSampleLevel(tVol,sR,p*.0083,0.);let tx=normalize(vec3f(-n.z,1e-4,n.x));let pw=max(.10,D*.0014);let nd=1-smoothstep(140.,420.,D);
 let A=shard(p*vec3f(1.,.50,1.),vec3f(15.,21.,12.),wv.rgb*.55);let B=shard(p*vec3f(1.,.62,1.)+17.,vec3f(5.2,7.4,4.3),wv.gbr*.60);
 let e1=1.6;let v1=textureSampleLevel(tVol,sR,p*.047,0.);let g1=vec2f(textureSampleLevel(tVol,sR,(p+tx*e1)*.047,0.).r-v1.r,textureSampleLevel(tVol,sR,(p+vec3f(0,e1,0))*.047,0.).r-v1.r)/e1;
 let e2=.34;let v2=textureSampleLevel(tVol,sR,p*.21,0.);let g2=vec2f(textureSampleLevel(tVol,sR,(p+tx*e2)*.21,0.).r-v2.r,textureSampleLevel(tVol,sR,(p+vec3f(0,e2,0))*.21,0.).r-v2.r)/e2;
 let g=(A.yz-.5)*vec2f(.95,.80)+(B.yz-.5)*vec2f(.62,.55)*mix(.35,1.,nd)+g1*2.4+g2*.55*(1-smoothstep(60.,200.,D));var N=normalize(n-tx*g.x-vec3f(0,g.y,0));
 let h=v1.r*.6+v2.r*.4;
 // 塊の境: 奥へ落ちる割れ目
 let ka=(1-smoothstep(pw*.8,pw*3.4,A.x))*smoothstep(.43,.60,wv.g*.5+v1.g*.5);let kb=(1-smoothstep(pw*.5,pw*2.,B.x))*smoothstep(.48,.62,v1.b)*nd;let ck=max(ka*.88,kb*.34);
 let dep=sat((top-p.y)/110.);
 var c=mix(vec3f(.66,.76,.87),vec3f(.90,.92,.94),smoothstep(.30,.62,h+(B.w-.5)*.3));
 // 割れて間もない塊は、薄い青緑の氷が出ている
 let fresh=smoothstep(.70,.80,A.w)*smoothstep(.30,.55,v1.g);c=mix(c,vec3f(.42,.68,.82)*(.75+.5*B.w),fresh*.62);
 // 年ごとの層: 数本だけ、灰青の広い帯
 let y=p.y+(wv.r-.5)*30.+dot(p.xz,vec2f(.030,.018));let l1=textureSampleLevel(tNoise,sR,vec2f(y*.0062,.31),max(0.,log2(D*.02))).g;let bd=smoothstep(.56,.64,l1);c=mix(c,vec3f(.34,.52,.67),bd*.42*(1-fresh));
 c=mix(c,c*vec3f(.72,.84,.96),dep*.45);c=mix(c,vec3f(.090,.33,.52),ck*.74);
 // 出っ張りに乗った雪と、吹き付けた雪
 let s=smoothstep(.34,.56,N.y*.62+n.y*.38+(h-.5)*.35);let rm=smoothstep(.60,.74,v1.g*.5+wv.b*.5)*.5;c=mix(c,vec3f(.88,.91,.94),max(s,rm*(1-ck)));
 let bl=sat(fresh*.5+ck+bd*.25+(1-ao)*.5)*(1-s);
 return M(c,normalize(mix(N,n,s*.45)),mix(.72,.34,bl),ao*mix(.55,1.,sat(h*1.7))*(1-.42*ck),.35+.65*bl,.70+.10*bl);}
// 洞の天井。溶けて、浅い椀の形にえぐれた青い氷
fn caveS(p:vec3f,n:vec3f,D:f32,ao:f32)->M{let wv=textureSampleLevel(tVol,sR,p*.011,0.);let q=vec2f(dot(p.xz,vec2f(.8,.6)),dot(p.xz,vec2f(-.6,.8))+p.y*.7)+(wv.rg-.5)*7.;let a=vor(q/6.4);let b=vor(q/2.3+5.);let nd=1-smoothstep(90.,260.,D);let g=(a.zw*1.1+b.zw*.45*nd);let N=normalize(n+vec3f(g.x*.8-g.y*.6,0.,g.x*.6+g.y*.8)*.95);
 let rim=1-smoothstep(.0,.13,a.x);let m=textureSampleLevel(tVol,sR,p*.05,0.);var c=mix(vec3f(.045,.35,.47),vec3f(.30,.72,.77),smoothstep(.32,.66,wv.b*.6+m.r*.4));c=mix(c,vec3f(.62,.88,.96),rim*.42*smoothstep(.40,.62,m.g*.6+wv.g*.4));c*=mix(.75,1.15,a.y);
 return M(c,N,.34+.16*m.g,ao*mix(.7,1.,smoothstep(.0,.2,a.x)),1.,.98);}
// 磨かれた青い氷。割れた面ごとに少しずつ向きが違い、視線を氷の中へ折り曲げて、奥の濁り・割れ目・気泡をそれぞれの深さで拾う
fn deepS(p:vec3f,rd:vec3f,px:vec3f,py:vec3f,n:vec3f,D:f32,ao:f32,edge:f32)->M{
 let wv=textureSampleLevel(tVol,sR,p*.0105,0.);let ww=vec3f(wv.r,wv.g,wv.b);let tx=normalize(vec3f(-n.z,0.,n.x));let pw=max(.07,D*.0013);
 var A0=shard(p,vec3f(33.,41.,27.),ww*.30);let ra=(A0.w-.5)*2.6;let cr=cos(ra);let sr=sin(ra);let pr=vec3f(p.x,p.y*cr-(p.x*.6+p.z*.8)*sr,(p.x*.6+p.z*.8)*cr+p.y*sr);var B0=shard(pr+31.,mix(vec3f(8.,14.,10.),vec3f(17.,27.,21.),A0.y),ww*.42);let bd=step(.30,A0.z);
 var tl=(A0.yz-.5)*vec2f(.26,.30)+(B0.yz-.5)*vec2f(.20,.26)*bd;
 // 溶けて凍り直した浅いくぼみ
 let e1=5.;let v0=textureSampleLevel(tVol,sR,p*.017+.2,0.).g;let g1=vec2f(textureSampleLevel(tVol,sR,(p+tx*e1)*.017+.2,0.).g-v0,textureSampleLevel(tVol,sR,(p+vec3f(0,e1,0))*.017+.2,0.).g-v0)/e1;
 let nd=1-smoothstep(60.,190.,D);let e2=.9;let v1=textureSampleLevel(tVol,sR,p*.095,0.).r;let g2=vec2f(textureSampleLevel(tVol,sR,(p+tx*e2)*.095,0.).r-v1,textureSampleLevel(tVol,sR,(p+vec3f(0,e2,0))*.095,0.).r-v1)/e2;
 let g=tl+g1*2.2+g2*.16*nd;var N=normalize(n-tx*g.x-vec3f(0,g.y,0));
 let t=refract(rd,N,.763);let po=p+vec3f(A0.y,A0.z,A0.w)*9.+vec3f(B0.y,B0.z,B0.w)*4.*bd;
 var T=vec3f(1);var c=vec3f(0);let ab=vec3f(.115,.030,.0125);var u=0.;var du=1.3;
 for(var k=0;k<6;k++){let q=po+t*(u+du*.5);let m=textureSampleLevel(tVol,sR,q*vec3f(.0082,.0128,.0082)+.17,0.);let m2=textureSampleLevel(tVol,sR,q*vec3f(.031,.047,.031),1.);let milk=pow(smoothstep(.44,.72,m.r*.58+m.b*.27+m2.r*.22),1.5)*.085+.0022;let a=1-exp(-milk*du);c+=T*a*vec3f(.60,.86,.98);T*=exp(-(ab+milk)*du);u+=du;du*=1.75;}
 c+=T*vec3f(.004,.030,.078);
 // 中に走る割れた面。向きの違う3組が互いに区切り合う薄い板。当たった深さごとに青へ沈む
 let KN=array<vec3f,3>(normalize(vec3f(.80,.22,.55)),normalize(vec3f(-.50,.30,.81)),normalize(vec3f(.30,-.90,.32)));let KS=vec3f(24.,37.,30.);
 for(var j=0;j<3;j++){let kn=KN[j];let jb=(j+1)%3;let jc=(j+2)%3;let kb=KN[jb];let kc=KN[jc];let a=dot(p,kn)/KS[j]+ww[j]*.55;let da=dot(t,kn)/KS[j];
  for(var i=0;i<3;i++){let id=select(floor(a)-f32(i),ceil(a)+f32(i),da>0.);let d=(id-a)/da;if(d<0.||d>64.){continue;}let q=p+t*d;
   let b=dot(q,kb)/KS[jb]+ww[jb]*.55+h21(vec2f(id,f32(j)))*7.;let e=dot(q,kc)/KS[jc]+ww[jc]*.55+h21(vec2f(id,f32(j)+5.))*7.;let cb=floor(b);let ce=floor(e);let r1=h21(vec2f(cb*1.31+id*7.7,ce*2.17+f32(j)*31.));if(r1<.40){continue;}
   let fb=b-cb;let fe=e-ce;let eb=min(fb,1.-fb)*KS[jb];let ee=min(fe,1.-fe)*KS[jc];let r2=fract(r1*57.3);
   let ve=pow(mix(fb,1.-fb,step(.5,r2)),1.5);let hk=textureSampleLevel(tNoise,sR,vec2f(b*.9+r2,e*.23)+r1,min(5.,log2(pw*20.))).r;let fa=pow(sat(1-abs(dot(t,kn))),1.3);
   let rim=max(1-smoothstep(pw*.6,pw*1.9,eb),1-smoothstep(pw*.6,pw*1.9,ee));let B=ve*(.12+.80*smoothstep(.36,.66,hk))*(.35+.65*fa)+rim*.75*min(1.,.20/pw);
   let A=exp(-(ab*.9+.010)*d);c=mix(c,vec3f(.78,.95,1.),A*sat(B)*.88);}}
 // 気泡。3つの深さ
 let bf=1-smoothstep(110.,300.,D);if(bf>0.){for(var i=0;i<3;i++){let d=.35+f32(i)*f32(i)*1.5+f32(i)*.8;let q=p+t*d;let v=textureSampleLevel(tVol,sR,q*vec3f(.085,.060,.085)+f32(i)*.31,0.).a;let pt=smoothstep(.40,.62,textureSampleLevel(tVol,sR,q*.012+f32(i)*.17,0.).r);c+=smoothstep(.80,.93,v)*pt*exp(-ab*d)*vec3f(.42,.52,.56)*bf*(1-f32(i)*.22);}}
 // かけらの縁: 細く白い割れ線と、その内側の欠け
 let lb=smoothstep(.42,.60,wv.g*.4+v0*.6);let lc=smoothstep(.46,.62,v1*.5+textureSampleLevel(tVol,sR,p*.041+.7,0.).b*.5);let l0=(1-smoothstep(pw*.5,pw*1.7,A0.x))*mix(.18,1.,lb);let l1=(1-smoothstep(pw*.5,pw*1.6,B0.x))*bd*lc;let ch=smoothstep(.50,.66,v1+.10)*(1-smoothstep(.2,1.9,A0.x));
 c=mix(c,vec3f(.74,.86,.92),sat(l0*.75*min(1.,.16/pw)+l1*.50*min(1.,.14/pw)+ch*.45));c*=mix(.86,1.10,A0.y)*mix(1.,mix(.90,1.09,B0.z),bd);
 // 横に流れた細い傷と、こびりついた霜
 let sc=textureSampleLevel(tVol,sR,p*vec3f(.012,.71,.012)+.4,0.).g;let sk=smoothstep(.60,.76,sc)*.30*nd;let fr=textureSampleLevel(tVol,sR,p*.021+.63,0.).r;let ff=textureSampleLevel(tVol,sR,p*vec3f(.16,.24,.16),0.).g;
 let frost=sat(smoothstep(.62,.80,fr*.46+ff*.34+(1-edge)*.72+ch*.10));
 c=min(c*vec3f(.66,1.02,1.20),vec3f(.98));c+=vec3f(.07,.10,.11)*sk;c=mix(c,vec3f(.78,.84,.89),frost*.86);
 return M(c,normalize(mix(N,n,frost*.6)),mix(.05+.16*sk+.05*A0.w*A0.w+.03*ff,.6,frost),ao,(1-frost),1.0-.09*frost);}
// 流氷。氷の板の切れ目から、暗い海が見える。視線の角度で板の横腹が見える
fn seaS_(p:vec3f,rd:vec3f,px:vec3f,py:vec3f,n:vec3f,D:f32,ao:f32)->M{
 let wv=textureSampleLevel(tNoise,sR,p.xz*.0062,0.);let W=(wv.rg-.5)*15.;let S=1./46.;let e0=vor((p.xz+W)*S);let big=textureSampleLevel(tNoise,sR,p.xz*.0011+.3,0.);let gap=mix(.016,.125,smoothstep(.46,.68,big.r));
 var sn=snowS(p,px,py,n,D,ao);let jag=(textureSampleLevel(tNoise,sR,p.xz*.045,0.).g-.5)*.05;let E=(e0.x+jag-gap);let fw=max(D*.0012*S/max(-rd.y,.06),.004);
 let on=smoothstep(-fw,fw,E);
 // 縁は押し合って盛り上がり、砕けた氷が積もる
 let rg=(1-smoothstep(.0,.13,E))*step(.5,e0.y);let ch=tri(0,p,n,px,py,vec2f(9.,9.),1.2);sn.n=normalize(mix(sn.n,ch.n,rg*.75));sn.c=mix(sn.c,mix(vec3f(.40,.66,.78),vec3f(.86,.90,.93),ch.h),rg*.6);
 let wl=(1-smoothstep(.010,.034+fw,E))*on;sn.c=mix(sn.c,vec3f(.93,.95,.96),wl*.8);let c2=vor((p.xz+W*2.1)/15.+9.);let cw=.006+fw*.8;let hl=(1-smoothstep(cw,cw*2.2,c2.x))*step(.52,c2.y)*min(1.,.011/cw)*(1-smoothstep(260.,520.,D));sn.c=mix(sn.c,vec3f(.13,.36,.48),hl*.72);
 if(on>=.999){return sn;}
 let H=1.7;let dd=H/max(-rd.y,.045);let p2=p.xz+rd.xz*dd;let e2=vor((p2+W)*S);let j2=(textureSampleLevel(tNoise,sR,p2*.045,0.).g-.5)*.05;let E2=e2.x+j2-gap;
 var o:M;if(E2>0.){let d=sat(E2*7.);o=M(mix(vec3f(.30,.68,.76),vec3f(.10,.36,.46),d),normalize(vec3f(-rd.x,.35,-rd.z)),.35,ao*mix(.9,.5,d),.6,.78);}
 else{let r=gr(p2*.05+F.cam.w*.01,px.xz*.05,py.xz*.05);let sh=smoothstep(-.045,.0,E2);let br=smoothstep(.57,.61,textureSampleLevel(tNoise,sR,p2*.052,0.).r*.62+textureSampleLevel(tNoise,sR,p2*.19+.4,0.).g*.40);o=M(mix(mix(vec3f(.006,.020,.030),vec3f(.045,.21,.24),sh*sh),vec3f(.52,.70,.78),br*.75),normalize(vec3f(-r.x*.004,1.,-r.y*.004)),mix(.07,.5,br),ao,.0,0.);}
 return M(mix(o.c,sn.c,on),normalize(mix(o.n,sn.n,on)),mix(o.r,sn.r,on),mix(o.ao,sn.ao,on),mix(o.tr,sn.tr,on),select(o.id,0.,on>.5));}
// 凍った湖。黒く澄んだ氷の中へ、割れ目が立った面として沈んでいく。上を粉雪が流れる
fn lakeS(p:vec3f,rd:vec3f,px:vec3f,py:vec3f,n:vec3f,D:f32,ao:f32)->M{
 let q0=textureSampleLevel(tNoise,sR,p.xz*.0045,0.);let W=(q0.rg-.5)*52.;let t=refract(rd,vec3f(0,1,0),.763);let sl=t.xz/max(-t.y,.2);
 var c=mix(vec3f(.012,.090,.135),vec3f(.060,.270,.330),smoothstep(.35,.70,q0.b));
 let fw=D*.0012/max(-rd.y,.05);
 for(var i=3;i>=0;i--){let d=f32(i)*f32(i)*.42;let q=p.xz+sl*d+W;let a=vor(q/52.);let b=vor(q/17.+7.3);let k=exp(-d*.42);let f1=max(fw/52.,.0060)+.004*f32(i);let f2=max(fw/17.,.006)+.012*f32(i);
  c+=vec3f(.60,.84,.90)*k*.62*((1-smoothstep(f1*.4,f1*1.8,a.x))*min(1.,.0055/f1*1.6)+.55*(1-smoothstep(f2*.4,f2*1.7,b.x))*min(1.,.008/f2*1.4)*step(.40,b.y));}
 // 閉じ込められた泡の柱
 let bz=1-smoothstep(120.,340.,D);if(bz>0.){let z=smoothstep(.56,.70,textureSampleLevel(tNoise,sR,p.xz*.013+.6,0.).r);for(var i=0;i<4;i++){let d=.3+f32(i)*.75;let q=p.xz+sl*d;let cc=floor(q/2.6);let o=vec2f(h21(cc),h21(cc+9.1))-.5;let r=length(fract(q/2.6)-.5-o*.45);let R=.13+.22*h21(cc+3.3)*(1-f32(i)*.15);c+=vec3f(.34,.44,.47)*z*bz*exp(-d*.5)*(1-smoothstep(R*.8,R,r))*step(.45,h21(cc+1.7));}}
 // 粉雪の吹きだまり。風の向きに伸びる
 // 湖の上では風が城へ向かって抜ける。筋を奥へ走らせ、波に見えないようにする
 let LD=vec2f(.92,-.39);let LP=vec2f(.39,.92);let a=vec2f(dot(p.xz,LD),dot(p.xz,LP));let ax=vec2f(dot(px.xz,LD),dot(px.xz,LP));let ay=vec2f(dot(py.xz,LD),dot(py.xz,LP));let s1=vec2f(.0024,.0088);let s2=vec2f(.0085,.034);let d1=ng((a+vec2f(0,W.x*.6))*s1,ax*s1,ay*s1);let d2=ng((a+vec2f(0,W.x*.6))*s2+.4,ax*s2,ay*s2);
 let cr0=vor((p.xz+W)/52.);let cr1=vor((p.xz+W*2.2)/190.+3.);
 // 押し合って盛り上がり、凍り直した白い割れ筋。遠くからでも太い線で見える
 let w1=1.1+1.5*d2.b;let w0=2.2+3.0*d2.b;let r1=(1-smoothstep(w1*.5,w1*.5+fw+.25,cr0.x*52.))*step(.30,cr0.y)*(w1/(w1+fw*.8));let r0=(1-smoothstep(w0*.5,w0*.5+fw+.35,cr1.x*190.))*(w0/(w0+fw*.6));let rg=max(r1*.85,r0);
 let dr=max(smoothstep(.575,.592,d1.r*.72+d2.g*.32),rg*.92);var sn=snowS(p,px,py,n,D,ao);sn.n=normalize(mix(sn.n,vec3f(0,1,0),.62));
 let vl=smoothstep(.42,.60,d2.r*.62+q0.g*.4)*.44;c=mix(c,vec3f(.60,.75,.85),vl);let r=.13+.14*d2.r+.42*vl;return M(mix(c,sn.c,dr),normalize(mix(vec3f(0,1,0),sn.n,dr)),mix(r,sn.r,dr),ao,0.,0.);}
@fragment fn fs(i:VO)->GO{let p=i.w;let px=dpdx(p);let py=dpdy(p);let rp=p-F.cam.xyz;let D=length(rp);let rd=rp/D;
 var fn_=normalize(cross(px,py));fn_=select(fn_,-fn_,dot(fn_,i.n)<0.);let n0=normalize(i.n);var n=normalize(n0+fn_*.35*(1-smoothstep(300.,900.,D)));
 let nf=textureSampleLevel(tNoise,sR,p.xz*.021,0.);let mp=textureSampleLevel(tMap,sC,mapUV(p),0.);let top=textureSampleLevel(tMap,sC,mapUV(p-vec3f(n.x,0.,n.z)*16.),0.).x;
 let steep=1-smoothstep(.50,.74,n.y+(nf.r-.5)*.22);var o:M;
 let sea=(1-smoothstep(3.,5.5,p.y))*(1-steep);let ld=lakeD(p.xz);let lk=(1-smoothstep(27.5,31.,p.y+(nf.g-.5)*3.))*(1-smoothstep(940.,1010.,ld))*(1-steep)*step(20.,p.y);
 let rag=(textureSampleLevel(tVol,sR,p*.011,0.).r-.5)*46.+(textureSampleLevel(tVol,sR,p*.043+.3,0.).g-.5)*15.;let edge=smoothstep(3.,-9.,p.y-mp.w+rag)*(1-smoothstep(.18,.45,abs(n0.y)));
 let cv=cave(p);if((n0.y<-.12&&cv>.05)||(n0.y<-.42&&p.y>20.)){o=caveS(p,n0,D,i.ao);}
 else if(edge>.02){o=deepS(p,rd,px,py,n0,D,i.ao,edge);if(edge<.98){let f=firnS(p,px,py,n,D,i.ao,top);let k=smoothstep(.30,.62,edge+(nf.g-.5)*.5);o=M(mix(f.c,o.c,k),normalize(mix(f.n,o.n,k)),mix(f.r,o.r,k),o.ao,mix(f.tr,o.tr,k),select(f.id,o.id,k>.5));}}
 else if(sea>.5){o=seaS_(p,rd,px,py,n,D,i.ao);}
 else if(lk>.5){o=lakeS(p,rd,px,py,n,D,i.ao);}
 else{o=snowS(p,px,py,n,D,i.ao);if(steep>.01){let f=firnS(p,px,py,n,D,i.ao,top);let k=smoothstep(.25,.75,steep+(f.r-.5)*.2);o=M(mix(o.c,f.c,k),normalize(mix(o.n,f.n,k)),mix(o.r,f.r,k),mix(o.ao,f.ao,k),f.tr*k,mix(0.,f.id,step(.5,k)));}
  // 氷の上に突き出た岩の峰
  let rk=smoothstep(285.,350.,p.y+(nf.r-.5)*60.);if(rk>0.){let a=tri(0,p,n,px,py,vec2f(110.,90.),1.3);let b2=textureSampleLevel(tNoise,sR,vec2f(dot(p.xz,vec2f(.7,.7))*.0065,p.y*.0011+dot(p.xz,vec2f(-.7,.7))*.0004),max(0.,log2(D*.0045)));let b3=textureSampleLevel(tNoise,sR,p.xz*.0067+p.y*.002,max(0.,log2(D*.0045)));let k=rk*smoothstep(.60,.42,n.y+(a.h-.5)*.55+(b2.r-.5)*.95+(b3.g-.5)*.55);o.c=mix(o.c,vec3f(lum(a.c))*vec3f(.30,.34,.42),k);o.n=normalize(mix(o.n,a.n,k));o.r=mix(o.r,.9,k);o.tr*=1-k;o.id*=1-step(.5,k);}}
 return pack(o.c,o.ao,o.n,o.r,0.,0.,o.tr,o.id,vel(i.c,i.q));}`;
// 氷を通って来た光。日の当たる縁から入り、深いほど赤から順に消えて青だけが残る
const ICE=/*wgsl*/`${LIB}
fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{return vec3f(0);}
fn iceLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,al:vec3f,tr:f32,id:f32,ao:f32,em:f32,s:f32)->vec3f{
 // 置き物の氷(城・板・盾): 向こう側の空と日が、面の向きで折れて見える。em は中の橙の光
 // 物に積もった雪: 低い日が粒の間に散って、影の中でも真っ青な板にならない
 if(id>.8785&&id<.8845){let mu=sat(dot(-v,F.sun.xyz));let hz=textureSampleLevel(tIrr,sC,normalize(vec3f(F.sun.x,.18,F.sun.z)),0.).rgb;return al*(F.sunc.rgb*(.010+.05*pow(mu,3.))*(.25+.75*s)+hz*.16*(.35+.65*ao));}
 if(id>.84&&id<.885){let mu=sat(dot(-v,F.sun.xyz));let q=refract(-v,n,.74);let e=textureSampleLevel(tSpec,sC,q,1.5).rgb;var o=e*al*.62*tr+F.sunc.rgb*al*tr*(.022+.30*pow(mu,5.))*(.35+.65*s);if(id>.868){o*=mix(vec3f(.62,.80,.92),vec3f(1.),.35);}if(em>0.){o+=mix(vec3f(1.,.20,.025),vec3f(1.,.60,.24),sat(em/6.))*em;}return o;}
 if(id<.68||tr<=0.){return vec3f(0);}let k=sat((id-.70)/.30);
 let q=p-vec3f(n.x,0.,n.z)*15.;let m=textureSampleLevel(tMap,sC,mapUV(q),0.);let dy=max(m.y-p.y,0.);let cr=max(m.x-p.y,0.);
 let ab=vec3f(2.3,.62,.30);let T=exp(-ab*(dy*.045+cr*.010))*smoothstep(-3.,9.,cr+4.);let mu=sat(dot(-v,F.sun.xyz));let fs=.34+1.5*pow(mu,4.);
 let bk=sat(.55-dot(n,F.sun.xyz)*.6);var c=mix(F.sunc.rgb,vec3f(7.0,9.6,10.4),sat(cr*.055+.15))*T*(.18+al)*fs*bk*.115*tr*mix(.45,1.,k);
 // 空の光も上から入って、深い所を青く満たす
 let sk=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb;c+=sk*exp(-vec3f(.046,.0102,.0086)*cr)*al*vec3f(.35,.72,.74)*.40*tr*k*(.4+.6*ao);return c;}`;
export function shade(n,c,{swap,rep,has}){
 if(has(c,'cloudSh'))c=swap(c,'cloudSh','fn cloudSh(p:vec3f)->f32{let q=(p.xz+F.sun.xz/F.sun.y*(1500-p.y))*.00012+vec2f(F.cam.w*.0004,0);let n=textureSampleLevel(tNoise,sR,q,0).r;return mix(.50,1.,smoothstep(.36,.52,1-n+.06));}');
 if(has(c,'skyVis'))c=swap(c,'skyVis','fn skyVis(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,mapUV(p),0);return mix(m.z,1.,sat((p.y-m.x)/110.)*.8);}');
 if(has(c,'cave'))c=swap(c,'cave',CAVE);
 if(has(c,'redz'))c=swap(c,'redz','fn redz(p:vec3f)->f32{return 0.;}');
 if(has(c,'caveA'))c=swap(c,'caveA',CAVEA);
 if(n==='BAKE_MAP')c=mapCode(c,{swap,rep});
 if(n==='TERRAIN')c=swap(c,'fs',SURF);
 if(n==='LIGHT'){c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(.055,.150,.40)*.20;}');c=rep(c,'let irr=textureSampleLevel(tIrr,sC,n,0.).rgb*warm;','let irr=textureSampleLevel(tIrr,sC,n,0.).rgb*vec3f(.74,.97,1.28);');c=swap(c,'stageLit',ICE);c=rep(c,'c+=stageLit(p,rp,n,v,df,f0,r,ao);','c+=iceLit(p,rp,n,v,al,tr,gm.a,ao,em,s);');c=rep(c,'if(em>.05&&!cre){','if(em>.05&&!cre&&(gm.a<.84||gm.a>.885)){')}
 // 這う粉雪。地面から数mの高さだけを、風に乗って筋になって流れる
 if(n==='FROX')c=swap(c,'dens',/*wgsl*/`fn dens(p:vec3f,cv:f32)->f32{let g=textureSampleLevel(tMap,sC,mapUV(p),0.).x;let WD=vec2f(.349,.937);let a=vec2f(dot(p.xz,WD),dot(p.xz,vec2f(-.937,.349)));let h=max(p.y-g,0.);let n=textureSampleLevel(tVol,sR,vec3f(a.x*.0019-F.cam.w*.055,p.y*.012,a.y*.0068),0.);let k=smoothstep(.40,.74,n.r*.78+n.g*.25);return .000035+.00007*exp(-max(p.y,0.)/160.)+.0032*k*exp(-h/9.)*step(-2.,p.y-g+6.);}`);
 return c}
