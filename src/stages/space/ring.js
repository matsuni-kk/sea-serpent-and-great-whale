// 惑星の環(氷と岩の粒の集まり)と、割れた氷の月。遊びの判定には関わらない絵だけの物
// 粒は世界に固定した3つの層(細・中・粗)。升ごとに自機のまわりへ折り返すので、道のり全部に配らなくても視差が正しく出る
import{COMMON,GB}from'../../wgsl_common.js';import{ico,SUN}from'./plan.js';
import{rng,norm,cross,add,sub,mul,mad,dot,len,lerp,smooth}from'../../math.js';import{n3}from'../../noise.js';
export const RY=-190,NC=8,FW=.33;
// 筋の濃さ。空に敷く塵(wgsl.js)と粒の両方がこの1つの式を読む。p=世界のxz l=1画素が覆う長さm
export const LANE=/*wgsl*/`
const RY=${RY}.;
fn zx(p:vec2f)->f32{return p.x-max(p.y-2800.,0.)*.9;}
fn zIce(p:vec2f)->f32{let x=zx(p);return smoothstep(4500.,6000.,x)*(1-smoothstep(9700.,10700.,x));}
fn zRust(p:vec2f)->f32{let x=zx(p);return smoothstep(9700.,10700.,x)*(1-smoothstep(12300.,14000.,x));}
fn n1(r:f32,w:f32,y:f32,l:f32)->vec4f{return textureSampleLevel(tNoise,sR,vec2f(r/w,y),clamp(log2(l*512./w)+.5,0.,9.));}
fn bandD(p:vec2f,c:vec2f,l:f32)->f32{let v=p-c;let r=length(v);let t=vec2f(-v.y,v.x)/r;let a=n1(r,5200.,.37,l).r;let b=n1(r,1500.,.71,l);let d=n1(r,430.,.13,l).b;
 var e=smoothstep(.36,.60,a*.40+b.g*.36+d*.24);e*=1-.9*smoothstep(.565,.585,b.r);
 // 粒どうしの引き合いでできる、筋に斜めの短い塊
 let u=vec2f(t.x*.90-t.y*.436,t.y*.90+t.x*.436);let q=vec2f(dot(p,u)/1500.,dot(p,vec2f(-u.y,u.x))/330.);let k=textureSampleLevel(tNoise,sR,q,clamp(log2(l*512./330.),0.,9.)).g;let m=textureSampleLevel(tNoise,sR,p/610.,clamp(log2(l*512./610.),0.,9.)).r;let w=smoothstep(.40,.62,k*.58+m*.42);
 return e*(.16+.95*w);}
fn laneD(p:vec2f,l:f32)->f32{let w=zIce(p);var d=0.;if(w<1.){d+=(1-w)*bandD(p,vec2f(30600.,-25700.),l);}if(w>0.){d+=w*min(bandD(p,vec2f(-9600.,-37000.),l)*1.35+.10,1.2);}return d;}
`;
const CODE=COMMON+GB+/*wgsl*/`
@group(1)@binding(1)var tA:texture_2d_array<f32>;@group(1)@binding(2)var tN:texture_2d_array<f32>;
struct Gi{p:vec4f,a:vec4f}; // p=升の中の場所と大きさ a=(升の番号, 層の一辺, 出る濃さ, 乱数)
@group(1)@binding(0)var<storage,read> I:array<Gi>;
${LANE}
struct VO{@builtin(position)p:vec4f,@location(0)o:vec3f,@location(1)n:vec3f,@location(2)w:vec3f,@location(3)c:vec4f,@location(4)l:vec4f,@location(5)@interpolate(flat)t:vec4f,@location(6)r:vec3f};
fn rot(v:vec3f,ax:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return v*c+cross(ax,v)*s+ax*dot(ax,v)*(1-c);}
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@builtin(instance_index)i:u32)->VO{var o:VO;let M=I[i];let T=M.a.y;let c=F.cam.xz+F.cf.xz*${FW}*T;let ci=vec2f(M.a.x%${NC}.,floor(M.a.x/${NC}.));let q=(ci+.5)*T/${NC}.;let wp=c+(fract((q-c)/T+.5)-.5)*T+M.p.xz;
 let D=laneD(wp,T*.004);var s=M.p.w*(1-smoothstep(.34,.41,length(wp-c)/T))*smoothstep(M.a.z-.05,M.a.z+.03,D);let wv=(textureSampleLevel(tNoise,sR,wp/5200.,3.).r-.5)*30.;let P=vec3f(wp.x,RY+M.p.y+wv,wp.y);let R=P-F.cam.xyz;let di=length(R);if(s*F.res.y/di<.55||dot(R,F.cf.xyz)<-30.){s=0.;}
 let h=h33(vec3f(f32(i)*.37,M.a.w*91.,T));let ax=normalize(h-.5+vec3f(.001));let g=M.a.w*40.+F.cam.w*(h.x-.5)*.5;let r=rot(p*s,ax,g)+R;
 let ic=zIce(wp);let ru=zRust(wp);let k=select(select(0.,2.,h.y<.12+.70*ru),1.,h.z<.20*(1-ru)+.62*ic);
 o.p=F.vp*vec4f(r,1);if(s<=0.){o.p=vec4f(0,0,-1,1);}o.o=p*M.p.w;o.n=n.xyz;o.w=rot(n.xyz,ax,g);o.c=F.vpn*vec4f(r,1);o.l=F.pvp*vec4f(r+F.cam.xyz-F.pcam.xyz,1);o.t=vec4f(M.a.w,M.p.w,k,0.);o.r=r;return o;}
@fragment fn fs(i:VO)->GO{let S=i.t.y;let px=dpdx(i.o);let py=dpdy(i.o);let T=max(S*1.2,1.5);let q=i.o+i.t.x*61.;let a=abs(normalize(i.n));var u=q.xy;var ux=px.xy;var uy=py.xy;if(a.x>a.y&&a.x>a.z){u=q.zy;ux=px.zy;uy=py.zy;}else if(a.y>a.z){u=q.xz;ux=px.xz;uy=py.xz;}
 let c=lum(textureSampleGrad(tA,sR,u/T,0,ux/T,uy/T).rgb);let h=textureSampleGrad(tN,sR,u/T,0,ux/T,uy/T).z;var W=normalize(i.w);var f=normalize(cross(dpdx(i.r),dpdy(i.r)));f=select(f,-f,dot(f,W)<0.);W=normalize(W+f*.9);
 let k=i.t.z;let j=fract(i.t.x*7.31);var b=mix(vec3f(.135,.125,.115),vec3f(.185,.155,.128),j);if(k==1.){b=mix(vec3f(.17,.21,.24),vec3f(.29,.315,.33),j);}if(k==2.){b=mix(vec3f(.150,.078,.050),vec3f(.120,.082,.066),j);}
 let al=b*(.45+2.6*c);let nv=sat(-dot(W,normalize(i.r)));
 // 恒星を背にした細かい氷は、縁から光が抜ける
 let tr=select(.05,.34,k==1.)*(.25+.75*pow(1-nv,1.5));
 return pack(min(al,vec3f(.62)),mix(.5,1.,sat(h*1.6)),W,select(.9,.38,k==1.),0.,0.,tr,0.,vel(i.c,i.l));}
`;
// 細かい粒: 環の面の1枚の板の上で、升ごとの球に視線を当てて描く。形を持つ粒の下に、切れ目なく敷きつめる
const FINE=COMMON+GB+/*wgsl*/`${LANE}
struct VO{@builtin(position)p:vec4f,@location(0)r:vec3f};
@vertex fn vs(@builtin(vertex_index)i:u32)->VO{let q=array<vec2f,6>(vec2f(-1,-1),vec2f(-1,1),vec2f(1,1),vec2f(-1,-1),vec2f(1,1),vec2f(1,-1))[i];var o:VO;o.r=vec3f(q.x*2600.,RY-F.cam.y,q.y*2600.);o.p=F.vp*vec4f(o.r,1);return o;}
struct H{t:f32,n:vec3f,h:vec3f,r:f32};
fn grid(w:vec2f,rd:vec3f,c:f32,sd:f32,D:f32,b:H)->H{var o=b;let hx=rd.xz/-rd.y;let sp=min(length(hx)*.40,3.2);let ud=normalize(rd.xz);var lg=vec2f(1e9);for(var k=0;k<4;k++){let g=floor(w/c+ud*sp*((f32(k)+.5)/4.-.5));if(all(g==lg)){continue;}lg=g;let gm=g-floor(g/4096.)*4096.;let h=h33(vec3f(gm*1.13,sd));let h2=h33(vec3f(gm.yx*1.71+7.,sd+3.7));if(h2.x>D*1.25){continue;}
  let R=c*(.045+.27*pow(h2.y,2.6));let C=vec3f((g.x+.5+(h.x-.5)*.62)*c-w.x,(h.z-.5)*.40*c,(g.y+.5+(h.y-.5)*.62)*c-w.y);let bb=dot(C,rd);let q=dot(C,C)-bb*bb;if(q<R*R){let t=bb-sqrt(R*R-q);if(t<o.t){o.t=t;o.n=(rd*t-C)/R;o.h=vec3f(h2.z,h.x,h.y);o.r=R;}}}return o;}
@fragment fn fs(i:VO)->GO{let D0=length(i.r);let rd=i.r/D0;let w=i.r.xz+F.cam.xz;let D=laneD(w,D0*.001/-rd.y);let px=D0/F.out.y*1.2;var h=H(1e9,vec3f(0),vec3f(0),0.);let f1=1-smoothstep(500.,900.,D0);let f2=1-smoothstep(1500.,2500.,D0);if(D*f2<.04){discard;}
 if(f1>0.){h=grid(w,rd,6.5,1.3,D*f1,h);}h=grid(w,rd,21.,5.9,D*.8*f2,h);if(h.t>1e8||h.r<px*.35){discard;}
 let r=i.r+rd*h.t;let ic=zIce(w);let ru=zRust(w);let j=h.h.x;let k=select(select(0.,2.,h.h.y<.12+.70*ru),1.,h.h.z<.20*(1-ru)+.62*ic);
 var N=normalize(h.n+(h33(floor(h.n*1.7+j*40.)+.5)-.5)*.9);N=select(N,h.n,dot(N,rd)>0.);
 var b=mix(vec3f(.105,.098,.090),vec3f(.150,.128,.108),j);if(k==1.){b=mix(vec3f(.16,.20,.225),vec3f(.27,.295,.31),j);}if(k==2.){b=mix(vec3f(.125,.066,.043),vec3f(.10,.07,.056),j);}b*=.7+.6*h.h.y;
 let nv=sat(-dot(h.n,rd));return pack(b,.45+.55*sat(h.n.y*.5+.5),N,.8,0.,0.,select(.05,.34,k==1.)*(.25+.75*pow(1-nv,1.5)),0.,vel(F.vpn*vec4f(r,1),F.pvp*vec4f(r+F.cam.xyz-F.pcam.xyz,1)));}
`;
// 層: [一辺m, 個数, 小さい方, 大きい方, 厚み, 細かい形の割合(段1), いちばん細かい形の割合(段0)]
const TIER=[[1500,22000,1.2,5,16,.10,0],[4200,34000,2,11,26,.12,.03],[13000,30000,6,28,40,.12,.02]];
export class Ring{
 constructor(R){this.R=R;this.g=R.g}
 init(){const r=rng(9071),T=[],D=this.dr=[];const gs=()=>(r()+r()+r()-1.5)/1.5;
  for(const[L,n,s0,s1,h,f1,f0]of TIER){const c=L/NC,A=[];for(let i=0;i<n;i++){const u=Math.pow(r(),3.2),s=s0*Math.pow(s1/s0,u);A.push([(r()-.5)*c,gs()*h,(r()-.5)*c,s,r()*NC*NC|0,L,Math.pow(r(),.8)*.96+.02,r(),0,r()*4|0])}
   A.sort((a,b)=>b[3]-a[3]);A.forEach((q,i)=>q[8]=i<n*f0?0:i<n*(f0+f1)?1:2);A.sort((a,b)=>a[4]-b[4]||a[8]-b[8]||a[9]-b[9]);
   for(let i=0;i<n;){let j=i;const q=A[i];while(j<n&&A[j][4]===q[4]&&A[j][8]===q[8]&&A[j][9]===q[9])j++;D.push({L,c:q[4],l:q[8],k:q[9],o:T.length+i,n:j-i,R:c*.72+h*2});i=j}
   for(const q of A)T.push(q)}
  const F=new Float32Array(T.length*8);T.forEach((q,i)=>{for(let j=0;j<8;j++)F[i*8+j]=q[j]});this.b=this.g.buf(F.byteLength,'storage',F);this.n=T.length}
 // P=[形][段] の索引。岩と同じ頂点の束を使う
 pipes(l0,V,gt,P){const g=this.g,R=this.R,l1=g.lay('r a a');this.P=P;this.p=g.rend({label:'環の粒',code:R.sh('ROCK',CODE),layouts:[l0,l1],buffers:V,targets:gt,depth:{},cull:'back'});this.B=g.bind(l1,this.b,R.tA,R.tN);this.pf=g.rend({label:'環の細かい粒',code:R.sh('ROCK',FINE),layouts:[l0],targets:gt,depth:{},cull:'none'})}
 gbuf(p,cam,f,see){p.setPipeline(this.p);p.setBindGroup(1,this.B);let t=0;for(const d of this.dr){const L=d.L,cx=cam[0]+f[0]*FW*L,cz=cam[2]+f[2]*FW*L,w=(q,c)=>{const a=(q-c)/L+.5;return c+(a-Math.floor(a)-.5)*L},x=w((d.c%NC+.5)*L/NC,cx),z=w((Math.floor(d.c/NC)+.5)*L/NC,cz);if(Math.hypot(x-cx,z-cz)>L*.41+d.R||!see([x,RY,z],d.R+55))continue;const m=this.P[d.k][d.l];p.drawIndexed(m.n,d.n,m.fi,m.bv,d.o);t+=m.n/3*d.n}p.setPipeline(this.pf);p.draw(6);return t}
}
// ---- 割れた氷の月 ---- 砕けた環の主役。恒星の側から大きくえぐられ、破片が環へ流れ出ている
export const MOON={p:[11135,780,6960],R:2760,lim:9350};
// 殻は44枚の板に割れている。BD=割れて飛んだ側(恒星寄りの左上)。そこの板は無く、まわりの板は浮いてずれる
const BD=norm([.27,.47,-.78]);const DC=(()=>{const r=rng(77),L=[];for(let i=0;i<44;i++){const z=1-2*(i+.5)/44,a=i*2.39996+r()*.7,c=Math.sqrt(1-z*z),d=norm([c*Math.cos(a)+(r()-.5)*.25,z+(r()-.5)*.25,c*Math.sin(a)+(r()-.5)*.25]),e=dot(d,BD);L.push({d,gone:e>.80||e>.62&&r()<.55,up:e>.2?(.012+.055*r())*smooth(.15,.75,e):(r()-.5)*.012,tl:[(r()-.5)*.10,(r()-.5)*.10,(r()-.5)*.10].map(v=>v*Math.max(.15,e)),w:.006+.030*smooth(-.3,.7,e)})}return L})();
const CR=[[-.6,-.3,-.7,.17],[-.2,-.7,-.7,.11],[-.95,.1,-.3,.13],[-.45,.25,-.86,.08],[.35,-.55,-.75,.10],[-.75,-.6,-.2,.09]].map(q=>[...norm(q.slice(0,3)),q[3]]);
export const moonVerts=n=>ico(n).V.map(d=>{const q=(f,o)=>n3(d[0]*f+o,d[1]*f,d[2]*f-o),w=[d[0]+.075*q(4.1,3)+.03*q(11,1),d[1]+.075*q(4.1,17)+.03*q(11,9),d[2]+.075*q(4.1,31)+.03*q(11,5)];
 let a=9,b=9,A=null,B=null;for(let i=0;i<44;i++){const c=DC[i],o=c.d,x=w[0]-o[0],y=w[1]-o[1],z=w[2]-o[2],e=x*x+y*y+z*z;if(e<a){b=a;B=A;a=e;A=c}else if(e<b){b=e;B=c}}const g=Math.sqrt(b)-Math.sqrt(a);
 const low=.80+.045*q(3.1,8)+.030*q(8.3,2)+.014*q(23,6);if(A.gone){const wall=B.gone?1:smooth(0,.05,g);return mul(d,lerp(.93,low-.05*smooth(.05,.4,g),wall))}
 let k=1+A.up+dot(sub(d,A.d),A.tl)+.010*q(2.3,4)+.006*q(7.9,3)+.004*q(21,8);
 for(const[x,y,z,s]of CR){const a=d[0]-x,b=d[1]-y,c=d[2]-z,e=a*a+b*b+c*c;if(e<s*s*2.25){const u=Math.sqrt(e)/s;k-=s*.12*(u<1?(1-u*u)*.9-.25*u*u:Math.max(0,1.5-u)*-.5)}}
 const cw=B.gone?0:Math.max(A.w,B.w);if(cw)k-=(1-smooth(cw*.55,cw*1.25,g))*(.035+cw*3.2);return mul(d,k)});
// 飛んだ殻の破片。口から外へ、離れるほど小さく、環の面へ落ちていく。道中から見て恒星に重なる物は置かない(日なたなのに恒星が隠れて見えると、判定と食い違う)
export const shards=C=>{const r=rng(331),L=[],m=C.main,E=[];for(let s=4800;s<11600;s+=150){const a=Math.round(s/8);E.push([m.x[a],m.y[a],m.z[a]])}const rq=()=>{const a=r(),b=r()*6.2832,c=r()*6.2832,s=Math.sqrt(1-a),t=Math.sqrt(a);return[s*Math.sin(b),s*Math.cos(b),t*Math.sin(c),t*Math.cos(c)]},X=norm(cross(BD,[0,1,0])),Y=cross(X,BD);
 for(let i=0;i<130;i++){const u=Math.pow(r(),1.4),d=lerp(1.02,2.5,u),w=(.38+.75*u)*Math.sqrt(r()),a=r()*6.2832,R=MOON.R*lerp(.17,.012,Math.pow(u,.5))*(.35+1.0*r()*r()+.2),p=add(MOON.p,mul(add(mul(BD,d),add(mul(X,Math.cos(a)*w),mul(Y,Math.sin(a)*w*.7-.30*u*u))),MOON.R));
  if(E.some(e=>{const v=sub(p,e),l=len(v);return Math.acos(Math.min(1,dot(v,SUN)/l))<R*1.2/l+.075||l<R+700}))continue;L.push({p,q:rq(),s:R,k:[10,3,7,10,0,5,10,2][i%8],R,at:8500,ex:1})}return L};
