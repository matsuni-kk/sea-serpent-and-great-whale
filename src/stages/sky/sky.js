// 空と空気の色。HAZE=空気遠近(雲・物・空で同じ式) SKY=焼き込む空(遠くの積乱雲まで) shader()=共通の描画の差し替え
import{SUN,course}from'./plan.js';import{maps,CELL}from'./cloud.js';import{MAT}from'./mats.js';
const n=x=>{const s=String(+(+x).toFixed(6));return/[.e]/.test(s)?s:s+'.'},v3=a=>`vec3f(${a.map(n).join(',')})`;
// z=(嵐の暗さ, 夕焼けの深さ, 高さの補正, 予備)
export const HAZE=/*wgsl*/`
const kS=${v3(SUN)};
fn hazeT(d:f32)->f32{return exp(-max(d-150.,0.)/15000.);}
fn hazeC(rd:vec3f,z:vec4f)->vec3f{let mu=dot(normalize(vec3f(rd.x,0.,rd.z)),normalize(vec3f(kS.x,0.,kS.z)));let k=sat(mu*.5+.5);var c=mix(vec3f(.62,.52,.66),vec3f(1.45,.92,.62),smoothstep(.25,.80,k));c=mix(c,vec3f(4.6,2.35,.92),pow(k,9.));c=mix(c,c*vec3f(1.10,.80,.62),z.y);return mix(c,vec3f(.052,.072,.118),z.x);}
`;
const SKYF=/*wgsl*/`
fn skyG(d:vec3f)->vec3f{let y=max(d.y,0.);let h=normalize(vec3f(d.x,0.,d.z)+vec3f(1e-5,0,0));let mu=dot(h,normalize(vec3f(kS.x,0.,kS.z)));let k=clamp(mu*.5+.5,0.,1.);let m3=dot(d,kS);
 var lo=mix(vec3f(.62,.52,.66),vec3f(1.45,.92,.62),smoothstep(.25,.80,k));lo=mix(lo,vec3f(4.6,2.35,.92),pow(k,9.));let md=mix(vec3f(.40,.42,.66),vec3f(.86,.72,.72),smoothstep(.3,1.,k));let zn=vec3f(.095,.165,.40);
 var c=mix(lo,md,smoothstep(.0,.16,y));c=mix(c,vec3f(.24,.34,.62),smoothstep(.10,.38,y));c=mix(c,zn,smoothstep(.30,.95,y));
 let a=acos(clamp(m3,-1.,1.));c+=vec3f(1.,.56,.20)*(6.5*exp(-a*9.)+1.3*exp(-a*3.0));return c;}
`;
// 焼き込む空: 段々の空の色 + 流れる巻雲 + 地平に並ぶ積乱雲(かなとこ雲つき)
const BAKE=/*wgsl*/`
const kS=${v3(SUN)};
${SKYF}
// 地平の積乱雲: 立体のもこもこを、光の筋に沿って厚みまで足し合わせる。幹と、風下へ流れて薄れる頂(かなとこ)。(方位, 幅, 高さ, 遠さ)。焼き込みなので、遊ぶ間の重さは増えない
// p: 雲の幅を1とした位置(x=横, y=高さ/幅, z=手前)。hy=雲の高さ/幅
fn anD(p:vec3f,hy:f32,k:f32,fine:bool)->f32{let v=p.y/hy;let o=vec3f(k*.37,k*.61,k*.13);
 let an=fract(k*.41+.2);/* かなとこの強さ。0に近い雲は丸い頂 */let w=mix(1.04,.60,smoothstep(0.,.55,v))+.42*an*smoothstep(.66,.95,v)+.13*sin(v*6.+k*2.3);let c=vec2f(p.x-.24*sin(v*3.3+k),p.z);let a=textureSampleLevel(tV,s,p*.21+o,0.);let b=textureSampleLevel(tV,s,p*.55+o,0.);
 var e=(w-length(c))+(a.g-.5)*1.15+(b.g-.5)*.52;e=min(e,(hy*(1.02+.34*(a.g-.5)+.10*(b.g-.5))-mix(.62,.14,an)*c.x*c.x-.10*c.y*c.y-p.y)*1.1);
 if(fine){let q=textureSampleLevel(tV,s,p*1.55+o,0.);e+=(q.g-.5)*.22;}return clamp(e*5.5,0.,1.);}
fn anv(d:vec3f,c0:vec3f)->vec3f{var c=c0;let az=atan2(d.z,d.x);let el=asin(clamp(d.y,-1.,1.));let sz=atan2(kS.z,kS.x);let P=array<vec4f,8>(vec4f(.18,.115,.175,.42),vec4f(.62,.150,.235,.30),vec4f(-1.12,.170,.250,.34),vec4f(1.42,.185,.265,.26),vec4f(2.15,.150,.205,.38),vec4f(2.95,.200,.280,.30),vec4f(-2.35,.160,.220,.36),vec4f(-.20,.060,.085,.62));
 for(var i=0;i<8;i++){let q=P[i];let kk=f32(i)*1.7;var dx=az-q.x;dx-=6.28318*floor(dx/6.28318+.5);if(abs(dx)>q.y*4.||el>q.z*1.3||el<-.06){continue;}
  let near=pow(clamp(cos(az-sz)*.5+.5,0.,1.),3.);let sh=mix(vec3f(.20,.23,.40),vec3f(.62,.36,.34),near);let li=mix(vec3f(2.3,1.45,.95),vec3f(3.9,2.2,1.05),near);let L=normalize(vec3f(sin(sz-q.x),.26,-cos(sz-q.x)));let far=q.w+(1.-q.w)*.75*(1.-smoothstep(-.02,.075,el));
  // 頂の広がり: 風下へ長く、先ほど薄い筋になる
  let sd=select(-1.,1.,fract(kk*.73)>.5);let x=dx*sd/q.y;let A=select(1.7,3.4,x>0.);let ax=abs(x)/A;let n1=textureSampleLevel(tN,s,vec2f(dx*.9,el*5.)/q.y*.16+kk*.37,0.);let n2=textureSampleLevel(tN,s,vec2f(dx*1.3,el*9.)/q.y*.42+n1.rg*.10+kk*.61,0.);
  let T=q.z*(.030+.17*pow(max(1.-ax,0.),1.2));let yy=(el-q.z*(.86+.07*ax)-(n1.r-.5)*q.z*.10)/T;let fb=smoothstep(.22+.42*ax,.62+.30*ax,n2.r*.6+n1.g*.5);let va=smoothstep(-1.,-.1,yy)*(1.-smoothstep(.1,1.1,yy))*(1.-smoothstep(.55,1.,ax))*fb*.88*smoothstep(.15,.6,fract(kk*.41+.2));
  var ka=mix(sh*1.15,li*.80,smoothstep(-.7,.8,yy+(n2.g-.5)*1.6));ka=mix(ka,c0,far);c=mix(c,ka,va);
  if(abs(dx)>q.y*1.9){continue;}let hy=q.z/q.y;var Tr=1.;var S=vec3f(0);let ds=3.4/48.;
  for(var j=0;j<48;j++){let p=vec3f(dx/q.y,el/q.y,1.7-(f32(j)+.5)*ds);let e=anD(p,hy,kk,true);if(e<=.003){continue;}
   var o=0.;for(var m=0;m<6;m++){let g=.05*exp2(f32(m)*.75);o+=anD(p+L*g*1.6,hy,kk,m<2)*g;}let v=clamp(p.y/hy,0.,1.);
   let l=exp(-o*5.5)*.80+exp(-o*1.3)*.24;let up=anD(p+vec3f(0.,.22,0.),hy,kk,false);
   let k=sh*(.42+.40*v+.42*(1.-up))+li*l*(1.-.55*exp(-e*3.));let a=1.-exp(-e*ds*13.);S+=Tr*a*k;Tr*=1.-a;if(Tr<.01){break;}}
  if(Tr<.995){let k=S/(1.-Tr);c=mix(c,mix(k,c0,far),1.-Tr);}}return c;}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;let f=u32(U[1].y);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);var c=skyG(d);let m3=dot(d,kS);
 if(d.y>.015){let t=1./d.y;let u=d.xz*t;let a=textureSampleLevel(tN,s,u*vec2f(.050,.021)+.2,0.);let b=textureSampleLevel(tN,s,u*vec2f(.23,.071)+a.rg*.35,0.);let e=textureSampleLevel(tN,s,u*vec2f(.9,.22)+b.rg*.30,0.);let k=smoothstep(.50,.84,a.r*.55+b.g*.35+e.r*.16)*smoothstep(.02,.16,d.y)*.62;let g=mix(vec3f(1.25,.60,.44),vec3f(3.4,1.9,.95),pow(clamp(m3*.5+.5,0.,1.),5.));c=mix(c,g,k*(.55+.45*e.g));}
 c=anv(d,c);
 if(d.y<0.){let k=smoothstep(0.,-.30,d.y);c=mix(c,mix(vec3f(.42,.40,.58),vec3f(1.7,1.0,.60),pow(clamp(dot(normalize(vec3f(d.x,0,d.z)),normalize(vec3f(kS.x,0,kS.z)))*.5+.5,0.,1.),3.)),k);}
 textureStore(o,i.xy,f,vec4f(min(c,vec3f(400.)),1));}`;
const LZ=/*wgsl*/`fn zU()->vec4f{return vec4f(F.cave[0].x,F.cave[0].y,F.cave[0].z,0.);}`;
export function shader(name,c,{swap,rep,has}){const M=maps(course());
 if(has(c,'cloudSh'))c=swap(c,'cloudSh',`const MO_=vec2f(${n(M.x0)},${n(M.z0)});const MI_=vec2f(${1/(M.w*CELL)},${1/(M.h*CELL)});
fn cloudSh(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,(p.xz-MO_)*MI_,0.);return smoothstep(-40.,60.,p.y-m.y);}`);
 if(has(c,'cave'))c=swap(c,'cave','fn cave(p:vec3f)->f32{return 0.;}');
 if(has(c,'farSh'))c=swap(c,'farSh','fn farSh(p:vec3f)->f32{return 1.;}');
 if(has(c,'skyVis'))c=swap(c,'skyVis',`fn skyVis(p:vec3f)->f32{let m=textureSampleLevel(tMap,sC,(p.xz-MO_)*MI_,0.);return mix(.07,1.,exp(-max(m.x-p.y-20.,0.)/210.));}`);
 if(has(c,'aerial'))c=swap(c,'aerial',LZ+HAZE+'fn aerial(col:vec3f,rp:vec3f)->vec3f{let d=length(rp);let T=hazeT(d);return col*T+hazeC(rp/max(d,.001),zU())*(1-T);}');
 if(name==='BAKE_SKY')c=swap(c,'main',BAKE);
 // 霧は前のコマと混ぜ続けるので、数でない値が1度入ると画面全体が白く壊れたまま戻らない。書く直前に捨てる
 if(name==='FROX'){c=swap(c,'dens','fn dens(p:vec3f,cv:f32)->f32{return .000010;}');c=rep(c,'textureStore(o,i,v);','if(any((bitcast<vec4u>(v)&vec4u(0x7f800000u))==vec4u(0x7f800000u))){v=vec4f(0.,0.,0.,.000010);}textureStore(o,i,v);');}
 if(name==='LIGHT'){c=swap(c,'bounceK','fn bounceK(p:vec3f)->vec3f{return vec3f(.020,.015,.012);}');
  c=swap(c,'skyCol',`fn skyCol(dir:vec3f,uv:vec2f)->vec3f{let z=zU();var c=textureSampleLevel(tSky,sC,dir,0.).rgb;let mu=dot(dir,kS);let a=acos(clamp(mu,-1.,1.));c+=F.sunc.rgb*(46.*smoothstep(.0098,.0078,a)+.9*exp(-a*70.));c=mix(c,c*vec3f(1.12,.80,.62),z.y);c=mix(c,vec3f(.02,.028,.045),z.x*.96);let f=fog(uv,2100.);return c*f.a+f.rgb;}`)}
 if(name==='PROPS'){c=rep(c,'@fragment fn fs(i:VO)->GO{',MAT+'@fragment fn fs(i:VO)->GO{');const a='else if(m>=80){let q=mat2(m,i,n);';c=rep(c,a,'else if(m>=120){let q=spMat(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;id=select(.6,.2,(m==125||m==127||m==128)&&em>.05);}\n '+a)}
 if(name==='FINAL')c=c.replaceAll('F.sunc.rgb*o*','F.sunc.rgb*o*(1-F.cave[0].x)*');
 return c}
