// 大きさの比べ物になる置き物: 係留の輪・岩に建つ採掘基地・逃げていく採掘船団・航路の灯
import{course,rocks,hab,SHAPES,qbasis,SUN,BOSS,WR}from'./plan.js';import{at,place}from'../track.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,rng,qrot,qmul,qaxis,qlook}from'../../math.js';
const Z=[0,0,0];
// 岩の表面の点。向きn(世界)へ飛び出した所
const surf=(r,n)=>{const q=[-r.q[0],-r.q[1],-r.q[2],r.q[3]],d=norm(qrot(q,n));return add(r.p,mul(qrot(r.q,SHAPES[r.k].at(d)),r.s))};
export function scene(){const C=course(),m=C.main,r=rng(505),L=[],pods=[];const put=(k,p,q,s,far)=>L.push({k,p,q,s,far:far||4200,id:'st'+L.length});
 // 係留の輪。航路がまん中を抜ける(内側の半径138m以上。航路の幅より外)
 for(const[s,skip,sc]of[[1500,[4,10],1],[1880,[2,3,8],1],[4560,[1,2,5,6,7,11],1.06]]){const h=at(m,s),c=place(m,s,0,4),f=[h.hx,0,h.hz],q0=qlook(f,0);for(let i=0;i<14;i++){if(skip.includes(i))continue;put('s_ring',c,qmul(q0,qaxis([0,0,1],i/14*6.28318+.1)),sc,5200)}}
 // 折れて傾いた輪の残り。航路をまたぐ半分だけが残る
 {const s=11720,h=at(m,s),c=place(m,s,-20,-30),q0=qmul(qlook([h.hx,0,h.hz],.35),qaxis([1,0,0],.42));for(let i=0;i<14;i++)if([0,1,2,3,4,5,6,12,13].includes(i))put('s_ring',i>5&&i<12?add(c,[0,-30,0]):c,qmul(q0,qaxis([0,0,1],i/14*6.28318-.3)),1.42,5200)}
 // 荷揚げの大橋: 航路の真上をまたぐ。下をくぐる
 for(const[s,l,v,ya,ro,sc]of[[2620,20,96,.24,.05,1]]){const h=at(m,s);put('s_gantry',place(m,s,l,v),qmul(qlook([h.hx,0,h.hz],ro),qaxis([0,1,0],ya)),sc,6500)}
 // 回る街: 航路が真ん中を抜ける。24区画のうち2つは壊れ、4つに荷揚げ場がある
 const HAB={...hab(C),k:[1,0,0,0,0,0,1,0,0,2,2,0,1,0,0,0,0,0,1,0,0,0,0,0]};
 // 採掘基地: 航路に近い大きな岩の、上と手前を向いた面に建てる
 const near=rocks(C).filter(o=>!o.id&&!o.shield&&o.R>62).map(o=>{let b=1e9,S=0;for(let s=0;s<Math.min(m.L,16000);s+=40){const p=place(m,s),d=dist(p,o.p);if(d<b){b=d;S=s}}return{o,b,S}}).filter(q=>q.S>150&&q.S<15600&&q.b<900).sort((a,b)=>a.b/a.o.R-b.b/b.o.R);
 const used=[];for(const{o,b,S}of near){if(used.length>=15)break;if(used.some(u=>Math.abs(u-S)<430))continue;const a=at(m,S),P=place(m,S),to=norm(sub(P,o.p)),n=norm(add(add(mul(to,.42),[0,.78,0]),mul([a.hx,0,a.hz],-.62))),p0=surf(o,n),sc=Math.min(1.05,o.R/108);let x=norm(cross(n,[a.hx,0,a.hz]));const z=cross(x,n),p=mad(p0,n,-4*sc),tip=mad(p,n,74*sc);
  // やぐらの先が航路に入らない岩だけ使う
  let ok=1;for(let s=S-200;s<S+200;s+=20){const q=place(m,s),h=at(m,s),d=sub(tip,q),l=-d[0]*h.hz+d[2]*h.hx,al=d[0]*h.hx+d[2]*h.hz;if(Math.abs(al)<30&&Math.abs(l)<104&&Math.abs(d[1])<70)ok=0}if(!ok)continue;used.push(S);const q=qbasis(x,n,z);put('s_base',p,q,sc,3600);for(let i=0;i<5;i++)pods.push({c:mad(p,n,(20+40*r())*sc),u:x,v:norm(add(z,mul(n,.4))),R:(60+110*r())*sc,w:(.10+.16*r())*(r()<.5?-1:1),a:r()*6.28})}
 // 航路の灯
 for(let i=0,s=140;s<15500;s+=230,i++){const sd=i%2?1:-1,h=at(m,s);put('s_buoy',place(m,s,sd*104,-26+(i%3)*9),qlook([h.hx,0,h.hz],0),1.15,900)}
 // 船団: [始まりの道のり, 横, 上, 速さ, 大きさ]
 const TUG=[[1050,-235,58,34,1],[1330,-300,20,34,.9],[820,-330,96,34,.8],[3450,285,70,30,1.1],[3800,330,30,30,.9],[7300,-300,80,30,1],[7650,-260,40,30,.9],[12900,310,96,30,1.1]];
 return{L,pods,TUG,HAB,m,place}}
