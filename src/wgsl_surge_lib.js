// 点火・爆発・風圧の、ほかのシェーダーへ差し込む小さな関数。ここは何も読み込まない(循環を避ける)
// F.sg: 0=段階の色,段階 1=噴射(長さ,太さ,衝撃波の間隔,芯) 2=噴射(乱れ,らせん,衝撃波の強さ,噴き上がり)
//       3=点火(ぼけ,ピントの半径,色ずれ,溜め) 4=機体の画面位置xy,進行方向の画面位置zw 5=爆発の側xy,熱,周辺の流れ 6〜11=衝撃波3つ(中心,半径)(強さ,幅,水面からの高さ,経過)
// --- 粒の計算: 機体の後流と衝撃波が煙を押す ---
export const PUSH=/*wgsl*/`
fn push(x:vec3f,ty:i32)->vec3f{if(ty==0||ty==6||ty==8||ty==9||ty==22||ty==10||ty==11){return vec3f(0);}var a=vec3f(0);let f=F.jetf.xyz;let r=x-F.jet.xyz;let al=-dot(r,f);if(F.fx2.y>.5&&al>-6.&&al<70.){let q=r+f*al;let d=length(q)+.01;let w=exp(-d*d/70.)*exp(-max(al,0.)/38.);let sd=sign(dot(q,cross(f,F.jetu.xyz)));a+=(cross(f,q/d)*sd*520.+q/d*260.*exp(-d*d/16.)+f*150.)*w;}
 for(var i=0;i<3;i++){let s=F.sg[6+i*2];let k=F.sg[7+i*2];if(k.x<=0.){continue;}let q=x-s.xyz;let d=length(q)+.01;let e=(d-s.w)/k.y;if(abs(e)<1.&&d>6.){a+=q/d*(1-e*e)*k.x*900.;}}return a;}
fn drag20(ty:i32)->vec3f{switch ty{case 20:{return vec3f(.9,-34.,30.);}case 21:{return vec3f(2.6,.8,5.);}case 22:{return vec3f(.1,0.,0.);}case 23:{return vec3f(1.5,-2.,16.);}default:{return vec3f(.2,0.,0.);}}}`;
// --- 水面: 光源の映り込みと、衝撃波の輪 ---
export const WLIT=/*wgsl*/`
fn wlit(p:vec3f,n:vec3f,v:vec3f)->vec3f{var c=vec3f(0);let N=min(i32(F.fx.w),12);for(var k=0;k<N;k++){let q=L[k].p.xyz-p;let r2=dot(q,q);let R=L[k].p.w*1.5;if(r2>R*R){continue;}let w=sat(1-r2*r2/(R*R*R*R));let l=q/sqrt(r2);let E=L[k].c.rgb*w*w/(r2+30.);let h=normalize(l+v);let nh=sat(dot(n,h));c+=E*(.012*sat(l.y)+pow(nh,90.)*1.1+pow(nh,14.)*.05);}return c;}
fn wshk(p:vec3f)->vec3f{var o=vec3f(0);for(var i=0;i<3;i++){let s=F.sg[6+i*2];let k=F.sg[7+i*2];if(k.x<=0.){continue;}let q=p.xz-s.xz;let d=length(q)+.01;let R=sqrt(max(s.w*s.w-s.y*s.y,0.));if(R<=0.){continue;}let e=(d-R)/(k.y*.8);let w=exp(-e*e)*k.x;let fd=exp(-R/160.);o+=vec3f(q/d*w*(-e)*.55,(w*.8+exp(-pow((d-R*.72)/(k.y*1.6),2.))*k.x*.30)*fd*fd);}return o;}`;
// --- 粒の絵 種類20以降: 20=冷えていく火の粉 22=空気の筋 ---
export const FS20=/*wgsl*/`
fn fs20(ty:i32,uv:vec2f,t:f32,c:vec4f,fg:f32)->vec4f{let x=pow(sat(1-abs(uv.x)),1.6);if(ty==22){let a=x*pow(sat(1-uv.y*uv.y),2.)*sin(sat(t)*PI);return vec4f(c.rgb*a*c.a*fg,0);}
 let y=pow(sat(1-abs(uv.y)),.7);let h=pow(1-t,1.3);let col=mix(vec3f(1.,.10,.02),mix(vec3f(1.,.42,.10),vec3f(1.,.86,.62),sat(h*2.4-1.4)),sat(h*1.8));return vec4f(col*c.rgb*x*y*h*c.a*(.45+.55*fg),0);}`;
// --- 帯の絵 種類20以降: 20=ビーム 21=段階の色の光の尾 ---
export const FXS=/*wgsl*/`
fn fxs(k:i32,i:VO,s:f32,f:f32)->vec4f{
 if(k==20){ // 芯・鞘・らせんの筋・外の淡い光。画素より細くなる遠方では幅を1画素に広げ、そのぶん暗くする
  let y=i.uv.y;let on=i.k.y;let tp=mix(.34,1.,smoothstep(0.,14.,y));let x=i.uv.x/tp;let ax=abs(x);let px=fwidth(i.uv.x)*.6;let T=F.cam.w;let n=textureSampleLevel(tNoise,sR,vec2f(y*.010-T*6.,x*.08+.3),0.);let n2=textureSampleLevel(tNoise,sR,vec2f(y*.05-T*14.,x*.22),0.);
  let pul=.72+.28*sin(y*.16-T*95.)+.35*exp(-pow(fract(y*.012-T*4.5)-.5,2.)*90.);let w0=.045*(.8+.5*pul)*on;let w1=sqrt(w0*w0+px*px);let core=exp(-x*x/(w1*w1))*34.*w0/w1;let wb=(n.r-.5)*.30;let sh=exp(-pow((x-wb*.4)/(.17*(.7+.5*pul)),2.))*17.*(.35+1.1*n2.g);
  var fil=0.;for(var j=0;j<3;j++){let ph=f32(j)*2.094+y*.42-T*60.;let cx=sin(ph)*(.24+.10*n.g);fil+=exp(-pow((x-cx)/(.030+px),2.))*(.35+.65*sat(cos(ph)))*step(.36,n2.r);}let ha=pow(sat(1-ax),2.4)*3.4*pul;
  return vec4f((mix(i.c.rgb,vec3f(1),.52)*core+i.c.rgb*(sh+ha)*1.25+mix(i.c.rgb,vec3f(1),.45)*fil*9.)*i.c.a*on*s,0);}
 if(k==21){let x=abs(i.uv.x);let e=pow(sat(1-x),2.4)*.6+exp(-x*x*60.)*3.2;return vec4f(mix(i.c.rgb,vec3f(1),.35*exp(-x*x*70.))*e*i.c.a*s*smoothstep(3.,12.,length(i.w)),0);}
 // 22=ミサイルの発射煙。1本の帯が時間とともに太り、ちぎれて消える
 if(k==22){let a=i.c.a;let old=1-a;let y=i.uv.y;let n=textureSampleLevel(tNoise,sR,vec2f(y*.011+i.k.y,i.k.y*2.+old*.12),0.).r-.5;let n2=textureSampleLevel(tNoise,sR,vec2f(y*.045,i.uv.x*.16+i.k.y*3.),0.).g;let n3=textureSampleLevel(tNoise,sR,vec2f(y*.13,i.uv.x*.35-i.k.y),0.).b;
  let x=i.uv.x*1.15+n*1.5*old+(n2-.5)*1.1*old;let b=sat(1-x*x);let sm=pow(b,1.2)*smoothstep(0.,.35,a)*smoothstep(.22+.30*old,.62+.25*old,n2*.6+n3*.4+b*.25)*(.62+.36*a);let p=i.w+F.cam.xyz;let ir=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb*skyVis(p);
  let c=vec3f(.46,.44,.42)*(F.sunc.rgb*farSh(p)*cloudSh(p)*.24*(1.1-.45*x)*(.5+n2)+ir*.62)+vec3f(1.,.40,.10)*7.*pow(a,14.)*b;let nr=s*smoothstep(3.,14.,length(i.w));return vec4f(c*sm*nr,sm*nr);}
 // 24=自機の弾。uv.y=末端からの距離m c.a=帯の半幅m k.y=弾の長さm。まわりを少し沈めてから光らせ、明るい空でも線が立つ
 if(k==24){let W=i.c.a;let L=max(i.k.y,.01);let y=i.uv.y;let v=sat(y/L);let mg=max(i.c.r,max(i.c.g,i.c.b));let hue=i.c.rgb/max(mg,1e-4);let deep=pow(hue,vec3f(1.9));let px=fwidth(i.uv.x)*W*.7;let T=F.cam.w;
  let d=length(vec2f(i.uv.x*W,y-clamp(y,0.,L)));let n=textureSampleLevel(tNoise,sR,vec2f(y*.021-T*7.,i.uv.x*.6+L*.1),0.);let r=W*.082*mix(.10,1.,pow(v,.9))*(.86+.30*n.r);let rp=sqrt(r*r+px*px);let dim=r/rp;let q=d/rp;
  let tl=smoothstep(0.,.62,v);let core=exp(-q*q*q*.8)*dim;let sh=exp(-pow(max(q-.45,0.)/1.75,1.4))*dim;let e=sat(1-d/W);let ha=e*e*e*e*(.35+.65*tl);
  let c=mix(hue,vec3f(1),.78)*core*(9.+17.*v*v)*(.20+.80*tl)+deep*sh*(6.5+5.*n.g)*tl+deep*ha*1.7;let nr=smoothstep(3.,16.,length(i.w));return vec4f(c*mg*s*nr,sat(sh*.55+ha*.22)*sat(mg)*tl*s*nr);}
 // 25=弾が通った跡の光。細い線が時間とともに揺れ、放電のように折れて、ちぎれて消える。c.a=残りの強さ uv.y=撃った所からの距離m
 if(k==25){let a=sat(i.c.a);let old=1-a;let y=i.uv.y;let tk=floor(F.cam.w*34.)*.371+i.k.y;let px=fwidth(i.uv.x)*.7;let n=textureSampleLevel(tNoise,sR,vec2f(y*.013+i.k.y,tk*.13),0.);let n2=textureSampleLevel(tNoise,sR,vec2f(y*.055+tk,tk*.7),0.);
  let j=((n.r-.5)*1.1+(n2.r-.5)*.75)*old*1.5;let x=i.uv.x-j;let r=mix(.13,.05,old);let rp=sqrt(r*r+px*px);let dim=r/rp;let cut=smoothstep(old*.80-.10,old*.80+.10,n2.g*.55+n.b*.45);let hue=i.c.rgb;let deep=pow(hue,vec3f(1.9));let q=x/rp;
  let b=exp(-pow((i.uv.x+j*1.7-(n2.b-.5)*.5)/(.05+px),2.))*step(.60,n.g)*smoothstep(.15,.5,old)*(1-old);let nr=s*smoothstep(4.,16.,length(i.w));
  return vec4f((mix(hue,vec3f(1),.55*a)*exp(-q*q)*dim*(1.6+9.*a*a)*cut+mix(hue,vec3f(1),.4)*b*7.+deep*pow(sat(1-abs(i.uv.x)),3.)*(.12+1.1*a*a)*cut)*sat(a*3.)*nr,0);}
 // 26=噴射の流れ。機体の後ろに残り、細い筋に裂けながら広がって消える
 if(k==26){let a=sat(i.c.a);let old=1-a;let y=i.uv.y;let T=F.cam.w;let n=textureSampleLevel(tNoise,sR,vec2f(y*.014+i.k.y,i.k.y*3.),0.).r-.5;let n2=textureSampleLevel(tNoise,sR,vec2f(y*.034+i.k.y*2.,i.uv.x*.20+old*.2),0.);let n3=textureSampleLevel(tNoise,sR,vec2f(y*.10-T*.6,i.uv.x*.55),0.).b;
  let x=i.uv.x*(1.+.2*old)+n*1.6*old+(n2.r-.5)*.8*old;let ax=abs(x);let hue=i.c.rgb;let deep=pow(hue,vec3f(1.7));let hot=pow(a,5.);let body=pow(sat(1-ax),1.6)*smoothstep(.20+.42*old,.56+.36*old,n2.g*.6+n3*.4);
  let ln=exp(-pow((x-(n2.b-.5)*.9*old)/(.10+.10*old),2.))*(.4+n3);let nr=s*smoothstep(3.,15.,length(i.w));return vec4f((deep*body*(1.3*a*a*a+.10*a)+hue*ln*(1.9*a*a*a)+mix(hue,vec3f(1),.4)*exp(-x*x*22.)*pow(a,9.)*5.)*nr,0);}
 return vec4f(0);}`;
// --- 歪み: 噴射の陽炎 ---
export const HAZE=/*wgsl*/`
fn haze(i:VO)->f32{let s=dep(i,1.);let e=pow(sat(1-i.uv.x*i.uv.x),2.);let n=textureSampleLevel(tVol,sR,vec3f(i.uv.x*.35,i.uv.y*.055-F.cam.w*2.6,F.cam.w*.9+i.k.y),0.);return (n.r-.5)*e*i.c.a*s;}`;
// --- 仕上げ: 点火のぼけの範囲。機体と進路の中心は残す ---
export const SMASK=/*wgsl*/`
fn jetPx(uv:vec2f)->f32{let zj=dot(F.jet.xyz-F.cam.xyz,F.cf.xyz);if(F.fx2.y<.5||zj<2.){return 0.;}let a=vec2f(F.out.x/F.out.y,1.);let e=length((uv-F.sg[4].xy)*a)*zj;if(e>9.){return 0.;}let d=textureLoad(tD,clamp(vec2i(uv*F.res.xy),vec2i(0),vec2i(F.res.xy)-1),0);let z=F.fx2.x/max(d,1e-7);return step(abs(z-zj),11.);}
fn smask(uv:vec2f)->f32{let s=F.sg[3];let a=vec2f(F.out.x/F.out.y,1.);let e=length((uv-F.sg[4].zw)*a);return sat(s.x*2.2)*smoothstep(s.y*.45,s.y+.16,e);}`;

// --- 機体: 噴射の光は点の光源ではなく、2本の炎の軸から受ける。後ろ側だけに限り、前の縁へは回さない ---
export const JLIT=/*wgsl*/`
fn onJet(p:vec3f)->bool{if(F.fx2.y<.5){return false;}let q=p-F.jet.xyz;let u=F.jetu.xyz;let h=dot(q,u);return dot(q,q)<90.&&abs(dot(q,cross(F.jetf.xyz,u)))<7.&&h>-2.2&&h<4.8;}
fn jsrc(k:i32)->bool{let e=L[k].p.xyz-(F.jet.xyz-F.jetf.xyz*12.5);return dot(e,e)<14.;}
const JR=1.;
// 機体の縁取り: 向こう側の空と、その場所で一番明るい向きの光が、浅い角度の面だけを細く照らす。暗い場所でも翼の形が読めるようにする
fn jrim(n:vec3f,v:vec3f,nv:f32,ao:f32)->vec3f{let k=pow(1-nv,3.2)*(.30+.70*sat(n.y*.7+.5));let a=textureSampleLevel(tIrr,sC,vec3f(0,1,0),0.).rgb+textureSampleLevel(tIrr,sC,normalize(-v+vec3f(0,.4,0)),0.).rgb;let l=max(lum(a),1e-4);return a/l*(.35*l+.10)*k*(.4+.6*ao)*JR;}
fn jlit(p:vec3f,n:vec3f,ao:f32)->vec3f{let f=F.jetf.xyz;let u=F.jetu.xyz;let r=cross(f,u);let q=p-F.jet.xyz;let b=vec3f(dot(q,r),dot(q,u),-dot(q,f));let m=vec3f(dot(n,r),dot(n,u),-dot(n,f));
 let rear=smoothstep(2.4,7.0,b.z);if(rear<=0.){return vec3f(0);}var c=0.;
 for(var i=0;i<2;i++){let a=vec3f(select(-1.28,1.28,i==1)-b.x,-.1-b.y,max(8.4-b.z,.9));let d2=dot(a,a);let l=a/sqrt(d2);let w=sat((dot(m,l)+.9)/1.9);c+=w*sqrt(w)/(d2+12.);}
 // 後ろを向いた面と、翼の後ろの縁へ向かって強くなる面の光
 let edge=pow(sat(m.z),1.5);return F.sg[0].rgb*c*rear*(.62+.25*edge)*(.35+.65*ao)*(1.5+F.sg[0].w*1.45)*(1+1.4*F.sg[2].w)*(1-.8*F.sg[3].w);}`;
