// 地下の材質。形の側で番号を付け、PROPS の分岐へ足す。uv は実寸(m)
// 32結晶 33機械 34熱い光 35坑木 36岩(つらら石・転石) 37落ちる水 38つる・根 39綱 120電球 121投光器 122さびた鋼 123小さな水晶 124鉱脈 125板 126灯る窓 127赤い回転灯
const fns=/*wgsl*/`
fn uRock(p:vec3f,n0:vec3f,i:VO)->Q2{var q:Q2;let m=gm(p);let z=gz(m);let kz=i32(z+.5);let nm=nz(vec2f(p.x+p.z*.6,p.y*1.7)*.009);let t=triS(0,p,n0,.055);let t2=triS(0,p+7.,n0,.013);let gr=pow(mix(lum(t.rgb),lum(t2.rgb),.45)*2.7,1.15);
 q.c=strata(p,z,.0,nm.g-.5)*gr;q.r=.86;q.ao=mix(.40,1.,sat(t.w*1.8));q.n=bump(n0,p,t.w*.30+t2.w*.45);
 let fl=RF[kz];let u=p.x-p.z;let k=fl*smoothstep(.40,.60,nz(vec2f(u*.05,p.y*.004)).b);let dr=nz(vec2f(u*.4,p.y*.02)).r;q.c=mix(q.c,mix(vec3f(.52,.45,.34),vec3f(.80,.77,.69),dr)*(.55+.5*t.w),k*.85);let w=RW[kz]*smoothstep(.45,.62,nz(vec2f(u*.09,p.y*.007)).g);q.c*=mix(1.,.45,w);q.r=mix(q.r,.20,max(w,k*.7));
 let hw=p.y-wlv(m);let wet=step(-30.,hw)*(1-smoothstep(.4,3.,hw));q.c*=mix(1.,.45,wet);q.r=mix(q.r,.2,wet);
 {let qk=chunk(q.c,q.n,n0,p,length(p-F.cam.xyz),RJ[kz]);q.c=qk.c;q.n=qk.n;q.ao*=qk.ao;}
 let mo=RM[kz]*smoothstep(.2,.8,n0.y+(nm.b-.5)*1.4);q.c=mix(q.c,vec3f(.12,.13,.040)*(.5+dr),mo*.85);q.me=0.;q.em=0.;q.tr=0.;return q;}
fn uWood(uv:vec2f,p:vec3f,n0:vec3f)->Q2{var q:Q2;let b=nz(vec2f(uv.x*.9,uv.y*.045)+floor(uv.x/.34)*.37);let b2=nz(vec2f(uv.x*3.1,uv.y*.16));let a=nz(p.xz*.05+p.y*.03);let gr=smoothstep(.36,.64,b.r*.6+b2.g*.4);q.c=mix(vec3f(.115,.080,.052),vec3f(.34,.255,.165),gr)*(.62+.7*a.g);q.c=mix(q.c,vec3f(.30,.29,.27)*gr*1.2,smoothstep(.46,.66,a.r)*.55);let ck=1-smoothstep(.010,.05,abs(b2.r-.5));q.c*=1-.55*ck*step(.5,b.b);q.r=.84;q.me=0.;q.ao=mix(.6,1.,gr);q.n=bump(n0,p,gr*.012-ck*.012);q.em=0.;q.tr=0.;return q;}
fn uRust(uv:vec2f,p:vec3f,n0:vec3f,col:vec3f,k:f32)->Q2{var q:Q2;let a=nz(uv*.11+p.xz*.013);let b=nz(uv*.43);let c=nz(uv*1.7);let s=nz(vec2f((p.x+p.z)*.41,p.y*.028));let e=smoothstep(.62-.30*k,.74-.30*k,a.r*.45+b.g*.35+s.r*.25);q.c=mix(col*(.72+.55*b.g),mix(vec3f(.10,.048,.026),vec3f(.29,.135,.058),c.r)*(.7+.6*b.b),e);q.c=mix(q.c,vec3f(.055,.045,.040),smoothstep(.55,.70,s.g)*.6*step(abs(n0.y),.7));q.c=mix(q.c,vec3f(.23,.20,.17)*(.6+.7*c.g),smoothstep(.5,.95,n0.y)*.6);q.me=mix(.35,.10,e);q.r=mix(.40,.84,e);q.n=bump(n0,p,e*(.010+c.r*.012));q.ao=1.;q.em=0.;q.tr=0.;return q;}
`;
const sel=/*wgsl*/` else if(m==32){ // 結晶 t=(明るさ, 乱数, 共鳴, 0)。眠っていても芯がかすかに光り、中のひびと面の写り込みが見える
  let V=normalize(F.cam.xyz-i.w);let nv=abs(dot(n,V));let h=sat(uv.y);let k=i.t.x;let fx_=fract(uv.x);let fid=h21(vec2f(floor(uv.x),i.t.y*31.));let R=refract(-V,n,.66);let W=i.w*.021+i.t.y*7.;
  // 奥行き: 屈折した先を3段読み、澄んだ中に曇りの幕と細い芯が見える
  let g0=textureSampleLevel(tVol,sR,W,0.);let g1_=textureSampleLevel(tVol,sR,W+R*.05,0.);let g2_=textureSampleLevel(tVol,sR,W*1.7+R*.12+.3,0.);let veil=smoothstep(.50,.62,g1_.g*.6+g2_.r*.4);let plane=1-smoothstep(.0,.018,abs(g2_.b-.5));
  let edge=1-smoothstep(.0,.055,min(fx_,1-fx_));let band=.5+.5*sin(h*46.+fid*20.);
  let clear=smoothstep(.02,.38,h+(g0.r-.5)*.3);c=mix(vec3f(.150,.145,.140),mix(vec3f(.235,.235,.240),vec3f(.70,.70,.68),h*.62+.38*fid),clear);c=mix(c,vec3f(.90,.82,.66),(veil*.34+plane*.08)*clear);c*=.78+.40*fid;c=mix(c,vec3f(1.,.93,.78),edge*.80*clear);
  let gold=mix(vec3f(1.,.55,.13),vec3f(1.,.86,.55),sat(veil*.5+h*.4+edge*.4));c=mix(c,gold,sat(k*.85));r=mix(.55,.07+.05*band*.3,clear);n=normalize(n+(g0.rgb-.5)*.10*(1-clear*.6));tr=.8*clear;
  let core=pow(nv,1.6);em=k*(.55+2.6*veil*core+1.8*plane+1.6*edge+2.4*pow(1-nv,3.)+1.3*core*h)*(.30+.90*clear)+i.t.z*20.*(.4+.6*veil+.5*edge)+(1-sat(k*4.))*clear*(.30*pow(1-nv,3.)+.12*core*h+.34*edge*h);ao=mix(.40,1.,clear);if(k<.20&&i.t.z<.02){ // 灯る前: 煙った水晶。光を中に通すので、岩のように照らさず、面の向き・中の曇り・縁の明るさで厚みを見せる
   let lm=.5+.5*dot(n,vec3f(.46,.74,-.49));let deep=1-smoothstep(.40,.62,g2_.g*.55+g1_.r*.45);let zl=mix(.42,1.,sat(F.zone.x*.8+F.zone.y+F.zone.w));
   c=mix(vec3f(.36,.40,.47),vec3f(.84,.84,.82),sat(.18+.62*fid*lm+.35*veil-.42*deep*core));c=mix(c,vec3f(1.,.92,.74),edge*.55+.25*plane*core);
   em=max(.056,zl*(.045+.80*(.08+.72*lm*lm*(.55+.45*fid)+.26*veil*core+.55*edge+.40*pow(1-nv,3.)+.30*plane*core)*(.30+.70*h)*(1-.45*deep*core)));
   if(clear<.35+ign(i.p.xy)*.4){em=0.;c=vec3f(.20,.19,.18);}}else{em=max(em,.06);}id=0.;}
 else if(m==33){ // 機械: 擦れた装甲・板の継ぎ目・縁の地金・油の垂れ
  let q=uv*1.0;let l=max(line_(q.x*1.35,.018),line_(q.y*1.1,.018));let b=nz(q*.55+i.t.y);let b2=nz(q*2.3);let pid=h21(floor(vec2f(q.x*1.35+.5,q.y*1.1+.5)));let e=smoothstep(.62,.70,b.r*.35+b2.g*.65);c=mix(vec3f(.125,.098,.070),vec3f(.225,.172,.115),pid)*(.75+.5*b.g);c=mix(c,vec3f(.36,.34,.31),e*.55);c=mix(c,vec3f(.05,.042,.036),smoothstep(.52,.68,b.b)*.6);c*=1-l*.65;r=mix(.46,.26,e)+.12*b2.r;me=mix(.30,.75,e);n=bump(n,i.w,-l*.03-e*.006);let f_=sat(i.t.x);if(i.t.z>.5){/* 羽: 煤けた薄い膜。光を背にすると琥珀に透ける */let g_=nz(q*vec2f(.17,.05)+i.t.y);let vn=1-smoothstep(.0,.10,abs(fract(q.x*.9+q.y*.35+g_.b*1.4)-.5));c=mix(vec3f(.075,.052,.036),vec3f(.24,.145,.075),smoothstep(.25,.75,g_.r));c=mix(c,vec3f(.040,.032,.026),vn*.7);me=0.;r=.42;tr=.85;}else if(i.t.w>.5){/* 土竜: 掘って磨かれた冷たい鋼。茶色の柱から浮いて見える */c=mix(vec3f(.115,.130,.150),vec3f(.215,.235,.262),pid)*(.72+.5*b.g);c=mix(c,vec3f(.48,.49,.50),e*.62);c=mix(c,vec3f(.085,.055,.036),smoothstep(.54,.70,b.b)*.75);c*=1-l*.6;me=mix(.40,.80,e);r=mix(.42,.24,e);}c=mix(c,vec3f(1.,.78,.52),f_*.45);em=f_*1.6*pow(1-abs(dot(n,normalize(F.cam.xyz-i.w))),2.);id=.6;}
 else if(m==-55||m==-56||m==-57||m==-58){ // 土竜: −55=鋳た鋼の甲 −56=軌道の鋼 −57=蛇腹のゴム −58=岩を噛む超硬の刃。uv=(隅の明るさ, 角の擦れ)
  let lp=i.lp;let ln=normalize(i.ln);let k1=triS(0,lp+i.t.y*31.,ln,.13);let k2=triS(0,lp*vec3f(1.,1.,.35)+5.,ln,.62);let g=nz(vec2f(lp.x+lp.y,lp.z)*.045+i.t.y);let ed=smoothstep(.10,.50,uv.y+(k2.w-.5)*.16);let f_=sat(i.t.x);
  if(m==-57){c=vec3f(.030,.029,.030)*(.6+.8*k1.w);c=mix(c,vec3f(.17,.13,.095),smoothstep(.45,.75,g.g)*.55);r=.72;me=0.;}
  else if(m==-58){let wn=smoothstep(.30,.75,k2.w);c=mix(vec3f(.34,.35,.37),vec3f(.68,.68,.67),wn);c=mix(c,vec3f(.30,.13,.05),smoothstep(.55,.78,g.r)*.35);r=mix(.34,.16,wn);me=.92;}
  else{var base=select(vec3f(.115,.128,.145),vec3f(.150,.140,.128),m==-56);if(i.t.w<.5&&m==-55){base=vec3f(.345,.325,.285);/* 敵: 日の当たらない洞窟の虫の、色の抜けた殻。暗い岩から浮いて見える */}c=mix(base*.62,base*1.65,k1.w*.6+g.b*.5);let scr=smoothstep(.60,.72,k2.w)*smoothstep(.38,.62,g.r);c=mix(c,vec3f(.42,.43,.44),scr*.65);let rs=smoothstep(.50,.72,g.g+(1-uv.x)*.30);c=mix(c,vec3f(.205,.085,.032)*(.6+k2.w),rs*.62);let dust=smoothstep(.35,.95,normalize(i.n).y+(g.r-.5)*.9);c=mix(c,vec3f(.27,.215,.155)*(.7+.5*k1.w),dust*.45*sat(uv.x*1.3));c=mix(c,vec3f(.66,.66,.65),ed*.80);r=mix(mix(.50,.80,max(rs,dust*.6)),.22,max(ed,scr*.7));me=mix(.62,.12,max(rs,dust*.7));me=mix(me,.92,ed);}
  c*=.42+.66*uv.x;ao=mix(.14,1.,sat(uv.x*1.12-.02));n=bump(n,i.w,(k2.w*.05+k1.w*.05)*(1-ed));c=mix(c,vec3f(1.,.78,.52),f_*.40);em=f_*1.5*pow(1-abs(dot(n,normalize(F.cam.xyz-i.w))),2.);id=.6;}
 else if(m==-54){ // 岩の塊(壁と同じ岩)。uv=(隅の明るさ, 角の擦れ)
  let q=uRock(i.w,n,i);let ed=smoothstep(.10,.60,uv.y);c=q.c*(1+.55*ed);n=q.n;r=q.r;ao=q.ao*mix(.22,1.,sat(uv.x*1.1));id=0.;}
 else if(m==-51){ // 彫った石: 積んだ石の目・雨だれの黒ずみ・苔・欠けた角の明るい地肌
  let lp=i.lp;let ln=normalize(i.ln);let k1=triS(0,lp+i.t.y*31.,ln,.085);let k2=triS(0,lp,ln,.31);let g=nz(vec2f(lp.x+lp.z,lp.y)*.031+i.t.y);let kz=i32(gz(gm(i.w))+.5);let h=k1.w*.65+k2.w*.35;c=mix(vec3f(.235,.225,.205),vec3f(.60,.565,.49),h*.75+.35*g.g)*(.62+.62*uv.x);
  let dr=nz(vec2f((lp.x*1.3-lp.z)*.10,lp.y*.013)).g;c*=mix(1.,.42,smoothstep(.50,.68,dr)*(1-smoothstep(.3,.8,n.y))*.85);let ed=smoothstep(.10,.55,uv.y);c=mix(c,vec3f(.74,.70,.61)*(.75+.4*k2.w),ed*.60);
  let mo=(.22+.6*RM[kz])*smoothstep(.25,.85,n.y+(g.r-.5)*1.1);c=mix(c,vec3f(.105,.120,.048)*(.6+k2.w),mo);let hw=i.w.y-wlv(gm(i.w));let wet=step(-40.,hw)*(1-smoothstep(.6,5.+g.b*3.,hw));c*=mix(1.,.42,wet);r=mix(.88-.1*h,.22,wet);ao=mix(.20,1.,sat(uv.x*1.15-.05));n=bump(n,i.w,k1.w*.20+k2.w*.09);id=0.;}
 else if(m==-50){ // 骨: 飴色に古び、細かい穴と縦の割れ目がある
  let lp=i.lp;let ln=normalize(i.ln);let k1=triS(0,lp+i.t.y*31.,ln,.10);let k2=triS(0,lp+7.,ln,.38);let g=nz(vec2f(lp.x+lp.z*.7,lp.y)*.024+i.t.y);let po=smoothstep(.56,.70,k2.w)*.5;c=mix(vec3f(.30,.235,.155),vec3f(.80,.715,.56),sat(k1.w*.55+.45*g.r+.15))*(.55+.62*uv.x);c=mix(c,vec3f(.14,.105,.070),smoothstep(.56,.72,g.g)*.55);c*=1-po*.4;c=mix(c,vec3f(.92,.86,.73),smoothstep(.12,.6,uv.y)*.55);ao=mix(.16,1.,sat(uv.x*1.15-.04));n=bump(n,i.w,k1.w*.16+k2.w*.10);r=.58;tr=.12;id=0.;}
 else if(m==-52||m==-53){ // 光る茸: 傘は濡れた深い藍で、放射の筋といぼがある。裏のひだと縁は青く光り、呼吸のようにゆっくり明るさが変わる。裏か表かは画素ごとの向きで分ける
  let V=normalize(F.cam.xyz-i.w);let nv=abs(dot(n,V));let ny=normalize(i.ln).y;let g=nz(i.lp.xz*.09+i.t.y);let br=.70+.30*sin(F.cam.w*.9+i.t.y*17.);let an=atan2(i.lp.z,i.lp.x);let rb=.5+.5*sin(an*34.);let up=smoothstep(.03,.34,ny)*step(6.,i.lp.y);
  if(ny<-.06&&i.lp.y>4.5){let q_=sat(uv.x*1.1);c=mix(vec3f(.08,.26,.78),vec3f(.44,.80,1.),q_*q_);em=(.10+.60*q_*q_+.28*uv.y)*br*(.7+.6*g.r);}
  else{let st=mix(vec3f(.075,.092,.120),vec3f(.165,.195,.240),nz(vec2f(an*2.,i.lp.y*.05)).r);c=mix(st*(.55+.45*smoothstep(0.,12.,i.lp.y)),mix(vec3f(.016,.034,.080),vec3f(.050,.100,.190),g.g*.6+rb*.4),up);c=mix(c,vec3f(.26,.36,.48),smoothstep(.45,.85,uv.y)*.40*up);c=mix(c,vec3f(.16,.30,.50),pow(1-nv,4.)*.35);c*=.55+.6*uv.x;ao=mix(.3,1.,uv.x);r=mix(.5,.22,up);tr=.6;
   let gl_=pow(1-smoothstep(.06,.60,ny),1.6)*up*(.6+.4*rb);em=.20*gl_*br;c=mix(c,vec3f(.13,.40,.95),gl_*.45);}
  id=0.;}
 else if(m==34){let k=i.t.y;c=vec3f(1.,.34,.07);em=.10+30.*k;r=.5;id=0.;}
 else if(m==35||m==125){let q=uWood(uv,i.w,n);c=q.c;n=q.n;r=q.r;ao=q.ao;if(m==35&&i.t.w<.5&&i.t.x<.999){let f_=sat(i.t.x);c=mix(c,vec3f(1.,.8,.5),f_*.5);em=f_*1.2;}id=0.;}
 else if(m==36){let q=uRock(i.w,n,i);c=q.c;n=q.n;r=q.r;ao=q.ao*mix(.55,1.,sat(uv.x));id=0.;}
 else if(m==37){ // 落ちる水: 束ごとに速さの違う筋。uv=(横, 落ちた距離) t.x=幅
  let x=(fract(uv.x)-.5)*2.;let st=floor(uv.x)*.37;let sp=uv.y*.0042-F.cam.w*.17;let a=textureSample(tNoise,sR,vec2f(x*.16+st,sp));let b=textureSample(tNoise,sR,vec2f(x*.62+st+a.b*.05,sp*2.1));let e=textureSample(tNoise,sR,vec2f(x*1.9+st,sp*3.7));let d=a.r*.45+b.g*.40+e.b*.22;let cv_=smoothstep(.44,.60,d)*(1-smoothstep(.50,1.,abs(x)+(b.r-.5)*.8));if(cv_<ign(i.p.xy)*.9+.05){discard;}c=mix(vec3f(.20,.27,.31),vec3f(.62,.70,.74),smoothstep(.50,.68,d));r=.30;tr=.75;n=normalize(n+vec3f(b.r-.5,.0,e.b-.5)*1.6);id=0.;}
 else if(m==38&&zAt(i.w)>1.6&&zAt(i.w)<2.42){ // 虫の糸: 細い糸に、青白く光る粒が並ぶ。遠くでも消えない太さを保つ
  let D=length(i.w-F.cam.xyz);let sp=.55;let b=(fract(uv.y/sp+h21(floor(i.w.xz*.7))*5.)-.5)*sp;let R=max(.055,D*.00085);let bead=1-smoothstep(R*.6,R,length(vec2f(uv.x,b)));if(bead<.05&&abs(uv.x)>max(.012,D*.00028)){discard;}c=mix(vec3f(.30,.42,.52),vec3f(.72,.88,1.),bead);em=mix(.35,15.*min(1.,.075/R+.15),bead);r=.4;id=0.;}
 else if(m==38){let a=nz(uv*vec2f(1.6,.25)+i.w.xz*.05);let sh=step(.44,a.g+.16*sin(uv.y*3.));if(abs(uv.x)>.18&&sh<.5){discard;}c=mix(vec3f(.050,.055,.022),vec3f(.17,.155,.058),a.r)*(.6+.8*a.b);c=mix(c,vec3f(.16,.115,.07),step(abs(uv.x),.10));r=.85;tr=.75;id=0.;}
 else if(m==39){let tw=pl((uv.y*3.+uv.x*1.5),.6);c=mix(vec3f(.055,.048,.042),vec3f(.18,.155,.12),tw);r=.8;id=0.;}
 else if(m==120){let fl=F.zone.w;c=vec3f(1.,.72,.38);em=(3.+15.*fl)*(.92+.08*sin(F.cam.w*17.+i.w.x));id=0.;}
 else if(m==121){c=vec3f(1.,.90,.74);em=34.;id=0.;}
 else if(m==122){let q=uRust(uv,i.w,n,vec3f(.20,.215,.21),.55);c=q.c;n=q.n;r=q.r;me=q.me;}
 else if(m==123){ // 岩に生えた小さな水晶: 奥は暗く澄み、面の縁と先端が光を拾う
  let V=normalize(F.cam.xyz-i.w);let nv=abs(dot(n,V));let ux=floor(uv.x*.5)/60.;let fx_=fract(uv.x);let h=sat(uv.y);let kz=i32(gz(gm(i.w))+.5);let cl=kz>=6;let hn=smoothstep(.90,.93,ux);let Rf=refract(-V,n,.66);let D=length(F.cam.xyz-i.w);
  let g0=textureSample(tVol,sR,i.w*.13+Rf*.2);let W=i.w*.021;let g1_=textureSampleLevel(tVol,sR,W+Rf*.06,0.);let g2_=textureSampleLevel(tVol,sR,W*2.3+Rf*.16+.4,0.);let ck=1-smoothstep(.0,.020,abs(g2_.b-.5));let gv=nz(vec2f(fx_*2.6+ux*17.,h*.7)).r;
  let deep=select(vec3f(.20,.185,.16),mix(vec3f(.040,.075,.105),vec3f(.17,.105,.045),hn),cl);let top=select(vec3f(.56,.53,.47),mix(mix(vec3f(.30,.42,.50),vec3f(.62,.70,.74),ux*1.2),vec3f(.74,.52,.27),hn),cl); // 縁・中のひび・曇り・縦の筋
  c=mix(deep,top,smoothstep(.10,1.,h)*(.45+.75*g0.r))*(.70+.6*gv);let ew=.035+min(.16,D*.0007);let edge=(1-smoothstep(.0,ew,min(fx_,1-fx_)))*(.055/(.02+ew));
  c=mix(c,vec3f(.90,.94,.96)*select(1.,.9,cl),sat(edge*.62*smoothstep(.10,.6,h)+smoothstep(.50,.64,g1_.g)*.20*h+ck*.42*h+pow(1-nv,3.)*.40));c=mix(c,vec3f(.17,.15,.13),1-smoothstep(.0,.16,h));
  r=mix(.55,.07+.14*gv,smoothstep(.05,.3,h));n=normalize(n+(g0.rgb-.5)*.06);tr=.9*smoothstep(.1,.5,h);ao=mix(.22,1.,smoothstep(.0,.45,h));id=0.;}
 else if(m==-59){ // 晶洞の巨大な柱: 外の光を芯に通す、乳白の水晶。面ごとに明暗が分かれ、縁が白く光る
  let V=normalize(F.cam.xyz-i.w);let nv=abs(dot(n,V));let fx_=fract(uv.x);let fid=fract(dot(n,vec3f(3.13,1.71,2.37)));let h=sat(uv.y);let W=i.w*.013;let R_=refract(-V,n,.66);let g1_=textureSampleLevel(tVol,sR,W+R_*.10,0.);let g2_=textureSampleLevel(tVol,sR,W*2.7+R_*.2+.3,0.);let D=length(F.cam.xyz-i.w);let ew=.05+min(.12,D*.0004);let edge=1-smoothstep(.0,ew,min(fx_,1-fx_));let st=nz(vec2f(fx_*1.7+fid*3.,h*9.)).g;
  let veil=smoothstep(.46,.64,g1_.g*.65+g2_.r*.35);c=mix(vec3f(.26,.44,.62),vec3f(.70,.84,.94),veil*.45+.55*fid)*(.72+.5*st);c=mix(c,vec3f(.95,.98,1.),edge*.70);let core=pow(nv,1.6);let lm=.5+.5*dot(n,vec3f(.46,.74,-.49));em=.075+1.35*(.12+.80*lm*lm+.22*veil*core+.50*edge+.35*pow(1-nv,3.))*(.50+.50*h)*(.75+.25*fid);r=.2;ao=1.;id=0.;}
 else if(m==124){ // 鉱脈 t=(明るさ, 走る光, 先の結晶が割れて無い=1, 0)。眠っている間も、次の結晶へ向かって淡い光が流れる
  let a=textureSample(tVol,sR,i.w*.17);let e=1-abs(uv.y);let pu=exp(-pow((fract(uv.x/70.-F.cam.w*.42)-.5)*9.,2.));let k=i.t.x;let ed=smoothstep(.0,.55,e+(a.g-.5)*.9);if(ed<.25){discard;}c=mix(vec3f(1.,.55,.16),vec3f(1.,.84,.50),ed*.6+.4*k);em=(1-i.t.z)*((.16+.85*pu)*(.35+a.r)+k*(1.6+3.*a.r+3.5*pu))*ed+i.t.y*18.*ed;r=.3;if(em<.06){c=vec3f(.20,.15,.09);em=0.;}id=0.;}
 else if(m==126){let w=abs(fract(uv/vec2f(1.6,1.9))-.5);let fr=step(.42,max(w.x,w.y));let k=h21(floor(uv/vec2f(1.6,1.9))+floor(i.w.xz*.1));c=mix(vec3f(1.,.70,.36),vec3f(.10,.09,.08),fr);em=(1-fr)*(1.2+4.5*k)*F.zone.w;r=.4;}
 else if(m==127){c=vec3f(1.,.10,.03);let a=fract(F.cam.w*.9+i.w.x*.013);em=2.+26.*pow(1-abs(a*2.-1.),6.);id=0.;}`;
export const MATS={fns,sel};
