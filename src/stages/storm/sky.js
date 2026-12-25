// 嵐の空。区域ごとに5枚を起動時に焼き(雲は立体の雲を光路で計算)、毎コマは2枚を混ぜて使う
// 0=時化の外縁(一面の低い雲と水平線の明るい帯) 1=光の裂け目(太陽のまわりだけ雲が切れる) 2=竜巻の雲(黒緑の渦) 3=嵐の目(雲の壁に囲まれた晴れ間) 4=夜の艦隊戦(雲の切れ目の月と、遠くで燃える艦隊が雲の底を照らす)
export const SKYS=[{sun:[.70,.29,.62],E:9,n:768},{sun:[.90,.36,.24],E:22,n:1024},{sun:[.70,.42,-.58],E:5,n:768},{sun:[-.30,.62,.72],E:21,n:1024},{sun:[.90,.40,-.30],E:5,n:768}];
export const MAIN=/*wgsl*/`
fn no(p:vec3f,k:f32)->vec4f{return textureSampleLevel(tV,s,p/k,0.);}
fn n2(p:vec2f,k:f32,l:f32)->vec4f{return textureSampleLevel(tN,s,p/k,l);}
const MC=vec2f(5600.,-900.);// 親雲の真ん中
// 低い光源(水平線の切れ目・燃える艦隊)が雲の底を照らす
fn under(p:vec3f,v:u32,S:vec3f,c:vec3f,w:f32)->f32{let t=c-p;let l=length(t);let u=t/l;let o=dn(p+u*150.,v,S,true)*1.0+dn(p+u*430.,v,S,false)*1.3;return exp(-o*1.7)/(1.+l*l/(w*w));}
// 低い雲の層。底はうねり、垂れ下がる
fn deck(p:vec3f,v:u32,S:vec3f,fine:bool)->f32{let r=length(p.xz);var q=p;let o=p.xz-MC;let rc=length(o);if(v==2u){let a=2.3*exp(-rc/2900.)+.5*exp(-rc/12000.);let c=cos(a);let d=sin(a);q=vec3f(o.x*c-o.y*d,p.y,o.x*d+o.y*c);}
 let w=n2(q.xz,21000.,2.);let m=n2(q.xz+vec2f(700.,0.),6400.,1.);var b=900.+520.*(w.r-.5)*2.+230.*(m.g-.5)*2.;if(v==2u){// 親雲: 真ん中が垂れ、段になった縁が渦を巻く
  let g=exp(-rc*rc/(2100.*2100.));let sp=rc/520.+1.35*atan2(o.y,o.x);let st=smoothstep(.0,.9,abs(fract(sp/6.28318)*2.-1.));b=b-430.*g+(230.*st-115.)*smoothstep(7200.,2600.,rc)*(1.-.5*g);}
 let top=select(3300.,3700.,v==1u);let h=(p.y-b)/(top-b);if(h<0.||h>1.){return 0.;}
 var cov=.30+.55*smoothstep(.36,.62,w.g*.6+m.r*.4);
 if(v==1u){let c=S.xz/length(S.xz)*3000./S.y*length(S.xz);let k=(p.xz-c)/vec2f(5200.,3600.);let g=exp(-dot(k,k));let far=smoothstep(5200.,15000.,r)*smoothstep(-.1,.7,dot(p.xz/max(r,1.),normalize(S.xz)));cov=mix(cov,-.62,sat(g*1.15+far*.45*smoothstep(.45,.6,w.b)));cov-=.40*smoothstep(.56,.68,n2(q.xz+vec2f(9000.,2500.),13000.,2.).b);}
 if(v==0u){/* 重い所と薄い所を分ける。薄い所は底まで光が届き、灰色一色にしない */cov+=.16-.62*smoothstep(.50,.66,n2(q.xz+vec2f(5200.,1700.),15000.,2.).b);let far=smoothstep(13000.,24000.,r)*smoothstep(-.3,.5,dot(p.xz/max(r,1.),normalize(S.xz)));cov-=1.0*far;}
 if(v==2u){cov+=.2+.35*smoothstep(6400.,2200.,rc);}
 if(v==4u){let c=S.xz/length(S.xz)*2600./S.y*length(S.xz);let k=(p.xz-c)/vec2f(3300.,2300.);cov=mix(cov+.10,-.62,sat(exp(-dot(k,k))*1.25));}
 var d=cov+.35*(1-h)-.55*h*h-(1-no(q,3900.).g)*.62;if(d<=0.){return 0.;}d*=smoothstep(0.,.05,h);if(!fine){return sat(d*2.2);}
 d-=(1-no(p,1150.).g)*.34+(1-no(p,380.).a)*.13;return sat(d*3.);}
// 雲の壁。半径6〜7kmで外へ開き、縞が巻く
// 筋は58度の傾きで巻き上がる。u=ひと回りで1。筋に沿う向きはゆっくり、横切る向きは細かく模様を読むので、綿の粒でなく1枚の渦に見える
fn hel(p:vec3f,nu:f32,nv:f32,a:f32,b:f32)->vec4f{let u=atan2(p.z,p.x)/6.2831853;return textureSampleLevel(tV,s,vec3f(u*nu+p.y/a,p.y/b-u*nv,length(p.xz)/16000.),0.);}
fn fold(p:vec3f)->f32{return hel(p,1.,9.,27500.,7800.).r*.68+hel(p,2.,21.,13700.,3350.).g*.32;}
fn eye(p:vec3f,fine:bool)->f32{let r=length(p.xz);let a=atan2(p.z,p.x);let R=6300.+p.y*.55;let ci=vec2f(cos(a),sin(a));let w=n2(ci*9000.,17000.,2.);let b=n2(ci*9000.+vec2f(3000.,0.),7600.,1.);let k=(r-R-(w.r-.5)*2200.-(fold(p)-.5)*2900.)/1500.;
 let topd=4300.+1500.*(w.g-.5)*2.+900.*(b.r-.5)*2.;var d=min(k*1.15,(topd-p.y)/1100.);d-=(1-hel(p,3.,30.,9150.,2340.).g)*.44;if(d<=0.){return 0.;}if(!fine){return sat(d*2.);}d-=(1-hel(p,7.,74.,3930.,950.).g)*.26+(1-no(p,430.).a)*.09;return sat(d*2.6);}
fn dn(p:vec3f,v:u32,S:vec3f,f:bool)->f32{if(v==3u){return eye(p,f);}return deck(p,v,S,f);}
@compute @workgroup_size(8,8)fn main(@builtin(global_invocation_id)i:vec3u){let N=U[1].x;if(f32(i.x)>=N||f32(i.y)>=N){return;}let f=u32(U[1].y);let v=u32(U[1].z);let q=(vec2f(i.xy)+.5)/N*2-1;let d=dirOf(f,q.x,q.y);let S=U[0].xyz;let E=U[0].w;let P0=vec3f(0,RE+60.,0);
 let dd=normalize(vec3f(d.x,max(d.y,.004),d.z));let mu=dot(dd,S);var c=atmos(dd,S,E);var hz=atmos(normalize(vec3f(dd.x,.05,dd.z)),S,E);if(v==4u){c=vec3f(.55,.74,1.10)*lum_(c)*.34;hz=vec3f(.62,.80,1.08)*lum_(hz)*.30;}var sT=trans(P0,S)*E;if(v==4u){sT=vec3f(.74,.90,1.12)*lum_(sT)*.50;}
 let grey=lerpL(hz);
 if(v!=3u&&dd.y>.0){// 裂け目の奥にも薄い雲
  let u=dd.xz*(6500./max(dd.y,.02));let a=textureSampleLevel(tN,s,u/vec2f(30000.,12000.),1.);c=mix(c,sT*(.12+.5*hg(mu,.6))+grey*.5,smoothstep(.42,.8,a.r)*.7);}
 // 雲の層を進む
 let amb=select(vec3f(.30,.40,.52),vec3f(.34,.46,.62),v==3u)*E*select(.030,.034,v==3u)+hz*.10;
 var t0=0.;var t1=0.;if(v==3u){t0=3600.;t1=17000./max(length(dd.xz),.25);t1=min(t1,6900./max(dd.y,.001));}else{t0=560./max(dd.y,.004);t1=min(3700./max(dd.y,.004),42000.);}
 if(d.y>-.02&&t0<36000.&&t1>t0){let n=select(110,150,v==3u);let dt=(t1-t0)/f32(n);var T=1.;var A=vec3f(0);var D=0.;let j=fract(sin(dot(vec2f(i.xy),vec2f(12.9898,78.233)))*43758.5453);let ph=mix(hg(mu,.80),hg(mu,-.15),.45)+.02;let sg=select(.020,.012,v==3u);
  for(var k=0;k<n;k++){let t=t0+(f32(k)+j)*dt;let p=dd*t+vec3f(0,40,0);let r=dn(p,v,S,true);if(r>.003){var od=0.;var ls=70.;var lp=p;for(var m=0;m<7;m++){lp+=S*ls;od+=dn(lp,v,S,m<3)*ls;ls*=1.62;}od*=sg;let be=exp(-od)*.72+exp(-od*.20)*.24+exp(-od*.05)*.06;let pw=1-.55*exp(-r*8.);let h=select(sat((p.y-900.)/2600.),sat(p.y/4600.),v==3u);let e=r*sg;
    let L_=sT*be*ph*pw*2.7+amb*select(.16+.9*h*h,.42+.7*h,v==3u);var Lu=L_;if(v==2u){Lu=L_*.8+vec3f(.70,1.,.84)*E*.062*under(p,v,S,vec3f(S.x*21000.,150.,S.z*21000.),15000.)+vec3f(.80,1.,.80)*E*.032*under(p,v,S,vec3f(MC.x-2600.,60.,MC.y+2400.),2600.);}
    if(v==3u){/* 筋の間のくぼみは暗く、せり出した筋の背と、上の縁だけが光を受ける */let g=smoothstep(.40,.62,fold(p));Lu*=mix(1.30,.16,g)*mix(.22,1.15,smoothstep(200.,4200.,p.y));}
    if(v==4u){Lu=L_*.9+vec3f(1.,.34,.09)*E*(.44*under(p,v,S,vec3f(7600.,60.,5200.),2300.)+.36*under(p,v,S,vec3f(11500.,60.,-6800.),2900.));}
    let a_=exp(-e*dt);let w=T*(1-a_);A+=w*Lu;D+=w*t;T*=a_;if(T<.01){break;}}}
  // 遠い雲ほど空気の色へ
  let dist=D/max(1-T,.001);let hzc=mix(grey,hz,.6)*select(.42,.75,v==3u);let fa=exp(-dist/select(15000.,30000.,v==3u));A=mix(hzc*(1-T),A,fa);c=c*T+A;}
 // 水平線の霞
 let k=exp(-max(d.y,0.)*select(17.,26.,v==3u));let low=select(mix(grey*.55,hz,.35)*(.45+.9*pow(sat(mu*.5+.5),3.))*(1.+select(0.,select(2.2,1.9,v==2u),v!=1u)*pow(sat(mu*.5+.5),3.)*exp(-max(d.y,0.)*13.)),hz*.80,v==3u);c=mix(c,low,max(k*select(.85,.7,v==3u),smoothstep(select(.075,.052+.075*n2(vec2f(atan2(d.z,d.x)*9000.,900.),5200.,0.).g,v==3u),select(.016,.004,v==3u),d.y)));
if(v==4u&&d.y>0.){// 月。燃える艦隊の明かりは、水平線のそばで空気もにじませる
  c+=vec3f(.92,.97,1.)*E*(9.*smoothstep(.99988,.99994,mu)*smoothstep(.75,.2,lum_(c)/E*9.)+.05*pow(sat(mu),420.));for(var i=0;i<2;i++){let a=normalize(select(vec3f(11500.,300.,-6800.),vec3f(7600.,300.,5200.),i==0));let m=sat(dot(d,a));c+=vec3f(1.,.34,.09)*E*(.11*pow(m,90.)+.035*pow(m,14.))*exp(-d.y*9.);}}
 if(v==2u){let l=lum_(c);c=mix(c,vec3f(l),.55)*vec3f(.80,1.06,.92);}
 if(d.y<0.){c=mix(low,low*vec3f(.16,.21,.24),smoothstep(0.,-.12,d.y));}
 textureStore(o,i.xy,f,vec4f(min(c,vec3f(300.)),1));}
fn lum_(c:vec3f)->f32{return dot(c,vec3f(.2126,.7152,.0722));}
fn lerpL(c:vec3f)->vec3f{return mix(vec3f(lum_(c)),c,.25)*vec3f(.86,.98,1.08);}`;
