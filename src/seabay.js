// 湾の陸側をひとまとめに起こす。原点=コースの終点、x=先(u)、z=右(l)
import{M,C}from'./seakit.js';import{stack}from'./seaships.js';import*as H from'./harbor.js';import{rng,smooth}from'./math.js';import{fbm2,ridge2,n2}from'./noise.js';import{rect}from'./geo.js';
const Y0=H.H0;
// 左: コンテナ港。岸壁 l=-480
export function port(G,near){H.land(G,[[380,-480],[2050,-480],[2300,-620],[2300,-1500],[1200,-1700],[380,-1500]],Y0,0,0);
 for(let k=0;k<(near?84:30);k++){const x=390+k*(near?19.7:55);G.tube([x,Y0-2.6,-479],[x,Y0-2.6,-477.4],1.3,1.3,near?10:6,M.paint,C.rubber,2);if(near)G.tube([x+9,Y0,-482],[x+9,Y0+.9,-482],.35,.5,8,M.rust,0,2)}
 for(const z of[-484,-514])G.box(1210,Y0+.05,z,830,.08,.12,M.paint,C.dark);
 let sd=300;for(let i=0;i<8;i++)for(let j=0;j<4;j++){const x=470+i*188,z=-600-j*95;stack(G,x,z,Y0,near?11:11,8,(b,c,r)=>{const e=n2(i*3.1+b*.21,j*2.7+c*.1);return Math.max(0,Math.round(3.1+e*3.2+r()*1.4))},sd+=17,near,13.2,2.9)}
 for(let k=0;k<4;k++)H.warehouse(G,560+k*210,-1085,88,46,15,[C.grey,C.sky,C.maroon,C.grey][k],k);for(let k=0;k<5;k++)H.warehouse(G,520+k*190,-1240,76,38,13,[C.teal,C.grey,C.rust,C.grey,C.blue][k],k+1);
 const r=rng(12);for(let k=0;k<(near?170:60);k++){const x=400+r()*1650,z=-532-r()*30-(k%3)*340;G.box(x,Y0+2.2,z,6.4,1.4,1.25,M.cont,0,'yY');G.box(x+7.6,Y0+1.6,z,1.3,1.4,1.2,M.paint,[C.white,C.red,C.blue,C.yellow][k%4],'y')}
 for(let k=0;k<14;k++){const x=420+k*120;G.tube([x,Y0,-556],[x,Y0+36,-556],.55,.3,near?8:5,M.paint,C.galv);G.box(x,Y0+36,-556,2.4,.5,2.4,M.lite,3)}
 // 係留索
 for(const[a,b]of[[838,14],[444,-14]])for(let k=0;k<3;k++)G.rope([a,19,-458],[a+b*(1.6+k),Y0+.6,-481],2,.10,6);
 G.box(2180,Y0+34,-700,14,34,14,M.win,0,'y');G.box(2180,Y0+71,-700,18,3,18,M.win,2);
 // 海辺の道路と、港の奥の街
 G.box(1300,Y0+.12,-1010,930,.1,9,M.road,0);city(G,-1,near)}
// 右: 造船所・石油タンク・船だまり
export function yard(G,near){for(const P of[[[430,425],[600,425],[600,1500],[430,1500]],[[600,425],[1080,425],[1080,497],[600,497]],[[600,623],[1750,623],[1750,1500],[600,1500]],[[1130,540],[1750,600],[1750,630],[1130,630]]])H.land(G,P.reverse(),Y0,2,0);G.box(1083,3.2,560,3.4,4.6,63,M.hull,C.maroon);
 G.box(840,-2.4,560,240,3.6,62,M.conc,0);for(let k=0;k<16;k++)G.box(625+k*28,2.3,560,3,1.2,12,M.paint,C.wood);
 H.warehouse(G,700,790,170,60,38,C.sky,2);H.warehouse(G,1000,800,90,60,30,C.grey,0);H.warehouse(G,600,960,120,50,20,C.maroon,1);H.tankfarm(G,1210,640,8,5,near,2);
 const r=rng(8);for(let k=0;k<(near?46:20);k++){const x=450+r()*600,z=(k&1?445:650)+r()*(k&1?34:60);G.box(x,Y0+2.2,z,4+r()*7,1.4+r()*2.4,3+r()*4,M.paint,[C.rust,C.maroon,C.rust,C.grey][k%4],'y')}
 // 船だまりの桟橋と小艇
 for(let k=0;k<5;k++){const x=1130+k*92;G.box(x,1.0,470,1.6,.5,62,M.deck,C.wood);if(near||k%2===0)for(let j=0;j<8;j++)for(const e of[-1,1]){const z=420+j*14;G.box(x+e*8.2,1.0,z,5.8,1.0,1.8,M.paint,[C.white,C.white,C.navy,C.white][(j+k)%4]);G.box(x+e*7.4,2.5,z,2.4,.6,1.3,M.paint,C.white);G.tube([x+e*8.6,1.5,z+.1],[x+e*8.6,15+((j*5+k)%4)*1.6,z+.1],.09,.06,4,M.paint,C.galv)}}
 G.box(1390,Y0+1,528,300,1.1,2,M.conc,1);const bw=(x,z,L,a)=>{const s=G.S;G.at(x,0,z,a);H.breakwater(G,L,near,x|0);G.at(0,0,0,0,s)};bw(1490,418,190,.0);bw(1750,-345,250,.35);
 city(G,1,near)}
// 岸に沿う街。e=-1左 1右
function city(G,e,near){const Q=[[390,1440],[2420,1440],[2420,2900],[390,2900]].map(p=>[p[0],p[1]*e]);H.land(G,e>0?Q.reverse():Q,4.7,1,0);const r=rng(e>0?501:502),A=[];for(let k=0;k<(near?230:230);k++){const u=430+r()*1960,l=e*(1330+r()*900+ (r()<.3?500:0));const c=Math.exp(-(((u-1300)/620)**2)),h=14+r()*34+c*r()*r()*230,w=10+r()*14;A.push({x:u,z:l,y:Y0,w,d:9+r()*14,h,st:k%6,id:k%110,sh:r()<.08})}H.skyline(G,A)}
// 対岸: 海岸線・丘の街・山並み。湾を馬蹄形に囲む
export function backdrop(G,near,v,cc,F){const NU=250,NL=130,hh=(u,l)=>{const sh=2950+n2(l/900,3.1)*380+n2(l/310,8.)*90+Math.max(0,1-Math.abs(l+300)/1300)*-0,side=Math.min(1,Math.max(0,(Math.abs(l)-1500-n2(u/700,l>0?2:7)*260)/900)),d=Math.max(u-sh,(Math.abs(l)-1980-n2(u/600,l>0?4:9)*300)-1400*(1-smooth(200,1100,u)));if(d<-60)return-30;const e=smooth(-60,60,d)*(6+Math.max(0,d)*.012);const a=smooth(500,3600,d),rg=ridge2(u/2700+4.3,l/2700+1.7,6);return-14*(1-smooth(-60,20,d))+e+a*(150+rg*1650+ridge2(u/760+9,l/760+3,4)*330+fbm2(u/520,l/520,4)*120)*(.55+.45*smooth(0,2600,Math.abs(l+500)))*smooth(250,1900,u)+smooth(80,900,d)*(35+fbm2(u/420,l/420,4)*70)};
 const P=[],Us=i=>{const t=i/NL;return 200+t*2500+t*t*7600},Ls=j=>{const t=j/NU*2-1;return Math.sign(t)*(Math.abs(t)*4200+t*t*Math.abs(t)*5600)};G.room((NU+1)*(NL+1),NU*NL*6);const h=[];for(let i=0;i<=NL;i++){const R=[];for(let j=0;j<=NU;j++)R.push(hh(Us(i),Ls(j)));h.push(R)}
 const b0=G.n;for(let i=0;i<=NL;i++)for(let j=0;j<=NU;j++){const i0=Math.max(0,i-1),i1=Math.min(NL,i+1),j0=Math.max(0,j-1),j1=Math.min(NU,j+1),du=(h[i1][j]-h[i0][j])/(Us(i1)-Us(i0)),dl=(h[i][j1]-h[i][j0])/(Ls(j1)-Ls(j0)),k=Math.hypot(du,1,dl);G.v([Us(i),h[i][j],Ls(j)],-du/k,1/k,-dl/k,M.mtn,0,0,0)}
 for(let i=0;i<NL;i++)for(let j=0;j<NU;j++){if(h[i][j]<-12&&h[i+1][j]<-12&&h[i][j+1]<-12&&h[i+1][j+1]<-12)continue;const a=b0+i*(NU+1)+j,b=a+1,c=a+NU+1,d=c+1;for(const z of[a,b,d,a,d,c])G.ix[G.k++]=z}
 // 対岸の街。丘の斜面へ薄く広がり、正面のやや左に高い塔が集まる
 const r=rng(606),A=[];for(let k=0;k<1500;k++){const l=(r()+r()+r()-1.5)*4300,u=3000+r()*r()*1500+Math.abs(l)*.05,y=hh(u,l);if(y<3||y>170)continue;const c=Math.exp(-(((l+760)/520)**2))*smooth(4100,3100,u),c2=Math.exp(-(((l-1500)/380)**2))*smooth(3900,3100,u)*.6,H_=10+r()*22+(c+c2)*(50+r()*r()*430),w=H_>120?17+r()*12:9+r()*13;A.push({x:u,z:l,y,w,d:w*(.7+r()*.6),h:H_,st:k%6,id:k%110,sh:H_>150&&r()<.3})}H.skyline(G,A)}
