// 自作の表面模様を4枚焼き、岩・地面の模様の後ろに足す。2=落ち葉 3=苔 4=樹皮 5=木の中身。色の配列と、向き(xy)・高さ(z)の配列
const CODE=/*wgsl*/`
@group(0)@binding(0)var oA:texture_storage_2d<rgba8unorm,write>;@group(0)@binding(1)var oN:texture_storage_2d<rgba8unorm,write>;@group(0)@binding(2)var<uniform> U:vec4f;
fn h2(p:vec2i,s:i32)->vec3f{var x=(u32(p.x)*1597334677u)^(u32(p.y)*3812015801u)^(u32(s)*2798796415u);x=(x^(x>>15u))*2246822519u;x^=x>>13u;let y=x*3266489917u;let z=(y^(y>>16u))*668265263u;let w=(z^(z>>14u))*374761393u;return vec3f(f32(y>>8u),f32(z>>8u),f32(w>>8u))/16777216.;}
fn wr(p:vec2i,n:vec2i)->vec2i{return ((p%n)+n)%n;}
fn vn(p:vec2f,n:vec2i,s:i32)->f32{let q=p*vec2f(n);let i=vec2i(floor(q));let f=fract(q);let u=f*f*(3-2*f);let a=h2(wr(i,n),s).x;let b=h2(wr(i+vec2i(1,0),n),s).x;let c=h2(wr(i+vec2i(0,1),n),s).x;let d=h2(wr(i+vec2i(1,1),n),s).x;return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
fn fb(p:vec2f,n:vec2i,s:i32,o:i32)->f32{var a=.5;var r=0.;var m=n;var w=0.;for(var k=0;k<o;k++){r+=a*vn(p,m,s+k*7);w+=a;a*=.55;m*=2;}return r/w;}
// 最も近い点までの距離・縁までの距離・升の乱数
struct V{d:f32,e:f32,id:vec3f};
fn vo(p:vec2f,n:vec2i,s:i32,j:f32)->V{let q=p*vec2f(n);let i=vec2i(floor(q));let f=fract(q);var a=9.;var b=9.;var id=vec3f(0);for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let c=vec2i(x,y);let h=h2(wr(i+c,n),s);let r=vec2f(c)+.5+(h.xy-.5)*j-f;let d=dot(r,r);if(d<a){b=a;a=d;id=h;}else if(d<b){b=d;}}}return V(sqrt(a),sqrt(b)-sqrt(a),id);}
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
struct M{c:vec3f,h:f32};
fn leaves(p:vec2f)->M{ // 重なる落ち葉。大きさの違う3枚の層、上の層ほど新しい
 let g=fb(p,vec2i(9,9),5,4);var c=mix(vec3f(.030,.020,.012),vec3f(.060,.041,.024),g);var h=g*.16;
 for(var L=0;L<5;L++){let n=array<i32,5>(23,19,17,15,12)[L];let q=p*f32(n)+vec2f(f32(L)*.37,f32(L)*.61);let i=vec2i(floor(q));let f=fract(q);for(var y=-1;y<=1;y++){for(var x=-1;x<=1;x++){let ce=vec2i(x,y);let r=h2(wr(i+ce,vec2i(n)),40+L*3);let r2=h2(wr(i+ce,vec2i(n)),90+L*3);if(r2.z<.22){continue;}
  let o=f-vec2f(ce)-.5-(r.xy-.5)*.9;let a=r.z*6.2832;let u=vec2f(cos(a)*o.x+sin(a)*o.y,-sin(a)*o.x+cos(a)*o.y)/(.62+.38*r2.x);let X=u.x/.74;if(abs(X)>=1.){continue;}let w=.30*(.75+.5*r2.y)*pow(cos(X*1.5708),.72)*(1.-.22*X);let Y=u.y/max(w,.001);if(abs(Y)>1.){continue;}
  let rib=1-smoothstep(.0,.09,abs(Y));let vein=smoothstep(.36,.5,abs(fract((X*.9-abs(Y)*.45)*5.)-.5))*.5;let z=.24+f32(L)*.13+.10*(1-Y*Y)*(r2.y-.3)+.10*r.x+.05*X*(r2.x-.5);
  if(z>h){h=z;let k=r2.z;var b=mix(vec3f(.150,.082,.034),vec3f(.235,.145,.058),r.x);b=select(b,vec3f(.095,.048,.026),k<.42);b=select(b,vec3f(.205,.185,.060),k>.86);b=select(b,vec3f(.080,.115,.030),k>.94);c=b*(.62+.6*vn(p,vec2i(90,90),L))*(1-.35*vein)*(1+.35*rib);c*=mix(.62,1.,smoothstep(1.,.72,abs(Y)));}}}}
 return M(c,sat(h));}
fn moss(p:vec2f)->M{let w=p+vec2f(fb(p,vec2i(6,6),3,3)-.5,fb(p,vec2i(6,6),9,3)-.5)*.05;let a=vo(w,vec2i(11,11),21,1.);let b=vo(w,vec2i(37,37),23,1.);let c=vo(p,vec2i(110,110),25,1.);let f=vn(p,vec2i(300,300),31);let h=sat((1-a.d*.95)*.50+(1-b.d)*.30+(1-c.d)*.22+f*.08-.10);var k=mix(vec3f(.018,.034,.007),vec3f(.105,.150,.022),smoothstep(.25,.85,h));k=mix(k,vec3f(.165,.175,.036),smoothstep(.60,.92,h)*(.3+.7*a.id.x));k=mix(k,vec3f(.050,.072,.026),b.id.y*.35);return M(k*(.75+.5*f),h);}
fn bark(p:vec2f)->M{ // 縦に裂けた厚い皮。板と板の間は深い溝、板の面は細い繊維
 let w=p+vec2f((fb(p,vec2i(5,3),3,3)-.5)*.13,(fb(p,vec2i(4,4),9,3)-.5)*.10);let a=vo(w,vec2i(9,3),61,.95);let b=vo(w+vec2f(.01*vn(p,vec2i(40,12),5),0),vec2i(21,8),63,1.);let cr=smoothstep(.0,.20,a.e);let cr2=smoothstep(.0,.16,b.e);let fi=fb(w,vec2i(70,7),71,4);let g=fb(p,vec2i(26,26),75,4);
 let h=sat(cr*(.52+.20*a.id.x)+cr2*.16*cr+(fi-.5)*.34*cr+(g-.5)*.16);var c=mix(vec3f(.022,.015,.010),mix(vec3f(.115,.083,.058),vec3f(.205,.170,.132),a.id.y*.6+fi*.5),smoothstep(.08,.62,h));c=mix(c,vec3f(.150,.082,.045),smoothstep(.60,.80,b.id.z)*cr*.45);c*=.72+.55*g;return M(c,h);}
fn wood(p:vec2f)->M{ // 朽ちた木の中身: 縦の繊維・割れ・虫の通り道
 let w=p+vec2f((fb(p,vec2i(4,2),3,4)-.5)*.10,0);let a=fb(w,vec2i(42,3),81,5);let b=fb(w,vec2i(130,6),85,3);let k=vo(w,vec2i(13,2),87,1.);let cr=1-smoothstep(.0,.07,k.e);let r=abs(fract(w.x*17.+(fb(p,vec2i(3,5),7,3)-.5)*2.2)-.5)*2.;let bo=vo(p+vec2f(0,.02*vn(p,vec2i(20,20),3)),vec2i(17,17),89,1.);let hole=(1-smoothstep(.07,.11,bo.d))*step(.80,bo.id.x);
 let h=sat(.28+.40*a+.18*b+.16*r-cr*.40-hole*.6);var c=mix(vec3f(.045,.024,.013),vec3f(.300,.175,.088),smoothstep(.22,.80,h));c=mix(c,vec3f(.360,.250,.145),smoothstep(.62,.9,a)*.5);c*=.70+.6*b;return M(c,h);}
fn at(p:vec2f)->M{let l=i32(U.x);if(l==2){return leaves(p);}if(l==3){return moss(p);}if(l==4){return bark(p);}return wood(p);}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U.y;if(f32(i.y)>=N){return;}let p=(vec2f(i.xy)+.5)/N;let e=1.25/N;let m=at(p);let dx=at(p+vec2f(e,0)).h-at(p-vec2f(e,0)).h;let dy=at(p+vec2f(0,e)).h-at(p-vec2f(0,e)).h;let n=vec2f(-dx,-dy)*U.z/(2.*e);let q=n/sqrt(1+dot(n,n));
 textureStore(oA,i.xy,vec4f(select(1.055*pow(max(m.c,vec3f(0.)),vec3f(1/2.4))-.055,m.c*12.92,m.c<vec3f(.0031308)),1));textureStore(oN,i.xy,vec4f(q*.5+.5,m.h,1));}`;
export async function bake(R){const g=R.g,d=g.d,S=R.tA.width,mips=R.tA.mipLevelCount,a=g.tex(S,S,'rgba8unorm-srgb',{layers:6,mips}),n=g.tex(S,S,'rgba8unorm',{layers:6,mips}),e0=d.createCommandEncoder();for(const[s,t]of[[R.tA,a],[R.tN,n]])e0.copyTextureToTexture({texture:s},{texture:t},[S,S,2]);d.queue.submit([e0.finish()]);
 const lay=g.lay('st:rgba8unorm st:rgba8unorm u'),P=g.comp(CODE,[lay],'密林の表面'),ta=g.tex(S,S,'rgba8unorm',{storage:true}),tn=g.tex(S,S,'rgba8unorm',{storage:true});
 for(let l=2;l<6;l++){// 1枚を帯に分けて焼く(1回の仕事を短くする)
  const u=g.buf(16,'uniform',new Float32Array([l,S,[.045,.030,.050,.030][l-2],0])),b=g.bind(lay,ta,tn,u),e=d.createCommandEncoder(),p=e.beginComputePass();p.setPipeline(P);p.setBindGroup(0,b);p.dispatchWorkgroups(S/8,Math.ceil(S/8));p.end();e.copyTextureToTexture({texture:ta},{texture:a,origin:[0,0,l]},[S,S]);e.copyTextureToTexture({texture:tn},{texture:n,origin:[0,0,l]},[S,S]);d.queue.submit([e.finish()]);await d.queue.onSubmittedWorkDone()}
 g.mips(a);g.mips(n);R.tA=a;R.tN=n}
