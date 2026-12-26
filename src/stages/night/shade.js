// 夜の都市のシェーダー。灯りの明るさは全部「そこが停電しているか」を通す(窓・看板・街灯・霧・路面の照り返しが同時に消える)
// 毎コマの値 F.cave[0..7].xyz: 停電3つぶん[x,z,消えた輪の外半径,戻った輪の半径] / [3].z..[4].xyz=[予備, 目の慣れ, 雨, 稲光] / [5]=低い所の霞の色 / [6]=高い所の霞の色 / [7]=[稲光の向き, 霞の濃さ, 区域]
import{MB,N}from'./city.js';import{MT}from'../../citystyle.js';import{FOE}from'./foe.js';
const n=x=>{const s=String(+(+x).toFixed(6));return/[.e]/.test(s)?s:s+'.'};
export const FLOOR=4.65; // 路面の高さ。映り込みはこの面で折り返す
const NIGHT=/*wgsl*/`
fn nOne(p:vec2f,q:vec2f,a:f32,b:f32,j:f32)->f32{if(a<=0.){return 1.;}let e=distance(p,q)+j;return 1.-sat((a-e)/24.+.5)*sat((e-b)/24.+.5);}
// 灯り: 1=点いている 0=停電
fn nOut(p:vec2f,j:f32)->f32{let a=F.cave[0].xyz;let b=F.cave[1].xyz;let c=F.cave[2].xyz;let d=F.cave[3].xyz;return nOne(p,a.xy,a.z,b.x,j)*nOne(p,b.yz,c.x,c.y,j)*nOne(p,vec2f(c.z,d.x),d.y,d.z,j);}
fn nMap(p:vec2f)->vec4f{return textureSampleLevel(tMap,sC,(p-vec2f(${n(MB.x)},${n(MB.z)}))/vec2f(${n(MB.w)},${n(MB.h)}),0.);}
fn nSafe(v:vec4f)->vec4f{let b=bitcast<vec4u>(v)&vec4u(0x7f800000u);return select(clamp(v,vec4f(0.),vec4f(4000.)),vec4f(0.),b==vec4u(0x7f800000u));}
// 露出を下げた分、敵弾(赤紫)と敵の灯り(橙)だけ光を戻す
fn nGain(c:vec3f,w:f32)->f32{let mg=step(1.5*c.g,c.r)*step(1.25*c.g,c.b);let ho=step(c.g*1.6,c.r)*step(c.b*1.7,c.g)*(1-smoothstep(6.,12.,w));return 1.+2.6*mg+1.3*ho;}
fn nRain()->f32{return F.cave[4].y;}
fn nBolt()->f32{return F.cave[4].z;}
// その場所の霞の色
fn nAir(p:vec3f)->vec3f{let y=max(p.y-5.,0.);let m=nMap(p.xz).rgb;return F.cave[6].xyz+F.cave[5].xyz*exp(-y/75.)+m*(.017*exp(-y/34.)+.006*exp(-y/110.));}
fn nDen(y:f32)->f32{return exp(-max(y-5.,0.)/230.);}
// 円の戦いの間だけ、塔の向こう側に張る霧の幕。後ろの街の窓を沈めて、機械の輪郭を抜く。手前と塔には掛からない
fn nCurt(c:vec3f,rp:vec3f)->vec3f{let k=F.cave[7].z;if(k<.01){return c;}let D=length(rp);let q=F.cam.xyz+rp;let y=max(q.y-10.,0.);let g=k*(1-exp(-max(D-350.,0.)/150.))*mix(.30,1.,exp(-y/190.));return mix(c,(vec3f(.030,.060,.084)+vec3f(.046,.076,.084)*exp(-y/85.))*mix(.72,1.,nOut(q.xz,0.))+nBolt()*vec3f(.045,.06,.08),g*.90);}
`;
// 遠くの霞。4つの区切りで積むので、停電した街区だけ霞も暗くなり、その先の明るい霞に棟の形が抜ける
const AIR4=/*wgsl*/`fn aerial(col:vec3f,rp:vec3f)->vec3f{let D=length(rp);var T=1.;var S=vec3f(0.);var a=0.;let K=F.cave[7].y;for(var i=0;i<5;i++){let b=pow(f32(i+1)*.2,1.7);let q=F.cam.xyz+rp*((a+b)*.5);let t=exp(-(b-a)*D*K*nDen(q.y));let l=mix(.045,1.,nOut(q.xz,0.));S+=T*(1-t)*(nAir(q)*l+nBolt()*vec3f(.030,.040,.050));T*=t;a=b;}return nCurt(col*T+S,rp);}`;
const AIR1=/*wgsl*/`fn aerial(col:vec3f,rp:vec3f)->vec3f{let D=length(rp);let q=F.cam.xyz+rp*.6;let t=exp(-D*F.cave[7].y*nDen(q.y));return nCurt(col*t+(1-t)*(nAir(q)*mix(.13,1.,nOut(q.xz,0.))+nBolt()*vec3f(.030,.040,.050)),rp);}`;
// 焼いておく空(環境光と写り込みの元): 地平の街の灯りと、低い雲
const ENV=/*wgsl*/`@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);let y=d.y;
 let w=textureSampleLevel(tN,s,d.xz/(abs(y)+.25)*.13,2.);let w2=textureSampleLevel(tN,s,vec2f(atan2(d.z,d.x)*.4775,y*.7),1.);
 var c=vec3f(.0065,.0105,.0175)*(.6+.9*w.r)*smoothstep(-.15,.9,y+.2);c+=mix(vec3f(.085,.050,.022),vec3f(.022,.052,.056),smoothstep(.40,.60,w2.r))*exp(-pow(max(y,0.)/.17,1.4))*(.5+1.1*w2.g);if(y<0.){c=mix(c,vec3f(.030,.021,.013),sat(-y*3.));}
 let m=dot(d,U[0].xyz);c+=vec3f(.10,.145,.21)*(pow(max(m,0.),160.)*1.1+pow(max(m,0.),10.)*.11);textureStore(o,i.xy,f,vec4f(c,1));}`;
const SKY=/*wgsl*/`
fn nSky(d:vec3f)->vec3f{let y=max(d.y,0.);let u=d.xz/(d.y+.16)*.55+F.cam.xz*.00006;let t=F.cam.w*.0011;let a=textureSampleLevel(tNoise,sR,u*.17+t,2.);let b=textureSampleLevel(tNoise,sR,u*.53+a.rg*.13-t*1.4,1.);let c=textureSampleLevel(tNoise,sR,u*1.7+b.rg*.10,1.);
 let k=smoothstep(.30,.70,a.r*.55+b.g*.33+c.b*.12);let th=smoothstep(.42,.66,a.g*.6+b.r*.4);var o=F.cave[6].xyz*(.55+1.15*k)+F.cave[5].xyz*((.10+.42*k*k)*exp(-y*2.1)+.95*k*k*k*k*exp(-y*1.15)*(1-.65*nRain()));
 // 雲の切れ間の月。雨が強い区域では隠れる
 let mu=dot(d,F.sun.xyz);let cl=(1-th*.82)*(1-.92*nRain());let disc=smoothstep(.99955,.99968,mu);let r=acos(clamp(mu,-1.,1.));let mn=textureSampleLevel(tNoise,sR,d.xy*9.,0.).r;o+=vec3f(.36,.48,.66)*.075*pow(4.*k*(1-k),3.)*exp(-r*1.15)*(1-.9*nRain());o+=vec3f(.80,.92,1.05)*(disc*(1.0+.9*mn)*1.9*cl+(exp(-r*30.)*.22+exp(-r*7.)*.040)*cl*(.4+k));
 // 稲光: 雲の中が塊ごとに光る
 let az=F.cave[7].x;let h=vec2f(cos(az),sin(az));let s=sat(dot(normalize(d.xz+vec2f(1e-4)),h));o+=vec3f(.62,.78,1.)*nBolt()*(.05+.75*pow(s,7.))*(.18+1.35*k*k)*(.35+.65*exp(-y*1.6));return o;}
fn skyCol(dir:vec3f,uv:vec2f)->vec3f{let c=aerial(nSky(dir),dir*5200.);let f=fog(uv,2100.);return c*f.a+f.rgb;}`;
// 街の灯りで照らされる面。下の通りから上へ、棟の壁を薄めながら登る
// ボスの縁の光。暗い夜景に溶けないよう、画面の右側の縁は街の灯りの橙、左と上の縁は空の青白。向こう側の面は変えないので、夜の暗さは残る
const RIMB=/*wgsl*/`fn nRim(n:vec3f,v:vec3f,rp:vec3f,ao:f32)->vec3f{let nv=sat(dot(n,v));let R=normalize(cross(-v,vec3f(0.,1.,0.)));let k=pow(1.-nv,2.6)*mix(.35,1.,ao);let x=dot(n,R);let u=sat(n.y*.8+.2);let on=mix(.30,1.,nOut((F.cam.xyz+rp).xz,0.));
 return k*(vec3f(1.,.56,.24)*smoothstep(-.05,.75,x)*.62*on+vec3f(.40,.70,1.)*(smoothstep(-.05,.75,-x)*.50+u*u*.42)*(1.+3.*nBolt()));}`;
const LIT=/*wgsl*/`fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{let y=max(p.y-5.,0.);let on=mix(.05,1.,nOut(p.xz,0.));let m=nMap(p.xz+n.xz*15.).rgb;
 var E=m*(1.30*exp(-y/14.)+.16*exp(-y/36.))*(.60-.40*n.y);if(y<1.5&&n.y>.6){E=m*.95;}let lo=F.cave[5].xyz;let hi=F.cave[6].xyz;E+=hi*.85*(.65+.35*n.y)+lo*(.5*exp(-y/42.)+.03)*(.62-.38*n.y);E*=on;E+=vec3f(.0095,.0130,.0185)*(.7+.3*n.y)*(1.+2.2*F.cave[4].x);
 let a=mix(ao*ao,ao,.55);var c=df*E*a;let nv=sat(abs(dot(n,v)));let R=reflect(-v,n);let e=(m*(.34*exp(-y/20.)+.05*exp(-y/45.))*sat(.75-R.y)+lo*exp(-y/60.)*.55+hi*.8)*on;c+=e*(f0+(max(vec3f(1.-r),f0)-f0)*pow(1-nv,5.))*a;return c;}`;
// ---- 街の材質。窓は「階と部屋」ごとに点く・色・明るさ・中の物が違い、奥行きのある部屋が見える
export const GLASS=/*wgsl*/`
struct NG{c:vec3f,f:f32,al:f32,n:vec3f};
fn nHue(id:f32,ce:vec2f,h:f32)->vec3f{let res=step(.52,h21(vec2f(id,9.3)));let te=h21(vec2f(floor(ce.y/4.),id*1.7));let off=mix(vec3f(1.,.80,.56),mix(vec3f(.98,.96,.86),vec3f(.62,.95,.93),step(.74,te)),step(.40,te));let hm=mix(vec3f(1.,.55,.23),vec3f(1.,.74,.45),h);return mix(off,hm,res);}
// 向かいの棟の灯りの写り込み
fn nRef(w:vec3f,R:vec3f,n:vec3f,id:f32)->vec3f{let nh=normalize(n.xz+vec2f(1e-5));let tg=vec2f(nh.y,-nh.x);let rn=max(dot(R.xz,nh),.05);let t=92./rn;let h=w+R*t;let x=dot(h.xz,tg);if(h.y<5.){return nMap(w.xz+nh*30.).rgb*.30;}
 let b=floor(x/54.);let r=h21(vec2f(b,id));let Ht=50.+190.*r*r;let ins=smoothstep(Ht+3.,Ht-3.,h.y)*smoothstep(.5,.46,abs(fract(x/54.)-.5));if(ins<=0.){return vec3f(0.);}let ce=floor(vec2f(x/5.2,h.y/3.9));let ff=sat(max(fwidth(x)/5.2,fwidth(h.y)/3.9)*1.4-.3);let q=h21(ce+b*3.7+id);let on=mix(step(q,.30)*(.4+1.4*fract(q*17.)),.30,ff);
 let hue=mix(vec3f(1.,.68,.38),vec3f(.60,.92,.90),step(.66,h21(vec2f(b,ce.y*.13+id))));return hue*on*.34*exp(-t/700.)*ins;}
fn nWin(uv:vec2f,at:i32,id:f32,w:vec3f,n0:vec3f,lit:f32,far:f32)->NG{var o:NG;let A=CST[at*4];let B=CST[at*4+1];let G=CST[at*4+2];let cu=uv/A.xy;let ce=floor(cu);let fr=fract(cu);let v=normalize(w-F.cam.xyz);let tg=normalize(vec3f(n0.z,0.,-n0.x)+vec3f(1e-5,0.,0.));let lob=at==13;
 let res=step(.52,h21(vec2f(id,9.3)));let rw=select(2.+floor(h21(vec2f(id,ce.y*3.1))*2.),1.,A.x>2.8);let rm=vec2f(floor(cu.x/rw),ce.y);let h=h21(rm+id*3.3);let h2=h21(rm.yx*1.7+id*.9+4.);let h3=h21(rm*2.3+id*.31+11.);
 // 棟ごとの点灯の割合。事務所は階まるごとが多く、住まいは部屋ごと
 let bo=h21(vec2f(id,5.1));var occ=mix(.13,.50,bo*bo);let fl=h21(vec2f(ce.y*1.3,id+2.));occ=mix(select(occ*.45,.93,fl>.82),occ*1.05,res);occ=select(occ,.06,fl<.16);if(lob){occ=1.;}
 let on=step(h,occ);let hue=nHue(id,ce,h2);let br=(.16+1.55*h2*h2*h2+.35*h3)*mix(1.,.8,res);var I=vec3f(0.);
 let near=1-smoothstep(.10,.42,far);
 if(near>0.&&on>.5){ // 窓の奥の部屋: 天井灯・奥の壁・棚と机・人影
  let d=vec3f(dot(v,tg),v.y,max(-dot(v,n0),.03));let W=rw*A.x;let Hh=A.y;let D=4.5+3.5*h3;let p=vec3f((cu.x/rw-rm.x)*W,fr.y*Hh,0.);let tx=(select(0.,W,d.x>0.)-p.x)/select(d.x,1e-4*sign(d.x+1e-6),abs(d.x)<1e-4);let ty=(select(0.,Hh,d.y>0.)-p.y)/select(d.y,1e-4*sign(d.y+1e-6),abs(d.y)<1e-4);let tz=D/d.z;let t=min(tx,min(ty,tz));let q=p+d*t;let dp=q.z/D;
  var c=.30;if(t==ty){if(d.y>0.){let lx=abs(fract(q.x/2.2)-.5);let lz=abs(fract(q.z/2.4+.2)-.5);c=mix(.42+2.7*step(lx,mix(.12,.05,res))*step(lz,mix(.40,.09,res)),.30,dp*.4);}else{c=.10+.06*step(.5,fract(q.x*.5))+.05*(1-dp);}}
  else if(t==tz){c=.40+.22*sat(q.y/Hh);let sh=step(q.y,1.2+1.0*step(.5,fract(h3*7.)))*step(.35,fract(q.x*.42+h*3.));c*=mix(1.,.30+.35*h21(floor(vec2f(q.x*3.1,q.y*2.6))+id),sh);let pb=abs(fract(q.x*.31+h2*5.)-.5);c*=1-.75*step(pb,.045)*step(q.y,1.65)*step(.55,h3);}
  else{c=.33*(1-.35*dp)+.10*step(.86,fract(q.z*.6));}
  // 手前の机や手すりの影
  c*=1-.62*step(q.y,.0)*0.;let ds=step(fr.y*Hh,A.w+.42)*step(.42,h3);c*=1-.45*ds;I=hue*br*c*2.1;}
 // 遠くは部屋の平均の明るさへ
 let av=hue*br*on*.86;I=mix(av,I,near);let f2=smoothstep(.55,1.5,far);if(f2>0.){let c2=floor(cu/vec2f(6.,3.));let g=h21(c2+id*1.9);I=mix(I,nHue(id,vec2f(c2.x,c2.y*3.),g)*occ*(.10+.75*g*g),f2);}
 // 日よけ・カーテン。住まいは布ごと暖かく光る
 let bd=h21(vec2f(floor(cu.x)*7.1+ce.y*13.7,id));let bl=select(0.,.20+.75*fract(bd*9.7),bd<B.w+.18*res);let sl=mix(.62,.35+.55*step(.35,fract(uv.y*7.)),near*sat(1-fwidth(uv.y)*12.)*(1-res));I=mix(I,hue*br*on*sl*mix(.55,.72,res),step(1-bl,fr.y)*.88);
 // たまに明滅する画面の光
 if(h3>.955&&res>.5){I=mix(I,vec3f(.30,.72,.80)*(.35+.45*h21(vec2f(floor(F.cam.w*6.),id+rm.x))),.8*on);}
 I+=vec3f(.0035,.0045,.006);I*=mix(.012,1.,lit);
 let R=reflect(v,normalize(n0+tg*(h21(ce+id)-.5)*.016+vec3f(0.,(h21(ce.yx+id)-.5)*.016,0.)));let nv=sat(-dot(v,n0));let Fr=B.z*.45+(1-B.z*.45)*pow(1-nv,5.);let up=max(R.y,0.);var rf=nRef(w,R,n0,id)*mix(.03,1.,lit)+(F.cave[6].xyz*(1.2-.6*up)+F.cave[5].xyz*exp(-max(w.y,0.)/80.-up*5.)*.8)*mix(.10,1.,lit)+nBolt()*vec3f(.10,.13,.17)*(.3+up);
 o.c=I*mix(vec3f(1.),G.rgb/max(max(G.r,G.g),G.b),.35)*(1-Fr)*1.25+rf*Fr;o.f=0.;o.al=0.;o.n=n0;return o;}
// 発光色を「色×強さ」へ詰める。暗い窓が潰れないよう、強さの段に合わせて色の側を割り戻す
fn nPack(c:vec3f)->vec4f{let m=max(max(c.r,max(c.g,c.b))*1.03,.10);let e=exp2(ceil(log2(1.+m)*31.875)/31.875)-1.;return vec4f(c/e,e);}
`;
const CITY2=GLASS+/*wgsl*/`
struct NI{p:vec4f,a:vec4f}; // 位置と向き / 番号, 高さ
@group(2)@binding(0)var<storage,read> NS:array<NI>;
@group(2)@binding(1)var tSg:texture_2d<f32>;
@vertex fn vsN(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->VO{var o:VO;let M=NS[k];let c=cos(M.p.w);let s=sin(M.p.w);let w=vec3f(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+M.p.xyz;let r=w-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.w=w;o.n=vec3f(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);o.m=round(n.w*127.);let id=floor(uv.x/512.);let at=floor(uv.y/1024.);o.uv=vec2f(uv.x-id*512.-256.,uv.y-at*1024.-64.);
 let inst=M.a.x>0.;o.t=vec4f(select(id,M.a.x,inst),at,select(0.,M.a.y,inst),0.);o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(w-F.pcam.xyz,1);o.lp=p;o.ln=select(vec3f(0.),vec3f(M.p.xz,1.),inst);return o;}
// 映り込み用: 路面の高さで上下を折り返す
struct RO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)uv:vec2f,@location(3)@interpolate(flat)m:f32,@location(4)@interpolate(flat)t:vec4f,@location(5)@interpolate(flat)c:vec3f};
@vertex fn vsR(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,@builtin(instance_index)k:u32)->RO{var o:RO;let M=NS[k];let c=cos(M.p.w);let s=sin(M.p.w);let w=vec3f(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+M.p.xyz;o.p=F.vpn*vec4f(w.x-F.cam.x,${n(FLOOR*2)}-w.y-F.cam.y,w.z-F.cam.z,1);o.w=w;o.n=vec3f(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);o.m=round(n.w*127.);let id=floor(uv.x/512.);let at=floor(uv.y/1024.);o.uv=vec2f(uv.x-id*512.-256.,uv.y-at*1024.-64.);let inst=M.a.x>0.;o.t=vec4f(select(id,M.a.x,inst),at,select(0.,M.a.y,inst),0.);o.c=select(vec3f(0.),vec3f(M.p.xz,1.),inst);return o;}
fn nLit(w:vec3f,c:vec3f)->f32{let q=select(floor(w.xz/60.)*60.+30.,c.xy,c.z>.5);return nOut(q,(h21(q*.13)-.5)*110.+w.y*.22);}
const SC=vec2f(200.,900.);
fn nSign(uv:vec2f,at:i32,w:vec3f)->vec3f{var u=uv/SC;var k=1.;if(at==1){let q=h21(floor(vec2f(F.cam.w*9.,w.y*.02+w.x*.05)));k=select(1.,.12,q<.22);}if(at==2){let g=fract(uv*vec2f(2.56*6.4,2.276*.71));k=.80+.25*step(.12,min(g.x,g.y))+.18*sin(F.cam.w*1.3+w.x);let sw=fract(F.cam.w*.13+w.z*.01);k*=1.+1.1*smoothstep(.05,.0,abs(fract((uv.y)/900.*4.)-sw));}
 // 看板の奥行き: 文字と縁は管のにじみをまとい、明るい板は裏の蛍光管と雨だれで明るさが変わる
 let t0=textureSample(tSg,sR,u).rgb;if(at==2){return t0*k;}let t3=textureSampleBias(tSg,sR,u,3.2).rgb;let t5=textureSampleBias(tSg,sR,u,5.4).rgb;let inv=smoothstep(.26,.46,max(t5.r,t5.g));let vq=step(u.y,.5);let c=mix(fract(u.y*16.),fract(u.x*32.),vq);let a=mix(u.x*4.,u.y*2.,vq);
 let tb=.34+.95*(exp(-pow((c-.27)*8.,2.))+exp(-pow((c-.73)*8.,2.)))*mix(.72,1.12,smoothstep(.0,.10,abs(fract(a*4.)-.5)))*(.80+.35*h21(vec2f(floor(a*4.),floor(c*2.)+floor(u.x*32.*vq))));let gr=textureSample(tNoise,sR,vec2f(c*.31+floor(u.x*32.)*.17,a*mix(.9,.12,vq))).g;
 return mix(t0*1.12+t3*.34+t5*.20,t0*tb*vec3f(1.,1.,1.),inv)*k*(.66+.62*gr);}
fn nCar(uv:vec2f,ln:f32,dir:f32,k:f32)->vec4f{return vec4f(0.);}
`;
// 番号100〜の材質。返すのは GO(材質バッファ)
const FSN=/*wgsl*/`
fn wetR(up:f32,p:vec2f)->f32{let a=textureSample(tNoise,sR,p*.021).r;let b=textureSample(tNoise,sR,p*.13).g;return sat(up)*smoothstep(.34,.60,a*.62+b*.38);}
fn nHu3(h:f32)->vec3f{return select(select(vec3f(1.,.58,.22),vec3f(.70,.88,1.),h>.55),vec3f(.28,.90,.84),h>.82);}
// 足もとの投光器で下から照らされる棟
fn nFoot(id:f32,H:f32,y:f32)->vec3f{if(H>380.){return vec3f(.56,.84,1.)*(.70*exp(-max(y-9.,0.)/70.)+.20+.45*exp(-max(392.-y,0.)/46.));}let c=h21(vec2f(id,71.3));if(H<60.||c<.50){return vec3f(0.);}return nHu3(fract(c*7.7))*1.05*exp(-max(y-9.,0.)/(8.+H*.035));}
@fragment fn fsN(i:VO)->GO{let m=i32(i.m);var N_=normalize(i.n);let at=i32(i.t.y);let uv=i.uv;let W=i.w;let lit=nLit(W,i.ln);let vl=vel(i.c,i.q);let v=normalize(W-F.cam.xyz);
 if(m==50||m==51){let A=CST[at*4];let B=CST[at*4+1];let cx=uv/A.xy;let fw=max(fwidth(cx.x),fwidth(cx.y));let far=fw;let g=nWin(uv,at,i.t.x,W,N_,lit,far);var c=g.c;var f=0.;var al=0.;var n=N_;
  if(m==50){let tg=normalize(vec3f(n.z,0.,-n.x)+vec3f(1e-5,0.,0.));let nv=max(-dot(v,n),.06);let px_=clamp(B.x*dot(v,tg)/nv,-A.x*.8,A.x*.8);let py_=clamp(B.y*v.y/nv,-A.y*.7,A.y*.7);let vb=pl(cx.x+(A.z*.5+max(px_,0.))/A.x,min((A.z+abs(px_))/A.x,1.));let hb=pl(cx.y+max(py_,0.)/A.y,min((A.w+abs(py_))/A.y,1.));f=max(vb,hb);}
  else{let e=abs(fract(uv/A.xy+.5)-.5)*A.xy;f=1-smoothstep(.0,max(.02,fwidth(uv.x)),e.x-A.z*.5-.035);}
  let Q=CST[at*4+3];let gs=textureSample(tNoise,sR,vec2f(uv.x*.05+i.t.x*.3,uv.y*.02)).g;al=lum(Q.rgb)*.62*(.55+.8*gs)*f;
  // 屋上の際の壁を、下から照らす棟がある
  let H_=i.t.z;let top=H_-i.lp.y;let cr=h21(vec2f(i.t.x,31.7));if(H_>0.&&cr>.60&&top<26.&&top>-40.){let hue=select(vec3f(1.,.58,.22),vec3f(.28,.90,.84),cr>.86);c+=hue*.42*f*exp(-max(top,0.)/11.)*mix(.02,1.,lit);}
  c+=nFoot(i.t.x,H_,i.lp.y)*f*mix(.02,1.,lit);
  let q=nPack(c*(1-f*.96)+c*0.);return pack(q.rgb,1.,n,.40,0.,q.a,al,.3,vl);}
 var c=vec3f(.1);var r=.5;var me=0.;var em=0.;var ao=1.;let up=N_.y;
 if(m==${N.road}){ // 濡れた車道。uv=(左右,塊の中の道のり)
  let l=uv.x;let co_=step(127.5,i.t.x);let s=uv.y+(i.t.x-co_*128.)*240.;let g=textureSample(tNoise,sR,W.xz*.017);let g2=textureSample(tNoise,sR,W.xz*.11);let g3=textureSample(tNoise,sR,W.xz*.71);let W0=f32(at);let ew=fwidth(l)+.002;let es=fwidth(s)+.002;
  c=vec3f(.040,.042,.046)*(.65+.7*g2.g)*(.8+.5*g.r)*(.8+.4*g3.r);let ln=abs(fract(l/3.7+.5)-.5)*3.7;let inn=step(abs(l),W0-3.);var p=(1-smoothstep(.07,.07+ew,ln))*pl(s/12.,.42)*inn*step(3.,abs(l));p=max(p,1-smoothstep(.10,.10+ew,abs(abs(l)-(W0-2.2))));let md=1-smoothstep(.10,.10+ew,abs(abs(l)-.55));
  // 横断歩道と停止線。約280mごと
  let cs=(fract(s/280.)-.5)*280.;let zb=pl(l/1.9,.5)*step(abs(abs(cs)-13.),2.6)*inn;p=max(p,zb*sat(1.6-es*.5));p=max(p,step(abs(abs(cs)-18.6),.35)*inn);let wr=smoothstep(.36,.60,g3.g*.5+g2.r*.5);c=mix(c,vec3f(.44,.44,.42),p*mix(.85,.25,wr));c=mix(c,vec3f(.46,.27,.05),md*mix(.85,.3,wr)*inn);
  let tr_=1-smoothstep(.25,.9,abs(abs(fract(l/3.7)-.5)*3.7-.85));c*=1-.22*tr_;
  // 街灯の下の明るい溜まり
  let sp=(fract(s/40.-.5)-.5)*40.;let lw=W0-2.4;let pd=exp(-(sp*sp*.018+pow(abs(l)-lw,2.)*.022));let pool=mix(vec3f(1.,.56,.22),vec3f(.52,.80,.92),co_)*pd*.10*lit*step(9.,W0);
  let wet=mix(.34,1.,sat(nRain()*1.2+.25))*smoothstep(.30,.56,g.b*.5+g2.r*.25+tr_*.22+.10*nRain());let al=lum(c)*mix(1.,.48,wet);let q=nPack(pool*(.5+.9*g3.g));
  return pack(q.rgb,1.,normalize(N_+vec3f(g3.r-.5,0.,g3.b-.5)*mix(.10,.012,wet)),mix(.86,.36,wet),0.,q.a,al,.35,vl);}
 if(m==${N.water}){let t=F.cam.w;let a=textureSample(tNoise,sR,W.xz*.012+vec2f(t*.006,0.)).rg;let b=textureSample(tNoise,sR,W.xz*.071-vec2f(t*.012,t*.004)).rg;let k=1./(1.+length(W-F.cam.xyz)*.003);let sw=textureSample(tNoise,sR,W.xz*.0031+vec2f(t*.002,-t*.001)).g;let cr=textureSample(tNoise,sR,W.xz*vec2f(.052,.021)+vec2f(t*.016,t*.006)+b*.05).r;let nn=normalize(vec3f(((a.x-.5)*.20+(b.x-.5)*.34)*k,1.,((a.y-.5)*.20+(b.y-.5)*.34)*k));
  // 波の背に街と月の光が細かく砕ける。遠くほど横に詰まって帯に見える
  let R=reflect(v,nn);let gl=pow(sat(dot(R,F.sun.xyz)),60.)*1.6+.05*smoothstep(.60,.74,cr*.7+b.x*.3)*(.35+1.3*sw);let cq=nPack((vec3f(.70,.86,1.)*gl+vec3f(1.,.60,.28)*.06*smoothstep(.64,.74,cr*.6+a.x*.4)*sw)*mix(.25,1.,lit)+vec3f(.0015,.0035,.0045)*(.4+1.4*sw));return pack(cq.rgb,1.,nn,.35,0.,cq.a,.016+.02*a.g,.35,vl);}
 if(m==${N.sign}){let s=nSign(uv,at,W);let q=nPack(max(s*mix(.02,1.,lit)*select(3.3,2.1,at==2),vec3f(.0004)));return pack(q.rgb,1.,N_,.97,0.,max(q.a,.06),0.,.3,vl);}
 if(m==${N.walk}||m==${N.ground}||m==${N.yard}){let g=textureSample(tNoise,sR,W.xz*.023);let g2=textureSample(tNoise,sR,W.xz*.17);
  if(m==${N.walk}){let b=uv/vec2f(1.2,1.2);let j=max(line_(b.x,.012),line_(b.y,.012));let b2=floor(uv/vec2f(4.8,7.2));c=mix(vec3f(.034,.036,.041),vec3f(.066,.066,.068),h21(floor(b)))*(.55+.7*h21(b2+3.))*(.7+.6*g2.g)*(1-j*.6);let e2=max(line_(uv.x/4.8,.012),line_(uv.y/7.2,.008));c*=1-.55*e2;if(at==1){c=vec3f(.10);}}
  else if(m==${N.yard}){c=mix(vec3f(.040,.042,.046),vec3f(.085,.084,.080),g2.g)*(.7+.6*g.r);let l=max(line_(uv.x/12.,.01),line_(uv.y/12.,.01));c=mix(c,vec3f(.13,.125,.115),l*.8);}
  else{c=vec3f(.030)*(.6+.9*g2.g);}
  let wet=max(wetR(1.,W.xz),.55*nRain())*mix(.55,1.,nRain());return pack(c*mix(1.,.55,wet),1.,N_,mix(.85,.37,wet),0.,0.,0.,.2,vl);}
 if(m==${N.steel}){let g=textureSample(tNoise,sR,uv*vec2f(.31,.13)+i.t.x*.37);let g2=textureSample(tNoise,sR,uv*1.3);c=select(select(select(vec3f(.070,.078,.086),vec3f(.036,.040,.046),at==1),vec3f(.32,.15,.030),at==2),vec3f(.30,.31,.32),at==3);if(at==4){c=vec3f(.12,.135,.14);}if(at==5){c=vec3f(.25,.29,.32);}if(at==6){c=vec3f(.46,.19,.035);}if(at==7){c=vec3f(.56,.56,.53);}if(at==8){c=mix(vec3f(.30,.46,.46),vec3f(.50,.52,.50),smoothstep(20.,190.,W.y));}c*=(.6+.7*g.g);let ru=smoothstep(.57,.70,g.b*.6+g2.r*.4);c=mix(c,vec3f(.085,.040,.020),ru*select(.75,.25,at==3));r=mix(.34,.75,ru);me=mix(.35,.1,ru);let w=wetR(up,W.xz);c*=1-.35*w;r=mix(r,.30,w*.7);if(at>=5){let k=mix(.02,1.,lit)*(.62-.38*up);let q3=nPack(c*vec3f(.86,.96,1.08)*k*(.45+.75*abs(dot(v,N_)))*select(select(.55,.50,at==8),1.7*exp(-max(W.y-6.,0.)/40.)+.20,at==5));return pack(q3.rgb,1.,N_,r,0.,q3.a,lum(c),.3,vl);}}
 else if(m==${N.via}){let g=textureSample(tNoise,sR,uv*.05+i.t.x*.31);let g3=textureSample(tNoise,sR,vec2f(uv.x*.22,uv.y*.014));let g2=textureSample(tNoise,sR,uv*.6);let sk=smoothstep(.46,.72,g3.b);c=vec3f(.205,.198,.185)*(.62+.6*g.g)*(.82+.35*g2.r)*mix(1.,.46,sk);let j=max(line_(uv.y/3.,.006),line_(uv.x/2.4+.5,.005));c*=1-.5*j;if(at==2){let hz=normalize(N_.xz+vec2f(1e-4));let an=atan2(hz.y,hz.x);let fc=sat(-dot(v,N_));let bm=.45+.55*pow(.5+.5*cos(an*8.),2.);let y=max(W.y-9.,0.);let k=mix(.02,1.,lit)*(.22+.95*fc)*(1.9*bm*exp(-y/(26.+26.*bm))+.10)*(.6+.6*g.r);let hu=mix(vec3f(.78,.94,1.10),vec3f(1.25,.86,.52),step(.5,fract(an*.6366+.25)));let ri=1-.35*smoothstep(.35,.5,abs(fract(W.y/8.5)-.5));let q3=nPack(c*hu*k*ri);return pack(q3.rgb,1.,bump(N_,W,g2.r*.02),.78,0.,q3.a,lum(c),.3,vl);}if(at==1){let ch=pl((uv.x+uv.y)/1.6,.5);c=mix(c,mix(vec3f(.02),vec3f(.62,.36,.03),ch),.75);}r=mix(.82,.42,sk);N_=bump(N_,W,g2.r*.02-j*.03);}
 else if(m==${N.pipe}){let g=textureSample(tNoise,sR,vec2f(uv.x*.12,uv.y*.05)+i.t.x*.2);c=select(vec3f(.30,.115,.038),vec3f(.145,.150,.155),at==1)*(.6+.75*g.g);let ru=smoothstep(.54,.72,g.b);c=mix(c,vec3f(.065,.030,.016),ru*.7);let j=line_(uv.y/6.,.008);c*=1-j*.6;r=mix(.32,.7,ru);let w=wetR(up,W.xz);r=mix(r,.28,w*.6);}
 else if(m==${N.cable}){c=select(vec3f(.022),vec3f(.13,.15,.17),at==1);r=.42;if(at==1){em=.5*mix(.02,1.,lit);}if(at==2){c=vec3f(1.,.46,.18);em=1.1*mix(.01,1.,lit);}}
 else if(m==${N.insul}){let k=abs(fract(uv.y*1.7)-.5)*2.;c=mix(vec3f(.10,.048,.028),vec3f(.24,.12,.07),k);r=.22;N_=normalize(N_+vec3f(0.,(k-.5)*1.1,0.));ao=.5+.5*k;}
 else if(m==${N.ball}){c=select(vec3f(.62,.62,.60),vec3f(.78,.20,.035),at==1);r=.4;em=select(2.6,7.,at==1)*mix(.01,1.,lit);}
 else if(m==${N.lampW}){c=vec3f(1.,.60,.26);em=9.*mix(.004,1.,lit);r=.4;}
 else if(m==${N.lampC}){c=vec3f(.74,.94,1.);em=7.*mix(.004,1.,lit);r=.4;}
 else if(m==${N.line}){c=select(select(vec3f(1.,.50,.16),vec3f(.16,.95,.86),at==1),vec3f(.85,.93,1.),at==2);em=5.*mix(.004,1.,lit);if(at==3){c=vec3f(1.,.16,.03);em=2.5+20.*pow(.5+.5*sin(F.cam.w*2.4+floor(W.x*.02)*1.3),4.);}}
 else if(m==${N.tape}){ // はね返す帯。自機の灯りが届く範囲で、停電に関係なく光る
  let q=F.jet.xyz-W;let D=length(q);let fw=sat(dot(-q/D,F.jetf.xyz)*1.6-.45);let ch=pl((uv.x+uv.y)/1.5,.5);let g=textureSample(tNoise,sR,uv*.4+W.xz*.1).g;c=mix(vec3f(1.,.46,.07),vec3f(1.,.93,.80),ch*.55);let k=fw*exp(-D/115.)*(.7+.5*g);em=15.*k+.02;r=.4;if(em<.06){c=vec3f(.35,.18,.05);em=0.;}}
 else{let q=cityM(m,i,N_);c=q.c;N_=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;
  if(m==62||m==63){em=q.em*mix(.004,1.,lit)*1.3;}if(m==61){c=vec3f(1.,.16,.03);em=1.5+16.*pow(.5+.5*sin(F.cam.w*2.4+i.t.x),4.);}
  // 屋上の床: 継ぎ目のある防水、点検の歩み板、配管、換気の箱、水たまり。上から見下ろしても平らな1色に見えないようにする
  if(m==56&&up>.6){let p=i.lp.xz;let sd=i.t.x*.37;let bw=(1-smoothstep(.5,2.2,fwidth(p.x)+fwidth(p.y)));let a=floor(p/vec2f(3.6,5.4));let tn=h21(a+sd);let se=max(line_(p.x/3.6,.012),line_(p.y/5.4,.008));let g=textureSample(tNoise,sR,p*.043+sd);let g2=textureSample(tNoise,sR,p*.31);
   var k=mix(vec3f(.085,.088,.092),vec3f(.150,.148,.140),tn)*(.55+.9*g.g);k*=1-.55*se;let pud=smoothstep(.55,.66,g.r*.7+g.b*.35);k*=1-.45*pud;
   let wy=(h21(vec2f(sd,3.))-.5)*14.;let wx=(h21(vec2f(sd,7.))-.5)*14.;let wk=max(step(abs(p.y-wy),.75),step(abs(p.x-wx),.75));k=mix(k,vec3f(.24,.235,.22)*(.55+.45*pl(max(p.x*step(abs(p.y-wy),.75),p.y*step(abs(p.x-wx),.75))/.42,.62)),wk);let ed2=max(step(abs(abs(p.y-wy)-.80),.07),step(abs(abs(p.x-wx)-.80),.07));k=mix(k,vec3f(.42,.25,.03),ed2*.8);
   for(var j=0;j<3;j++){let o=(h21(vec2f(sd,11.+f32(j)))-.5)*30.;let d=p.y-o-.7*f32(j);let c1=1-smoothstep(.20,.26,abs(d));k=mix(k,vec3f(.26,.27,.28)*(.35+.9*sat(.5+d*2.2)),c1);k*=1-.45*exp(-pow((d+.42)*4.,2.))*(1-c1);}
   // 箱: 上の面・日陰の面・落ちる影を1つの絵で
   let ce=floor(p/9.);let q=(fract(p/9.)-.5)*9.;let hs=h33(vec3f(ce,sd));if(hs.x>.42){let e=vec2f(1.1+1.5*hs.y,.9+1.3*hs.z);let o=(hs.yz-.5)*2.4;let r2=q-o;let sh=step(abs(r2.x-.8),e.x)*step(abs(r2.y+.8),e.y);k*=1-.70*sh;let b0=step(abs(r2.x),e.x)*step(abs(r2.y),e.y);let fan=length(r2)/min(e.x,e.y);let tp=mix(vec3f(.23,.24,.25),vec3f(.045),step(fan,.74))*(.8+.4*g2.g)+vec3f(.16)*step(abs(fan-.80),.05)+vec3f(.10)*step(fan,.18);k=mix(k,tp*(1-.5*step(min(e.x-abs(r2.x),e.y-abs(r2.y)),.10)),b0);}
   c=mix(vec3f(.075,.077,.080)*(.6+.8*g.g)*(.8+.4*tn),k,bw);r=mix(mix(.72,.55,g2.r),.22,pud);}
  // 傾いた屋根: 立てはぜの板金。継ぎ目の影、段ごとの板の色むら、雨だれ、明かりのもれる天窓
  var sky_=0.;if(m!=56&&m>=52&&m<=58&&i.t.z>0.&&up>.18&&up<.97){let tg=normalize(vec3f(N_.z,0.,-N_.x));let p=vec2f(dot(i.lp,tg),i.lp.y/sqrt(max(1-up*up,.02)));let bw=1-smoothstep(.35,1.6,fwidth(p.x)+fwidth(p.y));let s1=line_(p.x/.62,.07);let s2=line_(p.y/3.1+h21(vec2f(floor(p.x/1.86),i.t.x))*.5,.010);let g=textureSample(tNoise,sR,vec2f(p.x*.19,p.y*.022)+i.t.x*.3);let tn=h21(floor(vec2f(p.x/1.86,p.y/3.1))+i.t.x);
   let pt=(.62+.55*tn)*(.55+.85*g.g)*(1-.62*s1)*(1-.40*s2);let pit=smoothstep(.40,.52,up);c=mix(c*mix(1.,pt,.8*bw),vec3f(.085,.092,.102)*mix(.9,pt,bw),pit);r=mix(r,.38,pit);
   let ce=floor(p/vec2f(7.4,6.2));let q2=(fract(p/vec2f(7.4,6.2))-.5)*vec2f(7.4,6.2);let bx=step(abs(q2.x),1.25)*step(abs(q2.y),.85)*step(.62,h21(ce+i.t.x*1.7))*pit;let fr2=max(step(1.05,abs(q2.x)),max(step(.68,abs(q2.y)),step(abs(q2.x),.07)));sky_=bx*(1-fr2)*bw;c=mix(c,vec3f(.20,.20,.20),bx*fr2);
   let sp=step(.55,h21(vec2f(i.t.x,floor(p.x/11.))))*pit*bw;let pc=max(line_(p.x/1.05,.03),line_(p.y/1.65,.02));let inn=step(abs(fract(p.x/11.)-.5),.36)*step(abs(fract(p.y/12.4+.3)-.5),.34);c=mix(c,mix(vec3f(.020,.030,.052),vec3f(.17,.18,.19),pc),sp*inn*(1-bx));r=mix(r,.16,sp*inn);}
  // 夜は全体に雨で濡れて締まる。上向きの面だけ照り、縦の面は雨だれで少し暗い
  if(em<.05){let w=wetR(up,W.xz);c*=mix(.74,.50,w);r=mix(r,.30,w*.75);
   // 屋上の灯り: 上向きの面は灯りの下だけ丸く明るい。設備の側面は横から照らされる
   let H_=i.t.z;let top=H_-i.lp.y;var gl=vec3f(0.);if(H_>0.){let cr=h21(vec2f(i.t.x,31.7));if(cr>.60&&abs(up)<.5&&top<26.&&top>-40.&&(m==52||m==53||m==57)){gl+=select(vec3f(1.,.58,.22),vec3f(.28,.90,.84),cr>.86)*.40*exp(-max(top,0.)/11.);}
    let hr=h21(vec2f(i.t.x,47.9));if(hr>.14&&(m==56||(top<2.&&top>-40.))){let gc=i.lp.xz/10.+i.t.x*.13;let ce=floor(gc);let jt=.35+.3*vec2f(h21(ce+i.t.x),h21(ce.yx+i.t.x+3.));let dd=(gc-ce-jt)*10.;let on2=step(.38,h21(ce*1.7+i.t.x));let p2=max(exp(-dot(dd,dd)/7.)-.10,0.)*1.1*on2;let hu=nHu3(fract(hr*5.3));gl+=hu*select(.24+.20*sat(-dot(v,N_)),p2*1.5+.05,up>.6)*select(1.,exp(-max(-top-12.,0.)/10.),m!=56);}
    if(sky_>0.){gl+=vec3f(1.,.68,.36)*1.6*sky_;c=mix(c,vec3f(.5),sky_);}
    if(abs(up)<.5&&(m==52||m==53||m==57)){gl+=nFoot(i.t.x,H_,i.lp.y)*.8;}
    if(max(gl.r,gl.b)>.012){let q2=nPack(gl*mix(.02,1.,lit)*sat(lum(c)*2.6+.16));return pack(q2.rgb,ao,N_,.6,0.,q2.a,lum(c),.3,vl);}}}}
 return pack(c,ao,N_,r,me,em,0.,.2,vl);}
@fragment fn fsNA(i:VO)->GO{var n_=normalize(i.n);if(dot(n_,i.w-F.cam.xyz)>0.){n_=-n_;}let q=cityA(i32(i.m),i,n_);return pack(q.c*.7,q.ao,q.n,q.r,q.me,q.em,q.tr,.2,vel(i.c,i.q));}
// 路面に映る街。光る物だけを軽い式で出す
@fragment fn fsR(i:RO)->@location(0)vec4f{if(i.w.y<${n(FLOOR+.3)}){discard;}let m=i32(i.m);let at=i32(i.t.y);let n_=normalize(i.n);let lit=nLit(i.w,i.c);var c=vec3f(0.);let uv=i.uv;
 if(m==50||m==51){let A=CST[at*4];let cx=uv/A.xy;let far=max(max(fwidth(cx.x),fwidth(cx.y)),.45);let g=nWin(uv,at,i.t.x,i.w,n_,lit,far);let f=max(pl(cx.x+A.z*.5/A.x,min(A.z/A.x*1.2,1.)),pl(cx.y,min(A.w/A.y*1.2,1.)));c=g.c*(1-f*.96);}
 else if(m==${N.sign}){c=nSign(uv,at,i.w)*3.6*mix(.02,1.,lit);}else if(m==${N.lampW}){c=vec3f(1.,.60,.26)*10.*lit;}else if(m==${N.lampC}){c=vec3f(.74,.94,1.)*8.*lit;}else if(m==${N.line}){c=select(select(vec3f(1.,.50,.16),vec3f(.16,.95,.86),at==1),vec3f(1.,.16,.03),at==3)*6.*mix(lit,1.,step(2.5,f32(at)));}
 else{let y=max(i.w.y-5.,0.);c=vec3f(.10)*(nMap(i.w.xz+n_.xz*15.).rgb*(exp(-y/17.)+.3*exp(-y/70.))*lit+F.cave[6].xyz*2.);}
 let rp=i.w-F.cam.xyz;return vec4f(aerial(c,rp),1.);}
`;
export function shader(name,c,{swap,rep,has}){
 if(has(c,'cave'))c=swap(c,'cave',NIGHT+'fn cave(p:vec3f)->f32{return 0.;}');
 if(has(c,'cloudSh'))c=swap(c,'cloudSh','fn cloudSh(p:vec3f)->f32{return 1.;}');
 if(has(c,'farSh'))c=swap(c,'farSh','fn farSh(p:vec3f)->f32{return 1.;}');
 if(has(c,'skyVis'))c=swap(c,'skyVis','fn skyVis(p:vec3f)->f32{return mix(.35,1.,sat(p.y/160.));}');
 if(has(c,'redz'))c=swap(c,'redz','fn redz(p:vec3f)->f32{return 0.;}');
 if(has(c,'aerial'))c=swap(c,'aerial',name==='LIGHT'?AIR4:AIR1);
 if(name==='BAKE_SKY')c=swap(c,'main',ENV);
 if(name==='LIGHT'){c=swap(c,'skyCol',SKY);c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(0.);}');c=swap(c,'stageLit',RIMB+LIT);
  // 窓(.3)と車道(.35)は「光る色」と「地の明るさ」を両方持つ
  c=rep(c,'let tr=gm.b;','let win=gm.a>.27&&gm.a<.39;let tr=select(gm.b,0.,win);');c=rep(c,'if(em>.05&&!cre){','if(em>.05&&!cre&&!win){');c=rep(c,'let f0=mix(vec3f(.04),al,me);let df=al*(1-me);','let f0=select(mix(vec3f(.04),al,me),vec3f(.045),win);let df=select(al*(1-me),vec3f(gm.b),win);');c=rep(c,'c+=stageLit(p,rp,n,v,df,f0,r,ao);','c+=stageLit(p,rp,n,v,df,f0,r,ao);if(win){c+=al*em;}if(cre){c+=nRim(n,v,rp,ao);}')}
 if(name==='FROX'){c=swap(c,'dens',`fn dens(p:vec3f,cv:f32)->f32{let n=textureSampleLevel(tVol,sR,p*vec3f(.0031,.0066,.0031)+vec3f(F.cam.w*.006,0,F.cam.w*.004),0.);let n2=textureSampleLevel(tVol,sR,p*.013+vec3f(0,F.cam.w*.012,0),0.);let k=smoothstep(.34,.72,n.r*.72+n2.g*.30);let y=max(p.y-5.,0.);return (.00010+.0013*k*exp(-y/46.)+.0004*k*exp(-y/150.))*(.55+.40*nRain());}`);
  c=rep(c,'let nl=i32(F.fx.w);for(var k=0;k<nl','{let y=max(p.y-5.,0.);let on=mix(.03,1.,nOut(p.xz,0.));L_+=(nMap(p.xz).rgb*(.24*exp(-y/22.)+.05*exp(-y/80.))+F.cave[6].xyz*.75+F.cave[5].xyz*.6*exp(-y/80.))*on+nBolt()*vec3f(.05,.065,.08);}let nl=i32(F.fx.w);for(var k=0;k<nl');
  // 壊れた値が1度でも入ると前のコマとの混ぜ合わせで残り続けるので、混ぜる前と書く前に捨てる
  c=rep(c,'v=mix(textureSampleLevel(tH,sC,vec3f(u,zz),0.),v,.14);','v=mix(nSafe(textureSampleLevel(tH,sC,vec3f(u,zz),0.)),nSafe(v),.14);');c=rep(c,'textureStore(o,i,v);','textureStore(o,i,nSafe(v));');
  // 機械への投光は、霧を白く飛ばさない強さに抑える。手前の霧は撃った光で白く霞ませず、自機の輪郭を残す
  c=rep(c,'L_+=lcol(k,1.)*w*w/(r2+30.)*.08;','L_+=lcol(k,1.)*w*w/(r2+30.)*mix(.008,.07,smoothstep(24.,120.,D))*select(1.,min(1.,5000./max(L[k].c.r,max(L[k].c.g,L[k].c.b))),R>165.);')}
 // 自機のすぐ前で光る大きな粒と、灯りを受ける煙は、夜の明るさに合わせて弱める。機体の輪郭を残す
 if(name==='VOL')c=rep(c,'ph*.40*(.45+1.1*bump)+(mix(','ph*.40*(.45+1.1*bump)+(vec3f(.10,.14,.26)*(.35+1.1*bump)+vec3f(.42,.22,.08)*sat(.75-p.y/Re*.8)*(.3+bump))*.55+(mix(');
 if(name==='FXM')c=rep(c,'if(k>=20){return fxs(k,i,s,f);}','if(k>=20){let q=fxs(k,i,s,f);return vec4f(min(q.rgb*nGain(i.c.rgb,0.),vec3f(6000.)),q.a);}');
 if(name==='PDRAW'){c=rep(c,'if(ty==8){let r=length(i.uv);','if(ty==8){let r=length(i.uv);let gn=nGain(i.c.rgb,i.k.w);');c=rep(c,'return vec4f(i.c.rgb*a*pow(1-t,2.)*i.c.a*soft,0);}','return vec4f(min(i.c.rgb*gn*a*pow(1-t,2.)*i.c.a*soft*mix(1.,mix(.26,1.,smoothstep(45.,150.,length(i.w))),smoothstep(3.,8.,i.k.w)),vec3f(6000.)),0);}');c=rep(c,'else if(ty==2){al*=','else if(ty==2){al*=mix(.30,1.,smoothstep(35.,110.,length(i.w)));al*=');c=rep(c,'w*w/(r2+60.)*.10;','w*w/(r2+60.)*.10*mix(.35,1.,smoothstep(45.,150.,length(i.w)));')}
 if(name==='FINAL'){c=rep(c,'c*=E[0]*F.ex[1].z;','c*=mix(1.74,clamp(E[0],.55,2.1),.18)*F.ex[1].z;');c=rep(c,'vec3f(1.05,1.0,.94)','vec3f(1.0,1.0,.985)');c=rep(c,'vec3f(1.035,1.,.985)','vec3f(1.01,1.,1.0)')}
 if(name==='PROPS'){c=rep(c,'@fragment fn fs(i:VO)->GO{',FOE+'@fragment fn fs(i:VO)->GO{');const a='else if(m>=80){let q=mat2(m,i,n);';c=rep(c,a,'else if(m>=120||(m>=32&&m<=39)){let q=foeM(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;id=select(.2,.3,q.tr>0.);}\n '+a)}
 return c}
// 街を描くためのひと続きの文。材質の道具(縞・でこぼこ・外壁の色)は共通部の物をそのまま使う
export const cityCode=(props)=>props+CITY2+FSN;
// ---- 路面の照り返しと雨の幕。画面全体に足す
export const WETFS=/*wgsl*/`
@group(1)@binding(0)var tRf:texture_2d<f32>;@group(1)@binding(1)var tNn:texture_2d<f32>;@group(1)@binding(2)var tMm:texture_2d<f32>;@group(1)@binding(3)var tDd:texture_depth_2d;
@fragment fn fs(i:FO)->@location(0)vec4f{let px=vec2i(i.p.xy);let d=textureLoad(tDd,px,0);let dir=viewRay(i.uv);var o=vec3f(0.);var D=6000.;
 if(d>0.){let rp=relPos(i.uv,d);D=length(rp);let p=rp+F.cam.xyz;let id=textureLoad(tMm,px,0).a;let gn=textureLoad(tNn,px,0);
  if(gn.y>.8&&p.y<6.&&gn.w<.84&&id>.1&&id<.39){let wet=sat((.86-gn.w)/.50);let nv=sat(-dir.y);let Fr=.03+.97*pow(1-nv,5.);let j=ign(i.p.xy);
   // さざ波と雨粒の輪で左右に少し揺れ、手前へ長く伸びる
   let w1=textureSampleLevel(tNoise,sR,p.xz*.045+F.cam.w*.010,0.).rg-.5;let w2=textureSampleLevel(tNoise,sR,p.xz*.31-F.cam.w*.05,0.).rg-.5;let dx=(w1.x*.020+w2.x*.010)*mix(1.7,1.,wet)/(1.+D*.004);var S=vec3f(0.);var A=0.;let L_=mix(.20,.115,wet)*(.55+.75*sat(1-nv*1.6));
   for(var k=0;k<12;k++){let t=(f32(k)+j)/12.;let y=(t*1.30-.30)*L_;let w=exp(-pow((t-.23)*2.0,2.));let u=vec2f(i.uv.x+dx*(1.+t*2.)+(h21(vec2f(f32(k),j))-.5)*.0045,i.uv.y-y+w2.y*.012);if(u.y<.002||u.y>.998){continue;}S+=min(textureSampleLevel(tRf,sC,u,0.).rgb,vec3f(9.))*w;A+=w;}
   S/=max(A,.6);let T=exp(-D*F.cave[7].y*nDen(8.));o+=S*(Fr+.055*wet)*mix(.12,1.75,wet)*T;}}
 // 雨の幕: 奥ほど細かく、ゆっくり落ちて見える3枚。灯りのある所だけ白む
 let rn=nRain();if(rn>.02){let az=atan2(dir.z,dir.x);let el=dir.y/max(length(dir.xz),.2);for(var k=0;k<3;k++){let Z=array<f32,3>(70.,190.,520.)[k];if(D<Z){continue;}let sc=array<f32,3>(34.,80.,170.)[k];let u=vec2f(az*sc+el*sc*.10,el*sc*.055-F.cam.w*array<f32,3>(1.9,1.0,.52)[k]);let q=textureSampleLevel(tNoise,sR,u*vec2f(.21,.17)+f32(k)*.37,0.);let s=smoothstep(.60,.80,q.r*.6+textureSampleLevel(tNoise,sR,u*vec2f(.83,.11)+f32(k)*.71,0.).g*.5);let c=F.cam.xyz+dir*Z*1.4;let on=mix(.05,1.,nOut(c.xz,0.));o+=(nAir(c)*2.4*on+nBolt()*vec3f(.10,.13,.16)+vec3f(.0012))*s*rn*array<f32,3>(.55,.62,.55)[k];}}
 return vec4f(o,0.);}`;
// 近くの雨粒。箱の中を落ち続ける短い筋。自機の速さのぶんだけ流れる
export const RAIN=/*wgsl*/`
@group(1)@binding(0)var tDd:texture_depth_2d;
struct RV{@builtin(position)p:vec4f,@location(0)u:vec2f,@location(1)@interpolate(flat)c:vec3f,@location(2)z:f32};
@vertex fn vs(@builtin(vertex_index)v:u32,@builtin(instance_index)k:u32)->RV{var o:RV;let r=h33(vec3f(f32(k)*.731,f32(k)*.177+3.,f32(k%97u)));let B=vec3f(76.,46.,76.);let fall=vec3f(3.,-34.,2.);var q=r*B+fall*F.cam.w*(.85+.3*r.z);let c=F.cam.xyz+F.cf.xyz*30.;q=q-floor((q-c)/B+.5)*B;let rel=q-F.cam.xyz;let cv=(F.cam.xyz-F.pcam.xyz)/max(F.pcam.w,1e-3);let vr=(fall-cv)*.0115;let a=rel;let b=rel-vr;let A=F.vp*vec4f(a,1);let E=F.vp*vec4f(b,1);o.z=1.;o.c=vec3f(0.);o.u=vec2f(0.);
 if(k>=u32(nRain()*4200.)||A.w<.8||E.w<.8){o.p=vec4f(2.,2.,2.,1.);return o;}let e=vec2f(f32(v&1u)*2.-1.,f32((v>>1u)&1u));let P=mix(A,E,e.y);let d=normalize((E.xy/E.w-A.xy/A.w)*F.out.xy+vec2f(1e-4));let w=clamp(.020/A.w*F.out.y,.55,2.2);o.p=P+vec4f(vec2f(-d.y,d.x)*e.x*w/F.out.xy*2.*P.w,0.,0.);o.u=e;o.z=A.w;
 let on=mix(.06,1.,nOut(q.xz,0.));var L_=(nAir(q)*3.6+nMap(q.xz).rgb*.10*exp(-max(q.y,0.)/60.))*on+nBolt()*vec3f(.5,.6,.7);let j=q-F.jet.xyz+F.jetf.xyz*9.;L_+=vec3f(1.,.62,.34)*14.*F.fx2.y/(60.+dot(j,j));o.c=L_*.55*smoothstep(1.,6.,A.w)*(1-smoothstep(40.,66.,A.w))/max(1.,w*0.+1.);return o;}
@fragment fn fs(i:RV)->@location(0)vec4f{let d=textureLoad(tDd,vec2i(i.p.xy),0);if(d>i.p.z){discard;}let a=(1-i.u.x*i.u.x)*smoothstep(0.,.25,i.u.y)*(1-i.u.y*.6);return vec4f(i.c*a,0.);}`;
