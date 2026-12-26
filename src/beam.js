// 太い光の専用描画。溜めの光球・光の束・当たった先の飛沫を、奥行きのある流れとして1画素ずつ積分する
// 芯は白く細く、中間は水色の筋、外側は背景を暗く沈める藍の鞘。3つが違う速さで前へ流れる
import{COMMON}from'./wgsl_common.js';
const CUBE='array<u32,36>(0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3)',F=16,N=24;
export const BEAM=COMMON+/*wgsl*/`
struct B{a:vec4f,d:vec4f,k:vec4f,m:vec4f}; // a=根元,半径 d=向き,長さ k=先端,末端,強さ,崩れ m=種類,色,広がり,乱数
@group(1)@binding(0)var<storage,read> Q:array<B>;@group(1)@binding(1)var tD:texture_depth_2d;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)@interpolate(flat)n:u32};
var<private> ax:f32=1.; // 視線が束に沿うほど、手前の膜を薄くして芯を通す
fn sq(x:f32)->f32{return x*x;}
fn side(d:vec3f)->vec3f{return normalize(cross(d,select(vec3f(0,1,0),vec3f(1,0,0),abs(d.y)>.9)));}
@vertex fn vs(@builtin(vertex_index)v:u32,@builtin(instance_index)n:u32)->VO{let c=${CUBE}[v];let x=vec3f(f32(c&1u),f32((c>>1u)&1u),f32(c>>2u));let b=Q[n];let o=b.a.xyz-F.cam.xyz;let u=side(b.d.xyz);let w=cross(u,b.d.xyz);var p:vec3f;
 if(b.m.x<.5){let l=min(b.d.w,b.k.x)+b.a.w*2.;let R=(b.a.w+b.m.z*l)*3.6;p=o+b.d.xyz*mix(-b.a.w*3.6,l+b.a.w*2.,x.z)+(u*(x.x*2-1)+w*(x.y*2-1))*R;}
 else{p=o+(x*2-1)*b.a.w*select(6.2,2.8,b.m.x<1.5);}
 return VO(F.vp*vec4f(p,1),p,n);}
fn nz(p:vec3f)->vec4f{let v=textureSampleLevel(tVol,sR,p,0.);return vec4f((v.b-.5)*2.6,v.g,(v.r-.40)*2.2,(v.a-.42)*2.2);}
// 色: 0=自機(藍→水色→白) 1=敵(暗赤→橙→白)
fn c0(i:f32)->vec3f{return mix(vec3f(.006,.050,.42),vec3f(.34,.012,.010),i);}
fn c1(i:f32)->vec3f{return mix(vec3f(.010,.24,1.30),vec3f(1.35,.16,.030),i);}
fn c2(i:f32)->vec3f{return mix(vec3f(.15,.95,1.55),vec3f(1.65,.62,.13),i);}
fn cc(i:f32)->vec3f{return mix(vec3f(.36,.84,1.36),vec3f(1.25,.80,.46),i);}
// 束: 白い芯・芯を包む熱・縁の立った鞘の3層。自機の光は2本の芯が絡み合いながら前へ走る。敵の光は太い1本
fn shaft(b:B,p:vec3f,s:f32,yz:vec2f,beat:f32)->vec4f{let T=F.cam.w;let R0=b.a.w;let foe=b.m.y;let w=sat(b.k.w);let nose=b.k.x-s;
 var R=(R0+b.m.z*max(s,0.))*select(.62+.38*smoothstep(0.,R0*1.6,s),.14+.86*sqrt(smoothstep(0.,R0*15.,s)),b.m.w>9.)*sqrt(sat((s+R0*.4)/(R0*.8)))*sqrt(sat(nose/(R0*3.)));R*=smoothstep(0.,R0*12.,s-b.k.y);
 let kn=pow(.5+.5*cos((s-T*760.)*.050),22.)*smoothstep(6.,60.,s);R*=1+.16*kn;if(R<.02){return vec4f(0);}
 let r=length(yz);let l=r/R;if(l>1.5){return vec4f(0);}
 // 左右の砲からまっすぐ平行に伸びる2本の芯。間に暗い隙間を残し、奥へ寄っていく線を見せる
 let one=max(foe,step(9.,b.m.w));let off=vec2f(R*.45*(1-.55*w)*(1-one),0.);let rc=R*(mix(.205,.40,one)+.035*kn+.02*beat)*(1-.45*w)*(1+.5*exp(-max(s,0.)/(R0*2.2)));
 let q1=length(yz-off)/rc;let q2=length(yz+off)/rc;let core=exp(-q1*q1*q1*q1)+(1-one)*exp(-q2*q2*q2*q2);let qm=min(q1,q2);let warm=exp(-qm*qm*.20);
 let a=s*.018-T*4.6;let c=cos(a);let n=sin(a);let q=vec2f(yz.x*c-yz.y*n,yz.x*n+yz.y*c)/R0;
 let A=nz(vec3f(s*.0032-T*2.8+b.m.w,q*.36));let D=nz(vec3f(s*.0105-T*8.6,q*1.15+A.xw*.05));
 let x=l+smoothstep(.45,1.,l)*(.11*A.x+.07*D.x)+w*(.55+1.3*D.y);let body=smoothstep(1.03,.90,x);let rim=exp(-sq((x-.93)/.070));let fil=sq(smoothstep(.02,.70,A.z*.7+D.x*.55+.10));
 let sheath=(1-w)*(1-.5*w);let e=(c1(foe)*body*(.07+.80*fil)+c2(foe)*(rim*(.45+1.2*fil)+body*fil*fil*.8+warm*1.25)+cc(foe)*body*pow(fil,3.)*1.3)*sheath*ax*(1.9+2.4*kn)+cc(foe)*mix(vec3f(1.),vec3f(1.25,1.1,.96),.6)*core*(.45+.55*ax)*(40.+20.*kn)*(1-.35*w);
 let k=(body*(.20+.42*fil)+rim*.5+warm*.6)*sheath*ax+core*1.2;let pw=b.k.z*(1+.30*beat);return vec4f(e*pw,k*min(1.,b.k.z))/max(R,R0*.35);}
fn orb(b:B,p:vec3f)->vec4f{let R=b.a.w;let l=length(p)/R;if(l>2.7){return vec4f(0);}let T=F.cam.w;var n=p/max(l*R,1e-3);let a=T*7.+1.3*l;let ca=cos(a);let sa=sin(a);let u=side(b.d.xyz);let w=cross(u,b.d.xyz);let e0=vec2f(dot(n,u),dot(n,w));n=vec3f(e0.x*ca-e0.y*sa,e0.x*sa+e0.y*ca,dot(n,b.d.xyz));
 let A=nz(n*.24+vec3f(l*.35+T*.9,0,0));let D=nz(n*.62+A.x*.1+vec3f(l*.5+T*1.3,.3,0));let x=l+.24*A.x+.14*D.x;
 let skin=exp(-sq((x-.86)/.17))*(.10+1.9*sq(smoothstep(.05,.62,D.z+.35*A.x)));let heart=exp(-sq(x/.40));let air=exp(-max(0.,l-.75)*3.4)*smoothstep(2.7,1.6,l);let m=b.k.z;
 return vec4f(cc(b.m.y)*heart*(13.+15.*m*m)+c2(b.m.y)*skin*12.+c1(b.m.y)*air*.8*(1+A.w),2.6*heart+1.1*skin)*m/R;}
// 当たった先: 面に沿って外へ押し流される冠。中心は白く、縁は筋になってちぎれる
fn crown(b:B,p:vec3f)->vec4f{let T=F.cam.w;let R=b.a.w;let h=-dot(p,b.d.xyz)/R;let q=p+b.d.xyz*h*R;let r=length(q)/R;let l=length(p)/R;if(l>6.){return vec4f(0);}let n=q/max(r*R,1e-3);
 let A=nz(n*.55+vec3f(r*.10-T*1.9,b.m.w,0));let D=nz(n*1.5+vec3f(0,r*.20-T*2.6,b.m.w)+A.x*.06);
 let H=.16*r+.075*r*r+.45*A.x*r*.35;let th=.16+.15*r;let sh=exp(-sq((h-H)/th));let str=smoothstep(.0,.62,D.z+.5*D.x);let fade=smoothstep(5.6,1.2,r+1.6*(D.y-.4));
 let hot=exp(-sq(l/.72));let m=b.k.z;let k=sh*fade*(.10+1.5*str);
 return vec4f(cc(b.m.y)*hot*30.+2.2*(mix(c1(b.m.y),c2(b.m.y),sat(str*1.4-r*.16))*1.3+cc(b.m.y)*pow(str,3.)*exp(-r*.75)*4.)*k,k*.75+hot*1.6)*m/R;}
struct O{@location(0)c:vec4f,@location(1)v:vec4f};
@fragment fn fs(i:VO)->O{let b=Q[i.n];let dir=normalize(i.w);let o=b.a.xyz-F.cam.xyz;let d=b.d.xyz;let z=textureLoad(tD,vec2i(i.p.xy),0);let zs=select(1e9,F.fx2.x/max(z,1e-9),z>0.)/max(dot(dir,F.cf.xyz),.1);let R0=b.a.w;var t0=.5;var t1=zs;
 var hal=vec3f(0);var hit=true;
 if(b.m.x<.5){ // 外のにじみ: 視線と軸がいちばん近づく所の距離だけで決まる
  let da=dot(dir,d);let oa=dot(-o,d);let dp=dir-d*da;let op=-o-d*oa;let tm=clamp(-dot(op,dp)/max(dot(dp,dp),1e-6),.5,zs);let sm=clamp(tm*da+oa,max(b.k.y,0.),max(min(b.d.w,b.k.x)-R0,0.));let tq=clamp(dot(o+d*sm,dir),.5,zs);let rho=length(dir*tq-o-d*sm)/((R0+b.m.z*sm)*3.);let h=sat(1.12-rho);
  hal=(c1(b.m.y)*.95*pow(h,6.)+c0(b.m.y)*.40*h*h*h)*b.k.z*(1-.7*sat(b.k.w))*smoothstep(2.,14.,tq);}
 if(b.m.x<.5){ // 広がる円柱と視線が交わる区間
  let g=b.m.z*1.7;let da=dot(dir,d);let oa=dot(-o,d);let dp=dir-d*da;let op=-o-d*oa;let r0=R0*1.75+g*oa;let A=dot(dp,dp)-g*g*da*da;let Bq=dot(op,dp)-g*da*r0;let C=dot(op,op)-r0*r0;let D=Bq*Bq-A*C;hit=D>0.;let s=sqrt(max(D,0.));
  if(A>1e-7){t0=max(t0,(-Bq-s)/A);t1=min(t1,(-Bq+s)/A);}else if(C>0.){let e=min(A,-1e-7);t0=max(t0,max((-Bq-s)/e,(-Bq+s)/e));}
  let ia=select(1/da,1e6,abs(da)<1e-6);let za=(-R0*.6-oa)*ia;let zb=(min(b.d.w,b.k.x)-oa)*ia;t0=max(t0,min(za,zb));t1=min(t1,max(za,zb));
 }else{let RM=R0*select(6.,2.7,b.m.x<1.5);let Bq=-dot(o,dir);let C=dot(o,o)-RM*RM;let D=Bq*Bq-C;if(D<=0.){discard;}let s=sqrt(D);t0=max(t0,-Bq-s);t1=min(t1,-Bq+s);}
 if(t1<=t0||!hit){if(lum(hal)<.0005){discard;}return O(vec4f(hal*F.fx2.y,0),vec4f(0));}
 let u=side(d);let w=cross(u,d);let j=ign(i.p.xy);let NS=select(20,32,b.m.x<.5);let rt=t1/t0;let lg=b.m.x<.5&&rt>1.6;
 if(b.m.x<.5){let da=dot(dir,d);ax=.10+.90*sqrt(max(1-da*da,0.));}
 let mid=dot(dir*(t0+t1)*.5-o,d);let beat=nz(vec3f(mid*.012-F.cam.w*1.5,.37,.61)).x*.7;
 var c=vec3f(0);var th=1.;var pv=t0;
 for(var n=0;n<NS;n++){let f1=f32(n+1)/f32(NS);let nx=select(mix(t0,t1,f1),t0*pow(rt,f1),lg);let ds=nx-pv;let p=dir*(pv+ds*j)-o;pv=nx;var g=vec4f(0);
  if(b.m.x<.5){let s=dot(p,d);g=shaft(b,p,s,vec2f(dot(p,u),dot(p,w)),beat);}else if(b.m.x<1.5){g=orb(b,p);}else{g=crown(b,p);}
  if(g.w+g.x+g.y+g.z<1e-5){continue;}let tr=exp(-g.w*ds);c+=th*g.rgb*ds*select(1.,(1-tr)/(g.w*ds),g.w*ds>1e-3);th*=tr;if(th<.012){th=0.;break;}}
 let a=1-th;c=min((c+hal*th)*F.fx2.y,vec3f(60.));return O(vec4f(c,a),vec4f(0,0,0,max(a,sat(lum(c)*.5))));}`;
export class Beam{
 constructor(R){this.R=R;R.beam=this;this.a=new Float32Array(N*F);this.n=0}
 pipes(l0){const g=this.R.g;this.b=g.buf(N*F*4,'storage');this.l=g.lay('r d');const o='one-minus-src-alpha';
  this.P=g.rend({label:'beam',code:BEAM,layouts:[l0,this.l],targets:[{format:'rgba16float',blend:{color:{srcFactor:'one',dstFactor:o},alpha:{srcFactor:'zero',dstFactor:'one'}}},{format:'rg16float',blend:{color:{srcFactor:'zero',dstFactor:o},alpha:{srcFactor:'zero',dstFactor:'one'}}}],cull:'front'})}
 begin(){this.n=0}
 // kind: 0=束 1=溜めの球 2=当たった先の冠
 put(kind,p,d,o){if(this.n>=N||!(o.R>.02)||!(o.pow>.004))return;this.a.set([...p,o.R,...d,o.L||0,o.front??1e6,o.tail??-1e6,o.pow,o.worn||0,kind,o.foe?1:0,o.grow||0,o.seed||0],this.n++*F)}
 draw(e,g0,ca,hdr,vel,dp){if(!this.n)return;const g=this.R.g;g.d.queue.writeBuffer(this.b,0,this.a,0,this.n*F);if(this.dp!==dp){this.dp=dp;this.g=g.bind(this.l,this.b,dp)}const p=e.beginRenderPass({colorAttachments:[ca(hdr,null),ca(vel,null)]});p.setPipeline(this.P);p.setBindGroup(0,g0);p.setBindGroup(1,this.g);p.draw(36,this.n);p.end()}
}
