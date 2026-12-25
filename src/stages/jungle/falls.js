// 滝の幕。崖のせり出した縁から落ち、機体はその裏を抜ける。水は落ちるほど速く、束になってほどける
import{COMMON}from'../../wgsl_common.js';import{FALL,at,course}from'./plan.js';import{sat,smooth,clamp}from'../../math.js';
const NS=90,NY=34,S0=FALL[0]-70,S1=FALL[1]+60;
export const W=COMMON+/*wgsl*/`
@group(1)@binding(0)var<storage,read> E:array<vec4f>;@group(1)@binding(1)var tD:texture_depth_2d;@group(1)@binding(2)var tF:texture_3d<f32>;
struct VO{@builtin(position)p:vec4f,@location(0)r:vec3f,@location(1)u:vec3f,@location(2)n:vec3f,@location(3)@interpolate(flat)k:f32};
fn P(s:f32,v:f32,k:f32)->vec4f{let x=clamp(s,0.,1.)*${NS}.;let i=i32(min(floor(x),${NS-1}.));let a=mix(E[i*2],E[i*2+1],0.);let b=E[i*2+2];let q=mix(a,b,x-f32(i));let e=mix(E[i*2+1],E[i*2+3],x-f32(i));
 // e=(外向きxz, 幕の濃さ, 落ち口の高さ)
 // q=(根元x, 縁から奥へ入る長さ, 根元z, 落ち口の高さ)。水は岩の上を縁まで滑り、縁から放たれて外へふくらむ
 let f=(q.w+7.)*pow(v,1.75);let y=q.w-f;let w=x*11.;var bul=6.*sin(w*.045+k*2.)+3.*sin(w*.13+k)+f*.055+k*5.5+1.6*sin(w*.31+F.cam.w*1.3+f*.02);bul=bul*smoothstep(0.,55.,f)-(q.y+k*3.)*exp(-f/6.);return vec4f(q.x+e.x*bul,y,q.z+e.y*bul,f);}
@vertex fn vs(@builtin(vertex_index)v:u32,@builtin(instance_index)ii:u32)->VO{var o:VO;let q=v%6u;let c=v/6u;var a=c%${NS}u;var j=c/${NS}u;if(q==1u||q==3u||q==4u){a+=1u;}if(q==2u||q==4u||q==5u){j+=1u;}let s=f32(a)/${NS}.;let t=f32(j)/${NY}.;let k=f32(ii);let w=P(s,t,k);let r=w.xyz-F.cam.xyz;o.p=F.vp*vec4f(r,1);o.r=r;o.u=vec3f(s*${(S1-S0).toFixed(1)},w.w,E[a*2u+1u].z);let d=P(s+.01,t,k).xyz-P(s-.01,t,k).xyz;o.n=normalize(cross(d,vec3f(0,1,0)));o.k=k;return o;}
@fragment fn fs(i:VO)->@location(0)vec4f{let px=vec2i(i.p.xy);let d=textureLoad(tD,px,0);let zv=dot(i.r,F.cf.xyz);let zs=select(1e9,F.fx2.x/max(d,1e-9),d>0.);let soft=sat((zs-zv)/3.);if(soft<=0.){discard;}
 let k=i.k;let D=length(i.r);let V=i.r/D;let f=max(i.u.y,.5);// 落ち始めからの秒
 let tf=sqrt(f*2./26.);let T=tf*1.6-F.cam.w*1.6;let x=i.u.x+k*37.;let wob=sin(tf*2.+x*.05)*1.2*tf*.5;
 let a=textureSampleLevel(tNoise,sR,vec2f((x+wob)*.0105,T*.055+k*.3),0.);let b=textureSampleLevel(tNoise,sR,vec2f((x+wob*1.5)*.041,T*.19),0.);let c=textureSampleLevel(tNoise,sR,vec2f((x+wob*2.)*.13,T*.42+.5),max(0.,log2(D/160.)));
 // 束: 横には細かく、縦には長い。下ほどほどけて白い霧になる
 let bun=smoothstep(.38,.60,textureSampleLevel(tNoise,sR,vec2f(x*.0046+.13,.37+k*.21),0.).r*.42+textureSampleLevel(tNoise,sR,vec2f(x*.0170+.5,.71+k*.33+T*.006),0.).g*.42+a.g*.16);let str=a.r*.36+b.g*.36+c.r*.28;let fall=sat(f/260.);let lo=mix(.40,.30,fall);
 var al=smoothstep(lo,lo+.26,str*(.62+.52*bun))*mix(.95,.62,fall)*i.u.z;let lp=(1.-smoothstep(10.,46.,f))*smoothstep(.30,.52,str*.7+bun*.35);al=max(al,.86*i.u.z*lp);/* 落ち口は、厚い水が縁を越えて曲がる */al*=soft*(1-.25*k);al*=smoothstep(8.,46.,D);if(al<.01){discard;}
 let n=normalize(i.n+vec3f(a.g-.5,b.r-.5,c.g-.5)*1.1);let th=al;let mu=sat(dot(V,F.sun.xyz));let ndl=dot(n,F.sun.xyz)*select(1.,-1.,dot(n,V)>0.);
 // 裏から日が差すと、薄い所が明るく抜ける
 let trn=pow(mu,3.)*.85*exp(-th*1.1)+.16+.22*sat(ndl)+.10*abs(ndl);let amb=textureSampleLevel(tIrr,sC,vec3f(n.x*.4,.8,n.z*.4),0.).rgb*.55;var col=(F.sunc.rgb*.30*trn*(.55+.75*str)+amb*(.55+.45*b.g))*mix(vec3f(.72,.93,1.16),vec3f(.40,.78,.86),lp*.7);
 col+=F.sunc.rgb*pow(sat(c.r*1.25-.35),6.)*.55*(1-fall);
 // 虹: 日を背にした時だけ、うっすら
 let ca=degrees(acos(clamp(dot(V,-F.sun.xyz),-1.,1.)));let rb=(ca-39.6)/3.4;if(rb>0.&&rb<1.){let h=vec3f(smoothstep(.45,.95,rb)*(1-smoothstep(.95,1.,rb)),smoothstep(.2,.5,rb)*(1-smoothstep(.55,.85,rb)),smoothstep(0.,.25,rb)*(1-smoothstep(.3,.55,rb)));col+=h*F.sunc.rgb*.05;}
 let z=log(max(zv,2.)/2.)/log(1100.);let fg=textureSampleLevel(tF,sC,vec3f(i.p.xy*F.res.zw,sat(z)),0.);col=aerial(col,i.r)*fg.a+fg.rgb;return vec4f(col*al,al);}
`;
// 落ち口: 張り出した岩の縁を探り、そのいちばん外と、上の面の高さを取る
export function lip(F){const m=course().main,c=F.newCol(),n=NS+2,D=new Float32Array(n*8),E=[],T=[],H=[],K=[];
 for(let i=0;i<n;i++){const s=S0+(S1-S0)*Math.min(i,NS)/NS,a=at(m,s);let et=null,eo=null,h=0;for(let l=-104;l<44&&et===null;l+=2){const x=a.x-a.hz*l,z=a.z+a.hx*l;F.column(x,z,c);if(!c.on)continue;h=c.hh;if(eo===null)for(let y=h-6;y>a.y+30;y-=6)if(F.density(x,y,z,c)<0){eo=l;break}if(F.density(x,h-5,z,c)<0)et=l}
  E.push(eo);T.push(et);H.push(h);K.push(eo!==null&&et!==null?1:0)}
 const sm=(A,i,q)=>{let v=0,w=0;for(let j=-q;j<=q;j++){const k=clamp(i+j,0,n-1);if(K[k]){v+=A[k];w++}}return w?v/w:null};
 for(let i=0;i<n;i++){const s=S0+(S1-S0)*Math.min(i,NS)/NS,a=at(m,s),eo=sm(E,i,2)??-52,et=sm(T,i,2)??-46,h=sm(H,i,1)??a.y+70,l=Math.min(eo-2.5,-48);let w=0;for(let j=-3;j<=3;j++)w+=K[clamp(i+j,0,n-1)]/7;const e=smooth(S0,S0+50,s)*(1-smooth(S1-50,S1,s));D.set([a.x-a.hz*l,et-l+8,a.z+a.hx*l,h-1.2,a.hz,-a.hx,w*w*e*smooth(-18,-44,eo),0],i*8)}
 return D}
export class Falls{
 constructor(R){this.R=R;const D=lip(R.F);this.b=R.g.buf(D.byteLength,'storage',D)}
 pipes(l0){const g=this.R.g;this.l=g.lay('r d 3');this.p=g.rend({label:'滝',code:W,layouts:[l0,this.l],targets:[{format:'rgba16float',blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'zero',dstFactor:'one'}}}],cull:'none'})}
 draw(e,ca,s){if(!(s>S0-2600&&s<S1+500))return;const R=this.R,q=e.beginRenderPass({colorAttachments:[ca(R.hdr,null)]});q.setPipeline(this.p);q.setBindGroup(0,R.g0);q.setBindGroup(1,R.g.bind(this.l,this.b,R.dp,R.fxI));q.draw(NS*NY*6,3);q.end()}}
