// 火竜の絵。まっすぐに伸ばした形(x=右 y=上 z=頭からの距離)で胴・鱗・腹板・背のとげを作り、GPUで30個の節に沿って曲げる
// 頭と下あごは tex/drake_head.bin(dev_火竜の頭を焼く.mjs で彫った物)。翼は指の骨と膜。鱗・翼・尾・あごは、それぞれ体の動きから遅れてついてくる
import{COMMON,GB}from'../../wgsl_common.js';import{LIB}from'./lib.js';import{add,sub,mul,mad,dot,cross,norm,len,lerp,sat,smooth,clamp,damp,mix3,dist}from'../../math.js';import{N,SEG,RAD,TH,WING}from'./drake.js';import{RL}from'./land.js';
const NF=4*N+64,HB=N*4,WB=HB+16; // 置き場: 節4本ずつ / 頭と値16本 / 翼
const LEN=(N-1)*SEG,rad=s=>RAD*TH(Math.min(1,Math.max(0,s/LEN)));
const HEAD=COMMON.replace('const PI=3.14159265;',m=>m+LIB)+GB+/*wgsl*/`
@group(1)@binding(0)var<storage,read> D:array<vec4f>;
struct VI{@location(0)p:vec3f,@location(1)n:vec4f,@location(2)m:vec4f};
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)lp:vec3f,@location(3)m:vec4f,@location(4)c:vec4f,@location(5)q:vec4f,@location(6)ln:vec4f};
struct FR{p:vec3f,f:vec3f,u:vec3f,q:vec3f,h:f32};
// 節の間をなめらかにつなぐ
fn cr(a:vec3f,b:vec3f,c:vec3f,d:vec3f,t:f32)->vec3f{return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
fn dcr(a:vec3f,b:vec3f,c:vec3f,d:vec3f,t:f32)->vec3f{return .5*(c-a)+t*(2*a-5*b+4*c-d)+1.5*t*t*(3*(b-c)+d-a);}
fn nd(i:i32,k:i32)->vec4f{return D[clamp(i,0,${N-1})*4+k];}
fn spine(s:f32)->FR{let x=clamp(s/${SEG.toFixed(2)},-.9,${N+3}.);let i=min(i32(floor(max(x,0.))),${N-1});let t=x-f32(i);let e=clamp(t,0.,1.);var r:FR;let a=nd(i-1,0).xyz;let b=nd(i,0).xyz;let c=nd(i+1,0).xyz;let d=nd(i+2,0).xyz;let g=dcr(a,b,c,d,e);let last=i>=${N-1};var fw=normalize(-g);if(last||dot(g,g)<1e-6){fw=nd(i,1).xyz;}
 r.p=cr(a,b,c,d,e)-fw*((t-e)*${SEG.toFixed(2)});if(last){r.p=b-fw*t*${SEG.toFixed(2)};}r.q=cr(nd(i-1,3).xyz,nd(i,3).xyz,nd(i+1,3).xyz,nd(i+2,3).xyz,e)-fw*((t-e)*${SEG.toFixed(2)});r.f=fw;let u=mix(nd(i,2).xyz,nd(i+1,2).xyz,e);r.u=normalize(u-fw*dot(u,fw));r.h=mix(nd(i,0).w,nd(i+1,0).w,e);return r;}
fn fin(w:vec3f,q:vec3f)->VO{var o:VO;let r=w-F.cam.xyz;o.w=w;o.p=F.vp*vec4f(r,1);o.c=F.vpn*vec4f(r,1);o.q=F.pvp*vec4f(q-F.pcam.xyz,1);return o;}
struct WP{w:vec3f,q:vec3f,n:vec3f,h:f32};
// 胴: まっすぐな形を曲げる。鱗は後ろの縁が持ち上がり、波が首から尾へ走る
fn body(v:VI)->WP{let S=spine(v.p.z);let r=normalize(cross(S.f,S.u));let ra=normalize(vec3f(v.p.xy,1e-4)).xy;let H=D[${HB+8}];let wv=sin(v.p.z*.115-F.cam.w*3.1)*.5+.5;let ro=H.x*exp(-pow((v.p.z-H.y)/26.,2.));let li=v.m.y*(.16*wv+.9*S.h+1.5*ro)*(.6+.5*v.m.z);let xy=v.p.xy+ra*li;let br=1.+.035*sin(F.cam.w*2.1-v.p.z*.05)*smoothstep(20.,60.,v.p.z);
 var o:WP;let l=r*xy.x*br+S.u*xy.y*br;o.w=S.p+l;o.q=S.q+l;o.n=normalize(r*v.n.x+S.u*v.n.y-S.f*(v.n.z+v.m.y*.35*(S.h+ro)));o.h=S.h;return o;}
fn hd(v:VI)->WP{let P=D[${HB}];let R=D[${HB+1}].xyz;let U=D[${HB+2}].xyz;let Fw=D[${HB+3}].xyz;var p=v.p;var n=v.n.xyz;var pq=p;if(v.m.w>.5){let a=D[${HB+7}].x;let a0=D[${HB+7}].y;let o=vec3f(0,-1.1,.8);let e=p-o;p=o+vec3f(e.x,e.y*cos(a)-e.z*sin(a),e.z*cos(a)+e.y*sin(a));pq=o+vec3f(e.x,e.y*cos(a0)-e.z*sin(a0),e.z*cos(a0)+e.y*sin(a0));n=vec3f(n.x,n.y*cos(a)-n.z*sin(a),n.z*cos(a)+n.y*sin(a));}
 var o:WP;o.w=P.xyz+R*p.x+U*p.y+Fw*p.z;o.q=D[${HB+4}].xyz+D[${HB+5}].xyz*pq.x+D[${HB+6}].xyz*pq.y+normalize(cross(D[${HB+6}].xyz,D[${HB+5}].xyz))*pq.z;o.n=normalize(R*n.x+U*n.y+Fw*n.z);o.h=P.w;return o;}
// 翼: 骨の線は [根元, 中ほど, 先] の3点。膜は隣り合う線の間を張り、縁がえぐれ、羽ばたきと逆へふくらむ
fn ch(b:u32,j:u32,t:f32)->vec3f{let k=b+j*3u;let a=D[k].xyz;let m=D[k+1u].xyz;let c=D[k+2u].xyz;let q=m*2.-(a+c)*.5;let s=1-t;return a*s*s+q*2*s*t+c*t*t;}
fn wp(b:u32,v:vec3f)->vec3f{let j=u32(floor(v.x));let u=v.x-f32(j);let t=v.y*(1.-.24*sin(PI*u)*v.y*v.y);let a=ch(b,j,t);let c=ch(b,j+1u,t);let n=normalize(cross(ch(b,j,1.)-ch(b,j,0.)+1e-4,ch(b,j+1u,1.)-ch(b,j,0.)));let g=D[b+18u];let sg=sin(PI*u)*sin(PI*min(1.,t*.92))*length(c-a)*.17;return mix(a,c,u)+n*(sg*(g.x+.35*sin(F.cam.w*9.+v.x*3.+t*5.)*g.y))*g.z;}
fn wing(v:VI)->WP{let sd=u32(v.m.w*255.+.5);let b=${WB}u+sd*20u;var o:WP;o.h=D[b+18u].w;if(v.m.x>.42){o.w=wp(b,v.p);let e=.03;let j=floor(v.p.x);let du=wp(b,vec3f(clamp(v.p.x+e,j,j+.999),v.p.yz))-wp(b,vec3f(clamp(v.p.x-e,j,j+.999),v.p.yz));let dv=wp(b,v.p+vec3f(0,.02,0))-wp(b,v.p-vec3f(0,.02,0));o.n=normalize(cross(du,dv)+vec3f(0,1e-5,0));o.q=o.w;}
 else{// 骨の管
  let j=u32(v.p.x);let t=v.p.y;var c=ch(b,min(j,5u),t);var d=ch(b,min(j,5u),min(1.,t+.03))-ch(b,min(j,5u),max(0.,t-.03));if(j>5u){let S=D[b+19u].xyz;let E=D[b+12u].xyz;let W=D[b].xyz;if(t<.5){c=mix(S,E,t*2.);d=E-S;}else{c=mix(E,W,t*2.-1.);d=W-E;}}d=normalize(d+vec3f(1e-5));let x=normalize(cross(d,vec3f(.13,1,.21)));let y=cross(d,x);let n=x*v.n.x+y*v.n.y;o.w=c+n*v.p.z;o.n=n;o.q=o.w;}
 let dl=D[${HB+9}].xyz;o.q=o.w-dl;return o;}
`;
const FS=/*wgsl*/`
fn nz(p:vec2f,l:f32)->vec4f{return textureSampleLevel(tNoise,sR,p,l);}
@fragment fn fs(i:VO,@builtin(front_facing)ff:bool)->GO{let rp=i.w-F.cam.xyz;let dd=length(rp);let v=-rp/dd;let ty=i32(round(i.m.x*8.5));let px=dpdx(i.w);let py=dpdy(i.w);var g=normalize(cross(px,py));g=select(g,-g,dot(g,v)<0.);var n=normalize(i.n);if(dot(n,g)<0.&&ty>7){n=-n;}else if(dot(n,v)<-.25){n=-n;}
 let fw=max(length(dpdx(i.lp)),length(dpdy(i.lp)));let hv=i.m.w;let T=F.cam.w;let lp=i.lp;let fl=D[${HB+7}].z;let rd=i.m.z;let cav=i.m.y;
 let tri=pow(abs(i.ln.xyz),vec3f(4.));let w3=tri/(tri.x+tri.y+tri.z+1e-4);let k1=.19;let l1=max(0.,log2(fw*k1*512.)-.4);let q1=nz(lp.zy*k1,l1)*w3.x+nz(lp.xz*k1+.3,l1)*w3.y+nz(lp.xy*k1+.6,l1)*w3.z;let k2=.83;let l2=max(0.,log2(fw*k2*512.)-.4);let q2=nz(lp.zy*k2,l2)*w3.x+nz(lp.xz*k2+.3,l2)*w3.y+nz(lp.xy*k2+.6,l2)*w3.z;
 var al=vec3f(.03);var r=.5;var tr=0.;var em=0.;var ao=mix(.25,1.,sat(i.ln.w));var id=.92;let pul=.5+.5*sin(lp.z*.11-T*2.6+q1.r*2.);
 let ho=hv*(.80+.35*(q1.r-.5)); // 焼けた度合い。首から尾へ走る
 if(ty==0){al=vec3f(.030,.022,.022)*(.5+q2.g);r=.62;let ck=1-smoothstep(.02,.16,abs(q1.g-.5));tr=(.26+.16*pul)*(.45+.75*ck)*smoothstep(-.9,.4,-i.ln.y+.5);tr=max(tr,ho*(.84+.1*ck));ao*=.55;}
 else if(ty==1||ty==2){ // 鱗と腹板: 黒曜石のような黒。根元は煤け、縁は擦れて灰色
  let ed=1-cav;let sh=mix(vec3f(.020,.021,.026),vec3f(.058,.060,.070),rd);al=sh*(.55+.9*q1.b);al=mix(al,vec3f(.135,.128,.125),smoothstep(.72,.98,cav)*(.35+.65*q2.r)*.75);if(ty==2){al=mix(vec3f(.075,.052,.042),vec3f(.13,.088,.064),rd)*(.6+.8*q1.g);}
  r=mix(.30,.62,q2.g)+.12*smoothstep(.7,1.,cav);n=normalize(n+(vec3f(q2.r,q2.g,q2.b)-.5)*.42+(vec3f(q1.g,q1.b,q1.r)-.5)*.3);let ck=1-smoothstep(.015,.075,abs(q1.r-.5));tr=ho*(mix(.60,.23,smoothstep(.04,.62,cav))+.10*(rd-.5)+.14*ck*step(.45,rd)+.10*(q1.g-.5));tr=max(tr,ck*.20*pul*(1-hv)*step(.62,rd));}
 else if(ty==3){let t=cav;al=mix(vec3f(.030,.028,.030),vec3f(.17,.145,.120),q1.g*.5+.35*q2.g)*(1-.6*t);r=.38+.2*q2.r;n=normalize(n+(vec3f(q2.r,q2.g,q2.b)-.5)*.35);let rg=smoothstep(.30,.62,q1.g*.6+q2.r*.4);tr=ho*(.12+.44*(1-rg))*(1-.7*t);al*=mix(.7,1.25,rg);}
 else if(ty==4){let g_=sat(cav);al=mix(vec3f(.026,.026,.031),vec3f(.075,.074,.082),rd)*(.6+.8*q1.b);al=mix(al,vec3f(.014,.010,.010),g_*.85);r=.36+.25*q2.g;n=normalize(n+(vec3f(q2.r,q2.g,q2.b)-.5)*.38);tr=max(g_*(.20+.15*pul)*step(.45,q1.g+.25*rd),ho*mix(.26+.20*q1.g,.80,g_));}
 else if(ty==5){al=mix(vec3f(.52,.44,.32),vec3f(.16,.10,.07),sat(cav*1.1-.1+.4*(q2.g-.5)));r=.28;tr=0.;id=0.;}
 else if(ty==6){let ch_=D[${HB+7}].w;al=vec3f(.12,.030,.022)*(.5+.9*q1.g);r=.26;let dp=smoothstep(14.,0.,lp.z);tr=max(.30+.32*dp,ch_*(.62+.38*dp))*(.7+.5*q1.r);ao=max(ao,.5);}
 else if(ty==7){let e=lp-vec3f(3.5*sign(lp.x),2.5,6.4);let u=vec2f(e.z,e.y);let sl=1-smoothstep(.10,.24,abs(u.x)/(1.02-min(1.,abs(u.y)/1.15)*.75));al=mix(vec3f(1.,.62,.12),vec3f(.02),sl);em=(1-sl)*(3.2+2.*exp(-length(u)*1.6));r=.08;id=0.;}
 else{ // 翼の膜。破れた縁・枝分かれした筋。日が透ける
  let u=fract(lp.x);let e=nz(vec2f(lp.x*1.7,lp.y*2.3),0.);if(lp.y>.80&&e.r*.55+e.g*.45>1.60-lp.y*1.08){discard;}let hole=nz(vec2f(lp.x*3.1+4.,lp.y*3.7),0.);if(hole.g>.80&&lp.y>.35){discard;}
  let br=abs(fract((u-.5)*4.*(1.15-.25*lp.y)+(q1.r-.5)*.0+(e.b-.5)*1.4)-.5);let vn=1-smoothstep(.0,.09,br);let fr=1-smoothstep(.0,.06,min(u,1-u));al=mix(vec3f(.115,.026,.020),vec3f(.045,.014,.014),e.r)*(.6+.7*nz(vec2f(lp.x*6.,lp.y*9.),0.).g);al=mix(al,vec3f(.022,.014,.015),max(vn*.7,fr));r=.52;tr=.72*(1-.8*max(vn*.7,fr));id=.2;n=normalize(n+(vec3f(e.g,e.b,e.r)-.5)*.35);if(hv>.03){id=.92;let eg=smoothstep(.86,1.,lp.y+.14*(e.r-.5));tr=ho*mix(.16+.20*e.g*e.g,.70,max(vn*(1-.45*lp.y),eg*.8))*(1-.55*fr);al*=.6;}ao=1.;}
 // 被弾: 面を白く塗らず、鱗の隙間から光が漏れる。撃ち続けても形が消えない
 if(fl>.01&&ty<7){var fp=.08;if(ty==1||ty==2){fp=mix(.40,.06,smoothstep(.04,.55,cav));}else if(ty==0){fp=.46;}else if(ty==4){fp=mix(.10,.44,sat(cav*1.3));}al=mix(al,al*1.7+vec3f(.05,.032,.02),fl*.7);tr=max(tr,fl*fp);}
 return pack(al,ao,n,clamp(r,.05,1.),0.,em,sat(tr),id,vel(i.c,i.q));}`;
const vsm=(nm,fnn,hv)=>/*wgsl*/`@vertex fn ${nm}(v:VI)->VO{let P=${fnn}(v);var o=fin(P.w,P.q);o.n=P.n;o.lp=v.p;o.m=vec4f(v.m.xyz,${hv});o.ln=v.n;return o;}
`;
const CODE=HEAD+vsm('vb','body','P.h')+vsm('vh','hd','P.h')+vsm('vw','wing','P.h').replace('o.lp=v.p;','o.lp=select(vec3f(v.n.x*1.6+v.p.x*7.,v.p.y*58.,v.n.y*1.6),v.p,v.m.x>.42);')+FS;
const SH=HEAD+/*wgsl*/`@group(1)@binding(1)var<uniform> K:vec4u;
fn sh(w:vec3f)->vec4f{return F.cas[K.x]*vec4f(w-F.cam.xyz,1);}
@vertex fn sb(v:VI)->@builtin(position)vec4f{return sh(body(v).w);}
@vertex fn sh_(v:VI)->@builtin(position)vec4f{return sh(hd(v).w);}
@vertex fn sw(v:VI)->@builtin(position)vec4f{return sh(wing(v).w);}
@fragment fn fs(){}`;
// 形を積む箱。頂点20byte
class Mesh{constructor(){this.f=[];this.b=[];this.i=[];this.n=0}
 v(p,n,ao,t,cav,rd,w=0){this.f.push(...p);const c=x=>Math.max(-127,Math.min(127,Math.round(x*127)))&255,u=x=>Math.max(0,Math.min(255,Math.round(x*255)));this.b.push(c(n[0]),c(n[1]),c(n[2]),c(ao),t*30,u(cav),u(rd),w);return this.n++}
 out(){const B=new ArrayBuffer(this.n*20),F=new Float32Array(B),U=new Uint8Array(B);for(let k=0;k<this.n;k++){F[k*5]=this.f[k*3];F[k*5+1]=this.f[k*3+1];F[k*5+2]=this.f[k*3+2];for(let j=0;j<8;j++)U[k*20+12+j]=this.b[k*8+j]}return{v:new Uint8Array(B),i:new Uint32Array(this.i)}}}
let sd=7;const rnd=()=>{sd=Math.imul(sd^sd>>>15,2246822519)+0x6d2b79f5|0;return((sd^sd>>>13)>>>0)/4294967296};
// 断面: 首は縦長、胸は横に広く、腹は平ら。a=0が真上
const sec=(s,a)=>{const r=rad(s),u=s/LEN,w=1+.10*Math.exp(-(((u-.27)/.12)**2)),h=1+.12*Math.exp(-(((u-.08)/.08)**2)),x=Math.sin(a),y=Math.cos(a);return[x*r*w,(y<-.35?-.35+(y+.35)*.62:y)*r*h]};
const nrm=(s,a)=>{const A=sec(s,a-.03),B=sec(s,a+.03),t=[B[0]-A[0],B[1]-A[1]],l=Math.hypot(...t)||1;let n=[t[1]/l,-t[0]/l];const c=sec(s,a);if(n[0]*c[0]+n[1]*c[1]<0)n=[-n[0],-n[1]];return n};
function bodyMesh(){const M=new Mesh(),q=[];
 // 芯。鱗の隙間から見える、熱を持った肌
 {const R=150,A=26,b=M.n;for(let i=0;i<=R;i++){const s=i/R*(LEN+7);for(let k=0;k<=A;k++){const a=k/A*6.28319,p=sec(s,a),n=nrm(s,a);M.v([p[0]*.955,p[1]*.955,s],[n[0],n[1],0],.6,0,0,0)}}for(let i=0;i<R;i++)for(let k=0;k<A;k++){const o=b+i*(A+1)+k;M.i.push(o,o+1,o+A+1,o+1,o+A+2,o+A+1)}}
 // 鱗1枚: 盾の形。中央に稜、後ろがとがり、縁に厚み
 const scale=(s,a,w,L,h,rd,t=1)=>{const U=4,V=5,b=M.n,r=rad(s);const P=(u,v,k)=>{const wd=(v<.45?.72+.28*Math.sin(v/.45*1.5708):Math.sqrt(Math.max(0,1-((v-.45)/.55)**2.2)))*w,aa=a+u*wd/Math.max(r,.6),ss=s-L*.30+v*L,c=sec(ss,aa),n=nrm(ss,aa),y=h*(.12+.88*v)*(1-.5*u*u)+h*.45*Math.max(0,1-Math.abs(u)*2.6)*(1-v*.3)-k;return[[c[0]+n[0]*y,c[1]+n[1]*y,ss],n]};
  const pt=[];for(let j=0;j<=V;j++)for(let i=0;i<=U;i++)pt.push(P(i/U*2-1,j/V,0));const N_=(i,j)=>{const g=(a,b)=>pt[Math.max(0,Math.min(V,b))*(U+1)+Math.max(0,Math.min(U,a))][0],x=sub(g(i+1,j),g(i-1,j)),y=sub(g(i,j+1),g(i,j-1));let n=cross(x,y);const l=len(n);n=l>1e-6?mul(n,1/l):[0,1,0];const o=pt[j*(U+1)+i][1];return n[0]*o[0]+n[1]*o[1]<0?mul(n,-1):n};
  for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const u=Math.abs(i/U*2-1),v=j/V,e=Math.max(u**3,v**3);M.v(pt[j*(U+1)+i][0],N_(i,j),.35+.65*Math.min(1,v*1.7),t,e*.999,rd,0);M.b[(M.n-1)*8+5]=Math.round(255*Math.max(0,v-.12))}
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){const o=b+j*(U+1)+i;M.i.push(o,o+U+1,o+1,o+1,o+U+1,o+U+2)}
  // 後ろの縁の厚み
  const e0=M.n;for(let i=0;i<=U;i++)for(const k of[0,1]){const[p,n]=P(i/U*2-1,1,k*h*.95);M.v(p,[n[0]*.2,n[1]*.2,.97],k?.2:.8,t,.88,rd)}for(let i=0;i<U;i++){const o=e0+i*2;M.i.push(o,o+1,o+2,o+2,o+1,o+3)}};
 for(let s=-3,k=0;s<LEN+4;k++){const r=rad(s),st=Math.max(.85,r*.36),nA=Math.max(5,Math.round(r*4.5/Math.max(1.0,r*.52)));for(let i=0;i<nA;i++){const a=((i+(k%2?.5:0)+.02)/nA-.5)*4.55;if(Math.abs(a)>2.30)continue;const top=Math.exp(-((a/.8)**2)),z=.82+.3*rnd();scale(s+st*.2*(rnd()-.5),a,(4.55*r/nA)*.60*z,st*2.15*z*(1+.18*top),(.20+.085*r)*(.7+.6*rnd())*(1+.35*top),rnd())}s+=st}
 // 腹の横板
 for(let s=2;s<LEN;){const r=rad(s),L=Math.max(1.4,r*.5),b=M.n,rd=rnd();for(const[v,h,c]of[[0,.02,.0],[.25,.22,.2],[.85,.42,.7],[1,.38,1],[1.0,.0,1]])for(let i=0;i<=8;i++){const a=3.14159+(i/8-.5)*1.72,ss=s+v*L*1.12,p=sec(ss,a),n=nrm(ss,a),y=h*(1-.5*Math.abs(i/8*2-1)**3);M.v([p[0]+n[0]*y,p[1]+n[1]*y,ss],h===0?[0,0,1]:norm([n[0],n[1],v>.8?.4:-.18]),.3+.6*v*(h>0),2,0,rd);M.b[(M.n-1)*8+5]=Math.round(c*70)}for(let j=0;j<4;j++)for(let i=0;i<8;i++){const o=b+j*9+i;M.i.push(o,o+9,o+1,o+1,o+9,o+10)}s+=L}
 // 背のとげ: 平たい刃。胸で最も高く、間隔も大小も不ぞろい
 const blade=(s,a,H,L,W,lean)=>{const c=sec(s,a),n=nrm(s,a),b=M.n,V=7,sdv=[-n[1],n[0]];for(let j=0;j<=V;j++){const t=j/V,y=H*t-.5,z=s+lean*t*t*H,l=L*(1-t)**.8*(1+.25*Math.sin(t*3)),w=W*(1-t)**.9+.02;const Q=[[0,-l],[w,-l*.25],[w*.8,l*.5],[0,l],[-w*.8,l*.5],[-w,-l*.25]],NN=[[0,-1],[.92,-.35],[.85,.5],[0,1],[-.85,.5],[-.92,-.35]];Q.forEach(([x,d],i)=>M.v([c[0]+n[0]*y+sdv[0]*x,c[1]+n[1]*y+sdv[1]*x,z+d],norm([sdv[0]*NN[i][0],sdv[1]*NN[i][0],NN[i][1]]),.4+.6*t,3,0,rnd()));for(let i=0;i<6;i++)M.b[(M.n-6+i)*8+5]=0}for(let j=0;j<V;j++)for(let i=0;i<6;i++){const o=b+j*6+i,p=b+j*6+(i+1)%6;M.i.push(o,o+6,p,p,o+6,p+6)}};
 for(let s=7,k=0;s<LEN+3;k++){const r=rad(s),z=[1,.62,.86,.5][k%4],H=(1.6+r*.86)*z;blade(s,0,H,Math.max(.6,r*.27)*(.7+.4*z),.10+.05*r,.62);if(r>2.4&&k%2)for(const e of[-1,1])blade(s+.8,e*.50,H*.55,r*.17,.08+.04*r,.8);s+=Math.max(1.9,r*.62)}
 for(const e of[-1,1])for(let k=0;k<9;k++){const s=6+k*2.7;blade(s,e*(1.15+.18*(k%2)),(3.6-.25*k)*(k%2?.7:1),.62,.26,.95)} // 首のわきの逆立ったとげ
 // 尾の先: 横へ広い刃
 {const s0=LEN-4,b=M.n,V=12;for(const f of[1,-1])for(let j=0;j<=V;j++){const t=j/V,hw=t<.30?.5+7.4*(t/.30)**.85:7.9*(1-(t-.30)/.70)**1.25+.05;for(let i=0;i<=6;i++){const u=i/6*2-1;M.v([u*Math.max(.05,hw),f*(.55*(1-t)+.04)*(1-u*u)+.35*Math.sin(u*5+t*3)*.3,s0+t*20-Math.abs(u)**1.5*5.2*(t<.30?t/.30:1)*(1-t)*-1.6],norm([u*.3,f,0]),.9,3,.0,.4+.3*rnd())}}for(let f=0;f<2;f++)for(let j=0;j<V;j++)for(let i=0;i<6;i++){const o=b+f*(V+1)*7+j*7+i;M.i.push(o,o+7,o+1,o+1,o+7,o+8)}}
 return M.out()}
// 翼: 膜(2枚の指の間ごと)と骨。p=(指の番号+横の割合, 指に沿う割合, 骨の太さ)
function wingMesh(){const M=new Mesh();for(const sd of[0,1]){for(let j=0;j<5;j++){const b=M.n,U=10,V=16;for(let i=0;i<=U;i++)for(let k=0;k<=V;k++)M.v([j+Math.min(.999,i/U),k/V,0],[0,1,0],1,8,0,0,sd);for(let i=0;i<U;i++)for(let k=0;k<V;k++){const o=b+i*(V+1)+k;M.i.push(o,o+1,o+V+1,o+1,o+V+2,o+V+1)}}
  for(let j=0;j<7;j++){if(j===5)continue;const b=M.n,V=j<5?18:6,r0=j===6?2.3:j===0?1.25:.95,r1=j===6?1.7:.10;for(let k=0;k<=V;k++)for(let i=0;i<8;i++){const t=k/V,a=i/8*6.28319,kn=j<5?.55*Math.exp(-(((t-.5)/.045)**2))+.4*Math.exp(-((t/.05)**2)):0;M.v([j,Math.min(1,t*(j<5?1.04:1)),lerp(r0,r1,t**.8)*(1+kn)],[Math.cos(a),Math.sin(a),0],.9,3,.15,.3,sd)}for(let k=0;k<V;k++)for(let i=0;i<8;i++){const o=b+k*8+i,p=b+k*8+(i+1)%8;M.i.push(o,o+8,p,p,o+8,p+8)}}}
 return M.out()}
export const _t={bodyMesh,wingMesh};
export class Drake{
 constructor(L){this.L=L;this.R=L.R;this.d=new Float32Array(NF*4);this.on=false;this.ok=false;(L.ex||=[]).push(this)}
 async load(){const g=this.R.g,mk=m=>({v:g.buf(m.v.byteLength,'vertex',m.v),i:g.buf(m.i.byteLength,'index',m.i),n:m.i.length});this.mb=mk(bodyMesh());this.mw=mk(wingMesh());const b=await(await fetch('src/stages/volcano/tex/drake_head.bin')).arrayBuffer(),[a,c,d,e]=new Uint32Array(b,0,4);const H=(o,v,i)=>mk({v:new Uint8Array(b,o,v),i:new Uint32Array(b.slice(o+v,o+v+i))});this.mh=[H(16,a,c),H(16+a+c,d,e)];this.ok=true}
 pipes(l0,V6,gt){const g=this.R.g;this.bD=g.buf(this.d.byteLength,'storage');const l=g.lay('r');this.b=g.bind(l,this.bD);const B=[{arrayStride:20,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'snorm8x4'},{shaderLocation:2,offset:16,format:'unorm8x4'}]}],code=CODE.replaceAll('@group(1)@binding(0)','@group(1)@binding(0)');const o={code,layouts:[l0,l],buffers:B,targets:gt,depth:{}};this.pb=g.rend({label:'drake-b',vs:'vb',...o});this.ph=g.rend({label:'drake-h',vs:'vh',...o});this.pw=g.rend({label:'drake-w',vs:'vw',...o});
  const l2=g.lay('r u');this.bs=[0,1,2].map(i=>g.bind(l2,this.bD,g.buf(16,'uniform',new Uint32Array([i,0,0,0]))));const s={code:SH,layouts:[l0,l2],buffers:B,targets:[],depth:{write:true,cmp:'less',bias:2,slope:1.8}};this.sb=g.rend({label:'drake-sb',vs:'sb',...s});this.sh=g.rend({label:'drake-sh',vs:'sh_',...s});this.sw=g.rend({label:'drake-sw',vs:'sw',...s})}
 // 毎コマ、節・頭・翼の姿勢を送る。X=火竜 look=見る先
 pose(X,f,dt,time){this.on=!!X&&X.nd.length===N;if(!this.on){this.S=null;return}const D=this.d,S=this.S||(this.S={u:null,hp:null,j:.1,j0:.1,hf:X.f,fl:0,lg:[0,0,0,0,0,0]}),nd=X.nd,W=[0,1,0];
  // 背の向き: 頭で世界の上へゆっくり戻し、後ろの節へねじれなく渡す
  let u=S.u||W,ff=nd[0].f;u=norm(mad(u,ff,-dot(u,ff)));const tw=mad(W,ff,-dot(W,ff)),k=Math.min(1,dt*3)*Math.min(1,len(tw)*1.2);if(len(tw)>.15)u=norm(mix3(u,norm(tw),k));S.u=u;const hu=u;const dx=X.hv||0,front=1.45*dx+(X.heat>0?.3:0); // 焼けは首から尾へ1秒ほどで広がり、冷える時は尾から戻る
  this.U=[];for(let i=0;i<N;i++){const n=nd[i],f_=n.f;u=mad(u,f_,-dot(u,f_));const l=len(u);u=l>.05?mul(u,1/l):hu;const t=mad(W,f_,-dot(W,f_));if(len(t)>.3)u=norm(mix3(u,norm(t),.10));this.U.push(u);const h=X.act==='die'?.9:sat((front-i/N)*3.2)*Math.min(1,dx*2);D.set([...n.p,h,...f_,0,...u,0,...n.pp,0],i*16)}
  // 頭: 体の向きに、自機を見る動きを少し足す。首より早く向き、あごは遅れて閉じる
  const at_=norm(sub(f.p,X.p)),lk=X.act==='beam'?.85:X.act==='swim'?.42:X.act==='burn'?.15:.3;let hf=norm(mix3(X.f,at_,lk*sat(dot(X.f,at_)*.8+.75)));S.hf=norm(mix3(S.hf,hf,1-Math.exp(-dt*7)));hf=S.hf;let r=norm(cross(hf,this.U[0]));const U=cross(r,hf),p=mad(X.p,hf,3);const ja=.05+X.jaw*.62;S.j=damp(S.j,ja,14,dt);
  const o=HB*4;D.set([...p,X.act==='die'?1:Math.min(1,dx*1.6),...r,0,...U,0,...hf,0],o);D.set([...(S.pp||p),0,...(S.pr||r),0,...(S.pu||U),0],o+16);S.fl=Math.max(X.head.flash||0,S.fl-dt*6);D.set([S.j,S.j0,S.fl,Math.max(X.charge||0,X.m==='beam'||f.beam?.e===X.head?1:0,X.act==='die'?1:0)],o+28);S.ro=(X.roar_||0);D.set([S.ro,(X.rt_||0)*150,0,0],o+32);S.pp=p;S.pr=r;S.pu=U;S.j0=S.j;this.hp=p;this.hf=hf;this.hu=U;
  // 翼
  const a=nd[WING],b=this.U[WING],fr=a.f,rt=norm(cross(fr,b)),bk=mul(fr,-1),F=X.fold,ph=X.flap,v=mul(sub(a.p,a.pp),1);D.set([...v,0],o+36);
  for(const sd of[0,1]){const e=sd?-1:1,w=(WB+sd*20)*4,dir=(az,el)=>add(mul(rt,e*Math.cos(el)*Math.cos(az)),add(mul(bk,Math.cos(el)*Math.sin(az)),mul(b,Math.sin(el)))),A=1-.80*F,s=(l,k)=>Math.sin(ph-l)*k*A,R0=rad(WING*SEG);
   const sh=add(a.p,add(mul(rt,e*R0*.72),mul(b,R0*.62))),el=mad(sh,dir(lerp(-.05,1.15,F),lerp(.30,.62,F)+s(0,.60)),21),wr=mad(el,dir(lerp(-.38,-1.05,F),lerp(.12,.10,F)+s(.55,.66)),27);
   const FI=[[-.22,66,1.42],[.20,63,1.50],[.58,57,1.58],[.95,48,1.68]],set=(j,A_,M_,C_)=>{D.set([...A_,0],w+j*12);D.set([...M_,0],w+j*12+4);D.set([...C_,0],w+j*12+8)};
   FI.forEach(([az,L,cz],j)=>{const z=lerp(az,cz,F),m=mad(wr,dir(z,lerp(.05,.16+.05*j,F)+s(1.0+j*.16,.62)),L*.52);set(j,wr,m,mad(m,dir(z+.10,lerp(-.06,.0,F)+s(1.65+j*.2,.80)),L*.50))});
   const m4=mad(el,dir(lerp(1.22,1.62,F),lerp(.02,.18,F)+s(.9,.34)),19);set(4,el,m4,mad(m4,dir(lerp(1.35,1.62,F),s(1.5,.44)),18));const S5=i=>{const q=nd[Math.min(N-1,i)],z=this.U[Math.min(N-1,i)],x=norm(cross(q.f,z)),R=rad(i*SEG);return add(q.p,add(mul(x,e*R*.8),mul(z,R*.45)))};set(5,sh,S5(WING+2),S5(WING+5));
   D.set([Math.cos(ph-1.1)*(1-F*.7),.10+.25*(1-F),e,X.act==='die'?.8:sat((front-.3)*3)*Math.min(1,dx*2)],w+72);D.set([...sh,0],w+76);
   // 骨6本目(上腕と前腕)は 肩→肘。前腕は指0の根元の節で代える
   if(!sd)this.w0=wr;else this.w1=wr}
 }
 begin(){if(this.on&&this.ok)this.R.g.d.queue.writeBuffer(this.bD,0,this.d)}
 dr(p,m){p.setVertexBuffer(0,m.v);p.setIndexBuffer(m.i,'uint32');p.drawIndexed(m.n)}
 gbuf(p){if(!this.on||!this.ok)return;p.setBindGroup(1,this.b);p.setPipeline(this.pb);this.dr(p,this.mb);p.setPipeline(this.ph);for(const m of this.mh)this.dr(p,m);p.setPipeline(this.pw);this.dr(p,this.mw)}
 shadow(p,i){if(!this.on||!this.ok||i===0)return;p.setBindGroup(1,this.bs[i]);p.setPipeline(this.sb);this.dr(p,this.mb);p.setPipeline(this.sh);for(const m of this.mh)this.dr(p,m);p.setPipeline(this.sw);this.dr(p,this.mw)}
}
