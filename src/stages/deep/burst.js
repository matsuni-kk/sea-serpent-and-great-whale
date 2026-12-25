// 水の中の爆発・泡・熱水の柱。浅い所では大きな泡が膨らんで崩れ、深い所では一点へ潰れて鋭く光る
// 泡は3種類だけ: 爆発の泡 / 噴射と弾の泡 / 熱水と息継ぎの泡。煙の代わりに、細かい泡の濁りを使う
import{add,mul,mad,norm,dist,lerp,sat,clamp}from'../../math.js';
const R=Math.random,S=()=>R()*2-1,HDR='rgba16float',NB=2600,NX=24,NV=10;
const sph=()=>{let a;do a=[S(),S(),S()];while(a[0]*a[0]+a[1]*a[1]+a[2]*a[2]>1);return a};
const HEAD=`struct Bl{p:vec4f,a:vec4f,c:vec4f};
@group(1)@binding(0)var<storage,read> B:array<Bl>;
@group(1)@binding(1)var tH:texture_2d<f32>;
@group(1)@binding(2)var tD:texture_depth_2d;
struct VO{@builtin(position)p:vec4f,@location(0)q:vec2f,@location(1)r:vec3f,@location(2)@interpolate(flat)k:u32};
const QD=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(-1,1));
fn sdist(px:vec2f)->f32{let q=vec2i(px);let d=textureLoad(tD,q,0);if(d<=0.){return 1e5;}return length(relPos(px/F.res.xy,d));}
fn lit(p:vec3f)->vec3f{return sunw(p)*.055*cloudSh(p)+ambw(p)*vec3f(.16,.40,.42);} // 泡の白: 日差しと水の色
fn board(c:vec3f,R:f32,e:vec2f)->vec4f{return F.vp*vec4f(c+(F.cr.xyz*e.x+F.cu.xyz*e.y)*R,1);}
fn thru(D:f32)->vec3f{return exp(-EX()*D);}
`;
// ---- 爆発。p=(中心,半径) a=(経過, 深さ, 寿命, 種) c=(色, 大きさの倍率)
const BLAST=`
@vertex fn vs(@builtin(vertex_index)i:u32,@builtin(instance_index)k:u32)->VO{var o:VO;let b=B[k];let c=b.p.xyz-F.cam.xyz;let e=QD[i];let D=length(c);var R=b.p.w*3.4;let q=c+(F.cr.xyz*e.x+F.cu.xyz*e.y)*R;let w=dot(c,F.cf.xyz);if(D<R*1.05||w<R*.5){o.p=vec4f(e,.5,1);o.r=viewRay(vec2f(e.x*.5+.5,.5-e.y*.5));if(w<-R){o.p=vec4f(0,0,-1,1);}}else{o.p=F.vp*vec4f(q,1);o.r=q;}o.q=e;o.k=k;return o;}
fn vn(p:vec3f)->vec4f{return textureSampleLevel(tVol,sR,p,0.);}
@fragment fn fs(i:VO)->@location(0)vec4f{let b=B[i.k];let px=i.p.xy;let rd=normalize(viewRay(px/F.res.xy));let R=b.p.w;let t=b.a.x;let dp=b.a.y;let u=t/b.a.z;let sd=b.a.w;var c=b.p.xyz-F.cam.xyz;c.y+=9.*t*t*step(0.,dp)*min(1.,R*.05);
 let tb=dot(c,rd);let sD=sdist(px);let cl=rd*tb-c;let h=length(cl);let ang=cl/max(h,.01);var col=vec3f(0.);var A=0.;let D0=length(c);let T0=thru(max(D0-R,0.));let P0=b.p.xyz;
 let shallow=smoothstep(-.45,.25,dp);let deep=1-shallow;
 // ---- 泡の玉
 let grow=1-exp(-t*mix(26.,9.5,shallow));let col2=mix(1-smoothstep(.10,.34,t),1.,shallow);let rb=R*mix(.62,1.,shallow)*grow*(1+.06*sin(t*13.)*exp(-t*2.))*col2;
 if(rb>.2){let w0=vn(ang*.21+vec3f(sd,t*.10,sd*3.)).r;let rr=rb*(1+(.62*(w0-.5))*min(1.,t*5.));if(h<rr&&tb+rr>0.){let hh=sqrt(rr*rr-h*h);var th=tb-hh;let ins=th<0.;if(ins){th=tb+hh;}if(th<sD){let P=rd*th;var n=(P-c)/rr;if(ins){n=-n;}
   let w1=vn(n*.34+vec3f(sd*2.,-t*.16,0.));let w2=vn(n*1.15+vec3f(0.,-t*.30,sd));n=normalize(n+(vec3f(w1.r,w1.g,w1.b)-.5)*1.15*min(1.,t*4.)+(w2.rgb-.5)*.55);let nv=sat(dot(n,-rd));
   let so=vec2f(dot(n,F.cr.xyz),-dot(n,F.cu.xyz));let uv2=clamp(px/F.res.xy+so*mix(.10,.02,nv)*vec2f(1.,F.res.x/F.res.y),vec2f(.002),vec2f(.998));let bg=textureSampleLevel(tH,sC,uv2,0.).rgb;
   let rfl=reflect(rd,n);let W=P+F.cam.xyz;let env=wcol(rfl,W.y)*1.9+ambw(W)*vec3f(.10,.30,.31)*pow(sat(rfl.y),1.5)*2.2+sunw(W)*pow(sat(dot(rfl,F.sun.xyz)),40.)*.55;
   let tir=smoothstep(.80,.42,nv);var s=mix(bg*.90,env,tir*.92+.06);
   let ed=pow(1-nv,1.4);let vein=1-smoothstep(.0,.055,abs(w1.g*.6+w2.r*.4-.5));let foam=sat(ed*smoothstep(.44,.64,w1.g*.5+w2.r*.5)*1.1+vein*(.30+.45*ed)*sat(t*3.))*shallow;s=mix(s,lit(W)*vec3f(.82,1.06,1.08)*(.8+.9*w2.g),foam*.80);
   let er=smoothstep(.26,.86,u);let keep=smoothstep(er*1.10-.10,er*1.10+.03,w1.r*.6+w2.g*.4+.12);
   let fire=exp(-t*mix(20.,10.,shallow));s+=mix(b.c.rgb,vec3f(.62,1.,.92)*dot(b.c.rgb,vec3f(.4,.4,.2)),shallow*.8)*(fire*(4.+26.*nv*nv*nv)*(.5+w2.r))*T0;
   s=mix(s,wcol(rd,W.y),(1-T0.g)*.35);let al=keep*smoothstep(rr,rr*.965,h)*smoothstep(0.,1.5,sD-th)*mix(.07,1.,smoothstep(rr*1.0,rr*2.6,D0));col=mix(col,s,al);A=al;}}}
 // ---- 閃光(深い側ほど鋭い)。奥の物に隠れる
 let vis=smoothstep(-4.,2.,sD-tb)*step(0.,tb);let x=h/R;
 let fl=exp(-t*mix(13.,17.,shallow))*smoothstep(0.,.018,t-.055*deep);let a2=atan2(dot(ang,F.cu.xyz),dot(ang,F.cr.xyz));let spk=pow(abs(cos(a2*3.+sd*6.)),90.)*.9+pow(abs(cos(a2*2.+sd*11.)),260.)*1.3;
 var ad=b.c.rgb*fl*(mix(30.,9.,shallow)*exp(-x*mix(9.,5.,shallow))+deep*26.*spk*exp(-x*2.4)+1.1*exp(-x*1.7));ad+=vec3f(.95,.98,1.)*fl*mix(46.,10.,shallow)*exp(-x*x*mix(140.,46.,shallow));
 // 潰れる輪: 深い側だけ、外から一点へ縮む
 let ri=mix(2.7,.10,sat(t/.085));ad+=deep*vec3f(.8,.95,.95)*exp(-pow((x-ri)/.055,2.))*3.2*step(t,.095);
 // 水を伝わる衝撃の殻。背景がずれて見える
 let vs_=mix(1.7,1.,shallow);let rs=mix(.35,.7,shallow)+3.4*(1-exp(-t*4.4*vs_));let sw=mix(.045,.11,shallow)*(1+t*2.);let sh=exp(-pow((x-rs)/sw,2.))*pow(sat(1-t/mix(.42,.62,shallow)),1.6);
 if(sh>.01){let so=vec2f(dot(ang,F.cr.xyz),-dot(ang,F.cu.xyz));let bg=textureSampleLevel(tH,sC,clamp(px/F.res.xy-so*sh*.030*vec2f(1.,F.res.x/F.res.y),vec2f(.002),vec2f(.998)),0.).rgb;let a=sat(sh*1.4)*vis*(1-A);col+=(bg*(1.+.55*sh)+lit(P0)*sh*mix(.5,.30,shallow))*a;A+=a;}
 return vec4f(col+ad*vis*T0,A);}`;
// ---- 泡の粒と濁り。p=(位置,半径) a=(種類0泡1濁り2光, 濃さ, 種, 伸び) c=(色, 明るさ)
const BUB=`
@vertex fn vs(@builtin(vertex_index)i:u32,@builtin(instance_index)k:u32)->VO{var o:VO;let b=B[k];let c=b.p.xyz-F.cam.xyz;let e=QD[i];let w=dot(c,F.cf.xyz);if(w<1.2){o.p=vec4f(0,0,-1,1);return o;}let R=max(b.p.w,w*.0011);let q=c+(F.cr.xyz*e.x+F.cu.xyz*e.y*select(1.,1-.22*sin(F.cam.w*9.+b.a.z*40.),b.a.x<.5))*R;o.p=F.vp*vec4f(q,1);o.r=q;o.q=e;o.k=k;return o;}
@fragment fn fs(i:VO)->@location(0)vec4f{let b=B[i.k];let r2=dot(i.q,i.q);if(r2>1.){discard;}let D=length(i.r);let sD=sdist(i.p.xy);let W=i.r+F.cam.xyz;let T=thru(D);let rd=i.r/D;let far=wcol(rd,W.y);
 if(b.a.x<.5){let soft=smoothstep(-.2,.3,sD-D);let z=sqrt(1-r2);let n=F.cr.xyz*i.q.x+F.cu.xyz*i.q.y-F.cf.xyz*z;let px=b.p.w/D*F.res.y*.9;let rf=reflect(rd,n);let rim=smoothstep(.42,.93,r2);let sk=pow(sat(rf.y*.5+.55),3.);
  let c=lit(b.p.xyz)*(1.9*sk+.10)+sunw(b.p.xyz)*.75*pow(sat(dot(rf,F.sun.xyz)),50.)+b.c.rgb*b.c.w;let a=mix(.55,rim*.85+.10+.55*pow(sat(dot(n,normalize(vec3f(.3,1.,.2)))),12.),smoothstep(1.5,5.,px))*b.a.y*soft;return vec4f((c*T+far*(1-T))*a,a);}
 if(b.a.x<1.5){let q=i.q;let nn=textureSampleLevel(tVol,sR,vec3f(q*.17,b.a.z*7.+F.cam.w*.05)+b.a.z*3.,0.);let n2=textureSampleLevel(tVol,sR,vec3f(q*.52,b.a.z*5.-F.cam.w*.08),0.);let e=nn.r*.62+n2.g*.38;let a=smoothstep(.30,.66,e+.40*(1-sqrt(r2))-.13)*(1-smoothstep(.45,1.,sqrt(r2)))*b.a.y*smoothstep(0.,b.p.w*.8,sD-D)*smoothstep(b.p.w*.6+1.,b.p.w*3.2+3.,D);let up=.55+.6*sat(i.q.y*.5+.5+(e-.5));let c=b.c.rgb*(lit(b.p.xyz)*1.15*up+far*.25)+b.c.rgb*b.c.w;return vec4f((c*T+far*(1-T))*a,a);}
 let g=exp(-r2*5.)-.0067;let v=smoothstep(-1.,1.,sD-D);return vec4f(b.c.rgb*b.c.w*g*v*T*b.a.y,0.);}`;
// ---- 熱水の柱。p=(根元,半径) a=(強さ0〜2, 種, 高さ, 0)
const VENT=`
@vertex fn vs(@builtin(vertex_index)i:u32,@builtin(instance_index)k:u32)->VO{var o:VO;let b=B[k];let e=QD[i];let c=b.p.xyz-F.cam.xyz;let f=normalize(vec3f(c.x,0.,c.z)+vec3f(1e-4,0,0));let s=vec3f(-f.z,0.,f.x);let q=c+s*e.x*b.p.w*2.7+vec3f(0,1,0)*(e.y*.5+.5)*b.a.z-f*b.p.w*1.0;let d=length(c.xz);if(d<b.p.w*3.2){o.p=vec4f(e,.5,1);o.r=vec3f(0.);if(dot(c,F.cf.xyz)<-b.p.w){o.p=vec4f(0,0,-1,1);}}else{o.p=F.vp*vec4f(q,1);}o.k=k;return o;}
@fragment fn fs(i:VO)->@location(0)vec4f{let b=B[i.k];let rd=normalize(viewRay(i.p.xy/F.res.xy));let c=b.p.xyz-F.cam.xyz;let sD=sdist(i.p.xy);let q=b.a.x;let on=sat(q-1.);let amt=.13*sat(q)+.87*on;let R0=b.p.w;let H=b.a.z;let Rm=R0*2.3;let tm=F.cam.w;
 let dd=dot(rd.xz,rd.xz);let bq=dot(rd.xz,c.xz);let cc=dot(c.xz,c.xz)-Rm*Rm;let di=bq*bq-dd*cc;if(di<0.){discard;}let sq=sqrt(di);var t0=max((bq-sq)/dd,.5);let t1=min((bq+sq)/dd,sD);if(t1<=t0){discard;}
 // 水と日差しの値は視線の両端だけで求め、間は直線でつなぐ(柱の太さは50mほどなので見た目は変わらない)
 let Wa=rd*t0+F.cam.xyz;let Wb=rd*t1+F.cam.xyz;if(max(Wa.y,Wb.y)-b.p.y<-3.||min(Wa.y,Wb.y)-b.p.y>H){discard;}let La=lit(Wa);let Lb=lit(Wb);let Ta=thru(t0);let Tb=thru(t1);let Ca=wcol(rd,Wa.y);let Cb=wcol(rd,Wb.y);
 var a=0.;var col=vec3f(0.);let N=i32(clamp(6.+(t1-t0)*.22,8.,16.));let dt=(t1-t0)/f32(N);let j=ign(i.p.xy);for(var k=0;k<N;k++){let t=t0+(f32(k)+j)*dt;let P=rd*t-c;let h=P.y;if(h<-3.||h>H){continue;}let hf=h/H;let w=textureSampleLevel(tVol,sR,vec3f(P.x*.018,h*.0085-tm*.42,P.z*.018)+b.a.y,0.);let ax=vec2f(w.b-.5,w.g-.5)*R0*.9*sat(h/40.);let r=length(P.xz-ax);let Rr=R0*(.36+.50*smoothstep(0.,46.,h)+1.0*smoothstep(60.,150.,h))*(.55+.45*amt);let mx_=w.r*.5+.40+.62*(1-r/Rr)-.20;if(mx_<.40){continue;}
  let w2=textureSampleLevel(tVol,sR,vec3f(P.x*.052,h*.026-tm*1.15,P.z*.052)+b.a.y*2.,0.);let e=w.r*.5+w2.g*.5;let den=smoothstep(.40,.60,e+.62*(1-r/Rr)-.20)*amt*(1-smoothstep(.62,1.,hf))*smoothstep(0.,4.,h+3.);if(den<.003){continue;}
  let u_=(t-t0)/(t1-t0);let x=sat(1-r/Rr);let heat=x*x*exp(-h/mix(8.,22.,on))*(.35+1.4*w2.r);let glow=vec3f(1.,.34,.075)*heat*mix(1.2,4.6,on)+vec3f(1.,.75,.42)*pow(heat,3.)*7.*on;let up=.26+1.25*sat(.42+2.4*(w2.b-.5)+1.3*(w.g-.5)+.25*x);let body=mix(vec3f(.075,.068,.060),mix(vec3f(.30,.28,.255),vec3f(.62,.59,.54),w2.g),on)*up*(mix(La,Lb,u_)*2.4+vec3f(1.,.40,.14)*.85*exp(-h/30.)*amt*(.4+w2.b)+vec3f(.55,.53,.50)*.42*on*exp(-h/120.));
  let da=1-exp(-den*dt*.16);let T=mix(Ta,Tb,u_);col+=(1-a)*da*((body+glow)*T+mix(Ca,Cb,u_)*(1-T));a+=(1-a)*da;if(a>.96){break;}}
 return vec4f(col,a);}`;
export class Burst{
 constructor(R_){this.R=R_;this.g=R_.g;this.X=[];this.b=new Float32Array(NB*12);this.P=[];this.V=[];this.nx=0;this.nb=0;this.nv=0}
 init(){const g=this.g;this.uX=g.buf(NX*48);this.uB=g.buf(NB*48);this.uV=g.buf(NV*48)}
 pipes(l0,COMMON){const g=this.g;this.l0=l0;this.l=g.lay('r t d');const bl={color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'zero',dstFactor:'one'}},mk=(n,c)=>g.rend({label:n,code:this.R.sh('DEEPFX',COMMON)+HEAD+c,layouts:[l0,this.l],targets:[{format:HDR,blend:bl}]});this.pX=mk('deep-blast',BLAST);this.pB=mk('deep-bubble',BUB);this.pV=mk('deep-vent',VENT)}
 resize(){if(!this.l||!this.R.hdc)return;const R=this.R,g=this.g,b=u=>g.bind(this.l,u,R.hdc,R.dp);this.gX=b(this.uX);this.gB=b(this.uB);this.gV=b(this.uV)}
 clear(){this.X=[];this.P=[];this.V=[]}
 // d=深さ -1〜1 r=半径m
 blast(p,r,d=0,c=[1,.66,.34],L){for(const q of this.X)if(q.t<.12&&dist(q.p,p)<(q.r+r)*.40){if(r>q.r)q.r=r;return q}const q={p:p.slice(),r,d,t:0,L:L||lerp(.62,1.35,sat(d*.8+.6)),s:R(),c};this.X.push(q);if(this.X.length>NX)this.X.shift();
  this.at(q,.0,()=>{const n=Math.round(clamp(r*1.1,6,30));for(let i=0;i<n;i++){const o=norm(sph());this.bub(mad(q.p,o,r*.3),mul(o,r*(q.d<-.3?4.6:2.6)*(.4+R())),.05+r*.014*(.4+R()*R()*2.2),.9+R()*1.6)}});
  this.at(q,.30,()=>{if(q.d<-.45)return;const n=Math.round(clamp(q.r*1.9,8,64));for(let i=0;i<n;i++){const o=norm(sph()),k=.35+.65*R();this.bub(mad(add(q.p,[0,q.r*.12,0]),o,q.r*k),add(mul(o,q.r*.55*(.3+R())),[0,5+R()*9,0]),q.r*(.018+.060*R()*R()),1.2+R()*2.0)}for(let i=0;i<Math.min(9,3+q.r*.2);i++){const o=norm(sph());this.fizz(mad(q.p,o,q.r*.5),add(mul(o,q.r*.3),[0,5,0]),q.r*(.34+.3*R()),1.4+R()*1.2,[1,1,1],.42)}});return q}
 at(q,t,fn){(q.ev||=[]).push([t,fn])}
 bub(p,v,r,L,c,h=0){if(this.P.length>=NB-40)return;this.P.push({k:0,p:p.slice(),v,r,L,t:0,s:R(),c:c||[1,1,1],h})}
 fizz(p,v,r,L,c=[1,1,1],a=.35,h=0,g=1.5){if(this.P.length>=NB-40)return;this.P.push({k:1,p:p.slice(),v,r,L,t:0,s:R(),c,h,a,g})}
 glow(p,v,r,L,c,h){if(this.P.length>=NB-40)return;this.P.push({k:2,p:p.slice(),v,r,L,t:0,s:R(),c,h,a:1,g:.4})}
 // 粒を進めて、書き込む
 step(dt,cam,time){for(const q of this.X){const t0=q.t;q.t+=dt;for(const e of q.ev||[])if(!e[2]&&q.t>=e[0]){e[2]=1;e[1]()}}this.X=this.X.filter(q=>q.t<q.L);const x=this.xd||=new Float32Array(NX*12);let n=0;for(const q of this.X){const o=n++*12;x[o]=q.p[0];x[o+1]=q.p[1];x[o+2]=q.p[2];x[o+3]=q.r;x[o+4]=q.t;x[o+5]=q.d;x[o+6]=q.L;x[o+7]=q.s;x[o+8]=q.c[0];x[o+9]=q.c[1];x[o+10]=q.c[2]}this.nx=n;
  const P=this.P,b=this.b;let w=0;if(dt>0){const kd=Math.exp(-3.4*dt),kc=Math.exp(-1.9*dt);for(const q of P){q.t+=dt;if(q.t>=q.L)continue;const v=q.v;if(q.k===0){const up=Math.min(15,5+q.r*16);v[0]=v[0]*kd-1.2*(1-kd);v[2]=v[2]*kd+.8*(1-kd);v[1]=v[1]*kd+up*(1-kd);const wb=Math.sin(time*(7+q.s*6)+q.s*50)*(1.2+q.r*2);q.p[0]+=(v[0]+wb)*dt;q.p[2]+=(v[2]+wb*.6)*dt;q.p[1]+=v[1]*dt}else{v[0]*=kc;v[1]=v[1]*kc+(q.k===1?1.6*(1-kc):0);v[2]*=kc;q.p[0]+=v[0]*dt;q.p[1]+=v[1]*dt;q.p[2]+=v[2]*dt}P[w++]=q}P.length=w}
  const c=cam.p,A=[];for(const q of P){const dx=q.p[0]-c[0],dy=q.p[1]-c[1],dz=q.p[2]-c[2];A.push([dx*dx+dy*dy+dz*dz,q])}A.sort((a,b)=>b[0]-a[0]);let o=0;for(const[,q]of A){const u=q.t/q.L;b[o]=q.p[0];b[o+1]=q.p[1];b[o+2]=q.p[2];b[o+3]=q.k===0?q.r*Math.min(1,.4+q.t*6):q.r*(1+(q.g||0)*(1-Math.exp(-u*2.6)));b[o+4]=q.k;b[o+5]=q.k===0?sat(q.t*12)*sat((1-u)*4):(q.a??1)*sat(q.t*9)*(1-u)**1.4;b[o+6]=q.s;b[o+7]=0;b[o+8]=q.c[0];b[o+9]=q.c[1];b[o+10]=q.c[2];b[o+11]=q.h*(q.k===2?1:(1-u)**2);o+=12}this.nb=A.length}
 vents(L){const x=this.vd||=new Float32Array(NV*12);let n=0;for(const v of L){if(n>=NV)break;const o=n++*12;x[o]=v.p[0];x[o+1]=v.p[1];x[o+2]=v.p[2];x[o+3]=v.r;x[o+4]=v.q;x[o+5]=v.s;x[o+6]=v.h}this.nv=n}
 after(e,ca){const R=this.R,g=this.g,q=g.d.queue;if(!this.nb&&!this.nx&&!this.nv)return;if(!this.gX||this.hd!==R.hdc){this.resize();this.hd=R.hdc}if(this.nb)q.writeBuffer(this.uB,0,this.b,0,this.nb*12);if(this.nx)q.writeBuffer(this.uX,0,this.xd,0,this.nx*12);if(this.nv)q.writeBuffer(this.uV,0,this.vd,0,this.nv*12);
  const run=(p,b,n)=>{const r=e.beginRenderPass({colorAttachments:[ca(R.hdr,null)]});r.setPipeline(p);r.setBindGroup(0,R.g0);r.setBindGroup(1,b);r.draw(6,n);r.end()};if(this.nv)run(this.pV,this.gV,this.nv);if(this.nx){e.copyTextureToTexture({texture:R.hdr},{texture:R.hdc},[R.rw,R.rh]);run(this.pX,this.gX,this.nx)}if(this.nb)run(this.pB,this.gB,this.nb)}}
