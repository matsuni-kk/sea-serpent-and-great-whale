// 大波の水面。放射状の網を波の式で持ち上げ、画素ごとに細かい波・泡・透ける光・照り返しを足す
import{WAVE}from'./wave.js';
export const COLS=360,RINGS=600,NS=8,NF=24;
export const WU=/*wgsl*/`
struct WUn{w:vec4f, fan:vec4f, dw:vec4f, sc:vec4f, gl:vec4f, mix:vec4f, wind:vec4f, k:vec4f, ship:array<vec4f,${NS*2}>, foam:array<vec4f,${NF}>};
// w=(波の時計,D,W,絵の時刻) fan=(向き,半分の開き,手前,奥) dw=(波の列が1コマで進む距離,水が1コマで流れる距離,艦の数,泡の輪の数) sc=水の色,濁り gl=透ける色,強さ mix=(空a→bの割合,荒れ,波しぶきの筋,泡の量) wind=(風向き,雨の荒れ,影の濃さ) k=(曇りの下限,稲光,反射の落とし,日光)`;
// 空・細かい波・泡。wgsl_sea.js の seaS/fpat をそのまま使い、海の地図だけ「どこでも外海」にする
export const waterCode=({COMMON,BRDF,FOGAP,SEAW,WLIT})=>COMMON+BRDF+WU+/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;@group(1)@binding(1)var tD:texture_depth_2d;@group(1)@binding(2)var tFog:texture_3d<f32>;
`+FOGAP+WLIT+SEAW+WAVE+/*wgsl*/`
@group(1)@binding(6)var<uniform> Z:WUn;@group(1)@binding(7)var kA:texture_cube<f32>;@group(1)@binding(8)var kB:texture_cube<f32>;
fn sky(d:vec3f,l:f32)->vec3f{return mix(textureSampleLevel(kA,sC,d,l).rgb,textureSampleLevel(kB,sC,d,l).rgb,Z.mix.x);}
struct VO{@builtin(position)p:vec4f,@location(0)rp:vec3f,@location(1)c:vec4f,@location(2)q:vec4f};
fn det(p:vec2f,t:f32)->f32{let k=1-smoothstep(260.,1100.,t);if(k<=0.){return 0.;}let q=p+vec2f(Z.w.y,0.);let l=max(1.,log2(t*.02/2.42));return (textureSampleLevel(tOc,sR,q/620.,0,l).x*.35+textureSampleLevel(tOc,sR,SR1*q/148.,1,max(1.,log2(t*.02/.58))).x)*1.25*k*Z.mix.y;}
@vertex fn vs(@builtin(vertex_index)i:u32)->VO{let c=i%${COLS}u;let r=i/${COLS}u;let N=${RINGS-14}.;let f=f32(r);let t=select(Z.fan.z*pow(Z.fan.w/Z.fan.z,f/N),Z.fan.w*pow(9.,(f-N)/13.),f>N);let a=Z.fan.x+(f32(c)/${COLS-1}.*2-1)*Z.fan.y;let d=vec2f(cos(a),sin(a))*t;let p=F.cam.xz+d;
 let W=wave(p,vec4f(Z.w.xyz,0),t*.012);let fl=1-smoothstep(9000.,30000.,t);let h=W.h*fl+det(p,t);var o:VO;o.rp=vec3f(d.x,h-F.cam.y,d.y);o.p=F.vp*vec4f(o.rp,1);o.c=F.vpn*vec4f(o.rp,1);let hp=h-W.g.x*Z.dw.x;o.q=F.pvp*vec4f(vec3f(p.x+Z.dw.y,hp,p.y)-F.pcam.xyz,1);return o;}
struct FO2{@location(0)c:vec4f,@location(1)v:vec2f};
fn sunk(p:vec3f,W:vec4f)->f32{let s=F.sun.xyz;let l=length(s.xz);var v=1.;var t=22.;for(var i=0;i<5;i++){let q=p+s*t/l;if(q.y>75.){break;}v=min(v,smoothstep(-3.,4.+t*.02,q.y-waveH(q.xz,W)));t*=1.75;}return v;}
@fragment fn fs(i:VO)->FO2{var o:FO2;let rp=i.rp;let t=length(rp);let dir=rp/t;let p=rp+F.cam.xyz;let px=vec2i(i.p.xy);let uv=i.p.xy*F.res.zw;let zv=dot(rp,F.cf.xyz);let far=smoothstep(300.,6000.,t);
 let WG=vec4f(Z.w.xyz,0);let lo=t*.012;let W=wave(p.xz,WG,lo);let q=p.xz+vec2f(Z.w.y,0.); // q=水に付いた座標
 let sm=vec4f(0,0,1,Z.mix.y);var S_=seaS(q,t,dir.y,sm);let big=smoothstep(8.,38.,W.a);let front=smoothstep(3.,-6.,W.u);let hr=sat((p.y-${'${B}'})/max(W.a,8.)); // hr=波の頭からの高さの割合
 // 風が当たる頭は細かく荒れ、谷は風が弱い
 let rough=mix(.62,1.25,hr);var sl=W.g*(1-smoothstep(9000.,20000.,t))+S_.s*rough;
 let nn=textureSampleLevel(tNoise,sR,q*.045,0.);let na=textureSampleLevel(tNoise,sR,q*.0061+vec2f(0,f32(W.n)*.37),0.);
 // 雨のさざ波
 let rn=Z.wind.z*(1-smoothstep(30.,160.,t));if(rn>.01){let a=textureSampleLevel(tNoise,sR,q*.61+vec2f(F.cam.w*.9,F.cam.w*.31),0.);let b=textureSampleLevel(tNoise,sR,q*.83-vec2f(F.cam.w*.7,-F.cam.w*.8),0.);sl+=(vec2f(a.r-b.g,a.b-b.a))*.55*rn;}
 var foam=0.;let lod=max(0.,log2(t*1.05/F.res.y*pow(max(abs(dir.y),.05),-.55)));
 // ---- 泡。砕ける頭・前の斜面を引き上がる筋・背に残る網目・風の筋 ----
 let bk=sat(brk(W.n,p.z,Z.w.x)+(na.g-.5)*.5)*big; // 砕けている所
 let cu=W.u+(nn.g-.5)*16.+(na.r-.5)*20.;let L=mix(7.,19.,bk)*(.55+.02*W.a);
 let cap=bk*smoothstep(-L,-L*.55,cu)*smoothstep(15.,5.,cu);let cp2=big*smoothstep(-9.,-3.,cu)*smoothstep(12.,3.,cu)*.62;
 var lump=vec3f(0);if(max(cap,cp2)>.01){let k=max(cap,cp2);let u=vec2f(q.x*.55+F.cam.w*3.,q.y);let c1=fpat(u*1.5,.52+.46*k,lod);foam=max(foam,mix(c1,1.,smoothstep(.55,1.,cap)*.30)*smoothstep(0.,.25,k));let e=vec2f(.9,0);let l0=textureSampleLevel(tNoise,sR,u*.09,1.);lump=vec3f(l0.r-.5,l0.b-.5,0)*cap;}
 // 前の斜面: 上へ引かれて伸びた筋
 let fc=sat(-W.u/(.9*W.a+18.));let fz=front*big*smoothstep(1.9,.25,fc);if(fz>.02){let gw=(textureSampleLevel(tNoise,sR,q*.0023+.7,1.).rb-.5)*30.;let u=vec2f(q.x*.66,q.y*1.12)+gw;let u2=vec2f(q.x*1.5,q.y*2.3)+gw*2.;let k=fz*(.05+.46*smoothstep(.45,.70,na.g)+.30*bk);let w1=fpat(u*1.25,k,lod+.6);let w2=fpat(u2*1.3,.62,lod+1.7);foam=max(foam,w1*mix(.30,1.,w2)*.84);}
 // 近くの大波は、泡を塊と切れ目に分ける。切れ目から緑の水が見えないと、砂丘に見える。切れ目は進む向きにやや長くし、速さで流れても残す
 {let nk=big*(1.-smoothstep(160.,520.,t));if(nk>.02&&foam>.01){let g1=textureSampleLevel(tNoise,sR,q*vec2f(.0105,.0215)+na.rb*.05,max(0.,lod-1.)).g;let g2=textureSampleLevel(tNoise,sR,q*vec2f(.034,.071)+nn.rb*.04,max(0.,lod)).r;let g=g1*.58+g2*.42;let op=smoothstep(.515-.045*bk,.600-.040*bk,g);foam*=mix(1.,.04+.90*op,nk);}}
 // 背の斜面: 砕けた泡が網目になって残り、遠ざかるほど切れる
 let bu=sat(W.u/(150.+260.*big));let bz=(1-front)*max(big,.35)*pow(1-bu,1.5);if(bz>.02){/* 波の背の泡は、緑の水が見えるすき間を残す。一面の白は雪原に見える */let k=bz*(.31+1.10*(na.g-.40)+.26*bk);foam=max(foam,fpat(q*vec2f(.9,1.05)*1.15,sat(k),lod)*mix(.50,.88,bz));}
 // 小さな白波と、風に沿った長い筋
 foam=max(foam,seaFoam(q,t,sm,S_,lod)*Z.mix.w);{let wv=vec2f(dot(q,Z.wind.xy),dot(q,vec2f(-Z.wind.y,Z.wind.x)));let s1=textureSampleLevel(tNoise,sR,vec2f(wv.x*.0030,wv.y*.019+(na.r-.5)*.22),max(0.,lod+2.)).g;let s2=textureSampleLevel(tNoise,sR,vec2f(wv.x*.026,wv.y*.095),max(0.,lod+4.5)).r;let st=smoothstep(.50,.68,s1*.62+s2*.42)*(1-smoothstep(2500.,6000.,t));if(st>.01){let f3=fpat(vec2f(wv.x*.72,wv.y*1.35)*1.5,.30+.45*st,lod+.7);foam=max(foam,st*Z.mix.z*mix(f3*1.7,.6,smoothstep(1.,3.5,lod)));}}
 // 艦のまわりの白波と航跡
 let ns=i32(Z.dw.z);for(var k=0;k<ns;k++){let a=Z.ship[k*2];let b=Z.ship[k*2+1];let d=p.xz-a.xy;let c=vec2f(cos(a.z),-sin(a.z));let x=dot(d,c);let B=b.y;let h=b.x*.5;let aft=h*.96-x;let z=abs(dot(d,vec2f(-c.y,c.x))+((na.g-.5)*.9+(nn.r-.5)*.35)*B*smoothstep(h*.6,h*2.2,aft));let lim=b.x*1.05+b.w;if(aft<-B*1.2||aft>lim||z>B*3.+aft*.4){continue;}
  var v=0.;let as_=-h-x;if(as_>-b.x*.05){let w=B*.55+max(0.,as_)*.07;v=exp(-pow(z/w,2.4))*(.30+.62*exp(-as_/(b.x*.5)))*smoothstep(-b.x*.05,b.x*.03,as_)*exp(-max(0.,as_)/(b.w*.55));}else{v=.95*sat(1-(z-B*.52)/(3.+B*.32))*step(B*.30,z);}
  let arm=B*.45*sat(aft/(B*1.2))+max(aft,0.)*.21;let wd=3.+max(aft,0.)*.04;v=max(v,exp(-pow((z-arm)/wd,2.))*exp(-aft/(b.x*1.2)));let bw=exp(-pow((aft-B*.25)/(B*.8),2.))*sat(1-(z-B*.3)/(B*1.1));v=max(v,bw*1.2);v=sat(v*a.w*smoothstep(lim,lim*.55,aft));if(v>.02){foam=max(foam,fpat(vec2f(x*.8,dot(d,vec2f(-c.y,c.x)))*1.2,v*1.05,lod)*mix(.6,1.,v));foam=max(foam,smoothstep(.72,1.05,v)*.85);}}
 // 水柱・着水の跡。広がりながら消える輪
 let nf=i32(Z.dw.w);for(var k=0;k<nf;k++){let a=Z.foam[k];let d=distance(p.xz,a.xy);if(d<a.z){let u=d/a.z;let v=a.w*(1-smoothstep(.55,1.,u))*(.55+.6*smoothstep(.35,.8,u));foam=max(foam,fpat(q*1.7,v,lod)*sat(v*2.2));}}
 // 低く飛ぶ自機の航跡
 {let jr=p.xz-F.jet.xz;let jf=normalize(F.jetf.xz+vec2f(1e-4));let al=dot(jr,-jf);let la=dot(jr,vec2f(-jf.y,jf.x));let low=sat(1-(F.jet.y-p.y)/22.);let wk=low*smoothstep(0.,14.,al)*exp(-al/240.);if(wk>.01){let wd=3.+al*.055;let vv=abs(abs(la)-wd*1.6);foam=max(foam,wk*(exp(-vv*vv/(wd*.6))*1.2+exp(-la*la/(wd*wd*.5))*.8)*smoothstep(.36,.62,nn.g+wk*.3));sl+=vec2f(la*-jf.y,la*jf.x)*wk*.03;}}
 foam=sat(foam);// 厚い泡にも、網目・泡の粒・影の起伏を残す
 var fd=1.;if(foam>.25&&t<900.){let k=smoothstep(.25,.7,foam)*(1-smoothstep(450.,900.,t));let w1=textureSampleLevel(tNoise,sR,q*.021+na.rg*.12,max(0.,lod+3.)).rb;let w2=textureSampleLevel(tNoise,sR,q*.071+w1*.18,max(0.,lod+4.6)).ga;let w3=textureSampleLevel(tNoise,sR,q*.27+w2*.2,max(0.,lod+6.4)).rg;let v=(w1.x-.5)*.75+(w2.x-.5)*.75+(w3.x-.5)*.55;fd=mix(1.,clamp(.84+v*1.5,.38,1.12),k);foam*=mix(1.,smoothstep(-.42,-.12,v+(foam-.75)*.55),k*.85);sl+=(vec2f(w1.y-.5,w2.y-.5)*.55+vec2f(w2.x-.5,w3.y-.5)*.45)*k;}
 sl+=lump.xy*2.2;var n=normalize(vec3f(-sl.x,1.,-sl.y));let v=-dir;if(dot(n,v)<.02){n=normalize(n+v*(.03-dot(n,v)));}let nv=max(dot(n,v),.02);
 // ---- 光 ----
 let sun=F.sunc.rgb*Z.k.w;let cs=cloudSh(p);var sv=cs;if(cs>.02){sv*=min(sunk(p+vec3f(0,1.,0),WG),casSh(rp+vec3f(0,.6,0),vec3f(0,1,0),i.p.xy));}
 let irr=textureSampleLevel(tIrr,sC,normalize(vec3f(n.x*.8,1.,n.z*.8)),0.).rgb;let open=mix(.45,1.,hr);
 // 水の中: 濁りの散乱 + 薄い頭を抜ける光
 var c=Z.sc.rgb*(sun*sv*.20*sat(dot(n,F.sun.xyz)*.6+.5)+irr*open);
 var th=60.;if(t<1500.&&hr>.25){let rd=refract(dir,normalize(mix(vec3f(0,1,0),n,.9)),.75);var s0=0.;var d0=.4;var s1=2.5;for(var k=0;k<8;k++){let e=p+rd*s1;let d1=wave(e.xz,WG,lo).h-e.y;if(d1<0.){th=mix(s0,s1,d0/max(d0-d1,.01));break;}s0=s1;d0=d1;s1*=1.55;}
  let T=exp(-th*vec3f(.26,.060,.070)*1.25);let mu=dot(rd,F.sun.xyz);let sk=sky(normalize(vec3f(rd.x,abs(rd.y)+.12,rd.z)),4.);let edge=1-smoothstep(900.,1500.,t);c+=Z.gl.rgb*T*(sun*cs*(.055+.42*pow(sat(mu),5.))+sk*.60)*Z.gl.w*edge*(1-exp(-th*.35));}
 c+=vec3f(.010,.115,.088)*sun*sv*sat((S_.h+.6)*.3)*.22*(1-far);
 // 映り込み: 空。次の波にさえぎられる低い角度では暗い水の色
 var R=reflect(dir,normalize(vec3f(n.x*.75,n.y,n.z*.75)));let bl=smoothstep(-.06,.20,R.y+(p.y-16.)*.0045+far*.2);R.y=abs(R.y)+.004;R=normalize(R);var rc=mix(Z.sc.rgb*irr*1.1,sky(R,mix(1.2,4.,max(far,sat(S_.r*1.6)))),bl)*Z.k.z;
 if(Z.dw.z>.5&&t<1600.){let j=ign(i.p.xy+3.);var s=2.+j*3.;for(var k=0;k<18;k++){let c4=F.vpn*vec4f(rp+R*s,1);let u=vec2f(c4.x/c4.w*.5+.5,.5-c4.y/c4.w*.5);if(c4.w<.1||any(u<vec2f(0.))||any(u>vec2f(1.))){break;}let ds=textureLoad(tD,vec2i(u*F.res.xy),0);if(ds>0.){let z=F.fx2.x/ds;if(c4.w>z+.3&&c4.w<z+s*.35+6.){let e=min(min(u.x,1-u.x),u.y);rc=mix(rc,min(textureSampleLevel(tC,sC,u,0.).rgb,vec3f(60.)),smoothstep(0.,.10,e));break;}}s*=1.34;}}
 /* 嵐の水は、映る空の暖色をそのまま返さず、深い青緑へ寄せる。灰色の丘に見せない */rc=mix(rc,vec3f(lum(rc))*vec3f(.60,1.02,1.16),Z.wind.w);
 let fr=.02+.98*pow(1-nv,5.)*mix(1.,.62,max(far,S_.r));c=mix(c,rc,fr);let a2=max(S_.r,.10+.10*rn);if(sv>.002){c+=sun*sv*ggx(n,v,F.sun.xyz,sqrt(a2),vec3f(.02))*1.1;}c+=wlit(p,n,v);
 // 泡の光。頭の泡は裏からの光でも明るい
 let fl=sat(dot(n,F.sun.xyz)*.7+.35)*.30+.16*pow(sat(dot(dir,F.sun.xyz)),4.)*hr;let fi=mix(irr,vec3f(lum(irr))*vec3f(.95,1.,1.05),.78)*mix(.58,.95,open)*(1.-.35*sat(lump.x*3.));let sf=mix(sun,vec3f(lum(sun)),.80)*vec3f(.93,1.,1.05);let fcol=vec3f(.82,.86,.88)*(sf*sv*fl+fi*.92+sf*cs*.03)*fd;c=mix(c,fcol,foam);
 c+=vec3f(.6,.7,1.)*Z.k.y*(fr*.5+foam*.35+.02);
 c=aerial(c,rp);let fg=fog(uv,zv);c=c*fg.a+fg.rgb;o.c=vec4f(c,0);o.v=(i.c.xy/i.c.w-i.q.xy/i.q.w)*vec2f(.5,-.5);return o;}`.replace('${B}','5.4');
// 画面の奥。空2枚を混ぜ、太陽・遠い雨の幕・稲光・雲間から落ちる光の筋を重ねる
export const skyCode=({COMMON,VS_FULL,FOGAP})=>COMMON+VS_FULL+WU+/*wgsl*/`
@group(1)@binding(0)var kA:texture_cube<f32>;@group(1)@binding(1)var kB:texture_cube<f32>;@group(1)@binding(2)var tFog:texture_3d<f32>;@group(1)@binding(3)var<uniform> Z:WUn;@group(1)@binding(4)var<uniform> K:array<vec4f,4>;
`+FOGAP+/*wgsl*/`
// K0=(雨の幕,光の筋,太陽の見え方,渦) K1=幕の色 K2=(稲光の方角xz,強さ,時刻の種) K3=(空の明るさrgb)
@fragment fn fs(i:FO)->@location(0)vec4f{let d=viewRay(i.uv);var c=mix(textureSampleLevel(kA,sC,d,0.).rgb,textureSampleLevel(kB,sC,d,0.).rgb,Z.mix.x)*K[3].rgb;let S=F.sun.xyz;let mu=dot(d,S);let az=atan2(d.z,d.x);let el=max(d.y,0.);
 let cl=lum(c);c+=F.sunc.rgb*Z.k.w*K[0].z*(700.*smoothstep(.99994,.99998,mu)*exp(-cl*.10)+.16*pow(sat(mu),700.)+.020*pow(sat(mu),40.));
 // 雲の切れ目から放射状に落ちる光。太陽から離れる向きに伸びる
 if(K[0].y>.01){let u=normalize(cross(vec3f(0,1,0),S));let w=cross(S,u);let e=vec2f(dot(d,u),dot(d,w));let a=atan2(e.x,-e.y);let r=length(e);let n1=textureSampleLevel(tNoise,sR,vec2f(a*.31+.13,F.cam.w*.0035),1.).r;let n2=textureSampleLevel(tNoise,sR,vec2f(a*1.07+.61,F.cam.w*.006+.4),1.).g;let ray=smoothstep(.44,.66,n1*.6+n2*.4);let lo=smoothstep(1.35,.15,abs(a))*smoothstep(.02,.14,r)*exp(-r*2.1)*step(0.,mu);c+=F.sunc.rgb*Z.k.w*ray*lo*K[0].y*.085*smoothstep(-.01,.03,d.y);}
 // 遠い雨の幕。雲から斜めに垂れる
 if(K[0].x>.01){let s=az*3.+el*.9;let b1=textureSampleLevel(tNoise,sR,vec2f(s*.073,el*.10+.2),2.).r;let b2=textureSampleLevel(tNoise,sR,vec2f(s*1.1+el*1.3,el*.35-F.cam.w*.012),0.).g;let m=smoothstep(.46,.66,b1)*smoothstep(.62,.02,el);let k=sat(m*(.62+.75*(b2-.35)))*K[0].x;c=mix(c,K[1].rgb*(.7+.5*pow(sat(mu*.5+.5),3.)),k);}
 if(K[2].z>.003){let q=normalize(vec3f(K[2].x,.22,K[2].y));let g=pow(sat(dot(d,q)),14.);let n=textureSampleLevel(tNoise,sR,vec2f(az*.4,el*.9),1.).r;c=c*(1.+K[2].z*g*(4.+16.*n))+vec3f(.62,.74,1.)*K[2].z*(g*n*n*2.2+.05);}
 let f=fog(i.uv,2100.);c=mix(c,c*f.a+f.rgb,smoothstep(.22,.0,d.y));return vec4f(c,0);}`;
