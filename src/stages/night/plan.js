// 夜の都市の見取り図。航路・街の棟・変電塔・砲台・横切る障害物の置き場所。遊び(world.js)と絵(look.js)が同じ表を読む
import{makeCourse,at}from'../track.js';import{tower}from'../../citytower.js';import{rng,lerp,smooth,clamp}from'../../math.js';import{K}from'../../fight.js';
// [長さm, 曲がり角度(右+), 終わりの高さ, 半幅w, 床までの余裕c, 壁の傾き, 区域]
export const SEG=[
 [1000,0,66,60,60,0,0],[896,38,58,60,55,0,0],[704,-10,52,58,50,0,0],[800,-43,36,56,34,0,0],     // 環状大通り
 [704,0,25,44,23,0,1],[896,34,24,44,22,0,1],[896,-30,26,44,24,0,1],[904,12,44,44,40,0,1],        // 高架下
 [800,-36,92,40,60,0,2],[800,40,84,40,60,0,2],[896,-44,74,40,60,0,2],[904,24,54,42,50,0,2],      // 看板の谷
 [704,0,30,60,28,0,3],[1096,-30,28,60,26,0,3],[1096,34,30,60,28,0,3],[904,0,48,60,44,0,3],       // 雨の大通り
 [800,30,60,80,56,0,4],[896,-26,56,80,52,0,4],[904,34,70,80,60,0,4],[600,0,150,80,90,0,4],       // 変電所
 [896,-20,216,60,60,0,5],[904,38,224,60,60,0,5],[800,-34,214,60,60,0,5],[600,0,170,60,60,0,5],   // 屋上
 [800,18,92,64,70,0,6],[800,0,62,64,55,0,6]];                                                    // 塔の根元
// lines[2] は毎コマ変わる値(停電の輪・雨・稲光)を絵へ渡す8点。描画側が x,y,z を8か所読む(renderer.js の F.cave)
export const course=()=>{const C=makeCourse(SEG,72);C.lines[1]=C.main;C.lines[2]={N:801,x:new Float32Array(801),y:new Float32Array(801),z:new Float32Array(801)};return C};
const B=[0];for(const s of SEG)B.push(B.at(-1)+s[0]);
export const Z={a:0,b:B[4],c:B[8],d:B[12],e:B[16],f:B[20],g:B[24],end:B.at(-1)};
export const COOL=[[14700,1],[14990,1],[15840,-1],[16160,-1]],COOLH=128; // 変電所の冷却塔 [道のり, 左右]
// 始まりの左側は海。ここまで壁がなく、対岸の夜景と吊り橋が見える
export const BAY=1320,BRIDGE=1128,DECK=106,WHEEL=[1412,-318];
export const LOW0=20540; // ここから先は低い町。塔と機械が正面に抜けて見える
export const AREAS=[['環状大通り',0],['高架下',Z.b],['看板の谷',Z.c],['雨の大通り',Z.d],['変電所',Z.e],['屋上',Z.f],['塔の根元',Z.g],['摩天楼',Z.end-130]];
export const coolAt=s=>{const z=zoneOf(clamp(s,0,Z.end-1));return z===2||z===3||z===4}; // 街灯が白青い区域
export const zoneOf=s=>s<Z.b?0:s<Z.c?1:s<Z.d?2:s<Z.e?3:s<Z.f?4:s<Z.g?5:6;
// 終点の先も まっすぐ延ばした位置(飛行線の高さは y に入る)
export function pos(C,s,l=0,y=null){const m=C.main,a=at(m,clamp(s,0,C.L-1)),d=s<0?s:Math.max(0,s-(C.L-1));return[a.x+a.hx*d-a.hz*l,y??a.y,a.z+a.hz*d+a.hx*l]}
export const yawAt=(C,s)=>{const a=at(C.main,clamp(s,0,C.L-1));return Math.atan2(-a.hz,a.hx)};
// 円の戦いの中心(fight.js と同じ式)
export const arena=C=>{const e=at(C.main,C.L-1);return[e.x+e.hx*K.AD-e.hz*K.LX,0,e.z+e.hz*K.AD+e.hx*K.LX]};
// ---- 変電塔。[道のり, 左右, 上下(飛行線から)]。壊すと、そこを中心に街区の灯りが順に消える
export const SUBS=[[1960,-46,4,1],[2900,43,-4],[4440,-31,3],[5860,31,4],[7660,-25,-2],[9160,25,5],[10880,45,2],[11980,-45,4],[13080,45,3],[14760,-44,0],[15860,46,4],[16880,-44,6],[17960,42,-4],[19240,-42,-3],[20940,44,2]].map(([s,l,v,auto],id)=>({id,s,l,v,auto}));
// 停電: 灯りが消える波の速さ m/s・消えている秒・届く半径m
export const BO={V:340,T:7,R:900};
// 点pの灯りが消えているか。b={p,t,R}
export const outAt=(b,p,pad=0)=>{const d=Math.hypot(p[0]-b.p[0],p[2]-b.p[2])+pad;return d<Math.min(b.R??BO.R,b.t*BO.V)&&d>(b.t-(b.T??BO.T))*BO.V};
// ---- 砲台。同じ組の3門が、左・右・上(または下)から交わる弾を撃つ [組の道のり, [[左右,上下],…]]
export const GUNS=[[1500,[[-44,8]]],[2060,[[44,10],[-44,16]]],
 [3080,[[-42,12],[42,-8]]],[3300,[[42,14]]],
 [4600,[[-30,8],[30,2]]],[4860,[[30,12],[-30,-4]]],[6030,[[30,10],[-30,2]]],[6290,[[-30,12],[30,-4]]],
 [7830,[[-25,12],[25,-6],[25,20]]],[8090,[[25,8],[-25,-10]]],[9330,[[-25,10],[25,-4],[-25,-14]]],[9600,[[25,14],[-25,2]]],
 [11040,[[-46,10],[46,6],[0,31]]],[11290,[[46,14],[-46,0],[14,31]]],
 [12140,[[46,10],[-46,6],[0,31]]],[12390,[[-46,14],[46,0],[-14,31]]],
 [13240,[[-46,10],[46,6]]],[13480,[[46,14],[-46,0]]],
 [14930,[[46,8],[-46,2]]],[16030,[[-46,8],[46,0]]],[17030,[[46,4],[-46,10]]],
 [18110,[[-44,-6],[44,0],[-20,-24]]],[18380,[[44,-6],[-44,4],[20,-24]]],[19400,[[-44,-4],[44,2],[18,-24]]],[19660,[[44,-8],[-44,0],[-18,-24]]],
 [21090,[[-46,8],[46,2],[0,31]]],[21330,[[46,10],[-46,0]]]];
// 探照灯 [道のり, 左右, 上下, 首振りの速さ, 位相]
export const LAMPS=[[12900,-50,-14,.7,1],[17560,-46,-34,.62,0],[17900,40,-36,.55,2.1],[18560,-34,-36,.7,4],[18820,48,-32,.6,1.2],[19150,-40,-36,.58,3],[19820,36,-36,.66,.6],[20060,-46,-30,.6,5]];
// ---- 横切る障害物。飛行線からの箱 k=形 [l0,l1] [v0,v1]。停電中は直前まで見えない
const hz=(s,k,l0,l1,v0,v1)=>({s,k,l0,l1,v0,v1});
export const HZ=[
 hz(2480,'ramp',-60,60,13,19),
 hz(3720,'gantry',-44,44,-13,-8),hz(4180,'pier',5,11,-40,40),hz(4700,'gantry',-44,44,8,13),hz(4960,'pier',-9,-3,-40,40),hz(5230,'gantry',-44,44,-12,-6),hz(5640,'pier',-3,3,-40,40),hz(6120,'gantry',-44,44,5,10),
 hz(7180,'pipe',-40,40,10,15),hz(7960,'pipe',-40,40,-10,-5),hz(8380,'pipe',-40,40,12,17),hz(8780,'pipe',-40,40,-2,3),hz(9480,'pipe',-40,40,9,14),
 hz(10560,'gantry',-60,60,10,16),hz(11800,'gantry',-60,60,-12,-7),hz(12880,'gantry',-60,60,8,14),
 hz(14420,'cable',-70,70,6,8),hz(14900,'cable',-70,70,-6,-4),hz(15120,'cable',-70,70,12,14),hz(15480,'cable',-70,70,2,4),hz(16010,'cable',-70,70,-8,-6),hz(16230,'cable',-70,70,9,11),hz(16620,'cable',-70,70,0,2),
 hz(17740,'jib',-60,10,4,9),hz(18200,'pier',-14,-9,-70,40),hz(18700,'jib',0,60,-9,-4),hz(19480,'pier',10,15,-70,40),hz(19940,'jib',-60,14,6,11),
 hz(20960,'jib',-62,14,9,14)];
// ---- 街の棟。型ごとに1回だけ形を作り、向きと乱数を変えて並べる [型, 高さ, 色違い, 半幅z, 半奥行x]
export const PROTO=[['low',44,0,24,25],['low',60,1,22,27],['brick',82,0,20,22],['brick',106,1,22,20],['resi',112,0,19,24],['resi',142,1,20,22],['stack',134,0,23,23],['stack',176,1,24,22],['notch',152,0,21,24],['notch',196,1,22,22],['chamfer',126,0,21,21],['chamfer',204,1,23,23],['setback',166,0,25,25],['setback',232,1,26,26],['round',148,0,21,21],['round',226,1,23,23],['taper',182,0,24,23],['taper',252,1,25,24],['brace',192,0,22,22],['brace',286,1,24,24],['lens',178,0,20,26],['wave',136,0,20,25],['fins',150,0,21,23],['fins',262,1,23,23],['constr',158,0,22,22],['twist',344,0,25,25],['lens',238,1,20,27],['spire',430,0,28,28],['gate',340,0,25,30],['resi',86,1,18,24]].map(([type,h,v,w,d],i)=>({i,type,h,v,w,d,id:101+i*2,sd:1,x:0,z:0,yaw:0,n:i}));
// 屋上の塔や避雷針まで入れた、型ごとの本当の高さ
const TOP=[];export const topOf=k=>{if(TOP[k])return TOP[k];const b=[];tower(PROTO[k],null,null,b);return TOP[k]=b.reduce((m,q)=>Math.max(m,q.y+q.hv),0)};
// 区域ごとに使う型。並びが高さの波になる。前の列 / 奥の列
const G=[[[12,3,22,6,0,18,7,5,2,18,10,29],[13,11,9,17,15,23,8,19]],[[2,29,1,3,4,0,21,2,10,29],[8,12,6,18,14,22,9,16]],[[9,13,18,11,17,7,15,20,26,16,19,12],[23,17,13,19,25,15]],[[16,8,20,12,6,22,18,24,14,9,3,11],[17,13,23,15,19,11]],[[0,1,2,0,29,1],[4,10,3,6,2,21,14]],[[8,12,22,14,10,6,20,16,18],[13,11,17,9,7,15]],[[11,13,18,16,9,17,15,20],[19,23,17,13,26]]];
const LOWT=[[0,1,2,29,0,1,3],[1,2,29,3,0,4]]; // 塔の足もとの低い町
// 大通りの壁までの幅(飛行線から)
export const front=(C,s)=>{const F=[58,43,37,60,118,-1,62],z=zoneOf(clamp(s,0,Z.end-1)),k=smooth(0,260,s-[0,Z.b,Z.c,Z.d,Z.e,Z.f,Z.g][z]),a=F[Math.max(0,z-1)],b=F[z];return z===5?-1:a<0?b:lerp(a,b,z?k:1)};
export function city(C){const r=rng(4021),out=[],CG=70,grid=new Map(),m=C.main,AC=arena(C),pts=[];for(let s=-600;s<Z.end+700;s+=24)pts.push([s,...pos(C,s)]);
 const key=(x,z)=>(Math.floor(x/CG)+5000)*20000+Math.floor(z/CG)+5000,ax=T=>{const c=Math.cos(T.yaw),d=Math.sin(T.yaw);return[c,-d,d,c]};
 const hit=(A,B)=>{const p=ax(A),q=ax(B),dx=B.x-A.x,dz=B.z-A.z;for(const[u,v]of[[p[0],p[1]],[p[2],p[3]],[q[0],q[1]],[q[2],q[3]]]){const e=(T,a)=>T.d*Math.abs(a[0]*u+a[1]*v)+T.w*Math.abs(a[2]*u+a[3]*v);if(Math.abs(dx*u+dz*v)>e(A,p)+e(B,q)+3)return false}return true};
 const add=(k,s,l,yaw,row,ex=0)=>{const P=PROTO[k],p=pos(C,s,l),T={k,x:p[0],z:p[2],yaw,w:P.w,d:P.d,h:P.h,s,l,row,seed:r(),ex};if(Math.hypot(T.x-AC[0],T.z-AC[2])<372+Math.max(P.w,P.d))return null;
  // 飛ぶ道へはみ出さない(曲がりの内側)。屋上の区域だけは、低い棟なら真下に置ける
  const R=Math.hypot(P.w,P.d);const i0=Math.max(0,Math.floor((s+600)/24)-46);for(let i=i0,q;i<Math.min(pts.length,i0+92);i++){q=pts[i];const e=Math.hypot(q[1]-T.x,q[3]-T.z);if(e<R+130){const f=front(C,q[0]),need=f<0?(topOf(k)>q[2]-27?62:-99):f;if(e<need+Math.min(P.w,P.d)*.98-1)return null}}
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const o of grid.get(key(T.x+i*CG,T.z+j*CG))||[])if(hit(T,o))return null;const g=key(T.x,T.z);grid.get(g)?.push(T)??grid.set(g,[T]);out.push(T);return T};
 const pick=(L,st)=>{let k;do k=L[Math.floor(r()*L.length)];while(k===st.k);return st.k=k};
 // 変電所の冷却塔の場所を空けておく
 for(const[s,e]of COOL){const p=pos(C,s,e*(front(C,s)+52)),T={x:p[0],z:p[2],yaw:0,w:46,d:46},g=key(T.x,T.z);grid.get(g)?.push(T)??grid.set(g,[T])}
 // 吊り橋の取り付け道路と、観覧車の広場も空けておく
 {const keep=(s,l,w,d)=>{const p=pos(C,s,l),T={x:p[0],z:p[2],yaw:yawAt(C,s),w,d},g=key(T.x,T.z);grid.get(g)?.push(T)??grid.set(g,[T])};for(let k=0;k<7;k++)keep(BRIDGE,88+k*56,30,17);for(const l of[-60,0,60])keep(WHEEL[0]-10,WHEEL[1]+l,32,44)}
 // 屋上の区域: 飛ぶ道の真下にも棟を敷く
 for(const l0 of[0,-58,58])for(let s=Z.f-380,st={};s<Z.g+240;){const k=pick([12,7,9,8,18,16,20,6,5],st),P=PROTO[k];add(k,s+P.d,l0+(r()-.5)*8,yawAt(C,s+P.d)+(r()<.5?Math.PI:0),0);s+=P.d*2+(r()<.3?22:7)}
 for(let row=0;row<12;row++)for(const sd of[-1,1]){if(row>8&&sd>0)continue;let s=-520,n=0;const st={};while(s<(row>8?2000:Z.end+1900)){const z=zoneOf(clamp(s,0,Z.end-1)),L=s>LOW0&&s<Z.end+40&&row<5?LOWT[row&1]:G[z][row?1:0],far=row>2;let k=pick(row===1&&r()<.35?G[z][0]:L,st);
   // 主役の高い塔は決まった所にだけ立てる
   if((row===1||row===2||row>8)&&r()<(row>8?.12:.05)&&!(s>Z.g-700&&s<Z.end+900))k=[25,27,28][Math.floor(r()*3)];const P=PROTO[k],f=front(C,s+P.d),base=f<0?(P.h>150?64:88):f,off=[0,54+6,122,196,280,374,480,600,700,800,910,1040][row],l=sd*(base+off+P.w+(row?r()*14:r()*3)),kk=at(m,clamp(s,0,C.L-1)).k||0,sq=Math.max(.35,1-kk*l*-1*-1);
   if(sd>0||row>6||s>BAY+16)add(k,s+P.d/sq,l,yawAt(C,s+P.d)+(sd<0?Math.PI:0)+(far?(r()-.5)*.5:0),row);n++;const gap=row===0?(n%4===3?28:5+r()*4):far?26+r()*50:12+r()*16;s+=(P.d*2+gap)/sq}}
 // 円の戦いの外側をぐるりと囲む
 for(let ring=0;ring<4;ring++){const R=[404,472,560,680][ring],N=Math.floor(R*6.283/[62,66,82,104][ring]),st={};for(let i=0;i<N;i++){const a=(i+ring*.5)/N*6.283,k=pick([[3,4,2,29,5,3,6],[6,12,5,16,8,4,14],[12,16,10,8,18,14,20],[13,17,11,9,15,18,20]][ring],st),P=PROTO[k],x=AC[0]+Math.cos(a)*(R+P.w-20),z=AC[2]+Math.sin(a)*(R+P.w-20),e=at(m,C.L-1),dx=x-e.x,dz=z-e.z,s=C.L-1+dx*e.hx+dz*e.hz,l=-dx*e.hz+dz*e.hx;if(s<Z.end+60&&Math.abs(l)<96)continue;add(k,s,l,Math.atan2(Math.cos(a),Math.sin(a)),ring,1)}}
 return out}
// ---- 高架の柱(門の形)。レールの桁は中央が空いていて、列車の灯りが下へ落ちる
export const VIA={s0:Z.b-160,s1:Z.c-330,step:48,leg:33,y:47};
export const viaAt=(C,s)=>smooth(VIA.s0-10,VIA.s0+10,s)*(1-smooth(VIA.s1-10,VIA.s1+10,s));
// 高架の坂道: 右の壁ぎわを登り、頭上を横切って、左の壁ぎわを降りる。[道のり, 左右, 高さ]
export const RAMP={s0:1600,s1:3290,l:52,w:5.2,R:22};
export function rampPts(C){const x=2480,Y=pos(C,x)[1]+17,{s0,s1,l,R}=RAMP,o=[],up=(s)=>lerp(5.2,Y,smooth(s0,2446,s)),dn=s=>lerp(Y,5.2,smooth(2514,s1,s));for(let s=s0;s<x-R-2;s+=12)o.push([s,l,up(s)]);for(let k=0;k<=5;k++){const a=k*.31416;o.push([x-R+R*Math.sin(a),l-R*(1-Math.cos(a)),Y])}for(const q of[18,6,-6,-18])o.push([x,q,Y]);for(let k=0;k<=5;k++){const a=k*.31416;o.push([x+R-R*Math.cos(a),-(l-R)-R*Math.sin(a),Y])}for(let s=x+R+12;s<=s1;s+=12)o.push([s,-l,dn(s)]);
 return o.map(([s,q,y])=>({s,l:q,p:pos(C,s,q,y)}))}
export const rampSide=(s,l)=>l>0?s>RAMP.s0-30&&s<2500:s>2460&&s<RAMP.s1+30; // その道のりの壁ぎわに坂道があるか
// 空中の渡り廊下 [道のり, 床の高さ(飛行線から)]
export const LINKS=[[7010,34],[7340,-34],[7560,40],[8020,38],[8240,-32],[8560,36],[8930,-36],[9060,42],[9400,40],[9720,-34],[9860,36],[13720,40]];
export function layout(C,towers){const boxes=[],bx=(s,l,y,hl,hu,hv,yaw=0)=>{const p=pos(C,s,l,y);boxes.push({x:p[0],y,z:p[2],hu,hv,hl,yaw:yawAt(C,s)+yaw,mat:-1,hide:true})};
 for(const T of towers)if(T.near??(T.near=T.row<=1&&!T.ex&&Math.abs(T.l)<front(C,T.s)+90)){const P=PROTO[T.k];tower({...P,x:T.x,z:T.z,yaw:T.yaw},null,null,boxes)}
 for(let s=VIA.s0;s<=VIA.s1;s+=VIA.step){for(const e of[-1,1])bx(s,e*VIA.leg,VIA.y/2,1.7,1.7,VIA.y/2);bx(s,0,VIA.y+.6,VIA.leg+2,1.6,1.8)}
 for(let s=VIA.s0;s<VIA.s1;s+=24)for(const e of[-1,1])bx(s+12,e*19,VIA.y+3,12,12.4,1.4);
 for(const[s,v]of LINKS){const a=pos(C,s);bx(s,0,a[1]+v,60,5,5)}
 // 飛ぶ道に届かない箱は持たない(幅の計算が軽くなる)
 const F=[];for(let s=-40;s<Z.end;s+=16)F.push(pos(C,s));const q=boxes.filter(b=>{const R=Math.hypot(b.hu,b.hl)+52,i=Math.max(0,Math.round((b.x-F[0][0])/16)-60);for(let k=i;k<Math.min(F.length,i+190);k++){const p=F[k];if(Math.abs(p[1]-b.y)<b.hv+46&&(p[0]-b.x)**2+(p[2]-b.z)**2<R*R)return true}return false});
 return{gates:[],obs:[],boxes:q,turb:[],girders:[],masts:[]}}
