// 海の底の物を描く仕組み。沈んだ棟・船・珊瑚・敵・門番が同じ材質の式を通る(錆・藻・珊瑚・沈殿の乗り方がそろう)
// 静止物は道のり順の1本の表に並べ、見える分だけ描く。動く物は毎コマ dyn() で登録する
import{GB}from'../../wgsl_common.js';import{STY_WGSL}from'../../citystyle.js';import{PAL_WGSL}from'../../seakit.js';import{qrot}from'../../math.js';
const NI=28,MAXD=1400;
export const VTX=`${''}struct I_{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,t:vec4f};
@group(1)@binding(0)var<storage,read> I:array<I_>;
fn swy(p:vec3f,w:vec3f,m:i32,uv:vec2f,tm:f32)->vec3f{ // ひとつの潮。先ほど大きく、大きい物ほど遅い
 if(m!=2){return vec3f(0.);}let h=uv.y;let ph=dot(w.xz,vec2f(.021,.034));let k=max(uv.x,2.);let s=1./sqrt(k*.12);
 let g=sin(tm*.62*s-ph)+.45*sin(tm*1.07*s-ph*1.7+h*2.2);let d=vec3f(-.84,0.,.54);return (d*(.42+.30*g)+vec3f(.54,0.,.84)*.12*sin(tm*.9*s+ph*2.+h*3.))*h*h*k*.34-vec3f(0,1,0)*h*h*k*.045*(1.+g);}
// 折れ口の高さ: 階の段に沿って欠ける
fn cutH(lp:vec3f,t:vec4f)->f32{let n=textureSampleLevel(tNoise,sR,lp.xz*.021+t.x,0.);let k=textureSampleLevel(tNoise,sR,lp.xz*.11+t.x*3.,0.);let h=(n.r-.5)*36.+(k.g-.5)*6.;return abs(t.y)+floor(h/3.9)*3.9+(k.r-.5)*2.2;}
fn gone(lp:vec3f,t:vec4f)->bool{if(t.y==0.){return false;}let q=lp.y-cutH(lp,t);return select((q<0.),(q>0.),(t.y>0.));}
`;
export const MATS=`${STY_WGSL}${PAL_WGSL}
var<private> WN:vec3f; // 世界での面の向き。沈殿は、物が倒れていても上を向いた所に積もる
struct Mt{c:vec3f,n:vec3f,r:f32,me:f32,em:f32,ao:f32,tr:f32,h:f32};
fn nk(p:vec2f,D:f32,k:f32)->vec4f{return textureSampleLevel(tNoise,sR,p,log2(max(D*k*.62,1.)));} // k=1mあたりの繰り返し数
fn bmp(n:vec3f,p:vec3f,h:f32)->vec3f{let dx=dpdx(p);let dy=dpdy(p);let r1=cross(dy,n);let r2=cross(n,dx);let det=dot(dx,r1);let g=(dpdx(h)*r1+dpdy(h)*r2)*sign(det);let a=abs(det)+1e-9;return normalize(a*n-clamp(g,vec3f(-1.6*a),vec3f(1.6*a)));}
fn band(x:f32,w:f32,f:f32)->f32{let d=abs(fract(x-.5)-.5);return (1-smoothstep(w,w+f,d))*sat(w*2.5/max(f,1e-5)+.12);} // 目地
// 沈んだ年月: 汚れ→錆→たれる藻→殻と珊瑚→沈殿 の順に重ねる
// st=鉄の割合 k=進み具合 L=物の上の座標 W=世界の座標
fn drown(q_:Mt,L0:vec3f,n:vec3f,D:f32,st:f32,k:f32,sd:f32)->Mt{var q=q_;let L=L0+sd*37.;let an=abs(n);let hu=vec2f(L.x*.8+L.z*.9,L.y);let fu=select(hu,L.xz,an.y>.7);
 let a=nk(fu*.013,D,.013);let b=nk(fu*.071+a.rg*.2,D,.071);let c=nk(fu*.33,D,.33);let s=nk(vec2f(hu.x*.19,hu.y*.013),D,.19);let s2=nk(vec2f(hu.x*.71,hu.y*.045),D,.71);let wall=step(an.y,.7);
 let film=smoothstep(.30,.66,a.g*.55+b.r*.45);q.c=mix(q.c,vec3f(lum(q.c))*vec3f(.92,.96,.74)*.62+vec3f(.022,.026,.012),(.38+.55*film)*k);q.r=mix(q.r,.86,.75*k);q.me*=1-.8*k;
 // 錆: 面からにじむ分と、縁から下へたれる筋
  let ru=st*smoothstep(.44,.60,b.g*.5+a.b*.32+c.r*.18)+(.30+.70*st)*wall*smoothstep(.53,.66,s.g*.6+s2.r*.4)*.8;let rc=mix(vec3f(.47,.170,.050),vec3f(.17,.062,.028),smoothstep(.35,.65,c.g));q.c=mix(q.c,rc*(.75+.6*b.b),sat(ru*k*1.1));q.h-=.03*ru*k;
 // たれる藻
 let al=wall*smoothstep(.50,.62,s.r*.55+s2.g*.45+(a.b-.5)*.5)*k;q.c=mix(q.c,vec3f(.050,.074,.024)*(.6+.9*s2.b),al*.80);q.h+=.10*al*s2.g;
 // 殻と珊瑚: 塊で付く。暖かい色はここだけ
 let e0=a.r*.42+b.b*.38+c.b*.20;let en=smoothstep(.500,.555,e0+(1-wall)*.02-.026*st)*k;var ec=mix(vec3f(.50,.42,.29),vec3f(.62,.27,.09),smoothstep(.44,.57,b.r));ec=mix(ec,vec3f(.70,.42,.13),smoothstep(.56,.66,a.b));ec=mix(ec,vec3f(.52,.19,.13),smoothstep(.55,.63,b.g)*.85);q.c=mix(q.c,ec*(.42+1.1*c.r),en*.92);q.h+=en*(.16+.34*c.r+.16*c.g);q.r=mix(q.r,.93,en);q.ao*=mix(1.,.62+.6*c.r,en);
 // 上を向いた面に積もる
 let du=smoothstep(.42,.80,WN.y+(b.g-.5)*.45)*k;q.c=mix(q.c,vec3f(.33,.31,.245)*(.78+.45*b.r),du*.92);q.h=mix(q.h,b.r*.10,du);q.r=mix(q.r,.95,du);return q;}
// 外壁の窓。near=硝子の面(枠は実の形がある) 割れた窓は中が見える
fn facade(uv:vec2f,st:i32,D:f32,geo:bool,t:vec4f)->Mt{var q:Mt;q.ao=1.;let s0=CST[st*4];let s1=CST[st*4+1];let s2=CST[st*4+2];let s3=CST[st*4+3];let cu=uv.x/s0.x;let cv=uv.y/s0.y;let ci=vec2f(floor(cu),floor(cv));let f=vec2f((fract(cu)-.5)*s0.x,fract(cv)*s0.y);let fw=D*.0012;
 let win=smoothstep(0.,fw+.02,s0.x*.5-s0.z*.5-abs(f.x))*smoothstep(0.,fw+.02,f.y-s0.w);let id=h21(ci+t.x*91.);let gp=h21(floor(ci*vec2f(.21,.34))+t.x*17.);let hl=smoothstep(.16,.30,id*.55+gp*.45);
 let g=nk(uv*.09+id,D,.09);let glass=mix(vec3f(.055,.075,.070),vec3f(.16,.18,.145),smoothstep(.35,.65,g.r))*(.6+.8*id);
 q.c=mix(s3.rgb,select(glass,vec3f(.006,.008,.008),id*.55+gp*.45>.40),win);q.r=mix(s2.w,mix(.22,.8,smoothstep(.3,.6,g.g)),win);q.me=s3.w*(1-win);q.h=-win*.10;q.ao=mix(1.,.55+.45*sat(1-(f.y-s0.y+.7)*1.4),win);q.tr=win;q.em=select(0.,1.,id*.55+gp*.45>.40&&win>.5);return q;} // em は「穴」の印として返す
fn stuff(m:i32,uv0:vec2f,lp:vec3f,ln:vec3f,W:vec3f,n0:vec3f,D:f32,t:vec4f,ff:bool)->Mt{var q:Mt;q.c=vec3f(.3);q.r=.7;q.ao=1.;q.n=n0;WN=n0;var uv=uv0;var at=0;
 let tm=F.cam.w;
 if(m>=50){let id=floor(uv.x/512.);at=i32(floor(uv.y/1024.));uv=vec2f(uv.x-id*512.-256.,uv.y-f32(at)*1024.-64.);}
 switch m{
 case 50:{q=facade(uv,at,D,false,t);let ho=q.em;q.em=0.;let w=q.tr;q.tr=0.;let c=q.c;q=drown(q,lp,ln,D,.25,mix(1.,.45,w),t.x);if(ho>.5){q.c=c*.8;q.h=-.3;}}
 case 51:{q=facade(uv,at,D,true,t);if(q.em>.5&&D<330.){discard;}q.em=0.;q.tr=0.;q=drown(q,lp,ln,D,.05,.55,t.x);}
 case 52:{q.c=CST[at*4+3].rgb;q.r=.5;q.me=CST[at*4+3].w;q=drown(q,lp,ln,D,.35+.6*q.me,1.,t.x);}
 case 53,54,56,70,71:{q.c=vec3f(.34,.335,.31);q.r=.88;let l=band(uv.x/3.6,.004,D*.0005)+band(uv.y/3.6,.004,D*.0005);q.c*=1-.35*sat(l);q=drown(q,lp,ln,D,.18,1.,t.x);}
 case 55:{q.c=vec3f(.115,.115,.112);q.r=.9;q=drown(q,lp,ln,D,.05,1.,t.x);}
 case 57,58,59,60,61,66,67,68,69:{let p=CPA[min(at,${'${CP_N}'})];q.c=p.rgb;q.r=p.w;q.me=CPM[min(at,${'${CP_N}'})];if(m==57){q.c*=.35+.65*smoothstep(.2,.5,abs(fract(uv.y/.34)-.5)*2.);}q=drown(q,lp,ln,D,.95,1.,t.x);}
 case 62,63:{q.c=vec3f(.12,.12,.11);q=drown(q,lp,ln,D,.6,1.,t.x);}
 case 64,65:{discard;}
 // 港と船
 case 130:{q.c=SPA[at].rgb;q.r=.5;let l=band(lp.x/11.5,.0022,D*.00016)+band(lp.y/2.7,.007,D*.0007);q.c*=1-.4*sat(l);q.h=-.05*l;let ab=smoothstep(.4,-.6,lp.y);q.c=mix(q.c,vec3f(.20,.055,.04),ab*.7);q=drown(q,lp,ln,D,1.,.95,t.x);}
 case 133:{let k=h21(vec2f(floor(uv0.x/512.),3.7));let co=array<vec3f,6>(vec3f(.40,.10,.05),vec3f(.06,.16,.28),vec3f(.44,.27,.05),vec3f(.10,.22,.14),vec3f(.42,.42,.38),vec3f(.24,.12,.09));q.c=co[i32(k*5.99)];q.r=.6;q.h=.05*smoothstep(.2,.8,abs(fract(uv.x/.28)-.5)*2.)*(1-smoothstep(60.,160.,D));q=drown(q,lp,ln,D,.85,.9,t.x);}
 case 134,136:{let w=smoothstep(.10,.14,abs(fract(uv.x/2.2)-.5))*smoothstep(.12,.2,abs(fract(uv.y/2.8)-.5));q.c=mix(vec3f(.01,.013,.013),vec3f(.40,.40,.37),w);q.r=.5;q=drown(q,lp,ln,D,.7,mix(.35,1.,w),t.x);}
 case 135,139,141:{let x=max(smoothstep(.40,.47,abs(fract(uv.x/1.6)-.5)),smoothstep(.40,.47,abs(fract(uv.y/1.1)-.5)));if(x<.5&&D<260.){discard;}q.c=vec3f(.2,.12,.08);q=drown(q,lp,ln,D,1.,1.,t.x);}
 case 138,150,149:{q.c=vec3f(.35,.33,.28);q=drown(q,lp,ln,D,.5,1.,t.x);}
 case 131,132,137,140,142,143,146,151,152,153:{let p=SPA[min(at,${'${SP_N}'})];q.c=p.rgb;q.r=p.w;if(m==131||m==146){let l=band(uv.x/9.,.003,D*.0002)+band(uv.y/9.,.003,D*.0002);q.c*=1-.4*sat(l);}if(m==142){q.c=vec3f(.22,.09,.04);}if(m==146){ // 飛行甲板: 斜めの滑走路の白線・黄色の注意線・昇降機の枠・係留の穴
   let g=nk(lp.xz*.08,D,.08);let g2=nk(lp.xz*.6,D,.6);q.c=mix(vec3f(.085,.090,.092),vec3f(.15,.145,.13),g.r)*(.8+.4*g2.r);let u=lp.x*.985-lp.z*.172;let w=lp.z*.985+lp.x*.172+9.;let fw=D*.0012;let ln_=max((1-smoothstep(.5,.5+fw,abs(w)))*step(fract(u/20.),.62),1-smoothstep(.55,.55+fw,abs(abs(w)-14.)))*step(-190.,lp.x);
   let ye=max(1-smoothstep(.4,.4+fw,abs(lp.z-21.)),(1-smoothstep(.45,.45+fw,abs(max(abs(fract((lp.x+40.)/90.)-.5)*90.-33.,abs(lp.z-31.)-6.))))*step(20.,lp.z));let keep=smoothstep(.36,.56,g2.g*.6+g.b*.5);q.c=mix(q.c,vec3f(.62,.60,.54),ln_*keep*.9);q.c=mix(q.c,vec3f(.62,.36,.05),sat(ye)*keep*.85);q.c*=1-.5*(1-smoothstep(.10,.16,length(fract(lp.xz/4.6)-.5)*4.6*.5))*(1-smoothstep(60.,160.,D));q.r=.85;}let fresh=t.z>.4&&t.z<.6;q=drown(q,lp,ln,D,select(.95,.55,fresh),select(1.,.66,fresh),t.x);}
 // 棟の中身: 床・柱・芯
 case 5:{q.c=vec3f(.30,.295,.27);q.r=.9;q=drown(q,lp,ln,D,.25,.9,t.x);q.c*=.66;q.ao=.72;}
 case 6:{q.c=vec3f(.17,.07,.032);q.r=.9;q.h=.05;q=drown(q,lp,ln,D,1.,.5,t.x);}
 // 珊瑚: uv=(色の番号, 先端0〜1)
 case 1:{let k=i32(uv.x+.5);let col=array<vec3f,6>(vec3f(.62,.36,.13),vec3f(.56,.43,.24),vec3f(.60,.25,.13),vec3f(.40,.36,.17),vec3f(.64,.52,.36),vec3f(.44,.24,.17));let c=nk(vec2f(lp.x+lp.z,lp.y)*.9+t.x,D,.5);let c2=nk(vec2f(lp.x-lp.z,lp.y)*4.,D,2.);q.c=col[k]*(.40+.62*uv.y)*(.65+.7*c.r)*(.85+.3*t.x);q.c=mix(q.c,vec3f(.92,.80,.58)*.8,smoothstep(.86,1.,uv.y)*.75);q.h=.05*c2.r;let c3=nk(vec2f(lp.x*1.3+lp.y,lp.z*1.3-lp.y)*1.7+t.x,D,8.);q.c*=.62+.76*c3.g;q.h+=.10*c3.r;q.r=.82;q.ao=.35+.65*uv.y;q.tr=.30*uv.y;}
 case 7:{ // 脳の形の珊瑚: うねる溝
  let c=nk(lp.xz*.05+t.x,D,.2);let d=nk(vec2f(lp.x*1.0+lp.y*.5,lp.z*1.0-lp.y*.3)*.21+c.rg*.35,D,.5);let g=smoothstep(.0,.10,abs(d.r-.5));q.c=mix(vec3f(.16,.15,.055),mix(vec3f(.52,.42,.17),vec3f(.56,.33,.17),step(.5,t.x)),g)*(.7+.5*c.b);q.h=.14*g;q.r=.8;q.ao=(.45+.55*sat(uv.y*2.))*mix(.6,1.,g);}
 case 2:{ // 葉: uv=(長さm, 高さ0〜1)
  let c=nk(vec2f(lp.x+lp.z,lp.y*.3)*.7,D,.7);q.c=mix(vec3f(.075,.105,.022),vec3f(.24,.21,.045),smoothstep(.2,1.,uv.y))*(.7+.7*c.r)*(.75+.5*t.x);q.r=.55;q.tr=.85;q.ao=.35+.65*uv.y;}
 case 3:{ // 扇の珊瑚: 網目に抜ける
  let p=uv;let r=length(p-vec2f(0.,0.));let a=atan2(p.x,p.y);let w=nk(p*.23+t.x,D,.23);let k1=abs(fract(a*7.+w.r*1.7)-.5)*2.;let k2=abs(fract(r*1.9+w.g*2.2+a*1.5)-.5)*2.;let v=max(smoothstep(.62,.80,k1),smoothstep(.66,.84,k2));if(v<.42&&D<200.){discard;}q.c=mix(vec3f(.60,.29,.09),vec3f(.62,.44,.19),step(.55,t.x))*(.55+.6*v)*(.7+.5*w.b);q.tr=.7;q.r=.85;q.ao=.8;}
 case 4:{ // 管の形の海綿。uv.x=1 は熱水の筒虫: 白い管と、先の羽
  if(uv.x>.5){let c=nk(vec2f(atan2(ln.x,ln.z)*.4,lp.y*.6)+t.x,D,.5);if(uv.y>1.){q.c=mix(vec3f(.62,.20,.06),vec3f(.72,.40,.14),sat(uv.y-1.)*.8+.2*c.r);q.tr=.6;q.r=.8;}else{q.c=vec3f(.66,.60,.47)*(.30+.75*uv.y)*(.75+.4*smoothstep(.3,.6,abs(fract(lp.y*9.)-.5)*2.));q.tr=.2;q.r=.7;q.ao=.35+.65*uv.y;}return q;}
  let c=nk(vec2f(atan2(ln.x,ln.z)*.4,lp.y*.10)+t.x,D,.5);q.c=mix(vec3f(.60,.40,.10),vec3f(.50,.30,.16),step(.5,t.x))*(.35+.8*uv.y)*(.6+.8*c.g);q.h=.08*c.r;q.r=.9;q.tr=.35;q.ao=.4+.6*uv.y;if(!ff){q.c*=.22;}}
 case 9:{ // 灯り: t.z=点いている強さ。時々またたく
  let f=.86+.14*sin(tm*7.+t.x*50.)*sin(tm*3.1+t.x*90.);let bl=step(.06,fract(tm*(.05+.05*t.x)+t.x*7.));q.c=mix(vec3f(.10,.11,.09),vec3f(1.,.60,.24),sat(t.z));q.em=t.z*9.*f*mix(.25,1.,bl);q.r=.4;}
 case 29:{ // 鯨の骨: 日に焼けた象牙色。穴だらけで、下ほど殻が付く
  let c=nk(vec2f(lp.x+lp.z,lp.y)*.10+t.x,D,.1);let c2=nk(vec2f(lp.x*.8+lp.z,lp.y)*.55,D,.55);q.c=mix(vec3f(.62,.53,.38),vec3f(.40,.32,.20),smoothstep(.40,.66,c.g))*(.7+.55*c2.r);q.h=.16*c2.g-.20*smoothstep(.60,.70,c2.b);q.r=.85;let gr=nk(vec2f(atan2(ln.x,ln.y)*.5,lp.y*.03+lp.x*.02),D,.4);q.c*=1-.45*smoothstep(.5,.62,gr.g);q=drown(q,lp,ln,D,.0,.80*(1-uv.y*.45),t.x);}
 case 8:{ // 殻のついた転石
  q.n=normalize(mix(n0,fct(n0,t.x),.62));q.c=vec3f(.27,.26,.225);q.r=.9;q=drown(q,lp*1.6,ln,D,.0,1.,t.x);}
//ENEMY
 default:{}}
 return q;}
`;
const SOLID=C=>`${C}${VTX}${MATS}
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)uv:vec2f,@location(3)@interpolate(flat)m:i32,@location(4)c:vec4f,@location(5)q:vec4f,@location(6)@interpolate(flat)t:vec4f,@location(7)lp:vec3f,@location(8)ln:vec3f};
//DEFORM
@vertex fn vs(@location(0)p0:vec3f,@location(1)n0:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->VO{var o:VO;let M=I[k];var m=i32(round(n0.w*127.));if(m<0){m+=256;}let d=deform(p0,n0.xyz,uv,m,M.t);let h=vec4f(d.p,1);let n=d.n;var w=vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));var pw=vec3f(dot(M.d,h),dot(M.e,h),dot(M.f,h));
 let w0=w;w+=swy(p0,w0,m,uv,F.cam.w);pw+=swy(p0,w0,m,uv,F.cam.w-F.pcam.w);let r=w-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=w;o.n=normalize(vec3f(dot(M.a.xyz,n),dot(M.b.xyz,n),dot(M.c.xyz,n)));o.uv=uv;o.m=m;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(pw-F.pcam.xyz,1);o.t=M.t;o.lp=p0;o.ln=n0.xyz;return o;}
@fragment fn fs(i:VO,@builtin(front_facing)ff:bool)->GO{let t=i.t;let r=i.w-F.cam.xyz;let D=length(r);let v=-r/max(D,.01);if((i.m>=50||i.m==5||i.m==6)&&gone(i.lp,i.t)){discard;}
 var n=normalize(i.n);if(dot(n,v)<0.){n=-n;}let gx=dpdx(i.w);let gy=dpdy(i.w);if(i.m==18&&i.t.y+i.t.z>.02){var fnn=normalize(cross(gx,gy));if(dot(fnn,v)<0.){fnn=-fnn;}n=normalize(mix(n,fnn,.75));}var q=stuff(i.m,i.uv,i.lp,i.ln,i.w,n,D,i.t,ff);//FLASH
 let nb=bmp(n,i.w,q.h*(1-smoothstep(120.,420.,D)));return pack(q.c,q.ao,nb,q.r,q.me,q.em,q.tr,0.,vel(i.c,i.q));}`;
const SHAD=C=>`${C}${VTX}
@group(1)@binding(1)var<uniform> K:vec4u;struct VO{@builtin(position)p:vec4f,@location(0)lp:vec3f,@location(1)@interpolate(flat)t:vec4f,@location(2)@interpolate(flat)m:i32};
//DEFORM
@vertex fn vs(@location(0)p0:vec3f,@location(1)n0:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->VO{var o:VO;let M=I[k];var m=i32(round(n0.w*127.));if(m<0){m+=256;}let d=deform(p0,n0.xyz,uv,m,M.t);let h=vec4f(d.p,1);var w=vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));w+=swy(p0,w,m,uv,F.cam.w);o.p=F.cas[K.x]*vec4f(w-F.cam.xyz,1);o.lp=p0;o.t=M.t;o.m=m;return o;}
@fragment fn fs(i:VO){if((i.m>=50||i.m==5||i.m==6)&&gone(i.lp,i.t)){discard;}}`;
// 向き・位置・大きさ → 3行4列
const mat=(a,o,p,q,s)=>{const[x,y,z,k]=q,X=s[0]??s,Y=s[1]??s,Z=s[2]??s;a[o]=(1-2*(y*y+z*z))*X;a[o+1]=2*(x*y-z*k)*Y;a[o+2]=2*(x*z+y*k)*Z;a[o+3]=p[0];a[o+4]=2*(x*y+z*k)*X;a[o+5]=(1-2*(x*x+z*z))*Y;a[o+6]=2*(y*z-x*k)*Z;a[o+7]=p[1];a[o+8]=2*(x*z-y*k)*X;a[o+9]=2*(y*z+x*k)*Y;a[o+10]=(1-2*(x*x+y*y))*Z;a[o+11]=p[2]};
export class Solid{
 // enemy=敵の材質のWGSL deform=敵の形の変形のWGSL
 constructor(R,{enemy='',deform,flash=''}){this.flash=flash;this.R=R;this.g=R.g;this.K={};this.S=[];this.enemy=enemy;this.deform=deform||'struct Df{p:vec3f,n:vec3f};fn deform(p:vec3f,n:vec3f,uv:vec2f,m:i32,t:vec4f)->Df{return Df(p,n);}';this.D=new Float32Array(NI*MAXD);this.nd=0;this.dl=[];this.pv=new Map();this.nx=new Map();this.z=0}
 // 形。{v,i} または [近い形, 遠い形]
 mesh(k,m,far){const b=m=>({v:this.g.buf(m.v.byteLength,'vertex',m.v),i:this.g.buf(m.i.byteLength,'index',m.i),n:m.i.length});const f=new Float32Array(m.v.buffer,m.v.byteOffset||0,m.v.byteLength/4);let r=0,cy0=1e9,cy1=-1e9;for(let i=0;i<f.length;i+=6){r=Math.max(r,f[i]*f[i]+f[i+1]*f[i+1]+f[i+2]*f[i+2]);cy0=Math.min(cy0,f[i+1]);cy1=Math.max(cy1,f[i+1])}this.K[k]={a:b(m),b:far?b(far):null,r:Math.sqrt(r)}}
 // 静止物。list=[{p,q,s,t,z道のり}] big=1体ずつ見えるか確かめる near=この距離までは細かい形 max=描く距離
 stat(k,list,{big=false,near=260,max=520,sh=2}={}){list.sort((a,b)=>a.z-b.z);this.S.push({k,L:list,big,near,max,sh})}
 build(){let n=MAXD;for(const s of this.S){s.o=n;n+=s.L.length}const A=new Float32Array(n*NI);for(const s of this.S)s.L.forEach((e,i)=>{const o=(s.o+i)*NI;mat(A,o,e.p,e.q,e.s);A.copyWithin(o+12,o,o+12);const t=e.t||[0,0,0,0];for(let j=0;j<4;j++)A[o+24+j]=t[j]||0;const S=Math.max(e.s[0]??e.s,e.s[1]??e.s,e.s[2]??e.s);e.R=this.K[s.k].r*S});this.bI=this.g.buf(A.byteLength,'storage',A);this.count=n-MAXD}
 pipes(l0,V6,gt,sh,COMMON){const g=this.g,df=c=>c.replace('//DEFORM',this.deform),code=sh('SOLID',df(SOLID(COMMON+GB)).replace('//ENEMY',this.enemy).replace('//FLASH',this.flash)).replaceAll('${CP_N}',String(this.cpn)).replaceAll('${SP_N}',String(this.spn));const l=g.lay('r');this.b=g.bind(l,this.bI);this.p=g.rend({label:'deep-solid',code,layouts:[l0,l],buffers:V6,targets:gt,depth:{}});
  const l2=g.lay('r u');this.bs=[0,1,2].map(i=>g.bind(l2,this.bI,g.buf(16,'uniform',new Uint32Array([i,0,0,0]))));this.ps=g.rend({label:'deep-solid-sh',code:df(SHAD(COMMON)),layouts:[l0,l2],buffers:V6,targets:[],depth:{write:true,cmp:'less',bias:2,slope:1.8}})}
 // 動く物を1体登録(1つ前の姿勢は id で覚える)
 dyn(k,id,p,q,s,t){if(this.nd>=MAXD)return;const o=this.nd*NI,A=this.D;mat(A,o,p,q,s);const a=A.slice(o,o+12),b=this.pv.get(id)||a;A.set(b,o+12);A[o+24]=t?.[0]||0;A[o+25]=t?.[1]||0;A[o+26]=t?.[2]||0;A[o+27]=t?.[3]||0;this.nx.set(id,a);const L=this.dl.at(-1);if(L&&L[0]===k)L[2]++;else this.dl.push([k,this.nd,1]);this.nd++}
 begin(){if(this.nd)this.g.d.queue.writeBuffer(this.bI,0,this.D,0,this.nd*NI);this.fl=this.dl;this.dl=[];this.nd=0;this.pv=this.nx;this.nx=new Map()}
 // 道のりの範囲に入る並びの区切り
 span(s,a,b){const L=s.L;let lo=0,hi=L.length;while(lo<hi){const m=lo+hi>>1;L[m].z<a?lo=m+1:hi=m}let e=lo,h2=L.length;while(e<h2){const m=e+h2>>1;L[m].z<=b?e=m+1:h2=m}return[lo,e]}
 dm(p,m,n,o){p.setVertexBuffer(0,m.v);p.setIndexBuffer(m.i,'uint32');p.drawIndexed(m.n,n,0,0,o);this.tri+=m.n/3*n}
 gbuf(p,vpn){const R=this.R,c=R.cam;this.tri=0;p.setPipeline(this.p);p.setBindGroup(1,this.b);for(const[k,o,n]of this.fl||[])this.dm(p,this.K[k].a,n,o);
  for(const s of this.S){const K=this.K[s.k];if(!s.big){const m=K.b?Math.min(s.near,s.max):s.max,[a,b]=this.span(s,this.z-60,this.z+m);if(b>a)this.dm(p,K.a,b-a,s.o+a);if(K.b&&s.max>m){const e=this.span(s,this.z+m,this.z+s.max)[1];if(e>b)this.dm(p,K.b,e-b,s.o+b)}continue}
   const[a,b]=this.span(s,this.z-s.max*.6,this.z+s.max);const V=[];for(let i=a;i<b;i++){const e=s.L[i],r=e.R,d=Math.hypot(e.p[0]-c[0],e.p[1]-c[1],e.p[2]-c[2]);if(d-r>s.max)continue;if(R.vis([e.p[0]-r,e.p[1]-r,e.p[2]-r],[e.p[0]+r,e.p[1]+r,e.p[2]+r],vpn,...c))V.push([d,i])}V.sort((x,y)=>x[0]-y[0]);for(const[d,i]of V)this.dm(p,d<s.near||!K.b?K.a:K.b,1,s.o+i)}}
 shadow(p,i,hit){p.setPipeline(this.ps);p.setBindGroup(1,this.bs[i]);for(const[k,o,n]of this.fl||[]){const m=this.K[k].a;p.setVertexBuffer(0,m.v);p.setIndexBuffer(m.i,'uint32');p.drawIndexed(m.n,n,0,0,o)}
  const A=[90,330,900][i];for(const s of this.S){if(i>s.sh)continue;const K=this.K[s.k],m=K.b||K.a;const[a,b]=this.span(s,this.z-Math.min(A,s.max)*.7,this.z+Math.min(A,s.max));if(b<=a)continue;p.setVertexBuffer(0,m.v);p.setIndexBuffer(m.i,'uint32');if(!s.big)p.drawIndexed(m.n,b-a,0,0,s.o+a);else for(let j=a;j<b;j++){const e=s.L[j],r=e.R;if(hit([e.p[0]-r,e.p[1]-r,e.p[2]-r],[e.p[0]+r,e.p[1]+r,e.p[2]+r]))p.drawIndexed(m.n,1,0,0,s.o+j)}}}
}
