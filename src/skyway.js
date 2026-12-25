// 渡り廊下4本。2層のガラスの廊下を、外側の鋼トラスで支える。端は塔の外壁か、塔の並びの奥に立てた昇降塔が受ける。
import{Geo,rect,mv,off}from'./geo.js';import{PID as C,MT,SID}from'./citystyle.js';import{Ctx,QY}from'./citytower.js';import{Br,sweep}from'./bridges.js';
const HX=4.9,TX=5.55,Y0=-3.55,Y1=4.25,bx=(w,h)=>[[-w,-h],[w,-h],[w,h],[-w,h]];
// 端の位置を決める。塔の外壁が廊下の幅いっぱいに当たる所はそのまま受け、足りない所は昇降塔を足す
export function planLinks(m,links,place,yaw,side,boxes){const out=[],B=boxes.filter(b=>b.hide);
 links.forEach(([s,v],i)=>{const p=place(m,s,0,v),y=yaw(m,s),c=Math.cos(y),d=Math.sin(y),q={s,v,x:p[0],y:p[1],z:p[2],yaw:y,id:420+i*2,kind:i,end:{}};
  for(const sd of[-1,1]){let f=1e9;for(const b of B){const dx=b.x-p[0],dz=b.z-p[2],lx=dx*c-dz*d,lz=(dx*d+dz*c)*sd;if(lz<40||lz>140||Math.abs(b.y-p[1])>b.hv-6)continue;if(lx-b.hu<=-6.6&&lx+b.hu>=6.6)f=Math.min(f,lz-b.hl)}
   if(f<130)q.end[sd]={z:f,core:false};else{let inn=0;for(const t of side[sd])if(Math.abs(t.s-s)<62)inn=Math.max(inn,t.in);q.end[sd]={z:inn+2,core:true}}}
  out.push(q);skyway(q,null,null,boxes);for(const sd of[-1,1])if(q.end[sd].core)core(q,sd,null,null,boxes)});return out}
function core(q,sd,F,N,boxes){const e=q.end[sd],l=(e.z+7.2)*sd,c=Math.cos(q.yaw),d=Math.sin(q.yaw),top=q.y-QY,T={id:q.id+20+(sd>0?1:0),x:q.x+l*d,z:q.z+l*c,yaw:q.yaw,sd},k=new Ctx(T,F,N,boxes),fl=3.9,ye=top-4.2,n=Math.max(1,Math.floor(ye/fl)),b0=ye-n*fl,yt=top+4.4+fl*2;
 k.col(0,0,yt+6,0,7.6,7.2);const G=rect(5.9,6.3),W=[[-6.75,.85],[6.75,.85]];
 k.seg({A:G,y0:b0+6>ye?b0:b0,y1:ye,st:'link',col:false});k.seg({A:G,y0:top+4.4,y1:yt,st:'link',col:false});k.both(g=>{g.walls(G,ye,G,top+4.4,MT.conc,2);if(b0>.1)g.walls(G,0,G,b0,MT.conc,3)});
 k.both((g)=>{for(const[x,w]of W){const P=mv(rect(w,7.2,.18),x,0);g.walls(P,0,P,yt+4.2,MT.conc,3);g.cap(P,yt+4.2,1,MT.paint,C.galv)}for(let i=0;i*7.8+b0<yt;i++)for(const s of[-1,1])g.box(0,Math.min(yt,b0+i*7.8),s*6.45,5.9,.22,.35,MT.conc,3,'xX');const M=rect(5.9,5.4);g.walls(M,yt,M,yt+3.4,MT.louv,SID.neutral);g.cap(off(M,.3),yt+3.6,1,MT.roof,1);g.walls(off(M,.3),yt+3.2,off(M,.3),yt+3.6,MT.paint,C.grey)});
 k.near(g=>{for(const s of[-1,1]){for(const x of[-3.6,0,3.6])g.beam([x,b0,s*6.5],[x,ye,s*6.5],.09,.16,MT.paint,C.dark,false,[1,0,0]);g.cbox(0,4.2,s*7.4,5.2,.14,1.1,.05,MT.paint,C.dark,true);for(const x of[-1.6,1.6])g.box(x,1.6,s*6.42,1.4,1.6,.12,MT.paint,C.glassd,'y');for(let y=3.6;y<yt+3;y+=3.6)for(const x of[-6.75,6.75])g.box(x,y,s*7.21,.86,.03,.02,MT.paint,C.dark)}g.tube([2,yt+3.6,0],[2,yt+8,0],.05,.02,5,MT.paint,C.galv)});k.lamp(-4.5,yt+3.6,0)}
export function skyway(q,F,N,boxes){const b=new Br(q,F,N,boxes),z0=-q.end[-1].z,z1=q.end[1].z,L=z1-z0,zm=(z0+z1)/2,K=q.kind,tc=[C.brwhite,C.dark,C.brwhite,C.silver][K],n=Math.round(L/8.25/2)*2,zs=Array.from({length:n+1},(_,i)=>z0+L*i/n),st=SID.link;
 b.col(0,.4,zm,6,4.6,L/2+1.5);
 b.both((G,hi)=>{const u0=Math.round(z0/1.5)*1.5,m=hi?MT.glass:MT.fac;for(const s of[-1,1]){const x=s*HX,p=[[x,Y0,z0-1],[x,Y0,z1+1],[x,Y1,z1+1],[x,Y1,z0-1]];s<0?G.quad(p[0],p[1],p[2],p[3],m,st,z0-1,0,z1+1,Y1-Y0):G.quad(p[1],p[0],p[3],p[2],m,st,-z1-1,0,-z0+1,Y1-Y0);
   // 床の小口と屋根の軒
   for(const[y,h,o]of[[-3.87,.36,.16],[.35,.20,.12],[4.42,.22,.22]])G.box(x+s*o*.5,y,zm,o*.5+.05,h,L/2+1,MT.paint,y===.35?C.white:C.alu,'zZ'+(hi?'':''))}
  G.quad([-HX,-4.2,z0],[HX,-4.2,z0],[HX,-4.2,z1],[-HX,-4.2,z1],MT.paint,C.white,-HX,z0,HX,z1);G.quad([-HX-.2,4.62,z1],[HX+.2,4.62,z1],[HX+.2,4.62,z0],[-HX-.2,4.62,z0],MT.roof,1,-HX,z1,HX,z0);
  // 主構
  for(const s of[-1,1]){const x=s*TX;for(const y of[-4.12,4.5])sweep(G,[[x,y,z0],[x,y,z1]],bx(.24,.30),MT.paint,tc);for(let i=0;i<=n;i++){const z=zs[i];if(K!==1||i===0||i===n)G.beam([x,-4.1,z],[x,4.5,z],.15,.17,MT.paint,tc);if(i===n)break;const w=zs[i+1],B=[x,-4.1,z],T=[x,4.5,z],B2=[x,-4.1,w],T2=[x,4.5,w],bm=(a,d,r=.17)=>G.beam(a,d,r,r,MT.paint,tc);
     if(K===0)i&1?bm(B,T2):bm(T,B2);else if(K===1){bm(B,T2,.14);bm(T,B2,.14)}else if(K===2)i<n/2?bm(T,B2):bm(B,T2);else{const h=[x,-4.1,(z+w)/2];bm(T,h);bm(h,T2)}
     if(hi){for(const p of[B,T])G.box(x+s*.02,p[1]+(p===B?.28:-.28),z,.20,.42,.55,MT.paint,tc);if(K===1)G.tube([x-.24,.2,(z+w)/2],[x+.24,.2,(z+w)/2],.34,.34,12,MT.paint,tc,3)}}}
  // 床下の横桁
  for(let i=0;i<=n;i++)G.box(0,-4.33,zs[i],TX,.16,.18,MT.paint,tc,'xX');for(let i=0;i<=n;i++)G.box(0,4.72,zs[i],TX,.10,.12,MT.paint,tc,'xX')});
 b.near(G=>{for(const s of[-1,1]){const x=s*(HX+.05);for(let z=Math.ceil(z0/1.5)*1.5;z<z1;z+=1.5)G.box(x+s*.02,.35,z,.07,3.85,.035,MT.paint,C.alu,'yY');for(const y of[-2.55,1.35])G.box(x+s*.01,y,zm,.05,.03,L/2,MT.paint,C.alu,'zZ');
   // 屋根の縁の手すりと樋
   for(const y of[5.2,5.65])G.beam([s*4.6,y,z0],[s*4.6,y,z1],.025,.025,MT.paint,C.galv);for(let z=z0+.8;z<z1;z+=2.4)G.beam([s*4.6,4.6,z],[s*4.6,5.65,z],.025,.025,MT.paint,C.galv);G.tube([s*3.6,-4.42,z0],[s*3.6,-4.42,z1],.12,.12,8,MT.paint,s>0?C.galv:C.red)}
  // 床下: 化粧板の目地・配管・照明器具・点検口
  for(let i=0;i<n;i++){const w=(zs[i+1]-zs[i]),z=zs[i];for(let k=1;k<4;k++)G.box(0,-4.215,z+w*k/4,HX,.012,.025,MT.paint,C.dark,'Y');for(const x of[-1.7,1.7])G.box(x,-4.24,z+w*.5,.09,.03,1.1,MT.paint,C.lampglass,'Y');if(i%4===2)G.box(0,-4.23,z+w*.5,.55,.03,.55,MT.paint,C.galv,'Y')}for(const x of[-2.55,0,2.55])G.box(x,-4.215,zm,.025,.012,L/2,MT.paint,C.dark,'Y');
  // 屋根: 太陽電池・排気・点検歩廊
  G.box(0,4.72,zm,.45,.04,L/2,MT.net===0?0:MT.paint,C.galv);for(let i=0;i<n;i++){const z=(zs[i]+zs[i+1])/2;if(i%5===2){G.cbox(-2.6,5.1,z,1.0,.45,1.3,.08,MT.paint,C.white);G.cbox(2.6,5.05,z,.8,.4,.8,.08,MT.paint,C.galv);continue}for(const s of[-1,1])for(let k=-1;k<=1;k++){const c=z+k*2.05,a=[s*.75,s*4.1],y=s>0?[4.95,4.80]:[4.95,4.80],x0=Math.min(...a),x1=Math.max(...a),yl=s>0?4.98:4.78,yr=s>0?4.78:4.98;G.quad([x0,yl,c+.98],[x1,yr,c+.98],[x1,yr,c-.98],[x0,yl,c-.98],MT.paint,C.glassd,0,0,3,2);G.beam([x0,yl-.03,c+.99],[x1,yr-.03,c+.99],.02,.03,MT.paint,C.alu);G.beam([x0,yl-.03,c-.99],[x1,yr-.03,c-.99],.02,.03,MT.paint,C.alu)}}});
 // 端の納まり: 伸縮継手の蛇腹・受け梁・ゴム支承
 for(const s of[-1,1]){const z=s*q.end[s].z;b.both((G,hi)=>{const r=(w,y0,y1,zc,h,m,a)=>{G.box(0,y1,zc,w,.22,h,m,a);G.box(0,y0,zc,w,.22,h,m,a);for(const e of[-1,1])G.box(e*(w-.2),(y0+y1)/2,zc,.24,(y1-y0)/2,h,m,a)};r(6.0,-4.35,4.85,z-s*.55,.6,MT.paint,C.alu);if(hi)for(let k=0;k<4;k++)r(5.55-.12*(k&1),-4.2+.08*(k&1),4.65-.08*(k&1),z-s*(1.3+k*.16),.07,MT.rub,0);
   G.cbox(0,-5.1,z-s*1.1,5.9,.5,1.3,.12,MT.conc,3,true);for(const x of[-TX+.4,TX-.4])G.box(x,-4.5,z-s*1.2,.42,.14,.42,MT.paint,C.black)})}}
export function skyMesh(q,F,N){skyway(q,F,N,null);for(const sd of[-1,1])if(q.end[sd].core)core(q,sd,F,N,null)}
