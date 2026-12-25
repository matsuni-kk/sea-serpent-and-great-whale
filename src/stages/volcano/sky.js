// 空と空気。灰色の噴煙が天井のように広がり、地平にだけ夕焼けの帯が残る。火口の方角には噴煙の柱が立つ
import{LIB,inject}from'./lib.js';import{TERRAIN}from'./rock.js';
export const SUNV=[.62,.165,-.60];
export const SKY=pd=>/*wgsl*/`
const PD=vec3f(${pd.map(v=>v.toFixed(4)).join()});
fn n3_(p:vec3f)->vec4f{return textureSampleLevel(tV,s,p,0.);}
fn ash(p:vec3f,fine:bool)->f32{let h=(p.y-1300.)/2500.;if(h<0.||h>1.){return 0.;}let w=textureSampleLevel(tN,s,p.xz/52000.+vec2f(.21,.63),3.);let c=textureSampleLevel(tN,s,p.xz/17000.+vec2f(.07,.38),2.);var cov=w.r*.5+c.g*.5;
 // 日の沈む方だけ、天井が切れて空が見える
 let ld=dot(normalize(p.xz),normalize(U[0].xz));cov+=.13-.30*smoothstep(5000.,26000.,length(p.xz))*smoothstep(.25,.95,ld);var d=(cov-.40)*3.2;if(d<=0.){return 0.;}d=min(d,1.);let e=n3_(p/vec3f(6100.,4600.,6100.));let up=smoothstep(.10,1.,h);d-=(1-e.g)*mix(.35,1.25,up)*.8;d*=smoothstep(0.,.10+.12*e.r,h);if(!fine||d<=0.){return sat(d*2.);}let e2=n3_(p/1700.);d-=((1-e2.g)*.5+(1-e2.a)*.25)*.42;return sat(d*2.8);}
fn plume(p:vec3f,fine:bool)->f32{let q=p-PD*16500.;let y=max(p.y,0.);let ax=vec2f(-.10,.55)*(y*y/5200.);let r=length(q.xz-ax);let R=620.+y*.42;if(r>R*1.7){return 0.;}let e=n3_(vec3f(q.x,p.y*.8,q.z)/2300.+vec3f(.1,.2,.4));var d=1.15-r/R-(1-e.g)*.95;if(fine){let e2=n3_(vec3f(q.x,p.y*.9,q.z)/760.);d-=(1-e2.g)*.38;}return sat(d*3.);}
fn all_(p:vec3f,f:bool)->f32{return max(ash(p,f),plume(p,f));}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);let S=U[0].xyz;let mu=dot(d,S);let y=max(d.y,0.);let ld=dot(normalize(d.xz+vec2f(1e-5)),normalize(S.xz));
 // 晴れ間: 上は煤けた青、地平は太陽の側ほど赤い
 let w=pow(sat(ld*.5+.5),2.6);var c=mix(vec3f(.075,.115,.200),vec3f(.150,.160,.225),exp(-y*4.));c=mix(c,mix(vec3f(.155,.150,.185),vec3f(2.5,.86,.24),w),exp(-y*mix(9.,8.5,w)));c+=vec3f(3.4,1.75,.62)*exp(-y*15.)*pow(sat(ld),9.)+vec3f(9.,4.4,1.5)*pow(sat(mu),110.)+vec3f(1.6,.62,.18)*pow(sat(mu),12.);
 let hor=mix(vec3f(.125,.130,.165),vec3f(1.05,.44,.19),w*w);let sun=vec3f(6.4,2.9,1.25);
 if(d.y>.004){let pdh=dot(normalize(d.xz),normalize(PD.xz));var t0=1240./d.y;var t1=min(3740./d.y,62000.);let pc=pdh>.955&&d.y<.40;if(pc){t0=min(t0,13800.);t1=max(min(t1,62000.),19800.);}
  if(t0<60000.){let n=select(72,110,pc);let dt=(t1-t0)/f32(n);var T=1.;var A=vec3f(0);let j=fract(sin(dot(vec2f(i.xy),vec2f(12.9898,78.233)))*43758.5453);
   for(var k=0;k<n;k++){let t=t0+(f32(k)+j)*dt;let p=d*t+vec3f(0,60,0);let r=all_(p,true);if(r>.003){var od=0.;var ls=90.;var lp=p;for(var m=0;m<5;m++){lp+=S*ls;od+=all_(lp,m<2)*ls;ls*=1.9;}
     let sh=exp(-od*.010)*.85+exp(-od*.0022)*.22;let ph=.20+.55*pow(sat(mu*.5+.5),6.);let h=sat((p.y-1300.)/2500.);
     // 火口の赤い光が、噴煙の腹を下から照らす
     let g=p-PD*16500.;let gd=length(vec3f(g.x,(p.y-300.)*1.1,g.z));let glow=vec3f(5.6,1.02,.13)*exp(-gd/1350.);
     var L_=sun*sh*ph*.62+mix(vec3f(.040,.045,.060),vec3f(.125,.145,.195),h)*(.7+.6*n3_(p/2600.).b)+hor*.10*exp(-h*3.)+glow;{let q1=n3_(p/vec3f(5200.,3000.,5200.)+.3);let q2=n3_(p/1900.);let st=smoothstep(.30,.68,q1.g*.62+q2.b*.38);L_*=.42+1.05*st;/* 溶岩の海が雲の腹を赤く照らす */L_+=vec3f(.42,.095,.018)*exp(-h*6.5)*smoothstep(.40,.72,q1.b*.6+q2.r*.4);}let a_=1-exp(-r*.0065*dt);let hz=1-exp(-t/21000.);L_=mix(L_,hor*.72,hz*.88);A+=T*L_*a_;T*=1-a_;if(T<.012){break;}}}
   let fade=smoothstep(.004,.045,d.y);c=mix(c,c*T+A,fade);}}
 if(d.y<0.){c=mix(hor*.85,vec3f(.030,.020,.018),smoothstep(0.,-.10,d.y));}
 textureStore(o,i.xy,f,vec4f(min(c,vec3f(60.)),1));}`;
const TUBE=/*wgsl*/`fn holes(s:f32,u:f32)->f32{return exp(-((s-8960.)*(s-8960.)+u*u)/2400.)+exp(-((s-9420.)*(s-9420.)+u*u)/3400.)+exp(-((s-9840.)*(s-9840.)+u*u)/2700.);}
// 空が見えない所: 溶岩洞の中と、幕の裏の庇の下
fn roofed(p:vec3f)->f32{let q=lavaAt(p);if(abs(q.u)>150.||p.y>q.y+110.){return 0.;}let a=band(q.s,8500.,10105.,26.)*(1-min(.8,holes(q.s,q.u)));let b=band(q.s,7105.,8135.,30.)*(1-smoothstep(-20.,22.,q.u))*.80;return max(a,b);}`;
export function shader(pd){return(n,c,{swap,rep,has})=>{if(n==='TERRAIN')return TERRAIN;if(n==='BAKE_SKY')return swap(c,'main',SKY(pd));c=inject(c);
 if(has(c,'cloudSh'))c=swap(c,'cloudSh','fn cloudSh(p:vec3f)->f32{let n=textureSampleLevel(tNoise,sR,p.xz*.00021,0.).r;return L[71].p.w*mix(.35,1.,smoothstep(.36,.56,n));}');
 if(has(c,'skyVis'))c=swap(c,'skyVis',TUBE+'fn skyVis(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,mapUV(p),0);let t=sat((p.y-m.x)/120.);return mix(m.z,m.w,t)*(1-roofed(p));}');
 // 遠いほど灰の空気に溶ける。地平に近い空の色を使い、区間ごとの明るさを掛ける
 if(has(c,'aerial'))c=swap(c,'aerial','fn aerial(col:vec3f,rp:vec3f)->vec3f{let d=length(rp);let dir=rp/max(d,.001);let y0=max(F.cam.y,0.);let y1=max(F.cam.y+rp.y,0.);let avg=exp(-(y0+y1)*.5/1500.);let ex=vec3f(.92,1.,1.12)*6.2e-5*d*avg;let T=exp(-ex*max(L[70].p.z,1.));let sd=normalize(vec3f(dir.x,max(dir.y,.045),dir.z));var sk=textureSampleLevel(tSky,sC,sd,4.5).rgb;sk=mix(sk,vec3f(lum(sk)),L[71].c.w)*L[71].c.xyz;return col*T+sk*(1-T)*max(L[70].p.w,.6);}');
 if(n==='FROX'){c=swap(c,'dens','fn dens(p:vec3f,cv:f32)->f32{let q=lavaAt(p);let h=p.y-q.y;let n=textureSampleLevel(tVol,sR,p*vec3f(.0024,.0046,.0024)+vec3f(F.cam.w*.006,-F.cam.w*.010,0.),0.);let n2=textureSampleLevel(tVol,sR,p*.0098+vec3f(0.,-F.cam.w*.022,0.),0.);let k=smoothstep(.36,.74,n.r*.72+n2.g*.30);let on=q.on*(1-smoothstep(q.W,q.W+160.,abs(q.u)));let ash=band(q.s,14850.,18700.,140.);let tb=band(q.s,8500.,10100.,60.);return .00005+on*(.0021*k*exp(-max(h,0.)/26.)+.00012)+ash*(.0017*k*exp(-max(h,0.)/60.)+.00042)+tb*.0006*k;}');
  c=rep(c,'textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*.15','textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*L[71].p.xyz*.15');
  c=rep(c,'var v=vec4f(L_*d,d);','{let q=lavaAt(p);let h=max(p.y-q.y,0.);let k=q.on*(1-smoothstep(q.W*.7,q.W+110.,abs(q.u)));L_+=vec3f(1.,.21,.030)*k*exp(-h/20.)*L[65].c.z*mix(.15,.055,step(21500.,q.s));}var v=vec4f(L_*d,d);')}
 if(n==='LIGHT'){c=rep(c,'textureSampleLevel(tIrr,sC,n,0.).rgb*warm;','textureSampleLevel(tIrr,sC,n,0.).rgb*warm*L[71].p.xyz;');c=rep(c,'mix(sv,1.,sat(R.y)*.35*(1-cv));sp=','mix(sv,1.,sat(R.y)*.10)*L[71].p.xyz;sp=');
  c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(.018,.013,.011)*L[71].p.w;}');
  c=swap(c,'stageLit',`fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{let q=lavaAt(p);if(q.on<.01){return vec3f(0.);}var c=df/PI*lavaE(p,n)*mix(ao,1.,.25)*(1-.30*band(q.s,8480.,10120.,30.));{let k=band(q.s,7110.,8130.,40.)*step(-140.,q.u);if(k>.01){let du=62.-q.u;let S_=vec3f(-q.d.y,0.,q.d.x);let sg=sign(du);let nl=max(0.,dot(n,S_)*sg*.8+.2);c+=df*vec3f(1.,.20,.026)*k*nl*exp(-abs(du)/95.)*exp(-max(p.y-q.y-70.,0.)/40.)*9.*(.7+.6*textureSampleLevel(tNoise,sR,vec2f(q.s*.004,F.cam.w*.11),0.).r)*mix(ao,1.,.2);}}
 // つやのある面には、溶岩の明るさそのものが映る
 let R=reflect(-v,n);if(R.y<-.02){let h=max(p.y-q.y,.5);let t=h/-R.y;let u=q.u+dot(R.xz,q.d)*t;let in_=smoothstep(q.W+20.,q.W-12.,abs(u));let fr=f0+(1-f0)*pow(1-abs(dot(n,v)),5.);c+=vec3f(1.,.215,.03)*L[65].c.z*q.on*in_*fr*(1-r*r)*mix(.8,3.6*pow(sat(1.15-r*1.9),2.),band(q.s,8480.,10120.,30.))*ao*exp(-t/500.);}return c;}`);
  c=rep(c,'c+=stageLit(p,rp,n,v,df,f0,r,ao);','c+=stageLit(p,rp,n,v,df,f0,r,ao);if(abs(gm.a-.92)<.02){c+=hotCol(tr);}');
  c=c.replace('if(tr>0.){c+=F.sunc.rgb*s*al*tr*(.10','if(tr>0.&&abs(gm.a-.92)>.02){c+=F.sunc.rgb*s*al*tr*(.10').replace('c+=E*al*tr*.08;','c+=E*al*tr*.08*step(.02,abs(gm.a-.92));');
  // 滝の裏: 落ちる溶岩の幕が、向かいの岩を横から照らす
  // 稲妻: 噴煙の中で光る。枝は方角の面の上に折れ線で描く
  c=swap(c,'skyCol',`fn skyCol(dir:vec3f,uv:vec2f)->vec3f{var c=textureSampleLevel(tSky,sC,dir,0.).rgb;c=mix(c,vec3f(lum(c)),L[71].c.w)*L[71].c.xyz*mix(1.12,.40,smoothstep(.03,.42,dir.y));let B=L[65].p;if(B.w>.003){let g=normalize(cross(B.xyz,vec3f(0,1,0)));let x=dot(dir,g)/max(dot(dir,B.xyz),.05);let y=dir.y-B.y;if(dot(dir,B.xyz)>.6){let cl=textureSampleLevel(tNoise,sR,vec2f(x*.5+B.x*3.,dir.y*.7),0.).r;c+=vec3f(.62,.60,1.)*B.w*exp(-(x*x*7.+y*y*9.))*(.25+1.9*smoothstep(.35,.7,cl));var w=0.;for(var k=0;k<3;k++){let f=f32(k);let sd=B.z*41.+f*7.3;let y2=y+f*.045;let bx=(textureSampleLevel(tNoise,sR,vec2f(y2*.9+sd,sd*.37),0.).r-.5)*.34+(textureSampleLevel(tNoise,sR,vec2f(y2*5.+sd,.7),0.).g-.5)*.07+f*(.09*(y2+.02)-.02);let lo=select(-.20,-.02-.06*f,k>0);w+=(1-smoothstep(.0008,.0032,abs(x-bx)))*step(lo,y)*step(y,.10-f*.03)*select(1.,.45,k>0);}c+=vec3f(.85,.82,1.)*w*B.w*16.;}}
 let mu=dot(dir,F.sun.xyz);c+=F.sunc.rgb*L[71].p.w*(.9*smoothstep(.99990,.99997,mu)*30.*exp(-lum(c)*.05)+.10*pow(sat(mu),900.));let f=fog(uv,2100.);return mix(c,c*f.a+f.rgb,smoothstep(.25,.0,dir.y));}`)}
 return c}}
