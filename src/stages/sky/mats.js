// 雲の上の面の材質 120〜129。uv.x=板の番号*64+横(m) uv.y=縦(m)、板の縁の面は uv.y<-200
// i.t=(明るさ, 種, 灯り・帯電の強さ, 焼け)
export const MAT=/*wgsl*/`
fn spMat(m:i32,i:VO,n0:vec3f)->Q2{var q:Q2;q.n=n0;q.r=.5;q.ao=1.;q.c=vec3f(.3);let uv=i.uv;let W=i.w;let tm=F.cam.w;let k=max(i.t.x,0.);let hot=i.t.w;
 switch m{
 case 120,121,122:{ // 装甲板。120=敵の濃紺 121=民間の白 122=天空艦の青鋼
  let id=floor(uv.x/64.+.5);let bv=step(uv.y,-200.);let p=vec2f(uv.x-id*64.,uv.y);let s=select(1.,.40,m==122);let h=h21(vec2f(id,3.7));let h2=h21(vec2f(id*1.7,11.3));let b=nz(p*.085*s+h2*7.+i.lp.zy*.01);let b2=nz(p*.37*s+h*5.);let b3=nz(p*1.7*s+h2);
  var c:vec3f;
  if(m==120){c=mix(vec3f(.030,.042,.074),vec3f(.066,.082,.120),h);c=mix(c,vec3f(.37,.17,.060),step(.90,h2));c=mix(c,vec3f(.23,.235,.24),step(h2,.07));}
  else if(m==121){c=mix(vec3f(.50,.495,.47),vec3f(.66,.65,.61),h);c=mix(c,vec3f(.52,.16,.055),step(.93,h2));c=mix(c,vec3f(.16,.20,.26),step(h2,.08));}
  else{c=mix(vec3f(.060,.082,.122),vec3f(.120,.145,.190),h);c=mix(c,vec3f(.25,.245,.235),step(.90,h2));c=mix(c,vec3f(.036,.044,.062),step(h2,.12));}
  let far=smoothstep(.05,.5,fwidth(p.x)+fwidth(p.y));let g=p*s/vec2f(1.35,.92)+h*3.;let on=step(.45,h21(vec2f(id,5.)));let l=max(line_(g.x,.012),line_(g.y,.016))*on*(1-far);let gi=h21(floor(g+.5)+id);c*=1+.22*(gi-.5)*on;
  let lid=step(.80,gi)*on;let e2=abs(fract(g)-.5);let bo=(1-smoothstep(.05,.10,length(vec2f(.5)-e2-vec2f(.10,.13))))*on*(1-far);
  c*=(.70+.62*b.g);let grime=smoothstep(.46,.72,b.r*.55+b2.g*.45);c=mix(c,select(vec3f(.024,.026,.034),vec3f(.20,.175,.15),m==121),grime*.5);let scr=smoothstep(.625,.67,b2.r*.45+b3.g*.55);c=mix(c,vec3f(.33,.34,.36),scr*.5);
  c*=1-.62*l;c*=1-.24*lid;q.me=.34+.4*scr;q.r=mix(.30+.20*b2.b,.60,grime)-.08*bo;
  // 雨だれ: 立った面だけ、上から下へ伸びる暗い筋。白い建物はさびの色が混ざる
  if(m!=120){let sk=smoothstep(.52,.74,nz(vec2f((i.lp.x+i.lp.z*1.37)*.46,i.lp.y*.028)+h2*.13).r*.7+nz(vec2f((i.lp.x-i.lp.z)*1.3,i.lp.y*.05)).g*.3)*sat(1.25-1.6*abs(n0.y));c=mix(c,c*select(vec3f(.55,.55,.58),vec3f(.56,.43,.33),m==121),sk*.75);q.r=mix(q.r,.66,sk*.6);}
  let wr=smoothstep(.38,.60,nz(W.xz*.31+W.y*.17).r);let ed=mix(c*1.5+.02,vec3f(.42,.42,.43),wr*.75);c=mix(c,ed,bv);q.me=mix(q.me,.85,bv*wr);q.r=mix(q.r,.28,bv);q.c=c;q.n=bump(n0,W,(-l*.012+bo*.010-lid*.006-scr*.002)*(1-bv));}
 case 123:{ // 銅。雨の筋に緑青
  let b=nz(uv*.21+i.t.y);let b2=nz(vec2f(uv.x*1.3,uv.y*.2)+W.xy*.03);let g=smoothstep(.50,.72,b.r*.5+b2.g*.5);q.c=mix(vec3f(.70,.33,.155)*(.7+.5*b.g),vec3f(.16,.27,.23),g*.65);q.me=mix(.92,.2,g*.7);q.r=mix(.24,.6,g)+.1*b.b;}
 case 124:{ // 碍子: 釉のかかった白い磁器。皿の下は煤ける
  let b=nz(uv*.3+i.t.y);q.c=mix(vec3f(.70,.66,.58),vec3f(.40,.24,.13),smoothstep(.52,.70,b.r*.6+b.g*.4)*.55);q.c*=mix(.62,1.,smoothstep(-.5,.3,n0.y));q.r=.14+.12*b.b;q.me=0.;}
 case 125:{ // 琥珀の灯り
  let bl=.86+.14*sin(tm*9.+i.t.y*40.);q.c=vec3f(1.,.42,.075);q.em=(4.+9.*sat(i.t.z))*bl;q.r=.4;}
 case 126:{ // 気嚢の布: 骨の間が少したるみ、日を透かす
  let g=vec2f(uv.x,uv.y/3.2);let f=fract(g);let l=max(line_(g.x,.018),line_(g.y,.014));let b=nz(vec2f(uv.x*.31,uv.y*.07)+i.t.y);let b2=nz(vec2f(uv.x*.9,uv.y*.05));let id=h21(floor(g)+floor(i.t.y*13.));
  let civ=step(.5,i.t.y);let base=mix(vec3f(.135,.150,.185),vec3f(.70,.62,.50),civ);let band=step(.5,civ)*step(abs(fract(uv.x/16.)-.5),.055);var c=base*(.80+.28*id+.30*(b.g-.5));c=mix(c,vec3f(.60,.13,.045),band*.85);c=mix(c,c*.52,smoothstep(.50,.72,b2.r)*.7);c*=1-.45*l;q.c=c;q.r=.68;q.me=.02;q.tr=mix(.15,.55,civ);let sag=(f.x-.5)*(f.x-.5)+(f.y-.5)*(f.y-.5);q.n=bump(n0,W,sag*.30-l*.05);}
 case 127:{ // 窓の列
  let g=uv/vec2f(1.25,1.);let f=fract(g);let id=floor(g);let h=h21(id+floor(i.t.y*97.)+floor(W.y*.21));let fw=fwidth(g.x);let inw=smoothstep(.12,.12+fw+.02,f.x)*(1-smoothstep(.80-fw,.82,f.x));let on=step(.30,h);let av=smoothstep(.35,1.1,fw);let a=mix(inw*on,.42,av);q.c=mix(vec3f(.020,.022,.030),vec3f(1.,.56,.20),a);q.em=a*(2.2+4.6*h);q.r=.16;q.me=.2;}
 case 128:{ // 銅線の輪。帯電すると巻き線の間が白く光る
  let w=fract(uv.x*2.4);let l=smoothstep(.30,.5,abs(w-.5));let far=smoothstep(.3,1.2,fwidth(uv.x*2.4));let b=nz(uv*.3);q.c=mix(vec3f(.62,.29,.13),vec3f(.16,.07,.03),l*(1-far))*(.7+.6*b.g);q.me=.9;q.r=.28;q.n=bump(n0,W,-l*.03*(1-far));let z=sat(i.t.z);let fl=.65+.35*sin(tm*47.+uv.x*.7+i.t.y*30.);let gl=z*fl*mix(l,.45,far);q.c=mix(q.c,vec3f(1.,.86,.62),sat(gl*1.4));q.em=gl*13.;}
 default:{ // 129 板の下の機械
  let id=floor(uv.x/64.+.5);let p=vec2f(uv.x-id*64.,uv.y);let g1=p*.62;let g2=p*vec2f(1.9,1.3)+floor(g1)*.37;let h1=h21(floor(g1));let h2=h21(floor(g2)+7.);let far=smoothstep(.15,.9,fwidth(p.x)+fwidth(p.y));let hh=h1*.6+h2*.4;let l=max(line_(g2.x,.05),line_(g2.y,.05))*(1-far);let b=nz(p*.3+W.xz*.05);q.c=mix(vec3f(.016,.018,.024),vec3f(.070,.072,.078),mix(hh,.45,far))*(.7+.7*b.g);q.c*=1-.6*l;q.c=mix(q.c,vec3f(.34,.17,.08),smoothstep(.86,.90,h2)*(1-far)*.8);q.me=.7;q.r=.36+.25*h2;q.ao=mix(.45,.85,hh);q.n=bump(n0,W,(hh*.05-l*.03)*(1-far));}
 }
 if(m!=125&&m!=127){let fk=sat(k-1.)*.8;q.c=mix(q.c,vec3f(1.,.84,.62)*(.03+2.3*lum(q.c)),fk);q.em=max(q.em,fk*1.7);if(hot>.01){let b=nz(W.xz*.13+W.y*.09);let hh=sat(hot*1.5-b.g*.7);q.c=mix(q.c,vec3f(1.,.32,.07),hh);q.em=max(q.em,hh*6.);}}
 return q;}
`;
