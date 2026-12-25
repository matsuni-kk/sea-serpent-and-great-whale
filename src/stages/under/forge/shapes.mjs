// 地下の大物の形の式。前は -Z、上は +Y、単位はm
import{clamp,sat,mix,sm,hs,n3,fbm,sph,ell,box,cap,fru,un,cut,isc,rot}from'./sdf.mjs';
const{min,max,abs,hypot,sqrt,floor,round,cos,sin,PI,atan2,pow,sign}=Math;
const wear=(x,y,z,a,s)=>a*(fbm(x*s,y*s,z*s,3)*1.1+.10);
const chips=(d,x,y,z,L,k=.6)=>{for(const[a,b,c,r]of L){const q=hypot(x-a,y-b,z-c)-r;if(q<4)d=cut(d,q+n3(x*.7,y*.7,z*.7)*r*.7,k)}return d};
// 曲がった管(点の列、太さの列)
const tube=(x,y,z,P,R,k=0)=>{let d=9e9;for(let i=1;i<P.length;i++)d=un(d,cap(x,y,z,P[i-1],P[i],R[i-1],R[i]),k);return d};
// 角: 根元から先へ細くなる
// ---- 岩の塊: 水平な層と縦の割れ目で欠けた角ばった岩。裏(+Z)は壁へ埋める ----
const crag=(k,W,H,D)=>()=>{const R=i=>hs(k,i,77),pl=Array.from({length:9},(_,i)=>{const a=(R(i)-.5)*3.0,e=(R(i+20)-.45)*1.3;return[sin(a)*cos(e),sin(e),-cos(a)*cos(e),.62+R(i+40)*.34]});
 return[(x,y,z)=>{const w=fbm(x*.05+k,y*.05,z*.05,2)*2.2,yy=y+w+x*.10*(R(3)-.5),Lh=2.3+R(5)*1.4,j=floor(yy/Lh),f=yy/Lh-j,a=hs(j,k,3);
  // 層ごとに張り出しを変え、層の中は縦に割る
  const B=3.0+a*4.2,ux=x+a*31,uz=z+a*17,bx=floor(ux/B),bz=floor(uz/B),fx=ux/B-bx,fz=uz/B-bz,b=hs(bx,bz,j+k*9),e=min(fx,1-fx,fz,1-fz)*B;
  let d=box(x,y,z-D*.25,W,H,D,1.2);for(const p of pl)d=max(d,x*p[0]+y*p[1]+z*p[2]-p[3]*(abs(p[0])*W+abs(p[1])*H+abs(p[2])*D));
  d+=(a-.5)*2.6+(b-.5)*2.0;d+=max(0,.34-e)*1.5+max(0,.07-min(f,1-f))*Lh*1.6;return(d+fbm(x*.55,y*.55,z*.55,3)*.75)*.62},[-W-3,-H-3,-D-3,W+3,H+3,D*1.2+2],1.25,{mat:-54}]};
// ---- 灯を抱く巨像(高さ62)。頭巾と長い衣。手のひらの鉢に結晶の灯を載せる(灯は別に置く) ----
const GCH=Array.from({length:22},(_,i)=>{const a=hs(i,3,1)*6.283,y=2+hs(i,5,2)*56;return[cos(a)*(11-y*.09),y,sin(a)*(9-y*.07),.7+1.7*pow(hs(i,3,3),1.6)]});
const face=(x,y,z)=>{ // 中心(0,0,0) 高さ約10 前 -Z
 let d=ell(x,y,z,3.55,5.1,3.9);d=un(d,ell(x,y+2.6,z+1.2,2.5,2.4,2.5),1.6);const ax=abs(x);
 d=un(d,cap(ax,y,z,[.6,1.25,-3.75],[2.5,1.05,-2.75],.42,.30),.8);           // 眉
 d=cut(d,ell(ax-1.45,y-.35,z+3.75,1.05,.62,.75),.7);d=un(d,ell(ax-1.45,y-.25,z+2.95,.95,.55,.62),.25); // 目(伏せたまぶた)
 d=un(d,cap(x,y,z,[0,.9,-3.7],[0,-1.05,-4.55],.38,.72),.6);d=un(d,ell(ax-.55,y+1.25,z+4.1,.42,.36,.5),.3); // 鼻
 d=un(d,ell(x,y+2.45,z+3.75,1.15,.30,.5),.3);d=un(d,ell(x,y+3.0,z+3.6,.95,.36,.5),.3);d=cut(d,box(x,y+2.72,z+4.2,1.0,.05,.5,.02),.12);return d};
const hood=(x,y,z)=>{let d=ell(x,y-.4,z-.9,5.6,7.0,5.6);d=un(d,ell(x,y-5.2,z-2.6,2.2,3.2,3.2),2.5);const o=ell(x,y+.4,z+5.0,3.75,5.9,5.2);d=cut(d,o,.7);const a=atan2(y+.4,x);d-=.16*cos(a*2+hypot(x,y)*2.2)*sat(1.2-abs(o)*.5);return d};
const giant=B=>()=>[(x,y,z)=>{const a=atan2(z,x);let d;
  // 台座
  d=box(x,y+6.5,z,14.5,5.2,13,.5);d=un(d,box(x,y+1.0,z,12.6,1.5,11.2,.4));{const fy=abs(((y+6.5)%99))-2.2,p=max(abs(z)-13.3,-(abs(z)-12.6)),q=abs(((x+2.2)%4.4+4.4)%4.4-2.2)-1.55;d=cut(d,max(fy,p,q,abs(x)-11.4),.15)}
  // 衣: 裾へ広がり、深いひだ
  const t=sat(y/44),rx=mix(11.6,7.6,pow(t,.75)),rz=mix(9.4,5.6,pow(t,.7)),k=hypot(x/rx,z/rz),f=(cos(a*9+sin(y*.10)*1.1)+.55*cos(a*17+1.3+y*.05))*mix(.85,.16,t)+.35*cos(a*31+y*.09)*(1-t);let b=(k-1)*min(rx,rz)*.86-f*.62;b=max(b,-y-.4,y-45.5);d=un(d,b,.7);
  d=un(d,ell(x,y-42.4,z-.4,10.4,5.4,6.2),2.6);                                       // 肩
  d=un(d,ell(x,y-45.6,z-.2,6.0,3.4,4.8),1.6);
  const ax=abs(x),arm=un(cap(ax,y,z,[9.3,42.0,.2],[11.2,31.4,-4.4],3.5,4.0),cap(ax,y,z,[11.2,31.4,-4.4],[3.4,32.6,-12.4],3.6,2.3),2); // 腕と袖
  const sl=max(box(ax-8.2,y-25.5,z+7.2+(ax-8)*-.9,4.6,6.6,1.5,.9),-9e9)-.35*cos((ax*1.0+z)*2.6);d=un(d,un(arm,sl,2.6),1.1);
  for(let i=0;i<4;i++)d=un(d,cap(ax,y,z,[2.6-i*.15,31.3+i*.75,-12.2-i*.35],[.9,30.6+i*.7,-15.2-i*.2],.62,.44),.25);d=un(d,ell(ax-2.6,y-31.6,z+12.2,1.7,1.9,2.0),.5); // 手と指
  let c=max(hypot(x,y-37.6,z+14.0)-5.0,y-36.6);c=cut(c,hypot(x,y-38.4,z+14.0)-4.6,.2);d=un(d,c,.3);d=un(d,box(x,abs(y-36.5),z+14,0,0,0)>9?9e9:hypot(hypot(x,z+14)-4.8,y-36.5)-.42,.2); // 鉢
  // 首飾りの帯と胸の合わせ
  d=un(d,hypot(hypot(x/1.35,(z+.2))-5.2-(45.5-y)*.32,(y-43.6+(-z)*.30)*1.0)-.55,.35);
  if(!B){d=un(d,min(hood(x,y-54.5,z+1.6),face(x,y-53.9,z+2.0)),.25);}
  // 壊れた像: 頭が落ち、左肩が欠ける
  if(B){const p=(y-47.2)+x*.18+fbm(x*.3,y*.3,z*.3,3)*3.4;d=max(d,p);d=cut(d,hypot(x+11,y-41,z+1)-6.4+n3(x*.4,y*.4,z*.4)*4,.6)}
  d=chips(d,x,y,z,GCH);{const c1=abs(x*.8+y*.34-9+fbm(x*.16,y*.16,z*.16,3)*9)-.10;d=cut(d,max(c1,abs(d)-1.0),.2)}
  return(d+wear(x,y,z,.30,.5))*.72},[-17,-12.5,-20,17,64,15],B?.62:.55,{lip:1.5,mat:-51}];
const ghead=()=>[(x,y,z)=>{let d=min(hood(x,y,z),face(x,y-.0,z+.4));d=max(d,-(y+5.8)+fbm(x*.3,9,z*.3,2)*3);return(d+wear(x,y,z,.18,.6))*.75},[-8,-9,-8,8,12,9],.42,{lip:1.4,mat:-51}];
// ---- 竜の頭骨。口の中を飛び抜ける。口の幅±47・上顎の下端 +33。水面は約 -40 ----
const TEETH=Array.from({length:19},(_,i)=>{const u=i/18*2-1;return[u,8+5*(1-abs(abs(u)-.55)*1.5)+hs(i,4,9)*4,hs(i,8,2)]});
const skull=()=>[(x,y,z)=>{const ax=abs(x);
  const nx=pow(sat(ax/62),2.6),Y=y-(46-34*nx);                                   // 上顎の弓なり
  let d=box(ax-0,Y,z-2-nx*10,64,9.5-3*nx,17-4*nx,5)*.8;                           // 上顎の骨
  d=un(d,ell(x,y-57,z-16,46,13,30),12);                                          // 頭の後ろの丸み
  d=un(d,ell(x,y-54,z+14,16,9,15),7);                                            // 鼻先
  for(const s of[-1,1]){d=un(d,tube(x,y,z,[[s*20,64,2],[s*40,66,0],[s*60,56,10]],[4.6,6.2,3.6],3),4);                  // 眉の骨
   d=un(d,tube(x,y,z,[[s*50,62,14],[s*70,74,24],[s*88,78,44]],[6.5,4.6,1.2],3),4);                                        // 角
   d=un(d,tube(x,y,z,[[s*58,48,6],[s*66,24,14],[s*60,2,22]],[6,4.6,5.2],3),4);}                                             // 頬の骨
  d=cut(d,ell(ax-38,y-55.5,z+6,11.5,7.6,17),2.4);                                // 眼窩
  d=cut(d,ell(ax-7.2,y-55,z+27,3.9,4.6,12),1.4);                                 // 鼻の穴
  d=cut(d,ell(ax-60,y-38,z-2,5.0,8,14),2);                                       // 頬の窓
  // 口の天井: 骨のうね
  d+=.55*sat(1-abs(Y+9)/4)*cos(z*1.1);
  // 上の歯
  for(const[u,L,r]of TEETH){const tx=u*55;if(abs(x-tx)>7)continue;const q=pow(abs(u)*55/62,2.6),y0=46-34*q-7,z0=-8+q*10,lim=abs(tx)<41?max(3,y0-30.6):L*1.25;const l=min(L,lim);d=un(d,cap(x,y,z,[tx,y0+3,z0],[tx*1.015,y0-l,z0-3.2],4.0,.5),1.3)}
  // 下顎: 水から出た2本の棒と歯
  let j=tube(ax,y,z,[[61,-2,24],[63,-20,10],[59,-33,-10],[46,-40,-34]],[5.0,6.0,5.4,3.6],3);for(let i=0;i<8;i++){const t=i/7,tx=mix(62,49,t),tz=mix(6,-33,t),ty=mix(-22,-38,t);j=un(j,cap(ax,y,z,[tx,ty,tz],[tx-1.5,ty+14+5*hs(i,1,6),tz-2.5],3.7,.45),1.2)}
  d=un(d,j,2);
  const cr=abs(x*.32+z*.5+fbm(x*.05,y*.05,z*.05,3)*26-5)-.18;d=cut(d,max(cr,abs(d)-1.6),.5);
  return(d+fbm(x*.10,y*.10,z*.10,3)*2.0+fbm(x*.42,y*.42,z*.42,2)*.55)*.62},[-94,-46,-46,94,84,52],1.05,{lip:1.7,ao:9,mat:-50}];
// ---- 肋骨のひと組。飛ぶ範囲の外側を回る四角ばった弓。b=折れ方 ----
const rib=b=>()=>{const P=[];for(let i=0;i<=26;i++){const a=mix(-.60,PI/2,i/26),c=cos(a),s=sin(a),k=pow(pow(abs(c),4)+pow(abs(s),4),-1/4);P.push([c*k*54,s*k*(s>0?37.5:46),3.5*sin(i*.24)-2.5*(1-i/26)])}
 return[(x,y,z)=>{let d=9e9;for(const s of[-1,1]){const top=b===1&&s>0?15:b===2&&s<0?19:0;for(let i=1;i<=26;i++){const r=t=>mix(1.1,3.3,pow(sat(t/26*1.25),.6))+.9*sat((t-22)/4);if(i<=26&&!(top&&i<26-top+0&&i>4&&b)){const q=P[i-1],p=P[i];if(abs(x*s-p[0])<9&&abs(y-p[1])<9){const e=cap(x*s,y,z*.62,[q[0],q[1],q[2]*.62],[p[0],p[1],p[2]*.62],r(i-1),r(i));d=un(d,e,.6)}}}}
  d=un(d,ell(x,y-40,z,6.2,6,8),3);d=un(d,cap(x,y,z,[0,40,2],[0,58,10],3.0,1.2),3);d=un(d,cap(abs(x),y,z,[0,41,0],[14,45,3],2.6,1.4),2);
  if(b)d=max(d,-1e9);if(d>20)d=20;return(d+fbm(x*.22,y*.22,z*.22,3)*.7)*.72},[-60,-30,-12,60,60,14],.85,{lip:1.6,ao:5,mat:-50}]};
// ---- 茸。傘の裏のひだが光る。uv.y には「裏側か」を入れたいので、材質の番号を分ける ----
const shroom=(H,Rr,k)=>()=>{const N=round(Rr*3.4),WT=Array.from({length:26},(_,i)=>{const a=i*2.39996,q=sqrt((i+.6)/26)*.86;return[cos(a)*q*Rr,sin(a)*q*Rr,q,Rr*(.035+.05*hs(i,k*3+9,4))]});
 return[(x,y,z)=>{const lean=k*2.6*pow(sat(y/H),2),X=x-lean,r=hypot(X,z),a=atan2(z,X);
  // 柄: 根元が張り、縦のすじがより合わさる
  const sr=mix(H*.088,H*.046,pow(sat(y/H),.7))*(1+.13*cos(a*6+y*.22)+.05*cos(a*13-y*.3))+1.6*pow(sat(1-y/(H*.22)),2);let d=max(r-sr,-y-1.5,y-H);
  // 傘: 鐘の形。縁が垂れ、波打つ。裏のひだは深く彫る
  const w=1+.055*sin(a*5+k)+.03*sin(a*11+k*2),R=Rr*w,q=sat(r/R),dr=.34*q*q*q*Rr*(1+.18*sin(a*5+k*2)),top=H+Rr*.66*sqrt(max(0,1-q*q*.97))-.14*Rr-dr,g=.5+.5*cos(a*N),bot=H-.10*Rr-dr*1.02-.17*Rr*q+(.34+.055*Rr*q)*g*sat(q*4);let c=max(y-top,bot-y,(r-R)*.8);for(const[wx,wz,wq,wr]of WT){const e=hypot(X-wx,z-wz);if(e<wr*2.5&&y>H-.2*Rr){const h=H+Rr*.66*sqrt(max(0,1-wq*wq*.97))-.14*Rr-.34*wq*wq*wq*Rr;c=un(c,hypot(e,(y-h)*1.6)-wr,.3)}}d=un(d,c*.72,1.0);
  const sk=max(abs(r-(sr+.4+Rr*.10*sat((H*.80-y)/(H*.13))))-.22,abs(y-H*.735)-H*.065);d=un(d,sk*.8,.4);return(d+n3(x*.33+y*.21,y*.26-z*.30,z*.33+x*.24)*.42)*.66},[-Rr*1.15-3.2,-2,-Rr*1.15-3,Rr*1.15+4.2,H+Rr*.62,Rr*1.15+3],Rr>7?.42:.30,{lip:2.4,ao:3,mat:(x,y,z,n)=>{const r=hypot(x-k*2.6*pow(sat(y/H),2),z),q=min(1,r/Rr),m=H+Rr*.66*sqrt(max(0,1-q*q*.97))*.5-.12*Rr-.34*q*q*q*Rr;return n[1]<.05&&y<m&&y>H-.85*Rr&&r>H*.075?-53:-52}}]};
// 棚の茸(壁から生える半円)。裏は +Z
const shelf=()=>[(x,y,z)=>{let d=9e9;for(const[cx,cy,R]of[[0,0,9],[7,5.4,6],[-6.5,6.6,6.8],[-2,11.6,4.6],[8,-4.6,4.4]]){const X=x-cx,Y=y-cy,r=hypot(X,z),a=atan2(z,X),q=sat(r/R);const top=.95*(1-q*q)*R*.24+.25,bot=-R*.10-.26*(.5+.5*cos(a*round(R*4)))*sat(q*3)+q*.5;d=un(d,max(Y-top,bot-Y,r-R*(1+.06*sin(a*4+cx)))*.7,.5)}return(d+n3(x*.6,y*.6,z*.6)*.25)*.75},[-16,-7,-11,16,15,3],.36,{lip:1.4,ao:2.5,mat:(x,y,z,n)=>n[1]<-.35?-53:-52}];
// ---- 石橋: 岩から岩へ渡る1つの大きなアーチ。x=渡る向き。路面 y=0、下端の頂 -7 ----
const arch=()=>[(x,y,z)=>{const R=52,cy=-7-R*.62,e=hypot(x,(y-cy)/.62)-R,vs=atan2(y-cy,x*.62);let d=box(x,y+22,z,66,22,5.0,.3);d=max(d,-(e*.72));
  const ring=max(abs(e+(-1.6))*.72-1.6,abs(z)-5.5);d=un(d,ring,.1);{const u=vs*24,f=abs(u-round(u))/24*R;d+=max(0,.16-f)*1.2*sat(1-abs(e-1.6)/3)}         // 迫石の目地
  const c=floor((y+60)/1.9),fy=(y+60)/1.9-c,ux=(x+(c%2)*2+200)/4,fx=ux-floor(ux);d+=(max(0,.055-min(fy,1-fy))*1.9+max(0,.03-min(fx,1-fx))*4)*.9*sat(e/2)-(hs(c,floor(ux),z>0?1:2)-.5)*.34;
  d=un(d,box(x,y-1.0,abs(z)-4.7,66,1.1,.42,.1),.1);for(let i=-7;i<=7;i++)d=un(d,box(x-i*8.6,y-1.4,abs(z)-4.7,.75,1.9,.72,.12),.1);                      // 欄干
  d=cut(d,hypot(x-23,y-1.5,z+5)-3.2+n3(x*.6,y*.6,z*.6)*2,.4);d=cut(d,hypot(x+31,y+.5,z-5)-4+n3(x*.5,y*.5,z*.5)*3,.4);
  d=cut(d,max(hypot(ax_(x)-51,y+6.5)-5.2,-(y+13)),.3);
  return(d+wear(x,y,z,.35,.35))*.72},[-66,-45,-7,66,4,7],.72,{lip:1.5,mat:-51}];
// ---- 石の柱(高さ58)と折れた柱 ----
const pil=B=>()=>[(x,y,z)=>{const a=atan2(z,x),r=hypot(x,z);let R=mix(4.6,3.9,sat(y/50))-.32*pow(abs(sin(a*8)),.7);const j=floor(y/6.4),f=y/6.4-j;const ox=(hs(j,2,7)-.5)*.35,oz=(hs(j,3,7)-.5)*.35;let d=hypot(x-ox,z-oz)-R+max(0,.05-min(f,1-f))*4;d=max(d,-y,y-51);
  d=un(d,box(x,y-1.4,z,6.4,1.4,6.4,.3),.3);d=un(d,r-5.7+abs(y-3.8)*.55,.4);d=un(d,max(r-mix(4.2,7.0,sat((y-49)/4.5)),abs(y-51.2)-2.4),.4);d=un(d,box(x,y-55,z,7.4,1.5,7.4,.3),.2);
  if(B){const p=y-30-x*.7+fbm(x*.35,y*.35,z*.35,3)*6;d=max(d,p)}d=chips(d,x,y,z,[[5,12,1,1.6],[-4,24,3,1.8],[2,37,-4,1.4],[6,55,6,3],[-6,2,-6,2.2],[-3,44,-3,1.3]]);return(d+wear(x,y,z,.26,.6))*.75},[-8.5,-1,-8.5,8.5,B?42:58,8.5],.50,{lip:1.4,mat:-51}];
// ---- 岩に彫った門(幅100・高さ74)。奥の壁に据える。前 -Z、中央の扉口は暗い穴(灯は別に置く) ----
const facade=()=>[(x,y,z)=>{const ax=abs(x);let d=box(x,y-35,z-9,49,38,6,.4);                                                                                       // 地の壁
  d=un(d,box(x,y-1.6,z+2,50,1.8,10,.2));d=un(d,box(x,y+1.6,z+6,52,1.8,12,.2));d=un(d,box(x,y+4.8,z+10,54,1.8,14,.2));                                               // 石段
  for(const cx of[10.5,21.5,32.5,43.5]){const X=ax-cx,r=hypot(X,z+3),a=atan2(z+3,X);d=un(d,max(r-mix(2.55,2.15,y/34)+.18*pow(abs(sin(a*8)),.7),y-35.5,-y),.2);d=un(d,box(X,y-4.2,z+3,3.2,1.0,3.2,.2));d=un(d,box(X,y-35.4,z+3,3.1,1.2,3.1,.2));d=un(d,max(r-mix(2.2,3.6,sat((y-32)/2.6)),abs(y-33.2)-1.6),.2)}
  d=un(d,box(x,y-38.6,z+1.4,48,2.2,5.6,.2));d=un(d,box(x,y-41.4,z+.6,49.5,.8,7.2,.2));for(let i=-10;i<=10;i++)d=un(d,box(x-i*4.6,y-38.6,z+7,1.15,1.5,.6,.1));     // まぐさ
  d=un(d,max(box(x,y-48,z+1,46,8,5,.2),(y-42+ax*.27-11.4)*.96));d=cut(d,max((y-43.6+ax*.27-8.2)*.96,43.6-y,abs(z+6)-1.8),.2);d=un(d,ell(x,y-47,z+4.6,4.6,4.6,2.0),.4);d=cut(d,ell(x,y-47,z+6.8,3.4,3.4,1.6),.3); // 破風と輪
  for(const cx of[0,17,34]){const X=cx?ax-cx:x;d=un(d,max(hypot(X,z-2)-4.4,abs(y-60)-7),.2);d=un(d,max(hypot(X,z-2)-mix(6,.6,sat((y-67)/9)),66.5-y,y-76),.2);d=cut(d,box(X,y-59.5,z+3,1.5,4.2,3,.2),.2)} // 上の塔
  d=cut(d,max(box(x,y-11,z-2,4.6,12,16,.1),0-20),.15);d=cut(d,max(hypot(x,y-23)-4.6,abs(z-2)-16),.15);for(const cx of[16,27,38])d=cut(d,un(box(ax-cx,y-14,z-2,2.0,5,4,.1),max(hypot(ax-cx,y-19)-2.0,abs(z-2)-4)),.15); // 扉口と壁がん
  d=chips(d,x,y,z,[[-43,34,-5,4.6],[30,40,-7,4],[12,3,-9,2.6],[-22,55,-4,5],[46,8,-3,4]],.8);d=max(d,-(hypot(x-43.5,y-24,z+3)-5.4+n3(x*.5,y*.5,z*.5)*3));
  return(d+wear(x,y,z,.32,.4))*.75},[-56,-8,-26,56,78,15],.78,{lip:1.5,ao:7,mat:-51}];
// 落ちた柱の胴
const drum=()=>[(x,y,z)=>{const a=atan2(z,y),r=hypot(y,z);let d=max(r-4.3+.32*pow(abs(sin(a*8)),.7),abs(x)-6.2);d=max(d,abs(x)-5.2+fbm(x*.3+3,y*.3,z*.3,3)*3);return(d+wear(x,y,z,.26,.6))*.75},[-8,-6,-6,8,6,6],.55,{mat:-51}];
const ax_=abs;
const L=(f,h)=>()=>{const[a,b,,o]=f();return[a,b,h,o]};
const G0=giant(0),G1=giant(1),A=arch,P0=pil(0),P1=pil(1),RB=[0,1,2].map(rib),SH=[shroom(23,9.5,1),shroom(15,6.8,-1),shroom(8.5,4.2,1)],CR=[crag(1,11,7,7),crag(2,7,10,6),crag(3,14,5,7),crag(4,6,6,6)];
export const SHAPES={giant:G0,giantL:L(G0,1.7),giantB:G1,giantBL:L(G1,1.8),ghead,skull,skullL:L(skull,2.7),rib0:RB[0],rib1:RB[1],rib2:RB[2],sh0:SH[0],sh1:SH[1],sh2:SH[2],sh0L:L(SH[0],1.05),sh1L:L(SH[1],1.0),sh2L:L(SH[2],.72),shelf,arch:A,archL:L(A,1.9),pil0:P0,pil0L:L(P0,1.5),pil1:P1,facade,facadeL:L(facade,2.2),drum,cr0:CR[0],cr1:CR[1],cr2:CR[2],cr3:CR[3],crL0:L(CR[0],2.3),crL1:L(CR[1],2.3),crL2:L(CR[2],2.3)};
// ---- 土竜。半径1で作り、使う時に太さ11.5・節の長さ7.9へ伸ばす。鱗のように重なる甲、両脇の無限軌道、三枚の掘る刃、平たく大きな手 ----
const TAU=PI*2,wrap=(a,m)=>{a=(a%m+m)%m;return a};
// 重なる甲の板。c=中心の角度 w=半幅(長さ) z0..z1 r0→r1=前後の半径 先は丸く尖る
const scale=(x,y,z,c,w,z0,z1,r0,r1,th,b=.02)=>{const[u,v]=rot(-c,x,y),t=atan2(v,u)*(r0+r1)/2,k=sat((z-z0)/(z1-z0)),R=mix(r0,r1,k*k*(1.6-.6*k)),e=z1-.30*pow(min(1.2,abs(t)/w),2.2)*(z1-z0);if(u<0)return .6;const rr=hypot(x,y);return max(abs(rr-R+.02*pow(abs(t)/w,2))-th,max(abs(t)-w,max(z-e,z0-z)*.86))+max(0,b-max(0,w-abs(t)))*.35*0};
const track=(x,y,z,c,r0)=>{ // 無限軌道: 半径方向に張り出す細長い輪と、滑り止めの山
 const[u,v]=rot(-c,x,y),q=u-r0,p=z-.5;const st=hypot(max(abs(p)-.42,0),q)-.17+min(max(abs(p)-.42,q-9),0)*0;const L=abs(p)<.42?p:0,per=q>0||abs(p)<.42?wrap(p*8.2+(q<0?.5:0),1)-.5:wrap(atan2(p-sign(p)*.42,q)*1.55,1)-.5;let d=max(st,abs(v)-.20);const lug=max(st-.050,max(abs(v)-.235,(abs(per)-.24)*.12));d=min(d,lug);void L;
 d=cut(d,max(st+.045,-(abs(v)-.135)),.01);for(const w of[-.36,0,.36])d=min(d,max(hypot(p-w,q)-.105,abs(v)-.185));d=min(d,max(box(p,q+.13,0,.34,.05,.1,.02),abs(v)-.26));return d};
const molseg=ty=>()=>[(x,y,z)=>{const r=hypot(x,y),a=atan2(y,x);
 let d=max(r-.795-.040*cos(z*TAU/.20),abs(z-.5)-.70);                       // 蛇腹
 d=un(d,max(abs(r-.86)-.085,abs(z+.03)-.10)-.012,.03);d=un(d,max(abs(r-.86)-.10,abs(z-.62)-.045)-.01,.02); // 輪
 {const g=wrap(a,TAU/20)-TAU/40;d=min(d,max(hypot(g*.95,z+.03)-.030,abs(r-.955)-.022))}
 const cs=ty===2?[[PI/2,.60],[PI/2+1.18,.46],[PI/2-1.18,.46],[-PI/2,.52],[-PI/2+1.05,.40],[-PI/2-1.05,.40]]:[[PI/2,.40],[PI/2+.80,.33],[PI/2-.80,.33],[-PI/2,.46],[-PI/2+.92,.36],[-PI/2-.92,.36]];
 for(const[i,[c,w]]of cs.entries()){const top=i<3,rr=top?1.015:.965;let s=scale(x,y,z,c,w,.02,top?1.24:1.10,rr-.015,rr+(top?.115:.055),.036);
  // 板の上の段: 一回り小さい厚板と、その溝
  const s2=scale(x,y,z,c,w*.66,.14,top?.92:.84,rr+.040,rr+(top?.125:.075),.030);s=min(s,s2);
  if(ty===1&&i>0&&i<3){const[u,v]=rot(-c,x,y),q=v/w;const slot=box(q,z-.50,0,.44,.25,1,.02)*.4;s=cut(s,max(slot,.98-u),.01);const k=wrap(z*9.5+u*3,1)-.5;s=min(s,max(max(box(v,z-.50,0,.44*w+.02,.26,1,.01),abs(u-1.045)-.055),(abs(k)-.20)*.10))}
  else if(ty!==2&&i<3){const[u,v]=rot(-c,x,y);for(const e of[-1,1])for(const z0 of[.26,.72])s=un(s,hypot(v-e*w*.48,z-z0,(u-1.115)*1.2)-.030,.006)}
  d=min(d,s)}
 // 背びれ: 前へ倒れた刃が一列。輪郭が鋸のように見える
 if(ty<2){const v=abs(x),k=(y-1.05)/.36,z0=z-.46-.34*k;let f=max(box(v,y-1.15,0,.075-.045*sat(k),.24,9,.01),max(abs(z0)-.27+.17*sat(k),y-1.40))*.8;d=un(d,f,.03);d=min(d,max(box(v,y-1.10,z-.5,.13,.045,.44,.015),-9))}
 // 両脇の無限軌道と腕金
 if(ty<2)for(const c of[-.10,PI+.10]){d=min(d,track(x,y,z,c,1.16));const[u,v]=rot(-c,x,y);for(const zz of[.22,.78])d=un(d,cap(u,v,z,[.84,0,zz],[1.06,0,zz],.105,.075),.03)}
 // 排熱: 後ろへ寝た太い筒と、輪
 if(ty===1)for(const e of[-1,1]){const A=[e*.20,.98,.46],B=[e*.30,1.34,.98],c=cap(x,y,z,A,B,.092);let t=min(c,cap(x,y,z,[e*.225,1.07,.59],[e*.232,1.095,.63],.118));t=cut(t,cap(x,y,z,[e*.27,1.24,.84],[e*.34,1.48,1.18],.062),.006);d=min(d,max(t,z-1.02))}
 // 太い管: 腹側の左右
 if(ty<2)for(const e of[-1,1])for(const o of[0,.13]){const an=-PI/2+e*(.50+o),q=hypot(x-cos(an)*(.99+.02*cos(z*TAU)),y-sin(an)*(.99+.02*cos(z*TAU)))-.045;d=min(d,max(min(q,max(q-.018,abs(wrap(z,.36)-.18)-.03)),abs(z-.5)-.64))}
 if(ty===2){for(let i=0;i<3;i++){const c=PI/2+i*TAU/3,[u,v]=rot(-c,x,y),q=max(abs(v)-.045+.02*sat((u-1)/.5),max(u-1.62+.55*abs(z-.80),.8-u,-(z-.04-(u-1)*.75),z-1.22-(u-1)*.35));d=un(d,q*.8,.04)}}
 return d},[-1.66,-1.62,-.26,1.66,1.72,1.52],.040,{mat:(x,y,z)=>{const r=hypot(x,y);for(const c of[-.10,PI+.10]){const[u,v]=rot(-c,x,y);if(ty<2&&u>1.0&&abs(v)<.24)return -56}return r<.885?-57:-55},ao:.22}];
// 掘る刃の一枚(三分の一の錐)。原点は根元の蝶番
const pr_=u=>.05+.95*pow(max(0,u),.74);
const petal=()=>{const A0=PI/2-PI/3,TE=[];for(let s=-2;s<4;s++)for(let j=0;j<19;j++){const u=.07+.90*j/18,b=s*TAU/3+u*4.4;if(b<A0+.07||b>A0+TAU/3-.07)continue;const r=pr_(u),z=-1.42*(1-u),c=cos(b),n=sin(b),R=.036+.034*u,l=.13+.13*u,t=[c*.72-n*.62,n*.72+c*.62,-.48];TE.push([[c*(r-.02),n*(r-.02),z],[c*(r+.05)+t[0]*l,n*(r+.05)+t[1]*l,z+t[2]*l],R])}
 const IN=[];for(let i=0;i<4;i++)for(let j=0;j<6;j++){const b=A0+(i+.5+.25*(j%2))/4*TAU/3,u=.28+j*.12,r=pr_(u)*.84,z=-1.42*(1-u)+.05;IN.push([[cos(b)*(r+.03),sin(b)*(r+.03),z],[cos(b)*(r-.15),sin(b)*(r-.15),z+.05],.046])}
 const teeth=(X,Y,Z)=>{let d=9;for(const[a,b,r]of TE)d=min(d,cap(X,Y,Z,a,b,r,r*.16));for(const[a,b,r]of IN)d=min(d,cap(X,Y,Z,a,b,r,.006));return d};
 return[(x,y,z)=>{const X=x,Y=y+.93,Z=z,u=1+Z/1.42,r=hypot(X,Y),a=atan2(Y,X),R=pr_(u),ph=wrap(a-u*4.4-A0,TAU/3),q=min(ph,TAU/3-ph)*r;
  let d=(r-R)*.80;const g=(ph-.62)*r;                                      // 刃と刃のあいだの溝。掘った岩が流れる
  d+=.055*sat(1-abs(g)/(.30*R+.02))*sat(u*4);d=un(d,max((r-R-.045-.02*u)*.8,(q-.030-.045*u)),.035);     // らせんの土手
  {const w=wrap(u*7.3+a*.9,1)-.5;d+=.012*sat(1-abs(w)*22)*sat((abs(g)-.22*R)*20)}                           // 板の継ぎ目
  d=max(d,-(r-(pr_(1+(Z-.05)/1.42)*.84))*.8);d=max(d,Z-.02-.03*cos(a*18));
  const c=a-PI/2;d=max(d,(abs(c)-PI/3+.022)*r,-Y*.5);
  // 縁の噛み合わせ
  {const w=wrap(u*9,1)-.5;d=cut(d,max((PI/3-.10-abs(c))*r,(abs(w)-.24)*.12),.01)}
  // 根元の蝶番と、押し開く筒
  d=un(d,max(hypot(Y-.93,Z-.01)-.105,abs(X)-.40),.02);for(const e of[-1,1]){d=un(d,box(X-e*.24,Y-.95,Z+.12,.065,.10,.22,.02),.02);d=min(d,max(hypot(Y-.93,Z-.01)-.135,abs(X-e*.43)-.035))}
  return min(d,teeth(X,Y,Z))},[-.98,-1.0,-1.62,.98,.42,.16],.026,{mat:(x,y,z)=>teeth(x,y+.93,z)<.012?-58:-55,ao:.16}]};
// 大きな手: 太い腕、甲の板、扇に開く五本の爪。+X が外側
const paw=e=>()=>{const T=[0,1,2,3,4].map(i=>{const t=(i-2)/2,x0=.34+t*.50,sp=t*.34;const A=[x0,-.02-.05*t*t,-.30+.10*t*t],M=[x0+sp*.42+.04,.17-.06*t*t,-.86+.12*t*t],Bz=[x0+sp+.08,-.24,-1.34+.22*t*t];const P=[0,.2,.4,.6,.8,1].map(k=>[0,1,2].map(q=>A[q]*(1-k)*(1-k)+2*M[q]*k*(1-k)+Bz[q]*k*k));return[A,P,0,.135-.018*abs(t)]});
 const claws=(x,y,z)=>{let d=9;for(const[,P,,r]of T){if(hypot(x-P[2][0],z-P[2][2])>.95){d=min(d,hypot(x-P[2][0],y-P[2][1],z-P[2][2])-.60);continue}for(let i=0;i<5;i++)d=min(d,cap(x,y,z,P[i],P[i+1],r*pow(1-i/5,.62)+.010,r*pow(1-(i+1)/5,.62)+.010))}return d};
 return[(x_,y,z)=>{const x=x_*e;let d=un(cap(x,y,z,[-1.22,.42,.42],[-.52,.66,.60],.26,.23),cap(x,y,z,[-.52,.66,.60],[.10,.20,.26],.22,.19),.06); // 腕
  d=min(d,max(hypot(y-.66,z-.60,(x+.52)*0)-.29,abs(x+.52)-.16));d=min(d,max(hypot(y-.66,z-.60)-.17,abs(x+.52)-.24)); // ひじの軸
  d=min(d,cap(x,y,z,[-1.0,.84,.30],[-.40,.72,.12],.085));d=min(d,cap(x,y,z,[-.40,.72,.12],[.12,.44,.02],.052));d=min(d,max(cap(x,y,z,[-.46,.732,.138],[-.40,.72,.12],.105),-9)); // 押す筒
  let p=ell(x-.34,y-.02,z-.06,.74,.24,.52);p=max(p,-y-.10);d=un(d,p,.08); // 手のひら
  {const q=ell(x-.34,y-.06,z-.08,.80,.32,.56);let s=max(abs(q)-.030,-(y-.06));const w=wrap((z+.42)*3.1+x*0,1)-.5;s=max(s,(.075-abs(abs(w)-.5))*.3*-1-.02);d=min(d,max(s,max(abs(x-.34)-.66,abs(z-.08)-.46)))} // 甲の重なる板
  for(let i=0;i<5;i++){const c=T[i][0];d=un(d,max(hypot(y-c[1],z-c[2]-.02)-.165,abs(x-c[0])-.095),.02);d=min(d,max(hypot(y-c[1],z-c[2]-.02)-.070,abs(x-c[0])-.120))}
  d=max(d,-9);return min(d,claws(x,y,z))},e>0?[-1.55,-.62,-1.55,1.36,1.05,.95]:[-1.36,-.62,-1.55,1.55,1.05,.95],.024,{mat:(x,y,z)=>claws(x*e,y,z)<.010&&z<-.34?-58:-55,ao:.18}]};
Object.assign(SHAPES,{mo0:molseg(0),mo1:molseg(1),mo2:molseg(2),mopet:petal,mopawR:paw(1),mopawL:paw(-1)});
// ---- 敵。洞窟に棲む色の抜けた虫をなぞった機械。寸法と光る所の位置は forms.js の光の形に合わせてある ----
// 大百足の節: 背の盾が後ろの節へかぶさり、角が張り出す。腹は狭い板、脚の付け根は丸い軸受け
const mks=()=>[(x,y,z)=>{const ax=abs(x);let d=max(hypot(x/.98,(y+.16)/.74)-1,0)<-1?0:(hypot(x/.98,(y+.16)/.74)-1)*.70;d=max(d,abs(z)-.98);d+=.035*cos(z*22)*sat((.35-y)*3); // 芯
 const R=hypot(x*.94,y+.20),yy=sat((z+1.12)/2.3),shield=max(abs(R-(1.16+.13*yy*yy))-.055,max(-y-.02+.25*sat(ax-.8),max(-z-1.10,z-1.18+.42*(1-sat(ax/1.15))-.10*sat(ax-.9)))*.85);d=min(d,shield);
 const s2=max(abs(R-(1.245+.10*yy))-.045,max(.30-y,max(-z-.86,z-.62+.35*sat(ax/.9)))*.85);d=min(d,s2);
 d=un(d,max(abs(x)-.085+.03*sat((y-1.1)/.3),max(y-1.42+.30*abs(z-.25),max(-z-.8,z-.95)))*.85,.04);        // 背の稜
 for(const z0 of[-.55,.05])d=un(d,cap(ax,y,z,[.98,.42,z0],[1.36,.52,z0+.50],.13,.02),.05);                   // 脇のとげ
 d=min(d,hypot(ax-.92,y+.20,z)-.33);d=min(d,max(hypot(y+.20,z)-.20,abs(ax-1.12)-.12));                       // 脚の軸受け
 for(const z0 of[-.60,0,.60])d=un(d,box(ax*1,y+.86,z-z0,.62,.075,.235,.05),.03);d=min(d,hypot(ax-.52,y+.80)-.075>abs(z)-.9?hypot(ax-.52,y+.80)-.075:abs(z)-.9);
 for(const z0 of[-.45,-.09,.27])d=cut(d,box(ax-.97,y-.10,z-z0,.10,.095,.135,.02),.01);                       // 光の窓のくぼみ
 return d},[-1.55,-1.12,-1.32,1.55,1.62,1.36],.056,{mat:(x,y,z)=>y<-.05&&hypot(x,y+.2)<1.02?-57:-55,ao:.35}];
const mkl=()=>[(x,y,z)=>{const ax=abs(x),P=[[.98,-.20,0],[1.72,.56,.12],[2.48,-.12,.25],[2.86,-1.32,.44]];let d=un(cap(ax,y,z,P[0],P[1],.20,.155),hypot(ax-P[1][0],y-P[1][1],(z-P[1][2])*.8)-.225,.05);d=un(d,cap(ax,y,z,P[1],P[2],.19,.12),.03);d=un(d,hypot(ax-P[2][0],y-P[2][1],(z-P[2][2])*.8)-.175,.04);d=un(d,cap(ax,y,z,P[2],P[3],.135,.012),.03);
 d=un(d,cap(ax,y,z,[1.95,.52,.15],[2.30,.66,.32],.10,.012),.04);d=un(d,cap(ax,y,z,[2.62,-.50,.32],[2.98,-.52,.44],.07,.010),.03);d=min(d,cap(ax,y,z,[1.10,.10,-.12],[1.66,.70,-.02],.055));return d},[-3.1,-1.4,-.32,3.1,.88,.72],.050,{mat:(x,y,z)=>y<-.45&&abs(x)>2.5?-58:-55,ao:.25}];
const mkh=()=>{const F=[[.72,-.36,-.55],[1.42,-.40,-1.15],[1.66,-.42,-1.95],[1.36,-.42,-2.72],[.62,-.42,-3.28]],r=[.40,.34,.26,.16,.02];
 return[(x,y,z)=>{const ax=abs(x);let d=ell(x,y+.02,z+.10,1.16,.80,1.62);d=max(d,-y-.62);d=un(d,ell(x,y+.12,z-.75,1.10,.80,.85),.25);
  // 頭の盾: 前は庇、後ろは節へかぶさる
  const R=hypot(x*.92,y+.30),sh=max(abs(R-1.20-.06*z)-.055,max(.05-y,max(-z-1.42+.55*sat(ax-.2)*ax,z-1.62+.35*(1-sat(ax)))))*.88;d=min(d,sh);d=un(d,max(ax-.10,max(y-1.22+.22*abs(z-.2),max(-z-1.0,z-1.35)))*.85,.05);
  for(let i=0;i<4;i++){d=un(d,hypot(ax-(.30+.21*i),y-.50+.05*i,z+1.24-.17*i)-.215+.012*i,.05);d=cut(d,hypot(ax-(.30+.21*i),y-.50+.05*i,z+1.42-.17*i)-.165+.010*i,.015)} // 目の受け
  for(let i=1;i<5;i++)d=un(d,cap(ax,y,z,F[i-1],F[i],r[i-1],r[i]),i===1?.12:.03);for(let i=0;i<5;i++){const t=(i+.5)/5,a=F[2],b=F[4],m=[mix(a[0],b[0],t)+.10*sin(t*PI),-.42,mix(a[2],b[2],t)];d=un(d,cap(ax,y,z,m,[m[0]-.26,m[1],m[2]+.10],.085,.012),.02)}
  for(const z0 of[-.6])d=min(d,max(hypot(ax-.72,z-z0)-.24,abs(y+.38)-.40));                          // 顎の軸
  d=min(d,un(cap(ax,y,z,[.34,.62,-1.25],[1.00,1.55,-2.55],.075,.055),cap(ax,y,z,[1.00,1.55,-2.55],[2.05,1.62,-4.10],.055,.040),.02));d=cut(d,hypot(x,y+.20,(z+1.62)*.8)-.30,.03); // 触角と口
  return d},[-2.2,-1.0,-4.25,2.2,1.85,1.80],.058,{mat:(x,y,z)=>z<-1.9&&y<0?-58:y<-.48?-57:-55,ao:.4}]};
// 羽虫: 大きな目の受け、胸の盾、反った腹と針
const gnat=()=>[(x,y,z)=>{const ax=abs(x);let d=ell(x,y-.10,z+1.28,.46,.42,.42);d=un(d,hypot(ax-.27,y-.16,z+1.46)-.245,.05);d=cut(d,hypot(ax-.29,y-.15,z+1.70)-.165,.012);
 d=un(d,ell(x,y-.14,z+.45,.62,.58,.72),.10);{const R=ell(x,y-.17,z+.42,.80,.77,.93);d=min(d,max(abs(R)-.035,max(.12-y,z-.16+.35*(1-sat(ax*1.6)))*.9))}
 for(let i=0;i<5;i++){const t=i/4,c=[0,.10-.10*t-.16*t*t,.30+i*.40],q=.47-.075*i;d=un(d,ell(x,y-c[1],z-c[2],q,q*.92,.30),.03)}d=un(d,cap(x,y,z,[0,-.16,1.95],[0,-.46,2.85],.15,.012),.05);
 d=un(d,cap(x,y,z,[0,.62,-.75],[0,.98,-.20],.11,.02),.06);
 for(let i=0;i<3;i++){const z0=-.72+i*.36,a=[.38,-.22,z0],b=[1.02+.1*i,-.52,z0+.22+.2*i],c=[.82+.1*i,-1.28,z0+.62+.3*i];d=min(d,un(cap(ax,y,z,a,b,.085,.070),cap(ax,y,z,b,c,.068,.012),.03))}
 d=min(d,cap(ax,y,z,[.18,.38,-1.45],[.62,.78,-2.35],.052,.045));return d},[-1.32,-1.4,-2.5,1.32,1.10,3.0],.056,{mat:(x,y,z)=>z>.25&&abs(((z-.30)/.40%1+1)%1-.5)<.10?-57:y<-.4?-56:-55,ao:.3}];
// 蝙蝠型の砲: 大きな耳、背に重なる板、腹の二連の砲
const batb=()=>[(x,y,z)=>{const ax=abs(x);let d=ell(x,y,z+2.0,.86,.80,1.16);d=un(d,ell(x,y+.02,z+.1,1.16,1.04,2.1),.35);d=un(d,cap(x,y,z,[0,0,1.4],[0,0,3.7],.80,.40),.30);d=cut(d,hypot(x,y+.12,(z+3.25)*.7)-.42,.03);d=cut(d,max(hypot(x,y)-.32,3.45-z),.02);
 for(let i=0;i<4;i++){const z0=-1.15+i*.82,R=hypot(x*.95,y+.05),r0=[1.13,1.20,1.08,.88][i];d=min(d,max(abs(R-r0-.10*sat((z-z0)/.95))-.045,max(.18-y,max(z0-z,z-z0-1.0+.42*sat(ax/.95)))*.9))}
 d=un(d,max(ax-.09,max(y-1.42+.28*abs(z-.4),max(-z-1.2,z-1.9)))*.85,.06);
 {const k=sat((y-.55)/1.75),q=max(hypot((ax-.52-.42*k)/(.36*(1-k)+.03),(z+1.85-.55*k)/(.52*(1-k)+.05))-1,0)*.2+(hypot((ax-.52-.42*k)/(.36*(1-k)+.03),(z+1.85-.55*k)/(.52*(1-k)+.05))-1)*.10;let e=max(q,max(y-2.32,.42-y));e=cut(e,max((hypot((ax-.55-.42*k)/(.24*(1-k)+.02),(z+2.25-.55*k)/(.42*(1-k)+.04))-1)*.10,.72-y),.01);d=un(d,e,.08)} // 耳
 const gx=ax-.62,gy=y+.92;d=min(d,max(hypot(gx,gy)-.175,max(-z-3.60,z-.2)));{const br=max(hypot(gx,gy)-.265,abs(z+3.32)-.36);d=min(d,cut(br,max(abs(wrap(z+3.0,.22)-.11)-.035,-abs(gx)+.10),.008))}d=cut(d,max(hypot(gx,gy)-.10,z+3.2),.008);d=un(d,box(gx,gy-.04,z-.10,.32,.30,1.0,.09),.06);d=un(d,box(gx-.02,gy-.02,z+1.45,.24,.22,.45,.06),.04);d=min(d,cap(ax,y,z,[.86,-.72,-.8],[.86,-.66,1.2],.075));
 for(const e of[0,1]){const a=e?.0:0;void a}{const u=(z-2.1),f=max(abs(ax-.30-.46*sat((y-.2)/1.3))-.055,max(y-1.95+.55*max(0,u-.6),max(.1-y,max(.75*(y-.3)-u-.1,u-1.9))))*.82;d=un(d,f,.05)}return d},[-1.6,-1.5,-3.85,1.6,2.45,4.1],.066,{mat:(x,y,z)=>y<-.62&&(z<-.95)?-58:y<-.60?-57:-55,ao:.42}];
// 待ち伏せ: 蜘蛛型。背に岩に似た棘の板、前に二本の牙
const lurkb=()=>{const SP=[];for(let i=0;i<9;i++){const a=i/9*TAU+.2,q=i%2?.75:1.15;SP.push([[cos(a)*q,1.35,.55+sin(a)*q],[cos(a)*(q+.55),2.15-.25*(i%3),.60+sin(a)*(q+.55)],.26,.02])}SP.push([[0,1.6,.6],[.05,2.55,.85],.34,.02]);
 return[(x,y,z)=>{const ax=abs(x);let d=ell(x,y-.72,z-.55,1.70,1.02,1.66);d=un(d,ell(x,y-.78,z+1.12,1.10,.80,1.05),.22);d=max(d,-y+.02);
  {const a=atan2(z-.55,x),w=wrap(a,TAU/9)-TAU/18,R=ell(x,y-.72,z-.55,1.86,1.18,1.82);d=min(d,max(abs(R)-.055,max(.60-y,max(1.02-hypot(x,z-.55),(abs(w)-.29)*hypot(x,z-.55)))))}
  for(const[a,b,r,q]of SP)d=un(d,cap(x,y,z,a,b,r,q),.10);
  for(const[a,b,r]of[[.38,1.02,.20],[.78,1.18,.14]]){const c=[a,b,a<.5?-2.0:-1.66];d=un(d,hypot(ax-c[0],y-c[1],z-c[2])-r-.06,.05);d=cut(d,hypot(ax-c[0]-.03,y-c[1]-.03,z-c[2]+.17)-r*.88,.012)}
  d=un(d,cap(ax,y,z,[.42,.72,-1.85],[.90,.62,-2.65],.30,.22),.08);d=un(d,un(cap(ax,y,z,[.90,.62,-2.65],[.72,.34,-3.45],.19,.11),cap(ax,y,z,[.72,.34,-3.45],[.28,.12,-3.85],.11,.012),.03),.05);
  for(let i=0;i<4;i++){const a=-1.02+i*.62;d=un(d,hypot(ax-cos(a)*1.12,(y-.72),z+.3-sin(a)*1.12*1.15)-.36,.10)}return d},[-2.1,-.1,-4.0,2.1,2.75,2.7],.066,{mat:(x,y,z)=>z<-2.7?-58:y<.35?-57:-55,ao:.45}]};
const lurkg=()=>{const L=[];for(let i=0;i<4;i++){const a=-1.02+i*.62,c=cos(a),s=sin(a),P=(r,y)=>[c*r,y,-.3+s*r];L.push([P(1.0,.75),P(2.75,2.62),P(4.75,1.30),P(5.75,-.52)])}
 return[(x,y,z)=>{const ax=abs(x);let d=9;for(const[a,b,c,e]of L){let q=un(cap(ax,y,z,a,b,.36,.24),hypot(ax-b[0],y-b[1],z-b[2])-.36,.06);q=un(q,cap(ax,y,z,b,c,.30,.17),.04);q=un(q,hypot(ax-c[0],y-c[1],z-c[2])-.27,.05);q=un(q,cap(ax,y,z,c,e,.20,.012),.03);const m=[mix(b[0],c[0],.35),mix(b[1],c[1],.35)+.12,mix(b[2],c[2],.35)];q=un(q,cap(ax,y,z,m,[m[0]*1.12,m[1]+.55,m[2]*1.12],.15,.012),.04);q=min(q,cap(ax,y,z,[a[0]*1.15,a[1]+.42,a[2]*1.05],[mix(a[0],b[0],.8),mix(a[1],b[1],.8)+.30,mix(a[2],b[2],.8)],.075));d=min(d,q)}return d},[-6.1,-.6,-5.6,6.1,3.2,4.9],.088,{mat:(x,y,z)=>y<.65&&hypot(x,z)>4.9?-58:-55,ao:.5}]};
Object.assign(SHAPES,{mkh,mks,mkl,gnat,bat:batb,lurk:lurkb,lurkG:lurkg});
// 遠くで使う粗い形(名前の後ろに F)
const FARS={mo0:.085,mo1:.085,mo2:.085,mks:.11,mkl:.085,gnat:.115,bat:.14,lurk:.13,lurkG:.14};for(const n in FARS)SHAPES[n+'F']=L(SHAPES[n],FARS[n]);
