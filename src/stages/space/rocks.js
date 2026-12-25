// 岩の描画。大きな岩(plan.js の配置そのもの)・割れた破片と流星・小石の帯・遠くの岩を、1つの描画クラスで受け持つ
// 影の地図も同じ岩から作るので、見えている形と影の判定がずれない
import{COMMON,GB}from'../../wgsl_common.js';import{rocks,kindAt,near,sunmap,verts,ico,SHAPES,LONG,WR,BOSS}from'./plan.js';import{at,place}from'../track.js';import{rng,norm,cross,sub,dot,len,sat,smooth,lerp,qrot}from'../../math.js';import{n3}from'../../noise.js';import{Ring,MOON,moonVerts,shards}from'./ring.js';
const NS=SHAPES.length,DYN=220,CH=400;
const HEAD=COMMON+GB+/*wgsl*/`
@group(1)@binding(1)var tA:texture_2d_array<f32>;@group(1)@binding(2)var tN:texture_2d_array<f32>;
fn qr(q:vec4f,v:vec3f)->vec3f{return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
fn bump(n:vec3f,p:vec3f,h:f32)->vec3f{let dx=dpdx(p);let dy=dpdy(p);let r1=cross(dy,n);let r2=cross(n,dx);let det=dot(dx,r1);let g=(dpdx(h)*r1+dpdy(h)*r2)*sign(det);return normalize(abs(det)*n-clamp(g,vec3f(-1.2)*abs(det),vec3f(1.2)*abs(det)));}
fn rockC(t:f32)->vec3f{let f=fract(t);let k=floor(t);if(k==1.){return mix(vec3f(.115,.128,.138),vec3f(.150,.160,.165),f);}if(k==2.){return mix(vec3f(.118,.074,.054),vec3f(.095,.070,.062),f);}var b=mix(vec3f(.112,.108,.104),vec3f(.150,.127,.108),smoothstep(.25,.75,f));return mix(b,vec3f(.092,.102,.115),smoothstep(.80,.92,f));}
struct T3{c:vec3f,h:f32,n:vec3f};
// 3方向から貼る。物の座標で読むので、岩が回っても模様が流れない
fn tri(l:i32,p:vec3f,n:vec3f,px:vec3f,py:vec3f,sc:f32,str:f32)->T3{var w=pow(abs(n),vec3f(7.));w/=w.x+w.y+w.z;w=max(w-.07,vec3f(0));w/=w.x+w.y+w.z;var c=vec3f(0);var h=0.;var N=vec3f(0);let k=1./sc;
 if(w.x>0.){let a=textureSampleGrad(tA,sR,p.zy*k,l,px.zy*k,py.zy*k).rgb;let t=textureSampleGrad(tN,sR,p.zy*k,l,px.zy*k,py.zy*k).rgb;let q=(t.xy-.5)*2*str;c+=a*w.x;h+=t.z*w.x;N+=w.x*vec3f(n.x,n.y+q.y,n.z+q.x);}
 if(w.y>0.){let a=textureSampleGrad(tA,sR,p.xz*k+.31,l,px.xz*k,py.xz*k).rgb;let t=textureSampleGrad(tN,sR,p.xz*k+.31,l,px.xz*k,py.xz*k).rgb;let q=(t.xy-.5)*2*str;c+=a*w.y;h+=t.z*w.y;N+=w.y*vec3f(n.x+q.x,n.y,n.z+q.y);}
 if(w.z>0.){let a=textureSampleGrad(tA,sR,p.xy*k+.67,l,px.xy*k,py.xy*k).rgb;let t=textureSampleGrad(tN,sR,p.xy*k+.67,l,px.xy*k,py.xy*k).rgb;let q=(t.xy-.5)*2*str;c+=a*w.z;h+=t.z*w.z;N+=w.z*vec3f(n.x+q.x,n.y+q.y,n.z);}
 return T3(c,h,normalize(N));}
// 大きな割れ。空間を塊に分け、いちばん近い塊と次の塊の境目を割れ目にする。e=割れ目までの距離(m) j=割れ目の番号 t=塊の傾き k=塊の番号
struct Bk{e:f32,j:f32,k:f32,t:vec3f};
fn blk(p:vec3f,s:f32,sd:f32)->Bk{let u=p/s+sd;let b=floor(u-.5);var d1=9.;var d2=9.;var c1=vec3f(0);var c2=vec3f(1);var r1=vec3f(0);var r2=vec3f(0);for(var k=0;k<8;k++){let c=b+vec3f(f32(k&1),f32((k>>1)&1),f32(k>>2));let r=h33(c+sd*3.);let q=c+.5+(r-.5)*.8-u;let d=dot(q,q);if(d<d1){d2=d1;c2=c1;r2=r1;d1=d;c1=q;r1=r;}else if(d<d2){d2=d;c2=q;r2=r;}}return Bk(max(dot(.5*(c1+c2),normalize(c2-c1)),0.)*s,fract(r1.y+r2.y),r1.z,r1-.5);}
`;
// 大きな岩: 地肌2枚・割れ面の地層・くぼみの砂・大小のクレーター・明るく欠けた角
const BIG=HEAD+/*wgsl*/`
struct Ri{p:vec4f,q:vec4f,t:vec4f,pp:vec4f,pq:vec4f};
@group(1)@binding(0)var<storage,read> I:array<Ri>;
struct VO{@builtin(position)p:vec4f,@location(0)o:vec3f,@location(1)n:vec3f,@location(2)k:f32,@location(3)c:vec4f,@location(4)l:vec4f,@location(5)@interpolate(flat)t:vec4f,@location(6)@interpolate(flat)q:vec4f,@location(7)@interpolate(flat)s:f32,@location(8)r:vec3f};
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@builtin(instance_index)i:u32)->VO{var o:VO;let M=I[i];let r=qr(M.q,p*M.p.w)+(M.p.xyz-F.cam.xyz);let b=qr(M.pq,p*M.pp.w)+(M.pp.xyz-F.pcam.xyz);o.p=F.vp*vec4f(r,1);o.o=p*M.p.w;o.n=n.xyz;o.k=n.w;o.c=F.vpn*vec4f(r,1);o.l=F.pvp*vec4f(b,1);o.t=M.t;o.q=M.q;o.s=M.p.w;o.r=r;return o;}
// くぼみ。向きの強い軸の面に升目を切り、升ごとに1つ。x=高さ y=底
fn crat(p:vec3f,n:vec3f,cs:f32,sd:f32)->vec2f{let a=abs(n);var u=p.xy;if(a.x>a.y&&a.x>a.z){u=p.zy;}else if(a.y>a.z){u=p.xz;}u=u/cs+sd;let g=floor(u);var h=0.;var fl=0.;for(var k=0;k<9;k++){let c=g+vec2f(f32(k%3)-1,f32(k/3)-1);let r=h33(vec3f(c,sd));if(r.z<.45){continue;}let R=.12+.34*r.x*r.x;let d=length(u-c-.5-(r.xy-.5)*.7)/R;if(d<1.6){let b=select(.42*exp(-(d-1)*4.2),mix(-1.,.42,smoothstep(.35,1.,d)),d<1.);h+=b*R*smoothstep(1.6,1.2,d);fl=max(fl,1-smoothstep(.55,.95,d));}}return vec2f(h*cs,fl);}
// 氷の結晶面: なめらかに変わる面の向きを、柱の軸のまわりの平らな面へ吸い付かせる。xyz=面の向き w=面の番号
fn facet(g:vec3f,ax:vec3f,ph:f32,na:f32,nz:f32)->vec4f{let u=normalize(cross(ax,vec3f(.31,.2,.93)));let v=cross(ax,u);let z=dot(g,ax);let st=6.283185/na;let ia=floor((atan2(dot(g,v),dot(g,u))+ph*6.28)/st);let iz=floor(z*nz+ph*3.7);let a=(ia+.5)*st-ph*6.28;let zq=clamp((iz+.5-ph*3.7)/nz,-.96,.96);return vec4f((u*cos(a)+v*sin(a))*sqrt(1.-zq*zq)+ax*zq,fract(sin(ia*12.99+iz*78.23+ph*37.7)*4375.85));}
fn iceLeak(W:vec3f)->f32{let x=(dot(W,kSX)-kMU)*kMC-.5;let y=(dot(W,kSY)-kMV)*kMC-.5;let z=dot(W,kSN);let i=vec2i(floor(vec2f(x,y)));let f=fract(vec2f(x,y));var s=0.;for(var k=0;k<4;k++){let a=vec2i(k&1,k>>1);let t=textureLoad(tMap,clamp(i+a,vec2i(0),vec2i(textureDimensions(tMap))-1),0);let h=t.x*32.+t.y-z;s+=select(1-f.x,f.x,a.x==1)*select(1-f.y,f.y,a.y==1)*exp(-max(h-3.,0.)/26.)*smoothstep(1.,7.,h);}return s;}
@fragment fn fs(i:VO)->GO{let p=i.o;let px=dpdx(p);let py=dpdy(p);let D=length(i.r);let S=i.s;var g=normalize(i.n);var f_=normalize(cross(px,py));f_=select(f_,-f_,dot(f_,g)<0.);let nr=1-smoothstep(S*3.,S*10.+300.,D);let ice=floor(i.t.y)==1.&&S<1000.;g=normalize(g+f_*select(.35,.60,ice)*nr);
 let sd=i.t.x;let ofs=vec3f(sd*53.1,sd*-31.7,sd*17.3);let nz=textureSampleLevel(tVol,sR,p/(S*1.9)+sd*3.1,0.);let nf=textureSampleLevel(tVol,sR,p/(S*.46)+sd*7.7,0.);
 let T=clamp(S*.44,3.4,52.);let q=p+ofs;let a=tri(0,q,g,px,py,T,1.35);let b=tri(0,q*1.13+7.,g,px,py,T*2.7,1.2);let sw=smoothstep(.36,.64,nf.r+(b.h-a.h)*.5);var c=lum(mix(a.c,b.c,sw));var h=mix(a.h,b.h,sw);var N=normalize(mix(a.n,b.n,sw)+(b.n-g)*.4*(1-sw));
 // 肌の細かさは場所で変わる。なめらかな所では模様を弱め、同じ目が岩じゅうを覆わないようにする
 let cm=lum(textureSampleLevel(tA,sR,vec2f(.5),0,20.).rgb);let rg=select(smoothstep(.40,.60,nz.a*.65+nf.b*.35),1.,S>1000.);c=mix(mix(c,cm,.62),c,rg);N=normalize(mix(g,N,.38+.62*rg));
 let dn=(1-smoothstep(90.,360.,D))*(.25+.75*rg);if(dn>0.&&T>9.){let d=tri(0,q*1.7+3.,g,px,py,T*.23,.8);c*=mix(1.,lum(d.c)*4.2,.55*dn);h=mix(h,d.h,.25*dn);N=normalize(N+(d.n-g)*.65*dn);}
 // 割れ面: 個体ごとに傾いた地層が帯になって出る
 let ly0=normalize(vec3f(.3+sd,1.,-.4+sd*.7));let wp=p+(nz.rgb-.5)*S*.15+(nf.rgb-.5)*S*.045;var B=Bk(9.,0.,.5,vec3f(0));if(S<1000.&&!ice){B=blk(wp+ly0*dot(wp,ly0)*.8,S*.66,sd*13.);}
 // 塊ごとに地層の傾きと段がずれる。縞そのものは曲げない(波打たせると布や粘土に見える)
 let ly=normalize(ly0+B.t*.55);let lv=dot(p,ly)/S+B.k*.83;let cl=smoothstep(.38,.72,abs(dot(g,ly))*-1.+1.)*smoothstep(.42,.62,nz.g);let bd=textureSampleLevel(tNoise,sR,vec2f(lv*1.9+(nf.r-.5)*.022,sd),1.).r;let bf=textureSampleLevel(tNoise,sR,vec2f(lv*9.+(nf.g-.5)*.05+(h-.5)*.03,sd+.4),0.).g;
 let kd=floor(i.t.y);var base=rockC(i.t.y);
 var al=base*(.30+3.7*c);al*=mix(1.,mix(.60,1.62,smoothstep(.34,.64,bd*.6+bf*.4)),cl*.75);al*=.80+.42*nz.r;
 // 砂: くぼみに積もる。目が細かく、少し明るい
 let dust=smoothstep(-.02,-.42,i.k+(h-.5)*.5)*(1-cl*.6);let gd=tri(1,q*.9,g,px,py,T*.62,.34);al=mix(al,base*(.80+1.0*lum(gd.c)+.35*(nf.g-.5)),dust*.85);N=normalize(mix(N,gd.n,dust*.7));
 var ao=mix(.34,1.,sat(h*1.9))*mix(1.,.55,smoothstep(.0,-.7,i.k));
 // クレーター
 var ht=0.;var ck=0.;var vi=0.;
 // 大きな割れ: 地層に沿った平たい塊に割れ、塊ごとに面の傾きと明るさが違う。境目は深い影の割れ目か、白い氷の詰まった筋
 if(S<1000.&&!ice){let rb=smoothstep(.47,.58,nz.b*.7+nf.a*.3);
  let fr=1-smoothstep(S*8.,S*22.+500.,D);let op=smoothstep(.22,.40,B.j);let wd=S*(.007+.026*B.j*B.j)*(.35+1.3*nf.g)*op;ck=(1-smoothstep(wd*.35,wd+.0001,B.e))*op;vi=ck*step(.70,B.j);ck*=1-step(.70,B.j);
  let lip=op*exp(-max(B.e-wd,0.)/(S*.022));ht+=S*.020*lip-S*.030*ck+S*.010*vi;
  N=normalize(N+(B.t-g*dot(B.t,g))*.85*fr);al*=mix(1.,.72+.62*B.k,fr);
  if(rb>.01&&nr>0.){let B2=blk(wp+ly0*dot(wp,ly0)*1.6+3.,S*.20,sd*7.+4.);let w2=S*.0085*(.4+1.2*B2.j);let c2_=(1-smoothstep(w2*.3,w2,B2.e))*rb;ck=max(ck,c2_*.85*(1-vi));ht-=S*.010*c2_;N=normalize(N+(B2.t-g*dot(B2.t,g))*.80*rb*nr);al*=mix(1.,.74+.56*B2.k,rb*nr);}
  al*=1+.45*lip*(1-ck)*fr;al*=1-.80*ck;ao*=1-.72*ck;}
 if(nr>0.&&!ice){let c1=crat(p,g,S*.62,sd*9.+1.);let c2=crat(p,g,S*.19,sd*5.+3.);ht=c1.x*.55+c2.x*.50;al*=1-.26*c1.y-.20*c2.y;ao*=1-.30*max(c1.y,c2.y*.7);if(dn>0.){let c3=crat(p,g,S*.055,sd*3.+7.);ht+=c3.x*.45*dn;}N=mix(N,normalize(N+(bump(g,p,ht)-g)*1.35),nr);N=normalize(N);}
 // 欠けた角と、光を返す鉱脈
 let e=smoothstep(.22,.75,i.k+(h-.5)*.55);al=mix(al,al*1.75+vec3f(.020,.019,.018),e*.85);
 // 氷の筋: 割れ目に詰まった白い氷。鉄さびの岩では、錆を含んで黄色い
 if(vi>.003&&!ice){let iv=select(vec3f(.43,.49,.52),vec3f(.40,.34,.26),kd==2.)*(.62+.75*nf.r+.3*(h-.5));al=mix(al,iv,vi);ao=mix(ao,1.,vi*.6);}
 let vn=1-smoothstep(.0,.014,abs(nf.b-.5+(nz.a-.5)*.3));let vk=vn*smoothstep(.58,.74,nz.r)*nr*select(1.,0.,kd==1.);al=mix(al,vec3f(.34,.37,.39),vk*.5);
 var rough=mix(mix(.93,.42,vk),.30,vi*.8);var em=0.;var lk=0.;var tm=0.;var irn=0.;var bk0=.5;
 // 氷: へこみに汚れ、割れ面はなめらかで青い。鉄さび: 地金の筋と、流れたさび
 if(ice){let ax=normalize(vec3f(1.,.22*(sd-.5),.3*(sd-.4)));let qa=p-ax*dot(p,ax)*.72;let e1=blk(qa,S*.42,sd*13.);let e2=blk(qa*1.01+3.,S*.150,sd*7.+4.);let e3=blk(qa*1.03+9.,S*.050,sd*3.+8.);
  // 大きな割れ面のうち、一部だけが細かく砕けている。割れ目はまっすぐで、面ごとに向きが違う
  let k2=smoothstep(.28,.44,nz.b*.55+e1.k*.45)*(1-smoothstep(S*9.,S*24.+400.,D));let k3=smoothstep(.34,.50,nf.a*.45+e2.k*.55)*(.35+.65*k2)*(1-smoothstep(S*2.4,S*6.+140.,D));
  // 面の向きは2段で吸い付かせる。大きな塊ごとの広い面と、その上の細かい割れ面。間近では2mほどの割れ面も足す
  let q1=facet(g,ax,e1.k,7.,2.3);let q2=facet(normalize(g+(e2.t-g*dot(e2.t,g))*.5),ax,e2.k,9.,3.1);let gq=normalize(mix(mix(g,q1.xyz,.82),q2.xyz,.55*k2));let k4=(1-smoothstep(70.,230.,D))*(.30+.70*k3);var e4=Bk(9.,0.,.5,vec3f(0));if(k4>.01){e4=blk(qa*1.07+5.,clamp(S*.017,1.1,2.6),sd*5.+2.);}
  let t1=e1.t-gq*dot(e1.t,gq);let t2=e2.t-gq*dot(e2.t,gq);let t3=e3.t-gq*dot(e3.t,gq);let t4=e4.t-gq*dot(e4.t,gq);N=normalize(gq+t1*.30+t2*.70*k2+t3*1.05*k3+t4*.95*k4+(N-g)*.55);let fk=mix(q1.w,q2.w,.5*k2);
  let w1=S*.0050*(.15+2.4*nf.g*nf.g);let x1=1-smoothstep(w1*.3,w1,e1.e);let x2=(1-smoothstep(w1*.15,w1*.5,e2.e))*k2;let x3=(1-smoothstep(w1*.05,w1*.24,e3.e))*k3;let op=step(e1.j,.36)*smoothstep(.40,.56,nz.a*.6+nf.g*.4);
  ck=x1*op;let ed=max(max(x1*(1-op),exp(-max(e1.e-w1,0.)/(S*.010))*op*.5*(1-ck)),max(x2*step(.55,e2.j)*.60,x3*.30));let dk=max(x2*step(e2.j,.30),x3*.25)*smoothstep(.36,.6,nf.r);
  // 色: 澄んだ深い青と、気泡で白い氷が、割れた塊ごとに替わる。土の層は細くまっすぐ
  let bz=dot(p,ly0)/S+(e1.k-.5)*.30;let bb=textureSampleLevel(tNoise,sR,vec2f(bz*2.6+(nf.r-.5)*.012,sd+.63),0.).r;let b2=textureSampleLevel(tNoise,sR,vec2f(bz*.55,sd+.11),0.).g;bk0=bb;let tn=mix(e1.k,mix(e1.k,e2.k,.34),k2)*.36+fk*.22+e3.k*k3*.06+e4.k*k4*.06+nf.b*.34+(h-.5)*.12;
  let ic=mix(vec3f(.050,.108,.142),vec3f(.335,.415,.450),smoothstep(.20,.80,tn))*(.50+2.6*c);let dt=smoothstep(.54,.60,nz.r*.28+b2*.30+e2.k*.42*k2+e1.k*.42*(1-k2));let dl=smoothstep(.60,.66,bb)*(.35+.9*nf.g);al=mix(ic,al*vec3f(.70,.68,.66),dt*.80);al=mix(al,vec3f(.070,.062,.056)*(.5+2.6*c),sat(dl)*.72);
  let up=qr(i.q,N).y;let fs=smoothstep(.10,.80,up*1.1+(nf.g-.5)*.8+(h-.5)*.16);al=mix(al,vec3f(.40,.44,.465)*(.45+2.3*c)*(.80+.40*fk),fs*.56);al=mix(al,vec3f(.52,.57,.59),sat(ed*.75+smoothstep(.12,.5,i.k)*.40));al*=(1-.88*ck)*(1-.55*dk);ao=mix(.62,1.,sat(h*1.7))*(1-.75*ck)*(1-.4*dk)*mix(1.,.6,smoothstep(.0,-.7,i.k));
  rough=mix(mix(.13+.26*fk+.12*e3.k*k3+.10*h,.80,max(fs,dt*.8)),.55,ed*.6);
  // 日が当たる側から薄い所を抜けてくる光。厚みは影の地図(恒星から見た表面の奥行き)から測る
  lk=iceLeak(i.r+F.cam.xyz)*(1-.6*dt)*(.35+1.2*nf.r)*(.14+1.25*mix(mix(e1.k,e2.k,.65*k2),fk,.55))*(.82+.36*e4.k*k4)*(.70+.6*e3.k*k3)*(1-.75*max(dk,x3*.5));vi=ed;}
 else if(kd==2.){let ru=smoothstep(.42,.64,nf.g*.6+nz.b*.4);al*=vec3f(.74,.52,.41);al=mix(al,al*vec3f(1.5,.86,.60),ru*.8);let mt=smoothstep(.60,.72,nf.r*.6+bf*.4);al=mix(al,vec3f(.105,.095,.088),mt*.5);rough=mix(rough,.40,mt*.7);
  let u3=wp/S;let c0=h33(vec3f(B.k*7.,sd,3.))-.5;let a1=normalize(c0+vec3f(.01,.6,.2));let a2=normalize(cross(a1,vec3f(.3,.2,.9)));let a3=normalize(a1+a2*1.3);let wf=max(max(smoothstep(.62,.78,textureSampleLevel(tNoise,sR,vec2f(dot(u3,a1)*7.,.21),0.).g),smoothstep(.64,.80,textureSampleLevel(tNoise,sR,vec2f(dot(u3,a2)*7.,.57),0.).g)),smoothstep(.66,.82,textureSampleLevel(tNoise,sR,vec2f(dot(u3,a3)*6.,.83),0.).g));
  irn=smoothstep(.40,.62,B.k*.55+nz.b*.45+i.k*.35+(h-.5)*.25)*nr;al=mix(al,mix(vec3f(.052,.050,.050),vec3f(.20,.185,.165),wf*.8+.2*c*4.)*(.55+1.8*c+.5*nf.g),irn);rough=mix(rough,mix(.52,.30,wf),irn);}
 // 間近の表面: ざらつきと小さな割れ
 let d3=1-smoothstep(25.,110.,D);if(d3>0.){let t3=tri(0,q*2.3+11.,g,px,py,2.6,.9);al*=mix(1.,lum(t3.c)*4.0,.45*d3);N=normalize(N+(t3.n-g)*.55*d3);}
 // 抜けてくる光は、面の向き・ひび・土のかみ方で強さが変わる(一様に明るくすると大理石に見える)
 // 薄い所は白く、厚い所は深い青緑。割れ面と土の層が影になって透ける
 if(lk>.002){let nw=normalize(qr(i.q,N));let tr=sat(.5-.62*dot(nw,kSN));let veil=mix(1.15,.45,smoothstep(.50,.66,bk0))*(1-.7*ck)*(1+.5*vi);let gl=lk*(.10+1.5*tr*tr)*(.25+3.6*c)*veil;let lc=mix(vec3f(.016,.100,.145),vec3f(.30,.47,.51),smoothstep(.10,1.1,gl));al=mix(al,lc*(.40+2.8*c),sat(gl*.95));em=gl*1.25*(1.+1.4*F.cave[6].x);}
 // 割れた氷の月: 白い殻に長く走る赤茶けたひび。板の割れ目と、飛んだ側の中は、青い氷の層。奥はまだ熱い
 if(S>1000.){let u=p/S;let R1=length(u);let d0=u/R1;let v1=textureSampleLevel(tVol,sR,d0*.83+.31,0.);let v2=textureSampleLevel(tVol,sR,d0*2.7+.63,0.);let v3=textureSampleLevel(tVol,sR,d0*9.1+.17,0.);var li=0.;var hz=0.;
  for(var k=0;k<15;k++){let h_=h33(vec3f(f32(k)*3.7+1.,2.3,9.1));let ax=normalize(h_-.5);let m_=dot(d0,ax)-(h_.x-.5)*1.1+(v1[k%3]-.5)*.16+(v2.r-.5)*.030+(v3.g-.5)*.010;let wd=.0035+.0055*h_.y;let e_=abs(m_);li=max(li,(1-smoothstep(wd*.5,wd*1.3,e_))*(.55+.45*h_.z));hz=max(hz,(1-smoothstep(0.,wd*7.,e_))*.55*smoothstep(.36,.6,v2.g));}
  let inn=1-smoothstep(.925,.965,R1);let t5=tri(0,p*.93+11.,g,px,py,S*.17,1.3);let t6=tri(0,p*1.07+5.,g,px,py,S*.046,1.2);let c4=crat(p,g,S*.115,3.3)*smoothstep(.44,.54,v1.a);let c5=crat(p,g,S*.036,8.1)*smoothstep(.50,.62,v2.a)*.7;let c6=crat(p,g,S*.012,5.7)*smoothstep(.40,.60,v2.b)*.8;let sm=smoothstep(.43,.58,v2.g*.55+v3.g*.45);let mc=mix(lum(t5.c),.35*lum(t5.c)+.65*lum(t6.c),.12+.88*sm);
  // 殻は板に割れて、板ごとに傾き・高さ・明るさが違う。境目は深い谷で、谷の縁は白く盛り上がる
  let mp=p+(v1.rgb-.5)*S*.42+(v2.rgb-.5)*S*.030+(v3.rgb-.5)*S*.0035;let P1=blk(mp,S*.27,4.7);let P2=blk(mp*1.03+9.,S*.085,8.3);let pm=smoothstep(.46,.56,v1.b*.6+v2.a*.4);let pw=S*(.0022+.0085*P1.j*P1.j)*(.4+1.2*v3.r);let po=smoothstep(.30,.62,P1.j);let pc=(1-smoothstep(pw*.3,pw,P1.e))*po;let pl=exp(-max(P1.e-pw,0.)/(S*.009))*po*.45;let qc=(1-smoothstep(S*.0004,S*.0014,P2.e))*pm*step(.62,P2.j);
  let t1=P1.t-g*dot(P1.t,g);let t2=P2.t-g*dot(P2.t,g);N=normalize(g+(t5.n-g)*1.1*(.3+.7*sm)+(t6.n-g)*.62*(.10+.90*sm)+t1*.62+t2*.80*pm+(bump(g,p,c4.x*.85+c5.x*.5+c6.x*.25*sm+pl*S*.0010-pc*S*.0045-qc*S*.0006)-g)*.85);
  var cr=vec3f(.205,.228,.246)*(.30+3.6*mc)*(.62+.42*v2.b+.36*v3.r)*(1-.30*c4.y-.25*c5.y-.2*c6.y);ao=mix(.45,1.,sat(t5.h*.9+t6.h*.9))*(1-.35*c4.y);cr*=mix(vec3f(1.),vec3f(.60,.66,.74),smoothstep(.44,.62,v1.g*.6+v2.a*.4));cr*=(.66+.70*P1.k)*mix(1.,.74+.55*P2.k,pm);cr=mix(cr,vec3f(.36,.40,.42)*(.55+1.8*mc),pl*.34*(1-pc)*v3.g*1.6);cr*=(1-.82*pc)*(1-.55*qc);ao*=(1-.70*pc)*(1-.35*qc);cr=mix(cr,cr*vec3f(.80,.60,.48),hz);cr=mix(cr,vec3f(.085,.046,.032)*(.5+2.*mc),li*.80);
  let by=R1*46.+(v2.r-.5)*2.4+(v3.b-.5)*1.1;let st=textureSampleLevel(tNoise,sR,vec2f(by*.061,.41),0.).rg;var ib=mix(vec3f(.040,.105,.145),vec3f(.20,.32,.37),smoothstep(.36,.64,st.r*.55+st.g*.45))*(.30+3.4*mc)*(.6+.8*v3.r);
  // 割れ口: 縦に割れた面が段になって並び、薄い土の層が同じ高さで横に走る
  let P3=blk(p-d0*dot(p,d0)*.62+S*.3,S*.030,5.9);let P4=blk(p-d0*dot(p,d0)*.5+S*.7,S*.0095,2.3);let q3=(1-smoothstep(S*.0004,S*.0016,P3.e));let dl=smoothstep(.56,.63,textureSampleLevel(tNoise,sR,vec2f((R1*46.+(v3.b-.5)*.35)*.27+(P3.k-.5)*.22,.77),0.).g);ib*=(.42+1.10*P3.k)*(.72+.52*P4.k)*(1-.62*q3);ib=mix(ib,vec3f(.052,.050,.050)*(.5+2.2*mc),dl*.62);ib=mix(ib,vec3f(.34,.41,.43)*(.5+2.2*mc),smoothstep(.72,.95,P3.k)*.55);
  N=normalize(N+((P3.t-g*dot(P3.t,g))*1.15+(P4.t-g*dot(P4.t,g))*.75)*inn);
  al=mix(cr,ib,inn);tm=mix(.012,.30*smoothstep(.70,.92,R1)*(.5+.8*P3.k)*(1-.7*dl),inn);lk=0.;rough=mix(.86,.40,inn);ao*=mix(1.,.55+.45*smoothstep(.76,.93,R1),inn);
}
 // 熱: 撃たれた岩・流星は、ひびと縁から赤く光る
 if(i.t.z>.003){let hq=p+(nz.rgb-.5)*S*.34;let H1=blk(hq,S*.62,2.9);let H2=blk(hq*1.03+S,S*.24,6.7);let hw=S*(.003+.014*i.t.z);let cx=max(1-smoothstep(hw*.35,hw,H1.e),(1-smoothstep(hw*.2,hw*.6,H2.e))*.8*step(.45,H2.j));let ed=smoothstep(.0,.6,i.k+.2);let k=sat(cx*1.2+exp(-H1.e/(S*.05))*.42+ed*.22*i.t.z)*i.t.z;let km=smoothstep(.05,.24,k);al=mix(al,mix(vec3f(1.,.16,.02),vec3f(1.,.62,.24),sat(k*k*1.2)),km);em=(1.+22.*k*k)*k*km;}
 al=min(al,vec3f(.62));let w=normalize(qr(i.q,N));return pack(al,ao,w,rough,max(vk*.5,irn*.72),em,tm,0.,vel(i.c,i.l));}
`;
// 小石: 1粒ずつゆっくり回る。日なたで光り、影に入ると消えるので、影の筒の形が粒で見える
const SMALL=HEAD+/*wgsl*/`
struct Pi{p:vec4f,a:vec4f}; // a=回る軸*速さ, 色味
@group(1)@binding(0)var<storage,read> I:array<Pi>;
struct VO{@builtin(position)p:vec4f,@location(0)o:vec3f,@location(1)n:vec3f,@location(2)w:vec3f,@location(3)c:vec4f,@location(4)l:vec4f,@location(5)@interpolate(flat)t:vec2f,@location(6)r:vec3f,@location(7)k:f32};
fn rot(v:vec3f,ax:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return v*c+cross(ax,v)*s+ax*dot(ax,v)*(1-c);}
@vertex fn vs(@location(0)p:vec3f,@location(1)n:vec4f,@builtin(instance_index)i:u32)->VO{var o:VO;let M=I[i];let w=length(M.a.xyz);let ax=M.a.xyz/w;let g=F.cam.w*w+f32(i)*1.7;let a=rot(p*M.p.w,ax,g);let b=rot(p*M.p.w,ax,g-w*F.pcam.w);let r=a+(M.p.xyz-F.cam.xyz);o.p=F.vp*vec4f(r,1);o.o=p*M.p.w;o.n=n.xyz;o.w=rot(n.xyz,ax,g);o.c=F.vpn*vec4f(r,1);o.l=F.pvp*vec4f(b+(M.p.xyz-F.pcam.xyz),1);o.t=vec2f(M.a.w,M.p.w);o.r=r;o.k=n.w;return o;}
@fragment fn fs(i:VO)->GO{let S=i.t.y;let g=normalize(i.n);let px=dpdx(i.o);let py=dpdy(i.o);let T=max(S*1.15,1.2);let q=i.o+i.t.x*61.;var W=normalize(i.w);let a=abs(g);var u=q.xy;var ux=px.xy;var uy=py.xy;if(a.x>a.y&&a.x>a.z){u=q.zy;ux=px.zy;uy=py.zy;}else if(a.y>a.z){u=q.xz;ux=px.xz;uy=py.xz;}
 var c=lum(textureSampleGrad(tA,sR,u/T,0,ux/T,uy/T).rgb);var h=textureSampleGrad(tN,sR,u/T,0,ux/T,uy/T).z;var fw=normalize(cross(dpdx(i.r),dpdy(i.r)));fw=select(fw,-fw,dot(fw,W)<0.);W=normalize(W+fw*.55);
 // 6mより大きい岩: 肌がなめらかな所と荒い所に分かれ、平たい塊に割れて、塊ごとに傾きと明るさが違う
 let bg=smoothstep(4.,12.,S);var ck=0.;var vi=0.;var tn_=1.;var tl=vec3f(0);var rg=1.;if(bg>0.){let sd=fract(i.t.x*7.13);let nz=textureSampleLevel(tVol,sR,i.o/(S*1.7)+sd*5.1,0.);let nf=textureSampleLevel(tVol,sR,i.o/(S*.47)+sd*3.3,0.);rg=mix(1.,smoothstep(.42,.60,nz.a*.6+nf.b*.4),bg);let c2=lum(textureSampleGrad(tA,sR,u.yx/(T*2.9)+.4,0,ux.yx/(T*2.9),uy.yx/(T*2.9)).rgb);c=mix(c2,mix(c,c2,.35),rg);h=mix(.5,h,.25+.75*rg);
  let ly=normalize(vec3f(.5-sd,1.,sd*.8-.3));let wp=i.o+(nz.rgb-.5)*S*.40+(nf.rgb-.5)*S*.10;let B=blk(wp+ly*dot(wp,ly)*.9,S*.62,sd*19.);let op=smoothstep(.25,.42,B.j);let wd=S*(.008+.026*B.j*B.j)*(.35+1.3*nf.g)*op;ck=(1-smoothstep(wd*.35,wd+.0001,B.e))*op*bg;vi=ck*step(.74,B.j);ck*=1-step(.74,B.j);tl=B.t*1.0*bg;tn_=mix(1.,.66+.72*B.k,bg);tn_*=1+.5*op*bg*exp(-max(B.e-wd,0.)/(S*.02))*(1-ck);
  let rb=smoothstep(.49,.58,nz.b*.7+nf.a*.3)*bg;if(rb>.01){let B2=blk(wp+ly*dot(wp,ly)*1.7+3.,S*.21,sd*11.+4.);tl+=B2.t*.85*rb;tn_*=mix(1.,.72+.6*B2.k,rb);ck=max(ck,(1-smoothstep(S*.003,S*.010,B2.e))*rb*.8*(1-vi));}}
 W=normalize(W+tl-W*dot(W,tl));W=bump(W,i.r,(h-.5)*T*mix(.10,.055,bg)-ck*S*.02);
 var base=rockC(i.t.x);let kd=floor(i.t.x);if(kd==1.){base=mix(base,vec3f(.20,.24,.27),.75);}var im=0.;if(kd==2.){base*=vec3f(.62,.44,.36);im=smoothstep(.45,.62,fract(i.t.x*5.77));base=mix(base,vec3f(.062,.058,.056),im*.85);}var al=base*(.35+3.9*c)*tn_;al=mix(al,al*1.55+.02,smoothstep(.1,.45,i.k));al=mix(al*(1-.78*ck),vec3f(.42,.47,.50)*(.5+1.6*c),vi);
 return pack(min(al,vec3f(.6)),mix(.45,1.,sat(h*1.6))*(1-.65*ck),W,mix(select(mix(.92,.42,im),mix(.34,.74,bg),kd==1.),.45,vi),im*.6,0.,0.,0.,vel(i.c,i.l));}
`;
const SHB=COMMON+/*wgsl*/`struct Ri{p:vec4f,q:vec4f,t:vec4f,pp:vec4f,pq:vec4f};@group(1)@binding(0)var<storage,read> I:array<Ri>;@group(1)@binding(1)var<uniform> C:vec4u;
@vertex fn vs(@location(0)p:vec3f,@builtin(instance_index)i:u32)->@builtin(position)vec4f{let M=I[i];let v=p*M.p.w;let q=M.q;let r=v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v)+(M.p.xyz-F.cam.xyz);return F.cas[C.x]*vec4f(r,1);}
@fragment fn fs(){}`;
const SHS=COMMON+/*wgsl*/`struct Pi{p:vec4f,a:vec4f};@group(1)@binding(0)var<storage,read> I:array<Pi>;@group(1)@binding(1)var<uniform> C:vec4u;
@vertex fn vs(@location(0)p:vec3f,@builtin(instance_index)i:u32)->@builtin(position)vec4f{let M=I[i];let w=length(M.a.xyz);let ax=M.a.xyz/w;let g=F.cam.w*w+f32(i)*1.7;let v=p*M.p.w;let c=cos(g);let s=sin(g);let r=v*c+cross(ax,v)*s+ax*dot(ax,v)*(1-c)+(M.p.xyz-F.cam.xyz);return F.cas[C.x]*vec4f(r,1);}
@fragment fn fs(){}`;
// 32ビットの数を16ビットの浮動小数へ
const f32a=new Float32Array(1),u32a=new Uint32Array(f32a.buffer);const half=v=>{f32a[0]=v;const x=u32a[0],s=x>>>16&0x8000,e=(x>>>23&255)-112,m=x&0x7fffff;return e<=0?s:e>30?s|0x7bff:s|e<<10|m>>13};
// くぼみの並びが人の顔に見えた岩だけ、表面の模様の種を変える(形・置き場所・影は変えない)
const FACE={0:.41,39:.27};
export class Rocks{
 constructor(R){this.R=R;this.g=R.g;this.C=R.F.course;this.dyn=[];this.pv=new Map();this.off=0;this.hot=new Map();this.rg=new Ring(R)}
 async init(){const g=this.g,vs=[],is=[];this.M=[];let nv=0,ni=0;
  // 形 × 段。頂点=位置3f+法線とくぼみ具合 snorm8x4
  // くぼみ具合: 形をならした物との差。細かい凹凸に振り回されず、大きな稜とくぼみだけを拾う
  const FX=new Map(),flat=n=>{let v=FX.get(n);if(!v){const F=ico(n).F;v=new Uint32Array(F.length*3);for(let i=0,o=0;i<F.length;i++){const f=F[i];v[o++]=f[0];v[o++]=f[1];v[o++]=f[2]}FX.set(n,v)}return v};
  const add=(P,n)=>{const ix=flat(n),c=P.length,m=ix.length,X=new Float32Array(c*3),N=new Float64Array(c*3),k=new Float32Array(c);for(let i=0;i<c;i++){const p=P[i];X[i*3]=p[0];X[i*3+1]=p[1];X[i*3+2]=p[2]}
   for(let i=0;i<m;i+=3){const a=ix[i]*3,b=ix[i+1]*3,d=ix[i+2]*3,ux=X[b]-X[a],uy=X[b+1]-X[a+1],uz=X[b+2]-X[a+2],vx=X[d]-X[a],vy=X[d+1]-X[a+1],vz=X[d+2]-X[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(let e=0;e<3;e++){const o=ix[i+e];N[o*3]+=nx;N[o*3+1]+=ny;N[o*3+2]+=nz;k[o]++}}
   for(let i=0;i<c;i++)k[i]=1/k[i];let Q=X.slice(),A=new Float32Array(c*3);for(let t=0;t<[1,1,2,4,7,16,44,60][n];t++){A.fill(0);for(let i=0;i<m;i+=3){const a=ix[i]*3,b=ix[i+1]*3,d=ix[i+2]*3,ax=Q[a],ay=Q[a+1],az=Q[a+2],bx=Q[b],by=Q[b+1],bz=Q[b+2];A[a]+=bx;A[a+1]+=by;A[a+2]+=bz;A[b]+=Q[d];A[b+1]+=Q[d+1];A[b+2]+=Q[d+2];A[d]+=ax;A[d+1]+=ay;A[d+2]+=az}for(let i=0,o=0;i<c;i++,o+=3){const w=k[i];A[o]*=w;A[o+1]*=w;A[o+2]*=w}[Q,A]=[A,Q]}
   const b=new ArrayBuffer(c*16),fv=new Float32Array(b),s8=new Int8Array(b);for(let i=0,o=0;i<c;i++,o+=3){let x=N[o],y=N[o+1],z=N[o+2];const l=(x*X[o]+y*X[o+1]+z*X[o+2]<0?-1:1)/(Math.hypot(x,y,z)||1);x*=l;y*=l;z*=l;const h=Math.max(-1,Math.min(1,((X[o]-Q[o])*x+(X[o+1]-Q[o+1])*y+(X[o+2]-Q[o+2])*z-.012)/.040));fv[i*4]=X[o];fv[i*4+1]=X[o+1];fv[i*4+2]=X[o+2];const e=i*16+12;s8[e]=x*127;s8[e+1]=y*127;s8[e+2]=z*127;s8[e+3]=h*127}
   const o={bv:nv,fi:ni,n:m};vs.push(new Uint8Array(b));is.push(ix);nv+=c;ni+=m;return o};
  const big=new Set(rocks(this.C).filter(o=>o.R>100).map(o=>o.k));for(let k=0;k<NS;k++){const L=[];for(const n of big.has(k)?[6,5,4,3]:[5,5,4,3]){if(n===5&&L.length===1&&!big.has(k)){L.push(L[0]);continue}L.push(add(verts(k,n),n))}this.M.push(L);if(k%2)await 0}
  {const a=add(moonVerts(7),7),b=add(moonVerts(6),6);this.M.push([a,a,b,b])}
  this.P=[0,1,3,5,11,12].map(k=>[add(verts(k,2),2),add(verts(k,1),1),add(verts(k,0),0)]);
  const V=new Uint8Array(nv*16),I=new Uint32Array(ni);let o=0;for(const a of vs){V.set(a,o);o+=a.length}o=0;for(const a of is){I.set(a,o);o+=a.length}this.vb=g.buf(V.length,'vertex',V);this.ib=g.buf(I.byteLength,'index',I);
  // 動かない岩
  const Rk=this.K=[...rocks(this.C),{p:MOON.p,q:[0,0,0,1],s:MOON.R,k:NS,R:MOON.R,at:8500,ex:1},...shards(this.C)],D=this.iv=new Float32Array((Rk.length+DYN)*20);Rk.forEach((r,i)=>{const a=i*20;D.set([...r.p,r.s,...r.q,FACE[i]??(i*.618)%1,(i*.377+r.k*.13)%1+kindAt(r.at,(i*.7549)%1),0,r.id||0,...r.p,r.s,...r.q],a)});this.bI=g.buf(D.byteLength,'storage',D);
  this.pebbles();this.rg.init()}
 // 小石と遠くの岩。道のり400mごとの塊に分けて持つ
 pebbles(){const m=this.C.main,r=rng(4119),L=[],T=[];this.C4=[];const rec=(p,s,S)=>{const a=norm([r()-.5,r()-.5,r()-.5]),w=(.06+.5*r())/(1+s*.12);return[...p,s,a[0]*w,a[1]*w,a[2]*w,r()+kindAt(S,r())]};
  const push=(A,s)=>{if(!A.length)return;const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const q of A)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j])}const c=lo.map((v,j)=>(v+hi[j])/2),R=len(sub(hi,lo))/2+30;A.sort((a,b)=>a[8]-b[8]);const o={c,R,s,b:[]};for(let k=0;k<6;k++){const B=A.filter(q=>q[8]===k);o.b.push([T.length,B.length]);for(const q of B)T.push(q)}L.push(o)};
  // 赤い流星群では、薄い板と角ばった段割れを半分混ぜる
  const pk=(S,u)=>{const e=.12+.43*smooth(10900,11900,S)*(1-smooth(15800,17600,S));return u<e?4+(u/e*2|0):Math.min(3,(u-e)/(1-e)*4|0)};
  // 近い帯
  const x2=rng(733),zn=s=>s>WR[0]-300&&s<WR[1]+200?.12:s>BOSS-1200?.30:1;
  for(let s=0;s<Math.min(m.L,BOSS+14000);s+=CH){const A=[],n=Math.round((s<BOSS+1000?560:260)*zn(s));for(let i=0;i<n;i++){const S=s+r()*CH,sm=r()<.42;let l=(r()<.5?-1:1)*(sm?8+r()*150:40+560*Math.pow(r(),1.4)),v=(r()+r()-1)*(sm?110:260)-(sm?0:46)*r(),z=sm?.10+.42*r()*r():.5*Math.pow(16,Math.pow(r(),2.6));if(n3(S*.004,l*.006+9,v*.008)<-.12&&r()<.8)continue;if(z>.55&&Math.abs(l)<76+z*2&&Math.abs(v)<48+z*2){if(r()<.5)l=Math.sign(l)*(78+z*2+r()*60);else v=Math.sign(v||-1)*(50+z*2+r()*50)}const p=place(m,Math.min(S,m.L-1),l,v),q=near(this.C,p,S);if(z>.55&&q[0]<72+z*2&&Math.abs(q[1])<46+z*2)continue;const e=[...rec(p,z,q[2]),pk(q[2],r())],st=smooth(17100,17900,S);if(st>0&&x2()<st&&n3(S*.0013+3,l*.0052-v*.004,v*.011+7)<.13+.10*x2())continue;if(st>0&&z>1.2&&Math.abs(l)>130+z*4&&x2()<st*.5)e[3]=Math.min(26,z*2.1);A.push(e)}push(A,s)}
  // 遠い帯: 環の面に沿って広がる大きな岩。数で奥行きを出す
  for(let s=0;s<Math.min(m.L,BOSS+13000);s+=CH*2){const A=[],n=s<BOSS?330:150;for(let i=0;i<n;i++){const S=s+r()*CH*2,l=(r()<.5?-1:1)*(1000+5200*Math.pow(r(),1.25)),far=Math.abs(l)/6000,v=-160-420*r()+(r()+r()+r()-1.5)*(170+260*far)+(r()<.16?300*r():0),z=9*Math.pow(16,Math.pow(r(),2.4))*(.7+.9*far);if(n3(S*.0011+4,l*.0011,v*.002)<-.05&&r()<.75)continue;const p=place(m,Math.min(S,m.L-1),l,v),q=near(this.C,p,S);if(Math.hypot(q[0]/(420+z*1.3),q[1]/(150+z*1.3))<1)continue;A.push([...rec(p,z,q[2]),pk(q[2],r())])}push(A,s);L.at(-1).far=1}
  const D=new Float32Array(T.length*8);T.forEach((q,i)=>{q.length=8;D.set(q,i*8)});this.ch=L;this.np=T.length;this.bP=this.g.buf(D.byteLength,'storage',D)}
 pipes(l0,V6,gt){const g=this.g,R=this.R,VB=[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:'float32x3'},{shaderLocation:1,offset:12,format:'snorm8x4'}]}],VS=[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:'float32x3'}]}],l1=g.lay('r a a'),l2=g.lay('r u'),sh=(n,c)=>R.sh(n,c);
  this.pB=g.rend({label:'岩',code:sh('ROCK',BIG),layouts:[l0,l1],buffers:VB,targets:gt,depth:{},cull:'back'});this.pP=g.rend({label:'小石',code:sh('ROCK',SMALL),layouts:[l0,l1],buffers:VB,targets:gt,depth:{},cull:'back'});this.gB=g.bind(l1,this.bI,R.tA,R.tN);this.gP=g.bind(l1,this.bP,R.tA,R.tN);
  const sd={write:true,cmp:'less',bias:2,slope:1.8};this.sB=g.rend({label:'岩影',code:sh('ROCK',SHB),layouts:[l0,l2],buffers:VS,depth:sd,cull:'none'});this.sP=g.rend({label:'小石影',code:sh('ROCK',SHS),layouts:[l0,l2],buffers:VS,depth:sd,cull:'none'});const cu=[0,1,2].map(i=>g.buf(16,'uniform',new Uint32Array([i,0,0,0])));this.gsB=cu.map(u=>g.bind(l2,this.bI,u));this.gsP=cu.map(u=>g.bind(l2,this.bP,u));
  this.map();this.rg.pipes(l0,VB,gt,this.P);
  const cube=t=>t.createView({dimension:'cube'}),fg=s=>g.bind(R.l0,R.uF,g.lin,g.cl,g.cmp,R.tNoise,R.tVol,R.tMap,cube(R.sky),cube(R.spec),cube(R.irr),s.createView({dimension:'2d-array'}),R.uL);R.g0=fg(R.shT);R.g0s=fg(R.shD)}
 // 恒星から見た奥行きの地図を絵の側へ渡す(高い桁, 低い桁, 割れる岩の高い桁, 番号*32+低い桁)
 map(){const M=sunmap(this.C),n=M.w*M.h,t=this.g.tex(M.w,M.h,'rgba16float'),D=new Uint16Array(n*4),E=[half(-1000),0,half(-1000),0];for(let i=0;i<n;i++){const a=M.A[i],b=M.A[n+i],o=i*4;if(a<-9e5){D[o]=E[0]}else{const h=Math.floor(a/32);D[o]=half(h);D[o+1]=half(a-h*32)}if(b<-9e5){D[o+2]=E[2]}else{const h=Math.floor(b/32);D[o+2]=half(h);D[o+3]=half(M.I[i]*32+Math.min(31.9,b-h*32))}}this.g.d.queue.writeTexture({texture:t},D,{bytesPerRow:M.w*8,rowsPerImage:M.h},[M.w,M.h]);this.R.tMap=t}
 // 動く岩(破片・流星)を1コマぶん置く。k=形 heat=赤熱
 put(id,p,q,s,k,tint=.3,heat=0){if(this.dyn.length<DYN)this.dyn.push([id,p,q,s,k,tint,heat])}
 begin(e,S,vpn){const cam=S.cam.p,n0=this.K.length,D=this.iv,q=this.g.d.queue;this.cam=cam;
  // 視錐の5面(カメラからの相対)
  const m=vpn,pl=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>{const v=[0,1,2,3].map(j=>m[3+j*4]+(a?a*m[j*4]:b*m[1+j*4])),l=Math.hypot(v[0],v[1],v[2]);return v.map(x=>x/l)});this.see=(c,R)=>{const x=c[0]-cam[0],y=c[1]-cam[1],z=c[2]-cam[2];for(const a of pl)if(a[0]*x+a[1]*y+a[2]*z+a[3]<-R)return false;return true};
  for(const[i,h]of this.hot)q.writeBuffer(this.bI,(i*20+10)*4,new Float32Array([h]));
  const nx=new Map();this.dyn.forEach(([id,p,qq,s,k,t,h],i)=>{const o=this.pv.get(id)||[p,qq,s];D.set([...p,s,...qq,(+String(id).replace(/\D/g,"")*.377)%1,t,h,0,...o[0],o[2],...o[1]],(n0+i)*20);nx.set(id,[p,qq,s])});this.pv=nx;this.dn=this.dyn;this.dyn=[];if(this.dn.length)q.writeBuffer(this.bI,n0*80,D,n0*20,this.dn.length*20);
  // 見える岩と段
  const L=this.L=[];const pick=(k,p,s,i,ex)=>{const d=Math.max(1,len(sub(p,cam))-s*.8),z=s/d;L.push([d,k,z>.75?0:z>.20?1:z>.055?2:3,i,p,s,ex])};const mo=len(sub(MOON.p,cam))<MOON.lim;this.K.forEach((r,i)=>{if(r.id&&this.off>>r.id&1)return;if(r.ex?mo:len(sub(r.p,cam))<6200+r.R*12)pick(r.k,r.p,r.s*1.15,i,r.ex)});this.dn.forEach((r,i)=>pick(r[4],r[1],r[3]*1.15,n0+i));L.sort((a,b)=>a[0]-b[0]);
  this.fw=qrot(S.cam.q,[0,0,-1]);this.cc=this.ch.filter(c=>{const d=len(sub(c.c,cam))-c.R;c.d=d;return d<(c.far?9000:2300)});this.tri=0}
 geo(p){p.setVertexBuffer(0,this.vb);p.setIndexBuffer(this.ib,'uint32')}
 shadow(p,i,hit){this.geo(p);p.setPipeline(this.sB);p.setBindGroup(1,this.gsB[i]);for(const[d,k,l,j,c,s,ex]of this.L){if(ex)continue;const a=[c[0]-s,c[1]-s,c[2]-s],b=[c[0]+s,c[1]+s,c[2]+s];if(!hit(a,b))continue;const m=this.M[k][Math.max(l,i>1?2:1)];p.drawIndexed(m.n,1,m.fi,m.bv,j)}
  if(i<2){p.setPipeline(this.sP);p.setBindGroup(1,this.gsP[i]);for(const c of this.cc)if(!c.far&&c.d<(i?260:60))c.b.forEach(([o,n],k)=>{const m=this.P[k][1];if(n)p.drawIndexed(m.n,n,m.fi,m.bv,o)})}}
 gbuf(p,vpn){this.geo(p);p.setPipeline(this.pB);p.setBindGroup(1,this.gB);for(const[d,k,l,j,c,s]of this.L)if(this.see(c,s)){const m=this.M[k][l];p.drawIndexed(m.n,1,m.fi,m.bv,j);this.tri+=m.n/3}
  p.setPipeline(this.pP);p.setBindGroup(1,this.gP);for(const c of this.cc)if(this.see(c.c,c.R))c.b.forEach(([o,n],k)=>{const m=this.P[k][c.far?(c.d<2600?0:1):c.d<140?0:1];if(n){p.drawIndexed(m.n,n,m.fi,m.bv,o);this.tri+=m.n/3*n}});this.tri+=this.rg.gbuf(p,this.cam,this.fw,this.see);this.R.stats.tri+=this.tri}
}
