export const FRAME_F32=16*7+4*44+16;
export const COMMON=/*wgsl*/`diagnostic(off,derivative_uniformity);
struct Frame{vp:mat4x4f,vpn:mat4x4f,pvp:mat4x4f,ivp:mat4x4f,cas:array<mat4x4f,3>,
 cam:vec4f,pcam:vec4f,sun:vec4f,sunc:vec4f,res:vec4f,out:vec4f,cs:vec4f,map:vec4f,zone:vec4f,t0:vec4f,t0d:vec4f,t1:vec4f,t1d:vec4f,jet:vec4f,jetf:vec4f,jetu:vec4f,fx:vec4f,fx2:vec4f,cave:array<vec4f,8>,cr:vec4f,cu:vec4f,cf:vec4f,ex:array<vec4f,3>,sg:array<vec4f,12>,bm:mat4x4f};
struct Light{p:vec4f,c:vec4f};
@group(0)@binding(0)var<uniform> F:Frame;
@group(0)@binding(1)var sR:sampler;
@group(0)@binding(2)var sC:sampler;
@group(0)@binding(3)var sS:sampler_comparison;
@group(0)@binding(4)var tNoise:texture_2d<f32>;
@group(0)@binding(5)var tVol:texture_3d<f32>;
@group(0)@binding(6)var tMap:texture_2d<f32>;
@group(0)@binding(7)var tSky:texture_cube<f32>;
@group(0)@binding(8)var tSpec:texture_cube<f32>;
@group(0)@binding(9)var tIrr:texture_cube<f32>;
@group(0)@binding(10)var tSh:texture_depth_2d_array;
@group(0)@binding(11)var<storage,read> L:array<Light>;
const PI=3.14159265;
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
fn lum(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
fn ign(p:vec2f)->f32{let q=p+5.588238*(F.cs.w%64.);return fract(52.9829189*fract(dot(q,vec2f(.06711056,.00583715))));}
fn h21(p:vec2f)->f32{var q=fract(vec3f(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
fn h33(p3:vec3f)->vec3f{var p=fract(p3*vec3f(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
fn relPos(uv:vec2f,d:f32)->vec3f{let q=F.ivp*vec4f(uv.x*2-1,1-uv.y*2,d,1);return q.xyz/q.w;}
fn viewRay(uv:vec2f)->vec3f{let q=F.ivp*vec4f(uv.x*2-1,1-uv.y*2,.5,1);return normalize(q.xyz/q.w);}
fn mapUV(p:vec3f)->vec2f{return (p.xz-F.map.xy)/F.map.zw;}
fn cloudSh(p:vec3f)->f32{let q=(p.xz+F.sun.xz/F.sun.y*(1500-p.y))*.00016+vec2f(F.cam.w*.0004,0);let n=textureSampleLevel(tNoise,sR,q,0).r;return mix(.32,1.,smoothstep(.40,.56,1-n+.02));}
fn farSh(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,mapUV(p),0);return smoothstep(m.y-14,m.y+10,p.y);}
fn cave(p:vec3f)->f32{ // 坑道・洞窟の内側=1
 let a=dot(p-F.t0.xyz,F.t0d.xyz);let b=dot(p-F.t1.xyz,F.t1d.xyz);var r=smoothstep(-6.,30.,a)*smoothstep(6.,-30.,b)*step(p.y,F.t0d.w);
 for(var i=0;i<7;i++){let s=F.cave[i];let e=F.cave[i+1];let d=e.xyz-s.xyz;let t=clamp(dot(p-s.xyz,d)/dot(d,d),0.,1.);let k=length(p-s.xyz-d*t);r=max(r,(1-smoothstep(34.,44.,k))*mix(s.w,e.w,t));}return r;}
fn skyVis(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,mapUV(p),0);let t=sat((p.y-m.x)/120.);return mix(m.z,m.w,t);}
const POI=array<vec2f,8>(vec2f(-.7071,.7071),vec2f(0,-.875),vec2f(.5303,.5303),vec2f(-.625,0),vec2f(.3536,-.3536),vec2f(0,.375),vec2f(-.1768,-.1768),vec2f(.125,0));
fn bossSh(rp:vec3f,n:vec3f,px:vec2f)->f32{let q=F.bm*vec4f(rp+n*.22,1);let uv=vec2f(q.x*.5+.5,.5-q.y*.5);if(q.w<.5||any(uv<vec2f(.003))||any(uv>vec2f(.997))||q.z>1.||q.z<0.){return 1.;}let a=ign(px)*6.2831853;let c=cos(a);let s=sin(a);let R=mat2x2f(c,s,-s,c);var v=0.;for(var k=0;k<8;k++){v+=textureSampleCompareLevel(tSh,sS,uv+R*POI[k]*(1.7/2048.),3,q.z-.0006);}return v/8.;}
fn casSh(rp:vec3f,n:vec3f,px:vec2f)->f32{let b=bossSh(rp,n,px);if(b<=0.){return 0.;}return min(b,casS3(rp,n,px));}
fn casS3(rp:vec3f,n:vec3f,px:vec2f)->f32{ // rp=カメラ相対
 let dist=length(rp);for(var i=0;i<3;i++){if(dist>F.cs[i]*.97){continue;}
  let tx=F.cs[i]*2.3/2048.;let q=F.cas[i]*vec4f(rp+n*tx*1.6,1);let uv=vec2f(q.x*.5+.5,.5-q.y*.5);if(any(uv<vec2f(.004))||any(uv>vec2f(.996))||q.z>1.){continue;}
  let a=ign(px)*6.2831853;let c=cos(a);let s=sin(a);let R=mat2x2f(c,s,-s,c);let rad=(select(1.6,2.6,i==0))/2048.;var v=0.;for(var k=0;k<8;k++){v+=textureSampleCompareLevel(tSh,sS,uv+R*POI[k]*rad,i,q.z-.0002);}
  let f=smoothstep(F.cs[i]*.82,F.cs[i]*.97,dist);v/=8.;if(i==2){return mix(v,1.,f);}return v;}
 return 1.;}
fn sunVis(rp:vec3f,n:vec3f,px:vec2f)->f32{let p=rp+F.cam.xyz;return min(casSh(rp,n,px),mix(farSh(p+n*10.),1.,.0))*cloudSh(p);}
// 空気の色: 遠いほど空の低周波に溶ける
fn aerial(col:vec3f,rp:vec3f)->vec3f{let d=length(rp);let dir=rp/max(d,.001);let y0=max(F.cam.y,0.);let y1=max(F.cam.y+rp.y,0.);let H=900.;let k=dir.y;var avg=exp(-(y0+y1)*.5/H);let ex=vec3f(.72,.92,1.25)*3.6e-5*d*avg+vec3f(1.)*1.5e-5*d*exp(-(y0+y1)*.5/300.);let T=exp(-ex);
 let sd=normalize(vec3f(dir.x,max(dir.y,.035),dir.z));let sk=textureSampleLevel(tSky,sC,sd,5.).rgb;return col*T+sk*(1-T)*.92;}
`;
export const GB=/*wgsl*/`
struct GO{@location(0)a:vec4f,@location(1)n:vec4f,@location(2)m:vec4f,@location(3)v:vec2f};
fn vel(c:vec4f,p:vec4f)->vec2f{return (c.xy/c.w-p.xy/p.w)*vec2f(.5,-.5);}
fn pack(al:vec3f,ao:f32,n:vec3f,r:f32,metal:f32,em:f32,tr:f32,id:f32,v:vec2f)->GO{var o:GO;o.a=vec4f(sqrt(clamp(al,vec3f(0.),vec3f(1.))),ao);o.n=vec4f(n,clamp(r,.04,1.));o.m=vec4f(metal,log2(1+em)/8.,tr,id);o.v=v;return o;}
`;
