// 敵とボスの表面。形とUVの絵はそのまま使い、物体の座標から3段の細部(大きな割れ・中くらいの凹凸・ごく細かい肌)を重ねる
import{COMMON,GB}from'./wgsl_common.js';
// ---- 細部の絵5枚を起動時に焼く。rg=傾き b=高さ a=印(割れ目・縁)。端がつながる ----
export const CRE_BAKE=/*wgsl*/`
@group(0)@binding(0)var o:texture_storage_2d_array<rgba8unorm,write>;@group(0)@binding(1)var<uniform> U:vec4f;
fn sm(a:f32,b:f32,x:f32)->f32{let t=clamp((x-a)/(b-a),0.,1.);return t*t*(3-2*t);}
fn h2(p:vec2f)->vec2f{var q=fract(vec3f(p.xyx)*vec3f(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
fn wr(c:vec2f,n:f32)->vec2f{return c-floor(c/n)*n;}
fn vn(p:vec2f,n:f32,s:f32)->f32{let q=p*n;let i=floor(q);var f=q-i;f=f*f*(3-2*f);let a=h2(wr(i,n)+s).x;let b=h2(wr(i+vec2f(1,0),n)+s).x;let c=h2(wr(i+vec2f(0,1),n)+s).x;let d=h2(wr(i+vec2f(1,1),n)+s).x;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
fn fb(p:vec2f,n:f32,s:f32)->f32{return vn(p,n,s)*.5+vn(p,n*2,s+7)*.25+vn(p,n*4,s+13)*.125+vn(p,n*8,s+29)*.0625+.03;}
// x=近い点まで y=境目まで z=その点の乱数 w=向き
fn vo(p:vec2f,n:f32,s:f32)->vec4f{let q=p*n;let i=floor(q);let f=q-i;var a=9.;var mr=vec2f(0);var mg=vec2f(0);var id=0.;for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let g=vec2f(f32(x),f32(y));let h=h2(wr(i+g,n)+s);let r=g+.12+.76*h-f;let d=dot(r,r);if(d<a){a=d;mr=r;mg=g;id=h2(wr(i+g,n)+s+51.).x;}}}
 var e=9.;for(var y=-2;y<=2;y++){for(var x=-2;x<=2;x++){let g=mg+vec2f(f32(x),f32(y));let h=h2(wr(i+g,n)+s);let r=g+.12+.76*h-f;let d=r-mr;if(dot(d,d)>1e-5){e=min(e,dot(.5*(mr+r),normalize(d)));}}}return vec4f(sqrt(a),e,id,atan2(mr.y,mr.x));}
fn H(p0:vec2f,l:i32)->vec2f{let p=fract(p0);
 let w=vec2f(fb(p,4.,3.),fb(p,4.,71.))-.5;let q=p+w*.09;
 if(l==0){ // 藤壺と肌のざらつき
  var h=fb(p,24.,5.)*.10;var m=0.;for(var k=0;k<3;k++){let n=array<f32,3>(11.,23.,47.)[k];let v=vo(p+w*.02,n,f32(k)*17.);let on=step(.45,v.z)*sm(.42,.60,fb(p,3.,11.)+.10*f32(k));let R=.24+.22*fract(v.z*7.3);let d=v.x/R;let rib=.90+.10*sin(v.w*(9.+floor(v.z*7.))+v.z*40.);let lip=.36+.10*fract(v.z*13.1);let c=pow(sm(1.05,lip,d),.75)*rib*(1-.95*sm(lip,lip*.55,d))*on;h=max(h,c*array<f32,3>(.95,.5,.24)[k]);m=max(m,on*sm(1.,.8,d));}return vec2f(h,m);}
 if(l==1){ // 骨: 太い割れ・細い割れ・小さな孔・成長の筋
  let w2=vec2f(fb(p,16.,133.),fb(p,16.,171.))-.5;let a=vo(p+w*.20+w2*.035,5.,1.);let b=vo(p+w*.13+w2*.04,14.,9.);let c=vo(p+w*.05+w2*.03,37.,23.);let k=fb(p,5.,31.);let k2=fb(p,9.,37.);let tk=.012+.085*sm(.40,.66,k2);
  let c1=(1-sm(tk*.25,tk,a.y))*sm(.40,.52,k);let c2=(1-sm(.0,.02+.06*sm(.4,.6,k2),b.y))*sm(.50,.60,fb(p,6.,47.))*.6;let c3=(1-sm(.0,.07,c.y))*sm(.54,.62,fb(p,7.,63.))*.30;let ch=sm(.0,.16,a.y);let step_=(a.z-.5)*.20*sm(.36,.50,k)*sm(0.,.05,a.y);let flk=sm(.52,.56,fb(p,11.,57.))*.10;
  let pit=vo(p,70.,3.);let pt=(1-sm(.10,.30,pit.x))*step(.55,pit.z)*sm(.44,.58,fb(p,9.,81.))*.35;let ln=vn(vec2f(p.x,p.y),64.,5.)*.05+fb(p,32.,8.)*.16;let cr=max(c1,max(c2,c3));return vec2f(.50+step_+.10*ch-flk+ln-cr*.50-pt,cr);}
 if(l==2){ // 鉄: 打ち跡・擦り傷・錆のあばた
  let a=vo(p,13.,5.);let b=vo(p,29.,15.);var h=.5+.13*(a.x*a.x)+.07*b.x*b.x+fb(p,40.,3.)*.06;var s=0.;for(var k=0;k<3;k++){let n=array<vec2f,3>(vec2f(3,160),vec2f(2,220),vec2f(5,120))[k];let u=p*n;let i=floor(u);let r=h2(wr(i,1000.)+f32(k)*9.);let f=u-i;s=max(s,step(.90,r.x)*(1-sm(.0,.5,abs(f.y-.5)))*sm(.0,.2,f.x)*sm(1.,.8,f.x));}let ru=sm(.52,.70,fb(p,7.,91.));let pt=vo(p,90.,7.);h-=s*.10;h-=ru*(1-sm(.12,.4,pt.x))*.16;return vec2f(h,max(s,ru*.8));}
 if(l==3){ // 濡れた皮膚: 深いしわ・細いしわ・毛穴
  let w2=vec2f(fb(p,12.,133.),fb(p,12.,171.))-.5;let a=vo(p+w*.22+w2*.05,8.,3.);let b=vo(p+w*.12+w2*.03,24.,13.);let c=vo(p+w*.02,61.,29.);let dp=sm(.34,.60,fb(p,5.,41.));let g=mix(1.,sm(.0,.05+.14*dp,a.y),.25+.75*dp);let g2=mix(1.,sm(.0,.18,b.y),.45+.55*sm(.36,.56,fb(p,7.,43.)));let g3=sm(.0,.22,c.y);return vec2f(.30+.36*g+.20*g2+.09*g3+fb(p,30.,3.)*.10,1-min(g,mix(1.,g2,.7)));}
 let a=vo(p,12.,3.);let b=vo(p,44.,19.);let e=sm(.0,.07,a.y);return vec2f(.35+.30*e+.10*(1-a.x)+.10*sm(.0,.15,b.y)-(1-sm(.1,.25,b.x))*.12*step(.6,b.z),1-e);}// 甲殻
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let l=i32(U.x);let N=U.y;let p=(vec2f(i.xy)+.5)/N;let e=1./N;let c=H(p,l);let gx=H(p+vec2f(e,0),l).x-H(p-vec2f(e,0),l).x;let gy=H(p+vec2f(0,e),l).x-H(p-vec2f(0,e),l).x;let k=array<f32,5>(16.,15.,20.,14.,16.)[l];textureStore(o,i.xy,l,vec4f(clamp(vec2f(-gx,-gy)*k,vec2f(-1),vec2f(1))*.5+.5,clamp(c.x,0.,1.),clamp(c.y,0.,1.)));}`;
const ST=/*wgsl*/`
struct Cr{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,g:vec4f,h:vec4f}; // g=光る量(被弾),動きの位相,口や炉の熱,焦げ  h=濡れ,1つ前の位相,乱数,動きの大きさ
struct Mt{a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f}; // a=種類,1単位が何mか,細部の強さ,- b=印の先頭,印の数,傷の先頭,傷の数 c=口,左ひれ,右ひれ,たたむ量 d=尾の上下,尾の左右,頭,姿勢あり e,f=1つ前のcとd
fn hz(x:f32,a:f32,b:f32)->f32{return smoothstep(a,b,x);}
// 一定の丸みで曲げる: 向きaに沿った長さsが、向きuへ角度fだけ曲がる。ねじれや伸びが出ない
fn arc(p:vec3f,o:vec3f,a:vec3f,u:vec3f,L:f32,f:f32,m:f32)->vec3f{let q=p-o;let s=dot(q,a);if(s<=0.||abs(f)*m<1e-4){return p;}let c=min(s,L);let g=f*m/L;let t=g*c;let h=dot(q,u);let e=s-c;return p+a*(sin(t)/g-h*sin(t)+e*cos(t)-s)+u*((1-cos(t))/g+h*cos(t)+e*sin(t)-h);}
// 大鯨の姿勢: 下あごを軸で開く、胸びれを付け根から、尾を背骨に沿って曲げる
fn pose(p0:vec3f,j:f32,c:vec4f,d:vec4f)->vec3f{var p=p0;
 if(j<0.&&c.x!=0.){let a=c.x*.62*hz(-p.z,.248,.340);let q=vec2f(p.y+.112,p.z+.250);p.y=-.112+q.x*cos(a)+q.y*sin(a);p.z=-.250+q.y*cos(a)-q.x*sin(a);}
 let x=p0.x-.005;let m=hz(abs(x),.108,.136)*(1-hz(p0.z,.17,.24));if(m>0.){let sd=sign(x);let A=normalize(vec3f(.155*sd,-.17,.19));let K=normalize(vec3f(0,0,1)-A*A.z);let u=cross(K,A)*sd;let o=vec3f(.005+.100*sd,-.155,-.105);p=arc(p,o,A,u,.26,select(c.y,c.z,sd>0.),m);p=arc(p,o,A,K,.30,c.w*.8,m);}
 let T=vec3f(0,.845,.535);let o=vec3f(.005,0,.300);p=arc(p,o,T,vec3f(0,.535,-.845),.30,d.x,1.);p=arc(p,o,T,vec3f(1,0,0),.34,d.y,1.);
 let H=vec3f(.005,-.08,-.10);p=arc(p,H,vec3f(0,0,-1),vec3f(0,1,0),.38,d.z,1.);return p;}
// 泳ぎ・羽ばたき・脈動
fn dfm(p0:vec3f,k:i32,ph:f32,am0:f32,s:f32,j:f32,c:vec4f,d:vec4f)->vec3f{var p=p0;var am=am0;if(k==0){p=pose(p0,j,c,d);am*=mix(1.,.30,d.w);}
 if(k==0){let t=hz(p.z,.17,.50);p.y+=am*(.070*t*t*sin(ph-p.z*5.)+.0035*sin(ph*.8-p.z*7.));p.x+=am*.012*t*sin(ph*.5);let w=hz(abs(p.x),.13,.27)*(1-hz(p.z,.12,.24));p.y+=am*w*.055*sin(ph*.75+.6);let b=1+.007*sin(ph*.7+p.z*9.);p=vec3f(p.x*b,p.y*b,p.z);}
 else if(k==1){let x=abs(p.x)*2.;p.y+=am*(.20*pow(x,1.7)*sin(ph-x*1.5-p.z*1.2)-.02*sin(ph));p.x*=1-.07*am*x*abs(sin(ph-x*1.5));p.x+=am*.05*hz(p.z,.1,.5)*sin(ph*.7-p.z*6.);}
 else if(k==2){let up=hz(p.y,-6.,3.);let q=sin(ph);let r=1+am*(.13*q*up);p=vec3f(p.x*r,p.y+am*(-.5*q*up),p.z*r);let d=max(0.,-p0.y-2.);p.x+=am*.055*d*sin(ph*.55+p0.y*.20+s*6.)*(1+d*.02);p.z+=am*.055*d*cos(ph*.48+p0.y*.17+s*4.)*(1+d*.02);}
 else if(k==3){let d=hz(length(p.xz),1.8,4.4);p.y+=am*.16*d*sin(ph*2.2+p.z*2.+sign(p.x)*1.6);}
 return p;}
// 胴体の節: 前後の隙間が出ないよう、1本の曲線に沿って曲げる(d=横の曲がり,縦の曲がり,先細り)
fn bnd(p:vec3f,d:vec3f)->vec3f{let k=1+d.z*p.z;return vec3f(p.x*k+.5*d.x*p.z*p.z,p.y*k+.5*d.y*p.z*p.z,p.z);}
`;
// HI=減らす前の彫刻から作った形。陰・骨と鉄の区別・色・火を頂点ごとに持つ
const BODY=(hi,disc=false)=>COMMON+GB+ST+/*wgsl*/`
@group(1)@binding(0)var<storage,read> I:array<Cr>;@group(1)@binding(1)var tA:texture_2d<f32>;@group(1)@binding(2)var tN:texture_2d<f32>;@group(1)@binding(3)var tO:texture_2d<f32>;@group(1)@binding(4)var tE:texture_2d<f32>;@group(1)@binding(5)var<uniform> U:Mt;@group(1)@binding(6)var tD:texture_2d_array<f32>;@group(1)@binding(7)var<storage,read> K:array<vec4f>;
struct VO{@builtin(position)p:vec4f,@location(0)w:vec3f,@location(1)n:vec3f,@location(2)uv:vec2f,@location(3)c:vec4f,@location(4)q:vec4f,@location(5)lp:vec3f,@location(6)ln:vec4f,@location(7)@interpolate(flat)k:u32,@location(8)vc:vec4f,@location(9)mk:vec4f};
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@location(2)uv:vec2f,${hi?'@location(3)vc:vec4f,@location(4)mk:vec4f,':''}@builtin(instance_index)k:u32)->VO{var o:VO;${hi?'o.vc=vc;o.mk=mk;':''}let M=I[k];let kd=i32(U.a.x);var P=p;var N=n.xyz;var Q=p;
 if(kd<4){let e=select(.004,.12,kd>1);let t=normalize(select(cross(N,vec3f(0,1,0)),cross(N,vec3f(1,0,0)),abs(N.y)>.8));let b=cross(N,t);P=dfm(p,kd,M.g.y,M.h.w,M.h.z,n.w,U.c,U.d);let A=dfm(p+t*e,kd,M.g.y,M.h.w,M.h.z,n.w,U.c,U.d)-P;let B=dfm(p+b*e,kd,M.g.y,M.h.w,M.h.z,n.w,U.c,U.d)-P;let c=cross(A,B);N=normalize(c*sign(dot(cross(t,b),N)+1e-9));Q=dfm(p,kd,M.h.y,M.h.w,M.h.z,n.w,U.e,U.f);}
 else if(kd==6){let d=vec3f(M.g.y,M.h.w,M.h.y);P=bnd(p,d);Q=P;N=normalize(vec3f(N.xy,N.z-p.z*dot(N.xy,d.xy)));}
 let h=vec4f(P,1);let g=vec4f(Q,1);let w=vec3f(dot(M.a,h),dot(M.b,h),dot(M.c,h));let pw=vec3f(dot(M.d,g),dot(M.e,g),dot(M.f,g));o.p=F.vp*vec4f(w,1);o.w=w;o.n=normalize(vec3f(dot(M.a.xyz,N),dot(M.b.xyz,N),dot(M.c.xyz,N)));o.uv=uv;o.c=F.vpn*vec4f(w,1);o.q=F.pvp*vec4f(pw,1);o.lp=p;o.ln=select(n,vec4f(n.xyz,abs(n.w)),kd==0);o.k=k;return o;}
struct D3{o:vec3f,h:f32,m:f32};
fn tri(l:i32,p:vec3f,n:vec3f)->D3{let gx=dpdx(p);let gy=dpdy(p);let a2=max(dot(gx,gx),1e-14);let b2=max(dot(gy,gy),1e-14);let lv=clamp(.25*log2(a2*b2)*.72+.5*log2(max(a2,b2))*.28+9.55,0.,10.);var w=max(pow(abs(n),vec3f(5.))-.012,vec3f(0.));w/=w.x+w.y+w.z+1e-5;var d:D3;if(w.x>.0){let X=textureSampleLevel(tD,sR,p.zy,l,lv);d.o+=vec3f(0,X.y*2-1,X.x*2-1)*w.x;d.h+=X.z*w.x;d.m+=X.w*w.x;}if(w.y>.0){let Y=textureSampleLevel(tD,sR,p.xz+.37,l,lv);d.o+=vec3f(Y.x*2-1,0,Y.y*2-1)*w.y;d.h+=Y.z*w.y;d.m+=Y.w*w.y;}if(w.z>.0){let Z=textureSampleLevel(tD,sR,p.xy+.71,l,lv);d.o+=vec3f(Z.x*2-1,Z.y*2-1,0)*w.z;d.h+=Z.z*w.z;d.m+=Z.w*w.z;}return d;}
fn mixD(a:D3,b:D3,k:f32)->D3{var d:D3;d.o=mix(a.o,b.o,k);d.h=mix(a.h,b.h,k);d.m=mix(a.m,b.m,k);return d;}
@group(1)@binding(8)var tVm:texture_3d<f32>;
fn n3(p:vec3f)->vec4f{let a=dpdx(p);let b=dpdy(p);return textureSampleLevel(tVm,sR,p,clamp(.5*log2(max(max(dot(a,a),dot(b,b)),1e-14))+6.1,0.,5.));}
@fragment fn fs(i:VO)->GO{let M=I[i.k];let kd=i32(U.a.x);let dist=length(i.w);let V=-i.w/dist;
 var ca=textureSample(tA,sR,i.uv);var cn=textureSample(tN,sR,i.uv);var co=textureSample(tO,sR,i.uv);var ce=textureSample(tE,sR,i.uv);let HI=${hi};
 if(HI){ca=vec4f(mix(ca.rgb,vec3f(1),i.mk.y)*i.vc.rgb*i.vc.rgb*2.*mix(2.1,1.12,i.mk.z),i.mk.z);cn=vec4f(mix(cn.xyz,vec3f(.5,.5,1.),i.mk.y),max(cn.a*(1-i.mk.y),sat(i.ln.w)));co=vec4f(mix(i.mk.x,1.,.28),mix(co.g,i.vc.a,i.mk.y),co.b,1);if(M.g.y>.5){let g=smoothstep(-20.,-52.,i.lp.z);ca=vec4f(ca.rgb*mix(vec3f(.13,.125,.13),vec3f(1),g*g),ca.a*mix(.55,1.,g));}ce=vec4f(vec3f(pow(i.mk.w,3.)*.9),1);}
 var n=normalize(i.n);
 {let m=vec3f(cn.xy*2-1,0);let dp1=dpdx(i.w);let dp2=dpdy(i.w);let d1=dpdx(i.uv);let d2=dpdy(i.uv);let a=cross(dp2,n);let b=cross(n,dp1);var T=a*d1.x+b*d2.x;var B=a*d1.y+b*d2.y;let s=sign(dot(dp1,a));let k=inverseSqrt(max(max(dot(T,T),dot(B,B)),1e-24));if(kd!=11){n=normalize(n*sqrt(max(.05,1-dot(m,m)))+(T*m.x-B*m.y)*k*s);}}
 if(dot(n,V)<-.35){n=-n;}
 let ln=normalize(i.ln.xyz);let P=i.lp*U.a.y;let near=1-smoothstep(120.,420.,dist);let sc=1/max(length(M.a.xyz),1e-6);
  // 目: 角膜の奥にある虹彩を、光の曲がりを計算して見る。まぶたは同じ球の外側に、しわの寄った皮膚で作る
 if(kd==12){let ty=M.h.z;let m3=mat3x3f(M.a.xyz,M.b.xyz,M.c.xyz);let vl=normalize(V*m3);let p=normalize(i.lp);let np=n3(p*.9+ty*3.);let nq=n3(p*2.7+ty);let lid=M.h.w;let al_=mix(.50,.62,ty);let open=1-lid;
  let yy=p.y+.10*p.x*(1-ty)*sign(M.h.x-.5);let w=sqrt(max(0.,1-p.x*p.x/.62));let edge=max(abs(yy)-al_*open*w*(.90+.10*w)-(np.r-.5)*.03,-(p.z-.22)*1.4);let sk=smoothstep(-.012,.012,edge);
  var N_=normalize(i.n);var al=vec3f(0);var r=.08;var em=0.;var ao=1.;var tr=.0;var id=.5;var wet=1.;
  if(sk<.999){let d=refract(-vl,p,1/1.36);let t=(.70-p.z)/min(d.z,-.05);let q=(p+d*t).xy/.66;let rr=length(q);let an=atan2(q.y,q.x);let inI=(1-smoothstep(.96,1.0,rr))*step(.60,p.z);
   let f1=n3(vec3f(cos(an)*2.1,sin(an)*2.1,rr*.22+ty)).r;let f2=n3(vec3f(cos(an)*5.3,sin(an)*5.3,rr*.35+ty*2.)).g;let fib=smoothstep(.30,.72,f1*.55+f2*.45);let pu=M.g.y;
   let pd=mix(length(vec2f(q.x/(.10+.32*pu),q.y/.86)),length(vec2f(q.x/.66,q.y/(.14+.30*pu))),ty)+(f2-.5)*.10;let pup=1-smoothstep(.90,1.06,pd);let col=smoothstep(.34,.62,rr+(f1-.5)*.22);
   let c0=mix(vec3f(.02,.20,.22),vec3f(.24,.10,.025),ty);let c1=mix(vec3f(.10,.46,.42),vec3f(.52,.27,.06),ty);var ir=mix(c1,c0,col)*(.35+1.1*fib)*(1-.85*smoothstep(.80,1.,rr));ir*=1-pup;
   let vn=smoothstep(.035,.0,abs(nq.g-.5))*smoothstep(.45,.60,np.b);let scl=mix(vec3f(.10,.075,.065),vec3f(.17,.12,.10),np.g)*mix(vec3f(1),vec3f(1.2,.35,.28),vn*.8)*(1-.75*smoothstep(.62,.95,length(p.xy)));
   al=mix(scl,ir,inI);em=inI*(1-pup)*(.25+fib)*(1-smoothstep(.55,1.,rr))*M.g.z;let sh=smoothstep(.0,.30,-edge);al*=.25+.75*sh;ao=.35+.65*sh;em*=.3+.7*sh;id=select(.63,.5,ty>.5);r=.05;}
  if(sk>0.){let P=p*select(4.,3.2,ty>.5);let rg=edge*26.+np.r*3.;let fo=.5+.5*sin(rg);let d=tri(3,P*.16,p);let h=d.h*.5+fo*.5;let s0=mix(vec3f(.030,.028,.027),vec3f(.060,.072,.088),ty)*(.5+.9*h);let lip=1-smoothstep(.0,.09,edge);let s1=mix(s0,mix(vec3f(.05,.02,.016),vec3f(.12,.055,.05),ty),lip*.7);al=mix(al,s1,sk);r=mix(r,.42+.2*(1-h),sk);let g=normalize(vec3f(p.x*.4,yy,0)+1e-4)*cos(rg)*.34+d.o*.55;N_=normalize(N_+normalize(vec3f(dot(M.a.xyz,g),dot(M.b.xyz,g),dot(M.c.xyz,g))+1e-6)*length(g)*sk);ao=mix(ao,.55+.45*h,sk);em*=1-sk;wet=mix(1.,.35+.6*lip,sk);tr=.3*sk;}
  if(M.g.w>0.){al=mix(al,vec3f(.012),M.g.w);r=mix(r,.9,M.g.w);em*=1-M.g.w;wet*=1-M.g.w;}
  return pack(al,ao,N_*(1+sat(wet)),r,0.,em,tr,id,vel(i.c,i.q));}
 let ns=n3(P*.013+M.h.z);let ns2=n3(P*.05+M.h.z*3.);
 // ---- 材質の割合: 骨・鉄・皮膚・甲殻 ----
 let mx=max(ca.r,max(ca.g,ca.b));var bone=0.;var iron=0.;var chit=0.;
 if(kd==0){bone=ca.a;}else if(kd==1||kd==3||kd==4){chit=1.;if(kd==1){chit=smoothstep(.02,.14,mx);}}else if(kd==5||kd==7){bone=ca.a;iron=1-bone;}else if(kd==6){let l=lum(ca.rgb);bone=smoothstep(.10,.26,l)*(1-smoothstep(.35,.6,(mx-min(ca.r,min(ca.g,ca.b)))/max(mx,.02)));iron=1-bone;}else if(kd==9){iron=1.;}else if(kd==11){bone=smoothstep(.7,.95,i.ln.w);iron=1-bone;}
 let skin=sat(1-bone-iron-chit);
 let A=select(select(4,2,iron>.5),1,bone>.5);let S=select(A,select(3,1,bone>.5),kd==0||kd==2);
 let a1=select(.055,.16,kd>4);let wp=(n3(P*.021+.4).rgb-.5)*select(3.6,1.8,kd>4);let sP=select(vec3f(1.),vec3f(1.15,1.15,.62),kd==0&&bone<.5);let Pd=(P+wp)*sP;var pz=vec3f(0);if(kd>4&&near>.01){let vl=normalize(V*mat3x3f(M.a.xyz,M.b.xyz,M.c.xyz));let vt=(vl-ln*dot(vl,ln))/max(dot(vl,ln),.38);let h0=tri(S,Pd*a1,ln).h;let h1=tri(S,Pd*a1-vt*(1-h0)*.055*near,ln).h;pz=-vt*(1-(h0+h1)*.5)*.055*near;}var d1=tri(S,Pd*a1+pz,ln);let d2=tri(S,Pd*a1*4.3+.3,ln);var d3:D3;d3.h=.5;if(near>0.){d3=tri(select(S,0,kd==0&&bone<.5),P*a1*17.+.6,ln);}
 var fz=vec3f(1.);if(kd==0){let jm=abs(i.ln.w);if(jm<.8){fz=select(vec3f(.40,.55,.60),vec3f(.05),jm<.3);}else if(bone<.5){let z0=smoothstep(.40,.58,ns2.g*.6+ns.b*.4);fz=vec3f(1.,mix(.30,1.,z0),mix(.12,.62,z0));}}var off=d1.o*.85*fz.x+d2.o*.60*fz.y+d3.o*.55*near*fz.z;var hh=d1.h*.5+d2.h*.32+mix(.5,d3.h,near)*.18;var cr=max(d1.m,d2.m*.65);if(kd>4){let k=smoothstep(.40,.66,ns.r*.45+ns2.g*.40+.45*(1-co.r));cr*=select(mix(.20,1.,k),k*.45,HI);hh=mix(hh,.62,(1-k)*.45);}
 // 藤壺: 骨の縁と背に群れる
 var bar=0.;if(kd==0){let b=tri(0,P*.085,ln);bar=b.m*smoothstep(.50,.66,ns.r*.6+ns2.g*.4+.10*bone);off=mix(off,b.o*1.5,bar);hh=mix(hh,b.h,bar);}
 let str=U.a.z*(1-.55*smoothstep(500.,1500.,dist));let wo=vec3f(dot(M.a.xyz,off),dot(M.b.xyz,off),dot(M.c.xyz,off))*sc;n=normalize(n+(wo-n*dot(wo,n))*str);
 // ---- 色 ----
 var al=ca.rgb;var ao=co.r;var r=co.g;var me=co.b;var tr=0.;var em=0.;var wh=0.;
 if(kd==11){let u=sat(i.uv.x);ao=u;al=mix(vec3f(.040,.040,.043),vec3f(.56,.50,.42),bone);r=.6;me=1-bone;}
 let cav=smoothstep(.62,.30,hh);
 {let gr0=n3(P*vec3f(.09,.09,1.1)).b;let b=mix(al,vec3f(lum(al))*vec3f(1.08,1.,.86),select(.22,select(.58,.30,HI),kd>4))*(.80+.42*hh)*mix(.86,1.12,ns.g);let dt=smoothstep(.46,.68,ns.g*.5+ns2.b*.5+.16*(1-hh)+.22*(1-co.r));let b2=mix(b,b*vec3f(.50,.40,.29),dt*.72);let b3=mix(b2,b2*1.22+vec3f(.03,.03,.027),smoothstep(.60,.74,hh)*.7);let bs=mix(b3,vec3f(.075,.080,.045),smoothstep(.58,.72,ns.b*.55+ns2.g*.45+.10*sat(ln.y))*select(.22,.50,kd==0));let chip=smoothstep(.03,.16,cr)*(1-smoothstep(.18,.42,cr));let gr_=n3(P*vec3f(.055,.055,.62)+M.h.z).r*.6+n3(P*vec3f(.16,.16,1.7)).g*.4;let ag_=select(vec3f(1),mix(vec3f(1.04,1.03,.97),vec3f(.74,.77,.80),fract(M.h.z*3.7)),kd==6);var bc=mix(bs*ag_*(.84+.32*gr_),vec3f(.030,.021,.016),smoothstep(.22,.80,cr)*.92);bc=mix(bc,bc*1.5+vec3f(.05,.045,.036),chip*.55*near);let br=clamp(.50+.34*(1-hh)+.22*(ns2.r-.5)+.14*(gr0-.5),.30,.95);
  let rs=smoothstep(.55,.74,ns2.b+cr*.15);let ic=mix(al*(.55+.75*hh),vec3f(.105,.044,.018)*(.6+.8*ns2.r),rs*.62);let ir=mix(clamp(.24+.30*(1-hh)+.16*(ns2.g-.5),.18,.6),.82,rs*.8);
  var sb=al;var sr=.58+.20*(1-hh);var scv=0.;
  if(kd==0){let L=lum(al);sb=mix(al,L*vec3f(.68,.96,1.22),mix(.50,.90,smoothstep(.02,.22,al.r-al.b)))*.80; // 青を落として濃い石板色へ
   let m1=n3(P*.034+7.).r*.6+n3(P*.11+2.).g*.4;let m2=n3(P*.24+5.).b;sb=mix(sb,sb*vec3f(.42,.44,.50),smoothstep(.50,.62,m1)*.75);sb=mix(sb,vec3f(.17,.22,.265),smoothstep(.60,.70,1-m1+(m2-.5)*.30)*.42); // 濃淡のまだら
   let q1=n3(vec3f(P.x,P.y,P.z*.45)*.016+.13);let q2=n3(vec3f(P.x*1.2,P.y,P.z*.6)*.031+.61);let fw=.0035+dist*.000022;let l1=(1-smoothstep(fw*.4,fw*1.6,abs(q1.r-.5)))*smoothstep(.50,.58,q2.g);let l2=(1-smoothstep(fw*.5,fw*2.2,abs(q2.b-.47)))*smoothstep(.54,.60,q1.g);let l3=(1-smoothstep(fw,fw*2.6,abs(q2.r-.55)))*smoothstep(.55,.62,q1.b);scv=max(l1,max(l2*.8,l3*.6)); // 古い引っかき傷
   sb=mix(sb,vec3f(.33,.37,.40),scv*.60);sr=mix(sr,.66,scv);
   let gr=smoothstep(.02,.35,bone)*(1-smoothstep(.35,.7,bone));let up=sat(ln.y*.8+.2);let ag=smoothstep(.52,.66,ns.b*.6+ns2.r*.4+.12*up)*(.35+.65*(1-hh));sb=mix(sb,vec3f(.045,.058,.038),max(gr*.7,ag*.42));sr=mix(sr,.80,ag*.7);}
  let sk=mix(sb*(.50+.85*hh)*mix(.80,1.18,ns.r),sb*vec3f(.30,.34,.38),cav*.62);
  let hc=al*(.62+.70*hh);let hr=clamp(r*.55+.12+.22*d1.m,.16,.7);
  al=bc*bone+ic*iron+sk*skin+hc*chit;r=br*bone+ir*iron+sr*skin+hr*chit;me=mix(0.,.92*(1-rs*.8),iron)+me*chit*.6;tr=.30*bone*bone+.42*skin+.10*chit;}
 al=mix(al,vec3f(.40,.37,.31)*(.55+.75*hh),bar*.9);r=mix(r,.86,bar);tr*=1-bar;ao*=mix(1.,.45+.55*smoothstep(.15,.6,hh),.85);ao*=1-cr*.35;
 // 縁の擦れ: 明るい地が出る
 let eg=smoothstep(.10,.34,cn.a)*smoothstep(.45,.75,ns2.g+hh*.2);al=mix(al,al*1.55+vec3f(.02),eg*(.5*bone+.55*iron));r=mix(r,r*.72,eg*iron);
 // 濡れ: 水が筋になって落ちる
 let sk_=textureSampleLevel(tNoise,sR,vec2f(P.x+P.z*.8,P.y*.10)*.045+vec2f(0,F.cam.w*.05),1.);var wet=smoothstep(.22,.62,M.h.x*1.25-.95*(sk_.r-.35)-.25*(1-ao)+.22*(1-hh)+.02)*sat(M.h.x*2.2)*(1-.55*bar);if(i.w.y+F.cam.y<7.){wet=max(wet,1-smoothstep(1.,7.,i.w.y+F.cam.y));}wet=wet*(1-iron*.35);al*=mix(1.,.60,wet*(.5+.5*(bone+skin)));r=mix(r,r*.55,wet);
 // 口の中: 濡れた暗い肉と、繊維の束になったひげ板。奥ほど溜めの熱で光る
 let jw=abs(i.ln.w);if(kd==0&&jw<.8){let q=n3(P*.05).r*.6+n3(P*.17+3.).g*.4;let dp=smoothstep(-.33,-.17,i.lp.z);let v1=n3(P*.045+9.);let ve=smoothstep(.030,.0,abs(v1.g-.5))*smoothstep(.42,.55,v1.b);let q2=smoothstep(.40,.60,q);let fi=n3(vec3f(P.x*1.6,P.y*.10,P.z*1.6));
  if(jw>.56){let pap=n3(P*1.3).r;let mid=1-smoothstep(.10,.34,abs(i.uv.x-.5));al=mix(vec3f(.150,.066,.070),vec3f(.066,.036,.052),q2);al=mix(al,vec3f(.175,.135,.128),mid*.45*smoothstep(.4,.6,v1.r));al*=.55+.9*smoothstep(.35,.70,pap);al=mix(al,vec3f(.075,.014,.040),ve*.5);r=.24+.26*pap;ao=mix(.95,.18,dp);}
  else if(jw>.44){al=mix(vec3f(.120,.046,.048),vec3f(.052,.023,.034),q2);al=mix(al,vec3f(.20,.128,.120),smoothstep(.58,.70,v1.r)*.55);al=mix(al,vec3f(.060,.010,.034),ve*.75);al*=(.60+.75*hh)*(1-.65*dp);r=.22+.24*q;ao=mix(.88,.13,dp);let lp_=smoothstep(mix(.05,.30,smoothstep(-.34,-.28,i.lp.z)),.0,min(i.uv.x,1-i.uv.x))*step(i.lp.z,-.2561);al=mix(al,vec3f(.040,.038,.046)*(.45+1.1*hh),lp_*.92);r=mix(r,.42,lp_);}
  else if(jw>.30){al=mix(vec3f(.150,.074,.074),vec3f(.045,.038,.048),smoothstep(.46,.60,q));al=mix(al,vec3f(.09,.015,.03),ve*.5);r=.20+.2*q;ao=.8;}
  else{let hu=fract(i.uv.x);let tt=i.uv.y;let hr_=i.uv.x>=1.;al=mix(vec3f(.040,.033,.028),vec3f(.150,.116,.074),hu*.7+.3*q)*(.45+1.1*fi.r);al=mix(al,vec3f(.235,.185,.122)*(.6+.8*fi.g),select(tt*tt*.75,.55+.4*hu,hr_));r=mix(.34,.62,select(tt,1.,hr_));ao=select(.40+.5*tt,.85,hr_);}
  tr=select(.55,.40,jw<.3);wet=select(1.,.35,jw<.3);me=0.;let th_=smoothstep(-.29,-.13,i.lp.z);let gl=M.g.z*M.g.z;let vv=n3(P*.10+vec3f(0,0,-F.cam.w*.35)).r;em=gl*(15.*th_*th_*(.10+1.5*smoothstep(.40,.66,vv))*(.30+1.5*smoothstep(.60,.30,hh)+ve)+select(1.6,.25,jw<.3)*(1-th_)*(smoothstep(.46,.30,hh)*.8+ve*1.6)*(.2+dp));}
 if(false){let q=0.;let dp=0.;if(jw>.4){let fo=.5+.5*sin(i.uv.x*96.+q*5.);al=mix(vec3f(.105,.026,.024),vec3f(.030,.010,.013),fo*.6+.3*q)*(1-.75*dp);r=.26+.20*q;ao=mix(.75,.16,dp);tr=.55;wet=1.;}else{let fi=.5+.5*sin(i.uv.x*210.+q*14.);al=mix(vec3f(.115,.092,.060),vec3f(.030,.025,.020),fi*.6+.35*i.uv.y);r=.55;ao=.55;tr=.35;wet=.5;}me=0.;let cq=smoothstep(.46,.30,hh)+pow(1-abs(2*fract(i.uv.x*9.+q*2.2)-1),4.)*(.35+q);let ho=select(.30*i.uv.y*i.uv.y*fract(i.uv.x*7.+q*3.),cq,jw>.4);em=M.g.z*M.g.z*(8.*dp*dp*(.18+ho)+.55*ho*(1-dp))+M.g.z*.01;}
 // ---- 種類ごとの光 ----
 if(kd==0&&jw>.8){let ey=min(length(i.lp-vec3f(-.0918,-.1105,-.2468)),length(i.lp-vec3f(.1026,-.1110,-.2468)))/.0150;let ek=1-smoothstep(1.2,4.6,ey);let rd_=smoothstep(.025,.11,al.r-al.b*1.7);al=mix(al,mix(vec3f(.085,.046,.046),vec3f(.045,.040,.050),smoothstep(.45,.58,ns2.r))*(.45+1.1*hh),rd_*.82);r=mix(r,.30+.25*(1-hh),rd_);if(ek>0.){al=mix(al,vec3f(.050,.058,.068)*(.45+hh),ek*.85);r=mix(r,.34,ek*.6);wet=max(wet,ek*.7);al=mix(al,vec3f(.115,.050,.046),(1-smoothstep(.95,1.35,ey))*.8);ao*=mix(1.,.45+.55*smoothstep(.9,1.25,ey),ek);}let g=lum(ce.rgb)*smoothstep(3.,6.,ey);let pu=.75+.25*sin(F.cam.w*3.1+i.lp.z*30.);em+=g*7.*pu;tr=mix(tr,.95,smoothstep(.05,.4,g));}
 if(kd==1){let e=lum(ce.rgb);em+=e*5.;}
 if(kd==2){tr=.95;let rim=pow(1-sat(abs(dot(n,V))),2.2);let co_=1-smoothstep(1.,6.5,length(i.lp-vec3f(0,1.2,0)));em+=(co_*5.5*(.65+.35*sin(M.g.y))+rim*.30);r=.22;}
 if(kd==5){em+=lum(ce.rgb)*select(9.,24.,M.g.z>.02)*(.35+M.g.z*1.4);}
 if(kd==9){let q=length(i.lp)/40.;let vl9=normalize(V*mat3x3f(M.a.xyz,M.b.xyz,M.c.xyz));let lv=ln*sign(dot(ln,vl9)+1e-5);let inn=sat(dot(lv,-normalize(i.lp-vec3f(0,-14.,0)))*1.4-.05);let tq=n3(P*.22+vec3f(0,-F.cam.w*.10,0)).r;let ht=inn*(.35+1.1*smoothstep(.35,.7,tq))*smoothstep(1.25,.35,q);em+=M.g.z*M.g.z*(22.*ht*ht+.8*ht);al*=.8;}
 if(kd==10){let q=P*2.1+M.h.z*7.;let t=F.cam.w;let a_=n3(q*.45+vec3f(0,-t*.22,t*.05)).r;let b_=n3(q*1.3+vec3f(t*.09,-t*.5,0)).g;let k=a_*.62+b_*.38;let veil=smoothstep(.40,.66,k);let fc=sat(dot(n,V));${disc?'if(M.g.z<.45&&k<.40){discard;}':''}em=M.g.z*(.8+34.*veil*veil*(.25+.75*fc*fc)+16.*pow(fc,4.))*(1.+.16*sin(t*9.+M.h.z*40.))+.10;al=vec3f(.05,.018,.010);r=.7;me=0.;}
 // 鉄の奥の熱(節・のど)
 if((kd==6||kd==11||kd==5)&&M.g.z>.01){let dk=smoothstep(.46,.12,co.r);let vein=smoothstep(.47,.30,hh)*smoothstep(.42,.78,ns2.r*.55+ns.b*.25+(1-d2.h)*.2+.10*M.g.z);let hm=dk*(.006+1.5*vein*vein)+smoothstep(.45,.95,cr)*vein*1.4;em+=iron*hm*M.g.z*M.g.z*(7.+3.*sin(F.cam.w*2.3+i.lp.z*.12+ns.r*9.));al*=mix(1.,.45,iron*dk);}
 // ---- 炉とのどの照り返し ----
 if(kd==5||kd==6||kd==11){var E=0.;for(var j=0;j<i32(U.b.y);j++){let q=K[i32(U.b.x)+j];let d=q.xyz-i.w;let r2=dot(d,d);if(r2>1600.){continue;}let l=d/sqrt(r2);let nl=sat(dot(n,l)*.85+.15);let f=q.w*(1-r2/1600.)/(r2+3.);E+=f*(nl*lum(al)*(1-me*.7)+pow(sat(dot(n,normalize(l+V))),mix(70.,8.,r))*nl*mix(.05,.5,me)*(1.1-r)*2.5);}em+=E*(.35+.65*ao);}
 // ---- 弱点と傷 ----
 let mb=i32(U.b.x);for(var j=0;j<select(0,i32(U.b.y),kd==0);j++){let q=K[mb+j*2];let s=K[mb+j*2+1];let d=length(i.lp-q.xyz)/q.w;if(d>1.7){continue;}let f=1-smoothstep(.15,1.6,d+(ns2.r-.5)*.5);
  if(kd==0&&jw<.8){continue;}let ck=max(cr,smoothstep(.52,.30,hh)*.8);let c2=smoothstep(.10,.55,cr)+smoothstep(.40,.24,hh)*.55;let hot=pow(1-smoothstep(.0,.62,d),1.6);em+=s.x*(f*f*c2*13.+hot*(2.6+7.*hh*hh+1.2*sin(F.cam.w*6.+f32(j)))+s.w*hot*(6.+16.*c2));em+=s.y*f*f*(5.+9.*pow(1-sat(dot(n,V)),1.6));wh=max(wh,s.y*f*.45);
  let bn=s.z*(1-smoothstep(.55,1.25,d+(ns2.g-.5)*.8));al=mix(al,vec3f(.014,.012,.011)*(.6+hh),bn);r=mix(r,.93,bn);tr*=1-bn;wet*=1-bn*.8;ao*=1-bn*.45*(1-smoothstep(.0,.7,d));em*=1-bn*.75;em+=bn*cr*2.6*(.6+.4*sin(F.cam.w*4.+ns.r*30.));}
 let sb=i32(U.b.z);for(var j=0;j<select(0,i32(U.b.w),kd==0);j++){let q=K[sb+j*2];let s=K[sb+j*2+1];let d=length(i.lp-q.xyz)/q.w;if(d>1.5){continue;}let e=1-smoothstep(.35,1.3,d+(ns2.r-.5)*.9);al=mix(al,vec3f(.016,.013,.012),e*.93);r=mix(r,.92,e);tr*=1-e;wet*=1-e;ao*=1-.5*e*(1-smoothstep(0.,.5,d));em+=e*s.x*(cr*16.+12.*(1-smoothstep(0.,.6,d)));}
 // 焦げて崩れる
 if(M.g.w>0.){let q=ns2.r*.6+ns.g*.4+hh*.12;let e=smoothstep(q-.10,q+.02,M.g.w*1.25);al=mix(al,vec3f(.013,.011,.010),e);r=mix(r,.92,e);me*=1-e;tr*=1-e;wet*=1-e;em+=e*(1-smoothstep(q+.02,q+.24,M.g.w*1.25))*13.*(1-.85*iron)+e*cr*3.*(1-iron);}
 if(M.g.x>.001){let sb_=kd==5||kd==6||kd==9;em+=M.g.x*(select(3.,.20,sb_)+select(13.,7.,sb_)*pow(1-sat(dot(n,V)),select(1.4,2.6,sb_)));wh=max(wh,M.g.x);}
 return pack(al,ao,n*(1+sat(wet)),r,me,em,tr,.5+.1*sat(wh),vel(i.c,i.q));}
`;
export const CRE=BODY(false),CRE_HI=BODY(true),CRE_D=BODY(false,true);
// 影。C.x=0〜2は3段の影、3はボス専用の細かい影
export const CRE_SH=COMMON+ST+/*wgsl*/`
@group(1)@binding(0)var<uniform> C:vec4u;@group(1)@binding(1)var<storage,read> I:array<Cr>;@group(1)@binding(2)var<uniform> U:Mt;
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@builtin(instance_index)k:u32)->@builtin(position)vec4f{let M=I[k];let kd=i32(U.a.x);var P=p;if(kd<4){P=dfm(p,kd,M.g.y,M.h.w,M.h.z,n.w,U.c,U.d);}else if(kd==6){P=bnd(p,vec3f(M.g.y,M.h.w,M.h.y));}let h=vec4f(P,1);let w=vec4f(dot(M.a,h),dot(M.b,h),dot(M.c,h),1);if(C.x==3u){return F.bm*w;}return F.cas[C.x]*w;}`;
// 光の計算に足す分(wgsl_light.jsから読む)
export const CRE_LIT=/*wgsl*/`
fn creGlow(e:f32,id:f32)->vec3f{if(id>.615){return vec3f(.10,.86,1.)*e+vec3f(.5)*max(e-5.,0.);}let w=sat((id-.5)*10.);let o=vec3f(1.,.26,.045)*e+vec3f(.25,.42,.20)*max(e-7.,0.)*.55;return mix(o,vec3f(1.,.90,.78)*e,w);}
fn creCon(rp:vec3f,n:vec3f,j:f32)->f32{let D=length(rp);let L=clamp(D*.035,.6,11.);var s=1.;for(var i=0;i<14;i++){let t=(f32(i)+j)/14.;let q=rp+n*(.02+D*.0009)+F.sun.xyz*L*t*t;let c=F.vpn*vec4f(q,1);let uv=vec2f(c.x/c.w*.5+.5,.5-c.y/c.w*.5);if(any(uv<vec2f(0.))||any(uv>vec2f(1.))){break;}let z=F.fx2.x/max(textureLoad(tD,vec2i(uv*F.res.xy),0),1e-7);let dz=c.w-z;if(dz>.03+D*.0008&&dz<L*.40+.4){s=min(s,smoothstep(.55,1.,t));break;}}return s;}
`;

// 雑音の絵の縮小版(8点の平均)
export const CRE_MIP=/*wgsl*/`@group(0)@binding(0)var o:texture_storage_3d<rgba8unorm,write>;@group(0)@binding(1)var t:texture_3d<f32>;
@compute @workgroup_size(4,4,4)fn main(@builtin(global_invocation_id)i:vec3u){let D=textureDimensions(o);if(any(i>=D)){return;}let k=textureDimensions(t).x/D.x;var c=vec4f(0);for(var z=0u;z<k;z++){for(var y=0u;y<k;y++){for(var x=0u;x<k;x++){c+=textureLoad(t,i*k+vec3u(x,y,z),0);}}}textureStore(o,i,c/f32(k*k*k));}`;
