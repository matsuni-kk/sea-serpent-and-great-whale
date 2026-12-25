// 海上都市の割り付け。棟の位置は元の配置のまま、型と高さを1棟ずつ決める。当たりの箱もここで作る。
import{tower,backTower}from'./citytower.js';import{groundPlan,groundBoxes}from'./cityground.js';import{planLinks}from'./skyway.js';
// [型, 高さ, 変種]。並びで高さの波を作る: 低い棟を挟んで空を見せ、主役は 24297右 25462左 26413右
const L=[['fins',146],['setback',226],['low',44],['brick',86],['round',162],['resi',134],['chamfer',120],['low',52,1],['band',148],['taper',232],['stack',168],['brace',282],['lens',228],['notch',184],['brick',82,1],['resi',148,1],['constr',172],['fins',252,1],['low',58],['setback',204,1],['wave',172],['chamfer',196,1],['gate',392],['low',62,1],['round',262,1],['taper',214,1],['stack',236,1],['resi',166],['brick',104],['lens',178,1],['brace',258,1],['notch',212,1],['wave',188],['fins',240],['low',70]];
const R=[['resi',142,1],['fins',372],['brick',98,1],['notch',206],['low',56],['wave',138],['setback',198],['chamfer',146,1],['low',64,1],['twist',418],['stack',146],['taper',248,1],['brick',92],['low',48],['round',150,1],['lens',318],['resi',130],['constr',150],['brace',176,1],['band',172],['setback',162,1],['round',296],['fins',330,1],['low',60],['notch',170,1],['brace',194],['wave',224],['stack',214,1],['chamfer',160],['taper',250],['resi',232,1],['low',66,1],['brick',118,1],['spire',452],['fins',150]];
export function cityPlan(m,raw,at,place,yaw,boxes,links){
 const towers=[],side={[-1]:[],[1]:[]};let id=2;
 for(const q of raw){const sd=Math.sign(q.l),p=place(m,q.s,q.l),T={s:q.s,l:q.l,w:q.w,d:q.d,sd,x:p[0],z:p[2],yaw:yaw(m,q.s)+q.rot,rot:q.rot,k:q.k};
  T.id=id+(sd>0?1:0);id+=2; // 奇数=右側
  if(q.k===0){const D=(sd<0?L:R)[side[sd].length]||['low',60];T.type=D[0];T.h=D[1];T.v=D[2]||0;if(T.type==='band'){T.type='stack';T.v=1}T.front=true;T.n=side[sd].length+(sd>0?4:0);T.in=Math.abs(q.l)-q.w;T.out=Math.abs(q.l)+q.w;side[sd].push(T)}
  else{T.h=70+(q.h-90)*.62+(q.k===1?0:30)+((T.id*37)%50);T.v=(T.id>>1)*3+q.k}
  towers.push(T)}
 // 奥の列は大通り(横150〜176m)より外へ
 for(const T of towers)if(!T.front){let f=null,b=1e9;for(const q of side[T.sd])if(Math.abs(q.s-T.s)<b){b=Math.abs(q.s-T.s);f=q}f.dl??=0;const inn=Math.abs(T.l)-T.w;if(T.k===1)f.dl=Math.max(0,184-inn);T.l+=T.sd*f.dl;const p=place(m,T.s,T.l);T.x=p[0];T.z=p[2]}
 const plan={towers,side,links};
 for(const T of towers)T.front?tower(T,null,null,boxes):backTower(T,null,boxes);
 plan.sky=planLinks(m,links,place,yaw,side,boxes);
 // 塔の裏と大通りの間が広い区画には低い別棟を置く
 for(const sd of[-1,1])side[sd].forEach((q,i)=>{const w=(146-q.out-7)/2;if(w<9||i%3===1)return;const l=sd*(q.out+7+w),p=place(m,q.s,l),T={id:id+(sd>0?1:0),s:q.s,l,w,d:q.d*.92,sd,x:p[0],z:p[2],yaw:yaw(m,q.s),rot:0,k:0,front:true,type:i%2?'low':'brick',h:i%2?24:32,v:(i>>1)&1};id+=2;q.annex=true;towers.push(T)});
 const sg=(sd,i,t)=>{side[sd][i].sign=t};sg(1,3,['MERIDIAN',5,0]);sg(-1,17,['HELIOS',6,1]);sg(1,21,['NORD',7,0]);
 plan.ground=groundPlan(plan);groundBoxes(m,plan.ground,yaw,boxes);
 return plan}
