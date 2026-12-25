// 氷の地形。固い氷の中身・雪の吹きだまり・磨かれた壁を、飛ぶ道に沿った断面で作る。描画から独立し、Nodeとワーカーでも読む
import{trackField}from'../track.js';import{n2,n3,fbm2,ridge2}from'../../noise.js';import{smooth,lerp,sat,clamp}from'../../math.js';
import{course,pol,zone,faceAt,roof,hole,river,place,Z0,LAKE,SUN,DS}from'./plan.js';
const hs=(a,b,c)=>{let h=Math.imul(a,374761393)^Math.imul(b,668265263)^Math.imul(c,1274126177);h=Math.imul(h^h>>>13,1103515245);return((h^h>>>16)>>>0)/4294967296};
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25},smax=(a,b,k)=>-smin(-a,-b,k);
export function field(C){const m=C.main,AC=C.AC,[lx0,lz0,lx1,lz1,LR]=C.lake;
 const PX=[];for(let i=0;i<m.N;i+=48)PX.push([m.x[i],m.z[i]]);PX.push([AC[0],AC[2]]);
 const away=(x,z)=>{let b=1e12;for(let i=1;i<PX.length;i++){const p=PX[i-1],q=PX[i],u=q[0]-p[0],v=q[1]-p[1],k=sat(((x-p[0])*u+(z-p[1])*v)/(u*u+v*v||1)),a=x-p[0]-u*k,c=z-p[1]-v*k,D=a*a+c*c;if(D<b)b=D}return Math.sqrt(b)};
 const lakeD=(x,z)=>{const u=lx1-lx0,v=lz1-lz0,k=sat(((x-lx0)*u+(z-lz0)*v)/(u*u+v*v)),a=x-lx0-u*k,b=z-lz0-v*k;return Math.sqrt(a*a+b*b)};
 // 氷河の先端(海と氷の境)。1=氷河の上 0=海
 const land=(x,z)=>Math.max(smooth(0,150,x-3560-n2(z/420+3,.5)*170-n2(z/110,7.5)*40),smooth(0,150,z-2100-n2(x/420+3,4.5)*170-n2(x/110,2.5)*40));
 // 太陽の方角だけ峰を低くする。流氷原と湖から、低い太陽がいつも稜線の上に見える
 const EYE=[500,1500,2500,3300,17000,18000,19000,20000,C.L-1].map(s=>place(m,s,0,0)),gap=(x,z)=>{let k=1;for(const p of EYE){const a=x-p[0],b=z-p[2],u=a*SUN[0]+b*SUN[2];if(u<=0)continue;k=Math.min(k,smooth(.10,.34,Math.abs(a*SUN[2]-b*SUN[0])/u))}return lerp(.40,1,k)};
 // 遠くの地表: 海は平らな氷原(氷山は works が置く)、陸は雪原の上に岩の峰
 function wild(x,z,d){const L=land(x,z),roll=n2(x/340,z/340)*22+n2(x/120,z/120)*6;let sea=.6+Math.max(0,n2(x/70,z/70))*2;
  let g=176+roll;const k=smooth(620,2600,d);if(k>0){const f=ridge2(x/2300+4.1,z/2300+1.7,5);g+=k*(Math.pow(Math.max(0,f-.16),1.25)*1750*gap(x,z)+40*n2(x/300,z/300))}
  let h=lerp(sea,g,L);const q=lakeD(x,z);if(q<LR+700)h=lerp(LAKE+Math.max(0,n2(x/90,z/90))*.8,h,smooth(LR-60,LR+520,q+n2(x/260,z/260)*120));return h}
 // 柱ごとに決まる値。o=航路から見た位置
 const S0=smooth;
 function colZ(z,o,c,out){const s=o.s,n=c.n,sd=c.sd,x=c.x,zz=c.z,w=o.w;let cap=-1e3,Lw=1e4,fl=0,top;
  const blk=(S,A)=>{const k=Math.floor(s/S+c.wb*.35);return hs(k,sd+5,S|0)*A};
  if(z===0){top=.6-o.y+Math.max(0,n2(x/34,zz/34)-.18)*9+Math.max(0,n2(x/11,zz/11))*1.2}
  else if(z===1){const b1=blk(23,1),b2=blk(9,1);cap=(sd<0?92:104)+c.wa*16+n2(s/90,sd*9)*10;Lw=w+(1-c.pl)*(3+b1*13+b2*4+Math.max(0,c.wa)*8);const e=n-Lw;top=cap+(b1*15+b2*5)*S0(60,6,e)+Math.max(0,e)*.10+c.wb*5;fl=c.f}
  else if(z===2){if(sd<0){const b1=blk(21,1),b2=blk(8,1);cap=58+c.wa*9;Lw=w+(1-c.pl)*(3+b1*10+b2*4);const e=n-Lw;top=cap+(b1*9+b2*4)*S0(50,6,e)-Math.max(0,e)*.05+c.wb*5;fl=c.f}
   else{// 右は雪の斜面。沢と尾根が上から下へ走る
    const e=Math.max(0,n-w*.35),gu=n2(s/150,9.5)*26+n2(s/58,3.5)*9;top=-o.c+c.f*.5+e*e/(e+70)*.70+gu*S0(40,220,e)+S0(150,330,e)*18*n2(x/70,zz/70);Lw=1e4;cap=-1e3}}
  else if(z===3){const b1=blk(27,1);cap=128+c.wa*14;const cv=S0(13800,14020,s)*(1-S0(14480,14680,s));Lw=w+(1-c.pl)*(2+b1*7+Math.max(0,c.wa)*9)*(1-cv)+cv*(20+c.wa*14);top=cap+Math.max(0,n-w)*.06+c.wb*6+b1*8*S0(50,6,n-Lw);fl=c.f;out.cv=cv}
  else{const q=Math.min(c.lk,1e4);top=LAKE-o.y+Math.max(0,n2(x/60,zz/60))*.6;const ent=1-S0(Z0[4]+140,Z0[4]+560,s);if(ent>0){const b1=blk(22,1);cap=118*ent;Lw=w+(1-ent)*220+b1*12;top=cap+c.wb*5;fl=c.f}else{const bk=S0(LR-40,LR+420,q+c.wa*60);top+=bk*(120+c.wb*20)}}
  out.rf=(z===1||z===3)&&n<w+40?c.rf:0;out.cap=cap;out.Lw=Lw;out.fl=fl;out.top=top;if(out.rf>0&&z===1)out.top=out.cap=Math.max(top,cap+6)}
 const s0w=o=>o.w;
 // 裂け目(幅3〜6m・奥行き最大18m)と、段(棚の下が3〜5m張り出す)
 const cut=(s,v,sd,z)=>{let a=0;for(let i=-1;i<=1;i++){const k=Math.floor(s/57)+i,r=hs(k,sd+9,71);if(r<.34)continue;const c=(k+.15+.7*hs(k,sd+9,72))*57+n2(v/24+k,sd*3.1)*7,w=(1.6+2.2*hs(k,sd+9,73))*smooth(-40,30,v+60*r),d=Math.abs(s-c);if(d<w+3)a=Math.max(a,(8+12*r)*smooth(w+2.2,w*.4,d))}const kb=Math.floor(s/83+sd*.4),h1=-6+46*hs(kb,sd+3,74),h2=h1+22+20*hs(kb,sd+3,75),q=hs(kb,sd+3,76);if(z!==3)a+=(3+3*q)*(smooth(h1-1.4,h1+1.4,v)+.8*smooth(h2-1.4,h2+1.4,v))-2;return a};
 // 断面。正=空いている距離
 function sec(z,o,v,c,q){const n=c.n,sd=c.sd,s=o.s;const up=(v-q.top)*.82;if(q.cap<-900)return up;let L=q.Lw;const np=1-c.pl;
  if(z===3){// 底へ細くなり、上は波打って閉じかける
   L*=lerp(.42,1,S0(-62,-20,v));L-=np*S0(40,120,v)*(12+14*n2(s/120,v/70+sd*5))*(1-(q.cv||0));L-=c.pl*S0(50,120,v)*16;L+=np*(n2(s/24+v*.02,v/19+sd*9)*3.4);if(q.cv)L+=q.cv*(12*S0(90,20,Math.abs(v-8)))}
  else{L+=v*.07*np;L+=np*(6+n2(s/15+sd*40,v/62)*3.6+n2(s/41,v/33+sd*7)*4.2);
   if(c.pl>0)L+=c.pl*S0(faceTop(c)+2,faceTop(c)+14,v)*5}
  if(np>.5&&n>s0w(o)-2)L+=cut(s,v,sd,z)*np;
  // 磨かれた面は、割れた氷の柱(works の wall)を前に立てる分だけ奥へ下げる
  L+=c.pl*16;
  // 頭の上を覆う氷。壁から楕円の弧を描いて閉じ、波打つ
  if(q.rf>0){const hg=(z===1?60:62)+6*n2(s/47,n*sd/31+3)+2.2*n2(s/17,n*sd/13),u=sat((v+8)/hg),E=(o.w+6+c.pl*16)*Math.pow(Math.max(0,1-Math.pow(u,2.4)),.42)-34*S0(hg-12,hg+14,v+8)+1.6*n2(s/13,v/9+sd*3);L=lerp(L,Math.min(L,E),q.rf)}
  // 雪庇: 崖の縁から雪が張り出す
  const cr=q.top-Math.max(0,n-L)*.1;L-=S0(cr-15,cr-3,v)*(7+5*c.wb)*(z===3?.6:1);
  const can=smin(L-n,v+o.c-q.fl,z===3?18:12);return Math.max(can,up)}
 const faceTop=c=>c.fc?c.fc.v1:46;
 // 立っている氷の板(流氷原と湖)
 const slab=(o,v,c)=>{const f=c.sl;if(!f)return 1e3;const w=o.w,n=c.n,e=Math.max(f.s0-o.s,o.s-f.s1),tp=lerp(4-o.c,f.v1+1+c.wa*5+hs(Math.floor(o.s/31),f.i,3)*8,smooth(f.s0-4,f.s0+52,o.s)*(1-smooth(f.s1-52,f.s1+4,o.s))),back=n-w-f.th-c.wa*16-hs(Math.floor(o.s/19),f.i,9)*9,lip=S0(tp-9,tp-2,v)*3;const q=hs(f.i,o.s>(f.s0+f.s1)/2?1:2,4);return Math.max(w+15-lip-n,back,e+hs(Math.floor((v+99)/17),f.i,1)*7*S0(0,8,n-w)+Math.max(0,v+o.c)*(.12+.38*q)+n2(v/13+f.i*3,n/21)*5*S0(1,9,n-w)-6,v-tp)};
 const BW=130;
 function col(c,o){const x=c.x,z=c.z,s=o.s;c.sd=o.lat<0?-1:1;c.n=Math.abs(o.lat);c.wa=n2(x/85,z/85);c.wb=n2(x/33,z/33);c.f=n2(x/46,z/46)*5+n2(x/15,z/15)*1.8;{const rv=river(s);if(rv.k>0){const d=Math.abs(o.lat-rv.c);c.f=lerp(c.f,rv.f,rv.k*(1-smooth(11,27,d)))-rv.k*3.8*(1-smooth(4.4,9,d))}}c.pl=c.n<o.w+60?pol(s,c.sd):0;const f=faceAt(s,c.sd,16);c.fc=f;c.sl=f&&f.th?f:null;c.lk=s>Z0[3]+3600?lakeD(x,z):1e5;
  c.rf=c.n<o.w+44?roof(s):0;if(c.rf>0)c.rf*=1-hole(s,o.lat);const k=zone(s);c.z1=k;c.z2=k;c.mx=0;const a=Z0[k],b=Z0[k+1];if(k<4&&s>b-BW){c.z2=k+1;c.mx=.5*smooth(b-BW,b,s)}else if(k>0&&s<a+BW){c.z2=k-1;c.mx=.5-.5*smooth(a,a+BW,s)}
  colZ(c.z1,o,c,c.q1);if(c.mx>0)colZ(c.z2,o,c,c.q2);c.W=c.n>300?wild(x,z,o.d):0;c.ed=smooth(330,620,o.d)}
 const topOf=(q,c,o)=>{const f=c.n<q.Lw&&q.cap>-900&&!(q.rf>.5)?-o.c+q.fl:q.top;return o.y+f};
 function height(x,z,c){const o=c.L[0];let h=topOf(c.q1,c,o);if(c.mx>0)h=lerp(h,topOf(c.q2,c,o),c.mx);if(c.sl&&c.n>o.w&&c.n<o.w+c.sl.th&&o.s>c.sl.s0&&o.s<c.sl.s1)h=Math.max(h,o.y+c.sl.v1);return c.ed>0?lerp(h,c.W,c.ed):h}
 function g(o,y,c){const v=y-o.y;let q=sec(c.z1,o,v,c,c.q1);if(c.mx>0)q=lerp(q,sec(c.z2,o,v,c,c.q2),c.mx);
  if(c.sl)q=Math.min(q,slab(o,v,c));
  if(c.ed>0)q=lerp(q,(y-c.W)*.8,c.ed);
  // 終点の先は湖。城は別の形で置く
  if(o.s>=C.L-3&&o.d>0){const al=(c.x-o.cx)*o.hx+(c.z-o.cz)*o.hz;if(al>0)q=(y-(c.W||LAKE))*.8}
  if(q<5&&q>-5&&!(c.pl>.5&&c.n<o.w+8))q-=n3(c.x/8,y/7,c.z/8)*.8;return q}
 const span=c=>{const o=c.L[0];if(o.d>1e3)return[c.H0-12,c.H0+16];let a=1e9,b=-1e9;const see=q=>{const f=q.cap>-900;a=Math.min(a,o.y+(f&&c.n<q.Lw+26?-o.c+q.fl-14:q.top-22));b=Math.max(b,o.y+q.top+(q.rf>0?20:14))};if(c.rf>0)a=Math.min(a,o.y-o.c-14);see(c.q1);if(c.mx>0)see(c.q2);if(c.sl)b=Math.max(b,o.y+c.sl.v1+26);if(c.ed>0){a=Math.min(a,c.W-16);b=Math.max(b,c.W+16)}if(o.s>=C.L-3){a=Math.min(a,LAKE-12);b=Math.max(b,LAKE+20)}return[a,b]};
 const F=trackField(C,{reach:900,out:-300,floor:-60,farD:9000,g,col,span,map:null});delete F.map;const nc=F.newCol,near=F.nearest,c0=F.column;
 F.newCol=()=>Object.assign(nc(),{q1:{},q2:{},n:1e9,sd:1,pl:0,mx:0,ed:0,W:0,H0:0});
 // 航路から離れた柱(城の円の外側)は、湖と遠い地表だけ
 F.column=(x,z,c)=>{c0(x,z,c);if(c.L[0].d>=900){c.H0=wild(x,z,away(x,z));c.d=2e3}return c};
 F.density=(x,y,z,c)=>c.L[0].d<900?g(c.L[0],y,c):(y-c.H0)*.8;
 const T=F.newCol();F.top=(x,z)=>{F.column(x,z,T);return T.L[0].d<900?height(x,z,T):T.H0};
 F.lakeD=lakeD;F.land=land;return F}
