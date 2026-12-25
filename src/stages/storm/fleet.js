// 艦隊。波に乗って揺れる艦・射線が通った時だけの撃ち合い・巡洋艦の一斉射・波を越えて来る弾
import{clamp,lerp,sat,smooth,damp,add,sub,mul,norm,dist,qmul,qaxis,qrot,qlook}from'../../math.js';import{height,clear,hOf,near,crestX}from'./wave.js';import{SHIPS,GAP}from'./road.js';
// 形の寸法: L=長さ B=幅 hs=船首尾の高さを測る位置 body=本体の当たり tur=砲塔(艦の座標) sil=弾を上げる所
// k=形を大きくする倍率。寸法はすべて掛けた後の値で使う
const big_=(k,o)=>({...o,k,L:o.L*k,B:o.B*k,body:[o.body[0]*k,o.body[1]*k,0,o.body[3]*k],tur:o.tur.map(a=>a.map(x=>x*k)),sil:o.sil.map(x=>x*k)});
export const KIND={ddg:big_(1.3,{L:158,B:20,body:[2,15,0,24],hp:88,tur:[[52,12,0]],sil:[-30,14,0],gun:1.7}),cru:big_(1.35,{L:232,B:29,body:[4,21,0,32],hp:190,tur:[[82,14,0],[56,19,0],[-74,14,0]],sil:[-44,17,0],gun:2.4})};
export function launch(f,k,s,l,v,o={}){const K=KIND[k],a=o.a||0,vl=v*Math.sin(a),va=v*Math.cos(a),S={id:f.id++,k,K,s,l:l-vl*(s-f.s)/(145-va),v:va,vl,a,sp:v,t:0,y:0,pi:0,ro:0,wk:1,die:0,vis:false,seen:-9,lk:0,cd:1.2+f.r(),sv:null,cs:o.show?0:1.5,sm:1.5,hidT:0,...o};
 S.body=f.unit(k,{m:'part',S,at:K.body,big:1,hp:K.hp,rad:K.body[3],on:false,heavy:1});S.body.max=S.body.hp;S.tur=K.tur.map((a,i)=>f.unit('tur',{m:'part',S,at:a,ti:i,on:false}));pose(f,S,0);f.g_.S.push(S);return S}
// 波から高さ・縦揺れ・横揺れを取り、重さのぶん遅れて付いて行く
export function pose(f,S,dt){const G=f.g_.G,K=S.K,p=f.P(S.s,S.l,0),d=f.dir(S.s),rv=S.v<0?-1:1,ca=Math.cos(S.a),sa=Math.sin(S.a)*rv,h=[(d[0]*ca-d[2]*sa)*rv,(d[2]*ca+d[0]*sa)*rv],a=K.L*.36,hb=height(p[0]+h[0]*a,p[2]+h[1]*a,G),hm=height(p[0],p[2],G),hs=height(p[0]-h[0]*a,p[2]-h[1]*a,G),w=K.B*.8,hl=height(p[0]-h[1]*w,p[2]+h[0]*w,G),hr=height(p[0]+h[1]*w,p[2]-h[0]*w,G);
 const y=(hb+hs+hm*1.4)/3.4-1.2,pt=clamp(Math.atan2(hb-hs,2*a),-.30,.30),rl=clamp(Math.atan2(hl-hr,2*w)*.6,-.22,.22),o=S.pi;
 if(!dt){S.y=y;S.pi=pt;S.ro=rl}else{S.y=damp(S.y,y,3.6,dt);S.pi=damp(S.pi,pt,3.0,dt);S.ro=damp(S.ro,rl,2.2,dt)}
 // 船首が水へ落ちた瞬間のしぶき
 if(dt){const vp=(S.pi-o)/dt;if(vp<-.10)S.dr=1;else if(S.dr&&vp>-.03){S.dr=0;f.emit('slam',{p:[p[0]+h[0]*K.L*.44,hb,p[2]+h[1]*K.L*.44],b:K.B,d:h})}}
 let sink=0;if(S.die){const u=S.die;sink=2.2*u*u;S.pi+=(.42-S.pi)*Math.min(1,dt*.55);S.ro+=(S.sk*.5-S.ro)*Math.min(1,dt*.5)}
 S.yaw=Math.atan2(-h[1],h[0]);S.q=qmul(qaxis([0,1,0],S.yaw),qmul(qaxis([0,0,1],S.pi),qaxis([1,0,0],S.ro)));S.p=[p[0],S.y-sink,p[2]];S.h=h}
export const at=(S,a)=>add(S.p,qrot(S.q,a));
// 自機の前にある次の大波 [前方の距離m, 番号]
export function big(f,min=20){const G=f.g_.G,x=f.p[0],n0=Math.max(0,near(x+min,G)-1);for(let n=n0;n<n0+6;n++)if(hOf(n)>=38||f.g_.lowBig&&n%3===0){const d=crestX(n,f.p[2],G)-x;if(d>min)return[d,n]}return[1e9,-1]}
// 砲弾。向かって来る間は山なりに飛び、波に当たれば止まる
export function shell(f,p,T,l,v,arc=14,rv=null){const r=f.inv_(p);if(r[0]<50)return;f.B.push({id:f.id++,k:'bullet',p:p.slice(),t:0,T,hp:1,r0:r,to:[l,v],arc:rv===null?arc:r[0]*.10,sh:1,tr:rv!==null,rv,tl:l,fl:f.l})}
// 一斉射。砲塔1つが格子の1段を受け持つので、砲塔を壊すと薄くなる
// 光の裂け目から先は、弾の壁が横いっぱいに広がり、高く上がってから降って来る。途中まで自機に付いて来るので、横へも上へも抜けられない。
// 着く高さは水面から13mより上だけ。低く降りれば、頭の上を越えるか、波が受ける(着く所は gimmick.js の cover で決める)
function volley(f,S,i){const P=S.tur.filter(e=>e.hp>0);if(!P.length)return;if(!S.show&&f.s>4300){const l0=f.l+f.vl*.35+[0,4.4,-2.2][i];for(const e of P)for(let c=-4;c<=4;c++)shell(f,e.p,2.0+Math.abs(c)*.04,l0+c*8.8,f.h,14,[0,4.6,2.2][i]+([1,2,0][e.ti]??0)*9);f.emit('volleyS',{p:P[i%P.length].p.slice(),L:P.map(e=>e.p.slice()),id:S.id});return}const low=S.show,l0=f.l+f.vl*.35,v0=low?-24:f.h+f.vh*.25,ol=[0,5.2,-4.4][i],ov=[0,4.6,-4][i];for(const e of P){const j=[0,1,-1][e.ti]??0;for(let c=-2;c<=2;c++)shell(f,e.p,2.0+Math.abs(c)*.05,l0+c*10.4+ol+(low?c*9:0),v0+j*9.2+ov,low?6:14)}f.emit('volleyS',{p:P[i%P.length].p.slice(),L:P.map(e=>e.p.slice()),id:S.id})}
export function sam(f,p,i=0,n=1){const r=f.inv_(p);if(r[0]<120)return;f.unit('sam',{m:'sam',a0:r,T:2.7+i*.28,sd:(i-(n-1)/2),tl:f.l,tv:f.h,t:0,p:p.slice()});f.emit('samup',{p:p.slice()})}
export const think={
 part(){return null},
 // 波を越える弾: 高く上がり、真上寄りから落ちて来る。撃ち落とす・水の壁・回避で受ける
 sam(f,e,dt){if(f.mode!=='rail'&&!e.w3){e.gone=1;return null}const u=(e.t)/e.T,a=e.a0;if(u<.74){const k=1-Math.exp(-3.2*dt);e.tl+=(f.l-e.tl)*k;e.tv+=(f.h-e.tv)*k}const w=Math.min(u,1.4),v=lerp(a[2],e.tv,Math.min(1,w))+(150-a[2]*.3)*Math.pow(Math.max(0,4*w*(1-w)),.8)*(1-w*.28),ds=a[0]*Math.pow(Math.max(0,1-w),1.15)-Math.max(0,w-1)*150,l=lerp(a[1],e.tl,smooth(0,.95,w))+e.sd*16*Math.sin(3.14*sat(w));f.rc=[ds,l,v];f.put(e,f.P(f.s+ds,l,v),dt);
  if(dt>0&&e.lp)e.f=norm(sub(e.p,add(e.lp,mul(f.f,f.vs*dt))));if(u>.93&&!e.hitd&&f.phase==='play'&&dist(e.p,f.p)<6){e.hitd=1;if(f.rl>.08||f.lp>0)f.emit('samhit',{p:e.p.slice()});f.why='誘導弾';f.hurt(1,e.p);f.why=null;e.gone=1;f.emit('samhit',{p:e.p.slice()})}if(w>1.12){e.gone=1;f.emit('samhit',{p:e.p.slice(),w:1})}return null},
 // 高速艇: 水面を走り、波の頭で宙へ飛ぶ。波の陰に入れば撃てない・撃たれない
 skiff(f,e,dt){const G=f.g_.G,u=Math.max(e.t-e.i*.22,0),k=e.i-(e.n-1)/2,out=u>10?(u-10)**2*90:0,ds=lerp(520,108+(e.i*53%97),smooth(0,2.8,u))+out,l=k*21+e.sd*13*Math.sin(u*.62+e.i*.8),q=f.P(f.s+ds,l,0),w=height(q[0],q[2],G)+.6;
  if(e.y===undefined){e.y=w;e.vy=0;e.wl=w}const vw=dt>0?(w-e.wl)/dt:0;e.wl=w;if(dt>0){e.vy-=36*dt;e.y+=e.vy*dt;if(e.y<=w){if(e.air>.35)f.emit('skislam',{p:[q[0],w,q[2]]});e.air=0;e.y=w;e.vy=clamp(vw*.8,-24,15+(e.i*7%5))}else e.air=(e.air||0)+dt}
  e.lt=(e.lt||0)-dt;if(e.lt<=0){e.lt=.12;e.vis=ds<70||clear([q[0],e.y+4,q[2]],f.p,G)>-1}e.on=e.vis&&u>.5;f.rc=[ds,l,e.y-q[1]+2.5];f.put(e,[q[0],e.y+2.5,q[2]],dt);if(e.on)f.gun(e,u,f.s<9600?[3.0,7.2]:[2.6,5.4,8.2]);if(u>12){e.gone=1;f.lost(e)}return null}};
// 途中から始めた時、もう出ているはずの艦を、いま居る所へ置く
export function resume(f){const g=f.g_;for(let i=0;i<g.si;i++){const[s0,k,l,ds,v,o]=SHIPS[i],s=s0+ds+v*Math.cos(o?.a||0)*(f.s-s0)/145;if(s>f.s+40){const S=launch(f,k,s,l,v,o);S.show=0;S.seen=f.t}}
 if(f.s>=GAP.s){g.gap=1;for(const[d,k]of GAP.L)for(const sd of[-1,1]){const s=GAP.s+GAP.ds+d+GAP.v*(f.s-GAP.s)/145;if(s>f.s-60)launch(f,k,s,sd*(GAP.w+KIND[k].B/2+1),GAP.v,{gap:1,sm:99})}}}
export function fleet(f,dt){const g=f.g_,G=g.G,live=f.phase==='play',calm=f.tp==='谷';
 while(g.si<SHIPS.length&&SHIPS[g.si][0]<=f.s){const[s,k,l,ds,v,o]=SHIPS[g.si++];if(f.s-s<400)launch(f,k,f.s+ds,l,v,o)}
 if(!g.gap&&f.s>=GAP.s&&f.s<GAP.s+300){g.gap=1;for(const[d,k]of GAP.L)for(const sd of[-1,1])launch(f,k,f.s+GAP.ds+d,sd*(GAP.w+KIND[k].B/2+1),GAP.v,{gap:1,sm:99,rw:d&&sd>0?'S':undefined})}
 g.lkT-=dt;let hid=false,any=false,nar=0;const[bd,bn]=big(f,40);g.bd=bd;
 for(const S of g.S){S.t+=dt;S.s+=S.v*dt;S.l+=S.vl*dt;pose(f,S,dt);const ds=S.s-f.s;S.ds=ds;
  if(S.die){S.die+=dt;if(S.die>5.5||ds<-260)S.gone=1;continue}
  // 射線: 艦の見張り台から自機まで、波の上を通るか
  if((S.lk-=dt)<=0){S.lk=.09;const m=clear(at(S,[S.K.body[0],S.K.body[1]+12,0]),f.p,G,36),v0=S.vis;S.mg=m;S.vis=ds>-30&&ds<1300&&(ds<150||m>0);if(S.vis)S.seen=f.t;if(S.vis!==v0&&ds>90&&ds<1000&&live)f.emit(S.vis?'bare':'lee',{p:S.p.slice(),id:S.id})}
  for(const e of[S.body,...S.tur]){if(e.gone||e.hp<=0)continue;e.p=at(S,e.at);e.f=[S.h[0],0,S.h[1]];e.ds=ds;e.on=S.vis&&ds<900&&ds>-20}
  if(ds<-260){S.gone=1;for(const e of[S.body,...S.tur])e.gone=1;continue}
  if(S.gap)nar=Math.max(nar,smooth(S.K.L*.5+120,S.K.L*.5,Math.abs(ds)));
  if(!live||calm)continue;const front=ds>170&&ds<1050;if(front){any=true;if(!S.vis)hid=true;S.hidT=S.vis?0:S.hidT+dt}
  // 主砲: 見えている間だけ、砲塔が順に狙って撃つ
  if((S.cd-=dt)<=0&&S.vis&&ds>75&&ds<900&&S.sv===null){const T=S.tur.filter(e=>e.hp>0);if(T.length){const e=T[(S.gn=(S.gn||0)+1)%T.length];f.shoot(add(e.p,[0,2,0]),clamp(ds/420,1.15,2.0)+(f.s<9600?.15:0),(f.r()-.5)*(f.s<9600?9:5),(f.r()-.5)*(f.s<9600?7:4));e.fr=1;f.emit('muz',{p:e.p.slice(),d:norm(sub(f.p,e.p))})}S.cd=S.K.gun*(f.s<4300?1.7:f.s<9600?(f.tp==='山'?1:1.4):f.tp==='山'?.72:1)*(.85+.3*f.r())*(f.shield<=2?2.3:1)*(f.took>f.s/2500+3?1.5:1)/* 何度も被弾している人には、撃つ間を空ける */}
  // 一斉射: 次の大波が、撃った弾より先に自機との間へ入る時だけ。低く飛べば必ず波が受ける
  S.cs-=dt;if(S.k==='cru'&&!S.gap&&S.sv===null&&S.cs<=0&&ds>560&&ds<1250&&bd>560&&bd<(S.show?760:860)&&bd<ds-40&&(S.show||f.t-S.seen<2.2)&&S.tur.some(e=>e.hp>0)){S.sv=0;S.vn=0;f.emit('aimS',{p:at(S,[56*S.K.k,24*S.K.k,0]),id:S.id,T:1.3})}
  if(S.sv!==null){S.sv+=dt;for(const e of S.tur)e.glow=sat(S.sv/1.3);while(S.vn<3&&S.sv>=1.3+S.vn*.42){volley(f,S,S.vn);S.vn++}if(S.vn>=3){S.sv=null;S.cs=4.6;S.show=S.show>1?S.show-1:0;for(const e of S.tur)e.glow=0}}
  // 隠れ続ける相手へは、波を越える弾を上げる
  if((S.sm-=dt)<=0&&S.hidT>2.4&&ds>330&&ds<1000&&f.s>4300){S.sm=6.5;S.hidT=.6;const n=S.k==='cru'?3:2;f.emit('samwarn',{p:at(S,S.K.sil)});for(let i=0;i<n;i++)f.Q.push({t:.7+i*.22,f:()=>{if(!S.die&&!S.gone&&f.mode==='rail'&&f.phase==='play')sam(f,at(S,S.K.sil),i,n)}})}}
 g.S=g.S.filter(S=>!S.gone);g.hid=hid?g.hid+dt:0;g.any=any;
 // 艦の間: 舷側に当たらない幅へ、なめらかに寄せる
 g.nar=damp(g.nar,nar,6,dt);if(g.nar>.02&&f.mode==='rail'){const m=lerp(34,27,g.nar);if(Math.abs(f.l)>m){f.l=Math.sign(f.l)*damp(Math.abs(f.l),m,9,dt);f.place_()}}}
// 沈む: 本体を壊すと砲塔も止まり、弾薬に火が回って船首を上げて沈む
export function sunk(f,e,V){const S=e.S;if(!S||S.die||S.gone)return;if(e!==S.body){f.emit('turdie',{p:e.p.slice()});return}S.die=.001;S.sk=f.r()<.5?-1:1;S.sv=null;for(const t of S.tur){if(t.hp>0){t.hp=0;t.gone=1}}if(S.rw)f.drop(e,S.rw);f.emit('sink',{p:S.p.slice(),id:S.id,L:S.K.L});const n=S.k==='cru'?7:5;for(let i=0;i<n;i++)f.Q.push({t:.12+i*.24+f.r()*.1,f:()=>{if(!S.gone)f.emit('sinkboom',{p:at(S,[(f.r()-.5)*S.K.L*.75,12+f.r()*8,(f.r()-.5)*8]),i})}});f.gain(.08)}
