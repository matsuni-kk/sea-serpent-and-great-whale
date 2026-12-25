// 砂漠の表面と光(WGSL)。日向は金色、影は青紫。砂の風紋、積み石の浮き彫り、神殿の中の光の筋、砂嵐
import{course,WIND,HALL}from'./terrain.js';import{A}from'./plan.js';import{at}from'../track.js';
const C=course(),fx=v=>{const s=(+v).toFixed(4);return s.includes('.')?s:s+'.0'},hA=at(C.main,A[4]),hB=at(C.main,A[5]-120),HL=Math.hypot(hB.x-hA.x,hB.z-hA.z),st=at(C.main,A[3]+40),av=at(C.main,5200);
// 神殿を抜けた後の太陽: 終わりの向きから75°横、高さ21°。巨像は横から照り、円形戦で回るうちに正面・逆光へ移る。神殿の中で入れ替えるので、空が動く所は見えない
const EA=at(C.main,C.L-1),SA=Math.atan2(EA.hz,EA.hx)+1.309,DA=Math.atan2(-.66,.66)-SA;export const SUNB=[Math.cos(SA)*.957,.29,Math.sin(SA)*.957];
// 砂嵐の天井: 渦を巻いて流れる砂の雲。太陽の側の腹だけが金に光り、谷は青紫に沈む
const STSKY=/*wgsl*/`fn stH(q:vec2f)->f32{let a=textureSampleLevel(tNoise,sR,q*.047,2.5);let w=(a.gb-.5)*.55;let b=textureSampleLevel(tNoise,sR,(q+w)*.13+.37,2.5);let c=textureSampleLevel(tNoise,sR,(q+w*1.6)*.37+.11,2.);return a.r*.52+(1-abs(b.r*2-1))*.30+(1-abs(c.g*2-1))*.16;}
fn stormSky(d:vec3f)->vec3f{let t=F.cam.w;let q=d.xz/(max(d.y,0.)+.20)+vec2f(${fx(WIND[0]*.16)},${fx(WIND[1]*.16)})*t;let sd=normalize(F.sun.xz);let h=stH(q);let g=(h-stH(q+sd*.16))*7.4+(h-stH(q+sd*.55))*3.0;let mu=dot(d,F.sun.xyz);let k=sat(.42+g);let gl=.34+1.05*pow(sat(mu*.5+.5),4.)+.9*pow(sat(mu),24.);
 let thin=smoothstep(.60,.40,h);let c=mix(vec3f(.135,.092,.135),vec3f(1.30,.76,.33),k*k*(3-2*k)*(.35+.65*thin));return c*gl*mix(1.05,.62,smoothstep(.05,.8,d.y));}
`;
export const TW=[[900,3500,3050,760,250,170],[10350,12250,11780,-470,560,430],[11500,13250,13020,430,470,360],[17000,19300,18900,1050,330,220]];
export const HOLE={step:196,first:250,w:30,l:44}; // 神殿の天井の穴: 間隔・最初・幅・長さ(道のりm)
// 竜巻の胴(霧): 面だけだと紙に見えるので、同じ軸・同じ太さで砂の柱そのものを霧に置く。look.js の twist と同じ式で動かす
const torC=i=>{const[,,s,l,H,W]=TW[i],a=at(C.main,s);return`tor(p,g,vec4f(${fx(a.x-a.hz*l)},${fx(a.z+a.hx*l)},${fx(a.hx)},${fx(a.hz)}),vec3f(${fx(H)},${fx(W)},${fx(i)}))`};
const TOR=/*wgsl*/`fn tor(p:vec3f,g:f32,o:vec4f,s:vec3f)->f32{let dc=dot(o.xy-F.cam.xz,o.zw);let k=smoothstep(1500.,1240.,dc);let h=max((p.y-g+3.)/s.x,0.);if(k<=0.||h>1.05){return 0.;}let t=F.cam.w;let d0=p.xz-(o.xy+o.zw*60.*sin(t*.11+s.z)+vec2f(-o.w,o.z)*70.*sin(t*.17+s.z*2.));if(dot(d0,d0)>s.y*s.y*.40){return 0.;}
 let an=t*.23+s.z*2.;let m=vec2f(.10*sin(h*3.6),.07*sin(h*5.1+1.))*h*s.y;let q=d0-vec2f(m.x*cos(an)+m.y*sin(an),m.y*cos(an)-m.x*sin(an));let r=length(q);let R=(.035+.030*exp(-h*16.)+.17*pow(h,1.7))*s.y;let n=textureSampleLevel(tVol,sR,vec3f(atan2(q.y,q.x)*.31831+h*1.6+t*.21,h*2.2-t*.10,r*.004),0.).r;
 return k*(exp(-pow(r/(R*1.15+6.),2.)*1.4)*(1-smoothstep(.70,1.02,h))*(.30+1.6*smoothstep(.36,.66,n))*.0085*(1-.45*h)+exp(-h*s.x/22.)*exp(-pow(r/(s.y*.30),2.))*.010);}
`;
// 神殿の中: 床の始点と向き。x=奥行き y=床からの高さ z=左右
const LIB=/*wgsl*/`
const HO=vec3f(${fx(hA.x)},${fx(hA.y-hA.c)},${fx(hA.z)});const HD=vec2f(${fx((hB.x-hA.x)/HL)},${fx((hB.z-hA.z)/HL)});const HLN=${fx(HL)};
fn hallP(p:vec3f)->vec3f{let d=p.xz-HO.xz;return vec3f(dot(d,HD),p.y-HO.y,dot(d,vec2f(-HD.y,HD.x)));}
fn hallIn(p:vec3f)->f32{let q=hallP(p);return smoothstep(2.,26.,q.x)*(1-smoothstep(HLN-26.,HLN-2.,q.x))*(1-smoothstep(${fx(HALL.w+6)},${fx(HALL.w+9)},abs(q.z)))*(1-smoothstep(${fx(HALL.h+1)},${fx(HALL.h+4)},q.y));}
const WD=vec2f(${fx(WIND[0])},${fx(WIND[1])});const WP=vec2f(${fx(-WIND[1])},${fx(WIND[0])});
const SW=vec4f(${fx(st.x)},${fx(st.z)},${fx(st.hx)},${fx(st.hz)});
// 砂嵐の濃さ。F.zone.x=中に入った割合。外から見ると、せり出した壁に見える
var<private> sDv:f32=0.;
fn stormD(p:vec3f)->f32{if(F.zone.y<=0.){return 0.;}let a=dot(p.xz-SW.xy,SW.zw);if(a+365.+p.y*.30<0.||p.y>900.){return 0.;}let n=textureSampleLevel(tVol,sR,p*vec3f(.0017,.0021,.0017)+vec3f(0.,-F.cam.w*.010,F.cam.w*.004),0.);let m=textureSampleLevel(tVol,sR,p*.0068+vec3f(F.cam.w*.02,-F.cam.w*.03,0.),0.);let f=(n.r-.5)*520.+(m.g-.5)*150.+p.y*.30;
 let w=smoothstep(-30.,90.,a+f);let inn=smoothstep(.35,.75,n.r*.6+m.r*.45);return F.zone.y*w*(1-smoothstep(300.,900.,p.y))*mix(mix(.0062,.0125,inn),mix(.0009,.0044,inn)*mix(.16,1.,exp(-max(p.y-58.,0.)/46.)),F.zone.x);}
fn stormSh(p:vec3f)->f32{if(F.zone.y<=0.){return 1.;}let a=stormD(p+F.sun.xyz*70.);let b=stormD(p+F.sun.xyz*230.);return .10+.90*exp(-(a*110.+b*170.)*.60);}
`;
// 焼き付けた空は初めの太陽の向きなので、太陽を替えた後(F.zone.y<0)は空も同じだけ回して読む
const SKR=/*wgsl*/`fn skr(d:vec3f)->vec3f{if(F.zone.y>-.5){return d;}return vec3f(d.x*${fx(Math.cos(DA))}-d.z*${fx(Math.sin(DA))},d.y,d.x*${fx(Math.sin(DA))}+d.z*${fx(Math.cos(DA))});}
`;
const SAND=/*wgsl*/`
struct SA{c:vec3f,n:vec3f,r:f32,h:f32};
fn ns_(p:vec2f,l:f32)->vec4f{return textureSampleLevel(tNoise,sR,p,l);}
// 風紋1段: 風上はゆるく、風下は急。x=傾き y=高さ
fn rip(ph:f32)->vec2f{let a=ph*6.2831853;return vec2f(cos(a)+.55*cos(2*a+.9)+.16*cos(3*a+1.6),sin(a)*.8+.22*sin(2*a+.9)+.5);}
fn sandS(p:vec3f,n:vec3f,D:f32)->SA{
 let U=dot(p.xz,WD);let V=dot(p.xz,WP);let g0=ns_(p.xz*.00125,2.);let g1=ns_(p.xz*.0083+.31,1.5);let g2=ns_(p.xz*.043,1.);
 let slip=smoothstep(.095,.145,1-n.y);let pt=smoothstep(.34,.62,g1.b*.6+g0.g*.45);let lod=D;
 let w0=ns_(p.xz*.00125,4.).r-.5;let w1=ns_(p.xz*.0083+.31,4.6).r-.5;let w2=ns_(p.xz*.043,4.4).g-.5;var g=0.;var h=.5;var tw=0.;
 {let f=smoothstep(60.,260.,lod)*(1-smoothstep(1500.,3600.,lod));if(f>0.){let r=rip(U/37.+w0*4.2+w1*.9);g+=r.x*.085*f*(.45+.55*pt);h=mix(h,r.y,.42*f);}}
 {let f=1-smoothstep(560.,1700.,lod);if(f>0.){let r=rip(U/13.5+w0*7.+w1*2.2);g+=r.x*.135*f*(.45+.55*pt);h=mix(h,r.y,.55*f);tw+=r.y*f*.5;}}
 {let f=1-smoothstep(150.,620.,lod);if(f>0.){let r=rip(U/4.1+w0*16.+w1*6.5+w2*.7);g+=r.x*.18*f*(.40+.60*pt);h=mix(h,r.y,.5*f);}}
 {let f=1-smoothstep(28.,150.,lod);if(f>0.){let r=rip(U/1.05+w0*40.+w1*20.+w2*3.2);g+=r.x*.22*f;h=mix(h,r.y,.35*f);}}
 g*=1-slip;var N=normalize(n-vec3f(WD.x*g,0.,WD.y*g));
 // 砂の色: 広い場所ごとの濃淡と、風紋の頭に集まる粗い粒
 var c=mix(vec3f(.545,.330,.158),vec3f(.700,.470,.245),smoothstep(.30,.68,g0.r*.55+g1.g*.45));c=mix(c,vec3f(.500,.268,.128),smoothstep(.54,.70,g0.b*.6+g2.b*.4)*.45);c*=mix(1.,.80+.40*h,(1-slip)*.85);
 // 滑落面: 流れた砂の舌が下へ何本も重なる
 if(slip>.01){let dn=normalize(n.xz+vec2f(1e-5));let a=dot(p.xz,vec2f(-dn.y,dn.x));let t1=ns_(vec2f(a*.0125+g1.r*.12,p.y*.0052-F.cam.w*.0018),1.);let t2=ns_(vec2f(a*.052,p.y*.0145-F.cam.w*.006),1.);let e=smoothstep(.42,.60,t1.r*.55+t2.g*.45);let f=1-smoothstep(500.,1500.,lod);c=mix(c,mix(vec3f(.52,.325,.165),vec3f(.73,.505,.275),e),slip*.8);let s=(t1.g-.5)*1.1+(t2.r-.5)*.9;N=normalize(N+vec3f(-dn.y,0.,dn.x)*s*.42*slip*f);}
 var r=.86;
 // 嵐の中では、砂が細い帯になって地面をはって流れる
 if(F.zone.x>.01&&D<760.){let t=F.cam.w;let a=ns_(vec2f((U-52.*t)*.0040,V*.0190),1.);let b=ns_(vec2f((U-78.*t)*.0125+a.b*.22,V*.0560+a.g*.25),1.);let s=smoothstep(.47,.70,a.r*.52+b.g*.50)*F.zone.x*(1-smoothstep(380.,760.,D));c=mix(c,vec3f(.90,.655,.385),s*.62);N=normalize(mix(N,n,s*.75));}
 // 粒のきらめき
 if(D<210.){let q=floor(p.xz*7.);let k=h21(q);if(k>.9945){let e=(vec2f(h21(q+3.1),h21(q+9.7))-.5)*1.3;let f=1-smoothstep(90.,210.,D);N=normalize(mix(N,normalize(N+vec3f(e.x,0.,e.y)),f));r=mix(r,.16,f);c=mix(c,vec3f(.95,.82,.60),.6*f);}}
 return SA(c,N,r,h);}
`;
const SURF=/*wgsl*/`${LIB}${SAND}
@fragment fn fs(i:VO)->GO{let p=i.w;let D=length(p-F.cam.xyz);let n0=normalize(i.n);
 // 4m格子の折れ目をならす
 let s=sandS(p,n0,D);var c=s.c;var N=s.n;var r=s.r;var ao=i.ao;
 let hi=hallIn(p);if(hi>.01){c=mix(c,c*vec3f(.90,.86,.82),hi);}
 return pack(c,ao,N,r,0.,0.,.10,0.,vel(i.c,i.q));}`;
// ---- 石の浮き彫り。u=横m v=縦m。0=平らな面 -1=彫った底 ----
const REL=/*wgsl*/`
fn bx(p:vec2f,b:vec2f)->f32{let d=abs(p)-b;return length(max(d,vec2f(0.)))+min(max(d.x,d.y),0.);}
fn sg_(p:vec2f,a:vec2f,b:vec2f,r0:f32,r1:f32)->f32{let u=b-a;let k=sat(dot(p-a,u)/dot(u,u));return length(p-a-u*k)-mix(r0,r1,k);}
fn el_(p:vec2f,r:vec2f)->f32{let k=length(p/r);return (k-1)*min(r.x,r.y);}
fn cr_(a:vec2f,b:vec2f)->f32{return a.x*b.y-a.y*b.x;}
// 横を向いて立つ人。高さ1、足元が原点、前は+x。k=持ち物とかぶり物
fn man(p:vec2f,k:f32)->f32{var d=el_(p-vec2f(.012,.875),vec2f(.040,.050));d=min(d,sg_(p,vec2f(.0,.83),vec2f(.0,.79),.022,.030));
 if(k<.34){d=min(d,sg_(p,vec2f(-.012,.92),vec2f(-.050,1.04),.040,.016));d=min(d,sg_(p,vec2f(.030,.91),vec2f(.050,1.02),.012,.007));}else if(k<.67){d=min(d,el_(p-vec2f(-.005,.985),vec2f(.050,.052)));d=min(d,sg_(p,vec2f(-.045,.93),vec2f(-.055,.78),.028,.034));}else{d=min(d,sg_(p,vec2f(-.04,.92),vec2f(-.062,.76),.030,.040));d=min(d,sg_(p,vec2f(-.01,.93),vec2f(-.02,1.08),.015,.030));}
 d=min(d,sg_(p,vec2f(-.092,.765),vec2f(.092,.765),.024,.024));d=min(d,sg_(p,vec2f(0.,.76),vec2f(.004,.56),.082,.046));
 {let y=(p.y-.34)/.23;let w=mix(.098,.046,sat(y));d=min(d,max(abs(p.x-.016*(1-sat(y)))-w,abs(p.y-.455)-.115)*.95);}
 d=min(d,sg_(p,vec2f(-.030,.36),vec2f(-.074,.02),.026,.017));d=min(d,sg_(p,vec2f(.036,.36),vec2f(.094,.02),.026,.017));d=min(d,sg_(p,vec2f(-.074,.012),vec2f(-.020,.010),.013,.009));d=min(d,sg_(p,vec2f(.094,.012),vec2f(.150,.010),.013,.009));
 d=min(d,sg_(p,vec2f(.092,.760),vec2f(.150,.640),.021,.017));d=min(d,sg_(p,vec2f(.150,.640),vec2f(.214,.700),.017,.013));d=min(d,sg_(p,vec2f(-.092,.760),vec2f(-.108,.600),.021,.017));d=min(d,sg_(p,vec2f(-.108,.600),vec2f(-.085,.480),.017,.013));
 d=min(d,sg_(p,vec2f(.214,.010),vec2f(.214,.900),.0065,.0065));if(k>.5){d=min(d,abs(length(p-vec2f(.214,.935))-.026)-.007);}else{d=min(d,sg_(p,vec2f(.190,.930),vec2f(.232,.900),.011,.008));}return d;}
// 文字のような記号。p=ます目の中 -.5..5
fn sgn(p:vec2f,k:f32)->f32{let t=i32(k*9.99);switch t{
 case 0:{return min(abs(length(p)-.30)-.05,length(p)-.09);}
 case 1:{let y=abs(fract(p.x*3.+.25)-.5)*.30-.075;return min(abs(p.y-.17-y)-.05,abs(p.y+.17-y)-.05);}
 case 2:{var d=el_(p-vec2f(-.03,-.02),vec2f(.27,.15));d=min(d,sg_(p,vec2f(.14,.04),vec2f(.22,.26),.09,.075));d=min(d,sg_(p,vec2f(.24,.27),vec2f(.37,.22),.04,.015));d=min(d,sg_(p,vec2f(-.24,-.06),vec2f(-.42,-.17),.07,.03));d=min(d,sg_(p,vec2f(.02,-.14),vec2f(.02,-.38),.028,.024));return min(d,sg_(p,vec2f(.02,-.38),vec2f(.13,-.38),.026,.02));}
 case 3:{var d=max(length(p-vec2f(0,-.16))-.36,length(p-vec2f(0,.16))-.36);d=max(d,-(d+.055));return min(d,length(p)-.085);}
 case 4:{let d=el_(p-vec2f(.02*sin(p.y*7.),.05),vec2f(.12,.38));return min(max(d,-(abs(p.x)-.018)),sg_(p,vec2f(0,-.25),vec2f(0,-.42),.03,.03));}
 case 5:{return min(abs(bx(p-vec2f(0,.06),vec2f(.30,.22)))-.045,bx(p-vec2f(0,-.32),vec2f(.34,.05)));}
 case 6:{var d=max(length(p-vec2f(0,-.12))-.32,-(p.y+.12));return min(d,bx(p-vec2f(0,-.27),vec2f(.36,.05)));}
 case 7:{var d=sg_(p,vec2f(-.30,-.34),vec2f(-.30,.30),.045,.045);d=min(d,sg_(p,vec2f(-.30,.28),vec2f(.02,.36),.05,.06));return min(d,min(bx(p-vec2f(.20,.0),vec2f(.16,.05)),bx(p-vec2f(.20,-.24),vec2f(.16,.05))));}
 case 8:{var d=sg_(p,vec2f(-.36,-.20),vec2f(-.10,-.05),.06,.08);d=min(d,sg_(p,vec2f(-.10,-.05),vec2f(.16,-.16),.08,.06));d=min(d,sg_(p,vec2f(.16,-.16),vec2f(.32,.06),.06,.06));return min(d,sg_(p,vec2f(.32,.06),vec2f(.18,.24),.065,.05));}
 default:{var d=el_(p-vec2f(0,.29),vec2f(.11,.12));d=min(d,sg_(p,vec2f(0,.12),vec2f(-.06,-.16),.13,.16));d=min(d,sg_(p,vec2f(-.04,-.20),vec2f(.24,-.06),.09,.07));d=min(d,sg_(p,vec2f(.24,-.06),vec2f(.26,-.36),.065,.05));return min(d,bx(p-vec2f(-.02,-.40),vec2f(.32,.045)));}}}
// 沈み彫り: 輪郭は深く、内側はなだらかに丸い。x=深さ(0..1) y=内側か
fn sunk(d:f32,w:f32,px:f32)->vec2f{let e=max(w,px*.9);let in_=1-smoothstep(-px*.5,px*.5+1e-4,d);let g=exp(-pow(max(-d,0.)/e,2.)*1.2);return vec2f(in_*(.30+.70*g),in_);}
// 文字の列。ます目 S×S、3列ごとに縦の線
fn glyphs(p:vec2f,S:f32,sd:f32)->vec2f{let q=p/S;let id=floor(q);let k=h21(id*1.37+sd*17.);let f=(fract(q)-.5)*1.12;let px=max(fwidth(q.x),fwidth(q.y));let fd=1-smoothstep(.16,.42,px);if(fd<=0.){return vec2f(.16,.30);}
 var d=9.;let big=step(.62,h21(floor(q*vec2f(1.,.5))+sd*3.));if(big>.5){let q2=vec2f(q.x,q.y*.5);let f2=(fract(q2)-.5)*vec2f(1.12,2.24);d=sgn(f2*.62,h21(floor(q2)+sd*5.))/.62;}else if(k>.55){let q2=vec2f(q.x,q.y*2.);let f2=(fract(q2)-.5)*vec2f(1.1,.60);d=sgn(f2*1.55,h21(floor(q2)*2.1+sd*7.))/1.55;}else{d=sgn(f,fract(k*7.13));}
 var o=sunk(d,.055,px);let l=abs(fract(q.x/3.+.5)-.5)*3.;let L_=1-smoothstep(.03,.03+px*1.4,l);o=max(o,vec2f(L_*.9,0.));return mix(vec2f(.16,.30),o,fd);}
// 人物の帯。H=高さm。幅は .5H ごとに1人
fn figs(p:vec2f,H:f32,sd:f32)->vec2f{let W=H*.50;let c=floor(p.x/W);let k=h21(vec2f(c,sd*7.+1.));var q=vec2f((p.x/W-c-.5)*.50-.04,p.y/H);if(h21(vec2f(floor(c/5.),sd))>.5){q.x=-q.x-.08;}let px=fwidth(p.y)/H+fwidth(p.x)/H*.5;let fd=1-smoothstep(.022,.075,px);if(fd<=0.){return vec2f(.12,.28);}let d=man(q,k);var o=sunk(d,.016,px);
 // 腰布のひだと首飾り
 if(d<0.){let y=q.y;if(y>.345&&y<.565){o.x=max(o.x,.55*(1-smoothstep(.10,.34,abs(fract((q.x*1.4+y*.25)*26.)-.5)))*(1-smoothstep(.006,.02,px)));}if(abs(y-.735)<.03){o.x=max(o.x,.5);}}
 return mix(vec2f(.12,.28),o,fd);}
struct ST{h:f32,p:f32,j:f32,id:f32};
// 積み石の目地。x=段の高さ y=石の幅。j=目地 id=石ごとの乱数
fn block(p:vec2f,b:vec2f)->ST{let r=floor(p.y/b.y);let o=h21(vec2f(r,3.7))*b.x;let wv=b.x*(.75+.5*h21(vec2f(r,9.1)));let c=floor((p.x+o)/wv);let f=vec2f(fract((p.x+o)/wv)*wv,fract(p.y/b.y)*b.y);let e=min(min(f.x,wv-f.x),min(f.y,b.y-f.y));let px=max(fwidth(p.x),fwidth(p.y));let j=(1-smoothstep(.05,.09+px*1.3,e))*sat(.26/max(px,.02));return ST(-j,0.,j,h21(vec2f(c,r*1.7)));}
`;
const MAT=/*wgsl*/`${LIB}${SAND}${REL}
fn weather(p:vec3f,n:vec3f)->vec4f{let a=nz(vec2f(p.x+p.z*.7,p.y)*.021);let b=nz(vec2f(p.x*.8-p.z,p.y)*.093+a.rg*.2);let s=nz(vec2f((p.x+p.z)*.060,p.y*.0065));let s2=nz(vec2f((p.x-p.z)*.21,p.y*.021));return vec4f(a.r*.55+b.g*.45,a.b*.6+b.r*.4,smoothstep(.47,.66,s.g*.62+s2.r*.38)*step(abs(n.y),.75),b.b);}
// 砂岩。i.uv=(隅の明るさ, 角の擦れ) c0=地の色 rl=(彫りの深さ, 彩色)
fn stone(i:VO,n0:vec3f,c0:vec3f,b:ST,rl:vec2f,dp:f32,pt:vec3f)->Q2{var q:Q2;let W=i.w;let D=length(W-F.cam.xyz);let wt=weather(W,n0);let k=triS(0,i.lp*1.+i.t.y*37.,normalize(i.ln),.055);let k2=select(vec4f(.3,.3,.3,.5),triS(0,i.lp,normalize(i.ln),.21),D<230.);
 var c=c0*(.80+.40*b.id)*(.66+.68*wt.x)*mix(1.,lum(k.rgb)*3.1,.40);c*=mix(1.,.72+.56*k2.w,.55*(1-smoothstep(90.,230.,D)));
 // 彩色の残り: 彫りの内側だけ、はげ残った所に薄く
 c=mix(c,pt*(.55+.6*wt.y),rl.y*smoothstep(.46,.66,wt.w)*.50);
 // 日に焼けた濃い膜と、欠けて出た明るい地肌
 c=mix(c,c*vec3f(.56,.46,.40),wt.z*.50);let ed=smoothstep(.10,.55,i.uv.y)*(.55+.45*k.w);c=mix(c,vec3f(.66,.505,.330)*(.7+.5*k.w),ed*.62);
 c*=1-.55*b.j;c*=1-.20*rl.x;
 q.ao=mix(.30,1.,sat(i.uv.x*1.15-.08))*mix(1.,.62,b.j)*mix(1.,.70,rl.x);
 let h=k.w*.20+k2.w*.07*step(D,230.)-b.j*.24-rl.x*dp*1.7;q.n=bump(n0,W,h*(1-smoothstep(500.,1100.,D)));
 // 上を向いた面と足元には砂が積もる
 let gh=textureSampleLevel(tMap,sC,mapUV(W),0.).x;let up=smoothstep(.50,.88,n0.y+(k.w-.5)*.5+(wt.x-.5)*.6);let ft=(1-smoothstep(-1.,9.,W.y-gh+(wt.y-.5)*9.))*.75*step(gh,W.y+30.);let sd=max(up,ft);if(sd>.02){let s=sandS(W,normalize(mix(n0,vec3f(0,1,0),.6)),D);c=mix(c,s.c*mix(.92,1.,up),sd*(1-.72*smoothstep(500.,1500.,D)));q.n=normalize(mix(q.n,mix(n0,s.n,up),sd*.8));q.ao=mix(q.ao,i.uv.x,sd*.6);}
 q.c=c;q.r=mix(.80,.92,wt.x);q.me=0.;q.em=0.;q.tr=0.;
 // 当たった時の白い光
 let fl=max(i.t.x-1.,0.);if(fl>.01){let k=sat(fl*.5);q.c=min(q.c*(1.+1.6*k)+vec3f(.30,.19,.08)*k,vec3f(1.));q.r=mix(q.r,.35,k*.6);}return q;}
fn lapis(p:vec2f)->vec3f{let g=nz(p*.9);return mix(vec3f(.018,.050,.115),vec3f(.045,.115,.215),smoothstep(.36,.66,g.r))+vec3f(.30,.22,.08)*smoothstep(.70,.76,g.b);}
// 面の向きから、たて横のm座標を作る
fn wallUV(p:vec3f,n:vec3f)->vec2f{let a=abs(n);if(a.y>.75){return p.xz;}return vec2f(select(p.x*sign(-n.z+1e-4),p.z*sign(n.x+1e-4),a.x>a.z),p.y);}
fn V_(p:vec3f)->vec3f{return normalize(F.cam.xyz-p);}
fn vcr(p:vec2f)->vec2f{let i=floor(p);let f=fract(p);var a=9.;var b=9.;var id=0.;for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let o=vec2f(f32(x),f32(y));let c=i+o;let q=o+vec2f(h21(c),h21(c+17.3))*.86+.07-f;let d=dot(q,q);if(d<a){b=a;a=d;id=h21(c+5.1);}else if(d<b){b=d;}}}return vec2f(sqrt(b)-sqrt(a),id);}
fn crackN(p:vec2f)->f32{let a=nz(p*.021);let b=nz(p*.072+a.rg*.5);return abs(a.r*.62+b.g*.38-.5);}
fn sandyM(m:i32,i:VO,n0:vec3f)->Q2{var q:Q2;q.n=n0;q.r=.5;q.ao=1.;q.c=vec3f(.4);let uv=i.uv;let W=i.w;let tm=F.cam.w;let lp=i.lp;let ln=normalize(i.ln);let D=length(W-F.cam.xyz);let k=max(i.t.x,0.);
 switch m{
 case 120:{ // 柱(高さ100・半径8の座標)。大きな人物の帯、文字の列、首の帯、花の柱頭
  let a=atan2(lp.z,lp.x);let u=a*8.2+40.;let v=lp.y;var b=block(vec2f(u,v),vec2f(12.9,7.5));var rl=vec2f(0.);var pt=vec3f(.10,.19,.25);var dp=.55;let side=step(abs(ln.y),.6);
  if(v>13.5&&v<28.5){rl=figs(vec2f(u,v-13.8),14.2,i.t.y*9.);dp=.75;pt=mix(vec3f(.30,.10,.055),vec3f(.09,.17,.24),step(.5,h21(vec2f(floor(u/7.1),2.))));}
  else if(v>30.5&&v<45.6){rl=glyphs(vec2f(u,v-30.5),2.58,i.t.y*9.);}
  else if(v>47.&&v<53.){rl=glyphs(vec2f(u,v-47.),3.0,i.t.y*5.+2.);}
  else if(v>3.6&&v<12.){let l=abs(fract(u/2.58)-.5);let tip=smoothstep(7.,12.,v)*.42;rl=vec2f((1-smoothstep(.04,.10,abs(l-.44+tip)))*.7,step(l,.44-tip)*.8);pt=vec3f(.075,.16,.14);}
  else if(v>72.&&v<77.){let z=fract((v-71.5)/2.2);rl=vec2f(0.,1.);pt=select(vec3f(.30,.11,.06),vec3f(.08,.17,.25),z>.5);}
  else if(v>=77.&&v<91.){let w=fract(u/6.44)-.5;let y=(v-77.)/14.;let pe=abs(w)-.46*sqrt(max(0.,1-pow(y*1.02,3.)));let l2=abs(fract(u/1.61)-.5);rl=vec2f((1-smoothstep(.0,.05,abs(pe)))*.8+(1-smoothstep(.02,.09,l2))*.25*step(pe,0.),step(pe,0.)*.9);pt=mix(vec3f(.07,.16,.15),vec3f(.07,.14,.24),step(.0,pe+.10));}
  else if(v>93.){rl=glyphs(vec2f(select(lp.x,lp.z,abs(ln.x)>abs(ln.z)),v-92.4),2.4,i.t.y*3.+7.);}
  for(var j=0;j<4;j++){let y=array<f32,4>(12.8,29.5,46.3,53.6)[j];let e=abs(v-y);rl=max(rl,vec2f(1-smoothstep(.18,.32,min(e,abs(e-.62))),0.));}
  rl*=side;if(v>54.){b.j*=.8;}
  q=stone(i,n0,vec3f(.500,.352,.212),b,rl,dp,pt);}
 case 121:{ // 割れ口: 明るく粗い新しい面
  let k1=triS(0,lp+i.t.y*31.,ln,.10);let k2=triS(0,lp,ln,.37);let g=nz(lp.xz*.05+lp.y*.03);q.c=mix(vec3f(.40,.265,.150),vec3f(.68,.505,.315),k1.w*.7+k2.w*.3)*(.75+.5*g.g);q.ao=mix(.45,1.,k1.w)*mix(.5,1.,uv.x);q.n=bump(n0,W,k1.w*.75+k2.w*.2);q.r=.93;q.em=max(k-1.,0.)*.5;}
 case 122,35:{ // 切り石の壁・門・方尖柱。i.t.w=人物の帯の高さ(0なし)
  let p=wallUV(lp,ln);var b=block(p,vec2f(6.2,3.0)*(.74+.62*fract(i.t.y*7.31))*select(1.,1.42,m==35));var rl=vec2f(0.);var pt=vec3f(.09,.17,.24);var dp=.5;let H=i.t.w;
  let ob=abs(i.t.z-14.)<.2&&abs(H-14.)<.2; // 方尖柱は一枚岩: 目地を消し、縦2列の文字と枠の線、長いひびだけ
  if(ob){let x=p.x*6.4/max(6.4-(p.y-6.)*.025,3.);let pw=fwidth(p.x);let on=step(10.,p.y)*step(p.y,87.)*step(abs(ln.y),.5);rl=glyphs(vec2f(x,p.y),3.8,i.t.y*5.)*step(abs(x),3.8)*on;rl=max(rl,vec2f((1-smoothstep(.10,.26+pw,min(abs(abs(x)-4.4),abs(x))))*on,0.));dp=.55;b.id=.5;b.j=(1-smoothstep(.006,.022+pw*.10,vcr(p*vec2f(.060,.034)+i.t.y*9.).x))*.75;b.h=0.;}
  else if(H>1.&&abs(ln.y)<.5){let bn=H*1.32;let y=p.y-i.t.z;let r=floor(y/bn);let f=y-r*bn;if(f<H*1.04){rl=figs(vec2f(p.x,f),H,r+i.t.y*9.);dp=H*.035;pt=mix(vec3f(.30,.10,.055),vec3f(.09,.17,.24),step(.5,h21(vec2f(floor(p.x/H*2.),r))));}else{let g=bn-H*1.04;let s=g*.42;rl=glyphs(vec2f(p.x,f-H*1.04-g*.08),s,r*3.+i.t.y);dp=s*.13;}let e=min(f,bn-f);rl=max(rl,vec2f(1-smoothstep(.10,.26+fwidth(p.y),abs(e-.35)),0.));b.j*=.75;}
  else if(H<-1.){rl=glyphs(p,-H,i.t.y*5.);dp=-H*.13;}
  var c0=vec3f(.475,.335,.205);if(m==35){c0=vec3f(.315,.232,.178);rl.y*=1.35;}if(ob){c0=vec3f(.485,.300,.205);}q=stone(i,n0,c0,b,rl,dp,pt);}
 case 123:{ // 像と巨像の石: 赤みのある濃い石。板の継ぎ目、磨かれた所と剥げた所
  let p=wallUV(lp,ln);var b=block(p+vec2f(i.t.y*7.,0.),vec2f(9.4,6.1));b.id=.5+.4*(b.id-.5);let g=nz(p*.021+i.t.y);let sp=nz(p*.31);var c0=mix(vec3f(.255,.165,.120),vec3f(.385,.270,.185),smoothstep(.35,.66,g.r));c0=mix(c0,vec3f(.115,.085,.078),smoothstep(.52,.70,sp.r*.55+g.b*.5)*.55);
  var rl=vec2f(0.);if(i.t.w>1.){let bd=step(.60,h21(vec2f(floor(p.y/(i.t.w*4.)),5.+i.t.y)));rl=glyphs(p,i.t.w,i.t.y*3.)*bd*step(abs(ln.y),.5);}
  var dq=.35;if(i.t.w>5.){ // 座像: 玉座の側面と背の文字、中央の人物、頭巾の縞、首飾りの段、腰布の襞
   dq=.62;rl=vec2f(0.);let ax=abs(lp.x);
   if(ax>14.5&&lp.y<34.&&abs(ln.x)>.55){let e=max(abs(lp.z-6.),abs(lp.y-16.5));if(e<8.8){rl=figs(vec2f(lp.z*sign(lp.x)+3.,lp.y-9.2),14.2,i.t.y*9.);}else{rl=glyphs(vec2f(lp.z,lp.y),2.7,i.t.y*5.);}}
   else if(lp.z>17.&&abs(ln.z)>.5&&lp.y<58.){rl=glyphs(vec2f(lp.x,lp.y),2.9,i.t.y*7.);}
   else if(lp.y>60.5&&!(lp.z<-3.&&ax<5.6&&lp.y<79.)){let v=(lp.y+ax*.42)/1.55;let f=abs(fract(v)-.5);let px=fwidth(v);rl=vec2f((1-smoothstep(.06,.16+px,abs(f-.25)))*sat(.5/max(px,.05)-.6),step(f,.25)*.9);}
   else if(lp.y>43.&&lp.y<61.&&lp.z<-5.){let R=length(vec2f(lp.x*.86,lp.y-60.));if(R>4.&&R<15.4){let v=R/1.9;let f=abs(fract(v)-.5);let tk=abs(fract(atan2(lp.x,60.-lp.y)*R/1.1)-.5);rl=vec2f(max(1-smoothstep(.05,.14,.5-f),(1-smoothstep(.06,.18,tk))*.5),step(.5,fract(v*.5)));}}
   else if(lp.y>32.&&lp.y<43.5&&lp.z<-1.&&ln.y>.25){let f=abs(fract(lp.x/1.65)-.5);rl=vec2f((1-smoothstep(.05,.16,f))*.9,0.);}}
  q=stone(i,n0,c0,b,rl,dq,vec3f(.09,.17,.24));q.r=mix(q.r,.52,smoothstep(.45,.62,g.g)*.6);
  if(i.t.z>.01){ // 傷ついた巨像: 継ぎ目の奥が熱を持つ
   let e=vcr(p*.13+(ns_(p*.02,3.).rg-.5)*1.6).x;let w=.018+.040*i.t.z;let c1=(1-smoothstep(w*.4,w+.02,e))*smoothstep(.46,.58,ns_(p*.006+i.t.y,3.).r+i.t.z*.10);if(c1>.25){q.c=vec3f(1.,.30,.045);q.em=max(q.em,c1*i.t.z*5.);}}}
 case 124:{ // 金の板。擦れて砂がこびりつく
  let p=wallUV(lp,ln);let g=nz(p*.10+i.t.y);let g2=nz(p*.61);let w=smoothstep(.48,.66,g.r*.6+g2.g*.4);q.c=mix(vec3f(.83,.545,.185),vec3f(.40,.245,.110),w);q.me=mix(.96,.25,w);q.r=mix(.24+.16*g2.r,.72,w);q.ao=mix(.35,1.,uv.x);let l=line_(p.y*.42,.03);q.c*=1-.35*l;q.n=bump(n0,W,g2.r*.02-l*.03);let up=smoothstep(.72,.95,n0.y+(g.b-.5)*.5);q.c=mix(q.c,vec3f(.60,.39,.20),up*.7);q.me*=1-up;q.r=mix(q.r,.9,up);q.em=max(k-1.,0.)*.6;if(q.em>.0){q.c=mix(q.c,vec3f(1.,.9,.7),.5);}}
 case 125:{ // 胸の炉。i.t.z=開いた割合と熱
  let r=length(lp.xy-vec2f(0,27.));let a=atan2(lp.y-27.,lp.x);let g=nz(vec2f(a*1.4+tm*.13,r*.07-tm*.35));let g2=nz(vec2f(a*3.-tm*.2,r*.16-tm*.8));let h=sat(g.r*.75+g2.g*.6-.25);let e=i.t.z;let rb=smoothstep(.30,.36,abs(fract(a*1.9099)-.5));let hot=mix(vec3f(1.,.17,.02),vec3f(1.,.66,.26),h*h);q.c=mix(vec3f(.05,.035,.03),hot,sat(e*2.)*mix(1.,.25,rb));q.em=e*(1.2+13.*h*h*(1-rb*.8));q.r=.6;}
 case 126:{ // 流れ落ちる砂。uv=(横 -8..8, 流れに沿ったm)。細い筋の束で、薄い所は向こうが透ける
  if(i.t.z>1.5){ // 火皿の炎: 下から上へ流れる斑で縁を食い、芯ほど白く
   let u=uv.x/6.2831853;let y=uv.y;let s=i.t.y*7.;let a=nz(vec2f(u*2.+s,y*.42-tm*1.15));let b=nz(vec2f(u*4.+s*1.7+a.g*.3,y*.95-tm*2.2));let e=abs(dot(n0,V_(W)));let d=a.r*.50+b.g*.50+(e-.55)*.34;let th=mix(.16,.66,pow(y,.75));if(d<th){discard;}
   let h=sat((d-th)*2.7)*(1-.45*y);q.c=mix(vec3f(1.,.17,.022),vec3f(1.,.70,.27),smoothstep(.08,.72,h));q.em=mix(1.6,7.5,h*h);q.r=1.;q.ao=1.;break;}
  if(i.t.z>.5){ // 砂の竜巻: 斜めに巻き上がる筋。縁ほど薄い
   let u=uv.x/6.2831853;let a=nz(vec2f(u*2.+uv.y*.0034-tm*.42,uv.y*.0017-tm*.05));let b=nz(vec2f(u*5.+uv.y*.0095-tm*1.05,uv.y*.0060-tm*.16));let c_=nz(vec2f(u*13.+uv.y*.022-tm*2.4,uv.y*.017-tm*.4));let e=abs(dot(n0,V_(W)));let d=a.r*.46+b.g*.38+c_.r*.18;let sh=i.t.w;let top=smoothstep(385.,120.,uv.y);let ft=smoothstep(0.,26.,uv.y);let th=mix(1.04,.47,smoothstep(.04,.92,e))+(1-top)*.62+(1-ft)*.10+sh*.13;if(d<th+.34*(h21(floor(i.p.xy)+fract(tm*7.)*61.)-.5)){discard;}
   let lt=smoothstep(.36,.66,b.r*.5+a.g*.3+c_.g*.22);q.c=mix(vec3f(.46,.300,.170),vec3f(.70,.510,.315),lt);q.r=.98;q.ao=mix(.80,1.,lt);q.n=normalize(n0*.42+vec3f(0.,.62,0.)+(b.rgb-.5)*.8);q.tr=.6;break;}
  let v=uv.y-tm*27.;let o_=dot(W.xz,vec2f(.0031,.0047));let a=nz(vec2f(uv.x*.052+o_,v*.0065));let wb=(a.g-.5)*1.6;let b=nz(vec2f((uv.x+wb)*.21+o_*2.3,v*.017));let s1=nz(vec2f((uv.x+wb)*.47+o_*5.,v*.0052+.3));let c_=nz(vec2f((uv.x+wb)*1.55+o_*9.,v*.024));let g_=nz(vec2f(uv.x*3.1,v*.11));let e=1-abs(uv.x+wb*.8)/8.;
  let near=1-smoothstep(160.,420.,D);let st=mix(.5,c_.g*.6+s1.b*.4,.35+.65*near);let d=a.r*.30+b.g*.24+s1.r*.24+st*.30+(g_.r-.5)*.10*near;let th=mix(.80,.46,smoothstep(.0,.55,e));if(d<th+.17*(h21(floor(i.p.xy)+fract(tm*7.)*61.)-.5)){discard;}
  let lt=smoothstep(.40,.64,s1.r*.40+c_.g*.42+b.r*.18);q.c=mix(vec3f(.30,.175,.085),vec3f(.80,.585,.345),lt)*(.80+.40*g_.g);q.r=.95;q.ao=mix(.42,1.,lt);q.n=normalize(n0+normalize(cross(n0,vec3f(0,1,0))+vec3f(1e-4))*((s1.g-.5)*2.4+(c_.r-.5)*2.6));q.tr=.22;}
 case 127:{ // 敵の殻: くすんだ瑠璃の釉薬。金の縁、細かいひび
  let p=vec2f(lp.x*1.1,lp.z+lp.y*.8);let l=max(line_(p.y*.42,.035),line_(p.x*.36+.5,.02));let g=nz(p*.12+i.t.y*3.);let cz=crackN(p*9.);q.c=lapis(p*.35+i.t.y);let ch=smoothstep(.57,.63,g.r*.6+nz(p*.55).g*.4);q.c=mix(q.c,vec3f(.40,.265,.150),ch);let gd=smoothstep(.30,.62,uv.y)*(1-ch);q.c=mix(q.c,vec3f(.83,.54,.18),gd);q.me=gd*.95;q.r=mix(mix(.17,.80,ch),.28,gd);q.c*=1-.6*l;q.c*=1-.30*(1-smoothstep(.004,.016,cz))*(1-ch);q.ao=mix(.4,1.,uv.x);q.n=bump(n0,W,-l*.03-ch*.02);let fl=sat(max(k-1.,0.)*.5);q.c=min(q.c*(1.+2.2*fl)+vec3f(.42,.27,.11)*fl,vec3f(1.));q.me*=1.-.6*fl;}
 case 32:{ // 敵の骨組み: 焼けた青銅
  let p=vec2f(lp.x+lp.y*.5,lp.z);let g=nz(p*.14+i.t.y*5.);let g2=nz(p*.7);q.c=mix(vec3f(.115,.070,.040),vec3f(.245,.150,.080),g.r)*(.6+.7*g2.g);q.c=mix(q.c,vec3f(.105,.165,.140),smoothstep(.58,.70,g.b*.6+g2.r*.4)*.6);q.me=.75;q.r=.36+.25*g2.r;q.c=mix(q.c,vec3f(.62,.42,.20),smoothstep(.3,.8,uv.y)*.5);q.ao=mix(.35,1.,uv.x);q.n=bump(n0,W,g2.g*.012);let fl=sat(max(k-1.,0.)*.5);q.c=min(q.c*(1.+2.2*fl)+vec3f(.42,.27,.11)*fl,vec3f(1.));q.me*=1.-.6*fl;}
 case 33:{if(i.t.z>1.5){ // 船の日輪: 打ち出した光線と、縁だけが焼けた金
   let d=lp.xy-vec2f(0.,18.4);let R=length(d)/5.2;let a=atan2(d.y,d.x);let ry=abs(fract(a*2.5464791+.5)-.5)*2.;let rr=smoothstep(.30,.42,ry)*step(.36,R)*step(R,.80);let g=nz(d*.13);let rg=1-smoothstep(.03,.06,abs(R-.86));let co=1-smoothstep(.24,.32,R);q.c=mix(vec3f(.62,.33,.085),vec3f(1.,.42,.10),max(co,rr*.8))*(.7+.6*g.r);q.me=.85*(1-co);q.r=.34+.3*g.g;q.em=co*(1.3+.5*sin(tm*3.+i.t.y*9.))+rr*.30+max(k-1.,0.)*1.5;q.ao=1-.45*rg;q.n=bump(n0,W,(rr*.5-rg*.5+g.g*.1)*.4);break;}let fz=pow(sat(dot(n0,normalize(F.cam.xyz-W))),1.5);let gz=nz(lp.xy*.23+tm*.7);q.c=mix(vec3f(.72,.075,.010),vec3f(1.,.58,.20),sat(fz*1.15-.12));q.em=7.*(.35+abs(i.t.z))*(.10+1.05*fz*fz)*(.72+.56*gz.g)+max(k-1.,0.)*6.;q.r=.3;} // 目と日輪
 case 34:{ // 動く砂(砂の山・砂の波)。i.t.w>0 は高い砂の波: 面を砂が滝のように流れ、頂は明るくほぐれる
  let s=sandS(W,n0,D);q.c=s.c;q.n=s.n;q.r=s.r;let g=nz(vec2f(uv.x*.09,uv.y*.05-tm*.55));q.c*=.82+.36*g.r;q.n=normalize(q.n+vec3f(g.g-.5,0.,g.b-.5)*.55);q.tr=.35;if(i.t.w>.5){let u=atan2(lp.z,lp.x)*159.155;let y=uv.y;let tg=normalize(vec3f(-n0.z,0.,n0.x)+vec3f(1e-4,0.,0.));let a=nz(vec2f(u*.011+y*.006,y*.015-tm*.20));let b=nz(vec2f(u*.030+a.g*.28,y*.024-tm*.42));let c1=nz(vec2f(u*.085+a.g*.55+b.b*.15,y*.060-tm*.85));let w=a.r*.45+b.g*.35+c1.b*.25;let tp=smoothstep(.62,1.,lp.y);if(w<tp*.62+.16*(h21(floor(i.p.xy)+fract(tm*7.)*61.)-.5)-.02){discard;}q.c=mix(vec3f(.50,.315,.172),vec3f(.76,.53,.30),sat(smoothstep(.36,.66,w)+tp*.35));q.ao=mix(.62,1.,smoothstep(.36,.60,w));q.n=normalize(n0+tg*((a.g-.5)*2.2+(b.r-.5)*2.0+(c1.g-.5)*1.2)+vec3f(0.,(b.b-.5)*1.2,0.));q.r=.95;q.tr=.45;}}
 case 36:{ // 吹き流しの布。色のあせた茜。i.t.z=根元からの割合 i.t.w=1節の長さ。先へ細り、裾は裂けてほつれる
  let s=i.t.z+uv.y*i.t.w;let ph=i.t.y*31.;let g=nz(vec2f(uv.x*.35+ph,s*.8));let g2=nz(vec2f(uv.x*1.7+ph,s*5.));let g3=nz(vec2f(uv.x*7.,s*2.2+ph));let hw=.5*(1-.42*s)-.05*g2.g;let e=hw-abs(uv.x);let tear=smoothstep(.62,1.02,s);
  if(e<0.||s>1.-.30*g3.r*tear-.10*g2.b||(tear>0.&&g3.g<tear*.44)||abs(uv.x+.02)<(s-.80)*.7||g2.r*.6+g.b*.4>.665){discard;}
  // 風のひだ: 根元の角から斜めに走る深い筋と、細かいしわ
  let f1=cos(uv.x*13.+s*9.-tm*2.6+g.r*5.);let f2=cos(uv.x*5.-s*17.+tm*4.2+g.g*6.);let up=normalize(vec3f(0,1,0)-n0*n0.y);let al=cross(n0,up);var N=normalize(n0+up*(f1*.42+(g2.g-.5)*.5)+al*(f2*.38+(g2.b-.5)*.4));
  q.c=mix(vec3f(.33,.060,.034),vec3f(.50,.150,.070),g.g);q.c=mix(q.c,vec3f(.56,.36,.19),smoothstep(.44,.66,g.b*.6+g2.g*.3+s*.22)*.8);q.c*=.80+.26*g3.b;q.c=mix(q.c,vec3f(.62,.45,.25),(1-smoothstep(.018,.032,abs(e-.055)))*.75);q.ao=.62+.38*sat(f1*.5+.5);q.r=.92;q.tr=.75;q.n=select(N,-N,dot(n0,V_(W))<0.);}
 case 38:{ // ひびの貼り紙。uv=(横m, 高さm)。剥がれた明るい地肌と、枝分かれした深い割れ目。i.t.z=狙える時の光
  let p=vec2f(uv.x,uv.y-10.5);let sd=i.t.y*40.;let R=length(p*vec2f(1.,.66));let nn=nz(uv*.045+sd);let n2_=nz(uv*.17+sd);let wq=uv+(ns_(uv*.05+sd,2.5).rg-.5)*3.4;let e1=vcr(wq*vec2f(.24,.15)+sd).x;let e2=vcr(wq*vec2f(.55,.38)+sd+9.).x;let rd=R+(nn.r-.5)*13.+(n2_.g-.5)*4.;
  let sp=1-smoothstep(5.2,5.7,rd);let tp=sat(1.25-R/11.);let ck=max(1-smoothstep(.055*tp,.055*tp+.02,e1),(1-smoothstep(.05*tp,.05*tp+.03,e2))*step(rd,6.6))*step(R,12.5);if(max(sp,ck)<.4){discard;}
  let dp_=nz(uv*.09+sd*1.3);let k1=triS(0,lp+i.t.y*31.,ln,.13);q.c=mix(vec3f(.42,.275,.155),vec3f(.74,.555,.350),k1.w*.6+dp_.r*.4);q.c=mix(q.c,mix(vec3f(.035,.022,.016),vec3f(.24,.155,.090),F.zone.x*smoothstep(70.,190.,D)),ck);q.n=bump(n0,W,(k1.w*.7+smoothstep(5.7,3.2,rd)*-1.4-ck*.9));q.r=.93;q.ao=mix(.75,.25,ck);if(ck>.5&&i.t.z>.0){q.c=vec3f(1.,.62,.22);q.em=i.t.z*2.6;}}
 case 37:{ // 参道の敷石。uv=(道のりm, 左右m)。石は1枚ずつ抜け、残った石の上を砂が流れる(uvはmなので stone() は使わない)
  let br=floor(uv.x/5.2);let bw=7.4*(.75+.5*h21(vec2f(br,9.1)));let bo=h21(vec2f(br,3.7))*7.4;let bc=floor((uv.y+bo)/bw);let id=h21(vec2f(bc,br*1.7));let i2=h21(vec2f(br*2.3+.7,bc+4.1));let sc=vec2f((br+.5)*5.2,(bc+.5)*bw-bo);
  let bx=fract((uv.y+bo)/bw)*bw;let by=fract(uv.x/5.2)*5.2;let e=min(min(bx,bw-bx),min(by,5.2-by));let px=max(fwidth(uv.x),fwidth(uv.y));let j=(1-smoothstep(.08,.17+px*1.2,e))*sat(.55/max(px,.02));
  let bury=textureSampleLevel(tNoise,sR,sc*.011,0.).r*.6+(1-smoothstep(17.,11.5,abs(sc.y)))*.42+(id-.5)*.20+smoothstep(19480.,19900.,uv.x)*.42;if(bury>.47){discard;}
  let g=nz(uv*.021);let g2=nz(uv*.11);let dr=smoothstep(.50,.63,g.r*.5+g2.g*.25+bury*.55);let k1=triS(0,W+id*13.,n0,.12);let wt=weather(W,n0);let ck=(1-smoothstep(.018,.045+px*.12,vcr(uv*.17+id*9.).x))*step(.52,i2)*(1-smoothstep(120.,260.,D));let ln_=1-smoothstep(.10,.22+px,abs(abs(uv.y)-4.1));
  var c=mix(vec3f(.415,.345,.275),vec3f(.335,.250,.190),smoothstep(.35,.75,id));c=mix(c,vec3f(.300,.140,.098),step(.80,fract(br/6.+.01))*.85);c*=(.74+.52*i2)*(.66+.60*wt.x)*mix(1.,lum(k1.rgb)*3.1,.45);
  let s=sandS(W,n0,D);let gap=max(j,max(ck,ln_*.7));c=mix(c,mix(c*.30,s.c*.62,.45),gap);q.c=mix(c,s.c,dr);
  let nt=normalize(n0+vec3f(id-.5,0.,i2-.5)*.13);q.n=normalize(mix(bump(nt,W,k1.w*.15-gap*.26),s.n,dr));q.r=mix(.80,.94,dr);q.ao=1-.45*gap*(1-dr);}
 case 39:{ // 都の家と祠: 塗り壁が剥げて日干しれんがが見える
  let p=wallUV(lp,ln);let g=nz(p*.031+i.t.y*3.);let g2=nz(p*.17);let br=block(p,vec2f(1.35,.52));let ch=smoothstep(.50,.60,g.r*.6+g2.g*.42);let st=weather(W,n0);let hue=h21(floor(vec2f(i.t.y*91.,p.x/9.5)));var c0=mix(vec3f(.56,.415,.265),vec3f(.62,.475,.335),hue);c0=mix(c0,vec3f(.42,.215,.125),step(.80,hue)*.55);var b2=br;b2.j*=ch;b2.id=mix(.5,br.id,ch);q=stone(i,n0,mix(c0,vec3f(.40,.265,.155),ch),b2,vec2f(0.),.0,vec3f(0.));let dn=smoothstep(13.,0.,abs(p.y-1.))*0.;q.c*=1-dn;}
 default:{q.c=vec3f(1.,.80,.45);q.em=2.5*k;q.r=.3;}
 }return q;}
`;
const SKY0=/*wgsl*/`let ft=c.r*.62+c.g*.38+(cl-1)*.30-.455;`,SKY1=/*wgsl*/`let ft=c.r*.62+c.g*.38+(cl-1)*.34-.500;`;
export function shader(n,c,{swap,rep,has}){
 if(n==='BAKE_SKY'){c=rep(c,SKY0,SKY1);
  // 地平は舞い上がった砂で白金色に。上へ行くほど濃い青
  return rep(c,' if(d.y<0.){c=mix(horizon',` {let y=max(d.y,0.);let g=exp(-y*8.5);let sd=sT*(vec3f(.046,.034,.022)+vec3f(.36,.225,.105)*pow(sat(mu*.5+.5),5.))+horizon*.32;c=mix(c,sd,g*.66);c*=mix(vec3f(1.),vec3f(.80,.93,1.08),smoothstep(.12,.6,y)*.7);}
 if(d.y<0.){c=mix(horizon`).replace('horizon*vec3f(.20,.24,.28)','c*vec3f(.62,.50,.40)')}
 if(has(c,'cloudSh'))c=swap(c,'cloudSh',`fn cloudSh(p:vec3f)->f32{let q=(p.xz+F.sun.xz/F.sun.y*(1500-p.y))*.00011+vec2f(F.cam.w*.0004,0);let n=textureSampleLevel(tNoise,sR,q,0).r;return mix(mix(.28,1.,smoothstep(.36,.54,1-n)),1.,F.zone.z)*mix(1.,.13+1.0*smoothstep(.50,.63,textureSampleLevel(tNoise,sR,q*5.3+vec2f(F.cam.w*.011,-F.cam.w*.006),2.).g),F.zone.x);}`);
 // 遠くは舞う砂で明るくかすみ、手前・中・奥が分かれる
 if(has(c,'aerial'))c=swap(c,'aerial',SKR+`fn aerial(col:vec3f,rp:vec3f)->vec3f{let d=length(rp);let dir=rp/max(d,.001);let y0=max(F.cam.y,0.);let y1=max(F.cam.y+rp.y,0.);let k=1-.92*F.zone.z;let ex=(vec3f(.72,.92,1.25)*1.9e-5*exp(-(y0+y1)*.5/900.)+vec3f(.86,1.,1.16)*4.4e-5*exp(-(y0+y1)*.5/150.))*d*k;let T=exp(-ex);
 let sd=normalize(vec3f(dir.x,max(dir.y,.045),dir.z));let sk=textureSampleLevel(tSky,sC,skr(sd),5.).rgb;return col*T+sk*(1-T)*vec3f(1.02,.93,.86);}`);
 if(has(c,'redz'))c=swap(c,'redz','fn redz(p:vec3f)->f32{return 0.;}');
 if(has(c,'cave'))c=swap(c,'cave','fn cave(p:vec3f)->f32{return 0.;}');
 const lib=['LIGHT','FROX','PDRAW','PROPS','TERRAIN'].includes(n);
 if(lib&&n!=='PROPS'&&n!=='TERRAIN')c=c.replace('fn farSh(',()=>LIB+'fn farSh(');
 if(lib&&n!=='PROPS'&&n!=='TERRAIN'){c=swap(c,'farSh',`fn farSh(p:vec3f)->f32{let h=hallIn(p);if(h>.5){return step(length(p-F.cam.xyz),880.);}let m=textureSampleLevel(tMap,sC,mapUV(p),0);return smoothstep(m.y-14,m.y+10,p.y);}`);
  c=swap(c,'skyVis',`fn skyVis(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,mapUV(p),0);let t=sat((p.y-m.x)/120.);return mix(mix(m.z,m.w,t),.012,hallIn(p));}`)}
 if(n==='FROX'){c=rep(c,'let g=.62;let ph=','if(sDv>1e-6||F.zone.x>.01){s*=stormSh(p);}let g=.62;let ph=');c=swap(c,'dens',TOR+`fn dens(p:vec3f,cv:f32)->f32{let h=hallIn(p);let a=textureSampleLevel(tVol,sR,p*vec3f(.0026,.0058,.0026)+vec3f(F.cam.w*.012,0,F.cam.w*.006),0.);let b=textureSampleLevel(tVol,sR,p*.011+vec3f(F.cam.w*.05,F.cam.w*.01,0),0.);let k=smoothstep(.40,.74,a.r*.7+b.g*.32);let g=textureSampleLevel(tMap,sC,mapUV(p),0).x;
 // 砂の上を低く流れる砂煙
 let low=exp(-max(p.y-g,0.)/9.);var d=.000014+.000055*exp(-max(p.y,0.)/110.)+.0030*k*k*low*(1-h);d=mix(d,.00050+.00105*k,h);sDv=stormD(p);if(F.zone.x>.01&&h<.5){ // 嵐の中: 地面をはって流れる砂の幕。風の向きに長く、目の前を横切っていく
  let q=vec2f(dot(p.xz,WD),dot(p.xz,WP));let v1=textureSampleLevel(tVol,sR,vec3f(q.x*.0021-F.cam.w*.085,p.y*.010,q.y*.0074),0.);let v2=textureSampleLevel(tVol,sR,vec3f(q.x*.0068-F.cam.w*.21,p.y*.026,q.y*.021+.4),0.);let w=v1.r*.62+v2.g*.38;let hh=max(p.y-g,0.);
  sDv+=F.zone.x*(.0005*exp(-hh/70.)+.0080*smoothstep(.50,.70,w)*exp(-hh/(6.+17.*v1.g)))+${torC(1)}+${torC(2)};}return d+sDv;}`);
  // 稲妻: 嵐の奥が一瞬だけ内側から光る
  c=rep(c,'var v=vec4f(L_*d,d);','{if(F.zone.y>0.){L_*=mix(vec3f(1.),mix(vec3f(1.02,.64,.40),vec3f(.92,.74,.40),F.zone.x),sat(sDv/max(d,1e-7)));}let sm=F.zone.x*(1-smoothstep(300.,900.,p.y));L_+=F.sunc.rgb*vec3f(.0085,.0066,.0090)*sm+vec3f(.62,.72,1.)*F.zone.w*sm*(.15+.85*smoothstep(120.,1300.,D));}var v=vec4f(L_*d,d);');c=rep(c,'0.),v,.14);','0.),v,mix(.14,.62,sat(F.zone.w)));')}
 if(n==='LIGHT'){
  c=swap(c,'skyCol',STSKY+`fn skyCol(dir:vec3f,uv:vec2f)->vec3f{var c=textureSampleLevel(tSky,sC,skr(dir),0.).rgb;let sx=F.zone.x;if(sx>.004){c=mix(c,stormSky(dir)*(1.+5.*F.zone.w)+vec3f(.62,.72,1.)*F.zone.w*.8,sx);}let mu=dot(dir,F.sun.xyz);let k=smoothstep(.99995,.99998,mu);let cl=lum(c);c+=F.sunc.rgb*900.*k*exp(-cl*.12)*(1-.994*sx);c+=F.sunc.rgb*(1-.6*sx)*(.10*pow(sat(mu),700.)+.016*pow(sat(mu),40.)+.004*pow(sat(mu),7.));var f=fog(uv,2150.);if(sx>.004){ // 嵐の中の空: 渦の天井は霧ごしにも見せ、雲の切れた地平だけ金色に抜く(形のある物には掛からないので、遺跡は影絵になる)
   let fa=mix(f.a,max(f.a,.46),sx);f=vec4f(f.rgb*(1-(fa-f.a)*1.25),fa);let az=vec2f(atan2(dir.z,dir.x)*1.6,F.cam.w*.006);let n1=textureSampleLevel(tNoise,sR,az*vec2f(.16,1.),2.).r;let n2=textureSampleLevel(tNoise,sR,az*vec2f(.62,1.)+vec2f(.3,dir.y*.9),2.).g;let tp=.045+.20*smoothstep(.36,.66,n1)+.05*(n2-.5);let y=dir.y;let bd=smoothstep(-.06,.012,y)*(1-smoothstep(tp*.35,tp,y));let ed=exp(-pow((y-tp)*26.,2.));let hz=(.42+.58*smoothstep(.30,.62,n1))*(.62+.75*pow(sat(mu*.5+.5),3.))*clamp(1.25-lum(f.rgb)*1.1,.22,1.);
   return c*f.a*(1-.35*bd)+f.rgb+sx*hz*(vec3f(2.75,1.50,.58)*bd*(.80+.40*n2)+vec3f(.55,.24,.10)*ed);}return c*f.a+f.rgb;}`);
  // 日なたの砂からの照り返しは、影の中の下向き・横向きの面を暖め、空は青紫を足す
  c=rep(c,'textureSampleLevel(tIrr,sC,n,0.).rgb*warm;','textureSampleLevel(tIrr,sC,skr(n),0.).rgb*warm*mix(vec3f(.40,.47,1.34),vec3f(1.),hallIn(p));');c=c.split('textureSampleLevel(tSpec,sC,R,').join('textureSampleLevel(tSpec,sC,skr(R),');
  c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(.30,.17,.10)*.10*(1-hallIn(p));}');
  c=swap(c,'stageLit',`fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{let h=hallIn(p);let up=n.y*.5+.5;let m=textureSampleLevel(tMap,sC,mapUV(p),0);let q=p+vec3f(-n.x,0.,-n.z)*0.;let lg=exp(-max(q.y-m.x,0.)/70.);
  var c=df*ao*(1-h)*(F.sunc.rgb*vec3f(.62,.36,.175)*.026*(1-up)*lg*farSh(p+vec3f(0,14,0))+vec3f(.17,.175,.66)*1.0*(.35+.65*up));
  c+=df*ao*F.zone.x*vec3f(.62,.72,1.)*F.zone.w*2.2;
  if(h>.0){ // 神殿の中: 天井の穴から落ちた光が床で跳ね返り、まわりの柱を下から照らす
   let P=hallP(p);let k=round((P.x-${fx(HOLE.first)})/${fx(HOLE.step)});let sd=normalize(F.sun.xyz);let s2=vec2f(dot(sd.xz,HD),dot(sd.xz,vec2f(-HD.y,HD.x)));let t=${fx(HALL.h)}/max(sd.y,.2);for(var j=-1;j<=1;j++){let kk=k+f32(j);if(kk<0.||kk*${fx(HOLE.step)}+${fx(HOLE.first)}>HLN-330.){continue;}var g=vec3f(kk*${fx(HOLE.step)}+${fx(HOLE.first)}-s2.x*t,5.,(select(-1.,1.,fract(kk*.5)<.25))*14.-s2.y*t);g.z=clamp(g.z,-46.,46.);let e=g-P;let r2=dot(e,e);let nl=vec3f(dot(n.xz,HD),n.y,dot(n.xz,vec2f(-HD.y,HD.x)));let w=sat(dot(nl,e)/sqrt(r2)*.72+.28);c+=h*df*ao*F.sunc.rgb*vec3f(.72,.46,.255)*w*175./(r2+760.+r2*r2/8500.);}
   c+=h*df*ao*(vec3f(.068,.072,.225)*(.4+.6*up)+vec3f(.078,.050,.066)*(1-up));}
  return c;}`)}
 if(n==='FINAL'){c=rep(c,'c*=E[0]*F.ex[1].z;','c*=mix(1.02,clamp(E[0],.45,2.6),.42)*F.ex[1].z;');c=rep(c,'vec3f(1.035,1.,.985)','vec3f(1.020,1.,1.)');c=rep(c,'mix(vec3f(.90,.98,1.09),vec3f(1.05,1.0,.94),smoothstep(.08,.62,l)),.65)','mix(vec3f(.88,.93,1.22),vec3f(1.055,1.0,.92),smoothstep(.08,.50,l)),.9)')}
 if(n==='TERRAIN')c=swap(c,'fs',SURF);
 if(n==='PROPS'){c=rep(c,'@fragment fn fs(i:VO)->GO{',MAT+'@fragment fn fs(i:VO)->GO{');const a='else if(m>=80){let q=mat2(m,i,n);';c=rep(c,a,'else if(m>=120||(m>=32&&m<=39)){let q=sandyM(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;id=.2;}\n '+a)}
 return c}
