// 地底湖と流れ。水面は床の高さに沿ってゆるく下る。写り込みは画面の中の光(天窓の筋・結晶・虫の灯)を引き、足りない所は場所の空気の色で補う
import{COMMON}from'../../wgsl_common.js';import{VS_FULL}from'../../gfx.js';import{BRDF,FOGAP}from'../../wgsl_light.js';import{swap}from'../wgsl.js';import{common}from'./shade.js';
export const CODE=()=>common(COMMON,{swap})+BRDF+VS_FULL+/*wgsl*/`
@group(1)@binding(0)var tC:texture_2d<f32>;@group(1)@binding(1)var tD:texture_depth_2d;@group(1)@binding(2)var tFog:texture_3d<f32>;
${FOGAP}
struct WO{@location(0)c:vec4f,@location(1)v:vec2f,@builtin(frag_depth)z:f32};
fn rip(p:vec2f,D:f32)->vec2f{var g=vec2f(0.);let t=F.cam.w;let W=array<vec3f,4>(vec3f(.010,1.3,1.05),vec3f(.031,1.9,.42),vec3f(.092,2.7,.17),vec3f(.27,3.4,.055));let k=1./512.;for(var i=0;i<4;i++){let w=W[i];let fa=1-smoothstep(3.2/w.x,16./w.x,D);if(fa<=0.){continue;}let a=f32(i)*1.7;let R=mat2x2f(cos(a),sin(a),-sin(a),cos(a));let u=R*p*w.x+vec2f(t*w.y*w.x,t*w.y*w.x*.4);let u2=R*p*w.x*1.37-vec2f(t*w.y*w.x*.7,0.)+.37;
  let a0=textureSampleLevel(tNoise,sR,u,1.).r+textureSampleLevel(tNoise,sR,u2,1.).g;let ax=textureSampleLevel(tNoise,sR,u+vec2f(k,0),1.).r+textureSampleLevel(tNoise,sR,u2+vec2f(k,0),1.).g;let ay=textureSampleLevel(tNoise,sR,u+vec2f(0,k),1.).r+textureSampleLevel(tNoise,sR,u2+vec2f(0,k),1.).g;g+=transpose(R)*vec2f(ax-a0,ay-a0)*512.*w.x*w.z*fa;}return g;}
@fragment fn fs(i:FO)->WO{var o:WO;let dir=viewRay(i.uv);if(dir.y>=-.002){discard;}
 // 水面の高さは場所で少しずつ変わるので、当たりを3回直す
 var lv=wlv(gm(F.cam.xyz));var t=(lv-F.cam.y)/dir.y;for(var k=0;k<4;k++){t=clamp(t,1.,2600.);lv=wlv(gm(F.cam.xyz+dir*t));t=(lv-F.cam.y)/dir.y;}if(t<=0.||t>2600.){discard;}
 let rp=dir*t;let p=rp+F.cam.xyz;let m=gm(p);let zz=gz(m);if(ZWT[i32(zz+.5)]<-50.){discard;}let px=vec2i(i.p.xy);let d=textureLoad(tD,px,0);let zv=dot(rp,F.cf.xyz);let zs=select(1e9,F.fx2.x/max(d,1e-9),d>0.);if(zv>zs){discard;}
 var g=rip(p.xz,t);let n=normalize(vec3f(-g.x,1.,-g.y));let v=-dir;let nv=max(dot(n,v),.02);let fr=.02+.98*pow(1-nv,5.);
 // 水の中: 底が透け、深いほど暗い緑がかった灰へ
 var th=select(60.,(zs-zv)/max(dot(dir,F.cf.xyz),.1),d>0.);let ofs=n.xz*min(th,5.)*.05/max(zv*.02,1.);var u2=clamp(i.uv+ofs*vec2f(1,-1),vec2f(.001),vec2f(.999));let d2=textureLoad(tD,vec2i(u2*F.res.xy),0);let z2=select(1e9,F.fx2.x/max(d2,1e-9),d2>0.);if(z2<zv){u2=i.uv;}else{th=min((z2-zv)/max(dot(dir,F.cf.xyz),.1),60.);}
 let bed=textureSampleLevel(tC,sC,u2,0.).rgb;let ab=exp(-th*vec3f(.30,.17,.15));let sh=cloudSh(p);let S=sh*casSh(rp+vec3f(0,.3,0),vec3f(0,1,0),i.p.xy);let am=zAmb(zz,vec3f(0,1,0));
 var c=bed*ab+(1-ab)*(vec3f(.045,.105,.100)*F.sunc.rgb*S*.62+vec3f(.020,.034,.036)*am*2.);
 // 写り込み
 var R=reflect(dir,normalize(vec3f(n.x*.70,n.y,n.z*.70)));R.y=abs(R.y)+.004;R=normalize(R);var rc=mix(zFg(zz)*.8,zUp(zz)*.35,smoothstep(.05,.8,R.y));
 if(fr>.028){/* 真上から見る水は写り込みがほぼ見えないので引かない */let j=ign(i.p.xy+3.);var q=1.2+j*2.;for(var k=0;k<26;k++){let c4=F.vpn*vec4f(rp+R*q,1);let u=vec2f(c4.x/c4.w*.5+.5,.5-c4.y/c4.w*.5);if(c4.w<.1||any(u<vec2f(0.))||any(u>vec2f(1.))){break;}let ds=textureLoad(tD,vec2i(u*F.res.xy),0);let z=select(1e9,F.fx2.x/max(ds,1e-9),ds>0.);if(c4.w>z+.2&&c4.w<z+q*.30+4.){let e=min(min(u.x,1-u.x),u.y);rc=mix(rc,min(textureSampleLevel(tC,sC,u,0.).rgb,vec3f(30.)),smoothstep(0.,.10,e));break;}q*=1.285;}}
 c=mix(c,rc,fr);c+=F.sunc.rgb*S*ggx(n,v,F.sun.xyz,.16,vec3f(.02));
 let N=i32(F.fx.w);for(var k=0;k<N;k++){let q=L[k].p.xyz-p;let r2=dot(q,q);let Ra=L[k].p.w;if(r2>Ra*Ra*2.2){continue;}let w=sat(1-r2/(Ra*Ra*2.2));let l=q/sqrt(r2);c+=L[k].c.rgb*w*w/(r2+20.)*(ggx(n,v,l,.20,vec3f(.02))+vec3f(.006,.009,.009)*sat(l.y));}
 // 前照灯の照り
 {let q=F.jet.xyz-p;let d_=length(q);let l=q/max(d_,.1);let sp=smoothstep(.55,.97,dot(-l,F.jetf.xyz));c+=vec3f(.86,.93,1.04)*(sp*3000./(d_*d_+3600.))*(ggx(n,v,l,.24,vec3f(.02))+vec3f(.006,.008,.008));}
 // 岸の細かい泡と、日の当たる水面の細かい照り
 let nn=textureSampleLevel(tNoise,sR,p.xz*.045,0.);let dep=th*max(-dir.y,.10);let fo=(1-smoothstep(.05,1.5,dep+(nn.r-.5)*1.8+.22*sin(F.cam.w*1.1+nn.g*9.)))*smoothstep(.40,.60,textureSampleLevel(tNoise,sR,p.xz*.19+F.cam.w*.01,max(0.,log2(t*.02))).g);if(d>0.){c=mix(c,vec3f(.62,.66,.66)*(F.sunc.rgb*S*.26+am*1.4+.006),fo*.55);}
 c=aerial(c,rp);let f=fog(i.uv,zv);c=c*f.a+f.rgb;let a=F.vpn*vec4f(rp,1);let b=F.pvp*vec4f(p-F.pcam.xyz,1);o.c=vec4f(c,0);o.v=(a.xy/a.w-b.xy/b.w)*vec2f(.5,-.5);o.z=F.fx2.x/zv;return o;}`;
export class Water{constructor(R){this.R=R}
 pipes(l0){const R=this.R,g=R.g;this.l=g.lay('t d 3');this.p=g.rend({label:'under-water',code:CODE(),layouts:[l0,this.l],targets:['rgba16float','rg16float'],depth:{cmp:'greater-equal'}})}
 resize(){this.b=null}
 after(e,ca){const R=this.R,g=R.g;if(!this.on)return;if(!this.b||this.bk!==R.hdc){this.b=g.bind(this.l,R.hdc,R.dc,R.fxI);this.bk=R.hdc}e.copyTextureToTexture({texture:R.hdr},{texture:R.hdc},[R.rw,R.rh]);e.copyTextureToTexture({texture:R.dp},{texture:R.dc},[R.rw,R.rh]);
  const p=e.beginRenderPass({colorAttachments:[ca(R.hdr,null),ca(R.gV,null)],depthStencilAttachment:{view:R.dp.createView(),depthLoadOp:'load',depthStoreOp:'store'}});p.setPipeline(this.p);p.setBindGroup(0,R.g0);p.setBindGroup(1,this.b);p.draw(3);p.end()}}
