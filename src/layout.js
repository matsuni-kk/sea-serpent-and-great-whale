// 人工物の配置。描画と当たり判定が同じ一覧を読む。
import{at,place,START}from'./course.js';import{rng,lerp}from'./math.js';import{cityPlan}from'./cityplan.js';import{planBridges}from'./bridges.js';import{seaPlan}from'./sea.js';
export const PM={rock:0,rock2:1,ice:2,panel:3,mine:4,blade:5,beam:6};
export const TUN={hw:41,hh:27,r:19,cy:3};
// 坑口とゴールの塔の当たり(見た目は tunnel.js / props.js)。[坑口から外への距離,上,右, 半分の大きさ]
const PORTAL=[...[-1,1].flatMap(e=>[[10,-10,e*49.5,5.3,54,2.6],[9,-49,e*30,10,17,3.4]]),[11.5,37,0,7,3.2,54],[8.5,46.5,0,4,6.4,56],[14,-27.6,0,16,3.4,42]];
// 遮断壁を閉じた側の岩へ支える腕(見た目は tunnel.js の wallFrames)。[s, 左右, 板の端, 高さ, 岩面までの距離]
export const BRACE=[[4780,-1,72.1,-44,74.6],[4780,-1,72.1,-7,85.6],[4780,-1,72.1,29,92.1],[5980,1,74.3,-46,85.8],[5980,1,74.3,-3,97.8],[5980,1,74.3,39,101.8],[7200,-1,66.1,3,74.1],[7200,-1,66.1,27,77.6],[7200,-1,66.1,52,89.6],[7200,1,68.1,3,74.6],[7200,1,68.1,27,83.6],[7200,1,68.1,52,89.6],[8250,-1,66.1,-46,64.6],[8250,-1,66.1,3,71.6],[8250,-1,66.1,52,87.1],[8250,1,68.1,-46,61.6],[8250,1,68.1,3,71.6],[8250,1,68.1,52,89.6],[10300,-1,64.1,-46,78.1],[10300,-1,64.1,3,81.1],[10300,-1,64.1,52,90.1],[17500,1,99.1,-44,117.6],[21800,-1,44.1,-40,58.1],[21800,-1,44.1,9,60.1],[21800,-1,44.1,58,79.6],[21800,1,41.3,-40,56.3],[21800,1,41.3,9,62.8]];
export function makeLayout(course){
 const m=course.main,B=course.bounds,r=rng(4242),gates=[],obs=[],boxes=[],turb=[],T0=B[14]+6,T1=B[18]-6;
 const yaw=(l,s)=>{const p=at(l,s);return Math.atan2(-p.hz,p.hx)};
 const G=[700,1240,1980,2560,3440,4380,5050,5900,6600,8420,9120,9900,10700,11300,12100,12950,13850,14500,15400,16300,17150,18300,20620,21150,22000,22800,23700,24350,25000,25650];
 for(const s of G)gates.push({s,r:s>T0&&s<T1?24:34,p:place(m,s),f:at(m,s),yaw:yaw(m,s)});
 const fin=course.finish;gates.push({s:fin,r:60,p:place(m,fin),f:at(m,fin),yaw:yaw(m,fin),finish:true});
 // --- 壊せる障害物。部品の集まりで、撃った場所だけ穴が開く ---
 const piece=(o,l,u,v,w,mesh,sc,rad,q)=>{o.pc.push({l,v,w,mesh,sc,rad,q:q||[0,0,0,1],a:1,x:0,y:0,z:0,tint:.8+r()*.4})};
 const ob=(line,s,kind,extra={})=>{const L=course.lines[line],p=at(L,s),o={line,ls:s,s:line?L.s0+(L.s1-L.s0)*s/L.L:s,kind,pc:[],x:p.x,y:p.y,z:p.z,hx:p.hx,hz:p.hz,yaw:yaw(L,s),spin:0,ang:0,alive:0,...extra};obs.push(o);return o};
 const bake=o=>{o.alive=o.pc.length;o.n=o.alive;o.R=0;for(const q of o.pc){setPiece(o,q);o.R=Math.max(o.R,Math.hypot(q.l,q.v)+q.rad)}};
 const rnd=()=>{const a=[r()-.5,r()-.5,r()-.5,r()-.5],l=Math.hypot(...a)||1;return a.map(v=>v/l)};
 const rubble=(line,s,w,h0,h1,ice)=>{const o=ob(line,s,ice?'ice':'rubble');for(let l=-w;l<=w;l+=10.5)for(let v=h0;v<=h1;v+=10){const k=7.4+r()*2.6;piece(o,l+(r()-.5)*4,0,v+(r()-.5)*4,(r()-.5)*7,ice?PM.ice:(r()<.5?PM.rock:PM.rock2),k,k*.86,rnd())}bake(o)};
 // パネル壁: mask(l,v)が真の場所だけ塞ぐ
 const wall=(line,s,w,h0,h1,mask,kind='wall')=>{const o=ob(line,s,kind);for(let l=-w+6;l<w;l+=12.2)for(let v=h0+6;v<h1;v+=12.2)if(mask(l,v))piece(o,l,0,v,0,PM.panel,6,6.4);bake(o)};
 const mines=(line,s,n,w,h,d)=>{const o=ob(line,s,'mine');for(let i=0;i<n;i++)piece(o,(r()*2-1)*w,0,(r()*2-1)*h,(r()*2-1)*d,PM.mine,3.4,4.2,rnd());bake(o)};
 const fan=(s,blades,spin,R0=40)=>{const o=ob(0,s,'fan',{spin});for(let b=0;b<blades;b++){const a=b/blades*6.2832;for(let k=0;k<4;k++){const d=8+k*8.6;const q=[0,0,Math.sin(a/2),Math.cos(a/2)];const c=Math.cos(a),n=Math.sin(a);piece(o,c*d,0,n*d,0,PM.blade,4.6,5.2,[q[2],0,0,q[3]])}}bake(o)};
 mines(0,1020,9,60,22,60);mines(0,2200,10,56,24,70);
 wall(0,4780,72,-50,62,(l,v)=>l<14&&v<40);mines(0,5400,8,34,24,40);wall(0,5980,72,-52,64,(l,v)=>l>-18&&v<44);
 rubble(1,330,34,-44,40);rubble(1,820,30,-44,38);rubble(1,1190,30,-44,38);
 wall(0,7200,66,-52,60,(l,v)=>v>2);wall(0,8250,66,-52,62,(l,v)=>Math.abs(l)>14);mines(0,9330,10,40,24,60);wall(0,10300,64,-52,62,(l,v)=>l<8);
 wall(0,11080,40,-23,29,(l,v)=>Math.abs(l)>9,'door');fan(11560,3,1.3);wall(0,11980,40,-23,29,(l,v)=>v>-6,'door');fan(12380,4,-1.1);wall(0,12780,40,-23,29,()=>true,'door');fan(13060,3,2.0);fan(13180,3,-2.0);wall(0,13620,40,-23,29,(l,v)=>l>-14,'door');
 mines(0,14900,12,70,30,70);wall(0,15700,110,-56,60,(l,v)=>Math.abs(l)<44&&v<34);mines(0,16600,12,60,26,60);wall(0,17500,96,-50,56,(l,v)=>l>-20);
 rubble(2,360,28,-26,28,true);rubble(2,860,28,-26,28,true);rubble(2,1320,28,-26,28,true);
 mines(0,20300,9,60,26,60);rubble(0,21250,40,-46,4);wall(0,21800,44,-46,60,(l,v)=>Math.abs(l)>9);rubble(0,22600,44,-46,30);
 wall(0,24100,80,-40,60,(l,v)=>l<20);wall(0,24700,80,-40,60,(l,v)=>l>-20);mines(0,25250,14,48,28,120);wall(0,25900,90,-40,70,(l,v)=>Math.abs(l)>11&&true);
 // --- 固定の建造物(壊せない) ---
 const box=(s,l,v,hu,hv,hl,mat,rot=0)=>{const p=place(m,s,l,v);boxes.push({x:p[0],y:p[1],z:p[2],yaw:yaw(m,s)+rot,hu,hv,hl,mat})};
 // mat 0=コンクリ 1=白塗装鋼 2=暗い鋼 3=ガラス高層 4=発光帯 5=桟橋
 // 橋8本の形と当たりは bridges.js
 const bridges=planBridges(m,place,yaw,boxes);
 for(const[s,l]of[[14260,96],[14480,-104],[14760,100],[15120,-100],[15420,92],[16000,-96],[16420,88],[16760,-90],[19150,70],[20180,-84]]){const p=place(m,s,l);turb.push({x:p[0],y:p[1]+24,z:p[2],yaw:yaw(m,s)+.4,ph:r()*6,base:p[1]-90})}
 // 海上都市。位置だけここで決め、型・高さ・当たりの箱は cityplan.js
 const raw=[];for(let s=23480;s<26560;s+=74+r()*26)for(const sd of[-1,1]){let l=66+r()*22;for(let k=0;k<4;k++){const w=17+r()*15,d=17+r()*17;if(r()<.88||k===0){const h=(k===0?90:120)+r()*r()*330+(s>25000?50:0),ts=s+(r()-.5)*20;r();raw.push({s:ts,l:sd*(l+w),w,d,h,k,rot:(r()<.25?.4:0)*(r()-.5)})}l+=w*2+20+r()*34}}
 const city=cityPlan(m,raw,at,place,yaw,boxes,[[24480,46],[25380,-34],[25500,52],[26080,48]]);
 for(const[s,e,w,v,r]of BRACE)if(r-w>1.5){box(s+2.6,e*(w+r+3)/2,v,1.4,1.4,(r+3-w)/2,-1);boxes[boxes.length-1].nodraw=true}
 // 板の上端を受ける桁と、岩側の縁の柱(通り道の側には置かない。上を飛び越せる低い壁には桁を付けない)
 const girders=[];for(const o of obs)if(o.kind==='wall'){const tp=new Map();for(const q of o.pc){const k=Math.round(q.l*10)/10;tp.set(k,Math.max(tp.get(k)??-1e9,q.v))}const ls=[...tp.keys()].sort((a,b)=>a-b);let i=0;while(i<ls.length){let j=i;while(j+1<ls.length&&ls[j+1]-ls[j]<13&&Math.abs(tp.get(ls[j+1])-tp.get(ls[i]))<1)j++;const g={s:o.s,l0:ls[i]-6.1,l1:ls[j]+6.1,v:tp.get(ls[i])+6.85};if(g.v>52){girders.push(g);box(o.s,(g.l0+g.l1)/2,g.v,.9,.7,(g.l1-g.l0)/2,-1);boxes[boxes.length-1].nodraw=true}i=j+1}
  for(const e of[-1,1]){const B=BRACE.find(b=>b[0]===o.s&&b[1]===e&&b[4]-b[2]>1.5);if(!B)continue;const v=o.pc.map(q=>q.v),a=Math.min(...v)-6.1,b=Math.max(...v)+(Math.max(...v)>45?7.5:6.1);box(o.s,e*(B[2]+.65),(a+b)/2,.9,(b-a)/2,.55,-1);boxes[boxes.length-1].nodraw=true}}
 // 都市の遮断壁を外側で吊る柱
 const masts=[];for(const s of[24100,24700,25900]){const o=obs.find(q=>q.s===s),W=Math.max(...o.pc.map(q=>Math.abs(q.l))),top=Math.max(...o.pc.map(q=>q.v))+23,y=-at(m,s).y;
  const hit=(l,v,r)=>{const p=place(m,s,l,v);return boxes.some(b=>{if(b.ghost||Math.abs(p[1]-b.y)>b.hv+r)return false;const x=p[0]-b.x,z=p[2]-b.z,c=Math.cos(b.yaw),n=Math.sin(b.yaw);return Math.abs(x*c-z*n)<b.hu+r&&Math.abs(x*n+z*c)<b.hl+r})};
  for(const e of[-1,1]){let l=W+(s===24100&&e<0?7.8:9.5),ok=false;for(;l<W+26;l+=.5){ok=true;for(let v=y+16;v<=top+4;v+=6)if(hit(e*l,v,2.4)){ok=false;break}if(ok)break}
   if(!ok){l=W*.4;while(l<W+60&&!hit(e*l,top,.1))l+=.25}masts.push({s,e,l,ok});if(ok){box(s,e*l,(y+80)/2,1.6,(80-y)/2,1.6,-1);boxes[boxes.length-1].nodraw=true}}}
 for(const[s0,o]of[[T0,-1],[T1,1]])for(const[x,v,l,hu,hv,hl]of PORTAL){box(s0+o*x,l,v,hu,hv,hl,-1);boxes[boxes.length-1].nodraw=true}
 {const h=place(m,fin)[1]+8;for(const e of[-1,1]){box(fin,e*88,48-h/2,7.5,56+h/2,5.4,-1);boxes[boxes.length-1].nodraw=true}}
 const sea=seaPlan(m,boxes); // 海と湾の物(sea.js)
 return{gates,obs,boxes,turb,T0,T1,towers:null,city,bridges,masts,girders,sea}}
export function setPiece(o,q){let l=q.l,v=q.v;if(o.ang){const c=Math.cos(o.ang),s=Math.sin(o.ang);l=q.l*c-q.v*s;v=q.l*s+q.v*c}q.x=o.x-o.hz*l+o.hx*q.w;q.y=o.y+v;q.z=o.z+o.hx*l+o.hz*q.w}
