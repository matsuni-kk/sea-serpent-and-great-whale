// 場所の主役になる大物: 巨像・岩に彫った門・石橋・竜の頭骨と肋骨・光る茸・岩の塊。形は forge/ で前もって彫った forms.bin。当たり判定は無いので、飛ぶ範囲には入れない
import{Place,rng}from'./place.js';import{add,sub,mul,mad,norm,cross,dot,dist,lerp,qlook,qmul,qaxis,qrot}from'../../math.js';import{Z0,RY,RC}from'./cave.js';
const url=n=>new URL(n,import.meta.url),[IX,BIN]=await Promise.all([fetch(url('./forms.json')).then(r=>r.json()),fetch(url('./forms.bin')).then(r=>r.arrayBuffer())]);
export const carved=()=>{const o={};for(const n in IX){const q=IX[n];o['r_'+n]={v:new Uint8Array(BIN,q.o,q.n*24),i:new Uint32Array(BIN.slice(q.o+q.n*24,q.o+q.n*24+q.i*4)),n:q.n}}return o};
// 遠くで使う粗い形と、切り替える距離
const LOD={giant:['giantL',330],giantB:['giantBL',330],skull:['skullL',420],arch:['archL',330],pil0:['pil0L',210],facade:['facadeL',420],cr0:['crL0',170],cr1:['crL1',170],cr2:['crL2',170],sh0:['sh0L',170],sh1:['sh1L',95],sh2:['sh2L',60]};
// 物の裏(+Z)が f を向くように置く。形の前は -Z で、qlook(d) は -Z を d へ向ける
const face=f=>qlook(norm([-f[0],0,-f[2]]));
export class Relics{
 constructor(F,lvl,fl){const L=this.L=new Place(F),R=rng(6203),A=this.A=[],LP=this.lamps=[],o={};
  const put=(n,s,p,q,k=1,far=1500)=>A.push({n,s,p,q,k,far,id:'r'+A.length}),lamp=(p,s,r,k,c=0)=>LP.push({p,s,r,k,c}),
   lat=p=>{F.nearest(0,p[0],p[2],o);return[o.lat,p[1]-o.y,o.s,o.d]},free=p=>{const[l,v,,d]=lat(p);return d>41||v>29.5||v<-23||Math.abs(l)>41};
  // 形の点を間引いて実際に当ててみて、飛ぶ範囲へ1点でも入る物は置かない(壁の向きと形しだいで、中心からの見積もりでは漏れる)
  const V={},clear=(n,p,q,k,st)=>{const m=IX[n],v=V[n]||=new Float32Array(BIN,m.o,m.n*6);for(let i=0;i<m.n;i+=st){F.nearest(0,...((w)=>[w[0]+p[0],w[2]+p[2]])(qrot(q,[v[i*6]*k,v[i*6+1]*k,v[i*6+2]*k])),o);const y=qrot(q,[v[i*6]*k,v[i*6+1]*k,v[i*6+2]*k])[1]+p[1]-o.y;if(o.d<40.5&&y<29.5&&y>-22.5)return 0}return 1};
  const wv=s=>lvl(s)-L.fr(s).o[1]; // 水面の高さ(飛ぶ線から)
  // ---- 灯を抱く巨像。鉢に結晶の灯。look=手前の道のり(その地点の自機を向く)
  const giant=(s,l,v,look,k=1,B=0,lit=1)=>{const p=L.P(s,l,v),t=L.P(look,l*.25,0),f=norm([t[0]-p[0],0,t[2]-p[2]]),q=face(mul(f,-1));put(B?'giantB':'giant',s,p,q,k,2200);if(lit){const c=add(p,qrot(q,mul([0,38.4,-14],k)));A.push({n:'cry1',s,p:c,q:[0,0,0,1],k:3.0*k,far:2200,id:'g'+A.length,t:[.85,.3,0,0]});lamp(add(p,qrot(q,mul([0,44,-34],k))),s,125*k,3900*k*k,0)}return{p,q}};
  // ---- 0 割れ目: 石橋3本、崖に彫られた像 ----
  for(const s of[860,1460,2040]){const q=L.fr(s);put('arch',s,L.P(s,0,49.5),qlook(q.f),1,1900);lamp(L.P(s-26,-30,33),s,95,2300,0);lamp(L.P(s-26,30,33),s,95,2300,0)}
  for(const[s,sd,back,B]of[[1215,-1,330,0],[1755,-1,330,1],[2262,-1,420,0],[2262,1,420,0]])giant(s,sd*57,-41,s-back,.98,B,!B);
  // ---- 1 広間: 沈んだ都。湖に立つ巨像の列、柱の並ぶ参道、岩に彫った門 ----
  const wade=(s,sd,k,B)=>{for(const l of[62,68,74,56]){const v=wv(s),p=L.P(s,sd*l,v+24);if(L.D(p)>13&&L.D(L.P(s,sd*l,v+8))>9)return giant(s,sd*l,v+4,s-420,k,B,!B)}return null};
  for(const[s,sd,k,B]of[[2720,-1,.86,0],[3010,1,.86,1],[4330,1,.88,0],[4680,-1,.88,0],[5010,1,.86,1],[5930,-1,.88,0],[5985,1,.88,0]])wade(s,sd,k,B);
  // 広間へ出た瞬間の正面: 灯を抱く像の一対。立てる場所を手前から探す
  this.pair=[-1,1].map(sd=>{for(let s=2470;s<2680;s+=15){const r=wade(s,sd,1.0,0);if(r){const p=r.p,b=L.fr(s);lamp(add(add(p,mul(b.f,-62)),add(mul(b.r,-sd*16),[0,20,0])),s,150,5200,1);return s}}return null});
  const gate=(s,sd,back)=>{const h=L.hit(s,sd>0?0:180,0,0,190,40);if(!h)return;const l=sd*(h.r-13),v=wv(s)-1,p=L.P(s,l,v),t=L.P(s-back,0,0),a=L.fr(s),n=mul(a.r,-sd),d=norm([t[0]-p[0],0,t[2]-p[2]]),f=norm(add(mul(n,.75),mul(d,.62))),q=face(mul(f,-1)),W=x=>add(p,qrot(q,x));put('facade',s,p,q,1.02,2600);lamp(W([0,10,-30]),s,125,5200,1);lamp(W([0,16,3]),s,46,3600,0);lamp(W([-34,30,-26]),s,85,2600,0);lamp(W([34,30,-26]),s,85,2600,0)};
  gate(3560,1,600);gate(4860,-1,600);
  const row=(a,b,sd,l,e=34)=>{let i=0;for(let s=a;s<b;s+=e,i++){const v=wv(s)-3,p=L.P(s,sd*l,v);if(L.D(L.P(s,sd*l,v+16))<6)continue;const B=(i*5+(sd>0?2:0))%7===2||(i*3+1)%8===5;put(B?'pil1':'pil0',s,p,qmul(qlook(L.fr(s).f),qaxis([0,0,1],B?.05*(i%3-1):0)),.92,1300);if(B)put('drum',s,L.P(s+13,sd*(l+6),v+4),qmul(qlook(L.fr(s).r),qaxis([0,1,0],.5*i)),.95,700)}};
  row(3180,3520,-1,51);row(3180,3480,1,51);row(4480,4830,1,50);row(4520,4800,-1,52);
  // ---- 2 暗がり: 竜の口から入り、肋骨の中を抜ける。続いて光る茸の森 ----
  {const s=6098,q=L.fr(s);put('skull',s,L.P(s,0,0),qlook(mul(q.f,-1)),1.06,2600);for(const l of[-50,50]){lamp(L.P(s-74,l,-14),s,150,8200,1);lamp(L.P(s-66,l*.9,40),s,95,2400,0)}lamp(L.P(s+16,0,40),s,90,1500,3)}
  for(let s=6236,i=0;s<7080;s+=27,i++){const q=L.fr(s),w=Math.min(1.12,Math.max(.98,q.w/58)),b=i%7===3?1:i%9===5?2:0;put('rib'+b,s,L.P(s,0,0),qmul(qlook(q.f),qaxis([0,0,1],(R()-.5)*.05)),[w,1.0,1.25],900)}
  const shroom=(s,sd,l,k,big)=>{const v=wv(s)-1.2,p=L.P(s,sd*l,v),n=big?(R()<.6?0:1):R()<.5?1:2,H=[23,15,8.5][n]*k,Rr=[9.5,6.8,4.2][n]*k*1.16,T=v+H+Rr*.6;if(l-Rr<41&&T>-23.5)return 0;put('sh'+n,s,p,qaxis([0,1,0],R()*6.3),k,big?1000:420);return[add(p,[0,H-1,0]),n]};
  // 森の主: 壁のくぼみから立つ高さ40m前後の大茸。傘の裏が機体より上に来るので、光るひだを見上げて通る
  for(let s=6330,i=0;s<9540;s+=58,i++)for(const sd of[-1,1]){let b=null;for(let e=-24;e<=24;e+=8){const h=L.hit(s+e,sd>0?0:180,0,-6,96,20),c=L.hit(s+e,90,sd*52,-10,80,6);if(!h||!c)continue;const v=wv(s+e)-1.2,k=Math.min((h.r-42.5)/12.2,(c.p[1]-L.fr(s+e).o[1]-v)/29.5,1.95);if(!b||k>b[1])b=[s+e,k]}if(!b||b[1]<1.02)continue;const q=b[0],k=b[1]*(R()<.45?.62+R()*.28:1),v=wv(q)-1.2,l=42+11.1*k,p=L.P(q,sd*l,v);put('sh0',q,p,qaxis([0,1,0],i*2.1+sd),k,1500);this.big=(this.big||0)+1;lamp(add(p,[0,17*k,0]),q,96+20*k,520+520*k,3);for(let j=0;j<4;j++)shroom(q+(R()-.5)*22,sd,l-5+R()*11,.7+R()*.7,j===0)}
  for(let s=6260,i=0;s<9520;s+=(s<7350?46:21)*(.7+R()*.6),i++){const sd=R()<.5?-1:1,q=L.fr(s);const h=L.hit(s,sd>0?0:180,0,-10,90,20);if(!h)continue;const l=Math.min(h.r-1,52+R()*5),r=shroom(s,sd,l,.85+R()*.5,1);for(let j=0;j<3+R()*4;j++)shroom(s+(R()-.5)*26,sd,Math.min(h.r+1,l-6+R()*13),.6+R()*.8,0);if(r&&i%2===0)lamp(add(r[0],[0,-7,0]),s,72,620,3);void q}
  // 出口: 縦穴から差し込む昼の光
  lamp(L.P(9560,0,16),9560,230,15000,4);lamp(L.P(9640,0,40),9640,260,16000,4);
  for(let s=6420;s<9500;s+=26*(.6+R()*.8)){const g=R()<.5?18+R()*30:132+R()*30,h=L.hit(s,g,0,0,120,14);if(!h||Math.abs(h.n[1])>.75)continue;const k=.7+R()*.7;if(!free(mad(h.p,h.n,11*k)))continue;const sp=mad(h.p,h.n,-1.2),sq=face(mul(h.n,-1));if(clear('shelf',sp,sq,k,23))put('shelf',s,sp,sq,k,700)}
  // ---- 岩の塊: 壁から角ばって張り出す。区間ごとに量を変える [始,終,間隔,大きさ] ----
  for(const[a,b,e,k0,k1]of[[30,2280,8.5,.55,1.35],[2330,6050,30,.7,1.5],[7200,9500,30,.45,.9],[9620,11300,8.5,.8,1.9],[11420,15700,13,.8,1.9],[18560,20180,30,.4,.8]])for(let s=a;s<b;s+=e*(.6+R()*.8)){const g=R()<.5?-32+R()*92:120+R()*92,h=L.hit(s,g,0,0,210,12);if(!h||Math.abs(h.n[1])>.72)continue;const k=lerp(k0,k1,R()*R()),n=R()*4|0,D=[7,6,7,6][n]*k,f=norm([h.n[0],0,h.n[2]]);if(!free(mad(h.p,f,D*1.15))||!free(add(mad(h.p,f,D),mul(cross(f,[0,1,0]),11*k)))||!free(add(mad(h.p,f,D),mul(cross(f,[0,1,0]),-11*k))))continue;const cp=mad(h.p,f,D*.12),cq=qmul(face(mul(f,-1)),qaxis([0,0,1],(R()-.5)*.22));if(clear(n<3?'crL'+n:'cr3',cp,cq,k,2))put('cr'+n,s,cp,cq,k,k>1.1?1300:850)}
  // ---- 7 大空洞: 壁ぎわに立つ、ひときわ大きな像(高さ約130m)。円の外側で、大きさの物差しになる
  const C=F.course.AC;for(let i=0;i<6;i++){const a=i/6*6.2832+.55,p=[C[0]+Math.cos(a)*(RC-22),RY-104,C[2]+Math.sin(a)*(RC-22)],f=norm([C[0]-p[0],0,C[2]-p[2]]),q=face(mul(f,-1)),k=1.95;A.push({n:i%3===2?'giantB':'giant',s:1e5,p,q,k,far:2600,id:'a'+i});if(i%3!==2){A.push({n:'cry1',s:1e5,p:add(p,qrot(q,mul([0,38.4,-14],k))),q:[0,0,0,1],k:5.6,far:2600,id:'b'+i,t:[.7,.3,0,0]});lamp(add(p,qrot(q,mul([0,47,-27],k))),1e5,190,9500,0)}}
  A.sort((a,b)=>a.s-b.s);void fl;void sub;void dot;void Z0}
 // 近い所だけを、向いている側だけ描く
 draw(cx,put){const{f,cam}=cx,ring=f.mode!=='rail',s=ring?1e5:f.s,cf=qrot(cam.q,[0,0,-1]);for(const o of this.A){if(!ring&&(o.s<s-80||o.s>s+1700)&&!(o.s>=1e5&&s>19600)||ring&&o.s<20000)continue;const d=[o.p[0]-cam.p[0],o.p[1]-cam.p[1],o.p[2]-cam.p[2]],D=Math.hypot(...d);if(D>o.far)continue;if(D>150&&(d[0]*cf[0]+d[1]*cf[1]+d[2]*cf[2])<D*.25)continue;const l=LOD[o.n];put(o.n==='cry1'?'cry1':'r_'+(l&&D>l[1]*(o.k>1.5?1.6:1)?l[0]:o.n),o.id,o.p,o.q,o.k,o.t||[0,o.id.length*.17,0,0])}}
}
