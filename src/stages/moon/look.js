// 月面の絵と音。黒い空・かすみなし・灰色の砂。瓦礫が「盾」「弾」に見えることを、何より優先する
import{meshes}from'./form.js';import{LANE,PODS}from'./road.js';import{drawCannon,cannonFx,idleCannon,wreck}from'./cannon_view.js';import{rel}from'./debris.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook}from'../../math.js';
import{vacuum}from'./vacuum.js';import{shader,SUNV}from'./shade.js';import*as SI from'./site.js';import{Boulders}from'./boulder.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0];
const OWN=[.42,.92,1],HOT=[1,.52,.18],MARK=[1,.14,.20],DUSTC=[.36,.36,.37];
import{sound}from'./sound.js';import*as MB from'./mobs_look.js';import{course}from'./terrain.js';const SI_C=()=>course();
let Q=new Map(),pv=new Map(),nx=new Map();
// まとめて置く。id があれば前のコマの場所も渡す
const put=(m,p,q,s=1,t=1,id)=>{const o=id!==undefined?pv.get(id):null;(Q.get(m)||Q.set(m,[]).get(m)).push([p,q,s,o?.[0]||p,o?.[1]||q,o?.[2]||s,Array.isArray(t)?t:[t,(typeof id==='number'?id*.377:.3)%1,1,m.startsWith('m_rock')||m==='m_stem'?0:-1]]);if(id!==undefined)nx.set(id,[p,q,s])};
const lit=e=>1+(e.flash||0)*2.2,face=(cx,e)=>qlook(mul(cx.f.f,-1),e.roll*.5),yq=a=>qaxis([0,1,0],a);
const chunkMesh=c=>c.k==='crate'?'m_crate':c.k==='beam'?'m_beam':c.k==='plate'?'m_plate':'m_rock'+(c.id%4);
const jets=(fx,p,v,dt,w=1)=>{if(dt>0)fx.p(8,p,v,.03,1.7*w,0,[1,.62,.30],10)};
const ring=(fx,c,u,v,r,w,col,al,a0=0,a1=6.2832,n=36)=>{const P=[];for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);P.push(add(add(c,mul(u,Math.cos(a)*r)),mul(v,Math.sin(a)*r)))}fx.strip(P,()=>w,col,()=>al,21,.3)};
export default{id:'moon',big:{moon_cannon:{det:.25,col:0,sw:[430,900]},moon_hopper:{max:16,tex:'moon_foes',det:.2,col:0,sw:[70,190]},moon_mirror:{max:6,tex:'moon2_foes',det:.2,col:0,sw:[90,240]},moon_mole:{max:6,tex:'moon2_foes',det:.2,col:0,sw:[90,240]}},title:'月面　砂塵と巨砲',win:'巨砲ティコを撃破',sun:SUNV,sune:20,sunc:[16.4,15.9,15.0],dust:DUSTC,grav:9,expo:()=>.82,indoor:()=>false,canyon:()=>false,
 why:{投石:'投げられた岩は、撃つと投げた相手へ戻る',貨物:'灯りが走ったレールから離れる',砲撃:'探照灯を撃つか、瓦礫の陰に入る',砲弾:'瓦礫を前に置くと身代わりになる',集光:'光を束ねている鏡を撃つか、輪から出る',落下弾:'落ちてくる柱のすき間へ',体:'塔や岩は先に撃って崩す'},
 shader:(n,c,T)=>shader(n,c,T,SI_C()),gpu:Boulders,cs:[80,340,1700],statics:F=>SI.statics(F),
 lights:(Ls,cx)=>SI.lights(Ls,cx),
 init(cx){MB.reset();vacuum(cx.fx)},
 meshes:()=>({...meshes(),...SI.resetMeshes()}),
 units:{...MB.units,
  hopper(e,cx){const q=qmul(qlook(e.f,e.roll),qaxis([1,0,0],.16*Math.sin(cx.time*5+e.ph))),t=lit(e);put('m_hopper',e.p,q,.95,t,e.id);for(let i=0;i<3;i++){const a=[.45,2.69,-1.571][i],h=qrot(q,[Math.cos(a)*2.1,-.3,-Math.sin(a)*2.1]),w=.30*Math.sin(cx.time*5+e.ph+i*.7)-.10;put('m_hleg',mad(e.p,h,.95),qmul(q,qmul(yq(a),qaxis([0,0,1],w))),.95,t,e.id+.1+i*.1)}jets(cx.fx,add(e.p,[0,-3,0]),[0,-20,0],cx.dt,.8)},
  gunner(e,cx){put('m_gunner',e.p,qlook(e.f,e.roll),1.05,lit(e),e.id);jets(cx.fx,mad(e.p,e.f,-5.4),mul(e.f,-20),cx.dt,1.2)},
  mule(e,cx){const q=face(cx,e),u=e.wu||0;put('m_mule',e.p,q,1.2,lit(e),e.id);put('m_arms',add(e.p,qrot(q,[0,1,-1])),qmul(q,qaxis([1,0,0],lerp(-1.15,.75*smooth(0,.8,u)-.35,smooth(0,.35,u)))),1.2,lit(e),e.id+.5);if(e.ro>0){const p=add(e.p,qrot(q,[0,lerp(5.5,14.5,smooth(0,.8,u)),lerp(-11,-2,smooth(0,.8,u))]));put('m_rock1',p,yq(e.id),4.4,1,e.id+.25);if(u>0&&cx.dt>0)cx.fx.p(8,p,Z,.03,5+7*u,0,MARK,1.6*u)}for(const o of[[-3.4,-5,4],[3.4,-5,4],[-3.4,-5,-4],[3.4,-5,-4]])jets(cx.fx,add(e.p,qrot(q,o)),[0,-30,0],cx.dt,1.0)},
  dozer(e,cx){const q=face(cx,e),fl=e.flash||0;put('m_dozer',e.p,q,1.1,lit(e),e.id);put('m_shield',add(e.p,qrot(q,[0,0,-6.6+fl*1.2])),qmul(q,qaxis([1,0,0],.05*Math.sin(cx.time*2.3+e.id))),1.15,lit(e),e.id+.5);for(const o of[[-3.7,-5.6,6],[3.7,-5.6,6],[-3.7,-5.6,.6],[3.7,-5.6,.6]])jets(cx.fx,add(e.p,qrot(q,o)),[0,-30,0],cx.dt,1.2)},
  crawler(e,cx){const q=face(cx,e);put('m_crawler',e.p,q,1,lit(e),e.id);const p=add(e.p,qrot(q,[0,8.8,-1.5]));put('m_ctur',p,qlook(norm(sub(cx.f.p,p)),0),1,lit(e),e.id+.5);for(const o of[[-14,-10,14],[14,-10,14],[-14,-10,-14],[14,-10,-14]])jets(cx.fx,add(e.p,qrot(q,o)),[0,-40,0],cx.dt,2.4)},
  lamp(e,cx){const f=cx.f,fx=cx.fx,s=e.sp?rel(f,[0,e.sp[0],e.sp[1]]):f.p,d=norm(sub(s,e.p)),q=qlook(d,0);put('m_lamp',e.p,q,1.1,lit(e),e.id);if(!e.act)return;const see=e.see>0&&!e.sd_,c=see?[1,.55,.18]:[.95,.97,1],a=add(e.p,mul(d,5));
   // 空気がないので光の筋は見えない。灯りの強い光点と、当たっている場所の輪だけを出す
   fx.p(8,a,Z,.03,see?17:12,0,c,see?9:6);const h=[cx.f.rt,cx.f.up];ring(fx,s,h[0],h[1],9.5,see?.55:.35,c,see?3.4:1.5);ring(fx,s,h[0],h[1],9.5*(.55+.1*Math.sin(cx.time*6)),.2,c,.9);fx.beamLight(mad(s,d,-22),mul(c,see?26000:15000),60)},
  stone(e,cx){const q=qaxis(e.ax,e.t*e.w),fx=cx.fx,d=dist(e.p,cx.f.p);put('m_rock'+(e.id%4),e.p,q,e.rk,lit(e),e.id);if(cx.dt>0&&R_()<.7)fx.p(0,add(e.p,mul(sph(),e.rk)),mul(sph(),10),.6+R_()*.6,.10,0,[.7,.7,.7],3);ring(fx,e.p,cx.f.rt,cx.f.up,e.rk+2+d*.05,.35,MARK,3.2);fx.trail('st'+e.id,e.p,1,16,{w:1.4,g:-1,c:MARK,k:21,al:1.6,L:.25})},
  crate(e,cx){put('m_cargo',e.p,yq(e.yaw),1,lit(e),e.id)},tower(e,cx){put('m_tower',e.p,yq(e.yaw),1,lit(e),e.id)},boul(e,cx){put('m_stem',e.p,yq(e.yaw),1,1,e.id+.5);put('m_rock'+(e.id%4),e.p,yq(e.yaw),10.5,lit(e),e.id)},silo(e,cx){put('m_silo',e.p,yq(e.yaw),1,lit(e),e.id)},
  pod(e,cx){put('m_pod',e.p,qlook(e.f,0),1.15,lit(e),e.id);cx.fx.trail('pd'+e.id,mad(e.p,e.f,-11),1,16,{w:2.4,g:-2,c:HOT,k:21,al:4,L:.2})}},
 boss(X,cx){drawCannon(X,cx,put,ring)},
 draw(cx){const{f,fx,R,time,dt,cam}=cx,G=f.g_;SI.draw(cx,put);SI.traffic(cx,put);MB.corpses(cx);if(!f.X&&f.mode==='rail'&&f.s>18300)idleCannon(cx,put,ring);if(!f.X&&f.mode!=='rail')wreck(cx,put,ring);if(!G)return;
  for(const c of G.K){/* 自機とカメラの間を抜ける物は縮めて消し、自機を隠さない */const w=c.q,cl=w&&w[0]<7&&Math.abs(w[1]-f.l)<c.r+9&&Math.abs(w[2]-f.h-2)<c.r+9?smooth(-2,7,w[0]):1;if(cl<.06||dist(c.p,cam.p)<c.r+11)continue;const q=qaxis(c.ax,c.an),s=chunkMesh(c),z=c.r*(c.k==='rock'?1:1.15)*cl;put(s,c.p,q,z,1+c.fl*1.6+(c.st==='shell'?1.2:0),'k'+c.id);
   if(c.st==='fly'&&f.ch>=1&&c.t>.25&&f.phase==='play')ring(fx,c.p,f.rt,f.up,c.r+1.4,.22,OWN,2.2,time*3,time*3+4.6,24); // 溜まった: 今放せば飛ばせる
   if(c.st==='push'){fx.trail('cp'+c.id,c.p,1,18,{w:c.back?1.6:c.r*.34,g:-1,c:c.back?OWN:[.78,.84,.9],k:21,al:c.back?3:1.8,L:.28});if(dt>0)fx.p(0,add(c.p,mul(sph(),c.r)),mul(sph(),14),.5,.10,0,[.7,.7,.7],3)}
   if(c.st==='shell'){fx.trail('cs'+c.id,c.p,1,30,{w:c.r*.62,g:-2.4,c:OWN,k:21,al:7,L:.30});ring(fx,c.p,f.rt,f.up,c.r*1.25,.35,OWN,4);fx.beamLight(c.p,mul(OWN,2600),60);if(dt>0)for(let i=0;i<3;i++)fx.p(0,add(c.p,mul(sph(),c.r)),mul(sph(),40),.4+R_()*.4,.10,0,[.9,.95,1],10)}}
  for(const z of G.Z){const u=sat(z.t/z.T),p=rel(f,[0,z.l,z.v||0]);if(z.col){const g=rel(f,[0,z.l,-44]),t=rel(f,[0,z.l,150]);fx.strip([g,t],()=>.2+.6*u,MARK,()=>.6+2.2*u,20,.3);const h=lerp(420,0,u*u);ring(fx,add(g,[0,3,0]),f.rt,f.f,z.r+10*(1-u),.6,MARK,2+3*u);const q=add(rel(f,[0,z.l,0]),[0,h,0]);put('m_rock2',q,yq(z.t*3),5,.8,'z'+z.id);fx.trail('zt'+z.id,q,1,14,{w:1.4,g:-1,c:HOT,k:21,al:3,L:.2})}else{ring(fx,p,f.rt,f.up,z.r,.4,MARK,2.2);ring(fx,p,f.rt,f.up,z.r*lerp(3.4,1,u),.35,MARK,1+3*u)}}
  // 射出レール: 灯りが後ろから前へ走り、次の貨物を知らせる
  if(f.mode==='rail'&&f.s>PODS.s0-700&&f.s<PODS.s1+100)for(let i=0;i<3;i++){const w=G.ln[i]>0?1-G.ln[i]/PODS.lead:0,L=LANE[i];for(let k=0;k<12;k++){const s=Math.ceil(f.s/70)*70+k*70-70;if(s<PODS.s0-300||s>PODS.s1+500)continue;const p=f.P(s,L[0],L[1]),q=qlook(f.dir(s),0);put('m_hoop',p,q,1);if(w>0){const d=s-f.s,hd=-60+w*620,a=sat(1-Math.abs(d-hd)/130);if(a>0||d<hd)ring(fx,p,f.rt,f.up,9.6,.5,[1,.72,.30],a*7+.8)}}}
  for(const[m,A]of Q)if(R.m[m])R.batch(m,()=>{for(const a of A)R.inst(...a)});Q=new Map();pv=nx;nx=new Map()},
 ev(e,cx){const{f,fx,gd,cam,sg}=cx,sc=gd.sc,sh=v=>cam.sh=Math.max(cam.sh||0,sc.shake(v)),vf=mul(f.f,(f.vs||0)*.8);cannonFx(e);MB.ev(e,cx);switch(e.t){
  case'cborn':for(let i=0;i<26;i++){const d=norm(sph());fx.p(0,mad(e.p,d,3),mul(d,30+R_()*90),.7+R_()*1.1,.10+R_()*.14,0,[.8,.8,.8],6)}fx.p(8,e.p,Z,.07,22,.5,[1,.9,.7],10);sh(.3);break;
  case'cguard':fx.sparks(e.p,8,norm(sub(e.p,f.p)),80,[1,.75,.5],50);fx.p(8,e.p,vf,.06,6,.3,[1,.9,.8],9);break;
  case'bigguard':{// 受け止めた岩の所で光り、岩が前へ砕け散る
   fx.shock(e.p,70,.35,1);fx.p(8,e.p,vf,.06,7,.4,[1,.85,.6],14);fx.p(8,e.p,vf,.20,13,.6,HOT,1.6);for(let i=0;i<46;i++){const d=norm(add(sph(),mul(f.f,.9)));fx.p(0,mad(e.p,d,2),add(vf,mul(d,40+R_()*150)),.35+R_()*.7,.10+R_()*.08,0,i%3?[.8,.8,.8]:HOT,i%3?5:22)}sh(.7);break}
  case'cpush':fx.sparks(e.p,5,f.f,70,[.8,.9,1],30);break;
  case'cgo':fx.shock(e.p,46,.25,.8);fx.p(8,e.p,vf,.05,5,.5,[.9,.95,1],9);for(let i=0;i<18;i++)fx.p(0,add(e.p,mul(sph(),e.r)),add(vf,add(mul(f.f,-30*R_()),mul(sph(),34))),.35+R_()*.4,.08,0,[.8,.82,.85],5);sh(.22);break;
  case'cshell':fx.shock(e.p,80,.3,1.1);fx.p(8,e.p,vf,.05,8,.5,OWN,12);fx.light(e.p,mul(OWN,3500),70,.10);for(let i=0;i<34;i++)fx.p(0,add(e.p,mul(sph(),e.r)),add(vf,add(mul(e.d,-60*R_()),mul(sph(),60))),.5+R_()*.6,.11,0,[.85,.9,.95],14);sh(.5);sc.push(mul(f.f,-1),.8);break;
  case'cback':fx.shock(e.p,70,.3,1);fx.p(8,e.p,vf,.07,14,.4,OWN,14);sh(.35);break;
  case'chit':fx.X.boom(e.p,e.big?1.1:.45,Z,{few:1,air:1,den:.35,L:.4});if(e.big)sh(.6);break;
  case'cbreak':for(let i=0;i<22;i++){const d=norm(sph());fx.p(0,mad(e.p,d,e.r*.6),add(mul(vf,.7),mul(d,20+R_()*60)),.6+R_()*.9,.10+R_()*.12,0,[.75,.75,.75],4)}break;
  case'stray':fx.X.boom(e.p,.9,Z,{air:1});break;
  case'throw':fx.p(8,e.p,Z,.08,12,.4,MARK,5);break;
  case'spot':fx.shock(e.p,60,.3,.6);break;
  case'strike':if(e.col){fx.X.boom(e.p,.6,vf,{air:1,few:1});sh(.4)}else{for(let i=0;i<40;i++){const d=norm(sph());fx.p(0,mad(e.p,d,4),add(vf,mul(d,60+R_()*140)),.25+R_()*.4,.09,0,HOT,20)}fx.shock(e.p,60,.3,1);sh(.4)}break;
  case'cannon':fx.X.boom(e.p,1.6,Z,{air:1,den:.3});fx.strip([e.p,e.q],()=>1.4,HOT,()=>12,21,.3);sh(.8);break;
  case'dig':fx.sand(e.p,1.6);break;
  case'loft':fx.X.boom(e.p,1.4,Z,{air:1,den:.3});sh(.6);break;
  case'jam':case'seg':fx.X.boom(e.p,1.8,Z,{air:1,den:.4});sh(1);break;
  case'quake':sh(.5);break;case'magazine':fx.X.boom(e.p,2.6,Z,{});sh(1.6);break}},
 // 初回の1行。操作を一通り触った後、使える場面でだけ順に1つずつ出す
 hint(f,q){const G=f.g_;if(!G||f.phase!=='play')return null;const n=G.K.filter(c=>c.st==='fly'&&c.t>.4).length,X=f.X;
  if(q.ck_===undefined)q.ck_=q.st_=0;if(G.K.some(c=>c.st==='shell'&&c.t<.05))q.ck_++;if(G.K.some(c=>c.back&&c.t<.05))q.st_++;
  if(X?.act==='core'&&X.m==='chg'&&n&&!(X.wk>0)&&(q.jm_||0)<150){q.jm_=(q.jm_||0)+1;return[0,'溜め撃ちで岩を砲口へ詰める',0]}
  if(q.st_<1&&f.E.some(e=>e.k==='stone'&&e.on))return[0,'岩を撃つと、投げた相手へ戻る',0];
  if(f.s>1100&&q.ck_<2&&n&&f.ch>=1)return[0,'瓦礫に向けて離すと、砲弾になって飛ぶ',0];
  if(f.s>1100&&f.s<3400&&q.ck_<1&&n&&q.fire>8)return[0,'瓦礫が弾を防ぐ　溜めて撃てば砲弾になる',0];return null},
 sound};
