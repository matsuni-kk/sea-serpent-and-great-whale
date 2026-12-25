// ボス「塔登り」の絵。高さ400mの塔と、それを抱えて登る機械、電気を送る3本の鉄塔
// 体の座標は、前(塔から外)が -z、上が +y。塔の芯は x=z=0。動きは boss.js が決め、ここは手足の曲げだけを足す
import{Hull,M,oct,both,mid}from'./hull.js';import{FX}from'./foe.js';import{rx,ry,rz}from'../../kit.js';import{Geo,rect,off}from'../../geo.js';import{Ctx}from'../../citytower.js';import{SID,MT}from'../../citystyle.js';
import{add,sub,mul,mad,norm,cross,dot,len,lerp,clamp,sat,smooth,qaxis,qmul,qlook,qrot}from'../../math.js';import{TH,BS,MR,GRP,CORE,MAST,onBody,mastPos}from'./boss.js';
const S=()=>Math.random()*2-1,Z=[0,0,0];
// 塔: 23m角。50mごとに機械の階と光る帯、頂に灯室と針
export function hero(){const F=new Geo(8192),N=new Geo(65536),T={type:'hero',id:93,sd:1,x:0,z:0,yaw:0,w:23,d:23,h:TH,n:1},c=new Ctx(T,F,N,[]),A=rect(23,23,7),B=rect(21.4,21.4,6.6);
 c.base(A,3,'dia');const st=['dia','finB','blade','dia','finB','blade'];let y=18;for(let i=0;i<6;i++){const y1=[78,138,198,258,318,362][i],P=i%2?B:A;c.seg({A:P,y0:y,y1:y1-6,st:st[i]});c.mech(P,y1-6,y1,'dia',1.2);c.both(G=>{G.walls(off(P,.5),y1-6.5,off(P,.5),y1-5.9,111,0);G.walls(off(P,.5),y1-.4,off(P,.5),y1+.2,111,1)});y=y1}
 const P=rect(17,17,6);c.seg({A:P,y0:362,y1:388,st:'link'});c.roof(P,388,1.4,1,'dia');c.both(G=>{for(let i=0;i<4;i++){const a=i*1.5708+.785,x=Math.cos(a)*16,z=Math.sin(a)*16;G.beam([x,362,z],[x*.25,418,z*.25],.5,.5,107,1);G.beam([x,388,z],[x*.25,418,z*.25],.24,.24,107,1)}G.tube([0,388,0],[0,452,0],1.1,.25,10,107,3);for(const v of[400,418,436,452])G.tube([0,v,0],[0,v+1.1,0],1.5-(v-400)*.016,1.2-(v-400)*.014,10,111,3,3)});
 // 縦に走る光の線(4つの角)
 c.both(G=>{for(const[x,z]of[[1,.695],[1,-.695],[-1,.695],[-1,-.695]]){const w=G===F?.5:.18;G.box(x*(23.17+w),190,z*23,w,166,w,111,1)}for(let v=364;v<388;v+=4.6)G.walls(off(P,.7),v,off(P,.7),v+1.2,111,2)});
 const D=new Geo(2048);D.id=T.id;D.at(0,0,0,0);const Q=rect(23,23,7);let u=0;D.walls(Q,0,Q,TH-38,MT.fac,SID.dia);D.cap(Q,TH-38,1,MT.roof,1);D.walls(P,TH-38,P,388,MT.fac,SID.link);D.cap(P,388,1,MT.roof,1);for(const[x,z]of[[1,.695],[1,-.695],[-1,.695],[-1,-.695]])D.box(x*24.1,190,z*23.6,1.0,170,1.0,111,1);for(const y of[78,138,198,258,318,362])D.walls(off(Q,.7),y-1.2,off(Q,.7),y+1,111,0);for(let v=364;v<388;v+=6)D.walls(off(P,.8),v,off(P,.8),v+2.6,111,2);D.tube([0,388,0],[0,452,0],1.6,.8,6,111,2);D.tube([0,452,0],[0,456,0],3,3,6,111,3,3);
 return{T,n:N.out(true),f:F.out(true),d:D.out(true)}}
const W=(K,Q,o)=>K.skin(Q,mul(mid(Q),0),o);
export function build(){const O={},put=(k,seed,f)=>{const K=new Hull(seed);f(K,K.r);O[k]=K.out()},P={m:M.hull,g:.22,h:.45,b:.24,min:2.6,max:7.5,skip:.05};
 // ---- 胴: 塔を抱く2本の輪と、胸の箱 ----
 put('c_body',61,(K,r)=>{
  for(const[y,R,h]of[[17,34,3.4],[-19,33,3.0]]){const n=20;for(let i=0;i<n;i++){const a0=(i+.05)/n*6.283,a1=(i+.95)/n*6.283,p=(a,q,v)=>[Math.cos(a)*q,v,Math.sin(a)*q],c=p((a0+a1)/2,R,y);if(Math.sin((a0+a1)/2)>.93)continue;const f=[p(a0,R+2.4,y-h),p(a1,R+2.4,y-h),p(a1,R+2.4,y+h),p(a0,R+2.4,y+h)],g=[p(a0,R-2,y-h),p(a1,R-2,y-h),p(a1,R-2,y+h),p(a0,R-2,y+h)];K.skin(f,c,{...P,min:2,max:4.5,m:i%4===1?M.foe:M.hull});K.skin(g,c,{...P,min:3,max:9,m:M.raw,skip:0});for(const[a,b]of[[0,1],[2,3]])K.out_([f[a],f[b],g[b],g[a]],M.raw,[[0,0],[6,0],[6,4],[0,4]],c);if(i%2)K.cb(p((a0+a1)/2,R+3.2,y),[.5,h*.5,1.0],M.steel,.12,ry(-(a0+a1)/2))}
   for(let i=0;i<10;i++){const a=i/10*6.283+.3;K.rod([Math.cos(a)*(R-2),y,Math.sin(a)*(R-2)],[Math.cos(a)*25.6/BS,y,Math.sin(a)*25.6/BS],.8,M.steel,8);K.cb([Math.cos(a)*25.2/BS,y,Math.sin(a)*25.2/BS],[.7,2.2,1.9],FX.haz,.2,ry(-a))}}
  both(e=>{for(const z of[-24,8,24])K.truss([e*30,-17,z*.72],[e*31,16,z*.72],3.2,7,.09)});
  // 胸
  K.loft([[-20,oct(13,6,.3,0,0)],[-16,oct(20,8.5,.3)],[-4,oct(24,9.5,.28)],[12,oct(25,9.5,.28)],[22,oct(20,8,.3)],[27,oct(12,6,.3)]].map(([y,Q])=>[y,Q.map(p=>[p[0],p[1]-35])]),{...P,skip:.09},(j,k)=>(j===1||j===2||j===3)&&k===6?{m:M.raw,skip:.5,max:4}:{},1);
  // 胸の炉のくぼみと、肋の板
  K.lathe([0,2,-44],[0,0,1],[[-3.4,13.5],[-4.2,12.4],[-3.0,10.4],[4,9.6],[4,0]],M.hull,30);K.lathe([0,2,-44],[0,0,1],[[-3.6,13.7],[-3.6,14.6],[-1.5,14.9]],M.steel,30);for(let i=0;i<12;i++){const a=(i+.5)/12*6.283;K.bolt([Math.cos(a)*13.9,2+Math.sin(a)*13.9,-47.4],[0,0,-1],.55,M.steel,.6)}
  both(e=>{for(let i=0;i<4;i++){const y=14-i*7.4;K.blade([[[e*15,y+2,-45],3.4,1.2],[[e*22,y+1.0,-43],3.2,1.1],[[e*27,y-1.5,-37],2.6,.9],[[e*30,y-4,-29],1.6,.6]],[0,1,0],{...P,m:i===1?M.foe:M.hull,min:1.6,max:4.2,h:.28,g:.12,b:.14})}
   K.pipe([[e*11,-17,-42],[e*15,-26,-41],[e*24,-28,-34],[e*30,-20,-26]],1.0,M.steel,9);K.pipe([[e*8,-18,-43],[e*11,-30,-41],[e*22,-33,-33],[e*31,-22,-20]],.7,FX.ins,8);K.pipe([[e*14,24,-34],[e*20,31,-30],[e*30,24,-18]],.9,M.steel,9);
   K.cb([e*18,-4,-45.4],[2.6,7,.8],M.raw,.3);for(let i=0;i<6;i++)K.cb([e*18,-10+i*2.3,-46.3],[2.2,.30,.3],i%3?M.steel:M.amber,.06)});
  K.text('07',[-14.5,17.8,-44.9],[-1,0,0],[0,1,0],4.2,0)});
 // 頭: 横に長い庇と、奥に並ぶ3つの探照灯の座
 put('c_head',62,(K,r)=>{K.loft([[-31,oct(9,5,.3,29)],[-37,oct(16,7,.3,32)],[-42,oct(27,8.5,.3,37)],[-46,oct(28,7.5,.3,38.5)],[-48,oct(24,5,.3,39)]].map(([z,Q])=>[z,Q]),{...P,min:2.2,max:6},(j,k)=>k===2?{m:M.foe}:{});K.blade([[[-31,46,-38],7,1.6],[[-14,50,-46],9,2],[[0,51,-49],9.5,2.1],[[14,50,-46],9,2],[[31,46,-38],7,1.6]],[0,1,0],{...P,m:M.foe,h:.3,min:2,max:5});
  for(const[a,b,c]of GRP[0].q0){const p=[-b,c,-a];K.lathe([p[0],p[1],p[2]+1.5],[0,0,-1],[[-6,7.2],[1.5,7.2],[2.6,6.4],[2.6,5.4],[0,5.2]],M.hull,26);for(let i=0;i<8;i++){const t=i*.785;K.bolt([p[0]+Math.cos(t)*6,p[1]+Math.sin(t)*6,p[2]-1.1],[0,0,-1],.42,M.steel,.4)}}
  both(e=>{K.rod([e*20,44,-34],[e*26,66,-24],.45,M.steel,8);K.rod([e*23,44,-34],[e*30,58,-22],.3,M.steel,8);K.cb([e*26,66.4,-24],[.7,.7,.7],M.amber,.12);K.pipe([[e*8,30,-34],[e*12,24,-38],[e*10,16,-43]],1.2,M.steel,9)});for(let i=0;i<7;i++)K.cb([-15+i*5,29.6,-46.5],[1.0,2.4,1.6],M.steel,.2,rx(.35));
  // 顔の奥: 横長のよろい戸と、動く目が走る溝、左右の副眼、結露を払う腕
  for(let i=0;i<5;i++)K.cb([0,35.3+i*1.75,-48.7],[20.5-Math.abs(i-2)*.8,.42,.75],i%2?M.hull:M.raw,.12,rx(-.42));for(let i=0;i<13;i++)K.cb([-18+i*3,38.8,-48.5],[.16,4.0,.5],M.steel,.05);
  both(e=>{K.cb([e*21.6,39,-48.8],[1.1,4.6,.9],FX.haz,.15);for(const[x,y,q]of[[15.5,41.6,1.5],[15.5,36.6,1.1],[11.2,36.4,.8]]){K.lathe([e*x,y,-49.2],[0,0,-1],[[-.8,q*1.35],[.7,q*1.35],[1.0,q*1.15],[1.0,q],[.3,q*.9]],M.steel,18);K.lathe([e*x,y,-49.4],[0,0,-1],[[.2,q*.9],[.7,q*.6],[.9,0]],M.amber,14)}
   K.rod([e*3,46.6,-49.6],[e*9,37.2,-50.2],.22,M.steel,6);K.pipe([[e*22,34,-46],[e*25,30,-44],[e*23,26,-40]],.7,M.steel,8);for(let i=0;i<6;i++)K.bolt([e*(4+i*3.2),45.2,-48.8],[0,0,-1],.3,M.steel,.35);for(let i=0;i<4;i++)K.cb([e*(17+i*2.6),50.4-i*.8,-45.6+i*.9],[.7,1.5,1.9],M.foe,.2,rx(.25))})});
 // 探照灯の目。壊れると暗くなる
 put('c_eye',63,K=>{K.lathe(Z,[0,0,-1],[[-3,5.2],[2.2,5.0],[3.0,4.5],[2.4,4.2]],M.steel,26);K.lathe(Z,[0,0,-1],[[1.2,4.3],[2.0,3.4],[2.5,1.8],[2.7,0]],M.amber,24);for(const a of[0,1.047,2.094])K.cb([0,0,-2.9],[4.5,.16,.22],M.raw,.04,rz(a));K.lathe(Z,[0,0,-1],[[3.0,1.0],[3.4,.9],[3.4,0]],M.raw,12)});
 // 放電塔: 積んだ輪と、頂の球。z=奥は胴の輪へ続く腕
 put('c_coil',64,K=>{K.lathe([0,-13,0],[0,1,0],[[-4,5.6],[-2,6.4],[1,6.0],[2,4.2],[4,3.4]],M.hull,24);K.lathe([0,0,0],[0,1,0],[[-9,2.6],[9,2.4]],FX.arc,20);for(let i=0;i<9;i++){const R=5.6-i*.28;K.lathe([0,-8+i*2,0],[0,1,0],[[-.7,R-1.1],[-.55,R-.2],[0,R],[.55,R-.2],[.7,R-1.1]],i%3===1?FX.ins:M.steel,26)}K.lathe([0,12.4,0],[0,1,0],[[-3.4,1.0],[-2.8,2.6],[-1.2,4.0],[1.0,4.2],[2.8,3.0],[3.8,0]],M.white,26);for(let i=0;i<4;i++){const a=i*1.5708+.785;K.rod([Math.cos(a)*5.8,-13,Math.sin(a)*5.8],[Math.cos(a)*3.8,10.4,Math.sin(a)*3.8],.30,M.steel,7)}});
 // 腕の砲
 put('c_gun',65,(K,r)=>{const Q={...P,min:1.6,max:4.4,h:.3,g:.13,b:.15};K.loft([[-9,oct(4.4,3.8,.3)],[-3,oct(6.2,5.4,.3)],[5,oct(6.0,5.2,.3)],[10,oct(3.6,3.2,.3)]],Q,(j,k)=>k===2?{m:M.foe}:{});for(const[x,y]of[[-2.2,1.6],[2.2,1.6],[0,-2.0]]){K.lathe([x,y,-8.5],[0,0,-1],[[0,1.7],[2,1.6],[2,1.15],[8.5,.95],[8.5,1.5],[11,1.5],[11,.85],[9.6,.7]],M.steel,16);K.lathe([x,y,-18],[0,0,-1],[[0,.72],[.05,0]],M.jet,12)}K.lathe([0,0,1],[0,1,0],[[-6.4,3.0],[6.4,3.0]],M.raw,20);K.cb([0,6.6,2],[2.4,1.4,4],M.raw,.3);both(e=>K.pipe([[e*5,3,8],[e*8,4,10],[e*8,8,12]],.55,M.steel,8))});
 // 手足: 肩から肘、肘から爪。長さ1mぶんを伸ばして使うので、板は長さ30mで作る
 put('c_arm1',66,(K,r)=>{K.loft([[0,oct(4.6,4.2,.3)],[-6,oct(5.4,4.8,.3)],[-20,oct(4.2,3.6,.3)],[-30,oct(3.4,3.0,.3)]],{...P,min:2,max:5},(j,k)=>k===6||k===2?{skip:.3}:{m:k===0?M.foe:M.hull});for(const e of[-1,1])K.rod([e*3.6,-4.6,-4],[e*2.4,-3.8,-27],.75,M.steel,9);K.lathe([-5.8,0,0],[1,0,0],[[0,0],[0,5.2],[1.2,6],[10.4,6],[11.6,5.2],[11.6,0]],M.hull,24);for(const e of[-1,1])K.lathe([e*5.8,0,0],[e,0,0],[[0,3.4],[.7,3.2],[.7,0]],FX.haz,18)});
 put('c_arm2',67,(K,r)=>{K.lathe([-4.4,0,0],[1,0,0],[[0,0],[0,4.4],[1,5],[7.8,5],[8.8,4.4],[8.8,0]],M.hull,22);K.loft([[0,oct(3.2,3.4,.3)],[-10,oct(3.6,3.4,.3)],[-24,oct(2.4,2.4,.3)],[-30,oct(1.8,1.8,.3)]],{...P,min:1.8,max:4.6},(j,k)=>k===4?{m:M.foe}:{});K.rod([0,4.0,-3],[0,2.6,-25],.7,M.steel,9);K.lathe([0,4.0,-3],[0,-.056,-1],[[0,1.05],[11,1.05],[11,.7]],M.white,12)});
 // 登る手足。遠くからでも形が読めるよう、太い筒と、外側の縁に並ぶ警告灯で輪郭を引く。長さは30で作り、置く時に伸ばす
 put('c_leg1',73,(K,r)=>{const Q={...P,min:1.5,max:4.6,h:.36,g:.14,b:.17};K.loft([[1,oct(4.2,4.2,.3)],[-4,oct(5.8,5.6,.3)],[-13,oct(5.2,4.8,.3)],[-22,oct(4.0,3.9,.3)],[-29,oct(3.0,3.2,.3)]],Q,(j,k)=>k===0||k===4?{m:M.foe}:k===2||k===6?{m:M.hull,skip:.42,max:3}:{m:M.foe,skip:.12});
  K.lathe([-7,0,0],[1,0,0],[[0,0],[0,5.8],[1.3,6.9],[12.7,6.9],[14,5.8],[14,0]],M.hull,30);K.lathe([-2.6,0,0],[1,0,0],[[0,6.9],[0,7.5],[5.2,7.5],[5.2,6.9]],FX.haz,30);
  both(e=>{K.lathe([e*7,0,0],[e,0,0],[[0,4.6],[1.0,4.3],[1.0,3.1],[.5,2.9]],M.steel,24);K.lathe([e*7,0,0],[e,0,0],[[.2,2.9],[.7,2.2],[1.1,1.0],[1.2,0]],M.amber,18);for(let i=0;i<9;i++){const a=i*.698;K.bolt([e*8,Math.cos(a)*3.7,Math.sin(a)*3.7],[e,0,0],.42,M.steel,.5)}
   K.lathe([e*2.7,-6.4,-4],[0,.02,-1],[[0,0],[0,1.5],[12,1.5],[12.6,1.1]],M.hull,14);K.rod([e*2.7,-6.2,-16],[e*2.2,-4.4,-28.5],.68,M.white,10);K.cb([e*2.7,-6.4,-9],[1.8,.5,.5],M.steel,.1);
   K.pipe([[e*5.0,4.6,-1],[e*6.9,5.0,-8],[e*6.0,4.7,-18],[e*3.6,3.8,-28]],.55,M.steel,8);K.pipe([[e*4.0,5.4,-1],[e*5.6,6.0,-9],[e*4.6,5.4,-19],[e*2.6,4.2,-28]],.38,FX.ins,7);
   for(let i=0;i<5;i++)K.cb([e*(6.0-i*.50),.1,-5.2-i*4.7],[.42,.50,1.55],M.amber,.12);for(let i=0;i<4;i++)K.cb([e*(5.7-i*.5),2.2,-7.4-i*4.7],[.5,.9,.26],M.steel,.06)});
  for(const s of[1,-1])K.blade([[[0,s*5.8,1.5],8.4,1.0],[[0,s*7.2,-4],9.2,1.5],[[0,s*6.9,-11],7.4,1.2],[[0,s*5.0,-18],3.6,.7]],[0,s,0],{...Q,m:M.foe,min:1.4,max:3.8});
  for(let i=0;i<6;i++)K.cb([0,4.5-i*.10,-19-i*1.5],[2.3-i*.12,1.0,.28],M.raw,.06)});
 put('c_leg2',74,(K,r)=>{const Q={...P,min:1.4,max:4.2,h:.34,g:.13,b:.16};K.lathe([-5.6,0,0],[1,0,0],[[0,0],[0,4.8],[1.1,5.7],[10.1,5.7],[11.2,4.8],[11.2,0]],M.hull,28);K.lathe([-1.8,0,0],[1,0,0],[[0,5.7],[0,6.2],[3.6,6.2],[3.6,5.7]],FX.haz,28);
  K.loft([[-1,oct(3.6,3.8,.3)],[-8,oct(4.9,4.5,.3)],[-17,oct(4.3,3.8,.3)],[-24,oct(3.0,2.8,.3)],[-29,oct(2.6,2.6,.3)]],Q,(j,k)=>k===0||k===4?{m:M.foe}:k===2||k===6?{m:M.hull,skip:.35,max:3}:{m:M.foe,skip:.10});
  both(e=>{K.lathe([e*5.6,0,0],[e,0,0],[[0,3.8],[.9,3.5],[.9,2.4],[.3,2.2]],M.steel,22);K.lathe([e*5.6,0,0],[e,0,0],[[.1,2.2],[.6,1.7],[.9,.8],[1,0]],M.amber,16);K.lathe([e*2.0,5.2,-2],[0,-.05,-1],[[0,0],[0,1.2],[11,1.2],[11.5,.9]],M.hull,12);K.rod([e*2.0,4.6,-13],[e*1.5,3.4,-26.5],.55,M.white,10);
   K.pipe([[e*4.6,-3.2,-1],[e*5.8,-4.2,-8],[e*4.9,-4.0,-17],[e*2.6,-2.9,-27]],.5,M.steel,8);for(let i=0;i<5;i++)K.cb([e*(5.15-i*.52),.1,-6.4-i*4.4],[.40,.46,1.4],M.amber,.12)});
  K.lathe([0,0,-25],[0,0,-1],[[0,3.2],[0,3.9],[3.4,3.9],[3.4,3.2]],FX.haz,24);K.blade([[[0,-5.2,-3],5.2,.9],[[0,-6.6,-9],5.6,1.2],[[0,-5.4,-17],3.6,.8],[[0,-3.6,-24],1.6,.4]],[0,-1,0],{...Q,m:M.foe,min:1.3,max:3.4})});
 // 爪: 塔の壁へ食い込む4本の指
 put('c_claw',68,K=>{K.cb(Z,[4.2,3.0,3.0],M.hull,.6);K.lathe([0,0,-2],[0,0,-1],[[0,3.4],[1.4,3.0],[1.4,0]],M.steel,18);for(const e of[-1,1]){K.lathe([e*4.2,0,.4],[e,0,0],[[0,1.7],[.5,1.4],[.6,0]],M.amber,14);K.rod([e*3.2,0,2.6],[e*5.6,0,-3.4],.5,M.white,8)}K.lathe([0,0,1.2],[0,0,1],[[0,3.4],[0,4.0],[2.2,4.0],[2.2,3.0]],FX.haz,22);for(const[x,y]of[[-1,1],[1,1],[-1,-1],[1,-1]]){const W=[];for(let i=0;i<=6;i++){const t=i/6;W.push([[x*(2.4+5.4*Math.sin(t*2.5)),y*(1.8+3.6*Math.sin(t*2.4)),-1.6-8.2*t],lerp(2.4,.5,t),lerp(1.7,.4,t)])}K.blade(W,norm([x*.5,y,0]),{...P,m:M.foe,min:1.2,max:3,h:.18,g:.08,b:.09,edge:M.steel})}});
 // 炉と、その前で開く4枚の戸
 put('c_core',69,K=>{K.lathe(Z,[0,0,-1],[[-3,0],[-2,6],[0,8.2],[3,7.0],[5,4.2],[6,0]],FX.arc,28);for(let i=0;i<6;i++)K.cb([0,0,-1],[9.2,.35,.6],M.steel,.08,rz(i*.5236));K.lathe(Z,[0,0,-1],[[2.2,8.2],[3,8.0],[3,6.9],[2.2,7.1]],M.steel,28)});
 put('c_gate',70,K=>{const n=6,R=11.4;K.skin([[0,0,-1],[R,0,0],[R*.7071,R*.7071,0],[.1,.1,-1]],[3,3,4],{...P,min:1.4,max:3.6,h:.5});K.skin([[0,0,-1],[.1,.1,-1],[R*.7071,R*.7071,0],[0,R,0]],[3,3,4],{...P,min:1.4,max:3.6,h:.5});K.out_([[0,0,-.6],[R,0,.5],[R*.7071,R*.7071,.5],[0,R,.5]],M.raw,[[0,0],[9,0],[9,9],[0,9]],[3,3,-4]);K.cb([5.4,.5,-1.2],[4.6,.4,.5],FX.haz,.08);K.cb([.5,5.4,-1.2],[.4,4.6,.5],FX.haz,.08)});
 // 電気を送る鉄塔と、昇り降りする台
 put('c_mast',71,K=>{const w=v=>lerp(9,3.4,v/392);for(let v=0;v<392;v+=14){const a=w(v),b=w(v+14),c=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const[x,z]=c[i],[X_,Z_]=c[(i+1)%4];K.rod([x*a,v,z*a],[x*b,v+14,z*b],.42,M.steel,6);K.rod([x*a,v,z*a],[X_*b,v+14,Z_*b],.20,M.steel,4);K.rod([X_*a,v,Z_*a],[x*b,v+14,z*b],.20,M.steel,4);K.rod([x*b,v+14,z*b],[X_*b,v+14,Z_*b],.22,M.steel,4)}if(v%56===0)K.cb([0,v+14,0],[b+.7,.18,b+.7],M.raw,.04)}K.rod([0,392,0],[0,418,0],.35,M.steel,7);K.cb([0,418,0],[.8,.8,.8],M.amber,.15);for(let i=0;i<4;i++)K.cb([(i&1?1:-1)*9,3,(i&2?1:-1)*9],[2.2,5,2.2],M.raw,.4)});
 put('c_lift',72,K=>{K.cb([0,-9.6,0],[9,.6,9],FX.haz,.1);for(const[x,z]of[[-1,-1],[1,-1],[1,1],[-1,1]])K.rod([x*8,-9.4,z*8],[x*8,9,z*8],.3,M.steel,6);K.cb([0,9.2,0],[8.6,.4,8.6],M.raw,.1)});
 return O}
// ---- 置く ----
const LEG=50,two=(a,b,L1,L2,h)=>{const d=sub(b,a),D=clamp(len(d),Math.abs(L1-L2)+1,L1+L2-.5),n=norm(d),c=(L1*L1-L2*L2+D*D)/(2*D),k=Math.sqrt(Math.max(0,L1*L1-c*c)),u=norm(sub(h,mul(n,dot(h,n))));return add(mad(a,n,c),mul(u,k))};
export function draw(X,cx,put0){const put=(m,p,q,s,t,id)=>put0(m,p,q,Array.isArray(s)?[s[0]*BS,s[1]*BS,s[2]]:s*BS,[t[0],t[1],t[2],1],id);const{f,fx,dt,time}=cx,c=Math.cos(X.yaw),s=Math.sin(X.yaw),o=[c,0,s],q=qmul(qlook(o,0),qaxis([0,0,1],-(X.rol||0))),P=[X.o[0],X.y+(X.gy||0),X.o[2]],at=v=>add(P,qrot(q,mul(v,BS))),die=X.act==='die',pw=X.el,fl=A=>1+Math.max(0,...A.map(e=>e.flash||0))*1.4;
 const all=die?1:1+Math.max(0,...X.parts.map(e=>e.flash||0))*.12,dim=die?0:1;
 put('c_body',P,q,1,[all,.31,.5*dim,0],'c0');put('c_head',P,q,1,[all,.52,(.35+.65*pw[0])*dim,0],'c1');
 X.g[0].forEach((e,i)=>{const L=e.hp>0?qlook(norm(sub(f.p,e.p)),0):qmul(q,qaxis([1,0,0],.5));put('c_eye',e.p,L,1,[e.hp>0?1+(e.flash||0)*2:.5,.2,e.hp>0?pw[0]*(.8+1.4*(e.ch||0)):0,0],'ce'+i)});
 X.g[1].forEach((e,i)=>put('c_coil',e.p,q,1,[e.hp>0?1+(e.flash||0)*2:.45,.4,e.hp>0?pw[1]*(.75+.5*Math.random())+.08:0,0],'cc'+i));
 X.g[2].forEach((e,i)=>{const L=e.hp>0?qlook(norm(sub(f.p,e.p)),0):qmul(q,qaxis([1,0,0],-.9));put('c_gun',e.p,L,1,[e.hp>0?1+(e.flash||0)*2:.45,.6,e.hp>0?pw[2]*(.3+2*(e.ch||0)):0,0],'cg'+i);
  const a=at([(i?1:-1)*-27,-14,-30]),m=two(a,e.p,17*BS,17*BS,add(mul(o,.5),[0,.8,0]));for(const[A,B,k]of[[a,m,'c_arm1'],[m,e.p,'c_arm2']]){const d=sub(B,A);put(k,A,qlook(norm(d),0),[.62,.62,len(d)/30],[all,.3,0,0],'cx'+i+k)}});
 // 放電塔を支える腕
 X.g[1].forEach((e,i)=>{const a=at([(e.q[1]>0?-1:1)*33,15,-4]),b=add(e.p,qrot(q,[0,-14*BS,0])),d=sub(b,a);put('c_arm2',a,qlook(norm(d),0),[1,1,len(d)/30],[all,.7,0,0],'cy'+i)});
 // 登る手足。つかんでいる場所は boss.js の limbs が決め、ここは肩から爪までを関節2つで結ぶ。肘と膝は横へ大きく張り出す
 const lat=qrot(q,[1,0,0]);for(const L of X.L||[]){const{e,u,i}=L,hip=at([e*27,u>0?26:-25,-12]),d0=[X.o[0]-L.p[0],0,X.o[2]-L.p[2]],dir=norm(d0),wr=mad(L.p,dir,-5),el=two(hip,wr,LEG,LEG,add(mul(lat,e),add(mul(o,.40),[0,u*.10,0]))),am=dim*(.55+.45*Math.sin(time*2.2+i*1.57));
  for(const[A,B,k]of[[hip,el,'c_leg1'],[el,wr,'c_leg2']]){const d=sub(B,A);put(k,A,qlook(norm(d),0),[1.26,1.26,len(d)/30],[all,.3+i*.17,am,0],'cl'+i+k)}put('c_claw',L.p,qlook(dir,0),1.95,[all,.2+i*.2,0,0],'ck'+i);
  if(L.hit){L.hit=0;if(dt>0){const w=mad(L.p,dir,12);fx.sparks(w,26,mul(dir,-1),52,[1,.62,.3],44);fx.dust?.(w,4,[.16,.15,.14],12)}}if(X.slip>0&&dt>0&&Math.random()<.8)fx.sparks(mad(L.p,dir,12),7,[0,1,0],70,[1,.66,.34],50)}
 // 炉と戸
 const op=X.go=lerp(X.go||0,X.act==='core'||die?1:0,Math.min(1,dt*2.2)),cp=X.core.p,ch=X.m==='chg'?X.charge||0:0;put('c_core',cp,q,1+.05*Math.sin(time*7),[1+(X.core.flash||0)*1.2,.5,die?1.4*Math.random():op*(.8+1.6*ch),0],'co');for(let i=0;i<4;i++){const g=qmul(q,qaxis([0,0,1],i*1.5708)),h=add(cp,qrot(g,[op*8.4*BS,op*8.4*BS,(-6.4+op*3)*BS]));put('c_gate',h,qmul(g,qaxis(norm([-1,1,0]),op*1.15)),1,[all,.25+i*.2,0,0],'cd'+i)}}
// 鉄塔3本と変圧器の台。どの鉄塔がどの弱点へつながるかを、流れる電気で見せる
export function masts(f,X,cx,put){const{fx,time}=cx;for(let i=0;i<3;i++){const p=mastPos(f,i,4.6);put('c_mast',p,qaxis([0,1,0],.785+i),1,[1,.3,X?X.el[i]*.6:.5,0],'cm'+i);if(!X)continue;const e=X.mu[i];if(e){put('c_lift',e.p,qaxis([0,1,0],.785+i),1,[1,.2,0,0],'cq'+i)}
  const L=X.g[i].filter(q=>q.hp>0),k=X.el[i];if(!L.length||k<.05||X.act==='die')continue;const a=e?e.p:mastPos(f,i,X.y+40);for(const[j,q]of L.entries()){const b=q.p,D=len(sub(b,a)),Q=[];for(let n=0;n<=14;n++){const t=n/14,v=[lerp(a[0],b[0],t),lerp(a[1]+(e?14:0),b[1],t)-Math.sin(t*3.14)*D*.10,lerp(a[2],b[2],t)];Q.push(v)}fx.strip(Q,()=>.30,[.16,.30,.40],()=>1.1*k,21,.3);const u=(time*.55+i*.31+j*.17)%1;fx.strip(Q.slice(Math.floor(u*12),Math.floor(u*12)+3),t=>.2+.8*Math.sin(3.14*t),[.42,.86,1],t=>5*k*Math.sin(3.14*t),21,.3)}}}
