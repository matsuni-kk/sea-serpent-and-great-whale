import{CRE_LIT}from'./wgsl_cre.js';import{COMMON}from'./wgsl_common.js';import{VS_FULL}from'./gfx.js';import{WLIT,JLIT}from'./wgsl_surge_lib.js';import{SEAW}from'./wgsl_sea.js';
// ---- 起動時に1回だけ焼くもの ----
export const BAKE_NOISE2=/*wgsl*/`@group(0)@binding(0)var o:texture_storage_2d<rgba8unorm,write>;
fn h(p:vec2i,s:u32)->vec2f{var x=(u32(p.x)*1597334677u)^(u32(p.y)*3812015801u)^(s*2798796415u);x=(x^(x>>15u))*2246822519u;x^=x>>13u;let y=x*3266489917u;let a=f32(y>>8u)/16777216.*6.2831853;return vec2f(cos(a),sin(a));}
fn g(p:vec2f,per:i32,s:u32)->f32{let i=vec2i(floor(p));let f=fract(p);let u=f*f*f*(f*(f*6-15)+10);let w=vec2i(per);let a=dot(h(((i%w)+w)%w,s),f);let b=dot(h(((i+vec2i(1,0))%w+w)%w,s),f-vec2f(1,0));let c=dot(h(((i+vec2i(0,1))%w+w)%w,s),f-vec2f(0,1));let d=dot(h(((i+vec2i(1,1))%w+w)%w,s),f-vec2f(1,1));return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
fn fb(p:vec2f,b:i32,s:u32)->f32{var a=.5;var r=0.;var f=b;for(var k=0;k<7;k++){r+=a*g(p*f32(f),f,s+u32(k));a*=.55;f*=2;}return clamp(r*.95+.5,0.,1.);}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let p=(vec2f(i.xy)+.5)/512.;textureStore(o,i.xy,vec4f(fb(p,4,1u),fb(p,6,40u),fb(p,5,90u),fb(p,9,150u)));}`;
export const BAKE_NOISE3=/*wgsl*/`@group(0)@binding(0)var o:texture_storage_3d<rgba8unorm,write>;
fn h3(p:vec3i,s:u32)->vec3f{var x=vec3u(p)*vec3u(1597334677u,3812015801u,2798796415u);var n=(x.x^x.y^x.z)+s*1013904223u;n=(n^(n>>15u))*2246822519u;n^=n>>13u;let r=n*vec3u(3266489917u,668265263u,374761393u);return vec3f(r>>vec3u(8u))/16777216.;}
fn wr(p:vec3i,w:i32)->vec3i{return ((p%w)+w)%w;}
fn worley(p:vec3f,w:i32,s:u32)->f32{let q=p*f32(w);let i=vec3i(floor(q));let f=fract(q);var d=1e9;for(var x=-1;x<2;x++){for(var y=-1;y<2;y++){for(var z=-1;z<2;z++){let c=vec3i(x,y,z);let r=vec3f(c)+h3(wr(i+c,w),s)-f;d=min(d,dot(r,r));}}}return 1-sqrt(d);}
fn per(p:vec3f,w:i32,s:u32)->f32{let q=p*f32(w);let i=vec3i(floor(q));let f=fract(q);let u=f*f*f*(f*(f*6-15)+10);var c:array<f32,8>;for(var k=0;k<8;k++){let e=vec3i(k&1,(k>>1)&1,k>>2);c[k]=dot(h3(wr(i+e,w),s)*2-1,f-vec3f(e));}return mix(mix(mix(c[0],c[1],u.x),mix(c[2],c[3],u.x),u.y),mix(mix(c[4],c[5],u.x),mix(c[6],c[7],u.x),u.y),u.z);}
@compute @workgroup_size(4,4,4)fn main(@builtin(global_invocation_id)i:vec3u){let p=(vec3f(i)+.5)/96.;
 let pf=per(p,4,1u)*.62+per(p,8,2u)*.33+per(p,16,3u)*.16;let w4=worley(p,4,5u);let w8=worley(p,8,6u);let w16=worley(p,16,7u);let w32=worley(p,32,8u);let wf=w4*.6+w8*.28+w16*.14;
 let pw=clamp((pf+.5)*.55+wf*.55-.1,0.,1.);textureStore(o,i,vec4f(pw,clamp(w8*.6+w16*.3+w32*.15,0.,1.),clamp(pf*.9+.5,0.,1.),clamp(w16*.65+w32*.35,0.,1.)));}`;
export const BAKE_MAP=/*wgsl*/`@group(0)@binding(0)var<storage,read> H:array<f32>;@group(0)@binding(1)var o:texture_storage_2d<rgba16float,write>;@group(0)@binding(2)var<uniform> U:array<vec4f,2>;
fn hh(p:vec2f)->f32{let W=vec2i(U[0].xy);let q=clamp(p,vec2f(0.),U[0].xy-1.001);let i=vec2i(q);let f=fract(q);let a=i.y*W.x+i.x;let b=min(i.y+1,W.y-1)*W.x+i.x;return mix(mix(H[a],H[a+1],f.x),mix(H[b],H[b+1],f.x),f.y);}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)g:vec3u){if(any(vec2f(g.xy)>=U[0].xy)){return;}let c=U[0].z;let p=vec2f(g.xy);let h0=hh(p);let sd=normalize(U[1].xz);let tn=U[1].y/length(U[1].xz);var s=-500.;var t=14.;for(var k=0;k<90;k++){s=max(s,hh(p+sd*t/c)-t*tn);t*=1.055;t+=5.;}
 var v0=0.;var v1=0.;for(var a=0;a<12;a++){let an=(f32(a)+.5)*.5235988;let d=vec2f(cos(an),sin(an));var m0=0.;var m1=0.;var r=18.;for(var k=0;k<11;k++){let q=hh(p+d*r/c);m0=max(m0,(q-h0)/r);m1=max(m1,(q-h0-120.)/r);r*=1.5;}v0+=1-m0/sqrt(1+m0*m0);v1+=1-m1/sqrt(1+m1*m1);}
 textureStore(o,g.xy,vec4f(h0,s,v0/12.,v1/12.));}`;
const ATM=/*wgsl*/`
const RE=6360e3;const RA=6440e3;const BR=vec3f(5.8e-6,13.5e-6,33.1e-6);const BM=5.2e-6;const BO=vec3f(.65e-6,1.881e-6,.085e-6);
fn ds(h:f32)->vec3f{return vec3f(exp(-h/8000.),exp(-h/1200.),max(0.,1-abs(h-25000.)/15000.));}
fn hitA(p:vec3f,d:vec3f,R:f32)->f32{let b=dot(p,d);let c=dot(p,p)-R*R;let q=b*b-c;if(q<0.){return -1.;}return -b+sqrt(q);}
fn trans(p:vec3f,d:vec3f)->vec3f{let L_=hitA(p,d,RA);var o=vec3f(0);let n=16;for(var i=0;i<n;i++){let t=(f32(i)+.5)/f32(n);o+=ds(length(p+d*L_*t*t)-RE)*(2*t);}o*=L_/f32(n);return exp(-(BR*o.x+BM*1.1*o.y+BO*o.z));}
fn atmos(d:vec3f,s:vec3f,E:f32)->vec3f{let p=vec3f(0,RE+60.,0);let b=dot(p,d);let c=dot(p,p)-RE*RE;let q=b*b-c;var L_=hitA(p,d,RA);if(q>0.&&b<0.){L_=-b-sqrt(q);}let n=40;var o=vec3f(0);var S=vec3f(0);let mu=dot(d,s);let pr=.0596831*(1+mu*mu);let g=.78;let pm=.0795775*(1-g*g)/pow(1+g*g-2*g*mu,1.5);var pt=0.;
 for(var i=0;i<n;i++){let t1=pow((f32(i)+1.)/f32(n),2.)*L_;let dt=t1-pt;let t=pt+dt*.5;pt=t1;let x=p+d*t;let k=ds(length(x)-RE);o+=k*dt;let Tv=exp(-(BR*o.x+BM*1.1*o.y+BO*o.z));let Ts=trans(x,s);let ms=(BR*k.x+BM*k.y)*.0795775*(.30+.12*Ts);S+=dt*Tv*((BR*k.x*pr+BM*k.y*pm)*Ts+ms*vec3f(.75,.85,1.));}return S*E;}`;
export const BAKE_SKY=/*wgsl*/`@group(0)@binding(0)var o:texture_storage_2d_array<rgba16float,write>;@group(0)@binding(1)var tV:texture_3d<f32>;@group(0)@binding(2)var tN:texture_2d<f32>;@group(0)@binding(3)var s:sampler;@group(0)@binding(4)var<uniform> U:array<vec4f,2>;
${ATM}
fn dirOf(f:u32,u:f32,v:f32)->vec3f{switch f{case 0u:{return normalize(vec3f(1,-v,-u));}case 1u:{return normalize(vec3f(-1,-v,u));}case 2u:{return normalize(vec3f(u,1,v));}case 3u:{return normalize(vec3f(u,-1,-v));}case 4u:{return normalize(vec3f(u,-v,1));}default:{return normalize(vec3f(-u,-v,-1));}}}
fn hg(m:f32,g:f32)->f32{return .0795775*(1-g*g)/pow(1+g*g-2*g*m,1.5);}
const C0=1500.;const C1=3900.;
// 積雲: 地図上の群れ(大)と一つ一つの塊(中)で「雲の足元」を決め、そこから上へ丸く盛り上げる。底は同じ高さで平ら。空中に浮いた小片は作らない
fn den(p:vec3f,fine:bool)->f32{let h=(p.y-C0)/(C1-C0);if(h<0.||h>1.){return 0.;}let w=textureSampleLevel(tN,s,p.xz/61000.+vec2f(.13,.41),4.);let c=textureSampleLevel(tN,s,p.xz/21000.+vec2f(.37,.08),3.);let cl=smoothstep(.44,.60,w.r*.62+w.g*.38);
 let ft=c.r*.62+c.g*.38+(cl-1)*.30-.455;if(ft<=0.){return 0.;}let top=pow(sat(ft/.17),.62)*mix(.42,1.,cl);var d=(top-h)*1.9;if(d<=0.){return 0.;}
 let e=textureSampleLevel(tV,s,p/vec3f(5200.,4300.,5200.)+vec3f(.1,.0,.3),0.);let up=smoothstep(.0,.16,h);d-=(1-e.g)*mix(.16,.78,up);if(d<=0.){return 0.;}d*=smoothstep(0.,.022,h);if(!fine){return sat(d*2.6);}
 let e2=textureSampleLevel(tV,s,p/1500.,0.);d-=((1-e2.g)*.62+(1-e2.a)*.25)*mix(.10,.34,up);return sat(d*3.4);}
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);let S=U[0].xyz;let E=U[0].w;let P0=vec3f(0,RE+60.,0);
 let dd=normalize(vec3f(d.x,max(d.y,.002),d.z));var c=atmos(dd,S,E);let horizon=c;let mu=dot(dd,S);
 let sT=trans(P0,S)*E;
 // 巻雲
 if(d.y>.01){let t=8500./d.y;let u=dd.xz*t;let a=textureSampleLevel(tN,s,u/vec2f(38000.,16000.)+.2,0.);let b=textureSampleLevel(tN,s,(u+a.rg*3000.)/vec2f(9000.,3300.),0.);let k=smoothstep(.52,.86,a.r*.65+b.g*.42)*.42*smoothstep(.03,.22,d.y);c=mix(c,sT*(.10+.55*hg(mu,.72))+horizon*.35,k);
  // 積雲
  let t0=(C0-60.)/d.y;let t1=min((C1-60.)/d.y,70000.);if(t0<58000.){let n=128;let dt=(t1-t0)/f32(n);var T=1.;var A=vec3f(0);let j=fract(sin(dot(vec2f(i.xy),vec2f(12.9898,78.233)))*43758.5453);let amb=horizon*.55+vec3f(.30,.42,.62)*E*.028;let ph=mix(hg(mu,.78),hg(mu,-.18),.42)+.018;
   for(var k=0;k<n;k++){let p=d*(t0+(f32(k)+j)*dt)+vec3f(0,60,0);let r=den(p,true);if(r>.002){var od=0.;var ls=55.;var lp=p;for(var m=0;m<7;m++){lp+=S*ls;od+=den(lp,m<4)*ls;ls*=1.55;}od*=.034;let be=exp(-od)*.72+exp(-od*.22)*.24+exp(-od*.06)*.055;let pw=1-.6*exp(-r*9.);let h=(p.y-C0)/(C1-C0);let e=r*.034;let L_=sT*be*ph*pw*2.9+amb*(.50+.62*h)*.74;let a_=exp(-e*dt);A+=T*L_*(1-a_);T*=a_;if(T<.01){break;}}}
   let hz=exp(-max(t0,0.)/26000.);let fade=smoothstep(.012,.075,d.y);A=mix(horizon*(1-T),A,hz*.85+.15);c=mix(c,c*T+A,fade);}}
 if(d.y<0.){c=mix(horizon,horizon*vec3f(.20,.24,.28),smoothstep(0.,-.12,d.y));}
 textureStore(o,i.xy,f,vec4f(min(c,vec3f(400.)),1));}`;
export const ATM_CPU=ATM;
export const BAKE_IBL=/*wgsl*/`@group(0)@binding(0)var o:texture_storage_2d_array<rgba16float,write>;@group(0)@binding(1)var t:texture_cube<f32>;@group(0)@binding(2)var s:sampler;@group(0)@binding(3)var<uniform> U:vec4f;
fn dirOf(f:u32,u:f32,v:f32)->vec3f{switch f{case 0u:{return normalize(vec3f(1,-v,-u));}case 1u:{return normalize(vec3f(-1,-v,u));}case 2u:{return normalize(vec3f(u,1,v));}case 3u:{return normalize(vec3f(u,-1,-v));}case 4u:{return normalize(vec3f(u,-v,1));}default:{return normalize(vec3f(-u,-v,-1));}}}
fn ri(b:u32)->f32{return f32(reverseBits(b))*2.3283064365386963e-10;}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U.x;if(f32(i.x)>=N||f32(i.y)>=N){return;}let q=(vec2f(i.xy)+.5)/N*2-1;let n=dirOf(i.z,q.x,q.y);let up=select(vec3f(0,1,0),vec3f(1,0,0),abs(n.y)>.99);let x=normalize(cross(up,n));let y=cross(n,x);var c=vec3f(0);var w=0.;let K=256u;let a=U.y*U.y;
 for(var k=0u;k<K;k++){let e=vec2f((f32(k)+.5)/f32(K),ri(k));let ph=6.2831853*e.x;if(U.z>.5){let ct=sqrt(1-e.y);let st=sqrt(e.y);let d=x*cos(ph)*st+y*sin(ph)*st+n*ct;c+=min(textureSampleLevel(t,s,d,5.).rgb,vec3f(60.));w+=1.;}
  else{let ct=sqrt((1-e.y)/(1+(a*a-1)*e.y));let st=sqrt(1-ct*ct);let h=x*cos(ph)*st+y*sin(ph)*st+n*ct;let l=2*dot(n,h)*h-n;let nl=dot(n,l);if(nl>0.){c+=min(textureSampleLevel(t,s,l,clamp(U.y*6.,0.,6.)).rgb,vec3f(120.))*nl;w+=nl;}}}
 textureStore(o,i.xy,i.z,vec4f(c/max(w,.001),1));}`;
// 煙・炎のパフ: 小さな立体の雲を光路計算で連番に焼く (R右光 G上光 B左光 A濃さ)
export const BAKE_PUFF=/*wgsl*/`@group(0)@binding(0)var o:texture_storage_2d<rgba8unorm,write>;@group(0)@binding(1)var tV:texture_3d<f32>;@group(0)@binding(2)var s:sampler;@group(0)@binding(3)var<uniform> U:vec4f;
fn den(p:vec3f,a:f32)->f32{let r=length(p);if(r>1.){return 0.;}let q=p*.20+vec3f(.1,.2-a*.05,.4+a*.16);let n=textureSampleLevel(tV,s,q,0.);let m=textureSampleLevel(tV,s,q*2.7+a*.09,0.);let l=textureSampleLevel(tV,s,q*6.1,0.);let w=n.r*.62+m.g*.46+l.g*.20-.30;let R=mix(.62,.80,a);let e=(R-r)*2.2+(w-.42)*(1.9+a*1.6);return clamp(e*3.2,0.,1.)*smoothstep(1.,.86,r);}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let fr=vec2u(u32(U.x)%8u,u32(U.x)/8u);let a=U.x/63.;let uv=(vec2f(i.xy)+.5)/128.-1;let K=mix(9.,3.6,a);var T=1.;var C=vec3f(0);let n=44;let dt=2./f32(n);for(var k=0;k<n;k++){let p=vec3f(uv.x,-uv.y,1-(f32(k)+.5)*dt);let d=den(p,a);if(d>.01){let e=exp(-d*K*dt);var L=vec3f(0);var ax=array<vec3f,3>(vec3f(1,0,.25),vec3f(0,1,.25),vec3f(-1,0,.25));for(var m=0;m<3;m++){var od=0.;for(var j=1;j<7;j++){od+=den(p+normalize(ax[m])*f32(j)*.13,a);}L[m]=exp(-od*.13*K*.55);}C+=T*(1-e)*L;T*=e;if(T<.01){break;}}}
 let A=1-T;textureStore(o,vec2u(i.xy)+fr*256u,vec4f(C/max(A,.001),A));}`;
// 噴射と坑道灯の色を場面に合わせる。噴射は段階の色をそのまま壁へ映し(霧には控えめ)、坑道灯は暖色と白に分ける
const LCOL=/*wgsl*/`
fn lcol(k:i32,fogy:f32)->vec3f{let q=L[k];let e=q.p.xyz-(F.jet.xyz-F.jetf.xyz*11.);if(dot(e,e)<9.){return q.c.rgb*mix(1.,.22,fogy);}
 if(abs(q.p.w-88.)<.2){return select(vec3f(1.05,.92,.77),vec3f(.93,.97,1.),q.c.b>q.c.r)*max(q.c.r,q.c.b);}return q.c.rgb;}
fn redz(p:vec3f)->f32{return max(1-smoothstep(F.zone.x-300.,F.zone.y,p.x),smoothstep(F.zone.z,F.zone.w,p.x))*smoothstep(3000.,4000.,p.x);}
fn caveA(p:vec3f)->vec3f{return mix(vec3f(.055,.053,.050),vec3f(.045,.055,.070),smoothstep(F.t1.x+40.,F.t1.x+240.,p.x));}`;
// ---- 毎フレーム ----
export const GTAO=COMMON+/*wgsl*/`
@group(1)@binding(0)var tD:texture_depth_2d;@group(1)@binding(1)var tN:texture_2d<f32>;@group(1)@binding(2)var o:texture_storage_2d<r32float,write>;
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let hs=vec2f(ceil(F.res.xy*.5));if(any(vec2f(i.xy)>=hs)){return;}let px=vec2i(i.xy)*2;let d=textureLoad(tD,px,0);if(d<=0.){textureStore(o,i.xy,vec4f(1));return;}
 let uv=(vec2f(px)+.5)*F.res.zw;let p=relPos(uv,d);let D=length(p);let v=-p/D;let n=normalize(textureLoad(tN,px,0).xyz);let R=clamp(D*.05,1.2,14.);let rp=clamp(R/D*F.res.y*.9,6.,90.);let rot=ign(vec2f(i.xy));var occ=0.;
 for(var sl=0;sl<3;sl++){let a=(f32(sl)+rot)*PI/3.;let dir=vec2f(cos(a),sin(a));for(var sd=-1;sd<=1;sd+=2){var h=0.;for(var k=1;k<=4;k++){let t=(f32(k)-.5+rot*.5)/4.;let q=vec2f(px)+.5+dir*f32(sd)*rp*t*t+dir*f32(sd)*1.5;let qi=vec2i(q);if(any(qi<vec2i(0))||any(vec2f(qi)>=F.res.xy)){break;}let e=textureLoad(tD,qi,0);if(e<=0.){continue;}let w=relPos((vec2f(qi)+.5)*F.res.zw,e)-p;let l=length(w);let f=sat(1-l/(R*1.6));h=max(h,(dot(w/l,n)-.08)*f);}occ+=h;}}
 textureStore(o,i.xy,vec4f(pow(sat(1-occ/6.*1.25),1.5)));}`;
export const FROX=COMMON+LCOL+/*wgsl*/`
@group(1)@binding(0)var tH:texture_3d<f32>;@group(1)@binding(1)var o:texture_storage_3d<rgba16float,write>;
const N=vec3f(128,72,64);
fn dz(z:f32)->f32{return 2.*pow(1100.,z);}
fn dens(p:vec3f,cv:f32)->f32{let n=textureSampleLevel(tVol,sR,p*vec3f(.0021,.0045,.0021)+vec3f(F.cam.w*.004,0,F.cam.w*.002),0.);let n2=textureSampleLevel(tVol,sR,p*.0095+vec3f(0,F.cam.w*.01,0),0.);let k=smoothstep(.34,.72,n.r*.75+n2.g*.28);
 let can=smoothstep(3300.,4300.,p.x)*(1-smoothstep(F.zone.x+900.,F.zone.y,p.x));let gor=smoothstep(F.zone.z-500.,F.zone.z+200.,p.x)*(1-smoothstep(F.zone.w-300.,F.zone.w+500.,p.x));let hi=smoothstep(F.zone.y-200.,F.zone.y+300.,p.x)*(1-smoothstep(F.zone.z-400.,F.zone.z+100.,p.x));
 var d=.00004+.00016*exp(-max(p.y,0.)/70.)+(can*1.+gor*1.1)*(.0030*k*exp(-max(p.y-6.,0.)/34.)+.00024)+hi*.0014*k*exp(-max(p.y-76.,0.)/42.);return mix(d,.0008+.0008*k,cv);}
@compute @workgroup_size(4,4,4)fn main(@builtin(global_invocation_id)i:vec3u){let j=h33(vec3f(vec3u(i.xy,u32(F.cs.w)%16u)));let uv=(vec2f(i.xy)+.5+(j.xy-.5)*.8)/N.xy;let z=(f32(i.z)+.5+(j.z-.5)*.95)/N.z;let dir=viewRay(uv);let D=dz(z)/max(dot(dir,F.cf.xyz),.2);let rp=dir*D;let p=rp+F.cam.xyz;
 let cv=cave(p);let d=dens(p,cv);var s=0.;{var a=casSh(rp,vec3f(0),vec2f(i.xy));s=min(a,farSh(p))*cloudSh(p);}let mu=dot(dir,F.sun.xyz);let g=.62;let ph=.0795775*((1-g*g)/pow(1+g*g-2*g*mu,1.5)*.8+.35);let vis=skyVis(p)*(1-cv);
 var L_=F.sunc.rgb*s*ph+textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*.15*(.12+.88*vis)*mix(vec3f(1),vec3f(.98,.74,.55),redz(p)*(1-vis))*(1-cv)+caveA(p)*.30*cv;let nl=i32(F.fx.w);for(var k=0;k<nl;k++){let q=L[k].p.xyz-p;let r2=dot(q,q);let R=L[k].p.w;let w=sat(1-r2*r2/(R*R*R*R));L_+=lcol(k,1.)*w*w/(r2+30.)*.08;}
 var v=vec4f(L_*d,d);
 // 前フレームと混ぜて滑らかに
 let zc=(f32(i.z)+.5)/N.z;let dc=viewRay((vec2f(i.xy)+.5)/N.xy);let pc=dc*dz(zc)/max(dot(dc,F.cf.xyz),.2)+F.cam.xyz;let q=F.pvp*vec4f(pc-F.pcam.xyz,1);let u=vec2f(q.x/q.w*.5+.5,.5-q.y/q.w*.5);let zz=log(max(q.w,2.)/2.)/log(1100.);if(all(u>vec2f(0.))&&all(u<vec2f(1.))&&zz<1.&&F.cs.w>2.){v=mix(textureSampleLevel(tH,sC,vec3f(u,zz),0.),v,.14);}
 textureStore(o,i,v);}`;
export const FROXI=COMMON+/*wgsl*/`
@group(1)@binding(0)var tH:texture_3d<f32>;@group(1)@binding(1)var o:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let k=1/max(dot(viewRay((vec2f(i.xy)+.5)/vec2f(128,72)),F.cf.xyz),.2);var T=1.;var S=vec3f(0);var p=0.;for(var z=0;z<64;z++){let v=textureLoad(tH,vec3i(vec2i(i.xy),z),0);let d=2.*pow(1100.,f32(z+1)/64.);let l=(d-p)*k;p=d;let t=exp(-v.w*l);S+=T*v.rgb/max(v.w,1e-6)*(1-t);T*=t;textureStore(o,vec3i(vec2i(i.xy),z),vec4f(S,T));}}`;
export const FOGAP=/*wgsl*/`
fn fog(uv:vec2f,zv:f32)->vec4f{let z=log(max(zv,2.)/2.)/log(1100.);return textureSampleLevel(tFog,sC,vec3f(uv,z-.5/64.),0.);}`;
export const BRDF=/*wgsl*/`
fn envB(f0:vec3f,r:f32,nv:f32)->vec3f{let c=vec4f(-1,-.0275,-.572,.022)*r+vec4f(1,.0425,1.04,-.04);let a=min(c.x*c.x,exp2(-9.28*nv))*c.x+c.y;let b=vec2f(-1.04,1.04)*a+c.zw;return f0*b.x+b.y;}
fn ggx(n:vec3f,v:vec3f,l:vec3f,r:f32,f0:vec3f)->vec3f{let h=normalize(v+l);let nl=sat(dot(n,l));let nv=abs(dot(n,v))+1e-4;let nh=sat(dot(n,h));let vh=sat(dot(v,h));let a=r*r;let a2=a*a;let d=nh*nh*(a2-1)+1;let D=a2/(PI*d*d+1e-7);let V=.5/(nl*sqrt(nv*nv*(1-a2)+a2)+nv*sqrt(nl*nl*(1-a2)+a2)+1e-5);return min(D*V,80.)*(f0+(1-f0)*pow(1-vh,5.))*nl;}`;
export const LIGHT=COMMON+BRDF+VS_FULL+LCOL+/*wgsl*/`${JLIT}
@group(1)@binding(0)var tA:texture_2d<f32>;@group(1)@binding(1)var tNn:texture_2d<f32>;@group(1)@binding(2)var tM:texture_2d<f32>;@group(1)@binding(3)var tD:texture_depth_2d;@group(1)@binding(4)var tAO:texture_2d<f32>;@group(1)@binding(5)var tFog:texture_3d<f32>;@group(1)@binding(6)var tPrev:texture_2d<f32>;
${FOGAP}
${CRE_LIT}
fn aoAt(px:vec2i,d:f32)->f32{var s=0.;var w=0.;let h=px/2;let z=1/max(d,1e-7);for(var y=-1;y<=2;y++){for(var x=-1;x<=2;x++){let q=clamp(h+vec2i(x,y),vec2i(0),vec2i(ceil(F.res.xy*.5))-1);let e=1/max(textureLoad(tD,min(q*2,vec2i(F.res.xy)-1),0),1e-7);let k=exp(-abs(e-z)/z*30.)+1e-4;s+=textureLoad(tAO,q,0).r*k;w+=k;}}return s/w;}
fn ssr(p:vec3f,r:vec3f,j:f32)->vec4f{var t=1.2+j*1.5;for(var i=0;i<22;i++){let q=F.vpn*vec4f(p+r*t,1);let uv=vec2f(q.x/q.w*.5+.5,.5-q.y/q.w*.5);if(q.w<.1||any(uv<vec2f(0.))||any(uv>vec2f(1.))){break;}let d=textureLoad(tD,vec2i(uv*F.res.xy),0);let zs=F.fx2.x/max(d,1e-7);if(q.w>zs+.15&&q.w<zs+t*.35+3.){let c=F.pvp*vec4f(p+r*t+F.cam.xyz-F.pcam.xyz,1);let u=vec2f(c.x/c.w*.5+.5,.5-c.y/c.w*.5);let e=min(min(u.x,1-u.x),min(u.y,1-u.y));return vec4f(min(textureSampleLevel(tPrev,sC,u,0.).rgb,vec3f(40.)),smoothstep(0.,.08,e));}t*=1.27;}return vec4f(0);}
fn skyCol(dir:vec3f,uv:vec2f)->vec3f{var c=textureSampleLevel(tSky,sC,dir,0.).rgb;let mu=dot(dir,F.sun.xyz);let k=smoothstep(.99995,.99998,mu);let cl=lum(c);c+=F.sunc.rgb*900.*k*exp(-cl*.12);c+=F.sunc.rgb*(.10*pow(sat(mu),900.)+.012*pow(sat(mu),60.));let f=fog(uv,2100.);return mix(c,c*f.a+f.rgb,smoothstep(.25,.0,dir.y));}
fn bounceK(p:vec3f)->vec3f{return vec3f(.42,.30,.21)*.115;}
// 面が足す光(発光する帯・窓・結晶など)。al=地の色 df=拡散の色 n=向き r=粗さ
fn stageLit(p:vec3f,rp:vec3f,n:vec3f,v:vec3f,df:vec3f,f0:vec3f,r:f32,ao:f32)->vec3f{return vec3f(0);}
@fragment fn fs(i:FO)->@location(0)vec4f{let px=vec2i(i.p.xy);let d=textureLoad(tD,px,0);let dir=viewRay(i.uv);
 if(d<=0.){return vec4f(skyCol(dir,i.uv),0);}
 let rp=relPos(i.uv,d);let p=rp+F.cam.xyz;let v=-normalize(rp);let ga=textureLoad(tA,px,0);let gn=textureLoad(tNn,px,0);let gm=textureLoad(tM,px,0);let al=ga.rgb*ga.rgb;var n=normalize(gn.xyz);let r=gn.w;let me=gm.r;let tr=gm.b;
 let em=exp2(gm.g*8.)-1;let cre=gm.a>.45&&gm.a<.65;let wet=select(0.,sat(length(gn.xyz)-1),cre);if(em>.05&&!cre){let D=length(rp);return vec4f(mix(al*em,aerial(al*em,rp),.7),0);}
 let f0=mix(vec3f(.04),al,me);let df=al*(1-me);let nv=abs(dot(n,v))+1e-3;let ss=aoAt(px,d);let ao=ga.a*ss;let cv=cave(p);
 let nl=dot(n,F.sun.xyz);var s=sunVis(rp,n,i.p.xy)*(1-cv*.98);if(cre&&s>.01&&nl>-.1){s*=creCon(rp,n,ign(i.p.xy+3.));}var c=vec3f(0);
 if(s>.001){c+=F.sunc.rgb*s*(df/PI*sat(nl)+ggx(n,v,F.sun.xyz,r,f0));if(cre){let w=sat((nl+.45)/1.45)-sat(nl);c+=F.sunc.rgb*s*al*tr*max(w,0.)*vec3f(.62,.24,.14)*.55;c+=F.sunc.rgb*s*wet*ggx(n,v,F.sun.xyz,.16,vec3f(.020));}if(tr>0.){c+=F.sunc.rgb*s*al*tr*(.10*sat(-nl*.7+.4)+.35*pow(sat(dot(-v,F.sun.xyz)),5.));}}
 let vis=select(skyVis(p+n*8.),max(skyVis(p+n*8.),.55),cre);let sv=mix(vis,1.,.10)*(1-cv);let warm=mix(vec3f(1),vec3f(1.03,.86,.70),redz(p)*(1-vis)*.6);let irr=textureSampleLevel(tIrr,sC,n,0.).rgb*warm;
 let bn=vec3f(-F.sun.x,.12,-F.sun.z);let bounce=F.sunc.rgb*bounceK(p)*(1-vis)*(.55+.45*dot(n,normalize(bn)))*(1-cv);
 let aoc=mix(vec3f(ao),1-(1-vec3f(ao))*(1-al*.55),.7);c+=df*(irr*sv+bounce+caveA(p)*cv)*aoc;
 let R=reflect(-v,n);let so=sat(pow(nv+ao,exp2(-16*r-1))-1+ao);var sp=textureSampleLevel(tSpec,sC,R,r*5.).rgb*mix(sv,1.,sat(R.y)*.35*(1-cv));sp=sp*mix(vec3f(1),warm,smoothstep(.3,.6,r))*(1-cv)+bounce*.7+cv*caveA(p);
 if(r<.34){let h=ssr(rp+n*.15,R,ign(i.p.xy+7.));sp=mix(sp,h.rgb,h.a*smoothstep(.34,.16,r));}
 c+=sp*envB(f0,r,nv)*so;if(wet>.02){let wr=.12;var we=textureSampleLevel(tSpec,sC,R,wr*5.).rgb*mix(sv,1.,sat(R.y)*.35*(1-cv));if(R.y<0.){we*=.55;}c+=we*(.028+.972*pow(1-nv,5.)*.7)*wet*so;}
 if(cre){let fr=pow(1-nv,3.);c+=(df*irr*.55+textureSampleLevel(tSpec,sC,normalize(n+vec3f(0,.35,0)),3.).rgb*(.05+.5*fr)*(.25+.75*f0/max(lum(f0),.04)*.3))*aoc*(1-cv);}let oj=onJet(p);if(oj){c+=jlit(p,n,ao)+jrim(n,v,nv,ao);}let N=i32(F.fx.w);for(var k=0;k<N;k++){let q=L[k].p.xyz-p;let r2=dot(q,q);let Ra=L[k].p.w;if(r2>Ra*Ra){continue;}if(oj&&jsrc(k)){continue;}let w=sat(1-r2*r2/(Ra*Ra*Ra*Ra));let l=q/sqrt(r2);let E=lcol(k,0.)*w*w/(r2+select(4.,90.,jsrc(k)))*select(1.,ao*ao,cre);let x=sat(dot(n,l));if(x>0.){c+=E*(df/PI*x+ggx(n,v,l,max(r,.12),f0));}c+=E*al*tr*.08;}
 c+=stageLit(p,rp,n,v,df,f0,r,ao);
 if(cre&&em>.03){c+=creGlow(em,gm.a);}if(cv>.01){c=mix(aerial(c,rp),c,cv*cave(F.cam.xyz));}else{c=aerial(c,rp);}let zv=dot(rp,F.cf.xyz);let f=fog(i.uv,zv);return vec4f(c*f.a+f.rgb,0);}`;
export const WATER=COMMON+BRDF+VS_FULL+WLIT+SEAW+/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;@group(1)@binding(1)var tD:texture_depth_2d;@group(1)@binding(2)var tFog:texture_3d<f32>;
${FOGAP}
// 水中へ入った日光は、深さのぶん横へ進み、散乱でさらに広がる。水の色に使う日なたの割合は、水面の1点ではなく周り約20mの平均にする(外洋は影を落とす物が少ないので1点のまま)
fn casSoft(rp:vec3f,px:vec2f)->f32{let D=length(rp);let i=2;if(D>900.){return 1.;}let a=ign(px)*6.2831853;let c=cos(a);let s=sin(a);let R=mat2x2f(c,s,-s,c);var v=0.;for(var k=0;k<8;k++){let o=R*POI[k]*21.;let q=F.cas[i]*vec4f(rp+vec3f(o.x,.4,o.y),1);v+=textureSampleCompareLevel(tSh,sS,vec2f(q.x*.5+.5,.5-q.y*.5),i,q.z-.0004);if(k==3&&(v<.01||v>3.99)){v*=2.;break;}}return mix(v/8.,1.,smoothstep(780.,900.,D));}
struct WO{@location(0)c:vec4f,@location(1)v:vec2f,@builtin(frag_depth)z:f32};
fn wav(p:vec2f,D:f32)->vec3f{var g=vec2f(0);var h=0.;let t=F.cam.w;let e=.02;
 let W=array<vec4f,5>(vec4f(.0031,.35,3.4,.0),vec4f(.0087,.9,1.55,1.7),vec4f(.024,1.5,.62,3.1),vec4f(.071,2.2,.23,.6),vec4f(.19,3.1,.085,2.2));
 for(var i=0;i<5;i++){let w=W[i];let fa=1-smoothstep(12./w.x*.22,12./w.x*1.0,D);if(fa<=0.){continue;}let a=w.w;let R=mat2x2f(cos(a),sin(a),-sin(a),cos(a));let u=R*p*w.x+vec2f(t*w.y*w.x*1.7,t*w.y*w.x*.6);let u2=R*p*w.x*1.31-vec2f(t*w.y*w.x*.9,-t*w.y*w.x*1.2)+.37;let k=1./512.;
  let a0=textureSampleLevel(tNoise,sR,u,0.).r;let ax=textureSampleLevel(tNoise,sR,u+vec2f(k,0),0.).r;let ay=textureSampleLevel(tNoise,sR,u+vec2f(0,k),0.).r;let b0=textureSampleLevel(tNoise,sR,u2,0.).g;let bx=textureSampleLevel(tNoise,sR,u2+vec2f(k,0),0.).g;let by=textureSampleLevel(tNoise,sR,u2+vec2f(0,k),0.).g;
  g+=transpose(R)*vec2f(ax-a0+bx-b0,ay-a0+by-b0)*512.*w.x*w.z*fa;h+=(a0+b0-1)*w.z*fa;}return vec3f(g,h);}
@fragment fn fs(i:FO)->WO{var o:WO;let dir=viewRay(i.uv);if(dir.y>=-.0004||F.cam.y<=0.){discard;}let t=seaHit(dir);let rp=dir*t;let p=rp+F.cam.xyz;let px=vec2i(i.p.xy);let d=textureLoad(tD,px,0);let zv=dot(rp,F.cf.xyz);let zs=select(1e9,F.fx2.x/max(d,1e-9),d>0.);if(zv>zs||t>60000.){discard;}
 let sm=seaMap(p.xz);var SS:SeaS;var W=vec3f(0);if(sm.z<.99){W=wav(p.xz,t);}if(sm.z>.01){SS=seaS(p.xz,t,dir.y,sm);W=mix(W,vec3f(SS.s,-1.),sm.z);}let far=smoothstep(200.,5000.,t);var n=normalize(vec3f(-W.x,1.,-W.y));
 // 機体の航跡
 let jr=p.xz-F.jet.xz;let jf=normalize(F.jetf.xz+vec2f(1e-4));let al=dot(jr,-jf);let la=dot(jr,vec2f(-jf.y,jf.x));let low=sat(1-F.jet.y/34.);let wk=low*smoothstep(0.,14.,al)*exp(-al/260.);let wd=3.+al*.055;let nn=textureSampleLevel(tNoise,sR,p.xz*.045,0.);let vv=abs(abs(la)-wd*1.6);var foam=wk*(exp(-vv*vv/(wd*.6))*1.2+exp(-la*la/(wd*wd*.5))*.8)*smoothstep(.36,.62,nn.g+wk*.3);n=normalize(n+vec3f(la,0,al*.05)*wk*.02);{let q=wshk(p);n=normalize(n+vec3f(q.x,0,q.y)*1.3);foam=max(foam,q.z*smoothstep(.40,.62,nn.g*.45+textureSampleLevel(tNoise,sR,p.xz*.19,0.).r*.6));}
 let v=-dir;let nv=max(dot(n,v),.02);let fr=.02+.98*pow(1-nv,5.)*mix(1.,.72,far);
 // 屈折
 var th=select(400.,(zs-zv)/max(dot(dir,F.cf.xyz),.1),d>0.);let ofs=n.xz*min(th,6.)*.045/max(zv*.02,1.);var uv2=clamp(i.uv+ofs*vec2f(1,-1),vec2f(.001),vec2f(.999));let d2=textureLoad(tD,vec2i(uv2*F.res.xy),0);let z2=select(1e9,F.fx2.x/max(d2,1e-9),d2>0.);if(z2<zv){uv2=i.uv;}else{th=min((z2-zv)/max(dot(dir,F.cf.xyz),.1),400.);}
 let ab=exp(-th*vec3f(.34,.095,.075));let bed=textureSampleLevel(tC,sC,uv2,0.).rgb;let sh=farSh(p+vec3f(0,2,0))*cloudSh(p);let nc=1-cave(p);var S=0.;var Sw=0.;if(sh*nc>.004){S=min(sh,casSh(rp+vec3f(0,.4,0),vec3f(0,1,0),i.p.xy))*nc;Sw=S;let k=smoothstep(3300.,4200.,p.x);if(k>0.){Sw=mix(S,min(sh,casSoft(rp,i.p.xy))*nc,k);}}let vis=skyVis(p+vec3f(0,2,0));let irr=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb;
 let can=smoothstep(3300.,4200.,p.x)*(1-smoothstep(F.zone.w-200.,F.zone.w+900.,p.x));let sc=mix(vec3f(.006,.030,.040),vec3f(.020,.052,.046),can);var c=bed*ab+(1-ab)*sc*(F.sunc.rgb*Sw*.22+irr*vis*1.1)*(1.+max(W.z,0.)*.5);
 if(sm.z>.01){c+=seaGlow(p,dir,n,SS,sm,Sw,irr*vis)*sm.z;}
 // 反射: 画面内→地形地図→空
 var R=reflect(dir,normalize(vec3f(n.x*.62,n.y,n.z*.62)));R.y=abs(R.y)+.004;R=normalize(R);let rr=mix(.05,.30,far);var rc=textureSampleLevel(tSky,sC,R,mix(.5,4.,far)).rgb;
 {var q=6.;for(var k=0;k<20;k++){let w=p+R*q;let m=textureSampleLevel(tMap,sC,mapUV(w),0.);if(w.y<m.x-3.&&m.x>4.){let lit=smoothstep(m.y-12.,m.y+12.,w.y);let zH=smoothstep(F.zone.x,F.zone.y,w.x);rc=mix(vec3f(.36,.25,.17),vec3f(.26,.27,.27),zH)*(F.sunc.rgb*lit*.17+irr*.30);break;}q*=1.32;if(q>2600.){break;}}}
 {let j=ign(i.p.xy+3.);var q=1.5+j*2.;for(var k=0;k<30;k++){let c4=F.vpn*vec4f(rp+R*q,1);let u=vec2f(c4.x/c4.w*.5+.5,.5-c4.y/c4.w*.5);if(c4.w<.1||any(u<vec2f(0.))||any(u>vec2f(1.))){break;}let ds=textureLoad(tD,vec2i(u*F.res.xy),0);let z=select(1e9,F.fx2.x/max(ds,1e-9),ds>0.);if(c4.w>z+.2&&c4.w<z+q*.30+4.){let e=min(min(u.x,1-u.x),u.y);rc=mix(rc,min(textureSampleLevel(tC,sC,u,0.).rgb,vec3f(60.)),smoothstep(0.,.10,e));break;}q*=1.22;}}
 c=mix(c,rc,fr);let a2=mix(mix(.055,.20,far),SS.r,sm.z);c+=F.sunc.rgb*S*ggx(n,v,F.sun.xyz,sqrt(a2),vec3f(.02))*1.1;c+=wlit(p,n,v);
 let lod=max(0.,log2(t*.0011*max(1.,.35/max(-dir.y,.02))));
 // 岸の泡: 水際で寄せて返し、沖へ向かって網目に切れる
 let dep=th*max(-dir.y,.10);let sh0=1-smoothstep(.15,2.5,dep+(nn.r-.5)*2.6+.35*sin(F.cam.w*.9+nn.g*9.));if(sh0>0.&&d>0.){let u=p.xz+vec2f(nn.b,nn.r)*9.;let a1=textureSampleLevel(tNoise,sR,u*.043+vec2f(F.cam.w*.010,0),max(0.,lod+4.5)).g;let a2_=textureSampleLevel(tNoise,sR,u*.17-vec2f(0,F.cam.w*.016),max(0.,lod+6.4)).r;let lace=1-smoothstep(.02,.05+.17*sh0*sh0,abs(a1*.62+a2_*.38-.5));foam=max(foam,sh0*lace*mix(.42,.80,sh0));}
 // 白波: 高い波頭だけに立ち、風下へ細い筋になって切れる。立つのは外洋だけ(峡谷と街の水路は風が当たらない)
 let cr=smoothstep(.55,1.55,W.z+(nn.b-.5)*2.2)*(1-smoothstep(3300.,4200.,p.x))*(1-smoothstep(260.,1500.,t));if(cr>.01){let q=vec2f(dot(p.xz,vec2f(.943,.333)),dot(p.xz,vec2f(-.333,.943)));let wq=q+vec2f(0,(nn.g-.5)*7.);let s1=textureSampleLevel(tNoise,sR,vec2f(wq.x*.0075-F.cam.w*.004,wq.y*.062),max(0.,lod+5.)).r;let s2=textureSampleLevel(tNoise,sR,vec2f(wq.x*.05-F.cam.w*.02,wq.y*.24),max(0.,lod+6.9)).g;foam=max(foam,cr*smoothstep(.535,.66,s1*.60+s2*.40+cr*.05)*.66);}
 if(sm.z>.01){foam=max(foam,seaFoam(p.xz,t,sm,SS,max(0.,log2(t*1.05/F.res.y*pow(max(-dir.y,.02),-.62))))*sm.z);}
 let fi=irr*vis;c=mix(c,vec3f(.80,.83,.83)*(F.sunc.rgb*S*.26+mix(fi,vec3f(lum(fi))*mix(vec3f(1),vec3f(1.05,.95,.84),can),.72)*mix(.62,.85,S)),sat(foam));
 c=aerial(c,rp);let f=fog(i.uv,zv);c=c*f.a+f.rgb;let a=F.vpn*vec4f(rp,1);let b=F.pvp*vec4f(p-F.pcam.xyz,1);o.c=vec4f(c,0);o.v=(a.xy/a.w-b.xy/b.w)*vec2f(.5,-.5);o.z=F.fx2.x/zv;return o;}`;
