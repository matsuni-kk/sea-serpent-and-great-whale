// 宇宙の面のシェーダー差し替え。影は plan.js の lit / litShip と同じ地図・同じ式を読む
import{SUN,SX,SY,CELL,HULL,sunmap,course}from'./plan.js';import{MAT}from'./ships.js';import{LANE,MOON}from'./ring.js';import{smooth}from'../../math.js';
const n=x=>{const s=String(+(+x).toFixed(6));return/[.e]/.test(s)?s:s+'.'},v3=a=>`vec3f(${a.map(n).join(',')})`,D=Math.PI/180;
const dirA=(az,el)=>[Math.cos(el*D)*Math.cos(az*D),Math.sin(el*D),Math.cos(el*D)*Math.sin(az*D)];
export const PLANET=dirA(-40,-5);
// 区域ごとの空。[惑星の方位, 高さ, 見かけの半径(度), 恒星の光輪の色, 環と塵の色, 銀河の明るさ, 恒星の光の色, 星雲ともやの色(1区域1色)] u=区域の番号(間はなめらかに移る)。最後の区域は、足もとに惑星の丸い地平が広がる夜明け側
const ZN=[[-40,-5,25,[1,1,1],[1.02,1,.95],1,[27,24.2,20.4],[1.05,.78,.52]],[-112,-5,25,[.52,.96,1.52],[.80,1.02,1.17],1.9,[25.6,24.6,22.8],[.42,.80,1.05]],[-40,-5,25,[1,.92,.82],[1.16,.86,.68],1.1,[27,24.2,20.4],[2.15,1.08,.74]],[-40,-5,25,[1,1,1],[1.02,1,.95],1,[27,24.2,20.4],[1.0,.80,.56]],[17,-35,40,[1,.84,.66],[1.02,1,.95],.9,[27,23.4,19.2],[1.85,1.12,.66]]];
const NEB=f=>`fn ${f}()->vec3f{let u=f32(u32(F.cave[7].x+.5)>>1u)/65536.;var A=array<vec3f,${ZN.length}>(${ZN.map(z=>v3(z[7])).join(',')});let i=min(u32(u),${ZN.length-2}u);return mix(A[i],A[i+1u],u-f32(i));}
`;
export const zoneU=s=>smooth(4650,5900,s)+smooth(9900,11500,s)+smooth(15400,16600,s)+smooth(16900,17700,s);
export const sunCol=u=>{const i=Math.min(ZN.length-2,Math.floor(u)),f=u-i;return ZN[i][6].map((a,k)=>a+(ZN[i+1][6][k]-a)*f)};
// 旗艦の有無(1ビット)と区域の番号を1つの数に詰める
export const packU=(u,on)=>(on?1:0)+2*Math.round(u*65536);
const ZW=`fn zU()->f32{return f32(u32(F.cave[7].x+.5)>>1u)/65536.;}
const ZP=array<vec3f,${ZN.length}>(${ZN.map(z=>v3([z[0]*D,z[1]*D,Math.sin(z[2]*D)])).join(',')});const ZH=array<vec4f,${ZN.length}>(${ZN.map(z=>`vec4f(${[...z[3],z[5]].map(n).join(',')})`).join(',')});const ZR=array<vec3f,${ZN.length}>(${ZN.map(z=>v3(z[4])).join(',')});
var<private> kPL:vec3f;var<private> kPR:f32;var<private> kHT:vec4f;var<private> kRT:vec3f;
fn setZ(){let u=zU();let i=min(u32(u),${ZN.length-2}u);let f=u-f32(i);let a=mix(ZP[i],ZP[i+1u],f);kPL=vec3f(cos(a.y)*cos(a.x),sin(a.y),cos(a.y)*sin(a.x));kPR=a.z;kHT=mix(ZH[i],ZH[i+1u],f);kRT=mix(ZR[i],ZR[i+1u],f);}`;
// 毎コマの値: cave[0..2]=旗艦の後ろ半分 位置・前・上 / [3..5]=前半分 / [6]=(焼射の強さ, 灼けた光, 割れた岩のビット) / [7]=(旗艦がいる, 予兆 0..1, 自機の日なた)
const SHADE=()=>{const M=sunmap(course());return`
const kMU=${n(M.u0)};const kMV=${n(M.v0)};const kMC=${n(1/CELL)};const kSX=${v3(SX)};const kSY=${v3(SY)};const kSN=${v3(SUN)};
const HBC=array<vec3f,${HULL.length}>(${HULL.map(q=>v3(q[0])).join(',')});const HBE=array<vec3f,${HULL.length}>(${HULL.map(q=>v3(q[1])).join(',')});const HBS=array<i32,${HULL.length}>(${HULL.map(q=>q[2]).join(',')});
fn shipSh(p:vec3f)->f32{if((u32(F.cave[7].x+.5)&1u)==0u){return 1.;}var L_=0.;for(var h=0;h<2;h++){let o=F.cave[h*3].xyz;let d=p-o;let ax=cross(d,kSN);if(dot(ax,ax)>112000.||dot(d,kSN)>330.){continue;}let f=F.cave[h*3+1].xyz;let u=F.cave[h*3+2].xyz;let r=cross(f,u);let q=vec3f(dot(d,f),dot(d,u),dot(d,r));var k=vec3f(dot(kSN,f),dot(kSN,u),dot(kSN,r));k=select(k,vec3f(1e-5),abs(k)<vec3f(1e-5));
 for(var i=0;i<${HULL.length};i++){if(HBS[i]!=h){continue;}let t0=(HBC[i]-HBE[i]-q)/k;let t1=(HBC[i]+HBE[i]-q)/k;let lo=min(t0,t1);let hi=max(t0,t1);let a=max(max(lo.x,lo.y),max(lo.z,0.));let b=min(hi.x,min(hi.y,hi.z));L_+=max(0.,b-a);}}return 1-smoothstep(20.,60.,L_);}
fn rockSh(p:vec3f)->f32{let x=(dot(p,kSX)-(${n(M.u0)}))*${n(1/CELL)}-.5;let y=(dot(p,kSY)-(${n(M.v0)}))*${n(1/CELL)}-.5;let z=dot(p,kSN);let i=vec2i(floor(vec2f(x,y)));let f=fract(vec2f(x,y));let off=i32(F.cave[6].z+.5);var s=0.;for(var k=0;k<4;k++){let a=vec2i(k&1,k>>1);let c=i+a;let w=select(1-f.x,f.x,a.x==1)*select(1-f.y,f.y,a.y==1);if(any(c<vec2i(0))||c.x>=${M.w}||c.y>=${M.h}){s+=w;continue;}let t=textureLoad(tMap,c,0);var l=sat((z-(t.x*32.+t.y)+9.)/12.);let id=i32(floor(t.w/32.));if(id>0&&((off>>u32(id))&1)==0){l=min(l,sat((z-(t.z*32.+t.w-f32(id)*32.)+9.)/12.));}s+=w*l;}return s;}
`};
const FAR=`fn farSh(p:vec3f)->f32{let a=rockSh(p);if(a<=.002){return 0.;}return a*shipSh(p);}`;
// 出来の空。星・銀河の帯・縞のある巨大惑星と環・恒星
const SKY=`
${ZW}
${LANE}
fn faceUV(d:vec3f)->vec3f{let a=abs(d);if(a.x>=a.y&&a.x>=a.z){return vec3f(d.zy/a.x,select(0.,1.,d.x>0.));}if(a.y>=a.z){return vec3f(d.xz/a.y,select(2.,3.,d.y>0.));}return vec3f(d.xy/a.z,select(4.,5.,d.z>0.));}
fn stars(d:vec3f,den:f32)->vec3f{let q=faceUV(d);var c=vec3f(0);for(var k=0;k<3;k++){let N_=array<f32,3>(26.,64.,150.)[k];let u=q.xy*N_;let g=floor(u);let r=h33(vec3f(g,q.z*7.+f32(k)*31.));let e=(fract(u)-.2-.6*r.xy)/N_;let r2=h33(vec3f(g.yx,q.z*3.+f32(k)*17.+5.));if(r2.x>array<f32,3>(.55,.5,.42)[k]*(.45+den)){continue;}let m=pow(r.z,array<f32,3>(5.,4.,3.)[k]);let sg=.00062+.00055*m*select(0.,1.,k==0);let tw=1.;c+=mix(vec3f(1.,.80,.62),vec3f(.72,.84,1.),r2.y)*exp(-dot(e,e)/(sg*sg))*array<f32,3>(2.6,1.0,.42)[k]*(.12+m)*tw;}return c;}
fn ringD(r:f32)->f32{let a=textureSampleLevel(tNoise,sR,vec2f(r*.31,.37),1.).r;let b=textureSampleLevel(tNoise,sR,vec2f(r*1.7,.71),1.).g;let c=textureSampleLevel(tNoise,sR,vec2f(r*7.,.13),2.).b;var e=smoothstep(.34,.62,a*.5+b*.35+c*.15);e*=smoothstep(1.28,1.42,r)*(1-smoothstep(4.6,7.5,r));e*=1-.92*(smoothstep(1.96,1.99,r)*(1-smoothstep(2.08,2.11,r)));e*=1-.85*(smoothstep(3.02,3.04,r)*(1-smoothstep(3.10,3.13,r)));return e;}
fn planetC(d:vec3f,t:f32)->vec3f{let nn=(d*t-kPL)/kPR;let ax=normalize(vec3f(.22,.95,.20));let la=dot(nn,ax);let u=normalize(cross(ax,vec3f(1,0,0)));let w=cross(u,ax);let lo=atan2(dot(nn,w),dot(nn,u));let T=F.cam.w*.0009;
 let sh=.5+.5*sin(la*31.);let wv=textureSampleLevel(tNoise,sR,vec2f(lo*.19+T*(1.+sh),la*1.6),1.);let w2=textureSampleLevel(tNoise,sR,vec2f(lo*.52-T*sh*2.+wv.r*.10,la*4.2+wv.g*.16),1.);let w3=textureSampleLevel(tNoise,sR,vec2f(lo*1.6+w2.r*.10,la*11.+w2.g*.22),1.);
 let y=la+(wv.r-.5)*.09+(w2.g-.5)*.045+(w3.b-.5)*.016;let b1=textureSampleLevel(tNoise,sR,vec2f(.21,y*.95),2.).r;let b2=textureSampleLevel(tNoise,sR,vec2f(.63,y*3.1),2.).g;let b3=textureSampleLevel(tNoise,sR,vec2f(.87,y*8.),1.).b;
 var c=mix(vec3f(.115,.205,.255),vec3f(.40,.45,.45),smoothstep(.34,.66,b1*.6+b2*.4));c=mix(c,vec3f(.33,.275,.225),smoothstep(.56,.70,b2)*.6);c=mix(c,vec3f(.68,.69,.65),smoothstep(.58,.74,b3*.6+w3.g*.4)*.5);c*=.72+.55*w3.r;
 // 嵐の渦
 let sp=normalize(-kPL+vec3f(-.10,-.32,.42));let sd=distance(nn,sp)/.16;let sr=sd+(w2.r-.5)*.5;c=mix(c,mix(vec3f(.60,.58,.52),vec3f(.27,.27,.26),.5+.5*sin(sr*16.)),(1-smoothstep(.75,1.15,sr))*.8);
 let nl=dot(nn,kSN);let nv=sat(-dot(nn,d));var day=smoothstep(-.10,.55,nl);let tm=smoothstep(-.16,.02,nl)*(1-smoothstep(.02,.30,nl));
 // 環の影が縞になって落ちる
 let pp=nn*kPR;let rs=-pp.y/kSN.y;var rsh=0.;if(rs>0.){rsh=ringD(length(pp.xz+kSN.xz*rs)/kPR);}day*=1-.75*rsh;
 let sc=lum(F.sunc.rgb);var o=c*day*sc*.115+c*vec3f(1.2,.52,.24)*tm*sc*.030;let z4=smoothstep(3.2,4.,zU());let ng=1-smoothstep(-.30,.04,nl);o+=c*vec3f(.35,.50,.62)*(.020+.085*z4*ng*(.35+1.3*w3.g))*sc*.10;
 // 夜側: 雲の帯の奥で、ゆっくり灯って消える雷。帯の濃淡で透け方が変わる。1つの灯りは4秒前後で、点滅させない
 if(z4*ng>.01){let gu=vec2f(lo*9.,la*17.);let gb=floor(gu-.5);var lt=0.;for(var k=0;k<4;k++){let g0=gb+vec2f(f32(k&1),f32(k>>1));let r=h33(vec3f(g0,4.7));let e=(g0+.5+(r.xy-.5)*.8-gu)*vec2f(.85,1.);let tw=F.cam.w*(.10+.10*r.z)+r.x*9.;let on=step(.62,h33(vec3f(g0,floor(tw))).y);let f=fract(tw);let pl=smoothstep(0.,.25,f)*(1-smoothstep(.35,.95,f))*on;let dd=dot(e,e);lt+=pl*(exp(-dd*7.)*.55+exp(-dd*60.)*1.2)*(.3+r.y);}
  o+=mix(vec3f(1.,.60,.30),vec3f(1.,.86,.66),sat(lt))*lt*(.15+1.7*smoothstep(.40,.66,w3.r*.55+w2.b*.45))*z4*ng*sc*.0085;}
 let at=pow(1-nv,3.4);o+=mix(vec3f(.95,.42,.18),vec3f(.40,.66,.86),smoothstep(-.05,.35,nl))*at*smoothstep(-.28,.30,nl)*sc*.085;return o;}
fn galaxy(d:vec3f)->vec4f{let ax=normalize(vec3f(-.35,.62,.70));let b=dot(d,ax);let u=normalize(cross(ax,vec3f(0,0,1)));let w=cross(u,ax);let lo=atan2(dot(d,w),dot(d,u));let a=textureSampleLevel(tNoise,sR,vec2f(lo*.159,b*.55),2.);let e=textureSampleLevel(tNoise,sR,vec2f(lo*.477+a.g*.12,b*1.6+a.r*.2),2.);let g=textureSampleLevel(tNoise,sR,vec2f(lo*1.27,b*4.1)+e.rg*.15,1.);let bd=exp(-pow((b+(a.r-.5)*.30)/.30,2.));let ln=smoothstep(.44,.62,e.r*.62+g.g*.38)*exp(-pow((b+(a.b-.5)*.22)/.12,2.));let cl=smoothstep(.40,.72,a.g*.5+e.b*.32+g.r*.18);
 var c=mix(vec3f(.013,.024,.034),vec3f(.050,.043,.036),bd*cl)*(.25+cl*bd*2.2+.35*cl);c+=vec3f(.050,.022,.014)*smoothstep(.60,.80,e.g*.6+g.b*.4)*bd;c+=vec3f(.006,.028,.032)*smoothstep(.55,.78,a.b*.6+e.g*.4);c*=1-.80*ln;return vec4f(c,bd*(1-ln*.85));}
// 星雲: 恒星の側と地平の近くほど明るい。岩・艦・敵の暗い塊を、これを背にして読ませる
${NEB('nebS')}fn nebula(d:vec3f)->vec3f{let az=atan2(d.z,d.x);let a=textureSampleLevel(tNoise,sR,vec2f(az*.159,d.y*.33+.21),2.);let e=textureSampleLevel(tNoise,sR,vec2f(az*.477+a.g*.13,d.y*.95+a.r*.22),1.);let g=textureSampleLevel(tNoise,sR,vec2f(az*1.273+e.r*.11,d.y*2.7+e.g*.13),1.);let cl=smoothstep(.36,.68,a.r*.42+e.g*.36+g.b*.22);let ln=smoothstep(.46,.64,e.b*.55+g.r*.45);
 let w=.72+.62*exp(-acos(clamp(dot(d,kSN),-1.,1.))*1.15);let bd=.32+.95*exp(-pow((d.y-.10)/.48,2.));return nebS()*w*bd*(.044+.105*cl*(.45+.55*g.g*1.6))*(1.-.62*ln);}
fn skyBase(d:vec3f)->vec3f{
 let g=galaxy(d);let nb=nebula(d);var c=g.rgb*kHT.w+stars(d,g.w*1.4)*exp(-lum(nb)*9.)+nb;
 // 惑星
 let b=dot(d,kPL);let q=b*b-(1-kPR*kPR);var tp=1e9;if(b>0.&&q>0.){tp=b-sqrt(q);let e=sqrt(q)/kPR;c=mix(c,planetC(d,tp),smoothstep(0.,.035,e));}else if(b>0.){let h=sqrt(max(1-b*b,0.))/kPR-1;let rd=normalize(d-kPL*b);let nl=dot(rd,kSN);c+=mix(vec3f(.9,.42,.2),vec3f(.36,.62,.86),smoothstep(-.1,.4,nl))*exp(-h*46.)*smoothstep(-.35,.35,nl)*lum(F.sunc.rgb)*.05;}
 // 環: 惑星を取り巻く細かな岩の円盤。足もとから地平まで広がる
 if(d.y<-.0006){let t=kPL.y/d.y;if(t<tp&&t<60.){let p=d*t;let v=p.xz-kPL.xz;let r=length(v)/kPR;let an=atan2(v.y,v.x);let fw=sat(.004*t/max(-d.y,.01));var e=mix(ringD(r),.42*smoothstep(1.28,1.5,r)*(1-smoothstep(4.6,7.5,r)),smoothstep(.10,1.4,fw));
   // 足元は世界に固定した塵。粒(ring.js)と同じ式の濃さを敷き、岩の影も落とす
   let H=F.cam.y-RY;let wd=H*length(d.xz)/-d.y;let nk=1-smoothstep(5000.,11000.,wd);var gs=1.;if(nk>0.){let w=F.cam.xz+d.xz*(H/-d.y);let l=length(vec2f(wd,H))/F.out.y*(1.+.6*wd/H);let D_=laneD(w,l);let g1=textureSampleLevel(tNoise,sR,w/170.,clamp(log2(l*3.),0.,9.)).g;let g2=textureSampleLevel(tNoise,sR,w/47.,clamp(log2(l*10.9),0.,9.)).b;let nd=D_*(.40+.75*smoothstep(.34,.66,g1*.6+g2*.4));e=mix(e*.8,nd,nk);gs=mix(1.,rockSh(vec3f(w.x,RY,w.y)),nk);}
   let q3=vec3f(p.x,kPL.y,p.z)-kPL;let bb=-dot(q3,kSN);let cc=length(q3+kSN*bb)/kPR;let shd=select(1.,smoothstep(.96,1.04,cc),bb>0.)*(.12+.88*gs);let a=1-exp(-e*.085/max(-d.y,.010));let mu=dot(d,kSN);let ph=.55+1.9*pow(sat(mu),6.);let col=mix(vec3f(.50,.48,.45),vec3f(.44,.46,.47),smoothstep(1.8,3.0,r))*kRT;c=mix(c,col*lum(F.sunc.rgb)*(.030*ph*shd+.003)*(vec3f(1.04,1.,.94)),a*.93);}}
 return c;}
fn sunC(d:vec3f)->vec3f{let mu=dot(d,kSN);let wn=F.cave[7].y;let bn=F.cave[6].x;let R0=.030*(1+.10*wn+.34*bn);let a=acos(clamp(mu,-1.,1.));var o=vec3f(0);if(a<1.3){let x=dot(d,kSX);let y=dot(d,kSY);let an=atan2(y,x);let S_=F.sunc.rgb;let t=F.cam.w;
  if(a<R0*1.02){let e=a/R0;let g1=textureSampleLevel(tNoise,sR,vec2f(x,y)*13.+t*.006,0.).r;let g2=textureSampleLevel(tNoise,sR,vec2f(x,y)*37.-t*.010,0.).g;let ld=sqrt(max(1-e*e,0.));o+=S_*vec3f(1.,.90,.74)*(18.+34.*ld)*(.62+.75*(g1*.6+g2*.4))*(1+1.2*bn)*smoothstep(1.02,.97,e);}
  else{let h=a/R0-1;let f1=textureSampleLevel(tNoise,sR,vec2f(an*.318,h*.035-t*.010),1.).r;let f2=textureSampleLevel(tNoise,sR,vec2f(an*.955,h*.10-t*.022),0.).g;let st=pow(sat(f1*.7+f2*.5-.18),2.2)*2.6;
   o+=S_*vec3f(1.,.74,.46)*kHT.rgb*(exp(-h*5.5)*2.6+st*exp(-h*(1.15-.55*wn-.4*bn))*(.55+1.1*wn+1.7*bn));
   // 予兆: 縁から大きな炎の輪が立ち上がる
   let lp=abs(fract(an*.4775+t*.02)-.5)*2.;let H_=(.5+1.4*wn)*sqrt(max(1-lp*lp,0.));o+=S_*vec3f(1.,.50,.18)*wn*2.6*exp(-pow((h-H_)/(.10+.05*f2),2.))*smoothstep(.1,.5,f1);}
  o+=S_*vec3f(1.,.82,.62)*kHT.rgb*(.016*exp(-a*11.)+.0020*exp(-a*3.2))*(1+1.6*bn+.5*wn);}return o;}
`;
const SKYCOL=`fn skyCol(dir:vec3f,uv:vec2f)->vec3f{setZ();let b=dot(dir,kPL);var c=skyBase(dir);let hid=smoothstep(1-kPR*kPR,1-kPR*kPR+.002,b*b)*step(0.,b);c+=sunC(dir)*(1-hid);let f=fog(uv,2100.);return c*f.a+f.rgb;}`;
// 環境光の元。空の見た目とは別に、後ろの上から冷たい光、下(環)から照り返し
const ENV=`@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);
 let bk=normalize(vec3f(-.74,.42,-.42));let k=clamp(dot(d,bk),0.,1.);var c=vec3f(.020,.027,.038);c+=vec3f(.92,1.08,1.34)*(pow(k,4.)*.55+pow(k,30.)*6.0);
 let dn=clamp(-d.y+.02,0.,1.);c+=vec3f(.60,.56,.50)*(.34*pow(dn,.8)+.6*exp(-pow((d.y+.05)/.10,2.)));
 let pl=dot(d,${v3(PLANET)});c+=vec3f(.44,.44,.42)*smoothstep(.90,.93,pl)*.9;c+=vec3f(1.,.74,.48)*pow(clamp(dot(d,U[0].xyz),0.,1.),14.)*1.6;
 let w=textureSampleLevel(tN,s,d.xy*.31+d.z*.17,2.);c*=.72+.56*w.r;textureStore(o,i.xy,f,vec4f(c,1));}`;
export function shader(name,c,{swap,rep,has}){
 if(has(c,'cloudSh'))c=swap(c,'cloudSh','fn cloudSh(p:vec3f)->f32{return 1.;}');
 if(has(c,'cave'))c=swap(c,'cave','fn cave(p:vec3f)->f32{return 0.;}');
 if(has(c,'skyVis'))c=swap(c,'skyVis','fn skyVis(p:vec3f)->f32{return 1.;}');
 if(has(c,'aerial'))c=swap(c,'aerial',NEB('nebA')+`fn aerial(col:vec3f,rp:vec3f)->vec3f{let mo=distance(rp+F.cam.xyz,${v3(MOON.p)})<${n(MOON.R*2.6)};let T=exp(-max(length(rp)-250.,0.)*vec3f(4.6e-4,4.4e-4,4.1e-4)*select(1.,.20,mo));return col*T+select(nebA()*.042,vec3f(.030,.048,.066),mo)*(1-T);}`);
 if(has(c,'farSh'))c=swap(c,'farSh',SHADE()+FAR);
 if(name==='BAKE_SKY')c=swap(c,'main',ENV);
 if(name==='LIGHT'){c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(0.);}');c=swap(c,'skyCol',SKY+SKYCOL);
  // 惑星の縁からの照り返し。自機(26mより手前)には、縁にだけ寒色の光を足して、逆光の茶色から切り離す
  c=swap(c,'stageLit',`fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{let l=normalize(vec3f(.55,-.05,-.83));return vec3f(.86,.78,.66)*(df/PI*sat(dot(n,l))+ggx(n,v,l,max(r,.3),f0)*.7)*1.05*ao+vec3f(.20,.46,.72)*(1.15*pow(1.-abs(dot(n,v)),3.)+.05)*(1.-smoothstep(26.,44.,length(rp)));}`)}
 // 塵: 薄い。光の筋と影の筒が見える分だけ
 if(name==='FROX'){c=rep(c,'textureStore(o,i,v);','if(any((bitcast<vec4u>(v)&vec4u(0x7f800000u))==vec4u(0x7f800000u))){v=vec4f(0.,0.,0.,.0000004);}textureStore(o,i,v);');/* 数でない値が1度入ると画面が白いまま戻らないので、空の塵へ置き換える */c=rep(c,'var L_=F.sunc.rgb*s*ph','setZ();var L_=F.sunc.rgb*mix(vec3f(1),kHT.rgb,.75)*s*ph');c=swap(c,'dens',ZW+`
fn dens(p:vec3f,cv:f32)->f32{let n=textureSampleLevel(tVol,sR,p*vec3f(.00115,.0021,.00115)+vec3f(F.cam.w*.0012,0,0),0.);let n2=textureSampleLevel(tVol,sR,p*.0053+vec3f(0,F.cam.w*.003,0),0.);let k=smoothstep(.38,.74,n.r*.72+n2.g*.30);return (.0000004+.0000040*k)*(1.+6.*F.cave[7].y+1.6*F.cave[6].x);}`);}
 if(name==='PROPS'){c=rep(c,'@fragment fn fs(i:VO)->GO{',MAT+'@fragment fn fs(i:VO)->GO{');const a='else if(m>=80){let q=mat2(m,i,n);';c=rep(c,a,'else if(m>=120){let q=spMat(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;id=select(.6,.2,(m==121||m==123||m==125)&&em>.05);}\n '+a)}
 // 真空なので、煙はすぐ薄れる。強い恒星で白く飛ばないよう、受ける光も抑える
 for(const[x,y]of[['var al=m.a*i.c.a*soft;','var al=m.a*i.c.a*soft*select(.38,1.,ty==1);'],['F.sunc.rgb*sh*li*.30','F.sunc.rgb*sh*li*.10'],['let SL=F.sunc.rgb*','let SL=.36*F.sunc.rgb*'],['(aerial(C/A,rp)*g.a+g.rgb)*A,A);}','(aerial(C/A,rp)*g.a+g.rgb)*A,A*.66);}'],['c*sm*nr,sm*nr);}','c*sm*nr*.55,sm*nr*.55);}'],['cloudSh(p)*.24*(1.1-.45*x)','cloudSh(p)*.10*(1.1-.45*x)'],['c=vec3f(.128,.116,.108)*(sn*.17','c=vec3f(.128,.116,.108)*(sn*.07']])if(c.includes(x))c=c.replaceAll(x,y);
 if(name==='FINAL'){c=rep(c,'fn S(u:vec2f)','fn xE()->f32{return clamp(E[0],.50,.98);}\nfn S(u:vec2f)');c=rep(c,' c*=E[0]*F.ex[1].z;',' c*=xE()*F.ex[1].z;');c=rep(c,'*3.4/max(E[0],.05);','*1.4/xE();'); // 縁を炙る色も、同じ明るさの値で割る(食い違うと画面じゅうが橙になる)。背景が暗く目立つので、海(3.4)の約4割
 
  // 恒星のにじみは、手前の物(敵弾・岩・敵)の上では弱める。逆光でも、弾の芯と黒い殻、岩の縁が残る。32mより手前=自機の上では、恒星からの離れ方によらず弱める(翼が茶色いもやに溶けないように)
  c=rep(c,'fn agx(c0:vec3f)',`fn sunK(uv:vec2f)->f32{let sp=F.vpn*vec4f(F.sun.xyz,0);if(sp.w<=0.){return 1.;}let su=vec2f(sp.x/sp.w*.5+.5,.5-sp.y/sp.w*.5);let g=length((uv-su)*vec2f(F.out.x/F.out.y,1));if(g>2.2){return 1.;}
 let R=vec2i(F.res.xy)-1;let q=uv*F.res.xy-.5;let b=vec2i(floor(q));let f=fract(q);var o=0.;var nr=0.;for(var y=0;y<2;y++){for(var x=0;x<2;x++){let w=select(1-f.x,f.x,x==1)*select(1-f.y,f.y,y==1);let z=textureLoad(tD,clamp(b+vec2i(x,y),vec2i(0),R),0);o+=w*step(1e-9,z);nr+=w*smoothstep(.35/70.,.35/32.,z);}}return 1.-.90*max(o*exp(-g*g*5.),nr);}
fn agx(c0:vec3f)`);
  c=rep(c,'c=mix(c,b,.055)+b*.030;','let sK=sunK(u);c=mix(c,b,.055*sK)+b*.030*sK;');c=rep(c,'c+=F.sunc.rgb*o*(.10*exp(-g*7.)','c+=F.sunc.rgb*o*sK*(.10*exp(-g*7.)');
  // 恒星から伸びる光: 漂石帯=横一本 / 砕けた環=氷の粒がつくる暈の輪と柱 / 流星群=なし / 沈んだ艦=斜めの短い筋 / 艦影=6本の星
  c=rep(c,'+.05*exp(-abs(dv.y)*110.)*exp(-abs(dv.x)*2.2));','+stk(dv,g));');c=rep(c,'fn sunK(uv:vec2f)->f32{',`fn ray(d:vec2f,a:f32,w:f32,l:f32)->f32{let e=vec2f(cos(a),sin(a));return exp(-abs(d.x*e.y-d.y*e.x)*w)*exp(-abs(dot(d,e))*l);}
fn stk(d:vec2f,g:f32)->vec3f{let u=f32(u32(F.cave[7].x+.5)>>1u)/65536.;let w=max(1.-abs(vec4f(0.,1.,3.,4.)-u),vec4f(0.));var o=vec3f(1.)*w.x*.05*ray(d,0.,110.,2.2);
 if(w.y>0.){let r=(g-.47)/.020;let up=.55+.45*abs(d.y)/max(g,1e-4);o+=w.y*up*(vec3f(1.,.72,.50)*exp(-r*r)*.0085+vec3f(.55,.80,1.)*exp(-pow((g-.505)/.040,2.))*.0070+vec3f(.6,.8,1.)*.0022*smoothstep(.50,.56,g)*exp(-(g-.5)*5.))+w.y*vec3f(1.,.95,.86)*.030*ray(d,1.5708,60.,5.);}
 o+=w.z*.030*(ray(d,.62,120.,5.)+ray(d,2.52,120.,5.));if(w.w>0.){for(var k=0;k<3;k++){o+=w.w*vec3f(1.,.90,.74)*.040*ray(d,.26+f32(k)*1.0472,150.,select(5.2,3.4,k==0));}}return o;}
fn sunK(uv:vec2f)->f32{`)}
 return c}
