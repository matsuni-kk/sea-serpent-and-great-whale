// 火山の絵。溶岩=lava.js 岩=rock.js 空=sky.js 形=forms.js
import{add,sub,mul,mad,norm,cross,dist,dot,qlook,qmul,qaxis,qrot,sat,smooth,lerp,damp,mix3}from'../../math.js';import{forms}from'./forms.js';import{Lava}from'./lava.js';import{works,FIRES,STEAM,WRECK}from'./works.js';import{Drake}from'./drake_big.js';import{play,warm}from'./snd.js';import{N as DN,SEG,RAD,TH}from'./drake.js';import{shader,SUNV}from'./sky.js';import{course,Z0,RL,AR,FALL,zone,at}from'./land.js';import{around,BLOW}from'./vent.js';import{mobForms,mobs}from'./mobs_look.js';
const WP=(s,l,v)=>{const a=at(C0.main,s);return[a.x-a.hz*l,a.y+v,a.z+a.hx*l]};
const R=Math.random,S=()=>R()*2-1,HOT=[1,.34,.06],ASH=[.16,.15,.15],SOOT=[.035,.032,.034],Z=[0,0,0];
const C0=course(),PD=(()=>{const a=C0.AC,m=C0.main,d=[a[0]-m.x[0],0,a[2]-m.z[0]],l=Math.hypot(...d);return d.map(v=>v/l)})();
// 灰の谷の灰色の曇りは、谷の入口が見えてくる湖の終わりから始める
const sky_=s=>s>14150&&s<15e3?5:zone(s);
let PV=new Map(),NX=new Map(),LV=null,DK=null;const MAG=[1,.05,.42],ST={bk:0,bd:[0,.2,1],bn:2,fin:-1,roar:0,rt:9,sp:0};const list=new Map(),put=(k,id,p,q,s,t)=>(list.get(k)||list.set(k,[]).get(k)).push([id,p,q,s,t]);
const MB=mobs({put}); // 亀・コウモリ・運び屋
// 区間ごとの明るさ [空の光(3), 日差し, 空の色(3), 色の抜き具合]。黒い原=金色の夕日 川=青みの薄暮 湖=硫黄の黄色い霞 灰の谷=灰白の曇り 裂け目=赤黒い影と斜めの日
const AMB=[[.50,.55,.68,1.25,1.05,.92,.84,0],[.58,.74,1.0,.75,.60,.74,1.0,.55],[.5,.6,.85,.40,.70,.80,1.0,.4],[.115,.12,.165,1,1.0,1.02,1.1,0],[.80,.82,.64,1.5,1.38,1.28,.74,.50],[1.15,1.18,1.28,.50,1.22,1.24,1.30,.94],[.42,.42,.50,.9,.75,.62,.62,.1],[.7,.85,1.15,.70,1.0,1.0,1.12,0]];
// 区間ごとの [もやの濃さ, もやの明るさ, 溶岩が岩を照らす強さ]。奥を明るくし、手前の岩と敵を影で見せる
const HZ=[[3.4,1.35,1.75],[3.0,1.30,1.75],[2.0,1.1,1.6],[1,1,1.7],[2.4,1.05,1.75],[2.6,.95,1.45],[2.6,1.3,1.8],[1.4,1.0,1.6]];let hz=HZ[0].slice();
// 締まりと、影に残す色 [締まり,赤,緑,青]。灰の谷だけ灰色の影
const GR=[1.38,1,.40,.22],GA=[1.34,.55,.48,.52];let ga=0;
// 区間ごとの露出。黒い岩を黒いまま見せるため、自動の明るさ合わせを抑える
const EXP=[.60,.68,.50,.62,.55,.67,.80,.60];let ex=.6;
let amb=AMB[0].slice();
// 爆発は小さく、煙は黒と灰。溶岩のだいだい色と敵弾を爆発で隠さない
const tame=fx=>{const X=fx.X;if(X.vol_)return;X.vol_=1;const b=X.boom.bind(X);X.boom=(p,k=1,v,o={})=>{const n=fx.li.length;b(p,Math.min(1.25,k*.66),v,{...o,c:o.c||[.040,.038,.042],den:(o.den??1.15)*1.25,few:o.few??1});for(let i=n;i<fx.li.length;i++)fx.li[i].c=fx.li[i].c.map(x=>x*.45)}};
const mats=/*wgsl*/`if(m>=100&&m<110){let sta=i.t.z>.5;let iy=select(i.t.y,.55,sta);let ix=select(i.t.x,0.,sta);let sh=textureSample(tNoise,sR,(i.lp.xy+i.lp.zx*.7)*.031+i.t.w);let fi=textureSample(tNoise,sR,(i.lp.zy+i.lp.xz*.6)*.17);
  if(m==100){let tl=max(line_(uv.x/1.1,.030),line_(uv.y/1.1,.030));let big=max(line_(uv.x/4.4,.014),line_(uv.y/4.4,.014));let id_=h21(floor(uv/1.1)+floor(i.lp.zx*.2));c=mix(vec3f(.60,.575,.53),vec3f(.76,.74,.70),id_);let soot=smoothstep(.46,.70,sh.r*.7+fi.g*.35);c=mix(c,vec3f(.13,.115,.105),soot*.72);c*=1-.55*tl;c*=1-.6*big;r=.50+.25*fi.r;n=bump(n,i.w,-tl*.025-big*.05);}
  else if(m==101){c=vec3f(.050,.050,.054)*(.7+.7*fi.g);r=.42+.2*sh.g;me=.55;}
  else if(m==102){c=vec3f(1.,.86,.52);em=3.+16.*iy;}
  else if(m==103){c=vec3f(1.,.62,.26);em=7.+9.*iy;}
  else if(m==104){let ck=abs(fract(fi.r*2.6+sh.g*1.7)-.5);let k=1-smoothstep(.03,.13,ck);c=mix(vec3f(.030,.027,.028),vec3f(.085,.075,.072),fi.b);r=.45;tr=sat(k*.62+.30*sh.r*iy);id=.92;n=normalize(n+(vec3f(fi.r,fi.g,fi.b)-.5)*.6);}
  else if(m==106){let up=smoothstep(.10,.55,n.y+(sh.g-.5)*.5);var w=mix(vec3f(.060,.052,.050),vec3f(.120,.100,.090),fi.r)*(.6+.8*sh.g);let ash=mix(vec3f(.17,.172,.18),vec3f(.27,.268,.27),fi.g);let bl_=max(line_(uv.x/2.1,.030),line_(uv.y/1.05,.050));let bk_=h21(floor(vec2f(uv.x/2.1,uv.y/1.05))+floor(i.lp.zx*.11));w*=(.62+.76*bk_)*(1-.6*bl_);c=mix(w,ash,up);r=.93;n=bump(n,i.w,-bl_*.05);n=normalize(n+(vec3f(fi.r,fi.g,fi.b)-.5)*.35);}
  else if(m==109){c=vec3f(.03,.02,.018);r=.9;let fl_=textureSample(tNoise,sR,vec2f(i.lp.x*.21+i.lp.z*.17,i.lp.y*.16-F.cam.w*.55));tr=sat(.34+.62*fl_.r)*smoothstep(.25,.55,fl_.g+.12);id=.92;}
  else if(m==107){c=vec3f(.013,.012,.013)*(.7+fi.g);r=.90;}
  else if(m==108){let dr=smoothstep(.42,.66,sh.r*.6+fi.g*.4);c=mix(vec3f(.020,.017,.018),vec3f(.055,.032,.026),dr);r=mix(.42,.14,dr);n=normalize(n+(vec3f(fi.r,fi.g,fi.b)-.5)*.5);}
  else{c=mix(vec3f(.075,.050,.038),vec3f(.24,.095,.045),smoothstep(.35,.65,sh.r))*(.6+.7*fi.g);r=.74;me=.25;}
  if(m!=102&&m!=103&&!sta&&iy>.01){let pat=smoothstep(.75,.25,sh.g*.6+fi.r*.4);tr=max(tr,sat(iy*(.52+.30*pat)));id=.92;c=mix(c,vec3f(.05),.6*iy);}
  if(ix>.01){c=mix(c,vec3f(1.,.93,.80),sat(ix));em=max(em,ix*2.2);}}
 else `;
export default{id:'volcano',big:{drake:{det:.25,col:0,sw:[260,620]},volcano_bat:{max:16,tex:'volcano_foes',det:.2,col:0,sw:[70,190]},volcano_turtle:{max:6,tex:'volcano_foes',det:.2,col:0,sw:[90,240]},volcano_carrier:{max:6,tex:'volcano_foes',det:.2,col:0,sw:[110,280]}},title:'火山　溶岩と火竜',win:'火竜を火口へ沈めた',sun:SUNV,sune:9,sunc:[5.6,2.9,1.5],cs:[46,190,720],grav:32,dust:ASH,indoor:f=>f.mode==='rail'&&f.s>8520&&f.s<10080,canyon:f=>f.mode==='rail',
 tex:{a:['assets/rock_a.jpg','assets/ground_a.jpg','src/stages/volcano/tex/cliff_a.jpg','src/stages/volcano/tex/scree_a.jpg'],n:['assets/rock_n.jpg','assets/ground_n.jpg','src/stages/volcano/tex/cliff_n.jpg','src/stages/volcano/tex/scree_n.jpg']},
 shader:(n,c,T)=>{c=shader(PD)(n,c,T);if(n==='PROPS')c=T.rep(c,'if(m==0){ // コンクリート',mats+'if(m==0){ // コンクリート');return c},gpu:class extends Lava{constructor(R){super(R);LV=this}async init(){super.init();DK=new Drake(this);await DK.load()}},meshes:()=>mobForms(forms()),statics:F=>works(F),
 expo:cx=>{const f=cx.f,z=f?(f.mode==='ring'?7:sky_(f.s)):0;ex+=(EXP[z]-ex)*Math.min(1,(cx.dt||.016)*1.2);return ex},
 grade:cx=>{const f=cx.f,z=f?(f.mode==='ring'?7:sky_(f.s)):0;ga+=((z===5?1:0)-ga)*Math.min(1,(cx.dt||.016)*1.2);return GR.map((v,i)=>lerp(v,GA[i],ga))},
 why:{溶岩柱:'柱は、光る割れ目が膨らんで1秒後に噴く。その真上を飛ばない',石の柱:'石の柱は、溜め撃ちで折れる',溶岩の幕:'幕の切れ目は、撃つと広がる',火砕流:'後ろの灰の壁は、輪をくぐるか柱を噴かせると離せる',火の玉:'赤い筋の立った所に落ちる',突進:'焼けた筋が光ったら、横へ大きくよける',体:'列が縦に並んだら、その先の割れ目を撃つ'},
 marks:(f,win)=>[{n:'溶岩の幕',s:FALL.a,done:f.s>FALL.b||win,on:false},{n:'火砕流',s:15420,done:f.s>18560||win,on:f.g_?.fr!=null},{n:'火竜',s:f.end,done:win,on:!!f.X}],
 units:{...MB.units,
  drone(e){const q=qlook(e.f||[0,0,1],e.roll||0),t=[e.flash||0,0,0,(e.id*.37)%1];put('drone',e.id,e.p,q,1.25,t);put('droneL',e.id+'L',e.p,q,1.25,[0,e.dv?1.4:.5,0,0])},
  kite(e){const q=qlook(e.f||[0,0,1],e.roll||0),t=[e.flash||0,0,0,(e.id*.37)%1];put('kite',e.id,e.p,q,1.2,t);put('kiteL',e.id+'L',e.p,q,1.2,[0,e.dv?1.4:.5,0,0])},
  carp(e,cx){const v=e.v&&dot(e.v,e.v)>1?norm(e.v):e.f||[0,0,1],q=qlook(v,0),w=.45*Math.sin(cx.time*13+e.id);if(!e.on&&e.p[1]<-50)return;put('carp',e.id,e.p,q,1.15,[e.flash||0,.5,0,(e.id*.37)%1]);const b=add(e.p,qrot(q,[0,0,1.9*1.15]));put('carpT',e.id+'t',b,qmul(q,qaxis([0,1,0],w)),1.15,[e.flash||0,.5,0,(e.id*.37)%1])},
  hauler(e){const q=qlook(e.f||[0,0,1],(e.roll||0)*.5),h=e.hot>0?.55+.45*sat(e.hot/2):0;put('hauler',e.id,e.p,q,1,[e.flash||0,h,0,.3]);put('haulerL',e.id+'L',e.p,q,1,[0,.4+h,0,0])}},
 // 火竜: 体の姿勢を送り、溶岩を割る所・焼けた煙・予兆の線・火の玉を足す
 boss(X,cx){const{f,fx,dt,time}=cx;if(!DK)return;X.roar_=ST.roar;X.rt_=ST.rt;DK.pose(X,f,dt||0,time);const nd=X.nd,wl=[],wk=[];if(nd.length<DN)return;const hot=X.hv||0;
  for(let i=1;i<DN;i++){const a=nd[i-1].p,b=nd[i].p,r=RAD*TH(i/(DN-1)),on=Math.abs(b[1]-RL)<r+3;if((a[1]-RL)*(b[1]-RL)<0||on&&i%4===0){const p=[b[0],RL,b[2]];if(wl.length<8){wl.push(p);wk.push([p,r*1.15+5])}
    if(dt>0){const v=mul(sub(b,nd[i].pp),1/Math.max(dt,.004)),sp=Math.min(1,len_(v)/60);if(R()<.75*sp){const e=S()<0?-1:1,q=add(p,[S()*r,1,S()*r]);fx.p(0,q,add(mul(v,.35),[S()*22,18+R()*46,S()*22]),.7+R()*.7,.26+R()*.30,0,HOT,20)}if(R()<.16*sp&&dist(p,f.p)>95)fx.p(2,add(p,[S()*r,6,S()*r]),[S()*5,14+R()*10,S()*5],1.6+R(),4+R()*4,1.3,SOOT,.30)}}
   if(dt>0&&hot>.1&&R()<.10*hot&&dist(b,f.p)>95)fx.p(2,add(b,[S()*r,r,S()*r]),[S()*6,16+R()*14,S()*6],1.6+R(),4+R()*4,1.4,SOOT,.38);if(dt>0&&hot>.1&&R()<.16*hot)fx.p(0,add(b,[S()*r,r*.6,S()*r]),[S()*16,16+R()*26,S()*16],.8+R()*.6,.15,0,HOT,24);
   // 溶岩から出た体から、溶けた滴が落ちる
   if(dt>0&&b[1]>RL+r&&b[1]<RL+70&&R()<.10*Math.exp(-(b[1]-RL)/34))fx.p(0,add(b,[S()*r*.6,-r,S()*r*.6]),[S()*3,-4,S()*3],1.2,.30+R()*.25,0,HOT,18)}
  ST.wl=wl;ST.wk=wk;
  const J=mad(DK.hp,DK.hf,13);if(dt>0&&X.jaw>.35){if(R()<X.jaw*.5)fx.p(0,J,add(mul(DK.hf,30+R()*50),[S()*14,S()*14,S()*14]),.5+R()*.4,.14,0,HOT,26)}if(X.charge>0&&dt>0){const c=X.charge;fx.p(8,J,X.v,.022,4+7*c,0,[1,.62,.24],16*c);fx.p(8,J,X.v,.03,12+14*c,0,HOT,1.6*c);for(let i=0;i<2;i++){const d=norm([S(),S(),S()]);fx.p(0,mad(J,d,22+R()*14),mul(d,-52),.38,.13,0,HOT,30)}}
  // 突進の通り道。敵の弾と同じ赤紫で、1.2秒前から見せる
  if(X.lane&&X.m==='ram'&&X.mt<2){const[A,P,E,d]=X.lane,u=sat(X.mt/1.2),a=(.25+.75*u)*sat((2-X.mt)*3),pts=[];for(let i=0;i<=14;i++)pts.push(mix3(A,E,i/14));fx.strip(pts,()=>7.5,MAG,i=>.28*a*Math.min(1,i*.4),21,.3);fx.strip(pts,()=>.75,[1,.35,.62],i=>3.2*a*(.45+.55*Math.sin(time*30-i*1.4)),21,.3)}
  // 火の玉。落ちる場所に縦の筋と輪
  for(const b of X.bol){const u=sat(b.t/b.T),a=.35+.65*u;if(b.g){const g=b.g;fx.strip([add(g,[0,-16,0]),add(g,[0,8,0]),add(g,[0,46,0])],()=>.55,MAG,i=>[2.6,2.6,0][i]*a,21,.3);const C=[],r=11*(1.8-.8*u);for(let i=0;i<=26;i++){const t=i/26*6.28319;C.push(add(g,[Math.cos(t)*r,-9,Math.sin(t)*r]))}fx.strip(C,()=>.5,MAG,()=>2.6*a,21,.3)}
   if(b.p&&dt>0){fx.p(8,b.p,[0,0,0],.022,5.5,0,[1,.60,.22],24);fx.p(8,b.p,[0,0,0],.03,13,0,HOT,2.2);fx.trail('bo'+b.id,b.p,1,18,{w:2.6,g:.4,c:HOT,k:21,al:7,L:.40});if(R()<.6)fx.p(2,b.p,[S()*5,S()*5,S()*5],1.1+R()*.6,2.6+R()*2.4,1.6,SOOT,.45)}}},
 draw(cx){const{f,R:R_,fx,dt,time}=cx,G=f.g_;tame(fx);if(!G?.L)return;MB.draw(cx);const z=f.mode==='ring'?7:zone(f.s),zl=f.mode==='ring'?7:sky_(f.s);if(Math.abs(f.s-(ST.ls??1e9))>400){cx.init_=0;ex=EXP[zl]}ST.ls=f.s;/* 途中から始めた時は、その場所の明るさから始める */const k=1-Math.exp(-(dt||0)*(z===3||amb[0]<.3?2.6:1.3)),A=ST.fin>0?AMB[7].map((v,i)=>v*(1+[.35,.35,.30,1.6,1.1,1.0,.9,0][i]*smooth(1.2,5,ST.fin))):AMB[zl];/* 最後の噴火で煙が割れ、空が明るく開ける */for(let i=0;i<8;i++)amb[i]=cx.dt>0&&cx.init_?lerp(amb[i],A[i],k):A[i];for(let i=0;i<3;i++)hz[i]=cx.dt>0&&cx.init_?lerp(hz[i],HZ[zl][i],k):HZ[zl][i];cx.init_=1;if(!f.X){DK?.pose(null);ST.fin=-1}
  // 稲妻: 灰の谷と火口の空。光った瞬間だけ谷の輪郭が浮かぶ
  if(dt>0){ST.bk*=Math.exp(-dt*(ST.bk>.5?16:7));if((z===5||z===7)&&(ST.bn-=dt)<=0){ST.bn=z===5?1.5+R()*2.2:6+R()*7;ST.bk=1;const a=(R()-.5)*.95,h=f.f,c=Math.cos(a),q=Math.sin(a);ST.bd=norm([h[0]*c-h[2]*q,.17+R()*.12,h[2]*c+h[0]*q]);ST.th=1}ST.rt+=dt;ST.roar*=Math.exp(-dt*.9)}const fk=ST.bk*(Math.sin(time*90)>-.3?1:.4);
  // 火砕流: 後ろの灰の壁の先が、両脇から追い越してくる
  if(G.fr!==null&&G.fr!==undefined&&dt>0){const w=sat(1-(G.fd-10)/210),n=Math.floor(1+w*3.4+R());for(let i=0;i<n;i++){const e=R()<.5?-1:1,l=e*(33+R()*26-w*6),p=f.P(f.s+R()*46-14,l,-16+R()*46);fx.p(3,p,add(mul(f.f,(f.vs||150)*(1.02+R()*.30)),[S()*8,5+R()*12,S()*8]),1.0+R()*.8,8+R()*9,1.5,R()<.3?[.21,.20,.20]:[.085,.083,.088],.42+.25*w)}if(R()<.5*w)fx.p(0,f.P(f.s+R()*30,(R()<.5?-1:1)*(24+R()*20),R()*30-8),mul(f.f,(f.vs||150)*1.2),.8,.12,0,HOT,26)}
  // 灰の谷の、まだ燃えている家。炎と火の粉、低い煙
  if(z===5&&dt>0){if(!FIRES.w){FIRES.w=1;for(const q of FIRES){const a=at(f.C.main,q[0]);q.p=[a.x-a.hz*q[1],a.y+q[2],a.z+a.hx*q[1]]}}for(const q of FIRES){const d=q[0]-f.s;if(d<-20||d>560)continue;const g=q.g??=[.35,.7,1.25,.5,1.9][(q[0]*7+q[1]*13+700|0)%5];if(R()<.30+.12*g)fx.p(1,add(q.p,[S()*3*g,S()*1.5,S()*3*g]),[S()*2,(6+R()*7)*(.6+.5*g),S()*2],.45+R()*.5,(1.3+R()*2.0)*(.5+.6*g),1.2,HOT,1.3);if(R()<.10)fx.p(0,q.p,[S()*6,12+R()*14,S()*6],1.4+R(),.13,0,HOT,22);if(R()<.05+.11*g)fx.p(2,add(q.p,[0,5,0]),[6+S()*2,9+7*g,S()*3],3.6+R()*1.5,(3+R()*5)*(.6+.6*g),.6,SOOT,.40)}}
  // 黒い原: 墜ちた艦の折れ口から上がる、太い黒煙と残り火
  if(z===0&&dt>0&&f.s<1000){for(const[s,l,h]of WRECK)if(R()<.34)fx.p(2,WP(s+S()*12,l+S()*10,h),[7+S()*3,17+R()*9,5+S()*3],5+R()*2.5,13+R()*13,.35,[.045,.040,.040],.50);if(R()<.5){const q=WRECK[0];fx.p(1,WP(q[0]+S()*9,q[1]+S()*9,q[2]-8),[S()*2,9+R()*8,S()*2],.8+R()*.5,4+R()*4,1.1,HOT,1.3)}}
  // 湖: 岩の帆の根元から、硫黄を含んだ白い湯気が立ち昇る。風で流れて帆の間に帯を作る
  if(z===4&&dt>0)for(const q of STEAM){const d=q[0]-f.s;if(d<-60||d>1100)continue;if(R()<(d<500?.30:.16))fx.p(3,WP(q[0]+S()*q[2]*.45,q[1]+S()*10,-at(f.C.main,q[0]).c+3+R()*8),[5+S()*4,15+R()*13,4+S()*4],3.4+R()*2.4,9+R()*12,.5,[.60,.56,.44],.30)}
  // 滝の裏: 幕の足元で砕ける溶岩。大きな火の粉と、下から照らされた煙
  if(z===2&&f.s>FALL.a-420&&f.s<FALL.b&&dt>0){for(let i=0;i<3;i++){const s=f.s+20+R()*R()*420;if(s<FALL.a||s>FALL.b)continue;const c=at(f.C.main,s).c,l=FALL.u+S()*5;fx.p(0,WP(s,l,-c+2),[S()*24,22+R()*46,S()*24],1.0+R()*1.1,.22+R()*.5,0,HOT,22);if(R()<.55)fx.p(2,WP(s,l-6*R(),-c+5),[S()*9,15+R()*17,S()*9],2.2+R()*1.3,8+R()*10,.8,[.075,.050,.042],.42);if(R()<.5)fx.p(0,WP(s,l-1,30+R()*20),[S()*4,-10,S()*4],2.6,.35+R()*.6,0,HOT,16)}}
  // 近い順に16個まで: 噴いている物を優先
  const V=around(f).filter(([q,c])=>c.st!==4||c.fall<2.5).sort((a,b)=>(b[1].st===2)-(a[1].st===2)||dist(a[0].p,f.p)-dist(b[0].p,f.p)).slice(0,16);if(ST.fin>=0){ST.fin+=dt||0;const C=f.C.AC;for(let i=0;i<8;i++){const a=i*2.4,r=i?16+i*7:0,t=ST.fin-i*.13;if(t>0&&t<5&&V.length<16)V.unshift([{p:[C[0]+Math.cos(a)*r,RL,C[2]+Math.sin(a)*r],h:i?190+((i*53)%90):300,sd:(i*.37)%1},t<BLOW?{st:2,T:BLOW-t}:{st:3,ct:t-BLOW}])}V.length=Math.min(V.length,16)}
  LV.set({glow:hz[2],bolt:ST.bd,boltK:fk,wake:ST.wk,vents:V,T:time,gate:G.gate,dir:f.mode==='rail'?[f.f[0],f.f[2]]:[1,0],amb:[amb[0]+1.5*fk,amb[1]+1.6*fk,amb[2]+2.2*fk,amb[3]]});LV.hd.set([amb[4],amb[5],amb[6],amb[7]],60);LV.hd.set([hz[0],hz[1]],50);ST.wk=null;
  for(const[k,A]of list)R_.batch(k,()=>{for(const[id,p,q,s,t]of A){const o=PV.get(id)||[p,q,s];R_.inst(p,q,s,o[0],o[1],o[2],t);NX.set(id,[p,q,s])}});list.clear();PV=NX;NX=new Map();
  if(dt>0)for(const[q,c]of V){const d=dist(q.p,f.p);if(c.st===2&&d<700){const te=BLOW-c.T;if(R()<.8)fx.p(2,add(q.p,[S()*9,20+R()*60*sat(te*2),S()*9]),[S()*9,26+R()*24,S()*9],1.8+R(),6+R()*7,1.2,SOOT,.5)}else if(c.st===0&&d<420&&R()<.05)fx.p(0,add(q.p,[S()*3,1,S()*3]),[S()*9,18+R()*22,S()*9],.7+R()*.5,.13,0,HOT,20);else if(c.st===1&&R()<.7)fx.p(0,add(q.p,[S()*6,2,S()*6]),[S()*16,30+R()*50,S()*16],.7+R()*.5,.16,0,HOT,30);else if(c.st===3&&(c.ct||0)<5&&R()<.25)fx.p(2,add(q.p,[S()*8,10+R()*40,S()*8]),[S()*3,9,S()*3],2.4,5,.8,SOOT,.28)}},
 lights(Ls,cx){const f=cx.f,G=f.g_;if(!G?.L)return;
  // 自機の砲と噴射の青緑で、近い岩壁を塗りつぶさない
  const cave=f.mode==='rail'&&f.s>8300&&f.s<10200;for(const l of Ls)if(l.c[2]>l.c[0]*.8)l.c=mul(l.c,cave?.07:.30);
  // 縁の光: 自機と、近い敵の向こう側の上から当て、輪郭だけを出す
  Ls.push({p:add(mad(f.p,f.f,17),[0,12,0]),r:36,c:[1700,900,420]});{const L=f.E.filter(e=>e.on&&e.hp>0&&!e.own&&!e.gone).map(e=>[e,dist(e.p,f.p)]).filter(q=>q[1]>30&&q[1]<430).sort((a,b)=>a[1]-b[1]).slice(0,6);for(const[e,d]of L)Ls.push({p:add(mad(e.p,sub(e.p,f.p),15/d),[0,15,0]),r:44,c:[3000,1650,820]})}
  if(f.X?.nd?.[3]){const n=f.X.nd[3].p,d=dist(n,f.p)||1;Ls.push({p:add(mad(n,sub(n,f.p),46/d),[0,44,0]),r:170,c:[26000,13000,5600]})}const X=f.X;if(X&&DK?.hp){const c=Math.max(X.charge||0,X.jaw*.35,X.hv||0);if(c>.05)Ls.push({p:mad(DK.hp,DK.hf,15),r:120,c:mul(HOT,9000*c)});if(X.hv>.05)for(const i of[5,10,16])if(X.nd[i])Ls.push({p:add(X.nd[i].p,[0,-13,0]),r:120,c:mul(HOT,2800*X.hv*sat(X.hv*2.4-i*.07))});for(const w of(ST.wl||[]).slice(0,5))Ls.push({p:add(w,[0,7,0]),r:85,c:mul(HOT,3600)})}if(f.mode==='rail'&&zone(f.s)===5&&FIRES.w){let n=0;for(const q of FIRES)if(q[0]>f.s-10&&q[0]<f.s+520&&n++<9)Ls.push({p:add(q.p,[0,3,0]),r:64,c:mul(HOT,1900+500*Math.sin(cx.time*9+q[0]))})}if(ST.bk>.05)Ls.push({p:add(cx.cam.p,mul(ST.bd,240)),r:700,c:[26000*ST.bk,27000*ST.bk,44000*ST.bk]});for(const[q,c]of around(f)){if(Ls.length>=60)break;const d=dist(q.p,cx.cam.p);if(d>900)continue;if(c.st===2){const te=BLOW-c.T,k=smooth(0,.25,te);for(const h of[14,50])Ls.push({p:add(q.p,[0,h,0]),r:210,c:mul(HOT,26000*k)})}else if(c.st===1)Ls.push({p:add(q.p,[0,9,0]),r:130,c:mul(HOT,16000*(1.1-c.T))});else if(c.st===3&&(c.ct||0)<3)Ls.push({p:add(q.p,[0,22,0]),r:130,c:mul(HOT,9000*Math.exp(-c.ct*1.2))})}},
 // できごとの絵
 ev(e,cx){MB.ev(e,cx);const{f,fx,cam}=cx,sh=v=>{if(cam)cam.sh=Math.max(cam.sh||0,v*(e.p?1/(1+dist(e.p,cam.p)/260):1))},hot=(p,n,s,r=5)=>{for(let i=0;i<n;i++)fx.p(0,add(p,[S()*r,1,S()*r]),[S()*s*.7,s*(.5+R()),S()*s*.7],.6+R()*.8,.16+R()*.26,0,HOT,26)};switch(e.t){
  case'vhit':hot(e.p,3,26,4);break;
  case'vopen':hot(e.p,16,44,7);fx.p(8,add(e.p,[0,4,0]),[0,0,0],.12,16,0,HOT,7);fx.shock(add(e.p,[0,4,0]),22,.35,.8);break;
  case'erupt':hot(e.p,26,88,8);fx.shock(add(e.p,[0,18,0]),60,.5,1);for(let i=0;i<6;i++)fx.p(2,add(e.p,[S()*12,8,S()*12]),[S()*26,22+R()*20,S()*26],1.8+R(),7+R()*6,1.6,SOOT,.5);sh(.42);break;
  case'cool':for(let i=0;i<8;i++)fx.p(3,add(e.p,[S()*9,8+R()*60,S()*9]),[S()*6,9,S()*6],1.6+R(),4+R()*4,1.2,[.17,.165,.17],.35);break;
  case'psnap':fx.dust(e.p,3,[.13,.125,.125],16);hot(e.p,10,40,8);for(let i=0;i<7;i++)fx.dust(add(e.p,[S()*8,S()*18,S()*8]),1.4,[.10,.095,.095],3);sh(.35);break;
  case'redhot':fx.p(8,e.p,[0,0,0],.18,26,0,HOT,7);hot(e.p,22,50,10);break;
  case'hfall':for(let i=0;i<4;i++)fx.X.at(i*.14,()=>fx.explode(add(e.p,[S()*12,S()*6,S()*12]),.9));break;
  case'gopen':hot(e.p,7,30,4);break;
  case'gate':hot(add(e.p,[0,14,0]),14,16,16);break;
  case'fsplit':for(let i=0;i<12;i++)fx.p(3,add(e.p,[S()*20,R()*50,S()*20]),[S()*40,20+R()*20,S()*40],1.4,8+R()*6,1.8,[.10,.10,.105],.55);break;
  case'sizzle':fx.p(0,e.p,[S()*20,20,S()*20],.4,.12,0,HOT,24);break;
  case'scald':for(let i=0;i<9;i++){const n=f.X?.nd[i];if(n)hot(n.p,7,58,8)}fx.shock(e.p,90,.7,1.2);fx.p(8,e.p,[0,0,0],.16,42,0,HOT,8);ST.roar=1;ST.rt=0;sh(.9);break;
  case'chill':for(let i=0;i<16;i++){const n=f.X?.nd[i];if(n)fx.p(3,add(n.p,[S()*6,6,S()*6]),[S()*6,12,S()*6],1.8+R(),5+R()*4,1.3,[.20,.195,.20],.34)}break;
  case'roar':ST.roar=1;ST.rt=0;if(DK?.hp)for(let i=0;i<4;i++)fx.X.at(i*.13,()=>fx.shock(mad(DK.hp,DK.hf,18),70+i*22,.7,.9));sh(.8);break;
  case'rage':ST.roar=1;ST.rt=0;break;
  case'rush':sh(.6);break;
  case'bite':sh(1);fx.shock(e.p,34,.30,1.1);for(let i=0;i<14;i++){const a=R()*6.283,u=R()*2-1,q=Math.sqrt(1-u*u),v=26+R()*46;fx.p(8,e.p,[Math.cos(a)*q*v,u*v*.7,Math.sin(a)*q*v],.35+R()*.35,.5+R()*.6,0,HOT,3)}break; // 牙が噛み合う
  case'finale':ST.fin=0;fx.shock(e.p,340,1.4,1.4);for(let i=0;i<30;i++)fx.p(2,add(e.p,[S()*70,10+R()*60,S()*70]),[S()*34,40+R()*50,S()*34],3+R()*2,16+R()*16,1.4,SOOT,.6);hot(e.p,120,150,60);if(cam)cam.sh=1.3;break}},
 // 音。溶岩・石・火竜は自作(snd.js)、機械は元からある音
 sound(e,au){warm(au);if(MB.sound(e,au))return true;const f=(...a)=>au.f(...a),r=()=>.95+R()*.1,p=(k,o)=>play(au,k,e.p,o);if(ST.th){ST.th=0;play(au,'thunder',null,{g:-9,delay:.35+R()*.7,rate:.8+R()*.3})}switch(e.t){
  case'vhit':if(au.lim('vhit',.06))p('crack',{g:-13+5*e.k,rate:1.5+.5*e.k,near:.25});return true;
  case'vopen':p('crack',{g:2,rate:.95,near:.22});p('swell',{g:-3,near:.22});return true;
  case'erupt':p('erupt',{g:6,near:.18});return true;
  case'cool':if(au.lim('cool',.3))p('cool',{g:-6,near:.3});return true;
  case'psnap':p('snap',{g:3,near:.25});return true;
  case'redhot':p('cool',{g:0,rate:1.35,near:.25});f('warn_pull',e.p,{rate:1.4,g:0,near:.35});return true;
  case'hfall':f('blast_l',e.p,{rate:.85*r(),g:1,near:.3});f('break_metal',e.p,{rate:.7,g:3,near:.35});return true;
  case'gate':p('splash',{g:2});return true;
  case'gopen':if(au.lim('gopen',.12))p('splash',{g:-7,rate:1.3,near:.25});return true;
  case'pyro':play(au,'surge',null,{g:4});f('warn_wall',null,{rate:.7,g:3});return true;
  case'fsplit':play(au,'splash',null,{g:0,rate:.7});return true;
  case'fled':f('pass_large',null,{rate:.7,g:3});return true;
  case'sizzle':if(au.lim('siz',.12))p('cool',{g:-10,rate:1.8,near:.3});return true;
  case'scald':p('scream',{g:7,near:.12});p('erupt',{g:0,rate:1.3,near:.2});return true;
  case'chill':p('cool',{g:4,rate:.6,near:.15});return true;
  case'dact':if(e.k==='dive'||e.k==='rain')p('roar',{g:0,rate:1.25,near:.14});return true;
  case'roar':play(au,'roar',null,{g:6});return true;
  case'rage':play(au,'roar',null,{g:5,rate:.85});return true;
  case'bite':f('blast_s',e.p,{rate:.62,g:5,near:.12});f('break_rock',e.p,{rate:.75,g:2,near:.2});return true;
  case'rush':f('pass_large',e.p,{rate:.6,g:7,near:.2});p('roar',{g:3,rate:1.45,near:.12});return true;
  case'bolide':f('launch',e.p,{rate:.6*r(),g:3,near:.3});p('splash',{g:0,rate:.8,near:.2});return true;
  case'finale':play(au,'erupt',null,{g:9,rate:.55});play(au,'roar',null,{g:2,rate:.6,delay:.2});play(au,'thunder',null,{g:4,rate:.7,delay:.6});return true}
  return false},
 // 案内。まだ試していない事だけを出す
 hint(f,q){const G=f.g_;if(!G?.L)return null;const X=f.X;if(X){if(X.m==='ram'&&X.mt<1.5)return[null,'突っ込んでくる　横へ大きくよける',-1];if(X.heat>0)return q.dr_>2?null:(q.dt_!==X.stn&&(q.dt_=X.stn,q.dr_=(q.dr_||0)+1),[null,'鱗が焼けて柔らかい　いまのうちに撃ち込む',-1]);if(!X.stn&&X.act!=='in'&&X.act!=='die')return[null,'火竜の行く先で光る割れ目を撃ち抜き、柱で焼く',-1];return null}
  if(f.mode!=='rail')return null;if(f.s>1150&&f.s<2560&&G.used<3)return[null,'光る割れ目を撃ち抜くと、1秒後に溶岩の柱が噴く',-1];if(!q.ha_&&f.E.some(e=>e.k==='hauler'&&!(e.hot>0)&&e.hp>0)){if(f.E.some(e=>e.k==='hauler'&&e.hot>0))q.ha_=1;return[null,'白い輸送機は、柱で焼いて赤くすると弾が通る',-1]}
  for(const[k,t]of MOB_HINT){const e=f.E.find(o=>o.k===k&&o.hp>0&&o.on);if(e&&(q['g_'+k]??=e.g)===e.g)return[null,t,-1]}
  const g=G.gate?.find(o=>!o.gone&&o.s-f.s<520&&o.s>f.s);if(g)return[null,'溶岩の幕は、切れ目を撃って広げ、中をくぐる',-1];if(G.fr!=null&&f.s<16400)return[null,'後ろから火砕流　輪をくぐるか柱を噴かせて離す',-1];return null}};
const len_=v=>Math.hypot(v[0],v[1],v[2]);
// 足した敵は、それぞれ初めて出た1組の間だけ倒し方を出す
const MOB_HINT=[['turtle','亀は、首を出した時だけ弾が通る　柱でも焼ける'],['carrier','抱えた火山弾を撃つと、隣の運び屋まで爆発する'],['bat','群れが縮んで光った時に撃つと、火が燃え移る']];
