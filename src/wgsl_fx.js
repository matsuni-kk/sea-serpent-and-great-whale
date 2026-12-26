import{COMMON}from'./wgsl_common.js';import{VS_FULL}from'./gfx.js';import{FOGAP}from'./wgsl_light.js';import{PUSH,FS20,FXS,HAZE,SMASK}from'./wgsl_surge_lib.js';
export const PSIM=COMMON+PUSH+/*wgsl*/`
struct P{p:vec4f,v:vec4f,a:vec4f,c:vec4f};
@group(1)@binding(0)var<storage,read_write> S:array<P>;
@compute @workgroup_size(128)fn main(@builtin(global_invocation_id)g:vec3u){if(g.x>=arrayLength(&S)){return;}var q=S[g.x];if(q.p.w<=0.){return;}let dt=F.pcam.w;q.p.w-=dt;let ty=i32(q.a.y);var dr=1.5;var gr=0.;var tb=0.;
 switch ty{case 0:{dr=1.1;gr=-32.;}case 1:{dr=3.2;gr=9.;tb=26.;}case 2:{dr=2.2;gr=4.5;tb=14.;}case 3:{dr=2.4;gr=-3.;tb=10.;}case 4:{dr=1.5;gr=-26.;tb=8.;}case 5:{dr=2.1;gr=6.;tb=17.;}case 7:{dr=1.8;tb=5.;}default:{let g=drag20(ty);dr=g.x;gr=g.y;tb=g.z;}}
 let n=textureSampleLevel(tVol,sR,q.p.xyz*.013+F.cam.w*.05,0.).rgb-.5;var v=q.v.xyz;v+=(vec3f(0,gr,0)+n*tb*4.+push(q.p.xyz,ty))*dt;v*=exp(-dr*dt);var x=q.p.xyz+v*dt;if(x.y<.2&&ty!=8){x.y=.2;v.y=abs(v.y)*.3;if(ty==0){q.p.w=min(q.p.w,.05);}}q.p=vec4f(x,q.p.w);q.v=vec4f(v,q.v.w);S[g.x]=q;}`;
export const PDRAW=COMMON+/*wgsl*/`
struct P{p:vec4f,v:vec4f,a:vec4f,c:vec4f}; // p.w=残り寿命 v.w=寿命 a=(大きさ,種類,乱数,伸び) c=色
@group(1)@binding(0)var<storage,read> S:array<P>;@group(1)@binding(1)var tPuff:texture_2d<f32>;@group(1)@binding(2)var tD:texture_depth_2d;@group(1)@binding(3)var tFog:texture_3d<f32>;
${FOGAP}
struct VO{@builtin(position)p:vec4f,@location(0)uv:vec2f,@location(1)c:vec4f,@location(2)@interpolate(flat)k:vec4f,@location(3)w:vec3f,@location(4)@interpolate(flat)r:vec2f};
@vertex fn vs(@builtin(vertex_index)vi:u32,@builtin(instance_index)ii:u32)->VO{var o:VO;let q=S[ii];if(q.p.w<=0.){o.p=vec4f(0,0,-1,1);return o;}let t=1-q.p.w/q.v.w;let ty=i32(q.a.y);let c=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1))[vi];var sz=q.a.x*(1+q.a.w*(1-pow(1-t,2.6)));let rp=q.p.xyz-F.cam.xyz;var w=rp;let D=length(rp);let vw=rp/max(D,.01);
 if(ty==0||ty==6||ty==20||ty==22){let rv=q.v.xyz-F.ex[0].xyz*select(0.,1.,true);let s=rv*select(select(.016,.020,ty==0||ty==20),.052,ty==22);let L_=length(s);let ax=s/max(L_,.001);let sd=normalize(cross(ax,vw)+vec3f(1e-5));sz=max(sz,D*.0011);w+=sd*c.x*sz+ax*c.y*max(L_*.5,sz);}
 else if(ty==10){w+=vec3f(F.cr.x,0,F.cr.z)/max(length(F.cr.xz),.1)*c.x*q.a.x*(.6+.5*t)+vec3f(0,(c.y*.5+.5)*q.c.x,0);sz=q.a.x;o.r=vec2f(casSh(rp+vec3f(0,q.c.x*.4,0),vec3f(0),vec2f(3.)),0);}
 else if(ty==11){w+=vec3f(c.x,0,c.y)*sz;o.r=vec2f(casSh(rp+vec3f(0,.5,0),vec3f(0),vec2f(3.)),0);}
 else{let a=q.a.z*6.283+t*(q.a.z-.5)*1.6;let R=mat2x2f(cos(a),sin(a),-sin(a),cos(a));let k=R*c;o.r=vec2f(cos(a),sin(a));w+=(F.cr.xyz*k.x+F.cu.xyz*k.y)*sz;}
 o.p=F.vp*vec4f(w,1);o.uv=c;o.w=w;o.k=vec4f(t,q.a.y,q.a.z,sz);o.c=q.c;let fade=smoothstep(1.5,9.,D-sz*.3);o.c.a*=select(fade,select(smoothstep(4.,16.,D),mix(1.,smoothstep(.7,2.,D/max(sz,.01)),smoothstep(3.,7.,sz)),ty==8)/* 大きい閃光の板は、カメラが中へ入ると画面全体がかぶるので近いほど薄く */,ty==0||ty==8||ty==20)*select(select(1.,smoothstep(8.,26.,D),ty==0),smoothstep(20.,64.,D),ty==22)/* 風の筋と火花は、目の前では太い棒に見えるので出さない */;return o;}
${FS20}
@fragment fn fs(i:VO)->@location(0)vec4f{let ty=i32(i.k.y);let t=i.k.x;let px=vec2i(i.p.xy);let d=textureLoad(tD,px,0);let zs=select(1e9,F.fx2.x/max(d,1e-9),d>0.);let zv=dot(i.w,F.cf.xyz);var soft=sat((zs-zv)/max(i.k.w*.35,.2));if(ty==11){soft=step(zv,zs+2.);}if(soft<=0.){discard;}let f=fog(i.p.xy*F.res.zw,zv);
 if(ty==20||ty==22){return fs20(ty,i.uv,t,i.c,f.a);}
 if(ty==0||ty==6){let a=pow(sat(1-abs(i.uv.x)),1.5)*pow(sat(1-abs(i.uv.y)),.6);let k=pow(1-t,1.2);return vec4f(i.c.rgb*a*k*i.c.a*f.a,0);}
 if(ty==8){let r=length(i.uv);let a=(.55*pow(sat(1-r),4.)+exp(-r*r*46.))*smoothstep(1.,.8,r);return vec4f(i.c.rgb*a*pow(1-t,2.)*i.c.a*soft,0);}
 if(ty==9){let r=length(i.uv);let w=.035*(1-t)+.012;let br=smoothstep(.38,.66,textureSampleLevel(tNoise,sR,i.uv/max(r,.01)*.23+i.k.z,0.).r);let a=exp(-pow((r-.92)/w,2.))*pow(1-t,2.2)*.6*br;return vec4f(i.c.rgb*a*i.c.a*soft,0);}
 if(ty==10||ty==11){ // 着水: 10=水柱(根元は水面、縦の筋に裂けて落ちる) 11=水面に広がる泡の輪。影の中では暗い
  let p=i.w+F.cam.xyz;let irr=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*skyVis(p);let sun=F.sunc.rgb*i.r.x*farSh(p)*cloudSh(p);var a=0.;
  if(ty==10){let y=i.uv.y*.5+.5;let x=i.uv.x;let q=(t-.36)/.60;let top=max(0.,1-q*q);let n1=textureSampleLevel(tNoise,sR,vec2f(x*.16+i.k.z*7.,.3+y*.02),0.).r;let n2=textureSampleLevel(tNoise,sR,vec2f(x*.42+i.k.z*3.,y*.10-t*.16),0.).g;let n3=textureSampleLevel(tNoise,sR,vec2f(x*.9,y*.5-t*.5)+i.k.z,0.).b;
   let wd=mix(.86,.34,pow(y,.5))*(1+.5*(n3-.5));let hh=top*(.42+1.15*sat((n1-.28)*1.9))*(1-x*x*.75);a=(1-smoothstep(hh*.55,hh+.02,y))*(1-smoothstep(wd*.35,wd,abs(x)));a*=smoothstep(.20+.36*t+.16*y,.50+.30*t,n2*.62+n3*.42)*(1-smoothstep(.60,1.,t))*.92;}
  else{let r=length(i.uv);let n=textureSampleLevel(tNoise,sR,i.uv*.17+i.k.z*5.,0.).r;let m=textureSampleLevel(tNoise,sR,i.uv*.5+i.k.z,0.).g;let rg=exp(-pow((r-.72)/.16,2.))+.55*(1-smoothstep(.1,.7,r))*(1-t);a=rg*smoothstep(.40+.18*t,.62+.12*t,n*.55+m*.45)*smoothstep(1.,.86,r)*pow(1-t,1.2)*.85;}
  a*=i.c.a*soft;if(a<.004){discard;}let c=vec3f(.66,.83,.96)*(sun*.19+mix(irr,vec3f(lum(irr)),.35)*1.05);return vec4f((aerial(c,i.w)*f.a+f.rgb)*a,a);}
 let fr=clamp(t,0.,.999)*62.+0.;let f0=floor(fr);let q=i.uv*vec2f(.5,-.5)+.5;let q2=clamp(q,vec2f(.01),vec2f(.99));let a0=vec2f(f0%8.,floor(f0/8.));let f1=f0+1;let a1=vec2f(f1%8.,floor(f1/8.));let m=mix(textureSampleLevel(tPuff,sC,(a0+q2)/8.,0.),textureSampleLevel(tPuff,sC,(a1+q2)/8.,0.),fract(fr));if(m.a<.004){discard;}
 // 粒の向きに合わせて太陽の向きを回す
 let S0=F.sun.xyz;let sx=dot(S0,F.cr.xyz);let sy=dot(S0,F.cu.xyz);let sb=dot(S0,F.cf.xyz);let l=vec2f(sx*i.r.x+sy*i.r.y,-sx*i.r.y+sy*i.r.x);let p=i.w+F.cam.xyz;let li=(m.r*max(l.x,0.)+m.b*max(-l.x,0.)+m.g*max(l.y,0.)+(m.r+m.b)*.5*max(-l.y,0.)*.8)*1.0+(1-m.a*.8)*max(sb,0.)*1.1+max(-sb,0.)*.75;let cv=cave(p);let sh=farSh(p)*cloudSh(p)*(1-cv);let irr=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb;let amb=(irr*skyVis(p)*(1-cv)+cv*.05)*(.45+.55*m.g);
 var al=m.a*i.c.a*soft;var c=i.c.rgb*(F.sunc.rgb*sh*li*.30+amb*.55);
 let N=min(i32(F.fx.w),10);for(var k=0;k<N;k++){let u=L[k].p.xyz-p;let r2=dot(u,u);let Ra=L[k].p.w;let w=sat(1-r2/(Ra*Ra));c+=i.c.rgb*L[k].c.rgb*w*w/(r2+60.)*.10;}
 if(ty==1){ // 火球: 厚いところほど熱く、縁と影側から先に冷えて煤になる
  let fold=(m.r+m.b)*.35+m.g*.45;let h=sat((1-t*1.35)*1.2)*smoothstep(.10,.95,m.a);let core=h*mix(1.12,.40,sat(fold*1.25));let bb=vec3f(1.,.34*core+.07,.10*core*core+.008)*pow(core,2.4)*44.;c=c*vec3f(.55,.50,.47)+bb;al*=1-smoothstep(.55,1.,t);}
 else if(ty==5){ // 爆煙: 火球が冷えるころに濃くなり、内側に残り火が透ける
  let em=pow(sat(1-t*4.2),2.)*pow(sat(1-m.g),2.)*m.a;c+=vec3f(1.,.24,.05)*em*7.;al*=smoothstep(.02,.17,t)*(1-smoothstep(.42,1.,t));}
 else if(ty==2){al*=smoothstep(0.,.05,t)*(1-smoothstep(.35,1.,t));}
 else{al*=smoothstep(0.,.06,t)*(1-smoothstep(.25,1.,t));}
 c=aerial(c,i.w)*f.a+f.rgb;return vec4f(c*al,al);}`;
// 即時描画の帯・光線・立体表示  kind: 0航跡 1レーザー芯 2水蒸気円錐 3ゲート 4噴射の尾 5衝撃波(歪み) 6目標枠
export const FXM=COMMON+/*wgsl*/`
@group(1)@binding(0)var tD:texture_depth_2d;@group(1)@binding(1)var tFog:texture_3d<f32>;
${FOGAP}
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)uv:vec2f,@location(2)c:vec4f,@location(3)@interpolate(flat)k:vec2f};
@vertex fn vs(@location(0)p:vec3f,@location(1)uv:vec2f,@location(2)c:vec4f,@location(3)k:vec2f)->VO{return VO(F.vp*vec4f(p,1),p,uv,c,k);}
fn dep(i:VO,r:f32)->f32{let d=textureLoad(tD,vec2i(i.p.xy),0);let zs=select(1e9,F.fx2.x/max(d,1e-9),d>0.);return sat((zs-dot(i.w,F.cf.xyz))/r);}
${FXS}
${HAZE}
@fragment fn fs(i:VO)->@location(0)vec4f{let k=i32(i.k.x);let s=dep(i,select(.6,3.,k==0||k==2));if(s<=0.){discard;}let zv=dot(i.w,F.cf.xyz);let f=fog(i.p.xy*F.res.zw,zv).a;
 if(k>=20){return fxs(k,i,s,f);}
 if(k==0){let n=textureSampleLevel(tNoise,sR,vec2f(i.uv.y*.12+i.k.y,i.uv.x*.25),0.);let e=pow(sat(1-i.uv.x*i.uv.x),1.4)*smoothstep(.22,.62,n.r+.18);let p=i.w+F.cam.xyz;let c=i.c.rgb*(F.sunc.rgb*farSh(p)*(.09+.35*pow(sat(dot(normalize(i.w),F.sun.xyz)),6.))+textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*.30*skyVis(p));let a=e*i.c.a*s;return vec4f(c*a,a);}
 if(k==1){ // 芯は細く保つ。画素より細くなる遠方では幅を1画素に広げ、そのぶん暗くして線の途切れを防ぐ
  let tp=mix(.30,1.,smoothstep(0.,14.,i.uv.y));let x=min(abs(i.uv.x)/tp,1.);let px=fwidth(i.uv.x)*.55;let w0=.034;let w1=sqrt(w0*w0+px*px);let pul=.80+.20*sin(i.uv.y*.35-F.cam.w*190.);let n=textureSampleLevel(tNoise,sR,vec2f(i.uv.y*.012-F.cam.w*5.,i.uv.x*.1),0.).r;let core=exp(-x*x/(w1*w1))*66.*w0/w1;let gl=exp(-x*x*22.)*7.5*(.5+n)*pul;let ha=pow(sat(1-x),2.6)*1.7;return vec4f((vec3f(.62,.84,1.)*core+i.c.rgb*(gl+ha))*i.c.a*s,0);}
 if(k==2){let n=textureSampleLevel(tVol,sR,vec3f(i.uv*vec2f(1.2,.6),F.cam.w*1.7+i.k.y),0.);let a=smoothstep(.36,.78,n.r+n.g*.25)*sin(sat(i.uv.y)*PI)*i.c.a*s;let c=i.c.rgb*(F.sunc.rgb*.16*farSh(i.w+F.cam.xyz)+textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*.34);return vec4f(c*a,a);}
 if(k==3){let e=abs(i.uv.x);let l=exp(-e*e*30.)*1.;let g=pow(sat(1-e),2.)*.25;let d=step(.25,fract(i.uv.y*.5-F.cam.w*1.8))*.6+.4;return vec4f(i.c.rgb*(l*d+g)*i.c.a*s*max(f,.35),0);}
 if(k==4){let e=pow(sat(1-abs(i.uv.x)),2.2);return vec4f(i.c.rgb*e*i.c.a*s,0);}
 if(k==7){ // 燃える破片の尾。i.c.a=1が先端、0が末端。先の炎が後ろへ細く冷え、途切れずに煙へ変わる
  let a=i.c.a;let y=i.uv.y;let old=1-a;let n=textureSampleLevel(tNoise,sR,vec2f(y*.017+i.k.y,i.k.y*3.+old*.10),0.).r-.5;let n2=textureSampleLevel(tNoise,sR,vec2f(y*.060+i.k.y*5.,i.uv.x*.10-F.cam.w*.10),0.).g;let m=textureSampleLevel(tNoise,sR,vec2f(y*.15-F.cam.w*1.1,i.uv.x*.30+i.k.y),0.).b;
  let xc=i.uv.x+n*3.4*old+(n2-.5)*(.5+1.1*old);let x=abs(xc)*(1.+.25*old);let h=sat((a-.70)/.30);
  let fw=mix(.10,.62,pow(h,.7))*(.55+.95*m);let fc=pow(h,.55)*exp(-x*x/(fw*fw))*(.35+1.25*m);let fire=vec3f(1.,.40*fc+.05,.16*fc*fc+.004)*pow(fc,1.9)*30.;
  let b=pow(sat(1-x*x),1.3);let sm=b*smoothstep(.0,.50,a)*(1-.55*h)*smoothstep(.34,.72,n2*.7+m*.3+.16*a)*.62;let p=i.w+F.cam.xyz;let sn=F.sunc.rgb*farSh(p)*cloudSh(p);
  let ir=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*skyVis(p);let c=vec3f(.128,.116,.108)*(sn*.17*(1.15-.35*xc)+(mix(vec3f(lum(ir)),ir,.45)*.62+F.sunc.rgb*vec3f(1.,.72,.50)*.035)*(.5+1.3*n2));return vec4f((c*sm+fire)*s,sm*s);}
 if(k==6){return vec4f(i.c.rgb*i.c.a*(.25+.75*step(.5,fract(i.uv.y))),0);}
 return vec4f(0);}
@fragment fn fsd(i:VO)->@location(0)vec4f{ // 歪み: 前縁に向かって一度だけ盛り上がる波。輪の途中を乱して同心円に見せない
 if(i.k.x>7.5){return vec4f(0,0,0,haze(i));}let s=dep(i,1.);let x=sat(i.uv.x);let n=textureSampleLevel(tNoise,sR,vec2f(i.uv.y*.5+i.k.y,x*.15),1.).g;let e=x*x*(1-smoothstep(.80,1.,x))*1.5*smoothstep(.30,.62,n);return vec4f(0,0,0,e*i.c.a*s*.42);}`;
// ---- 後処理 ----
export const TAA=COMMON+VS_FULL+/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;@group(1)@binding(1)var tH:texture_2d<f32>;@group(1)@binding(2)var tV:texture_2d<f32>;@group(1)@binding(3)var tD:texture_depth_2d;
fn tm(c:vec3f)->vec3f{return c/(1+max(c.r,max(c.g,c.b)));}fn it(c:vec3f)->vec3f{return c/max(1-max(c.r,max(c.g,c.b)),.002);}
fn yc(c:vec3f)->vec3f{return vec3f(dot(c,vec3f(.25,.5,.25)),dot(c,vec3f(.5,0,-.5)),dot(c,vec3f(-.25,.5,-.25)));}fn cy(c:vec3f)->vec3f{return vec3f(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
fn hist(uv:vec2f)->vec3f{let S=F.out.xy;let p=uv*S;let c=floor(p-.5)+.5;let f=p-c;let w0=f*(-.5+f*(1-.5*f));let w1=1+f*f*(-2.5+1.5*f);let w2=f*(.5+f*(2-1.5*f));let w3=f*f*(-.5+.5*f);let w12=w1+w2;let t0=(c-1)/S;let t3=(c+2)/S;let t12=(c+w2/w12)/S;
 var r=textureSampleLevel(tH,sC,vec2f(t12.x,t0.y),0.).rgb*w12.x*w0.y+textureSampleLevel(tH,sC,vec2f(t0.x,t12.y),0.).rgb*w0.x*w12.y+textureSampleLevel(tH,sC,t12,0.).rgb*w12.x*w12.y+textureSampleLevel(tH,sC,vec2f(t3.x,t12.y),0.).rgb*w3.x*w12.y+textureSampleLevel(tH,sC,vec2f(t12.x,t3.y),0.).rgb*w12.x*w3.y;let w=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;return max(r/w,vec3f(0));}
@fragment fn fs(i:FO)->@location(0)vec4f{let pr=i.uv*F.res.xy;let jo=F.fx2.zw;let c0=pr-jo;let ip=vec2i(floor(c0+0.));var bd=0.;var bp=clamp(vec2i(pr),vec2i(0),vec2i(F.res.xy)-1);var m1=vec3f(0);var m2=vec3f(0);var sm=vec3f(0);var sw=0.;var mx=0.;let R=vec2i(F.res.xy)-1;
 for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let q=clamp(vec2i(floor(pr+jo))+vec2i(x,y),vec2i(0),R);let d=textureLoad(tD,q,0);if(d>bd){bd=d;bp=q;}let c=yc(tm(min(textureLoad(tC,q,0).rgb,vec3f(500.))));m1+=c;m2+=c*c;let ofs=vec2f(q)+.5-jo-pr;let w=exp(-dot(ofs,ofs)*2.4);sm+=c*w;sw+=w;mx=max(mx,w);}}
 let cur=sm/sw;let mu=m1/9.;let sg=sqrt(max(m2/9.-mu*mu,vec3f(0.)));let v=textureLoad(tV,bp,0).xy;let u=i.uv-v;if(any(u<vec2f(0.))||any(u>vec2f(1.))||F.cs.w<2.){return vec4f(it(max(cy(cur),vec3f(0.))),1);}
 var h=yc(tm(hist(u)));let sp=length(v*F.out.xy);let ga=mix(1.35,.95,sat(sp/40.));let ex=max(sg*ga,vec3f(.0008));let dl=(h-mu)/ex;let ml=max(abs(dl.x),max(abs(dl.y),abs(dl.z)));if(ml>1.){h=mu+(h-mu)/ml;}
 let a=clamp(mix(.055,.16,sat(sp/60.))*mx*1.5,.03,.5);return vec4f(it(clamp(cy(mix(h,cur,a)),vec3f(0.),vec3f(.998))),1);}`;
export const MBLUR=COMMON+VS_FULL+/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;@group(1)@binding(1)var tV:texture_2d<f32>;@group(1)@binding(2)var tD:texture_depth_2d;
@fragment fn fs(i:FO)->@location(0)vec4f{let c0=textureSampleLevel(tC,sC,i.uv,0.).rgb;let ip=vec2i(i.uv*F.res.xy);let R=vec2i(F.res.xy)-1;let d0=textureLoad(tD,clamp(ip,vec2i(0),R),0);var v=textureLoad(tV,clamp(ip,vec2i(0),R),0).xy;let z0=F.fx2.x/max(d0,1e-7);
 v*=F.ex[1].x;let l=length(v*vec2f(F.out.x/F.out.y,1.));if(l<.0012){return vec4f(c0,1);}v*=min(1.,(.052+.030*F.sg[5].w)/l);let N=12;let j=ign(i.p.xy)-.5;var s=c0;var w=1.;for(var k=0;k<N;k++){let t=(f32(k)+.5+j)/f32(N)-.5;let u=i.uv+v*t;if(any(u<vec2f(0.))||any(u>vec2f(1.))){continue;}let q=vec2i(u*F.res.xy);let vq=textureLoad(tV,q,0).xy*F.ex[1].x;let z=F.fx2.x/max(textureLoad(tD,q,0),1e-7);let nearStill=step(z,z0*.8)*step(length(vq),length(v)*.35);let x=1-nearStill;s+=textureSampleLevel(tC,sC,u,0.).rgb*x;w+=x;}return vec4f(s/w,1);}`;
export const BLOOM_D=VS_FULL+/*wgsl*/`@group(0)@binding(0)var t:texture_2d<f32>;@group(0)@binding(1)var s:sampler;@group(0)@binding(2)var<uniform> U:vec4f;
fn S(u:vec2f)->vec3f{let c=textureSampleLevel(t,s,u,0.).rgb;if(U.x>.5){let l=max(c.r,max(c.g,c.b));return min(c,vec3f(900.))/(1+l*.012);}return c;}
@fragment fn fs(i:FO)->@location(0)vec4f{let p=1/vec2f(textureDimensions(t));let u=i.uv;let a=S(u+p*vec2f(-2,2));let b=S(u+p*vec2f(0,2));let c=S(u+p*vec2f(2,2));let d=S(u+p*vec2f(-2,0));let e=S(u);let f=S(u+p*vec2f(2,0));let g=S(u+p*vec2f(-2,-2));let h=S(u+p*vec2f(0,-2));let q=S(u+p*vec2f(2,-2));let j=S(u+p*vec2f(-1,1));let k=S(u+p*vec2f(1,1));let l=S(u+p*vec2f(-1,-1));let m=S(u+p*vec2f(1,-1));return vec4f(e*.125+(a+c+g+q)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125,1);}`;
export const BLOOM_U=VS_FULL+/*wgsl*/`@group(0)@binding(0)var t:texture_2d<f32>;@group(0)@binding(1)var s:sampler;@group(0)@binding(2)var<uniform> U:vec4f;
@fragment fn fs(i:FO)->@location(0)vec4f{let p=1.3/vec2f(textureDimensions(t));var c=vec3f(0);for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let w=f32((2-abs(x))*(2-abs(y)))/16.;c+=w*textureSampleLevel(t,s,i.uv+p*vec2f(f32(x),f32(y)),0.).rgb;}}return vec4f(c,1);}`;
export const EXPO=/*wgsl*/`@group(0)@binding(0)var t:texture_2d<f32>;@group(0)@binding(1)var<storage,read_write> E:array<f32,4>;@group(0)@binding(2)var<uniform> U:vec4f;
@compute @workgroup_size(1)fn main(){let d=vec2i(textureDimensions(t));var s=0.;var w=0.;for(var y=0;y<d.y;y++){for(var x=0;x<d.x;x++){let u=(vec2f(vec2i(x,y))+.5)/vec2f(d)-.5;let k=exp(-dot(u,u)*5.);let l=dot(textureLoad(t,vec2i(x,y),0).rgb,vec3f(.2126,.7152,.0722));s+=k*log2(clamp(l,.004,60.));w+=k;}}let a=exp2(s/w);let tg=clamp(.205/pow(a,.80),.05,5.5);if(E[0]<=0.||U.y>.5){E[0]=tg;}let r=select(1.6,3.8,tg<E[0]);E[0]+=(tg-E[0])*(1-exp(-U.x*r));}`;
export const FINAL=COMMON+VS_FULL+/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;@group(1)@binding(1)var tB:texture_2d<f32>;@group(1)@binding(2)var<storage,read> E:array<f32,4>;@group(1)@binding(3)var tR:texture_2d<f32>;@group(1)@binding(4)var tD:texture_depth_2d;@group(1)@binding(5)var tS:texture_2d<f32>;
${SMASK}
fn agx(c0:vec3f)->vec3f{let m=mat3x3f(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);let mi=mat3x3f(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
 var c=m*max(c0,vec3f(1e-6));c=clamp((log2(max(c,vec3f(1e-7)))+12.47393)/(4.026069+12.47393),vec3f(0.),vec3f(1.));let x2=c*c;let x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
 let l=dot(c,vec3f(.2126,.7152,.0722));c=pow(max(c*vec3f(1.035,1.,.985),vec3f(0.)),vec3f(1.30));c=l*0.+mix(vec3f(dot(c,vec3f(.2126,.7152,.0722))),c,1.36);c=mi*c;c=clamp(c,vec3f(0.),vec3f(1.));c=mix(c,c*c*(3-2*c),.42);return clamp(c,vec3f(0.),vec3f(1.));}
fn S(u:vec2f)->vec3f{return textureSampleLevel(tC,sC,u,0.).rgb;}
@fragment fn fs(i:FO)->@location(0)vec4f{let e=1/F.out.xy;let k=2.5/F.res.xy;let R=F.res.xy;let A=vec2f(textureSampleLevel(tR,sC,i.uv+vec2f(k.x,0),0.).a-textureSampleLevel(tR,sC,i.uv-vec2f(k.x,0),0.).a,textureSampleLevel(tR,sC,i.uv+vec2f(0,k.y),0.).a-textureSampleLevel(tR,sC,i.uv-vec2f(0,k.y),0.).a);
 var u=clamp(i.uv+A*.045/(1+length(A)*7.),vec2f(.001),vec2f(.999));let q=u-.5;let bo=F.ex[1].y;let ca=dot(q,q)*(.0010+.0060*bo);var c=vec3f(S(u-q*ca).r,S(u).g,S(u+q*ca).b);
 // 鮮鋭化
 let bl=(S(u+vec2f(e.x,0))+S(u-vec2f(e.x,0))+S(u+vec2f(0,e.y))+S(u-vec2f(0,e.y)))*.25;c=max(c+(c-bl)*clamp(.42/(1+lum(bl)*.6),0.,.42),vec3f(0));
 if(F.sg[3].x>.003){let jp=(jetPx(u)*2.+jetPx(u+vec2f(e.x*2.,0))+jetPx(u-vec2f(e.x*2.,0))+jetPx(u+vec2f(0,e.y*2.))+jetPx(u-vec2f(0,e.y*2.)))/6.;c=mix(c,textureSampleLevel(tS,sC,u,0.).rgb,smask(u)*(1-jp));}
 let b=textureSampleLevel(tB,sC,u,0.).rgb;c=mix(c,b,.055)+b*.030;
 // 爆発のすぐ横: 熱が来る側の縁だけを炙る
 {let h=F.sg[5];if(h.z>.004){let sd=sat(dot(q*2.,h.xy)*.75+.25);c+=vec3f(1.,.34,.08)*h.z*sd*sd*dot(q,q)*3.4/max(E[0],.05);}}
 // 太陽のにじみ
 let sp=F.vpn*vec4f(F.sun.xyz,0);if(sp.w>0.){let su=vec2f(sp.x/sp.w*.5+.5,.5-sp.y/sp.w*.5);if(all(su>vec2f(-.1))&&all(su<vec2f(1.1))){var o=0.;for(var j=0;j<8;j++){let a=f32(j)*.785;let sq=clamp(su+vec2f(cos(a),sin(a)*1.7)*.006,vec2f(.001),vec2f(.999));o+=step(textureLoad(tD,vec2i(sq*F.res.xy),0),0.);}o=o/8.*min(1.,lum(textureSampleLevel(tB,sC,clamp(su,vec2f(0.),vec2f(1.)),0.).rgb)*.05);let asp=F.out.x/F.out.y;let dv=(i.uv-su)*vec2f(asp,1);let g=length(dv);c+=F.sunc.rgb*o*(.10*exp(-g*7.)+.05*exp(-abs(dv.y)*110.)*exp(-abs(dv.x)*2.2));let gh=(vec2f(.5)-su);for(var j=1;j<4;j++){let gp=su+gh*(.6+f32(j)*.55);let r=length((i.uv-gp)*vec2f(asp,1));c+=F.sunc.rgb*o*vec3f(.35,.6,1.)*.010*smoothstep(.03+.02*f32(j),.02*f32(j),r);}}}
 c*=E[0]*F.ex[1].z;c*=1-.30*F.sg[3].w*smoothstep(.05,.6,length(q));let vg=1-dot(q,q)*(.62+.45*bo);c*=vg*vg;
 if(F.ex[2].x>0.){let y=max(lum(c),1e-5);let k=pow(clamp(y/.18,1e-4,1.),F.ex[2].x-1.);c=c*k+F.ex[2].yzw*(1-k)*.02;}
 var o=agx(c);o=pow(o,vec3f(1.0));let l=lum(o);o=mix(o,o*mix(vec3f(.90,.98,1.09),vec3f(1.05,1.0,.94),smoothstep(.08,.62,l)),.65);
 o+=(h21(i.p.xy+fract(F.cam.w)*91.)-.5)*.018*(1-l*.6);o=mix(o,vec3f(1.),F.ex[1].w);return vec4f(o,1);}`;
