// 立体の雲を視線に沿って計算して描く。縦横半分の解像度のうち、市松模様の半分の画素だけを毎コマ計算 → 残りは隣と前のコマで埋めて混ぜる → 奥行きを見て元の解像度へ合成
import{COMMON}from'../../wgsl_common.js';import{VS_FULL}from'../../gfx.js';import{volume,maps,CLOUD,N}from'./cloud.js';import{HAZE}from'./sky.js';
const half=(()=>{const f=new Float32Array(1),u=new Uint32Array(f.buffer);return v=>{f[0]=v;const x=u[0],s=x>>>16&0x8000,e=(x>>>23&255)-112,m=x>>>13&1023;return e<=0?s:e>30?s|0x7bff:s|e<<10|m}})();
const HEAD=C=>COMMON+/*wgsl*/`
struct CU{z:vec4f,am:vec4f,ab:vec4f,fl:array<vec4f,8>,k:vec4f};
@group(1)@binding(0)var<uniform> U:CU;@group(1)@binding(1)var tC3:texture_3d<f32>;@group(1)@binding(2)var tCA:texture_2d<f32>;@group(1)@binding(3)var tCB:texture_2d<f32>;@group(1)@binding(4)var tCG:texture_2d<f32>;
${CLOUD(C)}
${HAZE}
const OF2=array<vec2i,4>(vec2i(0,0),vec2i(1,1),vec2i(1,0),vec2i(0,1));
`;
const HOLE=196,n1=x=>x+'.';
export const MARCH=C=>HEAD(C)+VS_FULL+/*wgsl*/`
@group(1)@binding(5)var tD:texture_depth_2d;
struct O{@location(0)c:vec4f,@location(1)d:vec2f};
fn hg(m:f32,g:f32)->f32{return (1-g*g)/pow(1+g*g-2*g*m,1.5);}
@fragment fn fs(i:FO)->O{let fr=u32(F.cs.w);let y0=i32(i.p.y);let hp=vec2i(i32(i.p.x)*2+((y0+i32(fr))&1),y0);let px=min(hp*2+OF2[(fr>>1u)&3u],vec2i(F.res.xy)-1);let uv=(vec2f(px)+.5)*F.res.zw;let rd=viewRay(uv);let ro=F.cam.xyz;
 let dz=textureLoad(tD,px,0);var ts=60000.;if(dz>0.){ts=length(relPos(uv,dz));}
 let S=F.sun.xyz;let mu=dot(rd,S);let E=F.sunc.rgb;let ph1=mix(min(hg(mu,.80),7.),hg(mu,-.15),.50);let ph2=mix(min(hg(mu,.55),3.5),1.,.6);let ph3=mix(min(hg(mu,.3),2.),1.,.6);
 /* 市松の隣どうしで値が散るよう、45度回した座標で引く */let jt=fract(ign(vec2f(f32((hp.x+hp.y)>>1u),f32((hp.x-hp.y+8192)>>1u))+.5)+f32((fr>>1u)%8u)*.618);var t=3.+jt*9.;var T=1.;var A=vec3f(0);var dm=0.;var dw=0.;let end=min(ts,44000.);let pk=U.k.x;
 for(var n=0;n<${120};n++){if(t>=end||T<.022){break;}let p=ro+rd*t;if(p.y>CTOP&&rd.y>=0.){break;}
  let l=log2(max(t*pk*${N}./61.,1.));let uv2=(p.xz-MO)*MI;let a=textureSampleLevel(tCA,sC,uv2,0.);let b=textureSampleLevel(tCB,sC,uv2,0.);var d=cdm(p,l,a,b);let d0=d;var fz=.5;var hq=0.;
  // 自機のすぐ近くと、雲の中にいる間: 雲に空洞と壁を開ける。機体のまわりは開け、先には丸い壁が見える(判定の内外は変えない)
  let e=max(U.k.z*(1-smoothstep(420.,700.,t)),1-smoothstep(80.,210.,t));if(e>.02&&d<26.){hq=cv3(p,${n1(HOLE)},max(l-1.6,0.));d=max(d,(.02-hq)*86.+36.*(1-smoothstep(24.,150.,t))-50.*(1-e));}
  // 細かい丸み: 96mの粒は800mまで、27mは420mまで、8.7mは200mまで。見えない距離では読まない
  if(d<12.&&t<800.){let c2=textureSampleLevel(tC3,sR,p*vec3f(1.,1.2,1.)/96.,max(log2(t*pk*${N}./96.),0.)).g;d-=(c2-.55)*13.*(1-smoothstep(450.,800.,t));fz=c2;
   if(t<420.){let c3=textureSampleLevel(tVol,sR,p*vec3f(1.,1.3,1.)/27.,max(log2(t*pk*96./27.),0.)).g;let k8=1-smoothstep(230.,420.,t);d-=(c3-.5)*6.*k8;fz=mix(c2,c2*.53+c3*.47,k8);
    if(t<200.){let f2=textureSampleLevel(tVol,sR,p*vec3f(1.,1.2,1.)/8.7+.37,max(log2(t*pk*96./8.7),0.)).g;let nq=1-smoothstep(80.,200.,t);d-=(f2-.5)*3.0*nq;fz=mix(fz,fz*.82+f2*.18,nq);}}}
  if(d>1.5){let g=textureSampleLevel(tCG,sC,(p.xz-MO)*MI,0.);var cap=70.+t*.030;if(p.y-g.g>190.){cap=1100.;}else if(p.y-g.r>190.){cap=300.;}let q=clamp(d*.80,3.+t*.004,cap)*(.92+.16*jt);
   // 空洞に残る薄い雲。奥の壁ほど霞んで、広さが分かる
   if(e>.02&&d0<0.){let up=exp(-max(a.x-p.y,0.)/170.);let al=1-exp(-.0042*e*min(q,24.));let w=T*al;A+=w*(mix(U.ab.rgb,U.am.rgb,up)*.62+E*(.022*smoothstep(-46.,64.,p.y-b.w)*(1+2.2*pow(sat(mu),6.))+.012*up));dm+=w*t;dw+=w;T*=1-al;}
   t+=q;continue;}
  // 雲の中
  let lt=abs(a.z);let co=1-smoothstep(70.,320.,lt);let wd=mix(6.,4.2,co)+t*.003;let rh=sat((1.5-d)/wd);
  let sg=.108*rh*smoothstep(4.,26.,t);let dt=min(clamp(3.8+t*.017,3.8,150.)*(1.+.8*(1-T)),max(end-t,1.));
  // 太陽: 遠くの雲が落とす影(地図)と、すぐ手前の厚み(4点)
  let ma=smoothstep(-46.,64.,p.y-b.w);var od=0.;if(ma>.004){let ks=clamp(t/900.,.62,7.);var s=9.*ks;for(var k=0;k<4;k++){let q=p+S*s;var dq=0.;if(k<2){dq=cdm(q,l+f32(k)*1.2,a,b);}else{dq=cd(q,max(l+2.,4.7));}od+=sat(-dq/18.)*s*1.35;s*=2.25;}od*=mix(.082,.040,smoothstep(250.,1100.,t))/ks;}
  let dp=max(a.x-p.y,0.);let up=exp(-dp/170.);
  // 上の塞がり具合: 真上へ2点。丸みの下側と谷が沈み、暗い所でも形が出る
  let u1=cdm(p+vec3f(0,1.,0)*(16.+t*.012),l+.6,a,b);let u2=cdm(p+vec3f(0,1.,0)*(52.+t*.05),max(l+1.4,4.7),a,b);let cr=exp(-sat(-u1/22.)*1.35-sat(-u2/60.)*1.15);
  // 2層に分ける: 手前の雲は、太陽へ開いた縁だけ光る影。奥の雲は中まで光る。境は120〜900m
  let nr=U.am.w*(1-smoothstep(120.,900.,t));
  var L_=E*ma*(exp(-od)*ph1*mix(.30,.34,nr)+exp(-od*.28)*ph2*.135*(1-.72*nr)+exp(-od*.07)*ph3*mix(mix(.026,.050,smoothstep(150.,900.,t)),.006,nr))*(1-.45*exp(-rh*3.2)*(1-sat(mu)));
  L_+=mix(U.ab.rgb,U.am.rgb,up)*(.16+.84*cr)*(.55+.45*up)*(1-.52*nr);
  // 雲の下と谷底へ回り込む、照らされた雲からの返し
  L_+=E*(1-ma)*cr*(.006*up+.030*exp(-max(b.w-p.y,0.)/150.));
  // 嵐の中: 雲の頂が近いほど、上から夕日が差し込む
  L_+=E*U.z.w*exp(-dp/330.)*cr*cr*.34;
  for(var k=0;k<4;k++){let q=U.fl[k*2];let c=U.fl[k*2+1];if(c.w<=0.){continue;}let v=q.xyz-p;let r=length(v);var a9=exp(-r/q.w)/(1.+r*r*c.w);if(a9*max(c.r,c.b)>.012&&t<1500.){a9*=mix(1.,.12,sat(-cdm(p+v/max(r,1.)*min(r*.5,40.),max(l+1.2,4.7),a,b)/30.));}L_+=c.rgb*a9*(.35+.65*cr);}
  // しわの陰: 近くの雲は細かい凹みを沈める。中にいる間は房の明暗にする
  L_*=mix(1.,mix(.40,1.24,smoothstep(.28,.66,fz)),(1-smoothstep(450.,800.,t))*(1-.62*U.z.x*smoothstep(70.,230.,t)));
  // 空洞の壁: 光の来る側へ開いた面が明るく、奥まった面が沈む
  if(e>.02){let hl=sat(.5+(hq-cv3(p+normalize(S+vec3f(0.,.8,0.))*26.,${n1(HOLE)},max(l-1.6,0.)))*3.2);L_*=mix(1.,.34+1.40*hl,e);L_+=e*E*.030*up*hl*hl;}
  let al=1-exp(-sg*dt);let w=T*al;A+=w*L_;dm+=w*t;dw+=w;T*=1-al;t+=dt;}
 var o:O;let D=select(min(ts,44000.),dm/max(dw,1e-5),dw>.002);if(dw>.0005){let hz=hazeT(D);A=A*hz+hazeC(rd,U.z)*(1-hz)*(1-T);}
 // 遠くは細かい所を読まないので、残った透け具合は地平へ溶かす
 o.c=vec4f(A,T);o.d=vec2f(D,ts);return o;}`;
const RESOLVE=C=>HEAD(C)+VS_FULL+/*wgsl*/`
@group(1)@binding(5)var tR:texture_2d<f32>;@group(1)@binding(6)var tDm:texture_2d<f32>;@group(1)@binding(7)var tH:texture_2d<f32>;@group(1)@binding(8)var tD:texture_depth_2d;
struct O{@location(0)c:vec4f,@location(1)d:vec2f};
fn tm(c:vec4f)->vec4f{return vec4f(c.rgb/(1+max(c.r,max(c.g,c.b))),c.a);}fn it(c:vec4f)->vec4f{return vec4f(c.rgb/max(1-max(c.r,max(c.g,c.b)),.004),c.a);}
@fragment fn fs(i:FO)->O{let ip=vec2i(i.p.xy);let M=vec2i(textureDimensions(tR))-1;let fr=u32(F.cs.w);let own=((ip.x+ip.y+i32(fr))&1)==0;
 // このコマで計算した画素はそのまま。飛ばした画素は、奥行きの近い上下左右4つから埋める
 var c0=vec4f(0);var dd=vec2f(0);
 if(own){let q=min(vec2i(ip.x>>1,ip.y),M);c0=tm(textureLoad(tR,q,0));dd=textureLoad(tDm,q,0).xy;}
 else{let px=min(ip*2+OF2[(fr>>1u)&3u],vec2i(F.res.xy)-1);let dz=textureLoad(tD,px,0);var ts=60000.;if(dz>0.){ts=length(relPos((vec2f(px)+.5)*F.res.zw,dz));}
  var w=0.;var D0=0.;for(var k=0;k<4;k++){let o=array<vec2i,4>(vec2i(-1,0),vec2i(1,0),vec2i(0,-1),vec2i(0,1))[k];let g=ip+o;let q=clamp(vec2i(g.x>>1,g.y),vec2i(0),M);let e=textureLoad(tDm,q,0).xy;let k2=exp(-abs(log(e.y/ts))*10.)+1e-4;c0+=tm(textureLoad(tR,q,0))*k2;D0+=e.x*k2;w+=k2;}c0/=w;dd=vec2f(D0/w,ts);}
 var m1=vec4f(0);var m2=vec4f(0);var n=0.;var ws=vec4f(0);var wn=1e-4;for(var y=-1;y<=1;y++){for(var x=-2;x<=2;x++){let g=ip+vec2i(x,y);if(((g.x+g.y+i32(fr))&1)!=0){continue;}let q=clamp(vec2i(g.x>>1,g.y),vec2i(0),M);let c=tm(textureLoad(tR,q,0));let kd=exp(-abs(log(textureLoad(tDm,q,0).y/dd.y))*10.);let k3=kd*exp(-f32(x*x+y*y)*.22);ws+=c*k3;wn+=k3;/* 前のコマを許す幅は、同じ奥行きの隣だけで決める。翼の上に、奥の明るい雲が残らない */let k4=kd+1e-3;m1+=c*k4;m2+=c*c*k4;n+=k4;}}
 let av=m1/n;let sd=sqrt(max(m2/n-av*av,vec4f(0)));let p=viewRay(i.uv)*dd.x;let q=F.pvp*vec4f(p+F.cam.xyz-F.pcam.xyz,1);let u=vec2f(q.x/q.w*.5+.5,.5-q.y/q.w*.5);
 if(q.w<=0.||any(u<vec2f(0.))||any(u>vec2f(1.))||U.k.y>.5){return O(it(c0),dd);}
 var h=tm(textureSampleLevel(tH,sC,u,0.));h=clamp(h,min(av-sd*1.6,min(av,c0)),max(av+sd*1.6,max(av,c0)));let sp=length((u-i.uv)*F.res.xy);/* 速く流れる雲は前のコマが使えず粒が見えるので、同じ奥行きの隣とならす */c0=mix(c0,ws/wn,step(.01,wn)*.8*smoothstep(5.,30.,sp));return O(it(mix(h,c0,select(clamp(.06+sp*.002,.06,.20),clamp(.15+sp*.003,.15,.32),own))),dd);}`;
const COMP=C=>HEAD(C)+VS_FULL+/*wgsl*/`
@group(1)@binding(5)var tH:texture_2d<f32>;@group(1)@binding(6)var tDm:texture_2d<f32>;@group(1)@binding(7)var tD:texture_depth_2d;
struct O{@location(0)c:vec4f,@location(1)v:vec4f};
@fragment fn fs(i:FO)->O{let px=vec2i(i.p.xy);let dz=textureLoad(tD,px,0);let rd=viewRay(i.uv);var ts=60000.;if(dz>0.){ts=length(relPos(i.uv,dz));}
 let R=vec2f(textureDimensions(tH));let g=i.uv*R-.5;let b=floor(g);let f=g-b;var c=vec4f(0);var dm=0.;var w=0.;var mb=1e9;for(var k=0;k<4;k++){let o=vec2f(f32(k&1),f32(k>>1));let q=clamp(vec2i(b+o),vec2i(0),vec2i(R)-1);let e=textureLoad(tDm,q,0).xy;let bl=mix(1-f.x,f.x,o.x)*mix(1-f.y,f.y,o.y)+.02;let k2=bl*(exp(-abs(log(e.y/ts))*14.)+1e-5);c+=textureLoad(tH,q,0)*k2;dm+=e.x*k2;w+=k2;mb=min(mb,abs(log(e.y/ts)));}
 c/=w;dm/=w;
 // 手前の物の縁: 奥の空まで計算した値しかない所は、その物より奥の雲を足さない
 // ただし、少し離れた所に同じ物を計算した値があれば、それを使う(翼の縁がギザギザにならない)
 if(mb>.35&&ts<dm*.8){var c2=vec4f(0);var w2=0.;var d3=0.;for(var y=-2;y<=3;y++){for(var x=-2;x<=3;x++){let q=clamp(vec2i(b)+vec2i(x,y),vec2i(0),vec2i(R)-1);let e=textureLoad(tDm,q,0).xy;let k=exp(-abs(log(e.y/ts))*14.)*exp(-.25*dot(vec2f(f32(x),f32(y))-f,vec2f(f32(x),f32(y))-f));c2+=textureLoad(tH,q,0)*k;d3+=e.x*k;w2+=k;}}
  if(w2>.004){c=c2/w2;dm=d3/w2;}else{let k=sat(ts/dm);c=vec4f(c.rgb*k,mix(1.,c.a,k));}}
 let p=rd*min(dm,ts);let a=F.vpn*vec4f(p,1);let q=F.pvp*vec4f(p+F.cam.xyz-F.pcam.xyz,1);let v=(a.xy/a.w-q.xy/q.w)*vec2f(.5,-.5);
 return O(vec4f(c.rgb,c.a),vec4f(v,0,smoothstep(.35,.75,1-c.a)));}`;
export class CloudDraw{
 constructor(R){this.R=R;this.C=R.F.course;this.u=new Float32Array(48);this.fl=[];this.z=[0,0,0,0];this.near=1;this.am=[.30,.44,.92];this.ab=[.075,.115,.27];this.inC=0}
 init(){const g=this.R.g,d=g.d,V=volume(),M=this.M=maps(this.C);
  // 粒の素(縮小した段つき)
  const t=this.t3=d.createTexture({size:[N,N,N],format:'rgba8unorm',dimension:'3d',mipLevelCount:5,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});let a=V,n=N;for(let l=0;l<5;l++){d.queue.writeTexture({texture:t,mipLevel:l},a,{bytesPerRow:n*4,rowsPerImage:n},[n,n,n]);const m=n>>1,b=new Uint8Array(m*m*m*4);for(let z=0;z<m;z++)for(let y=0;y<m;y++)for(let x=0;x<m;x++)for(let c=0;c<4;c++){let s=0;for(let k=0;k<8;k++)s+=a[(((z*2+(k>>2))*n+y*2+(k>>1&1))*n+x*2+(k&1))*4+c];b[((z*m+y)*m+x)*4+c]=s/8}a=b;n=m}
  /* 16bitで足りる(高さの誤差は最大1m)。32bitは読み出しが遅い */const mk=(w,h,A)=>{const t=g.tex(w,h,'rgba16float',{noRT:true});d.queue.writeTexture({texture:t},Uint16Array.from(A,half),{bytesPerRow:w*8,rowsPerImage:h},[w,h]);return t};
  this.tA=mk(M.w,M.h,M.A);this.tB=mk(M.w,M.h,M.B);this.tG=mk(M.cw,M.ch,M.G);
  // 物の側(機体・艦)が読む地図: 雲の頂, 影の高さ, 広い範囲の頂
  const n2=M.w*M.h,E=new Float32Array(n2*4);for(let i=0;i<n2;i++){E[i*4]=M.A[i*4];E[i*4+1]=M.B[i*4+3];E[i*4+2]=M.A[i*4+3]}this.tE=mk(M.w,M.h,E);this.bU=g.buf(this.u.byteLength,'uniform')}
 pipes(l0){const g=this.R.g,R=this.R,h=t=>({color:{srcFactor:'one',dstFactor:t},alpha:{srcFactor:'zero',dstFactor:'one'}});
  this.l1=g.lay('u 3 t t t d');this.l2=g.lay('u 3 t t t t uf t d');this.l3=g.lay('u 3 t t t t uf d');const HDR='rgba16float';
  this.p1=g.rend({label:'雲',code:MARCH(this.C),layouts:[l0,this.l1],targets:[HDR,'rg16float']});this.p2=g.rend({label:'雲の混ぜ',code:RESOLVE(this.C),layouts:[l0,this.l2],targets:[HDR,'rg16float']});
  this.p3=g.rend({label:'雲の合成',code:COMP(this.C),layouts:[l0,this.l3],targets:[{format:HDR,blend:h('src-alpha')},{format:'rg16float',blend:{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'zero'}}}]});
  R.tMap=this.tE;const cube=t=>t.createView({dimension:'cube'}),fg=s=>g.bind(R.l0,R.uF,g.lin,g.cl,g.cmp,R.tNoise,R.tVol,R.tMap,cube(R.sky),cube(R.spec),cube(R.irr),s.createView({dimension:'2d-array'}),R.uL);R.g0=fg(R.shT);R.g0s=fg(R.shD)}
 resize(){const g=this.R.g,R=this.R,w=Math.ceil(R.rw/2),h=Math.ceil(R.rh/2);for(const t of this.rt||[])t.destroy();const T=(f,x=w)=>g.tex(x,h,f),w2=Math.ceil(w/2);this.c=T('rgba16float',w2);this.d=T('rg16float',w2);this.d2=T('rg16float');this.h=[T('rgba16float'),T('rgba16float')];this.rt=[this.c,this.d,this.d2,...this.h];
  const b=[this.bU,this.t3,this.tA,this.tB,this.tG];this.b1=g.bind(this.l1,...b,R.dp);this.b2=[0,1].map(i=>g.bind(this.l2,...b,this.c,this.d,this.h[1-i],R.dp));this.b3=[0,1].map(i=>g.bind(this.l3,...b,this.h[i],this.d2,R.dp));this.cut=1}
 begin(e,S){const u=this.u;u.set(this.z,0);u.set([...this.am,this.near],4);u.set([...this.ab,0],8);for(let i=0;i<4;i++){const f=this.fl[i];if(f&&f.k>0){u.set([...f.p,f.r],12+i*8);u.set([f.c[0]*f.k,f.c[1]*f.k,f.c[2]*f.k,f.f||2e-5],16+i*8)}else u.fill(0,12+i*8,20+i*8)}
  u[44]=2*Math.tan(S.cam.fov/2)/this.R.rh*1.6;u[45]=S.cut||this.cut?1:0;u[46]=this.inC;this.cut=0;this.R.g.d.queue.writeBuffer(this.bU,0,u)}
 after(e,ca){const R=this.R,i=R.fr&1,full=(p,b,t)=>{const r=e.beginRenderPass({colorAttachments:t});r.setPipeline(p);r.setBindGroup(0,R.g0);r.setBindGroup(1,b);r.draw(3);r.end()};
  full(this.p1,this.b1,[ca(this.c),ca(this.d)]);full(this.p2,this.b2[i],[ca(this.h[i]),ca(this.d2)]);full(this.p3,this.b3[i],[ca(R.hdr,null),ca(R.gV,null)])}}
