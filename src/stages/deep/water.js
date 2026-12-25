// 海の中の光。1枚の「波のタイル」(毎コマ計算)を、海底の光の網・光の筋・水面の裏側・漂う塵がそろって読む
import{course,Z0,SURF}from'./plan.js';import{at}from'../track.js';import{COMMON}from'../../wgsl_common.js';import{VS_FULL}from'../../gfx.js';import{norm,rng}from'../../math.js';import{Solid}from'./solid.js';import{Burst}from'./burst.js';import{meshes,place_}from'./wreck.js';import{FORMS,DEFORM,ENEMY,FLASH}from'./forms.js';import{PID}from'../../citystyle.js';import{C as SPAL}from'../../seakit.js';
export const SUN=norm([.50,.80,.33]),TL=150,TN=512; // 光の向き・タイル1枚の大きさm・画素
const n=x=>{const s=String(+(+x).toFixed(6));return/[.e]/.test(s)?s:s+'.'};
// 面から毎コマ渡す値の置き場: cave[0]=(前照灯, 光の筋, 塵) cave[1]=(空の明るさ, 砂の照り返し, 赤の消えやすさ) cave[2]=水の色
export const slot=(C,i)=>Math.round((.09+.82*i/7)*(C.lines[2].N-1));
// 波: タイルの端でつながるよう、波数は整数。[kx,ky,傾き,位相]。風下へ寄せつつ広く散らし、交わりが網の目になる
const WV=(()=>{const r=rng(77),L=[];for(let i=0;i<16;i++){const K=2.6+7.6*Math.pow(i/15,.9),a=.5+(r()-.5)*2.7;let x=Math.round(Math.cos(a)*K),y=Math.round(Math.sin(a)*K);if(!x&&!y)x=3;const k=Math.hypot(x,y);L.push([x,y,.105*Math.pow(k/5,-.35),r()*6.283])}return L})();
const WAVE=`const WV=array<vec4f,${WV.length}>(${WV.map(w=>`vec4f(${w.map(n).join(',')})`).join(',')});
fn slope(u:vec2f,t:f32)->vec2f{var s=vec2f(0.);for(var i=0;i<${WV.length};i++){let w=WV[i];let k=length(w.xy);let ph=6.2831853*dot(w.xy,u)-t*sqrt(9.8*6.2831853*k/${n(TL)})+w.w;s+=w.xy/k*w.z*cos(ph);}return s;}`;
const NET=`struct Q{t:f32,a:f32,b:f32,c:f32};@group(0)@binding(0)var<uniform> U:Q;${WAVE}
struct O{@builtin(position)p:vec4f,@location(0)o:vec2f,@location(1)@interpolate(flat)k:f32};const G=200u;
@vertex fn vs(@builtin(vertex_index)i:u32,@builtin(instance_index)j:u32)->O{let c=i/6u;let q=vec2u(c%G,c/G);let e=array<vec2u,6>(vec2u(0,0),vec2u(1,0),vec2u(1,1),vec2u(0,0),vec2u(1,1),vec2u(0,1))[i%6u];let u=(vec2f(q+e)/f32(G))*1.36-.18;let v=u-slope(u,U.t)*select(U.a,U.b,j==1u);var o:O;o.p=vec4f(v*2-1,0,1);o.o=u;o.k=f32(j);return o;}
@fragment fn fs(i:O)->@location(0)vec4f{let a=dpdx(i.o);let b=dpdy(i.o);let I=min(abs(a.x*b.y-a.y*b.x)*${n(TN*TN)},14.);return vec4f(I*(1-i.k),I*i.k,0,0);}`;
const MERGE=`struct Q{t:f32,a:f32,b:f32,c:f32};@group(0)@binding(0)var<uniform> U:Q;@group(0)@binding(1)var tC:texture_2d<f32>;@group(0)@binding(2)var o:texture_storage_2d<rgba16float,write>;${WAVE}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let u=(vec2f(i.xy)+.5)/${n(TN)};let s=slope(u,U.t);let q=vec2i(i32(i.x),${TN-1}-i32(i.y));var c=vec2f(0);for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let w=array<f32,2>(.5,.25)[abs(x)]*array<f32,2>(.5,.25)[abs(y)];c+=w*textureLoad(tC,(q+vec2i(x,y)+${TN})%${TN},0).rg;}}textureStore(o,i.xy,vec4f(c,s));}`;
// ---- 全部のシェーダーに入る水の関数
const ZP=()=>{const m=course().main;return[1,2,3,4].map(i=>{const a=at(m,Z0[i]);return`vec4f(${[a.x,a.z,a.hx,a.hz].map(n).join(',')})`}).join(',')};
const W0=()=>`const SY=${n(SURF)};const WT=${n(TL)};const ZP=array<vec4f,4>(${ZP()});
fn zn(p:vec3f)->f32{var z=0.;for(var i=0;i<4;i++){z+=smoothstep(-90.,90.,dot(p.xz-ZP[i].xy,ZP[i].zw));}return z;} // 区間の番号 0〜4
fn sunq(p:vec3f)->vec2f{return p.xz+F.sun.xz/F.sun.y*(SY-p.y);}
fn EX()->vec3f{return F.zone.y*vec3f(F.cave[1].z,1.,.74);} // 水が光を吸う割合。赤から先に消える
fn sunw(p:vec3f)->vec3f{return F.sunc.rgb*exp(-vec3f(.0170,.0052,.0040)*vec3f(clamp(F.zone.x-p.y,-52.,260.),vec2f(clamp(F.zone.x-p.y,-140.,260.))));}
fn ambw(p:vec3f)->vec3f{return F.zone.z*mix(vec3f(1.),F.cave[2].xyz,.75)*exp(-vec3f(.0130,.0048,.0036)*vec3f(clamp(F.zone.x-p.y,-52.,260.),vec2f(clamp(F.zone.x-p.y,-140.,260.))));}
fn net(p:vec3f,lod:f32)->f32{let sh=smoothstep(105.,190.,SY-p.y);let q=sunq(p)*1.75;if(sh<.999){let a=textureSampleLevel(tMap,sR,q*2.2/WT,lod+1.1);let b=textureSampleLevel(tMap,sR,vec2f(q.x*.83-q.y*.56,q.x*.56+q.y*.83)*2.2/(WT*1.61)+.37,lod+1.1);let f=a.r*.62+b.r*.62*mix(a.r,1.,.35)-.24;let c=netc(q,p,lod);let v=mix(f,c,sh);return v/(1.+.30*max(v-1.,0.));}return netc(q,p,lod);}
fn netc(q:vec2f,p:vec3f,lod:f32)->f32{let a=textureSampleLevel(tMap,sR,q/WT,lod);let b=textureSampleLevel(tMap,sR,vec2f(q.x*.83-q.y*.56,q.x*.56+q.y*.83)/(WT*1.61)+.37,lod);let k=smoothstep(70.,330.,SY-p.y);return mix(a.r,a.g,k)*.62+mix(b.r,b.g,k)*.62*mix(a.r,1.,.35)-.24;}
// 岩の層と割れ目: 傾いた層ごとに、ずれた縦の割れ目で塊に分かれる。戻り=[面の傾き3つ, 割れ目の暗さ] id=塊ごとの色
struct Cg{t:vec3f,k:f32,id:f32};
fn crag(p:vec3f,n:vec3f,S:f32)->Cg{var o:Cg;let w=textureSampleLevel(tNoise,sR,vec2f(p.x+p.z*.7,p.y*1.6)*.0061,0.);let w2=textureSampleLevel(tNoise,sR,vec2f(p.x-p.z*.6,p.y)*.043/S*7.,0.);
 let v=(p.y+(w.r-.5)*22.+p.x*.07+(w2.g-.5)*S*.42)/S;let L=floor(v);let f=v-L;let hL=h21(vec2f(L,3.1));let W=S*(1.0+1.5*hL);let u=(p.x*.92+p.z*.8+(w.g-.5)*18.+(w2.b-.5)*S*.5)/W+hL*9.7;let U=floor(u);let g=u-U;let id=h21(vec2f(U*1.7+.3,L*2.3));let id2=h21(vec2f(U+7.7,L*1.3-3.));
 let dv=min(f,1-f)*S;let du=min(g,1-g)*W+select(0.,S,id2>.72);let e=min(dv*mix(1.6,.8,hL),du);o.k=smoothstep(.02*S,(.10+.10*w2.r)*S,e);o.id=id;
 let tg=normalize(vec3f(-n.z,.0001,n.x));let up=cross(tg,n);let U2=up*sign(up.y+1e-4);o.t=tg*((id-.5)*.85+(smoothstep(.10,0.,1-g)-smoothstep(.10,0.,g))*.7)+U2*((id2-.42)*.62+(smoothstep(.20,0.,1-f)*1.1-smoothstep(.14,0.,f)*.8));return o;}
// 割れた面: なめらかな向きを、塊ごとに決まった数の平らな面へ吸い付かせる
fn fct(n:vec3f,ph:f32)->vec3f{let st=6.2831853/9.;let b=(floor(atan2(n.z,n.x)/st+ph)+.5-ph)*st;let y=clamp((floor(n.y*2.4+ph*3.)+.5-ph*3.)/2.4,-.93,.93);let c=sqrt(1-y*y);return vec3f(cos(b)*c,y,sin(b)*c);}
fn wcol(dir:vec3f,y:f32)->vec3f{let u=dir.y;var c=mix(vec3f(.0006,.0052,.0150),vec3f(.0030,.0330,.0520),smoothstep(-.75,.06,u));c=mix(c,vec3f(.020,.130,.150),smoothstep(.02,.80,u));c+=vec3f(.022,.075,.064)*pow(sat(dot(dir,F.sun.xyz)),6.);let hot=smoothstep(1.1,1.7,F.cave[2].x);return c*F.cave[2].xyz*F.zone.z*exp(vec3f(.010,.0056,.0036)*clamp(y-F.zone.x,-200.,120.))+vec3f(.060,.0150,.0034)*hot*pow(sat(.34-u),1.6)*exp(-max(y-F.zone.x+20.,0.)*.016);}
// 熱水の谷の床の割れ目。光る線と、まわりの焼けた岩。[線, 焼け]
fn rift(q:vec2f,w:f32)->vec2f{let a=textureSampleLevel(tNoise,sR,q*.0043+vec2f(.13,.71),0.);let b=textureSampleLevel(tNoise,sR,q*.0119+a.gb*.12,0.);let m=smoothstep(.34,.52,textureSampleLevel(tNoise,sR,q*.0021+.37,0.).b);let r1=abs(a.r-.5);let r2=abs(b.g-.5);let k=max(1-smoothstep(.006*m,.006*m+.006+w,r1),(1-smoothstep(.004*m,.004*m+.008+w,r2))*.6)*m;return vec2f(k,(exp(-r1*26.)+.5*exp(-r2*20.))*m);}
`;
const LIT=`
fn sh1(rp:vec3f)->f32{let D=length(rp);for(var i=0;i<3;i++){if(D>F.cs[i]*.95){continue;}let q=F.cas[i]*vec4f(rp,1);let uv=vec2f(q.x*.5+.5,.5-q.y*.5);if(any(uv<vec2f(.003))||any(uv>vec2f(.997))||q.z>1.){continue;}return textureSampleCompareLevel(tSh,sS,uv,i,q.z-.0006);}return 1.;}
// 光の筋: 視線に沿って、その場所へ届く光の濃さ(波のタイルを太陽の向きへ延ばした物)と、建物や岩の影を足し合わせる
fn shaft(dir:vec3f,D:f32,px:vec2f)->vec3f{let K=F.cave[0].y;if(K<.004){return vec3f(0.);}let L=min(D,620.);let j=ign(px);var s=vec3f(0.);let E=EX();for(var i=0;i<16;i++){let u=(f32(i)+j)/16.;let t=L*u*u*.55+L*u*.45;let dt=L/16.*(1.1*u+.45);let rp=dir*t;let p=rp+F.cam.xyz;if(p.y>SY){break;}let q=sunq(p);let g=textureSampleLevel(tMap,sR,q/WT*.62,2.2).g;let w=textureSampleLevel(tNoise,sR,q*.0021+vec2f(F.cam.w*.0011,0.),0.);let k=pow(max(g-.62,0.),1.7)*smoothstep(.36,.62,w.r)*2.4+.05;s+=k*sh1(rp)*dt*exp(-E*t*1.25)*exp(-vec3f(.0150,.0060,.0050)*max(F.zone.x+60.-p.y,-60.));}
 let mu=dot(dir,F.sun.xyz);return vec3f(.30,.74,.70)*F.cave[2].xyz*F.sunc.g*K*s*(.30+1.25*pow(sat(mu),3.)+.18*pow(1-abs(mu),2.))*.00062;}
fn skyCol(dir:vec3f,uv:vec2f)->vec3f{let far=wcol(dir,F.cam.y);var c=far;let E=EX();var D=2000.;
 if(dir.y>.012){let t=(SY-F.cam.y)/dir.y;D=t;let T=exp(-E*t*.92);if(T.b>.004){let q=F.cam.xz+dir.xz*t;let fp=t*.0011/max(dir.y,.05);let l0=log2(max(fp/(WT/512.),1.));let a=textureSampleLevel(tMap,sR,q/WT,l0).ba;let b0=textureSampleLevel(tMap,sR,vec2f(q.x*.8-q.y*.6,q.x*.6+q.y*.8)/(WT*.271)+.2,l0+1.9).ba;let b=vec2f(b0.x*.8+b0.y*.6,-b0.x*.6+b0.y*.8);let d=textureSampleLevel(tMap,sR,vec2f(q.x*.28+q.y*.96,-q.x*.96+q.y*.28)/(WT*4.3)+.6,max(l0-2.1,0.)).ba;
   let s=a*1.05+b*.62+d*.55;let nd=normalize(vec3f(s.x,-1.,s.y));let ci=sat(dot(-dir,nd));let s2=1.769*(1-ci*ci);let sg=.05+.035*l0;let win=smoothstep(1.+sg,1.-sg*1.6,s2);let ct=sqrt(max(1-min(s2,1.),0.));let fr=.02+.98*pow(1-ct,5.);
   let rd=reflect(dir,nd);let refl=wcol(rd,SY-30.)*1.25+vec3f(.02,.10,.10)*F.zone.z*sat(s.x*2.+.1);let td=normalize(refract(dir,nd,1.33)+vec3f(0,1e-4,0));let sd=sat(dot(td,F.sun.xyz));let sky=F.cave[1].x*(vec3f(.42,.92,1.05)*(.55+.6*td.y)+vec3f(1.,.95,.80)*(2.6*pow(sd,10.)+22.*pow(sd,160.)));
   let sf=mix(refl,mix(sky,refl,fr),win);c=sf*T+far*(1-T);}}
 let f=fog(uv,2100.);return c*f.a+f.rgb+shaft(dir,D,uv*F.res.xy);}
fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{
 // 明るい砂からの照り返し: 下を向いた面ほど受ける
 let up=sat(.5-.5*n.y);var c=df*sunw(p)*vec3f(.085,.10,.085)*up*up*ao*F.cave[1].y;
 // 熱水の谷: 床の割れ目から上へ差す光。低い所・横や下を向いた面ほど受ける
 let z3=sat(1-abs(zn(p)-3.));if(z3>.01){let hh=max(p.y-F.zone.x+62.,0.);let q=textureSampleLevel(tNoise,sR,p.xz*.0036+.2,2.).b;c+=df*vec3f(1.,.33,.085)*z3*(.55+.45*dot(n,vec3f(0.,-1.,0.)))*exp(-hh/112.)*mix(.45,1.,smoothstep(.30,.60,q))*3.3*ao;}
 // 縁取り: 水に散った光が輪郭の外から回り込む
 let rim=pow(1-sat(abs(dot(n,v))),3.);c+=(df*.7+.012)*wcol(normalize(n+vec3f(0,.6,0)),p.y)*rim*1.5*ao;
 // 前照灯: 暗い所ほど効く。進む向きへ広がる、わずかに暖かい光
 let h=F.cave[0].x;if(h>.01){let o=F.jet.xyz+F.jetu.xyz*2.;let q=o-p;let d=length(q);let l=q/max(d,.1);let ax=dot(-l,F.jetf.xyz);let sp=smoothstep(.62,.985,ax)+.28*smoothstep(.25,.9,ax);let E=vec3f(1.12,1.0,.86)*(h*sp*9000./(d*d+5200.))*exp(-EX()*d*1.3);let x=sat(dot(n,l));c+=E*(df/PI*x+ggx(n,v,l,max(r,.25),f0)*.7)*ao;}
 return c;}
`;
export function shader(nm,c,{swap,rep,has}){
 if(nm==='BAKE_SKY'){const i=c.indexOf('@compute');return c.slice(0,i)+`@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);let u=d.y;var c=mix(vec3f(.006,.022,.046),vec3f(.030,.150,.205),smoothstep(-.8,.1,u));c=mix(c,vec3f(.22,.80,.86),smoothstep(.0,.85,u));c+=vec3f(.9,1.3,1.1)*pow(max(dot(d,U[0].xyz),0.),24.);textureStore(o,i.xy,f,vec4f(c+hold(d)*0.,1));}
fn hold(d:vec3f)->vec3f{return textureSampleLevel(tV,s,d,0.).rgb+textureSampleLevel(tN,s,d.xz,0.).rgb+vec3f(U[0].w);}`}
 if(has(c,'cloudSh')){
  c=swap(c,'cloudSh',W0()+`fn cloudSh(p:vec3f)->f32{let D=length(p-F.cam.xyz);let l=log2(max(D*.0033/(WT/512.),1.));return mix(1.,max(net(p,l),.05),F.zone.w*(1-smoothstep(500.,1100.,D)));}`);
  c=swap(c,'farSh','fn farSh(p:vec3f)->f32{return 1.;}');c=swap(c,'skyVis','fn skyVis(p:vec3f)->f32{return .92;}');c=swap(c,'cave','fn cave(p:vec3f)->f32{return 0.;}');
  c=swap(c,'aerial','fn aerial(col:vec3f,rp:vec3f)->vec3f{let d=length(rp);let T=exp(-EX()*d);return col*T+wcol(rp/max(d,.01),F.cam.y+rp.y*.45)*(1-T);}')}
 if(nm==='LIGHT'){c=swap(c,'sunVis','fn sunVis(rp:vec3f,n:vec3f,px:vec2f)->f32{let p=rp+F.cam.xyz;return casSh(rp,n,px)*mix(.74,cloudSh(p),smoothstep(-.02,.50,n.y));}'); // 光の網は上を向いた面にだけ
  c=swap(c,'skyCol',LIT.slice(0,LIT.indexOf('fn stageLit')));c=swap(c,'stageLit',LIT.slice(LIT.indexOf('fn stageLit')));c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(0.);}');c=c.replaceAll('F.sunc.rgb*s*','sunw(p)*s*');
  c=rep(c,'textureSampleLevel(tIrr,sC,n,0.).rgb*warm;','textureSampleLevel(tIrr,sC,n,0.).rgb*warm*ambw(p);');c=rep(c,'var sp=textureSampleLevel(tSpec,sC,R,r*5.).rgb*mix(','var sp=ambw(p)*textureSampleLevel(tSpec,sC,R,r*5.).rgb*mix(');
  c=rep(c,'let E=lcol(k,0.)*w*w/(r2+select(4.,90.,jsrc(k)))','let E=lcol(k,0.)*exp(-EX()*sqrt(r2))*w*w/(r2+select(4.,90.,jsrc(k)))');c=rep(c,'let f=fog(i.uv,zv);return vec4f(c*f.a+f.rgb,0);}','let f=fog(i.uv,zv);return vec4f(c*f.a+f.rgb+shaft(dir,length(rp),i.p.xy),0);}')}
 if(nm==='FROX'){c=swap(c,'dens',`fn dens(p:vec3f,cv:f32)->f32{let n=textureSampleLevel(tVol,sR,p*vec3f(.0061,.0092,.0061)+vec3f(F.cam.w*.004,0,F.cam.w*.003),0.);return .00022+.0011*smoothstep(.44,.78,n.r)*F.cave[0].z*.5;}`);
  const a=c.indexOf('var L_=F.sunc.rgb*s*ph'),b=c.indexOf('let nl=i32(F.fx.w)',a);if(a<0||b<0)throw Error('FROXの差し替え先がない');c=c.slice(0,a)+'var L_=wcol(dir,p.y)*.9+vec3f(s*ph*vis)*0.;'+c.slice(b);c=rep(c,'/(r2+30.)*.08;}','/(r2+160.)*.030*exp(-EX()*sqrt(r2)*1.4);}')}
 if(nm==='FINAL')c=rep(c,'c*=E[0]*F.ex[1].z;','c*=mix(1.05,clamp(E[0],.4,2.4),.25)*F.ex[1].z;');
 if(nm==='TERRAIN'){
  c=rep(c,'c*=tint;c=mix(c,vec3f(lum(c))*tint,.25+.5*zH);','let L0=lum(c);');c=rep(c,'let flat_=smoothstep(.60,.80,n.y+(nf.r-.5)*.34+(h-.5)*.22);','let flat_=0.;');c=rep(c,'let sn=zH*','let sn=0.*');c=rep(c,'let wet=(1-smoothstep(1.5,7.+nf.g*5.,p.y))*(1-sn);','let wet=0.;');c=rep(c,'let ice=cave(p)','let ice=0.*cave(p)');
  c=rep(c,' return pack(c,ao,N,rough,0.,0.,ice*.8+sn*.25,0.,vel(i.c,i.q));}',` var hotE=0.;{let Z=zn(p);let z0=1-sat(Z);let z1=sat(1-abs(Z-1.));let z2=sat(1-abs(Z-2.));let z3=sat(1-abs(Z-3.));let z4=sat(Z-3.);let L1=L0*2.6;
  // 砂と泥: 流れの向きへ並ぶさざ波の模様。流れは1つで、同じ向きに伸びる
  let g=tri(1,p,n,px,py,vec2f(23.),.8);let w0=textureSampleLevel(tNoise,sR,p.xz*.0047,0.);let w1=textureSampleLevel(tNoise,sR,p.xz*.031,0.);let ph=dot(p.xz,vec2f(.62,.78))*.86+w0.r*21.+w1.g*2.6;let rf=1-smoothstep(130.,420.,D);let rp_=pow(.5+.5*sin(ph),1.6);
  let fl=smoothstep(.62,.86,n.y+(w1.r-.5)*.22-(h-.5)*.12);
  var sd=vec3f(.60,.49,.33)*z0+vec3f(.36,.315,.235)*z1+vec3f(.27,.255,.215)*z2+vec3f(.120,.108,.100)*z3+vec3f(.230,.225,.215)*z4;sd*=(.72+.55*lum(g.c)*2.)*(.86+.28*w0.g)*mix(1.,.72+.50*rp_,rf*fl*(.35+.65*max(z0,z2)));sd=mix(sd,vec3f(.105,.100,.085)*(.6+.9*w1.g),z2*smoothstep(.52,.66,w0.b*.55+w1.r*.45)*.75);
  let sN=normalize(g.n+vec3f(.62,0.,.78)*cos(ph)*.30*rf*(z0+.45*z1+1.1*z2)+(vec3f(w1.g,.5,w1.b)-.5)*1.3*rf*z2);
  // 岩: 区間で地の色を変える。浅瀬は珊瑚の殻、街は泥をかぶった岩、墓場は灰、谷は黒い玄武岩、海溝は冷たい片岩
  let b0=textureSampleLevel(tNoise,sR,vec2f(p.x+p.z*.7,p.y*1.4)*.013,0.);let b1=textureSampleLevel(tNoise,sR,vec2f(p.z-p.x*.4,p.y*1.3)*.041,0.);
  var co=mix(vec3f(.42,.27,.16),vec3f(.50,.20,.14),smoothstep(.44,.60,b0.r));co=mix(co,vec3f(.24,.22,.09),smoothstep(.52,.68,b1.g)*.8);co=mix(co,vec3f(.58,.42,.24),smoothstep(.56,.70,b1.r)*.7);co=mix(co,vec3f(.42,.17,.20),smoothstep(.58,.70,b0.g)*.8);
  var rk=co*z0+vec3f(.30,.285,.25)*z1+vec3f(.235,.23,.22)*z2+vec3f(.080,.074,.072)*z3+vec3f(.200,.190,.185)*z4;rk*=.42+L1*.95;
  // 熱水のまわりだけ、硫黄の黄と鉄の橙が筋になって垂れる
  let mn=smoothstep(.55,.74,textureSampleLevel(tNoise,sR,vec2f((p.x-p.z)*.012+b1.g*.035,p.y*.0075),0.).b)*z3*(.35+.65*smoothstep(.38,.60,b1.b));rk=mix(rk,mix(vec3f(.46,.13,.035),vec3f(.58,.27,.09),b1.r)*(.35+L1),mn*.50*smoothstep(.75,.2,n.y));
  // 層と割れ目。大きい塊の中を、近くでは小さい塊がさらに割る
  let ck=(1-smoothstep(330.,760.,D))*(.70*z0+.62*z1+.62*z2+.42*z3+z4);var tl=vec3f(0.);var nr=N;if(ck>.02){let S=select(6.5,10.5,Z>3.5);let A=crag(p,n,S);let q2=(1-smoothstep(70.,210.,D));rk*=mix(1.,mix(.26,1.,A.k)*(.70+.62*A.id),ck);tl=A.t*ck*.46;nr=mix(N,fct(n,A.id),ck*.70);ao*=mix(1.,mix(.45,1.,A.k),ck);if(q2>.02){let B=crag(p+31.7,n,S*.27);rk*=mix(1.,mix(.42,1.,B.k)*(.82+.36*B.id),ck*q2);tl+=B.t*ck*q2*.34;nr=mix(nr,fct(n,fract(B.id+.37)),ck*q2*.38);}}
  // 棚に積もった雪のような沈殿
  let dst=smoothstep(.30,.74,n.y+(b1.b-.5)*.5)*(z4*.75+z2*.6+z3*.35+z1*.5);rk=mix(rk,sd*1.25,dst);
  c=mix(rk,sd,fl);N=normalize(mix(normalize(nr+tl),sN,fl));rough=mix(.80,.95,fl);ao=mix(ao,i.ao*mix(.75,1.,g.h),fl);
  // 谷の床: 割れ目の光、焼けた縁、硫黄と菌の白い敷物
  if(z3>.01){let lo=smoothstep(26.,-8.,p.y-F.zone.x+62.)*smoothstep(.35,.7,n.y)*smoothstep(.45,.95,z3)*(1-smoothstep(300.,560.,D));let rv=rift(p.xz,D*.000045);let mt=smoothstep(.54,.70,textureSampleLevel(tNoise,sR,p.xz*.017+.6,0.).r)*smoothstep(.12,.45,rv.y)*(1-smoothstep(.55,.9,rv.y));c=mix(c,mix(vec3f(.52,.45,.27),vec3f(.60,.40,.10),w1.b),mt*lo*.8);c=mix(c,vec3f(.050,.036,.030),smoothstep(.5,.95,rv.y)*lo*.8);let pu=.8+.2*sin(F.cam.w*1.3+p.x*.05+p.z*.07);c=mix(c,vec3f(1.,.27,.045),rv.x*lo);hotE=(rv.x*11.+.35*smoothstep(.6,1.1,rv.y)*lum(g.c))*lo*pu;c=mix(c,vec3f(1.,.24,.04),.30*smoothstep(.75,1.2,rv.y)*lo);}}
 return pack(c,ao,N,rough,0.,hotE,0.,0.,vel(i.c,i.q));}`)}
 return c}
// ---- 漂う塵: カメラのまわりの箱に敷き詰めた点。箱から出た点は反対側から入り直す。流れは1つ
const SNOW=COMMON=>`${COMMON}
struct O{@builtin(position)p:vec4f,@location(0)q:vec2f,@location(1)c:vec3f};
@vertex fn vs(@builtin(vertex_index)i:u32,@builtin(instance_index)k:u32)->O{let r=h33(vec3f(f32(k%97u),f32(k/97u),7.3));let r2=h33(vec3f(f32(k/97u),3.1,f32(k%97u)));let near=k%3u==0u;let B=select(vec3f(260.,150.,260.),vec3f(90.,60.,90.),near);
 let base=r*B+vec3f(-1.9,-.55,1.2)*F.cam.w*(.6+.8*r2.x)+vec3f(sin(F.cam.w*.7+r2.y*6.),cos(F.cam.w*.5+r2.z*6.),0.)*.5;var d=base-F.cam.xyz;d=d-B*floor(d/B+.5);let p=d;let c=F.vp*vec4f(p,1);let pv=F.pvp*vec4f(p+F.cam.xyz-F.pcam.xyz,1);var o:O;let D=length(p);
 let e=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[i];if(c.w<1.2||pv.w<.5){o.p=vec4f(0,0,-1,1);return o;}
 let sz=(.030+.085*pow(r2.y,4.))*select(1.6,1.,near);let asp=F.res.x/F.res.y;let a=c.xy/c.w;var m=(a-pv.xy/pv.w)*.42;let ml=length(m*vec2f(asp,1.));let mx=min(ml,.05);m=select(vec2f(0.),m*(mx/max(ml,1e-6)),ml>1e-6);let R0=max(sz/c.w*1.83,1.3*F.res.w);let dr=select(vec2f(1,0),normalize(m*vec2f(asp,1.)),ml>1e-5);let nr=vec2f(-dr.y,dr.x);let L=R0+mx*.5;let off=(dr*e.x*L+nr*e.y*R0)/vec2f(asp,1.);o.p=vec4f((a+off)*c.w,c.z,c.w);o.q=e;
 let w=p+F.cam.xyz;let en=R0/(R0+mx*.5);let g=textureSampleLevel(tMap,sR,sunq(w)/WT*.62,1.).g;let sl=.12+.88*F.zone.w*smoothstep(.7,1.9,g);let hl=F.cave[0].x*smoothstep(.72,.98,dot(normalize(w-F.jet.xyz),F.jetf.xyz))*900./(dot(w-F.jet.xyz,w-F.jet.xyz)+900.);
 o.c=(sunw(w)*vec3f(.60,.80,.70)*sl*.030+ambw(w)*vec3f(.10,.20,.20)*.55+vec3f(1.,.92,.8)*hl*1.4)*en*(.4+1.2*r2.z)*exp(-EX()*D*1.6)*smoothstep(1.5,7.,D)*(1-smoothstep(.38,.5,D/B.x))*F.cave[0].z;return o;}
@fragment fn fs(i:O)->@location(0)vec4f{let a=1-smoothstep(.2,1.,length(i.q));return vec4f(i.c*a,0.);}`;
const HDR='rgba16float';
export class Water{
 constructor(R){this.R=R;this.g=R.g;this.S=new Solid(R,{enemy:ENEMY,deform:DEFORM,flash:FLASH});this.S.cpn=Object.keys(PID).length-1;this.S.spn=Object.keys(SPAL).length-1;this.X=new Burst(R)}
 init(){const g=this.g,S=this.S;meshes(S);for(const k in FORMS)S.mesh(k,FORMS[k]());this.LM=(place_(S,this.R.F).lamp||[]).filter(e=>e.t[2]>0);S.build();this.X.init();this.W=g.tex(TN,TN,HDR,{storage:true,mips:7});this.cT=g.tex(TN,TN,HDR);g.mips(this.W);this.u=g.buf(16,'uniform');const l=this.lN=g.lay('u');const add={color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'one',dstFactor:'one'}};this.pN=g.rend({label:'deep-net',code:NET,layouts:[l],targets:[{format:HDR,blend:add}]});this.bN=g.bind(l,this.u);
  const m=g.lay('u t st:rgba16float',GPUShaderStage.COMPUTE);this.pM=g.comp(MERGE,[m],'deep-merge');this.bM=g.bind(m,this.u,this.cT,this.W.createView({mipLevelCount:1}));
  const v=k=>this.W.createView({baseMipLevel:k,mipLevelCount:1});this.mp=g._m[HDR];this.ml=[1,2,3,4,5,6].map(k=>[v(k),g.bind(g._ml,v(k-1),g.cl)])}
 pipes(l0,V6,gt){this.S.pipes(l0,V6,gt,this.R.sh,COMMON);this.X.pipes(l0,COMMON);const R=this.R,g=this.g,cube=t=>t.createView({dimension:'cube'});R.tMap=this.W;const fg=s=>g.bind(R.l0,R.uF,g.lin,g.cl,g.cmp,R.tNoise,R.tVol,R.tMap,cube(R.sky),cube(R.spec),cube(R.irr),s.createView({dimension:'2d-array'}),R.uL);R.g0=fg(R.shT);R.g0s=fg(R.shD);
  const code=R.sh('SNOW',SNOW(COMMON));this.pS=g.rend({label:'deep-snow',code,layouts:[l0],targets:[{format:HDR,blend:{color:{srcFactor:'one',dstFactor:'one'},alpha:{srcFactor:'zero',dstFactor:'one'}}}],depth:{write:false}})}
 shadow(p,i,hit){this.S.shadow(p,i,hit)}
 gbuf(p,vpn){this.S.gbuf(p,vpn)}
 begin(e,S){const g=this.g;this.S.begin();g.d.queue.writeBuffer(this.u,0,new Float32Array([S.time%3600,.30,.62,0]));let p=e.beginRenderPass({colorAttachments:[{view:this.cT.createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,0]}]});p.setPipeline(this.pN);p.setBindGroup(0,this.bN);p.draw(240000,2);p.end();
  p=e.beginComputePass();p.setPipeline(this.pM);p.setBindGroup(0,this.bM);p.dispatchWorkgroups(TN/8,TN/8);p.end();for(const[v,b]of this.ml){p=e.beginRenderPass({colorAttachments:[{view:v,loadOp:'clear',storeOp:'store'}]});p.setPipeline(this.mp);p.setBindGroup(0,b);p.draw(3);p.end()}}
 after(e,ca){const R=this.R;const p=e.beginRenderPass({colorAttachments:[ca(R.hdr,null)],depthStencilAttachment:{view:R.dp.createView(),depthReadOnly:true}});p.setPipeline(this.pS);p.setBindGroup(0,R.g0);p.draw(6,6600);p.end();this.X.after(e,ca)}
 resize(){this.X.resize()}}
