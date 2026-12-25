// 氷の面の物の材質(PROPS)。109弾が跳ねる氷の壁 110雪をかぶった針葉樹 111岩 99雪 100霜の付いた暗い鋼 101橙の灯 102澄んだ氷(敵の盾) 103城の大きな結晶 104船体 105赤く塗った小屋 106鏡の板 107心臓の結晶 108面を切った澄んだ氷(盾・折れ光の機械)
export const FN=/*wgsl*/`
// 遠さに合わせて細かさを選ぶ模様。近くても遠くても、画面で数画素の粒になる
fn an3(q:vec3f,D:f32)->vec4f{let s=log2(max(D,8.)/26.);let k=floor(s);let f=s-k;return mix(textureSampleLevel(tVol,sR,q*.34*exp2(-k),0.),textureSampleLevel(tVol,sR,q*.17*exp2(-k)+.37,0.),f);}

// 丸い気泡の粒。g=1升の中の場所 w=画素の幅
fn bub(s:vec2f,w:f32)->f32{let g=floor(s);let f=s-g;let h=h21(g+.5);let r=.05+.17*h*h;return (1-smoothstep(r*.55,r+w,length(f-vec2f(h21(g+7.7),h21(g+13.1))*.56-.22)))*step(.40,h21(g+3.1))*min(1.,r/max(w,.01));}
struct Ic{c:vec3f,n:vec3f,e:f32};
// かけらに割れた氷。q=形の中の場所 d=中へ進む向き n=面の向き(すべて形の座標) S=かけらの大きさ
fn icy(q:vec3f,d:vec3f,n:vec3f,S:f32,pw:f32,ph:f32)->Ic{let a0=dot(q,vec3f(.735,.286,.615))/S+ph*7.;let i0=floor(a0);let a1=dot(q,vec3f(-.592,.367,.717))/(S*1.27)+h21(vec2f(i0,3.1))*7.;let i1=floor(a1);let a2=dot(q,vec3f(.21,-.93,.30))/(S*.83)+h21(vec2f(i0*1.7+i1*3.3,8.7))*7.;let i2=floor(a2);
 let f=vec3f(a0-i0,a1-i1,a2-i2);let ev=min(f,1.-f)*vec3f(S,S*1.27,S*.83);let e=min(ev.x,min(ev.y,ev.z));let id=vec2f(i0*1.31+i2*7.7,i1*2.17+i2*3.1);let h=vec3f(h21(id),h21(id+17.3),h21(id+41.9));
 let u=normalize(cross(n,vec3f(.31,.88,.36)));let v=cross(n,u);let N=normalize(n+u*(h.x-.5)*.34+v*(h.y-.5)*.34);let t=refract(d,N,.763);var T=vec3f(1);var c=vec3f(0);let ab=vec3f(.115,.030,.0125)*(30./(S*3.+8.));var x=0.;var dx=S*.16;let q0=q+h*S*.6;
 for(var k=0;k<5;k++){let s=(q0+t*(x+dx*.5))/S;let m=textureSampleLevel(tVol,sR,s*.115+.17,0.);let m2=textureSampleLevel(tVol,sR,s*.43,0.);let mk=pow(smoothstep(.44,.72,m.r*.62+m2.g*.40),1.5)*.62/S+.010;let a=1-exp(-mk*dx);c+=T*a*vec3f(.60,.86,.98);T*=exp(-(ab+mk)*dx);x+=dx;dx*=1.7;}
 c+=T*vec3f(.010,.055,.120);
 // 中の割れた面を2枚
 for(var j=0;j<2;j++){let kn=select(normalize(vec3f(-.50,.30,.81)),normalize(vec3f(.80,.22,.55)),j==0);let a=dot(q,kn)/(S*1.4);let da=dot(t,kn)/(S*1.4);let k=select(floor(a),ceil(a),da>0.);let dd=(k-a)/da;if(dd>0.&&dd<S*4.){let s=(q+t*dd)/S;let w=textureSampleLevel(tNoise,sR,vec2f(dot(s,vec3f(.3,.8,.5)),dot(s,vec3f(.7,-.2,.6)))*.21+k*.37,0.);c=mix(c,vec3f(.78,.95,1.),smoothstep(.40,.66,w.r)*.55*exp(-ab.b*dd*2.5));}}
 let l=(1-smoothstep(pw*.6,pw*2.,e))*smoothstep(.45,.62,textureSampleLevel(tVol,sR,q/S*.31+ph,0.).r);c=mix(c,vec3f(.80,.90,.96),l*.40*min(1.,S*.012/pw));return Ic(c*mix(.88,1.12,h.z),N,l);}
// 面の縁までの長さ(m)と、縁の向き。|uv.x| は面の中心で0、縁で1
fn rimd(p:vec3f,u:f32,N:vec3f)->vec4f{let wx=dpdx(p);let wy=dpdy(p);let ux=dpdx(u);let uy=dpdy(u);let d=dot(N,cross(wx,wy));let G=(ux*cross(wy,N)+uy*cross(N,wx))/select(d,1e-7,abs(d)<1e-7);let g=length(G);return vec4f(G/max(g,1e-5),max(0.,1.-u)/clamp(g,.012,3.));}
// 跳ね返る壁の氷。分厚い塊。中は濁りの雲がゆっくり深くなり、面の向きで明るさがはっきり変わる。線は少しだけ: 奥の割れ面が1枚と、青く落ちる割れ目
// sh=水や流れが作ったなめらかな面(1) 割れた面(0)
fn wallI(q:vec3f,rd:vec3f,gn:vec3f,D:f32,hf:f32,mk0:f32,sh:f32)->Ic{let a=textureSampleLevel(tVol,sR,q*.017,0.);let a2=textureSampleLevel(tVol,sR,q*.071,0.);let nr=1-smoothstep(90.,300.,D);let n3_=1-smoothstep(30.,120.,D);var a3=vec4f(.5);if(n3_>.01){a3=textureSampleLevel(tVol,sR,q*vec3f(.33,.24,.33),0.);}let u=normalize(cross(gn,vec3f(.31,.88,.36)));let v=cross(gn,u);
 // 融けて凍り直した、浅いうねり
 let N=normalize(gn+(u*(a.r-.5)+v*(a.b-.5))*.34+(u*(a2.r-.5)+v*(a2.b-.5))*.20*nr+(u*(a3.r-.5)+v*(a3.b-.5))*.10*n3_);let t=refract(rd,normalize(mix(gn,N,.22)),.763);
 let ab=vec3f(.150,.036,.0125);var T=vec3f(1);var c=vec3f(0);var x=0.;var dx=1.5;let ld=normalize(vec3f(.22,.93,.30));let lod=max(0.,log2(D*.012));
 for(var k=0;k<4;k++){let s=q+t*(x+dx*.5);let w=textureSampleLevel(tVol,sR,s*vec3f(.0092,.0060,.0092)+.21,0.);let w2=textureSampleLevel(tVol,sR,s*.115+.4,0.);
  // 濁りの雲と、ごく広い雪の層
  let l1=textureSampleLevel(tNoise,sR,vec2f((dot(s,ld)+(w.r-.5)*9.)*.0088,.37),lod).r;let cl=smoothstep(.45,.61,w.g*.66+w2.r*.34);let mk=cl*cl*mix(.075,.050,sh)+smoothstep(.50,.66,l1)*.040*(1.-.7*sh)+.0025+mk0*.022;
  let al=1-exp(-mk*dx);c+=T*al*mix(vec3f(.56,.86,.98),vec3f(.46,.79,.90),mk0);T*=exp(-(ab+mk)*dx);x+=dx;dx*=2.15;}
 c+=T*mix(vec3f(.003,.026,.080),vec3f(.008,.090,.160),hf);
 // 奥に1枚だけ見える、やわらかく光る割れ面
 {let kn=normalize(vec3f(.72,.46,.52));let S=23.;let b=dot(q,kn)/S+a.g*.5;let da=dot(t,kn)/S;let k=select(floor(b),ceil(b),da>0.);let dd=(k-b)/da;if(dd>0.&&dd<26.){let s=q+t*dd;let w=textureSampleLevel(tVol,sR,s*vec3f(.031,.022,.031)+k*.37,0.);c=mix(c,vec3f(.62,.90,1.),smoothstep(.48,.66,w.r*.7+w.b*.3)*.42*exp(-ab.b*dd*4.));}}
 // 気泡の列。近くでは縦に連なる小さな粒が、深さを違えて2層見える
 if(nr>.01){let s=q+t*.9;let cm=smoothstep(.50,.60,textureSampleLevel(tVol,sR,q*vec3f(.21,.022,.21),0.).b*.6+a.b*.4);let w=D*.0011;if(cm>.01){let p1=q+t*.4;let p2=q+t*2.2;c+=(bub(vec2f(dot(p1,u),dot(p1,v))*1.15,w*1.15)*vec3f(.40,.48,.50)+bub(vec2f(dot(p2,u),dot(p2,v))*.72+3.7,w*.72)*vec3f(.16,.30,.34))*cm*nr;}}
 // 細いひび。まっすぐな割れ面が何枚も重なり、短く切れて、口だけが白い
 var hc=0.;if(D<260.){let nh=1-smoothstep(120.,260.,D);for(var j=0;j<select(3,2,sh>.5);j++){let kn=select(select(normalize(vec3f(.31,.86,-.40)),normalize(vec3f(-.77,.21,.60)),j==1),normalize(vec3f(.62,-.55,.56)),j==0);let S=2.3+1.5*f32(j);let b=dot(q,kn)/S+(a.b-.5)*1.6+(a2.r-.5)*.30+(a3.g-.5)*.05;let k=floor(b+.5);let h=h21(vec2f(k,f32(j)*5.3+1.));let gz=1-smoothstep(.62,.88,abs(dot(kn,gn)));let on=step(.38,h)*smoothstep(.52,.57,textureSampleLevel(tVol,sR,q*.083+h*3.,0.).g*.6+a3.b*.4)*gz;let y=abs(b-k)*S;let w=.012+.03*h*h+D*.00075;hc=max(hc,(1-smoothstep(w*.5,w*1.5,y))*on);c=mix(c,vec3f(.40,.74,.86),exp(-y*5.)*on*.22*nh);}hc*=nh;c=mix(c,vec3f(.80,.94,.99),hc*.62);}
 // 表へ抜けた割れ目。口は薄く白く、奥は濃い青
 var l=0.;for(var j=0;j<2;j++){let kn=select(normalize(vec3f(-.58,.36,.73)),normalize(vec3f(.80,.44,.40)),j==0);let S=15.+8.*f32(j);let b=dot(q,kn)/S+a.g*.30+(a2.g-.5)*.05;let k=floor(b+.5);let h=h21(vec2f(k,f32(j)*3.7));let gz=1-smoothstep(.55,.82,abs(dot(kn,gn)));let on=step(.42,h)*smoothstep(.50,.60,textureSampleLevel(tVol,sR,q*.026+h,0.).b)*gz;let y=(b-k)*S;let w=.05+.16*h*h+D*.0006;let ln=(1-smoothstep(w*.6,w*1.4,abs(y)))*on;c=mix(c,c*vec3f(.30,.52,.72),(1-smoothstep(0.,1.5,abs(y)))*on*.55);c=mix(c,vec3f(.015,.10,.20),ln*.85);let lp=(1-smoothstep(w*.5,w*1.5,abs(y-w*2.2)))*on;c=mix(c,vec3f(.72,.90,.97),lp*.45);l=max(l,ln);}
 // 日の側を向いた面は明るく、背いた面は沈む。塊の角が立って見える
 let sd=dot(gn,normalize(vec3f(F.sun.x,.35,F.sun.z)));c*=mix(.50,1.24,smoothstep(-.9,.8,sd))*(1.+.30*N.y);
 return Ic(min(c*mix(.84,1.14,hf),vec3f(.97)),N,l);}
// 城の大きな結晶。面はなめらかな1枚で、稜線の近くほど薄く明るい。uv.x=-1..1(稜線から稜線) uv.y=根元からの長さ
fn cryst(q:vec3f,d:vec3f,n:vec3f,e:f32,pw:f32,ph:f32)->Ic{let a=textureSampleLevel(tVol,sR,q*.021+ph,0.);let u=normalize(cross(n,vec3f(.31,.88,.36)));let v=cross(n,u);let N=normalize(n+(u*(a.r-.5)+v*(a.b-.5))*.16);let t=refract(d,N,.763);
 var T=vec3f(1);var c=vec3f(0);let ab=vec3f(.120,.034,.0135);var x=0.;var dx=1.1;let q0=q+n*ph*3.;
 for(var k=0;k<5;k++){let s=q0+t*(x+dx*.5);let m=textureSampleLevel(tVol,sR,s*vec3f(.013,.0085,.013)+.17,0.);let m2=textureSampleLevel(tVol,sR,s*.052,0.);let mk=pow(smoothstep(.45,.76,m.r*.86+m2.g*.14),1.5)*.075+.0030;let al=1-exp(-mk*dx);c+=T*al*vec3f(.62,.88,1.);T*=exp(-(ab+mk)*dx);x+=dx;dx*=1.8;}
 c+=T*vec3f(.006,.052,.125);
 // 中に走る大きな割れ面。片側が光り、反対へ消える
 for(var j=0;j<3;j++){let kn=select(select(normalize(vec3f(.30,.55,-.78)),normalize(vec3f(-.62,.42,.66)),j==1),normalize(vec3f(.80,.46,.38)),j==0);let S=11.+5.*f32(j);let b=dot(q,kn)/S+a.g*.55+ph*3.;let da=dot(t,kn)/S;let k=select(floor(b),ceil(b),da>0.);let dd=(k-b)/da;if(dd>0.&&dd<34.){let s=q+t*dd;let r=h21(vec2f(k,f32(j)*3.7+ph));if(r>.34){let w=textureSampleLevel(tNoise,sR,vec2f(dot(s,vec3f(.03,.021,.05)),dot(s,vec3f(.05,-.008,.03)))+r,0.);let g=smoothstep(.46,.70,w.r)*(.25+.75*smoothstep(.40,.62,w.b));c=mix(c,vec3f(.74,.94,1.),g*.62*exp(-ab.g*dd*1.6));}}}
 // 稜線: 薄い縁に光が集まる
 let fw=max(fwidth(e),1e-5);let hw=e/fw;let ch=textureSampleLevel(tVol,sR,q*.11,0.).g;let l=(1-smoothstep(.7,2.2,hw))*mix(.45,1.,smoothstep(.40,.60,ch));let sf=exp(-e*5.5)*.34;c=mix(c,vec3f(.56,.88,.98),sf);c=mix(c,vec3f(.86,.95,1.),l*.70);
 // 根元は雪と霜で白く、先は薄く澄む
 return Ic(c,N,l);}
`;
const CODE=/*wgsl*/`if((m>=99&&m<112)||(m>=120&&m<124)){let sta=i.t.z>.5;let fl=select(i.t.x,0.,sta);let gl=select(i.t.y,0.,sta);let ph=i.t.w;let D=length(i.w-F.cam.xyz);let rd=(i.w-F.cam.xyz)/D;let nz1=textureSampleLevel(tVol,sR,i.lp*.071+ph,0.);let nz2=textureSampleLevel(tVol,sR,i.lp*.31+ph,0.);
  // 上を向いた面に積もった雪と、くぼみの霜
  let sn=smoothstep(.42,.62,n.y+(nz1.r-.5)*.5+(nz2.g-.5)*.4);let fr=smoothstep(.54,.70,nz1.g*.6+nz2.r*.4);
  if(m==99){let d=an3(i.w,D);let wd=textureSampleLevel(tVol,sR,vec3f(i.w.x*.05+i.w.z*.02,i.w.y*.3,i.w.z*.34-i.w.x*.14),0.);c=mix(vec3f(.72,.80,.89),vec3f(.93,.935,.94),sat(.55+(d.r-.5)*1.2+(wd.g-.5)*1.1));r=.8;c*=mix(vec3f(1.),vec3f(.84,1.,1.05),sat(uv.x));n=normalize(n+(d.rgb-.5)*.70+(wd.rgb-.5)*vec3f(1.0,.1,1.5));id=.8824;}
  else if(m==100){let l=max(line_(uv.x/1.6,.020),line_(uv.y/1.3,.022));let pid=h21(floor(uv/vec2f(1.6,1.3)));c=mix(vec3f(.026,.030,.036),vec3f(.070,.075,.082),pid)*(.7+.7*nz2.b);c*=1-.6*l;me=.62;r=.34+.2*nz2.g;n=bump(n,i.w,-l*.02);c=mix(c,vec3f(.55,.64,.72),fr*.55);r=mix(r,.7,fr);me*=1-.8*fr;c=mix(c,vec3f(.84,.88,.92),sn);r=mix(r,.82,sn);me*=1-sn;}
  else if(m==101){c=vec3f(1.,.40,.07);em=(5.+13.*gl)*(.9+.1*sin(F.cam.w*3.+i.w.x*.1));if(sta){em=16.;}}
  else if(m==104||m==105){let s=vec2f(i.lp.x+i.lp.z*.3,i.lp.y);let l=max(line_(uv.x/2.4,.010),line_(uv.y/1.1,.022));let st=textureSampleLevel(tNoise,sR,vec2f(s.x*.21,s.y*.017),0.);let ru=smoothstep(.50,.66,st.r*.6+nz1.b*.4);c=select(vec3f(.50,.085,.035),mix(vec3f(.040,.036,.034),vec3f(.24,.045,.030),step(uv.y,3.2)),m==104)*(.75+.5*nz2.b);c=mix(c,vec3f(.17,.080,.038),ru*.7);c*=1-.45*l;r=.55+.2*nz2.g;me=.1;c=mix(c,vec3f(.62,.71,.79),fr*.6);c=mix(c,vec3f(.86,.89,.92),sn);r=mix(r,.82,sn);}
  else if(m==110){let q=i.w*.9;let a=textureSampleLevel(tVol,sR,q*.11,0.);let b=textureSampleLevel(tVol,sR,q*.43,0.);let k=n.y+(a.r-.5)*1.1+(b.g-.5)*.9-uv.x*.10;let s=smoothstep(.40,.66,k);c=mix(vec3f(.012,.026,.022),vec3f(.040,.066,.046),b.r)*(.55+.6*uv.y);c=mix(c,mix(vec3f(.60,.72,.84),vec3f(.90,.92,.94),b.b),s);n=normalize(n+(b.rgb-.5)*1.3+(a.rgb-.5)*.6);r=.85;tr=.12;ao*=mix(.45,1.,sat(uv.y*1.4));}
  else if(m==111){let q=i.w;let a=textureSampleLevel(tVol,sR,q*.09,0.);let b=textureSampleLevel(tVol,sR,q*.37,0.);let g=textureSampleLevel(tVol,sR,q*.026,0.);let y=q.y+(g.r-.5)*9.+dot(q.xz,vec2f(.16,-.11));let bd=textureSampleLevel(tNoise,sR,vec2f(y*.031,.27),max(0.,log2(D*.02))).r;let ck=1-smoothstep(.006,.024,abs(a.g-.5));c=mix(vec3f(.045,.046,.054),vec3f(.17,.155,.145),smoothstep(.36,.62,bd*.6+b.r*.4));c=mix(c,vec3f(.23,.18,.13),smoothstep(.60,.72,g.b)*.5);c=mix(c,vec3f(.012,.014,.020),ck*.7);n=normalize(n+(a.rgb-.5)*.9+(b.rgb-.5)*.9);ao*=1-.4*ck;let s=smoothstep(.46,.60,n.y+(a.g-.5)*.8);c=mix(c,vec3f(.84,.88,.92),max(s,fr*.4));r=mix(.75,.85,s);}
  else if(m==120){// 跳ねない白い崖の塊。つやは無く、風化した白と、細い割れ目と、年ごとの灰青の層
   let q=i.w;let gn=n;let a=textureSampleLevel(tVol,sR,q*.021,0.);let b=textureSampleLevel(tVol,sR,q*.09,0.);let d=an3(q,D);let d2=an3(q*vec3f(2.6,3.4,2.6)+.23,D);let fl=textureSampleLevel(tVol,sR,q*vec3f(.15,.010,.15),0.);let nr=1-smoothstep(90.,320.,D);let fy=fract(uv.y);let R=rimd(q,abs(uv.x),gn);let wd=mix(.6,3.2,smoothstep(.36,.64,b.g))+D*.0010;let dm=R.w+(d.g-.5)*wd*1.2+(b.b-.5)*wd*.8;let bv=select(sat(1.-dm/wd),0.,fy>.86);
   // 年ごとの層。削れやすい層はへこみ、固い層は棚になって雪を載せる
   let y=q.y+(a.r-.5)*8.+dot(q.xz,vec2f(.05,-.03))+(fl.r-.5)*.8;let dy=max(.14,D*.0022);let l0=textureSampleLevel(tNoise,sR,vec2f(y*.011,.53),max(0.,log2(D*.0045))).g;let l1=textureSampleLevel(tNoise,sR,vec2f(y*.041,.17),max(0.,log2(D*.017))).r;let l1b=textureSampleLevel(tNoise,sR,vec2f((y+dy)*.041,.17),max(0.,log2(D*.017))).r;let l2=textureSampleLevel(tNoise,sR,vec2f(y*.17,.71),max(0.,log2(D*.07))).g;
   let sl=clamp((l1-l1b)/dy*2.6,-1.,1.);let bd=max(smoothstep(.54,.62,l0),max(smoothstep(.57,.64,l1)*.75,smoothstep(.60,.68,l2)*.55*nr));
   c=mix(vec3f(.66,.79,.90),vec3f(.95,.965,.975),sat(.62+(d.r-.5)*1.1+(b.r-.5)*.8));c*=.86+.28*smoothstep(.36,.64,d2.g);c=mix(c,vec3f(.24,.50,.71),bd*mix(.42,.86,smoothstep(.36,.62,b.b*.5+a.g*.5)));
   let vn=dot(q,normalize(vec3f(.30,.86,-.41)))/31.+(a.b-.5)*1.1+(b.r-.5)*.10;let vk=floor(vn+.5);let vw=abs(vn-vk)*31.;let vb=(1-smoothstep(.6,1.1,vw/(1.6+5.5*h21(vec2f(vk,9.)))+(d.b-.5)*.5))*step(.35,h21(vec2f(vk,3.)));c=mix(c,vec3f(.12,.55,.70)*(.70+.6*d2.r),vb*.72);c=mix(c,vec3f(.42,.82,.90),exp(-R.w*1.1)*select(.34,0.,fy>.5));n=normalize(gn+R.xyz*bv*(1.3-.3*bv)+vec3f(0,1,0)*sl*.62+(fl.rgb-.5)*vec3f(.6,.1,.6)+(d.rgb-.5)*.75+(d2.rgb-.5)*.60+(b.rgb-.5)*.55+(a.rgb-.5)*.35);
   // 深い割れ目。まっすぐ切れ、奥は濃い青、口のまわりへ青がにじむ
   var dk=0.;for(var j=0;j<3;j++){let kn=select(select(normalize(vec3f(.22,.94,-.26)),normalize(vec3f(-.42,.16,.89)),j==1),normalize(vec3f(.88,.12,.46)),j==0);let S=6.5+3.5*f32(j);let g=dot(q,kn)/S+(a.g-.5)*.22+(b.g-.5)*.022;let k=floor(g+.5);let r=h21(vec2f(k,f32(j)*5.1+2.));let u=(g-k)*S;let on=smoothstep(.46,.54,textureSampleLevel(tVol,sR,q*.031+r*.7,0.).b)*step(.30,r)*(1-smoothstep(.55,.80,abs(dot(kn,gn))));let w=.03+.20*r*r*r+D*.0005;let x=abs(u);
    c=mix(c,vec3f(.10,.52,.68),exp(-x*.95)*on*.66);let ln=(1-smoothstep(w*.55,w*1.25,x))*on;dk=max(dk,ln);n=normalize(n+kn*sign(u)*(1-smoothstep(w,w*3.5,x))*on*.55);}
   c=mix(c,vec3f(.075,.30,.50),dk*.80);
   let ld=smoothstep(.22,.50,sl)*smoothstep(.40,.54,b.g*.6+d.g*.4)*(1-dk);c=mix(c,vec3f(.92,.945,.965),max(ld*.9,bv*.60*smoothstep(.40,.54,d2.b*.6+d.b*.4)));let s=smoothstep(.50,.62,gn.y+(nz1.g-.5)*.22+(d.r-.5)*.30);c=mix(c,vec3f(.88,.91,.94),s);r=mix(.62,.82,max(s,ld));ao*=mix(.80,1.,sat(fl.r*1.9))*(1-.55*dk);if(fy>.5&&fy<.86){let k=1-exp(-R.w*.16);c*=mix(vec3f(1.),vec3f(.24,.66,.80),k);ao*=1-.42*k;}c*=mix(.80,1.06,smoothstep(-.8,.7,dot(gn,normalize(vec3f(F.sun.x,.5,F.sun.z)))));tr=.62*(1-s);id=.74;}
  else if(m==121){// 融け水の川。uv.x=-1..1 岸から岸 uv.y=道のり
   let fw_=F.cam.w*3.2;let q=vec3f(uv.x*9.5,0.,uv.y+fw_);let a=textureSampleLevel(tVol,sR,q*vec3f(.09,1.,.045),0.);let b=textureSampleLevel(tVol,sR,vec3f(q.x,1.7,uv.y+fw_*1.6)*vec3f(.31,1.,.19),0.);let k=abs(uv.x)+(a.b-.5)*.22;
   let dp=smoothstep(.72,.22,k);c=mix(vec3f(.16,.50,.56),vec3f(.010,.13,.21),dp);n=normalize(vec3f((a.r-.5)*.30+(b.r-.5)*.34,1.,(a.g-.5)*.30+(b.g-.5)*.34));let fo=max(smoothstep(.54,.70,k)*smoothstep(.40,.56,b.b),smoothstep(.60,.70,a.r*.6+b.b*.4)*.8);c=mix(c,vec3f(.74,.85,.90),fo*.85);r=mix(.05,.55,fo);}
  else if(m==122){// 巨大な骨。古びた象牙色、縦に走る溝、上の面に雪、低い所は氷に染まる
   let g1=textureSampleLevel(tNoise,sR,vec2f(uv.x*.166*3.,uv.y*.021+ph),0.);let g2=textureSampleLevel(tVol,sR,i.w*.55,0.);c=mix(vec3f(.27,.215,.155),vec3f(.80,.72,.58),smoothstep(.28,.66,g1.r*.45+nz1.r*.30+nz2.g*.25));let cr=1-smoothstep(.008,.030,abs(g1.g-.5));c=mix(c,vec3f(.10,.075,.055),cr*.6);c=mix(c,vec3f(.40,.56,.64),fr*.35);n=normalize(n+(nz2.rgb-.5)*.55+(g2.rgb-.5)*.45*(1-smoothstep(40.,140.,D)));let s=smoothstep(.50,.70,n.y+(nz1.g-.5)*.6);c=mix(c,vec3f(.86,.90,.94),s);r=mix(.55,.82,s);ao*=1-.4*cr;}
  else if(m==123){// 雪上車の跡
   let k=mix(smoothstep(.25,.55,abs(fract(uv.y/.62)-.5)*2.),.45,smoothstep(50.,150.,D));c=mix(vec3f(.30,.41,.55),vec3f(.78,.85,.92),k)*(.85+.3*nz2.r);n=normalize(vec3f(0,1,0)+(nz2.rgb-.5)*.5);r=.8;}
  else{let wx=dpdx(i.w);let lx=dpdx(i.lp);let gn=normalize(select(n,-n,dot(n,rd)>0.));let ln_=normalize(select(i.ln,-i.ln,dot(n,rd)>0.));let e1=normalize(wx-gn*dot(gn,wx)+vec3f(1e-6));let e2=cross(gn,e1);let l1=normalize(lx-ln_*dot(ln_,lx)+vec3f(1e-6));let l2=cross(ln_,l1);
   let ld=l1*dot(rd,e1)+l2*dot(rd,e2)+ln_*dot(rd,gn);let nv=abs(dot(rd,gn));me=0.;tr=1.;id=.86;
   if(m==109){// 割れた氷の壁。uv.y の端数で面の種類が分かる: .5未満=割れた面(.35より上は塊の中の浅い角) .5〜.85=塊の横腹(奥へ16m) それより上=なめらかな面(uv.xは出っ張り)
    let q=i.w;let fy=fract(uv.y);let hf=sat(uv.y/6.);let au=abs(uv.x);let sh=step(.86,fy);let o=wallI(q,rd,gn,D,hf,step(uv.x,0.),sh);n=o.n;c=o.c;let d=an3(q,D);let d2=an3(q*vec3f(3.1,2.3,3.1)+.41,D);let gr=smoothstep(.47,.62,d2.r*.6+nz1.b*.4);r=.05+.12*nz2.g*(1-smoothstep(150.,400.,D))+.22*gr;var fz=0.;n=normalize(n+(d2.rgb-.5)*(.05+.16*gr));
    let R=rimd(q,au,gn);
    if(sh<.5){// 角は丸く欠けている。欠けた所は細かく砕けて白い
     let big=textureSampleLevel(tVol,sR,q*.043,0.).g;let wd=mix(.35,2.3,smoothstep(.36,.66,big))*select(1.,.75,fy>.35&&fy<.5)+D*.0010;let dm=R.w+(d.g-.5)*wd*1.1+(nz2.r-.5)*wd*.6;let bv=sat(1.-dm/wd);n=normalize(n+R.xyz*bv*(1.35-.35*bv)*select(1.,.6,fy>.35&&fy<.5)+(d.rgb-.5)*bv*.7);
     // 縁は薄いので光が抜け、奥の厚い所ほど青く沈む
     let th=exp(-R.w/3.4);c=mix(c*vec3f(.80,.92,.98),c*1.25+vec3f(.05,.15,.17),th*select(1.,.45,fy>.35));let cr=d.b*.34+d2.g*.40+big*.26;fz=smoothstep(.02,.35,bv)*smoothstep(.515,.565,cr+bv*.035)*(.42+.38*d2.b);n=normalize(n+(d2.rgb-.5)*fz*1.1);
     if(fy>.5&&fy<.86){let dp=R.w;c*=exp(-vec3f(.30,.125,.070)*dp*.8);ao*=.30+.70*exp(-dp*.20);}}
    else{n=normalize(n+(d.rgb-.5)*.24);r=.34+.16*d2.g;let k=smoothstep(.08,.96,au);c=mix(c,vec3f(.13,.50,.66),.34)*mix(vec3f(.30,.48,.64),vec3f(1.30),k);c=mix(c,vec3f(.52,.86,.95),smoothstep(.72,.99,au)*.30);c=mix(c,vec3f(.80,.95,1.),smoothstep(.86,1.,au+(d2.g-.5)*.10)*.42);c*=.78+.44*smoothstep(.40,.60,d.g*.5+d2.b*.5);ao*=mix(.50,1.,k);}
    // 上の縁から吹き付けた雪と、縦に流れた霜
    if(sh<.5){let run=textureSampleLevel(tVol,sR,q*vec3f(.060,.008,.060),0.).r;let bl_=textureSampleLevel(tVol,sR,q*vec3f(.021,.007,.021)+.3,0.).g;let rf=textureSampleLevel(tVol,sR,q*vec3f(.19,.024,.19),0.).g;fz=max(fz,smoothstep(.505,.66,run*.22+bl_*.42+rf*.20+d2.b*.16)*(.12+.18*d2.r));}
    let s2=smoothstep(.48,.62,gn.y+(nz1.g-.5)*.20+(d.r-.5)*.26);c=mix(c,vec3f(.55,.82,.93)*mix(.80,1.05,d.r),fz);r=mix(r,.55,fz);n=normalize(n+(d.rgb-.5)*fz*.8);c=mix(c,mix(vec3f(.70,.78,.88),vec3f(.95,.955,.965),sat(.5+(d.g-.5)*1.5+(d2.r-.5)*.9)),s2);n=normalize(n+(d.rgb-.5)*s2*.8+(d2.rgb-.5)*s2*.5);r=mix(r,.8,s2);tr=(1-s2)*(1-.6*fz);id=.875;}
   else if(m==103||m==107){let o=cryst(i.lp,ld,ln_,1.-abs(uv.x),max(.05,D*.0011),ph);n=normalize(e1*dot(o.n,l1)+e2*dot(o.n,l2)+gn*dot(o.n,ln_));c=o.c;r=.05+.08*nz2.g;
    if(m==103){let ro=(1-smoothstep(1.,9.,uv.y+(nz1.r-.5)*9.));let s2=max(smoothstep(.52,.72,gn.y+(nz1.g-.5)*.7),ro*.85);let fz=smoothstep(.56,.72,nz1.g*.6+nz2.r*.4)*.35;c=mix(c,vec3f(.80,.88,.95),fz);c=mix(c,vec3f(.88,.91,.95),s2);r=mix(r,.8,s2);tr=1-s2;
     // 城の中にある心臓の光が、氷を通って根元から染み出す
     let hd=length((i.lp-vec3f(0,36,0))*vec3f(1,.85,1));let g=exp(-max(hd-14.,0.)/17.)*gl;em=g*(.55+1.5*smoothstep(.42,.70,nz1.b*.6+nz2.r*.4)+2.2*o.e)*(1-.6*s2);}
    else{let u=sat(uv.y/15.);let g=gl*(1.6+7.*pow(1-u,1.6)+3.5*o.e+2.*smoothstep(.5,.7,nz2.r));c=vec3f(.5,.16,.04);em=max(g,.06);tr=.2;}}
   else if(m==108){// 面を切った澄んだ氷。向こうの光が折れて見え、稜線が光る
    let e=1.-max(abs(uv.x),abs(uv.y));let o=cryst(i.lp*2.6,ld,ln_,e,max(.05,D*.0011),ph);n=normalize(e1*dot(o.n,l1)+e2*dot(o.n,l2)+gn*dot(o.n,ln_));c=min(o.c*vec3f(1.05,1.15,1.15)+vec3f(.10,.20,.25),vec3f(.95));r=.05;let fz=smoothstep(.60,.76,nz1.g*.6+nz2.r*.4)*.5;c=mix(c,vec3f(.82,.90,.96),fz);r=mix(r,.5,fz);
    if(gl>.01){em=gl*(.5+2.6*pow(1-nv,2.)+3.*o.e+1.6*smoothstep(.45,.72,nz1.b));}}
   else if(m==106){// 鏡の板。面は空を映し、縁は霜の羽と割れた氷
    let ax=abs(i.lp.xy/vec2f(22.5,30.));let ed=1-max(max(ax.x,ax.y),(ax.x+ax.y)*.72);let fc=step(.8,abs(i.ln.z));let an=atan2(i.lp.y,i.lp.x);let ft=textureSampleLevel(tNoise,sR,vec2f(an*1.9,ed*.55+ph),0.);let ft2=textureSampleLevel(tNoise,sR,vec2f(an*7.3,ed*.9+ph),0.);let fe=1-smoothstep(.06,.30,ed+(ft.r-.5)*.42+(ft2.g-.5)*.22);
    let o=icy(i.lp,ld,ln_,5.,max(.05,D*.0011),ph);let hz=textureSampleLevel(tNoise,sR,i.lp.xy*.017+ph,0.);let sk=smoothstep(.60,.72,textureSampleLevel(tNoise,sR,vec2f(i.lp.x*.012+i.lp.y*.03,i.lp.y*.31-i.lp.x*.12)+ph,0.).r);
    // ひび: 傷むほど広がる
    let dm=sat(i.t.z*2.5);let cw=.010+.004*D*.01;let k1=1-smoothstep(cw*.5,cw*1.6,abs(textureSampleLevel(tNoise,sR,i.lp.xy*.021+ph,0.).g-.5));let k2=1-smoothstep(cw*.6,cw*1.8,abs(textureSampleLevel(tNoise,sR,i.lp.xy*.047+ph,0.).b-.5));let ck=max(k1*step(.05,dm),k2*smoothstep(.35,.7,dm))*dm;
    let gr_=(1-smoothstep(.006,.014,abs(ed-.30)))*(1-fe);
    c=mix(vec3f(.60,.80,.92),vec3f(.74,.90,.98),hz.b);me=.92;r=.05+.10*sk+.05*hz.g;let wv=(textureSampleLevel(tNoise,sR,i.lp.xy*.009+ph,0.).rg-.5)*.05;n=normalize(gn+e1*wv.x+e2*wv.y);
    let ic=max(max(fe,1-fc),ck*.9);let ice=mix(o.c*vec3f(.34,.70,.98),vec3f(.80,.92,.99),max(max(smoothstep(.55,1.,fe)*.34*fc,ck),smoothstep(.60,.78,nz1.g*.6+nz2.r*.4)*.5));c=mix(c,ice,ic);me*=1-ic;r=mix(r,.42,ic*fc);tr=ic;c=mix(c,vec3f(.03,.07,.11),gr_*.7);me*=1-gr_*.7;
    // 心臓の橙を映した時: 中央が白く熱く、縁へ赤く落ちる
    if(gl>.01){let q=exp(-dot(ax,ax)*2.6);let sw=.86+.14*sin(ed*34.-F.cam.w*9.);em=gl*(.25+6.5*q*q*sw+2.8*gr_+1.3*ck+.5*fe);c=mix(c,vec3f(.42,.13,.04),gl*.85);me*=1-gl*.75;}}
   else{let o=icy(i.lp,ld,ln_,3.4,max(.05,D*.0011),ph);n=normalize(e1*dot(o.n,l1)+e2*dot(o.n,l2)+gn*dot(o.n,ln_));c=min(o.c*1.15+vec3f(.09,.18,.23),vec3f(.95));r=.06+.10*nz2.g;let rim=smoothstep(.60,.84,nz1.r*.5+nz2.g*.5+(1-nv)*.22);c=mix(c,vec3f(.80,.87,.93),rim*.35);r=mix(r,.5,rim*.6);
    if(gl>.01){em=gl*(.3+3.2*smoothstep(.34,.72,nz1.b*.5+nz2.r*.35+o.e*.4+.10)+1.6*(1-nv));}}}
  if(fl>.01){id=1.;let lu=dot(c,vec3f(.3,.6,.1));let k=sat(fl);let e_=pow(1-abs(dot(rd,n)),1.5);c=mix(c,mix(vec3f(lu),vec3f(1.),.35)*vec3f(1.,.90,.76)*(.5+1.1*lu+.5*e_),k*.85);em=max(em,k*(.55+1.5*e_));}}
 else `;
export const props=(c,rep)=>rep(c,'if(m==0){ // コンクリート',CODE+'if(m==0){ // コンクリート')+FN;
