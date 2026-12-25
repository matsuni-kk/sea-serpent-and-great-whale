// 機体とミサイルの材質。頂点は 位置・八面体法線・[遮蔽,材質,区画の乱数,変数]・uv (24B)
import{COMMON,GB}from'./wgsl_common.js';
export const JET=COMMON+GB+/*wgsl*/`
struct Inst{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,g:vec4f};
@group(1)@binding(0)var<storage,read> I:array<Inst>;
@group(1)@binding(1)var tA:texture_2d_array<f32>;
@group(1)@binding(2)var tN:texture_2d_array<f32>;
@group(1)@binding(3)var tMk:texture_2d<f32>;
@group(1)@binding(4)var tJ2:texture_2d<f32>;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)uv:vec2f,@location(3)at:vec4f,@location(4)c:vec4f,@location(5)q:vec4f,@location(6)@interpolate(flat)t:vec4f,@location(7)lp:vec3f,@location(8)ln:vec3f,@location(9)@interpolate(flat)lc:vec3f,@location(10)@interpolate(flat)ax:vec3f,@location(11)@interpolate(flat)ay:vec3f,@location(12)@interpolate(flat)az:vec3f};
@vertex fn vs(@location(0)p:vec3f,@location(1)o2:vec2f,@location(2)at:vec4f,@location(3)uv:vec2f,@builtin(instance_index)k:u32)->VO{var o:VO;let M=I[k];
 var n=vec3f(o2,1-abs(o2.x)-abs(o2.y));if(n.z<0.){n=vec3f((1-abs(n.yx))*select(vec2f(-1.),vec2f(1.),n.xy>=vec2f(0.)),n.z);}n=normalize(n);
 let h=vec4f(p,1);let w=vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));let pw=vec3f(dot(M.d,h),dot(M.e,h),dot(M.f,h));o.p=F.vp*vec4f(w,1);o.w=w;o.n=normalize(vec3f(dot(M.a.xyz,n),dot(M.b.xyz,n),dot(M.c.xyz,n)));o.uv=uv;o.at=at;o.c=F.vpn*vec4f(w,1);o.q=F.pvp*vec4f(pw,1);o.t=M.g;o.lp=p;o.ln=n;
 let T=-vec3f(M.a.w,M.b.w,M.c.w);o.lc=vec3f(dot(vec3f(M.a.x,M.b.x,M.c.x),T),dot(vec3f(M.a.y,M.b.y,M.c.y),T),dot(vec3f(M.a.z,M.b.z,M.c.z),T));o.ax=normalize(vec3f(M.a.x,M.b.x,M.c.x));o.ay=normalize(vec3f(M.a.y,M.b.y,M.c.y));o.az=normalize(vec3f(M.a.z,M.b.z,M.c.z));return o;}
fn nz(p:vec2f)->vec4f{return textureSample(tNoise,sR,p);}
fn sph(o:vec3f,d:vec3f,c:vec3f,r:vec3f)->f32{let q=(o-c)/r;let e=d/r;let a=dot(e,e);let b=dot(q,e);let h=b*b-a*(dot(q,q)-1);if(h<0.){return 1e9;}let t=(-b-sqrt(h))/a;return select(1e9,t,t>0.);}
fn box(o:vec3f,d:vec3f,c:vec3f,h:vec3f)->vec2f{let i=1/d;let a=(c-h-o)*i;let b=(c+h-o)*i;let n=max(max(min(a.x,b.x),min(a.y,b.y)),min(a.z,b.z));let f=min(min(max(a.x,b.x),max(a.y,b.y)),max(a.z,b.z));return select(vec2f(1e9),vec2f(n,f),n<f&&f>0.);}
// 風防の奥: 座席・操縦者・計器盤を解析的に求める
fn cockpit(o:vec3f,d:vec3f,gl:vec3f)->vec3f{var t=1e9;var c=vec3f(.004);
 let room=box(o,d,vec3f(0,.50,-3.25),vec3f(.36,.42,1.75));if(room.x<1e8){let q=o+d*room.y;c=vec3f(.006)*(1+.35*smoothstep(.42,.5,abs(fract(q.z*2.6)-.5)));t=room.y;}
 var h=box(o,d,vec3f(0,.52,-2.78),vec3f(.20,.36,.07));if(h.x>0.&&h.x<t){t=h.x;let q=o+d*t;c=vec3f(.020)*(.6+.4*step(.03,abs(fract(q.y*7.)-.5)));}
 h=box(o,d,vec3f(0,.80,-2.86),vec3f(.11,.09,.06));if(h.x>0.&&h.x<t){t=h.x;c=vec3f(.03,.028,.026);}
 var s=sph(o,d,vec3f(0,.42,-3.02),vec3f(.24,.30,.17));if(s<t){t=s;let n=normalize((o+d*s-vec3f(0,.42,-3.02))/vec3f(.24,.30,.17));let q=o+d*s;c=mix(vec3f(.028,.030,.032),vec3f(.075),step(abs(abs(q.x)-.10),.016))*(.35+.65*sat(n.y+.3));}
 s=sph(o,d,vec3f(0,.76,-3.06),vec3f(.125,.145,.15));if(s<t){t=s;let q=o+d*s;let n=normalize(q-vec3f(0,.76,-3.06));let vis=step(q.z,-3.10)*step(abs(q.y-.765),.055);c=mix(vec3f(.024,.025,.027)*(.30+.90*sat(n.y+.35)),vec3f(.006,.008,.011)+vec3f(.10,.12,.15)*smoothstep(.12,.42,n.y+.35*n.x)+gl*.012,vis);c=mix(c,gl*.10,(1-vis)*step(abs(q.x),.005));}
 s=sph(o,d,vec3f(0,.690,-3.175),vec3f(.058,.060,.075));if(s<t){t=s;let n=normalize((o+d*s-vec3f(0,.690,-3.175))/vec3f(.058,.060,.075));c=vec3f(.013,.0135,.014)*(.4+.9*sat(n.y+.4));}
 h=box(o,d,vec3f(0,.44,-4.02),vec3f(.27,.10,.12));if(h.x>0.&&h.x<t){t=h.x;let q=o+d*t;c=vec3f(.012);let u=vec2f(q.x/.09,(q.y-.44)/.055);let scr=step(max(abs(fract(u.x+.5)-.5),abs(u.y*.5)),.40)*step(-3.95,q.z);c=mix(c,gl*(.35+.5*step(.6,fract(u.y*3.+floor(u.x+.5)))),scr);}
 return c;}
// 低い太陽へ向かって飛ぶと、粗い塗装でも浅い角度の照り返しで面全体が太陽の色になる。
// 細かな凹凸が互いに影を落とすぶんとして、照り返しの浅い角度の成分だけを T までに抑える(面取りの縁と金属には使わない)
// 戻り値の w は正面寄りの照り返しの残し具合
fn hush(n:vec3f,V:vec3f,r:f32,T:f32)->vec4f{let L=F.sun.xyz;let nl=dot(n,L);if(nl<=0.){return vec4f(n,1.);}let H=normalize(V+L);let nv=abs(dot(n,V))+1e-3;let nh=sat(dot(n,H));let a=r*r;let a2=a*a;let d=nh*nh*(a2-1)+1;let D=a2/(PI*d*d+1e-7);let G=.5/(nl*sqrt(nv*nv*(1-a2)+a2)+nv*sqrt(nl*nl*(1-a2)+a2)+1e-5);let b=D*G*nl;let e=b*pow(1-sat(dot(V,H)),5.);return vec4f(normalize(n-L*nl*(1-1/(1+e/T))),1/(1+b*.022/T));}
@fragment fn fs(i:VO)->GO{let P=i.lp;let m=i32(round(i.at.y*255.));let rnd=i.at.z;let par=i.at.w;var ao=i.at.x;var n=normalize(i.n);let V=-normalize(i.w);if(dot(n,V)<-.25){n=-n;}let nv=abs(dot(n,V));let A=abs(i.ln);
 let lv=max(max(i.t.r,i.t.g),max(i.t.b,1e-3));let gl=i.t.rgb/lv;let heat=min(i.t.w/.45,1.);
 // 面に沿う平面座標 pq と、その軸の世界での向き
 var pq=P.xz;var ta=i.ax;var tb=i.az;if(A.x>A.y&&A.x>=A.z){pq=P.yz;ta=i.ay;}else if(A.z>A.y){pq=P.xy;tb=i.ay;}
 let g1=nz(pq*.23+rnd*3.7);let g2=nz(pq*1.9+rnd);let fl=nz(vec2f(pq.x*1.7+rnd*.7,pq.y*.055));let g3=nz(pq*9.);let g4=nz(pq*31.);let wv=nz(pq*.55+rnd*1.3);let sc=nz(vec2f(pq.x*13.+pq.y*2.1,pq.y*.62)+rnd);
 let soot=smoothstep(4.2,6.0,P.z)*(.55+.9*fl.r);
 var c=vec3f(.012);var r=.7;var me=.5;var em=0.;var T=0.;var gr=0.;var wp_=.045;
 if(m==0||m==12){ // つや消し塗装。区画ごとに塗った時期が違い、艶がわずかにずれる
  c=vec3f(.0098,.0106,.0124)*(.80+.40*rnd);r=.66+.15*(rnd-.5);me=.50;T=.0036;gr=.13;
  if(m==12){c=vec3f(.0118,.0128,.0150);r=.44+.08*(rnd-.5);me=.20;T=.007;gr=.09;}
  c*=.80+.40*g1.r;r+=.10*(g1.g-.5)+.09*(g2.r-.5);
  let st=smoothstep(.50,.78,fl.r+.25*(g2.g-.5));c+=vec3f(.0042,.0043,.0045)*st;r+=.05*st; // 風の筋
  let hd=smoothstep(.56,.70,g2.b*.6+g1.b*.4);r-=.05*hd;c*=1-.15*hd; // 手の触れる所の磨かれ
  c=mix(c,vec3f(.0135,.0108,.0092)*(.7+.6*fl.g),min(soot,1.)*.75);r=mix(r,.80,min(soot,1.)*.7);
  let ln_=smoothstep(.700,.722,sc.r)*smoothstep(.50,.62,g2.r);c+=vec3f(.010)*ln_;r-=.10*ln_; // 細い擦り傷
  let ch=g3.r*.50+g2.g*.36+g4.g*.14+.070*pow(par,6.);let bare=smoothstep(.735,.742,ch);let rim=smoothstep(.722,.735,ch)*(1-bare); // 縁から剥げた塗装: 下塗り→地金
  c=mix(c,vec3f(.036,.036,.036),rim*.8);if(bare>.5){c=vec3f(.130,.130,.130)*(.7+.6*g4.r);me=.85;r=.40;T=0.;gr=.05;}}
 else if(m==1){ // 炭素繊維 2/2綾織。上に半つやの透明な層
  let u=pq/.0095;let f=max(fwidth(u.x),fwidth(u.y));let k=1-smoothstep(.22,.75,f);let id=floor(u);let wp=step(1.5,fract((id.x+id.y)*.25)*4.);let e=select(fract(u.y),fract(u.x),wp>.5)-.5;
  c=vec3f(.0125,.0134,.0152)*(1+k*.8*(wp-.5))*(1-k*.6*smoothstep(.36,.5,abs(e)));me=.55;r=.43+.05*(g1.g-.5)+.10*k*(1-wp)+.05*(g2.r-.5);T=.006;gr=.02;wp_=.028;
  n=normalize(n+select(tb,ta,wp>.5)*e*.40*k);
  c=mix(c,vec3f(.012,.0098,.0085),min(soot,1.)*.6);r=mix(r,.62,min(soot,1.)*.6);}
 else if(m==2){ // 半つやの縁。角から塗装が剥げる
  me=.12;T=.20;c=vec3f(.032,.0338,.0372);r=.36+.10*(g1.g-.5)+.08*(g2.r-.5);gr=.05;wp_=.02;let ch=g3.g*.50+g2.r*.36+g4.r*.14;let w=smoothstep(.690,.700,ch);let q=smoothstep(.672,.690,ch)*(1-w);c=mix(c,vec3f(.062,.060,.056),q*.8);if(w>.5){c=vec3f(.17,.17,.17)*(.6+.8*g4.g);me=.88;r=.36;T=0.;}c=mix(c,vec3f(.020,.0165,.014),min(soot,1.)*.6);r=mix(r,.55,min(soot,1.)*.5);}
 else if(m==3||m==15){ // 焼けた合金。広い面は鈍い灰、焼け色は先端の縁と板の継ぎ目だけ
  let pt=step(abs(P.x),.17)*step(abs(P.y),.25)*step(P.z,1.35);let sm=pt*smoothstep(.070,.128,abs(P.x)+.03*(g2.r-.5));let tip=smoothstep(.70,.98,par+.10*(fl.g-.5));let x=sat(max(tip,sm*(.35+.5*par))+.10*(g2.b-.5));
  var b=mix(vec3f(.066,.066,.067),vec3f(.092,.074,.054),smoothstep(.22,.48,x));b=mix(b,vec3f(.074,.054,.068),smoothstep(.48,.66,x));b=mix(b,vec3f(.046,.054,.074),smoothstep(.66,.82,x));b=mix(b,vec3f(.050,.047,.045),smoothstep(.84,.98,x));
  let br=nz(vec2f(pq.x*21.+rnd,pq.y*.9));c=b*(.62+.42*fl.r+.35*(br.r-.5))*(.80+.40*rnd);c=mix(c,vec3f(.020,.018,.017),smoothstep(.50,.72,g2.r*.55+fl.b*.45)*.65);me=.90;r=.40+.16*g2.g+.12*(br.g-.5)+.10*x;gr=.06;wp_=.10;
  if(m==15){c*=.45;r=.5;let hot=pow(par,2.2)*(.12+.88*heat);let gg=.55+.9*g2.r;em=hot*hot*2.6*gg;if(em>.05){c=mix(mix(vec3f(1.,.20,.04),gl,smoothstep(.05,.5,heat)),vec3f(1.),.25*par*heat);}}
  }
 else if(m==4){me=0.;let d=normalize(P-i.lc);let q=P+d*.012;c=cockpit(q,d,gl)*.42;c+=vec3f(.010,.008,.013)*pow(1-nv,3.);r=.055+.03*g1.g;ao=1.;wp_=0.;}
 else if(m==5){let pu=1+.35*heat*sin(P.z*2.2-F.cam.w*(10.+20.*heat));em=lv*pu*.55;c=gl;if(lv<.4){em=0.;c=gl*.012*lv+.004;r=.25;}}
 else if(m==6){c=vec3f(.0085,.0085,.0088);me=.55;r=.93;T=.0015;gr=.10;} // 継ぎ目のゴム
 else if(m==8){let q=.35+.65*heat;em=9.*q*(.7+.6*g2.r);c=mix(mix(vec3f(1.,.36,.10),gl,sat(heat*2.)),vec3f(1.),.35*heat);}
 else if(m==9||m==14){em=16.;c=select(vec3f(1.,.05,.03),vec3f(.05,1.,.25),P.x>0.);}
 else if(m==10){c=vec3f(.105,.103,.100)*(.6+.8*g2.r);me=.85;r=.34+.18*g1.g;gr=.05;c=mix(c,vec3f(.018,.015,.012),smoothstep(.50,.62,g3.b)*.7);if(par>.9){c=vec3f(.030)*(.5+1.2*step(.5,fract(rnd*7.3+g2.b*3.)));me=.6;r=.34;}}
 else if(m==11){c=vec3f(.011,.010,.0095);me=.5;r=.8;T=.004;let q=lv*.055*step(par,.6)*smoothstep(.45,.62,g1.r*.4+fl.r*.6)*pow(.5+.5*sin(P.z*31.4),6.);if(q>.08){em=q;c=mix(gl,vec3f(1.,.16,.03),.35);}}
 else if(m==13){me=0.;c=vec3f(.020,.010,.030);r=.05;wp_=0.;}
 else if(m==16){if(g3.r*.5+g4.r*.5> .34+.40*par){discard;}c=vec3f(.0092,.0099,.0115);me=.5;r=.47;T=.003;} // ねじの周りの磨かれ
 else if(m==7){let a=textureSampleBias(tMk,sC,i.uv,-.5).r;if(a<.42){discard;}c=vec3f(.33,.33,.325)*(.75+.4*g2.r);me=.1;r=.62;T=.05;gr=.10;if(smoothstep(.66,.74,g3.r*.5+fl.g*.5)>.5){discard;}}
 if(em<=.05){let hz=smoothstep(4.4,6.,P.z)*step(abs(P.x),2.4);let wa=wp_*(1.+2.2*hz);gr*=mix(.25,1.,smoothstep(.05,.45,abs(dot(n,F.sun.xyz))));n=normalize(n+ta*((wv.r-.5)*wa*2.+(g3.g-.5)*gr*.6+(g4.r-.5)*gr)+tb*((wv.b-.5)*wa*2.+(g3.b-.5)*gr*.6+(g4.b-.5)*gr));if(T>0.){if(m!=2){r=mix(r,.80,pow(1-nv,3.));}let h=hush(n,V,r,T);n=h.xyz;c*=.45+.55*h.w;me=mix(.96,me,h.w);}}
 if(i.t.w>.6){let fr=pow(1-nv,1.5);c=vec3f(.25,.75,1.);em=.5+9.*fr;me=0.;r=.5;if(fract((i.w.y+F.cam.y)*2.5+F.cam.w*1.5)<.35||h21(floor(i.p.xy))>.28+fr*.6){discard;}}
 return pack(c,ao,n,r,me,em,0.,1.,vel(i.c,i.q));}
`;
