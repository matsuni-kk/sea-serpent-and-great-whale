import{COMMON,GB}from'./wgsl_common.js';import{MAT2}from'./wgsl_props.js';import{CITY}from'./wgsl_city.js';
export const TERRAIN=COMMON+GB+/*wgsl*/`
@group(1)@binding(0)var tA:texture_2d_array<f32>;
@group(1)@binding(1)var tN:texture_2d_array<f32>;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)ao:f32,@location(3)c:vec4f,@location(4)q:vec4f};
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f)->VO{var o:VO;let r=p-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=p;o.n=n.xyz;o.ao=n.w;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(p-F.pcam.xyz,1);return o;}
struct S{c:vec3f,h:f32,n:vec3f};
fn plane(l:i32,uv:vec2f,dx:vec2f,dy:vec2f)->array<vec3f,2>{return array<vec3f,2>(textureSampleGrad(tA,sR,uv,l,dx,dy).rgb,textureSampleGrad(tN,sR,uv,l,dx,dy).rgb);}
fn tri(l:i32,p:vec3f,n:vec3f,px:vec3f,py:vec3f,sc:vec2f,str:f32)->S{
 var w=pow(abs(n),vec3f(9.));w/=w.x+w.y+w.z;w=max(w-.08,vec3f(0));w/=w.x+w.y+w.z;var c=vec3f(0);var h=0.;var N=vec3f(0);let k=vec2f(1.)/sc;
 if(w.x>0.){let s=sign(n.x);let t=plane(l,vec2f(p.z*s,-p.y)*k,vec2f(px.z*s,-px.y)*k,vec2f(py.z*s,-py.y)*k);c+=t[0]*w.x;h+=t[1].z*w.x;let q=(t[1].xy-.5)*2*str;N+=w.x*vec3f(n.x,n.y-q.y,n.z+q.x*s);}
 if(w.z>0.){let s=-sign(n.z);let t=plane(l,vec2f(p.x*s,-p.y)*k+.37,vec2f(px.x*s,-px.y)*k,vec2f(py.x*s,-py.y)*k);c+=t[0]*w.z;h+=t[1].z*w.z;let q=(t[1].xy-.5)*2*str;N+=w.z*vec3f(n.x+q.x*s,n.y-q.y,n.z);}
 if(w.y>0.){let t=plane(l,p.xz*k,px.xz*k,py.xz*k);c+=t[0]*w.y;h+=t[1].z*w.y;let q=(t[1].xy-.5)*2*str;N+=w.y*vec3f(n.x+q.x,n.y,n.z+q.y);}
 return S(c,h,normalize(N));}
@fragment fn fs(i:VO)->GO{
 let p=i.w;let px=dpdx(p);let py=dpdy(p);let D=length(p-F.cam.xyz);
 // 頂点の法線に面そのものの向きを混ぜ、岩の角を立てる
 var fn_=normalize(cross(px,py));fn_=select(fn_,-fn_,dot(fn_,i.n)<0.);var n=normalize(normalize(i.n)+fn_*.55*(1-smoothstep(500.,1600.,D)));
 let nz=textureSampleLevel(tNoise,sR,p.xz*.0021,0.);let nm=textureSampleLevel(tNoise,sR,vec2f(p.x+p.z*.6,p.y*1.7)*.009,0.);let nf=textureSampleLevel(tNoise,sR,p.xz*.021,0.);
 // 岩: 大小2枚を高さで切り替えて繰り返しを消す(平均しないので割れ目が残る)
 let a=tri(0,p,n,px,py,vec2f(41.,37.),1.5);let b=tri(0,p*vec3f(-1,1,-1)+vec3f(13,7,3),n*vec3f(-1,1,-1),px*vec3f(-1,1,-1),py*vec3f(-1,1,-1),vec2f(103.,88.),1.25);let bn=b.n*vec3f(-1,1,-1);
 let sw=smoothstep(.36,.64,nm.b+(b.h-a.h)*.55+(nz.g-.5)*.5);var c=mix(a.c,b.c,sw);var h=mix(a.h,b.h,sw);var N=normalize(mix(a.n,bn,sw)+(bn-n)*.45*(1-sw));c*=mix(1.,smoothstep(.0,.75,b.h)*1.25+.25,.55*(1-sw));
 if(D<340.){let d=tri(0,p+vec3f(5,2.3,9),n,px,py,vec2f(11.3,9.1),.8);let f=1-smoothstep(110.,340.,D);c*=mix(1.,lum(d.c)*3.3,.55*f);h=mix(h,d.h,.25*f);N=normalize(N+(d.n-n)*.7*f);}
 c=pow(c,vec3f(1.12))*1.10;
 // 地域ごとの岩色
 let zH=smoothstep(F.zone.x-700.,F.zone.y,p.x)*(1-smoothstep(F.zone.z-300.,F.zone.z+500.,p.x));
 let yb=p.y+nz.r*46.+nm.g*9.;let b1=textureSampleLevel(tNoise,sR,vec2f(yb*.0031,.13),0.).r;let b2=textureSampleLevel(tNoise,sR,vec2f(yb*.013,.71),0.).g;
 var sand=mix(vec3f(1.22,.82,.56),vec3f(1.30,1.05,.80),smoothstep(.38,.62,b1));sand=mix(sand,vec3f(.98,.55,.36),smoothstep(.54,.68,b2)*.8);sand=mix(sand,vec3f(.62,.50,.44),smoothstep(.60,.74,1-b2)*.6);
 let gran=mix(vec3f(.74,.80,.90),vec3f(.98,.96,.94),nm.r);let bay=vec3f(1.02,.94,.84);
 var tint=mix(sand,gran,zH);tint=mix(tint,mix(bay,sand,.45),smoothstep(F.zone.z,F.zone.w,p.x));
 let coast=1-smoothstep(3300.,4700.,p.x);tint=mix(tint,vec3f(1.12,1.04,.92),coast*.75);
 c*=tint;c=mix(c,vec3f(lum(c))*tint,.25+.5*zH);
 // 垂れた水の染み
 let stain=textureSampleLevel(tNoise,sR,vec2f((p.x-p.z)*.016,p.y*.0016),0.).b;c*=mix(1.,.58,smoothstep(.52,.72,stain)*smoothstep(.6,.2,n.y));
 var rough=.86-h*.1;var ao=i.ao*mix(.38,1.,sat(h*1.9));
 // 平らな面: 砂利・草
 let flat_=smoothstep(.60,.80,n.y+(nf.r-.5)*.34+(h-.5)*.22);
 if(flat_>.01){let g=tri(1,p,n,px,py,vec2f(17),.9);let g2=tri(1,p+31.,n,px,py,vec2f(67),.7);var gc=mix(g.c,g2.c,.45);
  let green=mix(vec3f(1.12,1.0,.80),vec3f(.62,.78,.40),zH*smoothstep(.35,.6,nz.g));gc*=green*mix(.8,1.15,nf.g);
  let sea=1-smoothstep(1.,7.,p.y+nf.r*3.);gc=mix(gc,vec3f(.50,.43,.33)*(.6+.6*g.h),sea);
  let k=sat(flat_*1.6-(h-g.h)*.8);c=mix(c,gc,k);N=normalize(mix(N,normalize(g.n+g2.n),k));rough=mix(rough,.92,k);ao=mix(ao,i.ao*mix(.7,1.,g.h),k);h=mix(h,g.h,k);}
 // 雪
 let line=322.+(nz.b-.5)*330.-zH*20.;let sn=zH*smoothstep(line-50.,line+90.,p.y+(nf.r-.5)*90.)*smoothstep(.42,.66,N.y*.5+n.y*.5+(h-.5)*.22);
 c=mix(c,vec3f(.86,.90,.96),sn);N=normalize(mix(N,n,sn*.7));rough=mix(rough,.62,sn);ao=mix(ao,i.ao,sn*.7);
 // 水際の濡れ
 let wet=(1-smoothstep(1.5,7.+nf.g*5.,p.y))*(1-sn);c*=mix(1.,.42,wet);rough=mix(rough,.24,wet*.85);
 // 洞窟の氷
 let ice=cave(p)*zH*step(F.t1.x+200.,p.x);c=mix(c,vec3f(.42,.66,.80)*(.55+h*.6),ice*.85);rough=mix(rough,.16+.25*h,ice);
 return pack(c,ao,N,rough,0.,0.,ice*.8+sn*.25,0.,vel(i.c,i.q));}
`;
export const PROPS=COMMON+GB+/*wgsl*/`
struct Inst{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,g:vec4f};
@group(1)@binding(0)var<storage,read> I:array<Inst>;
@group(1)@binding(1)var tA:texture_2d_array<f32>;
@group(1)@binding(2)var tN:texture_2d_array<f32>;
@group(1)@binding(3)var tJet:texture_2d<f32>;
@group(1)@binding(4)var tJetN:texture_2d<f32>;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)uv:vec2f,@location(3)@interpolate(flat)m:f32,@location(4)c:vec4f,@location(5)q:vec4f,@location(6)@interpolate(flat)t:vec4f,@location(7)lp:vec3f,@location(8)ln:vec3f};
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f)->VO{var o:VO;let r=p-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=p;o.n=n.xyz;o.m=round(n.w*127.);o.uv=uv;o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(p-F.pcam.xyz,1);o.t=vec4f(1,1,1,0);o.lp=p;o.ln=n.xyz;
 if(o.m>=50.&&o.m<80.){let id=floor(uv.x/512.);let at=floor(uv.y/1024.);o.uv=vec2f(uv.x-id*512.-256.,uv.y-at*1024.-64.);o.t=vec4f(id,at,0,0);} // 街・橋(geo.js)の詰めたuvを戻す
 if(o.m==3.){let u=normalize(vec3f(n.z,0,-n.x)+vec3f(1e-5,0,0));let q=floor((p-u*uv.x-n.xyz*25.).xz/90.);o.t=vec4f(h21(q+3.7),h21(q*1.7+19.1),h21(q*2.3+71.3),0);}return o;}
@vertex fn vsi(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->VO{var o:VO;let M=I[k];let h=vec4f(p,1);let w=vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));let pw=vec3f(dot(M.d,h),dot(M.e,h),dot(M.f,h));
 o.p=F.vp*vec4f(w,1);o.w=w+F.cam.xyz;o.n=normalize(vec3f(dot(M.a.xyz,n.xyz),dot(M.b.xyz,n.xyz),dot(M.c.xyz,n.xyz)));o.m=round(n.w*127.);o.uv=uv;o.c=F.vpn*vec4f(w,1);o.q=F.pvp*vec4f(pw,1);o.t=M.g;o.lp=p;o.ln=n.xyz;return o;}
fn line_(x:f32,w:f32)->f32{let f=fwidth(x)+1e-5;let d=abs(fract(x-.5)-.5);return (1-smoothstep(w,w+f*1.5,d))*sat(w*2.5/f);}
// 縞の画素内平均。遠くでは縞が消えずに平均の明るさへ落ち着くので、格子がちらつかない
fn pl(x:f32,W:f32)->f32{let f=max(fwidth(x),1e-4);let a=x-f*.5;let b=x+f*.5;return sat(((floor(b)*W+min(fract(b),W))-(floor(a)*W+min(fract(a),W)))/f);}
fn bump(n:vec3f,p:vec3f,h:f32)->vec3f{let dx=dpdx(p);let dy=dpdy(p);let r1=cross(dy,n);let r2=cross(n,dx);let det=dot(dx,r1);let g=(dpdx(h)*r1+dpdy(h)*r2)*sign(det);return normalize(abs(det)*n-clamp(g,vec3f(-1.)*abs(det),vec3f(1.)*abs(det)));}
fn triS(l:i32,p:vec3f,n:vec3f,k:f32)->vec4f{var w=pow(abs(n),vec3f(4.));w/=w.x+w.y+w.z;let a=textureSample(tA,sR,p.zy*k,l).rgb;let b=textureSample(tA,sR,p.xy*k,l).rgb;let c=textureSample(tA,sR,p.xz*k,l).rgb;let ha=textureSample(tN,sR,p.zy*k,l).z;let hb=textureSample(tN,sR,p.xy*k,l).z;let hc=textureSample(tN,sR,p.xz*k,l).z;return vec4f(a*w.x+b*w.y+c*w.z,ha*w.x+hb*w.y+hc*w.z);}
${MAT2}
${CITY}
@fragment fn fs(i:VO)->GO{
 var n=normalize(i.n);let m=i32(i.m);let uv=i.uv;var c=vec3f(.5);var r=.6;var me=0.;var em=0.;var ao=1.;var tr=0.;var id=.2;
 let g=textureSample(tNoise,sR,uv*.017);let g2=textureSample(tNoise,sR,uv*.11);let g3=textureSample(tNoise,sR,vec2f(uv.x*.2,uv.y*.012));
 if(m==0){ // コンクリート
  let l=max(line_(uv.x/6.,.006),line_(uv.y/3.,.011));let hole=0.;c=mix(vec3f(.36,.35,.33),vec3f(.50,.485,.46),g.r)*(.8+.35*g2.g);c*=mix(1.,.55,smoothstep(.5,.75,g3.b)*step(abs(n.y),.5));c*=1-l*.55;r=.82;n=bump(n,i.w,g2.r*.03-l*.05);}
 else if(m==1){ // 白塗装の鋼
  let l=max(line_(uv.x/4.,.006),line_(uv.y/4.,.006));c=vec3f(.78,.79,.79)*(.86+.2*g.g);c*=mix(1.,.7,smoothstep(.55,.8,g3.r));c*=1-l*.6;r=.34+.2*g2.r;me=.0;n=bump(n,i.w,-l*.03);}
 else if(m==2){ // 暗い鋼
  let l=max(line_(uv.x/3.,.008),line_(uv.y/1.5,.012));c=vec3f(.085,.09,.10)*(.7+.7*g2.g);c*=1-l*.5;r=.38+.25*g.g;me=.75;n=bump(n,i.w,-l*.03);}
 else if(m==3){ // ガラスの高層。i.t=棟ごとの乱数
  if(abs(n.y)>.7){c=vec3f(.25);r=.8;me=0.;}else{
  let st=i.t.x*4.;let fh=3.4+1.0*i.t.y;let bw=mix(1.35,3.1,i.t.z);let fl=uv.y/fh;let cx=uv.x/bw+64.;let far=smoothstep(.22,.75,max(fwidth(cx),fwidth(fl)));let cell=vec2f(floor(cx),floor(fl));let r1=h21(cell+i.t.yz*57.);let r2=h21(cell.yx*1.31+i.t.zy*91.);
  // 棟の種類: 0全面ガラス 1縦リブ 2水平の帯 3太い柱と深い窓
  let k1=step(1.,st)*step(st,2.);let k2=step(2.,st)*step(st,3.);let k3=step(3.,st);
  let vb=max(pl(cx+.04,.07),max(k1*pl(cx+.14,.28),k3*pl(cx*.5+.15,.30)));let hb=max(pl(fl+.03,.055+.03*k1),max(k2*pl(fl+.19,.38),k3*pl(fl+.12,.24)));let per=floor(12.+i.t.y*13.);let band=pl((fl+per*i.t.z)/per,1.6/per);
  let v=normalize(i.w-F.cam.xyz);let t=normalize(vec3f(n.z,0,-n.x)+vec3f(1e-5,0,0));let wob=(textureSampleLevel(tNoise,sR,uv*.013+i.t.xy,1.).rg-.5)*.030;let tl=((vec2f(r1,r2)-.5)*.013+wob)*(1-far*.7);let gn_=normalize(n+t*tl.x+vec3f(0,1,0)*tl.y);
  // 向かいの街並みの写り込み: 反射した先で段々の屋根の線より下なら暗い
  let R=reflect(v,gn_);let hh=R.xz/max(length(R.xz),.05);let hp=i.w.xz+hh*135.;let by=uv.y+R.y/max(length(R.xz),.05)*135.;let b0=floor(hp/vec2f(41.,47.));let sky=smoothstep(-5.,5.,by-(70.+230.*h21(b0+i.t.xy*13.)*h21(b0.yx+5.)));
  var tn=mix(vec3f(.30,.37,.42),vec3f(.27,.38,.36),step(.35,i.t.y));tn=mix(tn,vec3f(.44,.35,.27),step(.72,i.t.y));tn=mix(tn,vec3f(.46,.49,.51),step(.88,i.t.y));
  let bl=step(.80,r1)*(1-far)*.55;c=mix(tn*mix(.34,1.,sky),vec3f(.33,.32,.30),bl*.55);r=mix(.055+.05*r2*(1-far),.20,far*.5);me=mix(.92,.45,bl);
  // 点灯は約1%。室内の灯りとして弱く
  let lit=step(.988,r2)*(1-far)*(1-max(vb,hb))*(1-band);
  var fc=mix(vec3f(.60,.60,.58),vec3f(.115,.12,.13),step(.45,i.t.z));fc=mix(fc,vec3f(.52,.45,.37),step(.70,i.t.z)*step(1.,st));let f=max(vb,hb);
  c=mix(c,fc*(.86+.24*g.g),f);r=mix(r,.46,f);me=mix(me,.12,f);ao=1-.45*(1-f)*(k1*.6+k3)*(1-far);
  let lv=pl(uv.y/.42,.5);let bc=mix(vec3f(.16,.165,.17),fc,.35)*(1-.55*lv);c=mix(c,bc,band);r=mix(r,.6,band);me=mix(me,.1,band);
  if(lit>.5){c=vec3f(.95,.74,.50);em=.24+.22*r1;}
  n=mix(gn_,n,max(f,band));if(far<.6){n=bump(n,i.w,max(vb*(k1+k3),hb*(k2+k3))*.10*(1-far));}}}
 else if(m==4){c=vec3f(.45,.86,1.);em=26.;r=.4;}
 else if(m==5){ // 坑道の内張り uv=(進行方向m, 周方向m)
  let rib=smoothstep(.40,.44,abs(fract(uv.x/16.)-.5));let l=max(line_(uv.x/4.,.008),line_(uv.y/5.,.007));c=mix(vec3f(.30,.31,.32),vec3f(.42,.42,.41),g.r)*(.75+.4*g2.g);c=mix(c,vec3f(.075,.08,.09),rib);c*=mix(1.,.5,smoothstep(.45,.75,g3.g));c*=1-l*.6;r=mix(.55,.36,rib)+.2*(g2.r-.5);me=rib*.7;n=bump(n,i.w,rib*.35-l*.06);
  let zb=step(fract(uv.x/800.),.05);let hz=zb*step(abs(uv.y),62.)*step(.5,fract((uv.x+uv.y)/5.));c=mix(c,vec3f(.75,.46,.04),hz*.7*step(20.,abs(uv.y)));}
 else if(m==6){ // 坑道の床(濡れた舗装)
  let l=line_(uv.x/20.,.002);c=vec3f(.055,.057,.06)*(.7+.7*g2.g);let ln=(1-smoothstep(.25,.32,abs(uv.y)))*step(fract(uv.x/18.),.5);let ed=1-smoothstep(.2,.28,abs(abs(uv.y)-17.));let pt=max(ln,ed);c=mix(c,vec3f(.75),pt*.8);c*=1-l*.6;r=mix(.10,.55,smoothstep(.40,.62,g.b*.6+g2.b*.4));}
 else if(m==7){ // 坑道灯。いちばん近い照明の光源と同じ色にする
  var cool=false;var bd=1e9;for(var k=0;k<i32(F.fx.w);k++){let q=L[k];if(abs(q.p.w-88.)<.2){let e=q.p.xyz-i.w;let d2=dot(e,e);if(d2<bd){bd=d2;cool=q.c.b>q.c.r;}}}c=select(vec3f(1.,.80,.54),vec3f(.93,.97,1.),cool);em=26.;}
 else if(m==8){c=vec3f(1.,.10,.03);em=30.*(.55+.45*sin(F.cam.w*7.+i.w.x*.03));}
 else if(m==20||m==21){let t=triS(0,i.lp*8.+i.t.xyz*9.,i.ln,.05);let z=smoothstep(F.zone.x-700.,F.zone.y,i.w.x)*(1-smoothstep(F.zone.z-300.,F.zone.z,i.w.x));c=t.rgb*mix(vec3f(1.2,.88,.62),vec3f(.8,.8,.82),z)*i.t.x;ao=mix(.5,1.,t.w);r=.9;n=bump(n,i.w,t.w*.5);id=0.;}
 else if(m==22){let t=triS(0,i.lp*6.+i.t.xyz*9.,i.ln,.06);c=mix(vec3f(.30,.58,.74),vec3f(.80,.92,.98),smoothstep(.4,.75,t.w));r=.10+.3*t.w;n=bump(n,i.w,t.w*.35);tr=.9;}
 else if(m==23){ // 遮断パネル
  let q=uv;let e=max(abs(q.x),abs(q.y));let fr=smoothstep(.80,.83,e);let l=max(line_(q.x*2.,.02),line_(q.y*2.,.02));let ch=step(.5,fract((q.x+abs(q.y))*1.6))*step(e,.62)*step(.30,abs(q.y)+.3);c=mix(vec3f(.16,.17,.185),vec3f(.40,.41,.42),fr);c*=(.75+.5*g2.g);c=mix(c,vec3f(.86,.30,.03),ch*.85*(1-fr));c*=1-l*.6*(1-fr);r=.42;me=.55;n=bump(n,i.w,fr*.25-l*.03);let gl=(1-smoothstep(.0,.025,abs(e-.72)));em=gl*22.;c=mix(c,vec3f(1.,.16,.04),gl);}
 else if(m==24){let s=smoothstep(.93,.96,abs(i.ln.y));c=vec3f(.09,.095,.105)*(.7+.6*g2.r);me=.8;r=.35;let gl=(1-smoothstep(.02,.05,abs(i.lp.y)))*.9;em=(gl*26.+s*8.)*(.6+.4*sin(F.cam.w*9.+i.t.x*50.));c=mix(c,vec3f(1.,.22,.05),max(gl,s));}
 else if(m==25){let l=line_(uv.x*3.,.02);c=mix(vec3f(.52,.53,.54),vec3f(.90,.62,.05),step(.5,fract(uv.x*1.5+uv.y*.75))*step(.72,abs(uv.x)));r=.36;me=.65;c*=(.75+.4*g2.g)*(1-l*.5);}
 else if(m>=80){let q=mat2(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;}
 else if(m>=40){ // 機体
  let P=i.lp;let juv=vec2f(P.x/15.+.5,P.z/19.+.5);let t=textureSample(tJet,sR,juv);let u2=textureSample(tJetN,sR,juv);let side=1-smoothstep(.25,.55,abs(i.ln.y));
  c=t.rgb;r=.40+.12*(g.r-.5)+t.a*0.;me=.35;let hh=u2.r;n=bump(n,i.w,hh*.028);c*=mix(1.,.62,(1-hh)*.9);c*=.90+.22*g2.r;r=mix(r,.55,u2.g);
  if(m==41){c=vec3f(.012,.012,.014);r=.045;me=0.;let gold=pow(1-abs(dot(n,normalize(F.cam.xyz-i.w))),2.);c=mix(c,vec3f(.55,.32,.10),.35+.4*gold);me=.85;}
  if(m==42){let s=line_(P.z*2.2,.05);let a_=fract(atan2(P.y+.1,abs(P.x)-1.28)*3.2);c=mix(vec3f(.17,.155,.145),vec3f(.30,.24,.20),g2.g)*(1-s*.6);r=.36;me=.9;let heat=pow(smoothstep(6.5,7.75,P.z),2.)*F.fx.x*(.7+.5*g2.g);em=heat*1.5;c=mix(c,vec3f(1.,.26,.05),heat*.75);}
  if(m==43){let hot=.25+F.fx.x;c=mix(vec3f(1.,.42,.12),vec3f(.62,.78,1.),F.fx.x*.8);em=22.*hot;}
  if(m==44){c=vec3f(.02);r=.7;}
  if(m==45){c=select(vec3f(1.,.06,.03),vec3f(.05,1.,.25),P.x>0.);em=30.;}
  if(m==46){c=vec3f(.45,.86,1.);em=5.+16.*F.fx.x;}
  if(i.t.w>.5){let fr=pow(1-abs(dot(n,normalize(F.cam.xyz-i.w))),1.5);c=vec3f(.25,.75,1.);em=.5+9.*fr;me=0.;r=.5;if(fract(i.w.y*2.5+F.cam.w*1.5)<.35||h21(floor(i.p.xy))>.28+fr*.6){discard;}}
  id=1.;}
 else if(m==30){c=vec3f(.72,.73,.72);r=.30;me=.2;}
 else if(m==31){c=vec3f(1.,.35,.1);em=60.;}
 return pack(c,ao,n,r,me,em,tr,id,vel(i.c,i.q));}
`;
export const FLORA=COMMON+GB+/*wgsl*/`
@group(1)@binding(0)var<storage,read> T:array<vec4f>;
@group(1)@binding(1)var<storage,read> Vi:array<u32>;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)k:vec3f,@location(4)c:vec4f,@location(5)q:vec4f};
fn sway(w:vec3f,h:f32,t:f32,id:f32)->vec3f{let a=t*1.6+id*6.28;let g=textureSampleLevel(tNoise,sR,w.xz*.002+t*.02,0.).r;return vec3f(sin(a)+g*2.,0,cos(a*.83))*h*h*.0016*(.6+g*2.);}
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@builtin(instance_index)k:u32)->VO{let t=T[Vi[k]];let r=fract(t.w*37.7)*6.283;let c=cos(r);let s=sin(r);let S=t.w;let sq=.85+.35*fract(t.w*91.3);let l=vec3f((p.x*c-p.z*s)*sq,p.y,(p.x*s+p.z*c)*sq)*S;let w=t.xyz+l;let id=fract(t.w*13.1);
 var o:VO;let a=w+sway(t.xyz,l.y,F.cam.w,id)-F.cam.xyz;let b=w+sway(t.xyz,l.y,F.cam.w-F.pcam.w,id)-F.pcam.xyz;o.p=F.vp*vec4f(a,1);o.w=w;o.n=vec3f(n.x*c-n.z*s,n.y,n.x*s+n.z*c);o.k=vec3f(n.w,id,p.y);o.c=F.vpn*vec4f(a,1);o.q=F.pvp*vec4f(b,1);return o;}
@fragment fn fs(i:VO,@builtin(front_facing)ff:bool)->GO{let g=textureSample(tNoise,sR,i.w.xz*.31+i.w.y*.23);let g1=textureSample(tNoise,sR,i.w.xy*.9);var n=normalize(i.n);
 let trunk=step(i.k.x,-.5);if(trunk<.5&&g1.g+g.r*.5<.40+.25*(1-i.k.x)){discard;}
 var c=mix(vec3f(.046,.070,.036),vec3f(.118,.142,.066),g.g*.7+.4*i.k.x)*mix(vec3f(.8,.95,.9),vec3f(1.35,1.1,.7),i.k.y*i.k.y);c=mix(c,vec3f(.14,.10,.07),trunk);
 let snow=smoothstep(250.,430.,i.w.y+(i.k.y-.5)*120.)*smoothstep(.1,.6,n.y+g.b*.5-.2)*i.k.x;c=mix(c,vec3f(.80,.85,.92),snow*(1-trunk));n=normalize(n+(vec3f(g.r,g.g,g.b)-.5)*1.1);
 return pack(c,mix(.35,1.,sat(i.k.x)),n,.85,0.,0.,.55*(1-trunk),0.,vel(i.c,i.q));}
`;
export const CULL=COMMON+/*wgsl*/`
struct D{n:u32,c:atomic<u32>,f:u32,b:i32,s:u32};
@group(1)@binding(0)var<storage,read> T:array<vec4f>;
@group(1)@binding(1)var<storage,read_write> A:array<u32>;
@group(1)@binding(2)var<storage,read_write> B:array<u32>;
@group(1)@binding(3)var<storage,read_write> d:array<D,2>;
@compute @workgroup_size(128)fn main(@builtin(global_invocation_id)g:vec3u){let N=arrayLength(&T);if(g.x>=N){return;}let t=T[g.x];let r=t.xyz+vec3f(0,8,0)-F.cam.xyz;let D2=length(r);if(D2>5200.){return;}let c=F.vpn*vec4f(r,1);let m=14.*2.;if(c.w<-20.||abs(c.x)>c.w+m*1.6||abs(c.y)>c.w+m*2.){return;}
 if(D2<620.){let i=atomicAdd(&d[0].c,1u);A[i]=g.x;}else{if(D2>2600.&&fract(t.w*53.1)<(D2-2600.)/4200.){return;}let i=atomicAdd(&d[1].c,1u);B[i]=g.x;}}
`;
export const SHADOW=COMMON+/*wgsl*/`
struct Inst{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,g:vec4f};
@group(1)@binding(0)var<uniform> C:vec4u;
@group(1)@binding(1)var<storage,read> I:array<Inst>;
@group(1)@binding(2)var<storage,read> T:array<vec4f>;
@group(1)@binding(3)var<storage,read> Vi:array<u32>;
fn sp(r:vec3f)->vec4f{return F.cas[C.x]*vec4f(r,1);}
@vertex fn vs(@location(0)p:vec3f)->@builtin(position)vec4f{return sp(p-F.cam.xyz);}
@vertex fn vsi(@location(0)p:vec3f,@builtin(instance_index)k:u32)->@builtin(position)vec4f{let M=I[k];let h=vec4f(p,1);return sp(vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h)));}
@vertex fn vst(@location(0)p:vec3f,@builtin(instance_index)k:u32)->@builtin(position)vec4f{let t=T[Vi[k]];let r=fract(t.w*37.7)*6.283;let c=cos(r);let s=sin(r);return sp(t.xyz+vec3f(p.x*c-p.z*s,p.y,p.x*s+p.z*c)*t.w*.93-F.cam.xyz);}
`;
