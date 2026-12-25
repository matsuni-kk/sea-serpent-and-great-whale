// 街と橋の材質(番号50〜79)。i.t=(棟番号,様式番号,0,0)。奇数の棟は進行方向の右側、偶数は左側。
import{STY_WGSL}from'./citystyle.js';
export const CITY=STY_WGSL+/*wgsl*/`
struct CM{c:vec3f,r:f32,me:f32,em:f32,ao:f32,tr:f32,n:vec3f};
// 街路の向き。海上都市の前半はゆるく曲がり、後半は直線
fn cAxis(x:f32)->vec2f{let t=1-sat((x-20487.)/978.);let a=-.256-.274*(1-pow(t,1.56));return vec2f(cos(a),sin(a));}
// 反射した先の街並み。向かいの棟の列を2枚の面として置き、階の縞と日なた・日かげを返す。返り値は空の写り込みへ掛ける色
fn cStreet(w:vec3f,R:vec3f,n:vec3f,id:f32)->vec3f{let ax=cAxis(w.x);let ay=vec2f(-ax.y,ax.x);let lat=dot(n.xz,ay);let odd=(id-2*floor(id*.5))>.5;let canal=select(lat>.7,lat<-.7,odd);
 let nh=normalize(n.xz+vec2f(1e-5));let tg=vec2f(nh.y,-nh.x);let rn=max(dot(R.xz,nh),.035);var D=select(44.,152.,canal);var col=vec3f(1);let lit=sat(dot(-nh,normalize(F.sun.xz))*1.3);
 for(var k=0;k<2;k++){let t=D/rn;let h=w+R*t;if(h.y<0.){let tw=w.y/max(-R.y,.01);return mix(vec3f(.10,.17,.19),vec3f(.24,.30,.32),sat(tw/400.));}
  let q=dot(h.xz,tg)/(78.+f32(k)*17.)+f32(k)*.41+D*.013;let ix=floor(q);let f=abs(fract(q)-.5);let r=h21(vec2f(ix,D*.1+f32(k)*7.));let r2=h21(vec2f(ix*1.7+3.,D));let Ht=(55.+250.*r*r)*(1.+.45*f32(k));let so=.6+t*.012;
  let in_=smoothstep(.41,.39,f)*smoothstep(Ht+so,Ht-so,h.y);
  if(in_>.001){let fl=h.y/3.9;let ff=max(fwidth(fl),1e-3);let st=mix(smoothstep(.30,.42,abs(fract(fl)-.5)),.32,sat(ff*2.2-.4));let sh=smoothstep(-6.,10.,h.y-(30.+190.*fract(r2*7.3)));let L=lit*sh;
   let wall=mix(vec3f(.62,.60,.56),vec3f(.34,.29,.25),step(.62,r2))*mix(.42,1.55,L)*mix(vec3f(.80,.92,1.10),vec3f(1.12,1.,.84),L);let gls=vec3f(.20,.26,.31)*mix(.7,1.15,L);
   let c=mix(gls,wall,mix(st,.45,sat((t-250.)/600.)));let hz=1-exp(-t*.0006);return mix(col,mix(c,vec3f(.75),hz),in_);}
  D+=58.;}
 return col;}
// 窓1枚。段差のない素のガラス面。室内・ブラインド・写り込みを1つの反射率つきの色へまとめる
fn cGlass(uv:vec2f,i:VO,n0:vec3f,far:f32)->CM{let st=i32(i.t.y);let A=CST[st*4];let B=CST[st*4+1];let G=CST[st*4+2];let id=i.t.x;
 let cu=uv/A.xy;let ce=floor(cu);let fr=fract(cu);let r1=h21(ce+id*vec2f(.37,1.71));let r2=h21(ce.yx*1.31+id*.77);let v=normalize(i.w-F.cam.xyz);let tg=normalize(vec3f(n0.z,0,-n0.x)+vec3f(1e-5,0,0));
 // 1枚ごとの取付けの傾きと、階ごとのゆるい波
 let wv=textureSampleLevel(tNoise,sR,vec2f(uv.x*.021+id*.13,ce.y*.317),1.).rg-.5;let wx=textureSampleLevel(tNoise,sR,uv*vec2f(.33,.19)+id*.21,1.).rg-.5;let tl=(vec2f(r1,r2)-.5)*.011*(1-far*.75)+wv*.020*(1-far*.4)+wx*.012*(1-far);let n=normalize(n0+tg*tl.x+vec3f(0,1,0)*tl.y);
 let R=reflect(v,n);let nv=abs(dot(v,n));let F0=B.z;let Fr=F0+(1-F0)*pow(1-nv,5.);let refl=cStreet(i.w,R,n0,id)*mix(G.rgb,vec3f(1),.25+.6*pow(1-nv,3.))*Fr;
 // 室内。2〜3窓で1部屋。奥行きは6mほど
 var I=vec3f(.050,.052,.052);let rw=2.+floor(h21(vec2f(id,ce.y*3.1))*2.);let room=vec2f(floor(cu.x/rw),ce.y);let h=h21(room+id*3.3);let occ=step(.42,h);
 let bd=h21(vec2f(floor(cu.x/rw)*7.1+ce.y*13.7,id));let blk=select(0.,.25+.75*fract(bd*9.7),bd<B.w);
 if(far<.8){let d=vec3f(dot(v,tg)*1.,v.y,max(-dot(v,n0),.02));let W=rw*A.x;let Hh=A.y;let D=5.+3.*h;let p=vec3f((cu.x/rw-room.x)*W,fr.y*Hh,0.);
  let tx=(select(0.,W,d.x>0.)-p.x)/select(d.x,1e-4*sign(d.x+1e-6),abs(d.x)<1e-4);let ty=(select(0.,Hh,d.y>0.)-p.y)/select(d.y,1e-4*sign(d.y+1e-6),abs(d.y)<1e-4);let tz=D/d.z;let t=min(tx,min(ty,tz));let q=p+d*t;let dk=exp(-q.z*.42);
  var c=vec3f(.30,.29,.27);var lamp=0.;if(t==ty){if(d.y>0.){c=vec3f(.42);let lx=abs(fract(q.x/2.4)-.5);let lz=abs(fract(q.z/2.6+.2)-.5);lamp=step(lx,.10)*step(lz,.36)*occ;}else{c=vec3f(.12,.115,.11);}}else if(t==tz){c=mix(vec3f(.34,.32,.29),vec3f(.20,.24,.27),h);c*=.75+.5*step(.5,fract(q.x*.8+h*5.))*step(q.y,1.9);}
  I=mix(I,c*(.10+.42*dk)*mix(.55,1.,occ)+vec3f(1.,.90,.74)*lamp*.42,1-far*1.2);}
 if(st==13){I=I*2.1+vec3f(.050,.042,.030);}
 let sl=mix(.5,step(.35,fract(uv.y*9.)),sat(1-fwidth(uv.y)*18.));let bc=vec3f(.44,.43,.40)*(.62+.38*sl);I=mix(I,bc,step(1-blk,fr.y)*.85);
 var o:CM;let T=(1-Fr)*G.rgb*mix(1.,.9,F0);let dif=I*T;let s=dif+refl;let l=lum(refl)/max(lum(s),1e-4);o.c=s;o.me=l;o.r=mix(.05+.03*r2,.16,far);o.em=0.;o.ao=1.;o.tr=0.;o.n=n;return o;}
// 枠・柱・腰壁の色。雨だれは縦へ、縁は明るく擦れる
fn cFrame(uv:vec2f,i:VO,n:vec3f,g:vec4f,g2:vec4f)->CM{let st=i32(i.t.y);let G=CST[st*4+2];let Q=CST[st*4+3];let id=i.t.x;var o:CM;let tone=.90+.20*h21(vec2f(id,3.7));let s=textureSample(tNoise,sR,vec2f(uv.x*.55+id*.3,uv.y*.021)).g;
 var c=Q.rgb*tone*(.90+.18*g.g);let rust=smoothstep(.52,.80,s)*(1-Q.w);c*=mix(1.,.72,rust);
 if(st==7){c=mix(c,vec3f(lum(c))*vec3f(1.25,1.0,.80),.38+.42*h21(vec2f(id,9.1)));let bx=vec2f(uv.x/.25+.5*floor(uv.y/.085),uv.y/.085);let fd=sat(1-fwidth(bx.y)*1.6);let b=h21(floor(bx)+id);let m=max(step(.90,fract(bx.x)),step(.84,fract(bx.y)));c*=mix(1.,mix(.74+.5*b,1.45,m),fd);}
 if(st==6){let bx=vec2f(uv.x/1.6+.5*floor(uv.y/.95),uv.y/.95);let fd=sat(1.3-fwidth(bx.y)*3.);let b=h21(floor(bx)+id);let m=max(step(.985,fract(bx.x)),step(.975,fract(bx.y)));c*=mix(1.,(.90+.2*b)*(1-.45*m),fd);}
 o.c=c;o.r=sat(G.w+.16*(g2.r-.5)+.1*rust);o.me=Q.w;o.em=0.;o.ao=1.;o.tr=0.;o.n=n;return o;}
// 樹種ごとの葉の色。0けやき 1しなのき 2細い木 3株立ち。1本ごとに少し変える
fn cLeaf(sp:i32,id:f32)->vec3f{let c=select(select(select(vec3f(.090,.118,.036),vec3f(.064,.096,.038),sp==1),vec3f(.076,.102,.034),sp==2),vec3f(.110,.128,.042),sp==3);let h=fract(id*.371);let w=mix(vec3f(1),mix(vec3f(1.42,1.10,.62),vec3f(.80,.95,.85),step(.55,h)),step(.35,h)*.55);return c*w*(.85+.3*fract(id*.173));}
// 葉の房の模様。小さな葉を2重の升目に散らす。x=葉のある所 y=葉ごとの乱数 z=葉の中心線からの離れ
fn leafPat(p:vec2f,N:f32,sd:f32)->vec3f{var o=vec3f(0);for(var k=0;k<2;k++){let q=p*N+vec2f(f32(k)*.47+sd,f32(k)*.53);let c=floor(q);let h=h21(c+f32(k)*17.+sd*3.1);let h2=h21(c.yx*1.7+f32(k)*5.+sd);let e=(c+.5-vec2f(f32(k)*.47+sd,f32(k)*.53))/N-.5;
  if(length(e)>.46*(.72+.40*h)){continue;}let a=atan2(e.y,e.x)+(h2-.5)*1.9;let f=q-c-.5-(vec2f(h,h2)-.5)*.30;let x=(f.x*cos(a)+f.y*sin(a))/.56;let y=-f.x*sin(a)+f.y*cos(a);let w=.27*(1-x*x)*(1.-.28*x);if(abs(x)<1.&&abs(y)<w){o=vec3f(1.,h2,abs(y)/w);}}return o;}
fn cTide(c0:vec3f,y:f32,p:vec3f)->vec4f{let q=textureSample(tNoise,sR,vec2f((p.x+p.z)*.043,p.y*.09));let w=y+(q.r-.5)*1.3;var c=c0;let salt=smoothstep(1.7,2.0,w)*(1-smoothstep(2.1,3.0,w));c=mix(c,vec3f(.56,.55,.50),salt*.35*q.g);let wet=1-smoothstep(1.3,1.95,w);c*=mix(1.,.40,wet);let al=1-smoothstep(.55,1.25,w+(q.b-.5)*.8);c=mix(c,mix(vec3f(.030,.050,.018),vec3f(.075,.085,.035),q.g),al*.92);return vec4f(c,max(wet,al));}
fn cityM(m:i32,i:VO,ni:vec3f)->CM{
 var n=ni;let uv=i.uv;let at=i32(i.t.y);let id=i.t.x;var o:CM;o.c=vec3f(.5);o.r=.6;o.me=0.;o.em=0.;o.ao=1.;o.tr=0.;o.n=n;let D=length(i.w-F.cam.xyz);
 let g=textureSample(tNoise,sR,uv*.019+id*.071);let g2=textureSample(tNoise,sR,uv*.13+id*.03);let g3=textureSample(tNoise,sR,vec2f(uv.x*.21,uv.y*.013)+id*.07);
 let inCity=step(F.zone.w-700.,i.w.x);let hao=mix(1.,mix(.50,1.,smoothstep(2.,120.,i.w.y)),inCity);
 if(m==50){ // 遠景の外壁。段差のある格子を、見る角度ごとの見え方で1画素へ平均する
  let A=CST[at*4];let B=CST[at*4+1];let cx=uv/A.xy;let fw=max(fwidth(cx.x),fwidth(cx.y));let far=smoothstep(.10,.55,fw);let v=normalize(i.w-F.cam.xyz);let tg=normalize(vec3f(n.z,0,-n.x)+vec3f(1e-5,0,0));let nv=max(-dot(v,n),.06);
  let px_=clamp(B.x*dot(v,tg)/nv,-A.x*.8,A.x*.8);let py_=clamp(B.y*v.y/nv,-A.y*.7,A.y*.7);let mw=A.z+abs(px_);let sh=A.w+abs(py_);
  let vb=pl(cx.x+(A.z*.5+max(px_,0.))/A.x,min(mw/A.x,1.));let hb=pl(cx.y+max(py_,0.)/A.y,min(sh/A.y,1.));let f=max(vb,hb);
  var q=cGlass(uv,i,n,far);let fr=cFrame(uv,i,n,g,g2);
  let sd=B.x*.5/A.x+B.y*.5/A.y;q.ao=1-.35*sat(sd*1.6);o=q;o.c=mix(q.c,fr.c*mix(1.,.80,sat(sd)),f);o.r=mix(q.r,fr.r,f);o.me=mix(q.me,fr.me,f);o.ao=mix(q.ao,1.,f)*hao;o.n=normalize(mix(q.n,n,f));}
 else if(m==51){let fw=max(fwidth(uv.x)/CST[at*4].x,fwidth(uv.y)/CST[at*4].y);o=cGlass(uv,i,n,smoothstep(.10,.55,fw));let A=CST[at*4];let e=abs(fract(uv/A.xy+.5)-.5)*A.xy;let gk=1-smoothstep(.0,max(.02,fwidth(uv.x)),e.x-A.z*.5-.035);o.c=mix(o.c,vec3f(.03),gk);o.me*=1-gk;
  let up=fract(uv.y/A.y)*A.y;o.ao=hao*mix(.62,1.,smoothstep(0.,.5,A.y-up)*smoothstep(0.,.35,e.x-A.z*.5+.1));}
 else if(m==52){o=cFrame(uv,i,n,g,g2);o.ao=hao;}
 else if(m==53){ // 打放し・プレキャストのコンクリート。at: 0灰 1砂色 2濃灰 3白 / +8=海ぎわ
  let k=at&7;var c=select(select(select(vec3f(.40,.392,.372),vec3f(.50,.455,.385),k==1),vec3f(.235,.235,.232),k==2),vec3f(.61,.605,.585),k==3);
  let jx=line_(uv.x/3.6,.004);let jy=line_(uv.y/2.7,.005);let hp=abs(fract(uv/vec2f(1.2,.9)+.5)-.5)*vec2f(1.2,.9);let hole=(1-smoothstep(.022,.034,length(hp)))*sat(1.4-fwidth(uv.x)*30.);let cast_=h21(floor(uv/vec2f(3.6,2.7))+id);
  c*=(.78+.38*g.g)*(.90+.2*g2.r)*(.93+.14*cast_);let sk=smoothstep(.48,.78,g3.b)*step(abs(n.y),.6);c*=mix(1.,.62,sk);c=mix(c,c*vec3f(1.10,.92,.74),smoothstep(.62,.82,g3.r)*.5*step(abs(n.y),.6));let top=smoothstep(.7,.95,n.y);c*=mix(1.,.80+.3*g2.g,top);
  c*=1-.42*max(jx,jy);c*=1-.6*hole;o.r=.84-.12*sk;o.n=bump(n,i.w,g2.r*.018-max(jx,jy)*.03-hole*.03);if(at>=8){let q=cTide(c,i.w.y,i.w);c=q.rgb;o.r=mix(o.r,.22,q.a);}o.c=c;o.ao=hao;}
 else if(m==54){ // 舗装。0花崗岩 1板張り 2ブロック 3芝
  var c=vec3f(.42,.405,.38);var j=0.;if(at==0){let b=floor(uv/vec2f(1.2,.6));j=max(line_(uv.x/1.2,.006),line_(uv.y/.6,.010));c=mix(vec3f(.36,.35,.335),vec3f(.47,.45,.42),h21(b))*(.88+.25*g.g);c=mix(c,vec3f(.22,.215,.21),step(.86,fract(uv.x/9.6))*.8);}
  else if(at==1){j=line_(uv.y/.15,.06);let b=floor(uv.y/.15);c=mix(vec3f(.27,.20,.145),vec3f(.40,.33,.26),h21(vec2f(b,floor(uv.x/3.+h21(vec2f(b,1.))))))*(.85+.3*g2.g);}
  else if(at==2){let b=vec2f(uv.x/.4+.5*floor(uv.y/.2),uv.y/.2);j=max(line_(b.x,.03),line_(b.y,.05));c=mix(vec3f(.33,.24,.20),vec3f(.44,.35,.30),h21(floor(b)));}
  else{c=mix(vec3f(.070,.105,.030),vec3f(.135,.165,.055),g2.g)*(.8+.5*g.r);o.tr=.35;}
  let st=smoothstep(.60,.78,g.b);c*=mix(1.,.72,st)*(1-j*.45);o.c=c;o.r=mix(.78,.52,st);o.n=bump(n,i.w,-j*.02);o.ao=hao;}
 else if(m==55){ // 道路 uv=(進む向き,横)。0:4車線 1:2車線 2:横断歩道 3:駐車場 4:橋の床 5:砕石の軌道
  var c=vec3f(.064,.064,.066)*(.80+.5*g2.g)*(.85+.4*g.r);var p=0.;let y=uv.y;let ew=fwidth(y)+.002;let ln=fwidth(uv.x)+.002;
  if(at==0){p=max(1-smoothstep(.06,.06+ew,abs(abs(y)-6.7)),(1-smoothstep(.06,.06+ew,abs(abs(y)-3.45)))*smoothstep(0.,ln,.5-abs(fract(uv.x/10.)-.5)-.2));let yl=1-smoothstep(.05,.05+ew,abs(abs(y)-.14));c=mix(c,vec3f(.60,.42,.06),yl*.85);c*=1-.22*(1-smoothstep(.2,.7,abs(abs(abs(y)-5.1)-.8)))-.22*(1-smoothstep(.2,.7,abs(abs(abs(y)-1.75)-.8)));}
  else if(at==1){p=max(1-smoothstep(.06,.06+ew,abs(abs(y)-3.4)),(1-smoothstep(.06,.06+ew,abs(y)))*smoothstep(0.,ln,.5-abs(fract(uv.x/8.)-.5)-.2));c*=1-.24*(1-smoothstep(.2,.7,abs(abs(abs(y)-1.75)-.8)));}
  else if(at==2){p=pl(y/.95,.5);}
  else if(at==3){p=max(pl(uv.x/2.5+.02,.045)*smoothstep(.0,.05,2.4-abs(abs(y)-5.2)),1-smoothstep(.05,.05+ew,abs(abs(y)-7.6)));}
  else if(at==4){p=max(1-smoothstep(.07,.07+ew,abs(abs(y)-5.1)),(1-smoothstep(.07,.07+ew,abs(y)))*step(abs(fract(uv.x/12.)-.5),.25));c*=1-.24*(1-smoothstep(.2,.7,abs(abs(abs(y)-2.6)-.85)));let jt=line_(uv.x/24.,.004);c=mix(c,vec3f(.02),jt);}
  else if(at==5){c=mix(vec3f(.15,.14,.125),vec3f(.30,.28,.25),textureSample(tNoise,sR,uv*1.9).g)*(.8+.4*g.g);let sl=pl(uv.x/.65,.40)*step(abs(y),1.3);c=mix(c,vec3f(.33,.32,.30),sl*.8);}
  let pt=line_(uv.x/13.+floor(y/3.5)*.37,.002);c*=1-pt*.4;let mh=length(vec2f(fract(uv.x/31.)*31.-7.,abs(y)-1.8));c=mix(c,vec3f(.10,.095,.09),1-smoothstep(.34,.38,mh));
  c=mix(c,vec3f(.62,.62,.59),p*(.55+.45*g2.r)*step(float_ok(at),.5));o.c=c;o.r=mix(.86,.55,smoothstep(.55,.75,g.b));o.ao=hao;}
 else if(m==56){ // 屋上。0砂利 1白い防水 2黒い防水 3緑化 4ヘリポート 5敷石
  var c=vec3f(.30,.295,.28)*(.75+.5*textureSample(tNoise,sR,uv*1.7).g);o.r=.92;var h=0.;let pond=smoothstep(.56,.70,g.b*.7+g2.b*.3);
  if(at==1){let l=max(line_(uv.x/2.,.010),line_(uv.y/14.,.002));c=vec3f(.55,.55,.53)*(.80+.3*g.g)*(1-l*.35);o.r=.62;h=l*.01;}
  else if(at==2){let l=line_(uv.x/1.05,.02);c=vec3f(.10,.10,.102)*(.75+.6*g.g)*(1-l*.3);o.r=.78;}
  else if(at==3){c=mix(vec3f(.075,.105,.035),vec3f(.17,.165,.07),g2.g)*(.8+.5*g.r);o.tr=.3;}
  else if(at==4){let R=length(uv);c=vec3f(.105,.13,.115)*(.85+.3*g2.g);let e=fwidth(R)+.01;let ringw=1-smoothstep(.22,.22+e,abs(R-8.6));let ri=1-smoothstep(.16,.16+e,abs(R-5.2));let u=abs(uv);let H=max(step(abs(u.x-1.55),.38)*step(u.y,2.4),step(u.x,1.6)*step(u.y,.36));c=mix(c,vec3f(.70,.70,.68),max(ringw,H)*.9);c=mix(c,vec3f(.68,.46,.05),ri*.9);o.r=.75;}
  else if(at==5){let l=max(line_(uv.x/.6,.014),line_(uv.y/.6,.014));c=mix(vec3f(.33,.32,.31),vec3f(.43,.42,.40),h21(floor(uv/.6)))*(.85+.3*g.g)*(1-l*.4);o.r=.85;}
  if(at!=3){c*=mix(1.,.55,pond);o.r=mix(o.r,.20,smoothstep(.70,.80,g.b*.7+g2.b*.3)*.7);}o.c=c;}
 else if(m==57){ // 機械室のルーバー
  let l=pl(uv.y/.30,.55);let ps=pl(uv.x/3.+.02,.04);let fd=sat(1-fwidth(uv.y)*2.4);let G=CST[at*4+3];let b=mix(vec3f(.20,.205,.21),G.rgb,select(.45,1.,at==18));c_set(&o,mix(b*.20,b,l)*(.85+.3*g.g));o.c=mix(o.c,b*1.1,ps);o.r=.48;o.me=.35;o.n=normalize(n+vec3f(0,.55*(fract(uv.y/.30)/.55-.5)*l*fd,0));o.ao=hao*mix(.75,1.,l);}
 else if(m==58||m==59){ // 塗装。59は橋の鋼材で、継手から錆が垂れる
  let P=CPA[at];var c=P.rgb*(.88+.22*g.g);o.r=P.w+.14*(g2.r-.5);o.me=CPM[at];
  if(m==59){let l=line_(uv.y/9.,.004);let ed=smoothstep(.60,.80,g3.r)*step(abs(n.y),.75);c*=mix(1.,.70,ed);let ru=smoothstep(.64,.80,textureSample(tNoise,sR,vec2f(uv.x*.9,uv.y*.05)+id*.17).b*.75+g2.b*.25);c=mix(c,vec3f(.21,.085,.035),ru*.75);o.r=mix(o.r,.85,ru);c*=1-l*.4;c*=mix(1.,.72,smoothstep(-.2,-.9,n.y)*g.g);}
  o.c=c;o.ao=mix(1.,hao,.8);}
 else if(m==60){c_set(&o,vec3f(.56,.57,.57)*(.85+.3*g3.g));o.r=.42;o.me=.1;}
 else if(m==61){o.c=vec3f(1.,.07,.03);o.em=9.+22.*pow(.5+.5*sin(F.cam.w*2.6+id*1.7),3.);}
 else if(m==62){let q=at;c_set(&o,select(select(vec3f(.90,.95,1.),vec3f(1.,.42,.12),q==1),vec3f(.25,.75,1.),q==2));o.em=3.4;o.r=.4;}
 else if(m==63){o.c=vec3f(1.,.86,.66);o.em=2.2;}
 else if(m==67){c_set(&o,vec3f(.024,.024,.026)*(.8+.6*g2.g));o.r=.80;let q=cTide(o.c,i.w.y,i.w);o.c=mix(o.c,q.rgb,.8);o.r=mix(.8,.3,q.a);}
 else if(m==68){ // 船体。喫水線から下は赤い船底塗料、上は塗装色
  let P=CPA[at];let y=uv.y;var c=P.rgb*(.90+.2*g.g);c=mix(c,vec3f(.70,.70,.68),1-smoothstep(.05,.07,abs(y-.42)));c=mix(vec3f(.24,.045,.03),c,smoothstep(.27,.30,y));c*=mix(1.,.66,smoothstep(.55,.8,g3.g));o.c=c;o.r=.26+.2*g2.r;}
 else if(m==71){ // 岸壁の材料。0石積み(4=窪みの奥) 1鋼矢板 2木
  var c=vec3f(0);var j=0.;if(at==1){let r1=smoothstep(.35,.70,g3.r*.6+g2.g*.4);c=mix(vec3f(.085,.082,.080),vec3f(.205,.100,.050),r1)*(.8+.4*g.g);let sk=smoothstep(.55,.8,textureSample(tNoise,sR,vec2f(uv.x*.7,uv.y*.05)).b);c=mix(c,vec3f(.25,.115,.05),sk*.6);j=line_(uv.x/1.4,.012);c*=1-.6*j;o.r=.72;o.me=.15;}
  else if(at==2){let row=floor(uv.y/.34+.5);let gr=textureSample(tNoise,sR,vec2f(uv.x*.06,uv.y*1.7)+row*.37).r;c=mix(vec3f(.17,.135,.10),vec3f(.30,.265,.22),gr)*(.75+.4*g3.g);j=line_(uv.x/5.2+row*.5,.003);c*=1-.6*j;o.r=.86;}
  else{let q=uv/vec2f(1.24,.50);let row=floor(q.y);let x=q.x+.5*(row-2.*floor(row*.5))+.18*h21(vec2f(row,3.));let hb=h21(vec2f(floor(x),row)+3.);let hc=h21(vec2f(floor(x)*1.7,row+9.));c=mix(vec3f(.30,.275,.235),vec3f(.46,.42,.35),hb)*(.72+.45*g.g)*(.88+.24*g2.r);c=mix(c,c*vec3f(1.12,.93,.76),step(.72,hc)*.7);let jx=line_(x,.011);let jy=line_(q.y,.026);j=max(jx,jy);c*=1-.55*j;let sk=smoothstep(.50,.80,g3.b);c*=mix(1.,.62,sk);o.r=.88;if(at==4){c*=.42;}o.n=bump(n,i.w,(g2.r*.03+hb*.012-j*.035)*sat(1.5-fwidth(uv.y)*9.));}
  let q=cTide(c,i.w.y,i.w);o.c=q.rgb;o.r=mix(o.r,.24,q.a);o.ao=hao*select(1.,.55,at==4);}
 else if(m==70){ // 樹冠の芯(遠景と植込みの中身)。葉むらの明暗だけを残す
  let nw=abs(n);let pp=select(select(i.w.xy,i.w.zy,nw.x>nw.z),i.w.xz,nw.y>.75);let q=textureSample(tNoise,sR,pp*.10+id*.37);let q2=textureSample(tNoise,sR,pp*.31+id*.21);let t=sat((q.g*.55+q2.r*.45-.34)*3.2);let up=.5+.5*n.y;o.c=cLeaf(at&3,id)*mix(.50,1.18,t)*mix(.62,1.08,up);o.n=normalize(n+(vec3f(q.r,q2.g,q2.b)-.5)*1.6);o.r=.75;o.tr=.45;o.ao=mix(hao,1.,.45)*mix(.45,.95,t*.6+up*.4);}
 else if(m==69){ // 鋼管杭
  let q=cTide(mix(vec3f(.20,.20,.195),vec3f(.24,.11,.05),smoothstep(.42,.66,g3.g)),i.w.y,i.w);c_set(&o,q.rgb);o.r=mix(.7,.25,q.a);o.ao=.8;}
 return o;}
// 向こうが透ける材質(葉・網・手すり)。切り抜きを使うのはこの経路だけ
fn cityA(m:i32,i:VO,ni:vec3f)->CM{var n=ni;let uv=i.uv;let at=i32(i.t.y);let id=i.t.x;var o:CM;o.c=vec3f(.5);o.r=.6;o.me=0.;o.em=0.;o.ao=1.;o.tr=0.;let D=length(i.w-F.cam.xyz);let g=textureSample(tNoise,sR,uv*.019+id*.071);
 let hao=mix(1.,mix(.50,1.,smoothstep(2.,120.,i.w.y)),step(F.zone.w-700.,i.w.x));
 if(m==64){ // 葉の房。遠いほど葉をまとめ、1画素より細かくなったら房の輪郭だけを残す
  let sp=at&3;let k8=floor(uv.x/8.);let lt=k8/7.;let q=vec2f(uv.x-k8*8.-1.,uv.y-1.)*.25;let px=max(fwidth(uv.y),fwidth(uv.x-k8*8.))*.25;let sd=fract(id*.137+k8*.31)*7.;let base_=select(9.,5.5,(at&4)!=0);
  let N=base_*select(1.,.5,px*base_>.42);let L=leafPat(q,N,sd);var cov=L.x;let e=length(q-.5)+(h21(floor(q*4.)+sd)-.5)*.16;let mush=smoothstep(.45,.9,px*N);if(mush>0.){cov=mix(cov,step(e,.40)*step(ign(i.p.xy),.80),mush);}
  if(cov<.5){discard;}let v=normalize(i.w-F.cam.xyz);let rib=mix(1.,.80+.35*L.z,(1-mush)*step(px*N,.2));
  o.c=cLeaf(sp,id)*mix(.55,1.38,lt)*mix(.78+.44*L.y,1.,mush)*rib;o.n=normalize(n+(vec3f(L.y,fract(L.y*7.3),fract(L.y*13.7))-.5)*.75*(1-mush*.6));o.r=.62;o.tr=.55+.35*lt;o.ao=mix(hao,1.,.45)*mix(.30,1.,lt);}
 else if(m==65){ // 養生ネット・仮囲いの網
  let k=max(pl(uv.x/.9,.06),pl(uv.y/1.8,.035));if(ign(i.p.xy)>mix(.80,1.,k)){discard;}o.c=select(vec3f(.10,.22,.30),vec3f(.60,.60,.57),at==1)*(.75+.5*g.g)*(1-.35*k);o.r=.9;o.tr=.4;o.ao=hao;}
 else{ // 手すり。0ガラス 1縦格子 2横さん
  var a=0.;o.ao=hao;if(at==0){if(uv.y<.98){let fr_=.10+.9*pow(1-abs(dot(normalize(i.w-F.cam.xyz),n)),4.);if(ign(i.p.xy+3.)>.30+fr_*.6){discard;}o.c=vec3f(.34,.42,.44);o.me=.6;o.r=.10;o.n=n;return o;}a=1.;}
  else if(at==1){a=max(max(pl(uv.x/.14,.16),pl(uv.x/2.+.02,.04)),max(step(.98,uv.y),step(uv.y,.12)*step(.05,uv.y)));}
  else{a=max(max(pl(uv.y/.27+.1,.16),pl(uv.x/2.+.02,.035)),step(1.,uv.y));}
  if(a<.999&&ign(i.p.xy)>a){discard;}o.c=select(vec3f(.42,.43,.43),vec3f(.11,.115,.12),at==1);o.me=.5;o.r=.4;}
 if(m!=64){o.n=n;}return o;}
@fragment fn fsC(i:VO)->GO{let q=cityM(i32(i.m),i,normalize(i.n));return pack(q.c,q.ao,q.n,q.r,q.me,q.em,q.tr,.2,vel(i.c,i.q));}
@fragment fn fsA(i:VO)->GO{var n=normalize(i.n);if(i.m<63.5||i.m>64.5){if(dot(n,i.w-F.cam.xyz)>0.){n=-n;}}let q=cityA(i32(i.m),i,n);return pack(q.c,q.ao,q.n,q.r,q.me,q.em,q.tr,.2,vel(i.c,i.q));}
fn c_set(o:ptr<function,CM>,c:vec3f){(*o).c=c;}
fn float_ok(a:i32)->f32{return select(0.,1.,a==5);}
`;
