// 艦内の光と材質。日光は本物の窓の穴からだけ入れ、残りは灯具(点光源)と弱い照り返しで見せる
const SKY=/*wgsl*/`@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);
 let nb=textureSampleLevel(tV,s,d*.42+.3,0.);let nb2=textureSampleLevel(tV,s,d*1.1+.7,0.);let bd=exp(-pow(dot(d,normalize(vec3f(.22,.86,-.31)))/.26,2.));
 var c=vec3f(.0020,.0042,.0100)+vec3f(.0030,.0070,.0170)*smoothstep(.40,.72,nb.g*.7+nb2.r*.32)+vec3f(.012,.013,.017)*bd*smoothstep(.38,.74,nb.r*.7+nb2.g*.34)*(.35+.9*nb2.b);
 // 大きな惑星。窓の外に縁が横切る
 let E=normalize(vec3f(.60,-.505,.62));let R=.50;let a=acos(clamp(dot(d,E),-1.,1.));let at=exp(-max(a-R,0.)*120.)*step(R,a);let sd=normalize(U[0].xyz);
 if(a<R*1.25){let x=min(a/R,1.);let z=sqrt(max(0.,1-x*x));let t=normalize(d-E*dot(d,E));let n=normalize(t*x-E*z);let L=sat(dot(n,sd)*1.15+.10);let y=n.y*5.+(textureSampleLevel(tV,s,n*.6,0.).r-.5)*1.7;let w=textureSampleLevel(tN,s,vec2f(y*.11,n.x*.05+n.z*.04),1.).r;let w2=textureSampleLevel(tN,s,vec2f(y*.45,n.x*.16),1.).g;
  let Ld=sat(dot(n,sd)*1.6+.16);
  if(a<R){let st=smoothstep(.40,.60,w*.72+w2*.30);c=mix(vec3f(.020,.060,.125),vec3f(.74,.76,.78),st)*(Ld*Ld*1.75+.004);let term=smoothstep(.0,.10,Ld)*(1-smoothstep(.10,.34,Ld));c+=vec3f(.34,.13,.045)*term*(.25+st);
   c=mix(c,vec3f(.34,.55,.92)*Ld*1.4,pow(1-z,2.4)*.72);let gc=floor(n*150.);let hc=fract(sin(dot(gc,vec3f(12.9898,78.233,37.719)))*43758.5453);c+=vec3f(1.,.62,.28)*step(.90,hc)*smoothstep(.50,.66,w2)*(1-smoothstep(.0,.06,Ld))*.35;}
  else{c+=(vec3f(.26,.50,.90)*at*1.4+vec3f(.75,.88,1.)*exp(-(a-R)*620.)*1.6)*Ld;}}
 textureStore(o,i.xy,f,vec4f(c,1));}`;
// 星。空の絵に焼くと四角い点になるので、画面の1画素ごとに丸い点として描く。明るい星は少なく、暗い星は多い
const STARS=/*wgsl*/`fn faceUV(d:vec3f)->vec3f{let a=abs(d);if(a.x>=a.y&&a.x>=a.z){return vec3f(d.zy/a.x,select(0.,1.,d.x>0.));}if(a.y>=a.z){return vec3f(d.xz/a.y,select(2.,3.,d.y>0.));}return vec3f(d.xy/a.z,select(4.,5.,d.z>0.));}
fn stars(d:vec3f)->vec3f{let q=faceUV(d);let bd=exp(-pow(dot(d,normalize(vec3f(.22,.86,-.31)))/.26,2.));var c=vec3f(0.);for(var k=0;k<3;k++){let N_=array<f32,3>(24.,62.,150.)[k];let u=q.xy*N_;let g=floor(u);let r=h33(vec3f(g,q.z*7.+f32(k)*31.));let r2=h33(vec3f(g.yx,q.z*3.+f32(k)*17.+5.));if(r2.x>array<f32,3>(.42,.40,.34)[k]*(.7+bd)){continue;}let e=(fract(u)-.2-.6*r.xy)/N_;let m=pow(r.z,array<f32,3>(5.,4.,3.)[k]);let sg=.00058+.00046*m*select(0.,1.,k==0);c+=mix(vec3f(1.,.82,.66),vec3f(.74,.85,1.),r2.y)*exp(-dot(e,e)/(sg*sg))*array<f32,3>(2.6,1.,.45)[k]*(.12+m);}return c;}
`;
// 材質。uvは実寸m、i.t=(明るさ, 乱数, 種類ごとの値, 光)
const MAT=/*wgsl*/`
fn edgeW(uv:vec2f,p:vec3f)->f32{let a=nz(uv*.31+p.xz*.05);let b=nz(uv*1.7);return smoothstep(.57,.66,a.r*.55+b.g*.45);}
fn shipM(m:i32,i:VO,n0:vec3f)->Q2{var q:Q2;q.n=n0;q.r=.5;q.ao=1.;q.c=vec3f(.4);let uv=i.uv;let W=i.w;let tm=F.cam.w;let k=max(i.t.x,0.);let wp=W*.05;let fw=fwidth(uv.x)+fwidth(uv.y);let nf=1-smoothstep(.10,.55,fw);
 switch m{
 case 120:{ // 塗装した内張り。割り付け・留め具・擦れ・下へ流れる汚れ
  let b=nz(wp.xz*.7+uv*.045);let b2=nz(uv*.33);let G=vec2f(uv.x/8.,uv.y/5.2);let Gi=floor(G);let hh=h21(Gi+vec2f(7.,3.));let hv=h21(Gi.yx+vec2f(1.,9.));let sp=vec2f(select(1.,select(2.,3.,hh>.72),hh>.34),select(1.,select(2.,4.,hv>.80),hv>.40));let g=fract(G)*sp+Gi*4.;let id=h21(floor(g)*1.31+Gi);let fr=fract(g)-.5;let px=fwidth(uv)+vec2f(1e-4);let em_=vec2f(.5-abs(fr.x),.5-abs(fr.y))*vec2f(8.,5.2)/sp;let sd_=min(em_.x,em_.y);let l=(1-smoothstep(.030,.030+max(px.x,px.y)*1.3,sd_))*sat(.10/max(px.x,px.y));let bv=(1-smoothstep(.05,.20,sd_))*nf;let bt=length(vec2f(em_.x-.24,em_.y-.24));let bo=(1-smoothstep(.045,.045+fwidth(uv.x)*1.5,bt))*nf;let st=nz(vec2f((W.x+W.z)*.17,W.y*.012));let sm=smoothstep(.50,.70,st.g*.6+b.b*.4)*step(abs(n0.y),.8);
  let zn=step(.62,h21(floor(vec2f((W.x+W.z)*.012,uv.y*.09+W.y*.0))+3.));q.c=mix(vec3f(.215,.225,.232),vec3f(.300,.302,.300),id*.28+b.r*.55)*(.84+.30*b2.g);q.c=mix(q.c,q.c*vec3f(.50,.53,.57),zn*.55);q.c=mix(q.c,vec3f(.115,.105,.094),sm*.55);let e=edgeW(uv,W)*smoothstep(.30,.50,max(abs(fr.x),abs(fr.y)));q.c=mix(q.c,vec3f(.42,.41,.39),e*.55);q.c*=1-.70*l;q.c*=1+.22*bv*(1-l);q.c*=1-.35*bo;{let gr=nz(uv*vec2f(.9,.06)+id);q.c*=.90+.22*gr.r;}q.c=mix(q.c,vec3f(.155,.120,.090),smoothstep(.60,.74,b.g*.6+st.r*.42)*.30);q.r=mix(.30+.34*b2.r+.10*id,.62,sm);q.me=.10+.5*e;q.n=bump(n0,W,(-l*.030+bo*.020+b2.r*.004));}
 case 121:{ // 構造の濃い鋼。角だけ地金が出る
  let b=nz(uv*.23+wp.xz);let e=edgeW(uv,W);q.c=vec3f(.052,.055,.060)*(.66+.8*b.g);q.c=mix(q.c,vec3f(.30,.29,.28),e*.42);q.me=.55+.25*e;q.r=.40+.24*b.r;let l=line_(uv.x/2.,.010);q.c*=1-.4*l;q.n=bump(n0,W,-l*.018+b.g*.004);}
 case 122:{ // 甲板。踏み跡で光る帯、細かい滑り止め、板の継ぎ目、誘導線
  let b=nz(wp.xz*1.1);let b2=nz(uv*.21);let g=uv/vec2f(4.,3.35);let id=h21(floor(g)*1.7);let l=max(line_(g.x,.006),line_(g.y,.007));let dm=vec2f(uv.x+uv.y,uv.x-uv.y)*2.2;let tr=(1-smoothstep(.10,.18,abs(fract(dm.x)-.5)))*step(.35,fract(dm.y*.5))*(1-smoothstep(.02,.09,fw));
  let wear=smoothstep(.40,.66,b.r*.6+b2.g*.45);q.c=mix(vec3f(.060,.063,.067),vec3f(.118,.117,.112),id*.5+b2.r*.6);q.c=mix(q.c,vec3f(.036,.035,.034),smoothstep(.54,.70,b.b)*.7);q.c*=1-.55*l;
  let ln=(1-smoothstep(.16,.22,abs(abs(uv.y)-19.)))*pl(uv.x/8.,.62);let wr=smoothstep(.44,.60,b2.b*.5+b.g*.5);q.c=mix(q.c,vec3f(.50,.49,.46),ln*mix(.75,.12,wr));q.r=mix(.40,.115,wear*(1-ln*.6))+.05*tr;q.me=.35+.3*wear;q.n=bump(n0,W,-l*.02+tr*.006*nf);}
 case 123,127:{ // 灯具の面。123=暖かい白 127=冷たい白。端は暗い
  let cw=select(sat(i.t.z),1.,m==127);let e=pl(uv.x/2.,.93);q.c=mix(vec3f(1.,.70,.40),vec3f(.62,.82,1.),cw);q.em=mix(13.,10.,cw)*e*k;q.r=.3;}
 case 124:{ // 割れる物の縞(黄と黒)。遠くからでも読めるよう少しだけ光る
  let z=chev((uv.x+uv.y)*.30);let e=edgeW(uv,W);q.c=mix(vec3f(.030,.030,.030),vec3f(1.,.43,.0),z);q.c=mix(q.c,vec3f(.24,.20,.15),e*.45*(1-z));q.r=.42;q.em=z*(.42+i.t.z*1.1);}
 case 125:{ // 閉まる隔壁の縁(赤)。i.t.z=動いている時の明るさ
  let z=pl(uv.x/3.,.80);q.c=vec3f(1.,.012,.006);q.em=(.16+.62*i.t.z*(.62+.38*sin(tm*17.)))*z;q.r=.4;}
 case 126:{ // 非常隔壁の分厚い板。横の梁と打痕
  let b=nz(uv*.10);let b2=nz(uv*.6);let g=vec2f(uv.x/9.,uv.y/6.);let l=max(line_(g.x,.010),line_(g.y,.014));let e=edgeW(uv,W);q.c=mix(vec3f(.085,.088,.092),vec3f(.150,.148,.142),b.r)*(.75+.5*b2.g);q.c=mix(q.c,vec3f(.33,.32,.30),e*.5);q.c*=1-.55*l;q.me=.55;q.r=.36+.25*b2.r;q.n=bump(n0,W,-l*.05+b2.g*.006);}
 case 9:{ // 窓の外の外板と僚艦。影の計算が届かないので、日向・惑星の照り返し・日かげをここで付ける
  let b=nz(i.lp.xz*.013+i.t.y);let b2=nz(uv*.21+i.t.y);let G=vec2f(uv.x/17.+floor(uv.y/8.)*.37,uv.y/8.);let g=fract(G);let id=h21(floor(G)*1.7+3.);let id2=h21(floor(G*vec2f(3.,2.))+11.);let l=max(line_(G.x,.016),line_(G.y,.026));let l2=max(line_(G.x*3.,.02),line_(G.y*2.,.03))*step(.45,id);
  let v=normalize(F.cam.xyz-W);let nn=normalize(n0+vec3f(b2.r-.5,b2.g-.5,b2.b-.5)*.22);let sun=sat(dot(nn,normalize(F.sun.xyz)));let hz=normalize(vec3f(.60,-.42,.62));let pf=sat(dot(nn,hz)*.62+.38);let rim=pow(1-sat(abs(dot(nn,v))),3.);
  let al=mix(.19,.37,id*.4+b.r*.6)*(.72+.56*b2.g)*(1-.62*l)*(1-.30*l2)*mix(1.,.55,step(.86,id2));let wn=step(.90,h21(floor(uv*vec2f(.5,.55))+7.))*pl(uv.x*.5,.42)*pl(uv.y*.55,.30)*step(abs(n0.y),.5)*step(.6,h21(floor(uv*vec2f(.06,.12))+2.));
  q.c=vec3f(al)*(vec3f(1.,.80,.56)*sun*3.4+vec3f(.090,.145,.235)*pf*pf*3.4+vec3f(.026,.032,.044))+vec3f(.10,.17,.30)*rim*pf*.30+vec3f(1.,.78,.50)*wn*.85;q.em=1.5;q.r=.9;}
 case 28,29:{ // 脱出した先の僚艦。28=装甲板(1枚ごとに色味が違う) 29=板の下の暗い鋼。影の計算が届かないので、光はここで付ける
  let id=floor(uv.x/64.+.5);let ed=step(uv.y,-200.);let p=vec2f(uv.x-id*64.,uv.y);let h=h21(vec2f(id,3.7));let h2=h21(vec2f(id*1.7,11.3));let b=nz(i.lp.xz*.011+i.lp.y*.007);let b2=nz(p*.09+h2*7.);let gr=nz(vec2f(p.x*.016+h,p.y*.23+h2*3.));
  var al=.0;if(m==28){al=mix(.20,.40,h*.45+b.r*.35+b2.g*.25)*mix(1.,.52,step(.86,h2))*(.80+.34*gr.r);al=mix(al,.52,ed*.55);}else{let l=max(line_(uv.x/6.,.05),line_(uv.y/3.4,.07));al=.075*(.6+.9*b2.r)*(1-.5*l);}
  let v=normalize(F.cam.xyz-W);let nn=normalize(n0+(b2.rgb-.5)*.10);let sun=sat(dot(nn,normalize(F.sun.xyz)));let hz=normalize(vec3f(.60,-.42,.62));let pf=sat(dot(nn,hz)*.62+.38);let rim=pow(1-sat(abs(dot(nn,v))),4.);let hv=normalize(normalize(F.sun.xyz)+v);let sp=pow(sat(dot(nn,hv)),36.)*(.4+gr.g);let bk=sat(dot(nn,normalize(vec3f(-.70,.45,-.30))));
  q.c=vec3f(al)*(vec3f(1.,.82,.60)*sun*3.9+vec3f(.090,.150,.245)*pf*pf*3.0+vec3f(.075,.105,.150)*bk*1.9+vec3f(.022,.028,.040))+vec3f(1.,.86,.68)*sp*sun*.55+vec3f(.10,.17,.30)*rim*pf*.34;q.em=1.5;q.r=.9;}
 case 10:{ // 真鍮と銅。磨いた帯と、くすんだ焼け色
  let b=nz(uv*.17+wp.xz);let b2=nz(uv*vec2f(.05,1.9));let l=line_(uv.y/4.,.02);q.c=mix(vec3f(.42,.235,.085),vec3f(.62,.40,.17),b.r)*(.62+.5*b2.g);q.c=mix(q.c,vec3f(.13,.085,.055),smoothstep(.54,.72,b.g*.6+b2.b*.4)*.7);q.c*=1-.5*l;q.me=.86;q.r=.24+.26*b.b;q.n=bump(n0,W,-l*.02+b2.g*.002);}
 case 11:{ // 積んだ荷の箱。12.2×2.6mの升ごとに色が違う。縦の波板・枠・扉の棒
  let g=vec2f(uv.x/12.2,uv.y/2.6);let c0=floor(g+vec2f(0.,.0001));let fr=fract(g+vec2f(0.,.0001));let id=h21(c0*1.37+3.1);let b=nz(uv*.19+id);let b2=nz(uv*vec2f(.5,.09)+id*7.);
  var pc=vec3f(.36,.345,.31);if(id<.26){pc=vec3f(.050,.066,.094);}else if(id<.46){pc=vec3f(.096,.102,.076);}else if(id<.64){pc=vec3f(.140,.082,.060);}else if(id<.80){pc=vec3f(.185,.190,.195);}
  let ex=min(fr.x,1-fr.x)*12.2;let ey=min(fr.y,1-fr.y)*2.6;let sm=smoothstep(.20,.75,fwidth(uv.x)*2.);let cr=mix(sin(uv.x*17.),0.,sm);let edge=1-smoothstep(.10,.16,min(ex,ey));let gap=1-smoothstep(.02,.05+fwidth(uv.y)*.7,min(ex,ey));
  q.c=pc*(.74+.5*b.g)*(1+.16*cr*(1-edge));q.c=mix(q.c,vec3f(.13,.080,.052),smoothstep(.55,.72,b2.g*.6+b.r*.42)*.6);q.c*=1-.30*edge;q.c*=1-.86*gap;let mk=step(.62,h21(c0+17.))*step(abs(fr.x-.80),.10)*step(abs(fr.y-.62),.16)*step(.5,fract(uv.x*1.6));q.c=mix(q.c,vec3f(.56,.55,.51),mk*.8);q.r=.52+.2*b.r;q.me=.12;q.n=bump(n0,W,cr*.022*(1-edge)*(1-sm)-gap*.05);}
 case 12:{ // くすんだ緑の塗装(車両と工具箱)
  let b=nz(uv*.27+i.t.y);let e=edgeW(uv,W);q.c=vec3f(.098,.108,.070)*(.75+.5*b.g);q.c=mix(q.c,vec3f(.26,.25,.22),e*.5);q.r=.5;q.me=.15;}
 case 13:{ // 破れた穴の向こうの宇宙。惑星の縁だけが光る
  let d=normalize(W-F.cam.xyz);let E=normalize(vec3f(.60,-.505,.62));let a=acos(clamp(dot(d,E),-1.,1.));let k_=smoothstep(.52,.47,a);let at=exp(-max(a-.5,0.)*30.)*step(.5,a);q.c=vec3f(.004,.008,.018)+k_*vec3f(.16,.27,.46)*(.35+.65*smoothstep(.10,.5,a))+at*vec3f(.22,.42,.80);q.em=1.;q.r=1.;}
 case 14:{ // 葉。1枚の板から葉の形だけを残す
  let far=smoothstep(.10,.45,fwidth(uv.x)*2.);var a=0.;var sh=0.;for(var k=0;k<3;k++){let f=f32(k);let sc=1.15+f*.42;let p=uv*sc+vec2f(f*3.71,f*.37);let cx=floor(p.x/.62);let jt=h21(vec2f(cx,f+2.))*1.7;let lx=(fract(p.x/.62)-.5)*.62;let cy=(p.y+jt)/.36;let cl=floor(cy);let sd=select(-1.,1.,(i32(cl)&1)==0);let ly=(fract(cy)-.5)*.36;let q_=vec2f(lx*sd-.13,ly-(lx*sd)*.75+.05);let d=length(q_*vec2f(1.,2.9));let l_=1-smoothstep(.150,.175,d);let st=(1-smoothstep(.012,.02,abs(lx)))*step(uv.y,2.6);let v_=max(l_,st)*step(p.y,(2.+2.4*h21(vec2f(cx,f+9.)))*1.3);if(v_>.5){a=1.;sh=h21(vec2f(cx,cl+f*7.));break;}}
  if(mix(a,step(h21(floor(uv*7.)+3.),.62),far)<.5){discard;}
  let b=nz(uv*.21+i.t.y);q.c=mix(vec3f(.045,.080,.026),vec3f(.150,.205,.070),sh*.6+b.r*.5)*(.55+.6*sat(uv.y*.5));q.c=mix(q.c,vec3f(.26,.22,.09),step(.90,sh)*.6);q.r=.55;q.ao=.55+.45*sat(uv.y*.6);q.tr=.35;}
 case 15:{ // 炉へ送る熱い流れ。前へ走る濃淡
  let a=nz(vec2f(uv.y*.030-tm*.55,uv.x*.05));let b=nz(vec2f(uv.y*.011-tm*.30,uv.x*.12+.4));let s=smoothstep(.36,.78,a.r*.62+b.g*.42);q.c=mix(vec3f(1.,.24,.045),vec3f(1.,.72,.38),s);q.em=.55+4.6*s*s;q.r=.3;}
 case 16:{ // 放熱板の後ろの冷たい光
  let b=nz(uv*vec2f(.02,.006)+i.t.y);let y=uv.y;let c_=.42+.58*smoothstep(20.,120.,y);let t_=pl(uv.x/4.4,.52);q.c=vec3f(.60,.78,1.);q.em=(.30+1.25*c_*(.6+.8*b.r))*mix(.62,1.2,t_);q.r=.6;}
 case 17:{ // 格子の下の熱い光
  let a=nz(wp.xz*.22+vec2f(tm*.012,0.));let b=nz(wp.xz*.9-vec2f(tm*.03,0.));let s=smoothstep(.38,.74,a.r*.7+b.g*.36);q.c=mix(vec3f(1.,.17,.025),vec3f(1.,.58,.20),s);q.em=.25+3.2*s;q.r=.8;}
 case 18:{ // 焼けた内張り。縁に火が残る
  let b=nz(uv*.11+i.t.y*3.);let b2=nz(uv*.43);let g=vec2f(uv.x/4.,uv.y/2.6);let l=max(line_(g.x,.012),line_(g.y,.018));let e=edgeW(uv,W);let s=smoothstep(.52,.70,b.r*.62+b2.g*.42);q.c=mix(vec3f(.060,.052,.046),vec3f(.016,.014,.013),s)*(.7+.6*b2.r)*(1-.6*l);q.c=mix(q.c,vec3f(.17,.12,.09),e*.5*(1-s));let em_=smoothstep(.055,.0,abs(b.r*.62+b2.g*.42-.60))*step(.46,b2.b);q.em=em_*(1.6+1.2*sin(tm*3.+b.g*30.));q.c=mix(q.c,vec3f(1.,.30,.06),em_);q.r=.85;q.n=bump(n0,W,b2.g*.02-l*.04);}
 case 19:{q.c=mix(vec3f(1.,.30,.07),vec3f(1.,.78,.50),sat(i.t.z*.5));q.em=.06+7.*i.t.z*i.t.z;q.r=.35;} // 巻き線の間を走る光
 case 26:{ // 炉の球。粒のように沸き立つ面。i.t.z=強さ
  let d=normalize(i.lp);let p=vec2f(atan2(d.z,d.x)*2.2,d.y*3.4);let a=nz(p*.42+vec2f(tm*.020,-tm*.031));let b=nz(p*1.15+a.rg*.5-vec2f(tm*.043,tm*.017));let e=1-abs(a.r*.55+b.g*.55-.52)*4.2;let s=sat(smoothstep(.0,.9,e)*.8+b.b*.30);let v=normalize(F.cam.xyz-W);let mu=abs(dot(n0,v));q.c=mix(vec3f(1.,.20,.03),vec3f(1.,.80,.50),s*(.35+.65*mu));q.em=(.55+3.6*s*s)*(.45+.9*i.t.z)*(.45+.75*mu)*i.t.x;q.r=.5;}
 case 27:{ // 炉に焼かれた縁。赤熱のむら。i.t.z=強さ
  let b=nz(uv*.13+vec2f(i.t.y,tm*.02));let b2=nz(uv*.51);let s=smoothstep(.30,.75,b.r*.65+b2.g*.40);q.c=mix(vec3f(.55,.10,.02),vec3f(1.,.45,.13),s);q.em=(.10+1.9*s)*(.25+1.3*i.t.z);q.r=.6;}
 case 32:{ // 管と保温材
  let b=nz(uv*.19+wp.xz);let b2=nz(uv*1.1);let j=line_(uv.y/3.,.03);q.c=mix(vec3f(.205,.198,.182),vec3f(.300,.292,.272),b.r)*(.78+.4*b2.g);q.c=mix(q.c,vec3f(.105,.075,.052),smoothstep(.56,.70,b.g*.6+b2.b*.4)*.7);q.c=mix(q.c,vec3f(.16),j*.8);q.r=.44+.2*b2.r;q.me=.25+.5*j;q.n=bump(n0,W,j*.02+b2.g*.005);}
 case 33:{ // 小窓・計器の灯り。ますごとに点いたり消えたり
  let g=floor(uv*vec2f(1.,1.));let h=h21(g+floor(W.xz*.13));let rm=h21(floor(g/vec2f(5.,1.))*1.3+floor(W.xz*.05)+5.);let on=mix(.10,.55+.45*h,step(.34,rm));let fl=step(.985,h)*step(.5,fract(tm*.9+h*7.));let e=pl(uv.x,.74)*pl(uv.y,.62);q.c=mix(vec3f(.03),mix(vec3f(1.,.74,.44),vec3f(.86,.93,1.),step(.80,h)),on*e);q.em=e*(on*(1.5+1.6*rm)+fl*2.);q.r=.2;}
 case 34:{ // 敵の装甲。骨色の塗装に暗い継ぎ目
  let b=nz(i.lp.xy*.35+i.t.y*3.);let b2=nz(i.lp.zy*1.3+i.t.y);let g=vec2f(i.lp.x*.62+i.lp.y*.2,i.lp.z*.62);let l=max(line_(g.x,.020),line_(g.y,.020));q.c=vec3f(.50,.475,.43)*(.62+.55*b.g);q.c=mix(q.c,vec3f(.09,.085,.08),smoothstep(.50,.64,b.r*.55+b2.g*.45)*.75);q.c*=1-.55*l;q.c=mix(q.c,vec3f(1.),sat(k-1.));q.em=max(k-1.,0.)*5.;q.me=.35;q.r=.36+.2*b2.r;q.n=bump(n0,W,-l*.02);}
 case 35:{ // 敵の機械部(濃い鋼)
  let b=nz(i.lp.xy*.6+i.t.y*5.);q.c=vec3f(.050,.050,.053)*(.6+.9*b.g);q.c=mix(q.c,vec3f(1.),sat(k-1.));q.em=max(k-1.,0.)*5.;q.me=.8;q.r=.30+.25*b.r;}
 case 36:{q.c=vec3f(1.,.20,.012);q.em=.75+1.5*i.t.z+max(k-1.,0.)*6.;q.r=.4;} // 敵の目と噴射口
 case 37:{ // 荷箱
  let b=nz(i.lp.xy*.5+i.t.y*9.);let l=max(line_(uv.x/1.3,.02),line_(uv.y/1.3,.02));q.c=mix(vec3f(.17,.165,.15),vec3f(.24,.235,.22),i.t.y)*(.7+.6*b.g)*(1-.5*l);q.r=.55;q.me=.3;}
 case 39:{ // 刷り文字(光らない)
  let gi=i32(floor(uv.x/2.));let k_=glyph(gi,vec2f(fract(uv.x/2.)*2.,1-fract(uv.y/2.)*2.));let b=nz(W.xz*.21+W.y*.13);q.c=mix(vec3f(.235,.240,.240),vec3f(.62,.61,.58),k_*smoothstep(.36,.52,b.r*.6+b.g*.5));q.r=.55;q.tr=0.;}
 default:{q.c=vec3f(.86,.88,.90);q.em=1.4;q.r=.3;} // 38 位置灯(白)
 }return q;}
`;
// 空気は艦の中にだけある。F.zone=(軸の点x, 軸の点z, 向き, 半幅+曲がり)。外の真空に霧と日の筋を出さない
const AIR=/*wgsl*/`
// 半幅の所が 300〜700=炉心の間(中心からの円) 800〜900=艦の外(900で真空)
fn air(p:vec3f)->f32{let h=vec2f(cos(F.zone.z),sin(F.zone.z));let d=p.xz-F.zone.xy;let a=dot(d,h);let w0=floor(F.zone.w);if(w0>=300.&&w0<700.){return .7*(1-smoothstep(346.,352.,length(d)));}let va=select(1.,sat((900.-w0)*.01),w0>=800.);if(va<=0.){return 0.;}let w=select(w0,58.,w0>=800.);let k=(fract(F.zone.w)-.5)*.002;let l=dot(d,vec2f(-h.y,h.x))-k*a*a*.5;return va*(1-smoothstep(w-1.,w+2.,l))*(1-smoothstep(w+42.,w+46.,-l))*mix(mix(.34,.02,smoothstep(-36.,4.,l)),1.,smoothstep(55.,66.,w));}
`;
export function shader(n,c,{swap,rep,has}){
 if(n==='BAKE_SKY')return swap(c,'main',SKY);
 if(has(c,'cloudSh'))c=swap(c,'cloudSh',`fn cloudSh(p:vec3f)->f32{return ${n==='PDRAW'?'.06':'1.'};}`);
 if(has(c,'farSh'))c=swap(c,'farSh','fn farSh(p:vec3f)->f32{return 1.;}');
 if(has(c,'cave'))c=swap(c,'cave','fn cave(p:vec3f)->f32{return 0.;}');
 if(has(c,'skyVis'))c=swap(c,'skyVis','fn skyVis(p:vec3f)->f32{return .02;}');
 // 影の届かない遠くは「日なた」ではなく「日かげ」。中が照らされて見えるのを防ぐ
 if(has(c,'casS3')){c=rep(c,'if(i==2){return mix(v,1.,f);}return v;}\n return 1.;}','if(i==2){return mix(v,0.,f);}return v;}\n return 0.;}')}
 // 遠くは薄い埃で少しだけ冷えて暗くなる
 if(has(c,'aerial'))c=swap(c,'aerial',`fn aerial(col:vec3f,rp:vec3f)->vec3f{let d=length(rp);let vz=floor(F.zone.w);let va=select(1.,sat((900.-vz)*.01),vz>=800.);if(va<=0.){return col;}
  if(F.zone.w<200.&&d>200.){let P=F.cam.xyz+rp;let h=vec2f(cos(F.zone.z),sin(F.zone.z));let q=P.xz-F.zone.xy;let a=dot(q,h);let l=dot(q,vec2f(-h.y,h.x))-(fract(F.zone.w)-.5)*.001*a*a;if(abs(l)>215.||abs(P.y-100.)>190.){return col;}} // 艦の外は真空。霞ませない
  let T=exp(-max(d-90.,0.)*vec3f(.00092,.00086,.00080));return mix(col,col*T+vec3f(.020,.025,.032)*(1-T),va);}`);
 if(has(c,'redz'))c=swap(c,'redz','fn redz(p:vec3f)->f32{return 0.;}');
 if(n==='FROX')c=swap(c,'dens',AIR+`fn dens(p:vec3f,cv:f32)->f32{let n=textureSampleLevel(tVol,sR,p*vec3f(.0042,.0090,.0042)+vec3f(F.cam.w*.006,0,F.cam.w*.004),0.);let n2=textureSampleLevel(tVol,sR,p*.017+vec3f(0,F.cam.w*.012,0),0.);let k=smoothstep(.36,.72,n.r*.72+n2.g*.30);return (.00036+.00125*k)*air(p)*mix(1.,mix(.40,.09,smoothstep(116.,166.,p.y)),smoothstep(80.,125.,floor(F.zone.w)));}`);
 if(n==='LIGHT'){
  c=swap(c,'skyCol',`${STARS}fn skyCol(dir:vec3f,uv:vec2f)->vec3f{var c=textureSampleLevel(tSky,sC,dir,0.).rgb+stars(dir)*smoothstep(.50,.56,acos(clamp(dot(dir,normalize(vec3f(.60,-.505,.62))),-1.,1.)));let mu=dot(dir,F.sun.xyz);c+=F.sunc.rgb*700.*smoothstep(.99995,.99998,mu);c+=F.sunc.rgb*vec3f(.86,1.,1.3)*(.30*pow(sat(mu),2600.)+.0003*pow(sat(mu),60.));let f=fog(uv,2100.);return c*f.a+f.rgb*mix(.30,1.,smoothstep(55.,66.,floor(F.zone.w)));}`);
  c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(0.);}');
  c=swap(c,'stageLit',`fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{let up=n.y*.5+.5;let a=mix(vec3f(.100,.098,.100),vec3f(.120,.150,.190),up);let nv=sat(abs(dot(n,v)));let a2=ao*ao;
   var c=(df+f0*.35)*a*mix(a2,ao,.5);c+=(df*.5+f0)*vec3f(.16,.17,.185)*pow(1-nv,4.)*a2;return c;}`)}
 if(n==='FINAL'){c=rep(c,'c+=F.sunc.rgb*o*(.10*exp(-g*7.)','c+=F.sunc.rgb*vec3f(.86,1.,1.3)*o*(.035*exp(-g*9.)');c=rep(c,'c*=E[0]*F.ex[1].z;','c*=mix(1.74,clamp(E[0],.45,2.4),.30)*F.ex[1].z;');c=rep(c,'vec3f(1.05,1.0,.94)','vec3f(.985,1.0,1.015)');c=rep(c,'vec3f(1.035,1.,.985)','vec3f(1.012,1.,1.)')}
 if(n==='PROPS'){c=rep(c,'@fragment fn fs(i:VO)->GO{',MAT+'@fragment fn fs(i:VO)->GO{');
  const a='else if(m>=80){let q=mat2(m,i,n);';c=rep(c,a,'else if(m>=120||(m>=32&&m<=39)||(m>=9&&m<=19)||(m>=26&&m<=29)){let q=shipM(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;id=.2;}\n '+a)}
 return c}
