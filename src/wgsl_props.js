// 材質 80〜119 と樹木の描画。PROPS の材質分岐から mat2() を呼ぶ。
import{COMMON,GB}from'./wgsl_common.js';import{GBITS}from'./kit.js';
export const MAT2=/*wgsl*/`
struct Q2{c:vec3f,n:vec3f,r:f32,me:f32,em:f32,ao:f32,tr:f32};
const GLY=array<u32,${GBITS.length}>(${GBITS.map(v=>v+'u').join(',')});
fn gbit(g:i32,x:i32,y:i32)->f32{if(x<0||x>4||y<0||y>5||g<0||g>${GBITS.length-1}){return 0.;}return f32((GLY[g]>>u32(y*5+4-x))&1u);}
// 字の被覆率。画素の幅だけぼかすので遠くでちらつかない
fn glyph(g:i32,p:vec2f)->f32{let q=p*vec2f(5.,6.)-.5;let b=vec2i(floor(q));let w=clamp(max(fwidth(p.x)*5.,fwidth(p.y)*6.),.12,1.);let f=clamp((fract(q)-.5)/w+.5,vec2f(0.),vec2f(1.));return mix(mix(gbit(g,b.x,b.y),gbit(g,b.x+1,b.y),f.x),mix(gbit(g,b.x,b.y+1),gbit(g,b.x+1,b.y+1),f.x),f.y);}
// 汚れの模様は異方性の読みを使わず、画素の広がりの相乗平均で段を選ぶ(8倍の読みを避ける)
fn nz(p:vec2f)->vec4f{let a=dpdx(p);let b=dpdy(p);return textureSampleLevel(tNoise,sR,p,9.1+.25*log2(max(dot(a,a)*dot(b,b),1e-24)));}
// 縁や角の擦れ・こびり・水だれを1組で返す x:擦れ y:汚れ z:たて筋
fn worn(uv:vec2f,p:vec3f,n:vec3f)->vec3f{let a=nz(uv*.09);let b=nz(uv*.47+a.rg*.3);let h=vec2f(p.x*.9+p.z*.9,p.y);let s=nz(vec2f(h.x*.13,h.y*.011));let s2=nz(vec2f(h.x*.61,h.y*.035));return vec3f(smoothstep(.56,.66,a.r*.5+b.g*.5),smoothstep(.40,.68,a.b*.6+b.r*.4),smoothstep(.50,.70,s.g*.6+s2.r*.4)*step(abs(n.y),.72));}
fn chev(p:f32)->f32{return pl(p,.5);}
// 面の向きで1方向だけ読む岩肌(細部用。3方向読みの3分の1で済む)
fn one_(p:vec3f,n:vec3f)->vec4f{let a=abs(n);let gx=dpdx(p);let gy=dpdy(p);var u=p.xy;var x=gx.xy;var y=gy.xy;if(a.x>a.y&&a.x>a.z){u=p.zy;x=gx.zy;y=gy.zy;}else if(a.y>a.z){u=p.xz;x=gx.xz;y=gy.xz;}return vec4f(textureSampleGrad(tA,sR,u,0,x,y).rgb,textureSampleGrad(tN,sR,u,0,x,y).z);}
fn mat2(m:i32,i:VO,n0:vec3f)->Q2{var q:Q2;q.n=n0;q.r=.5;q.ao=1.;let uv=i.uv;let W=i.w;let tm=F.cam.w;let V=normalize(F.cam.xyz-W);
 switch m{
 case 80:{ // 装甲の塗装(濃い灰緑)
  let u=uv*6.;let w=worn(u,i.lp*6.+i.t.y*37.,n0);let b=nz(u*.31+i.t.y);var pb=vec3f(.105,.118,.125);if(i.t.z<-2.5){pb=vec3f(.33,.185,.042);}else if(i.t.z<-1.5){pb=vec3f(.150,.158,.152);}else if(i.t.z<0.){pb=vec3f(.070,.080,.088);}q.c=pb*(.80+.5*b.g)*i.t.x;q.c=mix(q.c,vec3f(.21,.17,.13),w.y*.35);q.c*=1-.35*w.z;let e=smoothstep(.60,.66,b.r*.55+nz(u*1.7).g*.45);q.c=mix(q.c,vec3f(.42,.41,.39),e*.8);q.me=mix(.15,.85,e);q.r=mix(.50,.30,e)+.18*w.y;q.n=bump(n0,W,-e*.012);}
 case 81:{ // 警告の斜め縞。擦れて下地が出る
  let b=nz(uv*.33+i.t.y*3.1);let b2=nz(uv*2.1);let z=chev((uv.x+uv.y)*mix(1.6,.42,step(3.,abs(uv.x)+abs(uv.y)*.0+fwidth(uv.x)*0.)));let e=smoothstep(.575,.63,b.r*.5+b2.g*.5);q.c=mix(vec3f(.035,.036,.038),vec3f(.80,.27,.025),z)*(.78+.4*b.g);q.c=mix(q.c,vec3f(.30,.17,.10),e*.75);q.c*=1-.4*smoothstep(.5,.66,b.b);q.r=mix(.46,.66,e);q.me=.1+.4*e;q.n=bump(n0,W,-e*.01);}
 case 82:{ // 機械加工した鋼・亜鉛めっき
  let b=nz(uv*.23+i.t.y);let b2=nz(vec2f(uv.x*2.3,uv.y*.35));let w=worn(uv,W,n0);q.c=vec3f(.30,.305,.31)*(.70+.55*b.g)*(.85+.3*b2.r);q.c=mix(q.c,vec3f(.17,.095,.05),smoothstep(.55,.70,b.r*.6+w.y*.25+w.z*.12)*.75);q.me=.82;q.r=.30+.28*b.b+.12*w.y;}
 case 83:{ // 壊せる物の印: 橙の小さな灯
  q.c=vec3f(1.,.30,.03);q.em=17.*(.72+.28*sin(tm*3.+i.t.y*40.));}
 case 84:{ // 導光灯。i.t.x=次のゲート1 / 先のゲート.55 / 通過後0
  let s=i.t.x;q.c=mix(vec3f(.14,.95,.42),mix(vec3f(.30,.72,1.),vec3f(.40,.88,1.),s),step(.01,s));let d=pl(uv.x/3.05,.94);let nr=smoothstep(45.,420.,length(F.cam.xyz-W));q.em=mix(.30,mix(7.,24.,s)*mix(.085,1.,nr*nr),step(.01,s))*mix(1.,d,step(.01,s));q.r=.3;}
 case 85:{ // 白い複合材の外板: 継ぎ目・点検蓋・雨だれ
  let w=worn(uv,W,n0);let b=nz(uv*.21);let l=max(line_(uv.x/3.05,.006),line_(uv.y/1.7+.13,.007));let id=h21(floor(vec2f(uv.x/3.05+.5,uv.y/1.7+.63)));q.c=vec3f(.70,.71,.71)*(.90+.10*id+.12*b.g);q.c=mix(q.c,vec3f(.42,.39,.35),w.z*.34+w.y*.16);let hb=vec2f(fract(uv.x/3.05)-.5,fract(uv.y/1.7+.13)-.5)*vec2f(3.05,1.7);let sq=max(abs(hb.x)-.42,abs(hb.y)-.27);let cap=step(.72,id)*(1-smoothstep(.0,.02+fwidth(uv.x),abs(sq)));q.c*=1-.55*max(l,cap*.8);q.r=.36+.2*b.r;q.me=.05;q.n=bump(n0,W,-l*.02-cap*.01);}
 case 86:{ // 機械の暗い塗装・開口の奥
  let b=nz(uv*.4);let l=pl(uv.y/.16,.42)*(1-smoothstep(.3,1.,fwidth(uv.y)/.16));q.c=vec3f(.028,.031,.035)*(.7+.8*b.g);q.me=.55;q.r=.42+.25*b.r;}
 case 87:{ // 番号表示(発光点の並び)。uvは-1..1
  let p=uv*vec2f(1.,1.);let nn=i32(i.t.y+.5);let a=nn/10;let b=nn%10;var k=0.;let x=p.x*1.05;let y=(1-p.y)*.5;
  k=max(glyph(16+0,vec2f((x+.93)/.36,(y-.14)/.72)),0.);k=0.;k=max(k,glyph(select(a,0,a==0),vec2f((x+.50)/.44,(y-.10)/.80)));k=max(k,glyph(b,vec2f((x-.06)/.44,(y-.10)/.80)));
  if(i.t.y<.5){k=0.;}let dp=p*vec2f(46.,20.);let dots=mix(1.-smoothstep(.30,.48,length(fract(dp)-.5)),.55,smoothstep(.25,.7,fwidth(dp.x)));let side=step(.78,abs(p.x))*step(abs(p.y),.8)*step(.5,fract(p.y*2.5+sign(p.x)*0.-tm*1.6));q.c=mix(vec3f(.012,.014,.016),vec3f(.45,.86,1.),k*dots);q.em=k*dots*mix(3.,15.,i.t.x);if(side>.5&&i.t.x>.9){q.c=vec3f(.45,.86,1.);q.em=6.*dots;}q.r=.16;}
 case 88:{ // 複合材の羽根 uv=(翼弦-2..2, 半径m)
  let u=uv.x;let w=nz(vec2f(u*.6+i.t.y,uv.y*.09));let w2=nz(vec2f(u*2.,uv.y*.5));let tp=step(33.5,uv.y);let st=chev(uv.y/2.2+abs(u)*.0);q.c=vec3f(.33,.345,.36)*(.75+.5*w.g);q.c=mix(q.c,mix(vec3f(.035),vec3f(.85,.27,.02),st),tp*.94);let wn=step(29.0,uv.y)*step(uv.y,30.2);q.c=mix(q.c,vec3f(.75,.74,.70),wn*.8);let le=1-smoothstep(.05,.34,abs(u));let er=le*smoothstep(.42,.6,w2.r+.25*le);q.c=mix(q.c,vec3f(.46,.45,.44),er);q.c*=mix(1.,.55,smoothstep(.5,.72,w.b)*smoothstep(1.,1.8,abs(u)));q.me=mix(.15,.85,er);q.r=mix(.40,.26,er)+.15*w.r;let l=line_(uv.y/4.3,.004);q.c*=1-.5*l;}
 case 89:{ // 機雷の装甲板: 番号ごとに少し色が違い、焼けと打痕
  let k=floor(uv.x);let b=nz(i.lp.xy*.9+i.t.y);let b2=nz(i.lp.yz*3.3);q.c=mix(vec3f(.060,.064,.070),vec3f(.10,.098,.090),h21(vec2f(k,3.)))*(.7+.7*b.g);let band=step(abs(k-2.),.1)+step(abs(k-17.),.1)+step(abs(k-25.),.1)+step(abs(k-29.),.1);q.c=mix(q.c,vec3f(.62,.10,.03)*(.7+.5*b.g),sat(band)*(1-smoothstep(.56,.62,b2.r)));let e=smoothstep(.585,.64,b.r*.45+b2.g*.55);q.c=mix(q.c,vec3f(.40,.38,.36),e*.75);q.me=.55+.35*e;q.r=mix(.46,.28,e);q.n=bump(n0,W,(b2.r-.5)*.03-e*.02);}
 case 90:{q.c=vec3f(1.,.09,.02);q.em=2.+13.*pow(.5+.5*sin(tm*5.+i.t.y*30.),6.);}
 case 91:{ // 覆工セグメント uv=(進行方向, 周方向)。輪は2mごと、継ぎ目は半分ずれる
  let rg=floor(uv.x/2.);let sh=fract(rg*.5)*3.3;let cv=vec2f(fract(uv.x/2.),fract((uv.y+sh)/6.6));let id=h21(vec2f(rg,floor((uv.y+sh)/6.6)));let l=max(line_(uv.x/2.,.010),line_((uv.y+sh)/6.6,.0035));let b=nz(uv*.05);let b2=nz(uv*.31);
  q.c=mix(vec3f(.150,.155,.158),vec3f(.245,.243,.236),b.r)*(.74+.26*id+.30*b2.g);
  // ボルト箱抜き(1枚に4つ)
  let bp=vec2f((abs(cv.x-.5)-.30)*2.,(abs(fract(cv.y*3.)-.5)-.0)*2.2);let po=sat(1-smoothstep(.10,.16,max(abs(bp.x),abs(bp.y)-.05)));let fd=1-smoothstep(.08,.5,fwidth(uv.x));
  // 漏水: 継ぎ目から下へ伸びる白い析出と黒い濡れ
  let dn=nz(vec2f(uv.x*.11,uv.y*.013));let wet=smoothstep(.54,.68,dn.g*.7+b.b*.3);let ef=smoothstep(.60,.70,nz(vec2f(uv.x*.5,uv.y*.03)).r)*wet;q.c*=mix(1.,.50,wet);q.c=mix(q.c,vec3f(.36,.35,.32),ef*.5);q.c=mix(q.c,vec3f(.23,.12,.06),smoothstep(.62,.72,dn.b)*wet*.5);
  q.c*=1-l*.62-po*.55*fd;q.c*=mix(.62,1.,smoothstep(-24.,-8.,W.y-F.cam.y+0.)*.0+1.);q.r=mix(.74,.30,wet)+.1*(b2.r-.5);q.n=bump(n0,W,-l*.05-po*.09*fd+b2.r*.012);}
 case 92:{ // 吹付けコンクリート: ごつごつした肌と浸み出し
  let a=nz(uv*.043);let b=nz(uv*.19);let c=nz(uv*.77);let d=nz(uv*2.3);let h=b.r*.5+c.g*.32+d.r*.18;q.c=mix(vec3f(.105,.102,.097),vec3f(.225,.215,.20),smoothstep(.30,.70,h))*(.75+.5*a.g);let wet=smoothstep(.50,.64,nz(vec2f(uv.x*.06,uv.y*.012)).g);q.c*=mix(1.,.42,wet);q.c=mix(q.c,vec3f(.30,.17,.08),smoothstep(.57,.70,nz(vec2f(uv.x*.21,uv.y*.02)).r)*.55);q.r=mix(.92,.34,wet);q.ao=mix(.55,1.,smoothstep(.34,.58,h));q.n=bump(n0,W,(b.r*.55+c.g*.26+d.r*.08)*(1-smoothstep(.2,1.2,fwidth(uv.x))));}
 case 93:{ // 機械室の壁: 塗り分け(腰は青緑)と型枠跡
  let b=nz(uv*.06);let b2=nz(uv*.37);let w=worn(uv,W,n0);let l=max(line_(uv.x/4.,.004),line_(uv.y/2.4,.005));q.c=vec3f(.27,.285,.28)*(.78+.4*b.g);q.c=mix(q.c,vec3f(.30,.29,.27),w.z*.5+w.y*.2);let chp=smoothstep(.60,.66,b2.r*.6+b.r*.4);q.c=mix(q.c,vec3f(.27,.26,.25),chp*.8);q.c*=1-.45*l;q.r=mix(.50,.82,chp);q.n=bump(n0,W,-l*.03-chp*.015);}
 case 94:{ // 坑道の路面: 轍・継ぎ目・ひび補修・矢印・鋲
  let a=nz(uv*vec2f(.011,.02));let b=nz(uv*.13);let c=nz(uv*.9);let lane=abs(uv.y);var h=.55*b.g+.45*c.r;q.c=vec3f(.050,.052,.055)*(.62+.95*h);let rut=max(exp(-pow((abs(lane-8.5)-2.1)/.75,2.)),0.);q.c*=1-.30*rut;let jn=line_(uv.x/20.,.0016);let seal=1-smoothstep(.02,.05+fwidth(uv.x),abs(b.b-.5+(c.g-.5)*.05)+step(.62,a.g)*0.+step(a.b,.52));q.c=mix(q.c,vec3f(.015),seal*.7);
  var pt=(1-smoothstep(.12,.19,lane))*pl(uv.x/18.,.5);pt=max(pt,1-smoothstep(.13,.20,abs(lane-17.)));pt=max(pt,(1-smoothstep(.10,.16,abs(lane-25.6)))*.9);
  let ax=(fract(uv.x/96.)-.5)*96.;let ay=lane-8.5;let ar=max(step(abs(ay),.22)*step(-5.,ax)*step(ax,1.),step(abs(ay),(4.-ax)*.36)*step(1.,ax)*step(ax,4.));pt=max(pt,ar);let wr=smoothstep(.36,.58,b.r*.6+c.b*.4+rut*.10);q.c=mix(q.c,vec3f(.68,.67,.62),pt*mix(.85,.30,wr));
  let pud=smoothstep(.40,.72,a.b*.50+a.g*.22+b.b*.30+c.g*.06+rut*.055);q.r=mix(.46,.09,pud);q.c*=mix(1.,.70,pud);q.c*=1-jn*.55;let hz=pl((uv.x+lane)/3.,.5)*step(lane,28.3)*step(27.1,lane);q.c=mix(q.c,vec3f(.60,.37,.03),hz*.65);q.n=normalize(mix(bump(n0,W,(c.r*.018+b.g*.02)*(1-smoothstep(.1,.6,fwidth(uv.x)))),n0,pud));
  let st=length(vec2f((fract(uv.x/9.)-.5)*9.,abs(lane-17.6)));let sf=fwidth(uv.x)+fwidth(uv.y);if(st<.11&&sf<.5){q.c=vec3f(1.,.62,.18);q.em=2.6*(1-smoothstep(.15,.5,sf));}}
 case 95,112,113,114:{ // 塗った管・機器
  let b=nz(uv*.27);let w=worn(uv,W,n0);var col=vec3f(.31,.36,.34);if(m==112){col=vec3f(.60,.43,.06);}if(m==113){col=vec3f(.42,.065,.035);}if(m==114){col=vec3f(.075,.17,.30);}q.c=col*(.72+.5*b.g);let e=smoothstep(.58,.66,b.r*.55+w.x*.12+nz(uv*1.9).g*.4);q.c=mix(q.c,vec3f(.17,.085,.045),e*.85);let j=line_(uv.y/6.,.012);q.c*=1-.5*j;q.c=mix(q.c,vec3f(.11,.105,.10),smoothstep(.2,.95,n0.y)*.45);q.r=mix(.38,.80,e);q.me=.12;}
 case 96:{ // 目板・ケーブルラック: 遠くでは平均の暗さ
  let f=smoothstep(.25,.8,max(fwidth(uv.x),fwidth(uv.y))/.11);let a=max(pl(uv.x/.11,.28),pl(uv.y/.11,.28));q.c=mix(vec3f(.018),vec3f(.33,.335,.33)*(.7+.5*nz(uv*.4).g),mix(a,.48,f));q.me=.6*a;q.r=.45;q.ao=mix(.55,1.,a);}
 case 98:{ // 文字。色0白 1黒 2発光
  let g=i32(uv.x)/2;let col=i32(uv.y)/2;let k=glyph(g,vec2f(uv.x-f32(g*2),1-(uv.y-f32(col*2))));if(k<.35){discard;}q.c=select(select(vec3f(.86,.87,.85),vec3f(.03),col==1),vec3f(.75,.93,1.),col==2);q.r=.55;if(col==2){q.em=9.;}}
 case 99:{ // 支保のH形鋼: 赤さびと吹付けのかぶり
  let b=nz(uv*.13+W.xy*.02);let b3=nz(uv*.71);let w=worn(uv,W,n0);q.c=mix(vec3f(.092,.090,.088),vec3f(.150,.082,.050),smoothstep(.34,.74,b.r*.45+b3.g*.25+w.y*.3));q.c=mix(q.c,vec3f(.27,.262,.25),smoothstep(.60,.80,b.g*.6+b3.r*.4)*.55);q.c*=.8+.5*b.b;q.me=.45;q.r=.55+.25*b.r;}
 case 100:{ // 縁石と側溝の蓋
  let b=nz(uv*.17);let sl=step(uv.y,.0)*0.+pl(uv.x/1.2,.93);let t=smoothstep(1.95,2.1,uv.y);q.c=vec3f(.33,.325,.31)*(.7+.5*b.g)*mix(.45,1.,sl);let hz=pl(uv.x/3.,.5)*step(uv.y,.62);q.c=mix(q.c,mix(vec3f(.05),vec3f(.66,.48,.05),1.)*(.6+.6*b.r),hz*.75);q.c*=mix(1.,.5,t);q.r=mix(.75,.25,t*smoothstep(.4,.6,b.b));}
 case 101:{let b=nz(uv*.9+W.xz*.05);q.c=mix(vec3f(.66,.42,.035),vec3f(.13,.11,.10),smoothstep(.56,.66,b.r))*(.75+.4*b.g);q.r=.45;q.me=.1;}
 case 102:{ // 緑の扉・案内板
  let b=nz(uv*.6);q.c=vec3f(.030,.21,.115)*(.75+.5*b.g);q.c=mix(q.c,vec3f(.16,.13,.10),smoothstep(.60,.70,b.r)*.6);q.r=.40;q.me=.1;}
 case 103:{ // 坑口の打放し: 型枠・段継ぎ・雨だれ・こけ・割れの白い析出
  let hx=select(W.x*n0.z-W.z*n0.x,W.x,abs(n0.y)>.7);let u=select(vec2f(hx,W.y),uv,abs(n0.y)>.7);let a=nz(u*.021);let b=nz(u*.12);let c=nz(u*.8);let bd=line_(u.y/1.2,.007)*.6;let l=max(line_(u.x/3.6,.0035),line_(u.y/4.8,.0030));let pd=floor(vec2f(u.x/3.6+.5,u.y/4.8+.5));
  q.c=mix(vec3f(.25,.254,.255),vec3f(.40,.402,.40),smoothstep(.3,.7,a.r))*(.66+.30*h21(pd)+.40*b.g);let s1=nz(vec2f(u.x*.055,u.y*.020)+b.rg*.02).g;let s2=nz(vec2f(u.x*.31,u.y*.045)+c.rg*.01).r;let s=smoothstep(.54,.74,s1*.80+s2*.20)*step(abs(n0.y),.7);q.c=mix(q.c,vec3f(.115,.112,.105),s*.50);q.c=mix(q.c,vec3f(.60,.58,.53),smoothstep(.64,.72,nz(vec2f(u.x*.17+.3,u.y*.028)).b)*.30);q.c=mix(q.c,vec3f(.27,.15,.075),smoothstep(.68,.78,nz(vec2f(u.x*.12+.7,u.y*.02)).r)*.30);
  let up=smoothstep(.5,.9,n0.y);q.c=mix(q.c,vec3f(.23,.17,.115)*(.7+.6*c.g),up*.75);let hol=vec2f(fract(u.x/1.8)-.5,fract(u.y/2.4+.25)-.5)*vec2f(1.8,2.4);let ho=(1-smoothstep(.055,.085+fwidth(u.x),length(hol)))*(1-smoothstep(.03,.15,fwidth(u.x)));q.c*=1-max(l*.72,max(bd*.22,ho*.7));q.r=.84-.12*s;q.n=bump(n0,W,c.r*.016+b.r*.03-l*.05-bd*.02-ho*.05);}
 case 104:{ // 岩: 実物の岩肌+層理+稜の欠け。uv.x=稜からの距離
  let p=i.lp*8.6+i.t.y*31.;let t=triS(0,p,i.ln.xzy,.055);let t2=one_(p*.19+1.3,i.ln);let zH=smoothstep(F.zone.x-700.,F.zone.y,W.x)*(1-smoothstep(F.zone.z-300.,F.zone.z,W.x));
  let ly=p.y+p.x*.25+nz(p.xz*.03).g*3.;let b1=nz(vec2f(ly*.035,i.t.y)).r;let b2=nz(vec2f(ly*.17,.4)).g;var tint=mix(vec3f(1.12,.90,.69),vec3f(1.20,1.06,.88),smoothstep(.40,.60,b1));tint=mix(tint,vec3f(.92,.66,.49),smoothstep(.54,.66,b2)*.7);tint=mix(tint,vec3f(.80,.82,.86),zH);
  q.c=pow(t.rgb,vec3f(1.1))*mix(1.,lum(t2.rgb)*3.1,.55)*tint*1.05*mix(.8,1.1,i.t.x);let bed=1-smoothstep(.0,.10,abs(fract(ly*.31+b2*.8)-.5));q.c*=1-.34*bed;let e=1-smoothstep(.02,.20,uv.x+(t2.w-.5)*.16);let up=smoothstep(.45,.9,n0.y);q.c=mix(q.c,q.c*1.55+vec3f(.035,.028,.02),e*.75);q.c=mix(q.c,vec3f(.30,.225,.15)*tint*.7,up*.35);let cv=smoothstep(.02,.55,dot(n0,V));q.c*=mix(.50,1.,cv);q.ao=mix(.45,1.,sat(t.w*1.5))*mix(1.,.75,bed)*mix(.35,1.,cv);q.r=.90;q.n=bump(n0,W,t.w*.55+t2.w*.16-bed*.20);}
 case 105:{ // 氷: 厚みで青が深まり、奥にひびと気泡、稜は白く欠けて透ける
  let p=i.lp*8.+i.t.y*31.;let nv=sat(dot(n0,V));let f=1-uv.x;let lv=normalize(vec3f(dot(V,normalize(cross(vec3f(0,1,0),n0)+vec3f(1e-4,0,0))),dot(V,vec3f(0,1,0)),nv+.15));var cr=0.;var bb=0.;let wv=(nz(p.xy*.16+p.z*.05).g-.5)*.10;for(var k=0;k<2;k++){let d=.6+f32(k)*1.7;let u=(select(p.zy,p.xy,abs(i.ln.z)>.6)+select(vec2f(0.),p.xz-p.xy,abs(i.ln.y)>.7))-lv.xy/lv.z*d;let a=nz(u*(.030+.017*f32(k))+f32(k)*.37);let ln2=1-smoothstep(.0,.012+.004*f32(k),abs(a.r-.5+wv));cr+=ln2*(.70-.20*f32(k));bb+=smoothstep(.56,.66,a.b)*.20;}
  let t=one_(p*.10,i.ln);let th=sat(uv.x*1.15)*mix(.55,1.,nv);let deep=mix(vec3f(.42,.74,.84),vec3f(.018,.135,.235),sqrt(th));q.c=deep*(.62+.70*t.w)*mix(.75,1.3,h21(vec2f(floor(dot(i.ln,vec3f(9.,17.,5.))*2.),i.t.y*9.)));q.c=mix(q.c,vec3f(.78,.90,.95),sat(cr)*.62);q.c=mix(q.c,vec3f(.70,.84,.90),bb);let fr=smoothstep(.50,.72,nz(p.xz*.07+p.y*.05).g+smoothstep(.35,.95,n0.y)*.30)*.85;let e=(1-smoothstep(.0,.045,uv.x+(t.w-.5)*.07))*smoothstep(.25,.6,nz(p.xy*.11+p.z*.07).b+.12);q.c=mix(q.c,vec3f(.86,.92,.96),max(fr*.70,e*.70));q.r=mix(.07+.10*t.w,.62,max(fr,e*.7));q.n=bump(n0,W,t.w*.18+fr*.05);q.tr=.95*(1-fr*.4);q.c+=vec3f(.02,.06,.07)*(1-smoothstep(.0,.16,uv.x));}
 case 106:{ // 風車の白塗装 uv.y=高さ/半径。赤帯は先端の2本だけ
  let bl=step(500.,uv.x);let nac=step(250.,uv.y)*(1-bl);let r=uv.y;let b=nz(uv*vec2f(.05,.021));let b2=nz(vec2f(uv.x*.13+b.r*.05,uv.y*.013));q.c=vec3f(.74,.745,.735)*(.90+.14*b.g);let red=bl*max(step(39.0,r)*step(r,42.6),step(32.6,r)*step(r,36.0));q.c=mix(q.c,vec3f(.62,.045,.03),red);let dr=smoothstep(.52,.78,b2.g)*(1-bl);q.c=mix(q.c,vec3f(.40,.36,.31),dr*.30);let base=(1-bl)*(1-nac)*(1-smoothstep(1.5,11.,r+b.r*7.));q.c=mix(q.c,vec3f(.27,.24,.18),base*.55);let u=abs(fract(uv.x/2.88-.0)*2.-1.);let le=bl*smoothstep(16.,42.,r)*smoothstep(.58,.70,b2.r*.4+b.b*.5+.12);q.c=mix(q.c,vec3f(.30,.28,.26),le*.55);let l=nac*max(line_(uv.x/2.7,.004),0.);q.c*=1-.5*l;q.r=.34+.18*b.r+.2*base;}
 case 107:{ // 引きちぎれた断面
  let b=nz(uv*3.);q.c=mix(vec3f(.46,.43,.40),vec3f(.10,.06,.04),smoothstep(.45,.6,b.r));q.me=.8;q.r=.34+.3*b.g;q.n=bump(n0,W,b.r*.05);}
 case 108:{q.c=vec3f(.012,.016,.022);q.r=.05;q.me=.1;q.em=0.;let fz=pow(1-sat(dot(n0,V)),3.);q.c+=vec3f(.05,.10,.16)*fz;}
 case 109:{ // ミサイルの胴: 白灰、帯、注意書き、継ぎ目
  let z=i.lp.z;let b=nz(i.lp.xz*2.1);let b2=nz(vec2f(atan2(i.lp.y,i.lp.x)*1.2,z*.7));q.c=vec3f(.66,.67,.665)*(.86+.24*b.g);let R=length(i.lp.xy);let body=step(R,.125);let yb=body*max(step(abs(z+.58),.035),step(abs(z-.66),.022));let bb_=body*step(abs(z+.86),.02);q.c=mix(q.c,vec3f(.72,.45,.03),yb);q.c=mix(q.c,vec3f(.30,.12,.05),bb_);let l=body*max(line_((z+.06)/.36,.008),0.);let st=body*step(abs(z-.05),.11)*pl((z+.2)/.030,.45)*step(abs(atan2(i.lp.y,i.lp.x)-1.0),.34);q.c=mix(q.c,vec3f(.06),st*.8);q.c*=1-.5*l;q.c=mix(q.c,vec3f(.16,.13,.11),smoothstep(.7,1.5,z)*smoothstep(.45,.62,b2.r)*.8);q.r=.33+.15*b.r;q.me=.15;}
 case 110:{ // 噴流の奥
  q.c=mix(vec3f(.25,.60,1.),vec3f(1.,.55,.25),step(abs(i.t.z-1.),.0)*0.);let r=pl(uv.y/.34,.62);q.em=3.2+4.*r;}
 case 115:{q.c=vec3f(.93,.97,1.);q.em=15.;}
 case 116:{q.c=vec3f(.10,.80,.36);q.em=1.6;}
 case 117:{let f=.25+.75*smoothstep(.2,.9,sin(tm*2.4+W.x*.011));q.c=vec3f(1.,.055,.02);q.em=2.+16.*f;}
 case 118:{let b=nz(uv*.8);q.c=vec3f(.022,.023,.024)*(.7+.7*b.g);q.c=mix(q.c,vec3f(.13,.115,.10),smoothstep(.3,1.,n0.y)*.5);q.r=.62;}
 case 119:{ // 布の送風管: しわと継ぎ輪
  let a=nz(vec2f(uv.x*.12,uv.y*.35));let b=nz(uv*.5);q.c=vec3f(.62,.40,.045)*(.62+.6*a.g);q.c=mix(q.c,vec3f(.13,.11,.09),smoothstep(.5,.72,b.r)*.45);q.r=.58;q.n=bump(n0,W,a.r*.16+b.g*.03);q.tr=.25;}
 default:{q.c=vec3f(1,0,1);}}
 return q;}
`;
// ---- 樹木: 枝の1本ずつに葉の透かし模様を持つ針葉樹。近・中・遠の3段を網点で受け渡す ----
export const FLORA2=COMMON+GB+/*wgsl*/`
@group(1)@binding(0)var<storage,read> T:array<vec4f>;
@group(1)@binding(1)var<storage,read> Vi:array<u32>;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)k:vec4f,@location(3)uv:vec2f,@location(4)c:vec4f,@location(5)q:vec4f,@location(6)@interpolate(flat)l:vec2f};
fn nz(p:vec2f)->vec4f{let a=dpdx(p);let b=dpdy(p);return textureSampleLevel(tNoise,sR,p,9.1+.25*log2(max(dot(a,a)*dot(b,b),1e-24)));}
fn sway(w:vec3f,h:f32,t:f32,id:f32)->vec3f{let a=t*1.6+id*6.28;let g=textureSampleLevel(tNoise,sR,w.xz*.002+t*.02,0.).r;return vec3f(sin(a)+g*2.,0,cos(a*.83))*h*h*.0011*(.6+g*2.);}
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->VO{let t=T[Vi[k]];let r=fract(t.w*37.7)*6.283;let c=cos(r);let s=sin(r);let S=t.w;let sq=.84+.36*fract(t.w*91.3);let tall=.90+.26*fract(t.w*17.9);let l=vec3f((p.x*c-p.z*s)*sq,p.y*tall,(p.x*s+p.z*c)*sq)*S;let w=t.xyz+l;let id=fract(t.w*13.1);
 var o:VO;let a=w+sway(t.xyz,l.y,F.cam.w,id)-F.cam.xyz;let b=w+sway(t.xyz,l.y,F.cam.w-F.pcam.w,id)-F.pcam.xyz;o.p=F.vp*vec4f(a,1);o.w=w;o.n=vec3f(n.x*c-n.z*s,n.y,n.x*s+n.z*c);let D=length(t.xyz-F.cam.xyz);let lod=floor(uv.y*.5+.001);o.k=vec4f(n.w,id,p.y,D);o.uv=vec2f(uv.x,uv.y-lod*2.);o.l=vec2f(lod,smoothstep(115.,145.,D)+smoothstep(430.,500.,D));o.c=F.vpn*vec4f(a,1);o.q=F.pvp*vec4f(b,1);return o;}
@fragment fn fs(i:VO)->GO{let h=ign(i.p.xy);let f=i.l.y;if(i.l.x<.5){if(h<f){discard;}}else if(i.l.x<1.5){if(f<1.){if(h>=f){discard;}}else if(h<f-1.){discard;}}else if(h>=f-1.){discard;}
 let g=nz(i.w.xz*.21+i.w.y*.17);var n=normalize(i.n);var c:vec3f;var tr=.55;var ao=1.;var r=.82;let zH=smoothstep(F.zone.x+200.,F.zone.y,i.w.x)*(1-smoothstep(F.zone.z,F.zone.w,i.w.x));let sl=smoothstep(135.,330.,i.w.y+(i.k.y-.5)*110.+(g.r-.5)*60.)*zH;
 if(i.k.x<-.2){ // 幹と枯れ枝
  let b=nz(vec2f(i.uv.x*2.5+i.k.y,i.w.y*.31+i.uv.x*.4));c=mix(vec3f(.058,.044,.035),vec3f(.150,.120,.098),smoothstep(.35,.65,b.g))*mix(1.,.62,smoothstep(9.,2.,i.k.z)*.6);if(i.k.x>-.8){c=vec3f(.20,.185,.165)*(.7+.6*b.g);}tr=0.;c=mix(c,vec3f(.82,.87,.93),sl*smoothstep(.45,.8,n.y+b.r*.4)*.9);ao=mix(.45,1.,smoothstep(.0,8.,abs(i.k.z-8.)));}
 else{ // 葉: 軸から斜め前へ伸びる小枝と針葉
  let u=abs(i.uv.x);let v=i.uv.y;let far=smoothstep(.10,.55,max(fwidth(i.uv.x),fwidth(v))*7.);let N=select(11.,6.,i.l.x>1.5);let q=v*N-u*3.1;let id=floor(q);let jg=h21(vec2f(id+sign(i.uv.x)*17.,floor(i.k.y*90.)));let env=(1-pow(v,2.6))*mix(.55,1.,smoothstep(.0,.35,v))*(.62+.42*jg);
  let tw=abs(fract(q)-.5)*2.;let nd=nz(vec2f(q*.5,u*1.9)+i.k.y).g;var cov=1-smoothstep(.42,.86,tw+.45*u/max(env,.05)*.6+(nd-.5)*1.7);cov=mix(cov,.70,far);cov*=1-smoothstep(env*.90,env*1.02+.02,u);cov=max(cov,(1-smoothstep(.02,.05,u))*step(v,.94));if(cov<mix(.42,h*.72+.05,far)){discard;}
  let o_=sat(i.k.x);let id2=i.k.y;c=mix(vec3f(.026,.046,.022),vec3f(.082,.118,.046),sat(o_*.75+(nd-.5)*.8+v*.22));c*=mix(vec3f(.78,.98,.92),vec3f(1.30,1.10,.66),id2*id2);c=mix(c,vec3f(.17,.105,.045),smoothstep(.64,.72,g.b+(.5-o_)*.12)*.55);c=mix(c,vec3f(.060,.045,.032),(1-smoothstep(.02,.045,u))*(1-far)*.8);
  ao=mix(.30,1.,o_)*mix(.8,1.,1-tw*(1-far)*.5);let s=sl*smoothstep(.10,.62,n.y+(g.g-.5)*1.0+(1-tw)*.12)*mix(.35,1.,o_);c=mix(c,vec3f(.80,.86,.93),sat(s*1.1));r=mix(r,.60,s);tr*=1-s*.6;n=normalize(n+vec3f(g.r-.5,(g.g-.5)*.6,g.b-.5)*mix(1.3,.5,far));}
 return pack(c,ao,n,r,0.,0.,tr,0.,vel(i.c,i.q));}
`;
// 種類(3)×近さ(2)+遠景+影 の8つの束へ仕分ける
export const CULL2=COMMON+/*wgsl*/`
struct D{n:u32,c:atomic<u32>,f:u32,b:i32,s:u32};
@group(1)@binding(0)var<storage,read> T:array<vec4f>;
@group(1)@binding(1)var<storage,read_write> V:array<u32>;
@group(1)@binding(2)var<storage,read_write> d:array<D,8>;
fn put(b:u32,g:u32){let i=atomicAdd(&d[b].c,1u);V[b*(arrayLength(&V)/8u)+i]=g;}
@compute @workgroup_size(128)fn main(@builtin(global_invocation_id)g:vec3u){let N=arrayLength(&T);if(g.x>=N){return;}let t=T[g.x];let r=t.xyz+vec3f(0,8,0)-F.cam.xyz;let D2=length(t.xyz-F.cam.xyz);if(D2>5200.||cave(t.xyz+vec3f(0,6,0))>.4){return;}let c=F.vpn*vec4f(r,1);let m=14.*2.;if(c.w<-20.||abs(c.x)>c.w+m*1.6||abs(c.y)>c.w+m*2.){return;}
 let h=fract(t.w*71.3);let k=select(select(0u,1u,h>.52),2u,h>.93);if(D2<145.){put(k,g.x);}if(D2>115.&&D2<500.){put(3u+k,g.x);}if(D2>430.&&!(D2>2600.&&fract(t.w*53.1)<(D2-2600.)/4200.)){put(6u,g.x);}if(D2<540.){put(7u,g.x);}}
`;
