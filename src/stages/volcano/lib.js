// 火山の描画で共有する計算。溶岩の位置(どこからでも引ける)・熱の色・溶岩が岩を照らす光
// 置き場は点光源の配列 L の後ろ。L[64..71]=面全体の値 L[72..95]=割れ目と柱 L[96..]=航路の溶岩(xの順に等間隔)
export const HD=64,VT=72,SM=96,NS=1536,NV=16;
export const LIB=/*wgsl*/`
struct LV{y:f32,u:f32,W:f32,on:f32,s:f32,sp:f32,d:vec2f};
fn lavaAt(p:vec3f)->LV{let H=L[64];let dc=p.xz-H.c.xy;let D=length(dc);if(D<575.){/* 裂け目の出口では、足元の溶岩の川から照らす */if(D>340.){let e=L[${SM+NS*1-1}].c;let v=normalize(e.xy);let k=dot(dc,v);let l=dc.y*v.x-dc.x*v.y;let W=L[${SM+NS*1-1}].p.z+70.*smoothstep(10.,250.,600.+k);if(k<0.&&abs(l)<W+16.){return LV(mix(L[${SM+NS*1-1}].p.y,H.p.w,smoothstep(0.,200.,600.+k)),l,W,1.,21600.,15.,vec2f(-v.y,v.x));}}return LV(H.p.w,D,H.c.z,1.,21600.,0.,dc/max(D,1.));}
 let x=clamp((p.x-H.p.x)*H.p.y,0.,H.p.z-1.001);let i=u32(x);let f=fract(x);let a=L[${SM}u+i];let b=L[${SM+1}u+i];let q=mix(a.p,b.p,f);let r=mix(a.c,b.c,f);let hd=normalize(r.xy);return LV(q.y,(p.z-q.x)*hd.x,q.z,r.w,q.w,r.z,vec2f(-hd.y,hd.x));}
// 熱の色。t 0=冷えた黒 .35=暗い赤 .65=だいだい 1=黄に近い白
fn hotCol(t:f32)->vec3f{let x=sat(t);return vec3f(17.*pow(x,2.6),5.6*pow(x,4.4),.95*pow(x,8.));}
// 溶岩の帯が、向きnの面へ下から当てる光。帯の見込む角から解く
fn lavaE(p:vec3f,n:vec3f)->vec3f{let q=lavaAt(p);if(q.on<.01){return vec3f(0.);}let h=max(p.y-q.y,.7);let a=atan2(-q.W-q.u,h);let b=atan2(q.W-q.u,h);let nu=dot(n.xz,q.d);let e=.5*max(0.,nu*(cos(a)-cos(b))-n.y*(sin(b)-sin(a)))*(.80*exp(-h/13.)+.20*exp(-h/42.));
 let fl=.72+.56*textureSampleLevel(tNoise,sR,vec2f(p.x*.0031,p.z*.0031+F.cam.w*.012),0.).r;return vec3f(1.,.185,.022)*q.on*e*fl*PI*L[65].c.z;}
fn band(x:f32,a:f32,b:f32,w:f32)->f32{return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
`;
const M='const PI=3.14159265;';
export const inject=c=>c.includes('struct Light{')&&c.includes(M)?c.replace(M,()=>M+LIB):c;
