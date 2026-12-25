// 噴かせる。溶岩の黒い皮に走る赤い割れ目を撃ち抜くと、1.0秒後に溶岩の柱が2.2秒噴き上がり、そのあと黒く冷えて石の柱に残る
// st 0=割れ目 1=抜けた(1.0秒の溜め) 2=噴いている 3=石の柱 4=折れた・沈んだ
import{add,sub,mul,mad,dot,cross,norm,len,dist,sat,clamp,smooth,rng}from'../../math.js';import{at,Z0,zone,wind,AR,RL,FALL}from'./land.js';
export const HP=6,FUSE=1.0,BLOW=2.2,COOL=4,WID=9,HGT=90,RING=150,NR=8; // 主砲の発数 / 噴くまで / 噴く秒 / 冷える秒 / 柱の半径 / 高さ / 火口の割れ目の輪の半径・数
// 割れ目の置き場 [始まり, 終わり, 間隔, 横位置の並び]
const ROW=[[1290,2560,176,[-22,17,-6,26]],[2700,6300,168,[-20,19,2,-27,24,-9]],[6480,7020,150,[18,-14,30]],[8640,10040,250,[-8,10,0]],[10240,14800,132,[-24,20,-5,29,-15,8]],[15060,18600,290,[-13,15,0]],[18840,20700,186,[-12,14,1]]];
let CC=null;
export function build(f,F){if(CC)return CC;const L=[],C=f.C.main,R=rng(2207),put=(s,l,g=0)=>{const a=at(C,s),z=zone(s),y=a.y-a.c+(z===5?3:0);const x=a.x-a.hz*l,Z=a.z+a.hx*l;for(const p of F.pillars)if(Math.hypot(p.x-x,p.z-Z)<(p.k?p.T*2+40:p.r*1.7+14))return;L.push({i:L.length,s,l,g,p:[x,y,Z],h:Math.max(HGT,a.c+46),sd:R()})};
 put(1080,12,1); // 見せる場面: 墜ちた敵機が割って勝手に噴き上がる
 for(const[a,b,d,ls]of ROW)for(let s=a,k=0;s<=b;s+=d,k++)put(s+(R()-.5)*26,ls[k%ls.length]+(R()-.5)*5+(zone(s)===0?wind(s)*.45:0));
 L.sort((a,b)=>a.s-b.s);L.forEach((q,i)=>q.i=i);
 const A=f.C.AC;for(let j=0;j<NR;j++){const a=j/NR*6.28319+.2;L.push({i:L.length,ring:1,j,a,s:1e9,l:0,p:[A[0]+Math.cos(a)*RING,RL,A[2]+Math.sin(a)*RING],h:120,sd:R()})}return CC=L}
export const fresh=L=>L.map(()=>({st:0,T:0,hp:HP,hot:0,t:0,V:null,fl:0}));
const near=(f,q)=>q.ring?f.mode==='ring'||!!f.X:q.s>f.s-120&&q.s<f.s+900;
// 近くの割れ目。1コマに1回だけ選び直す
export function around(f){const G=f.g_;if(G.nT!==f.t||!G.nr){G.nT=f.t;G.nr=[];for(const q of G.L)if(near(f,q))G.nr.push([q,G.c[q.i]])}return G.nr}
// いま噴いている柱があるか(その間は敵の弾を半分にする)
export const roaring=f=>around(f).some(([,c])=>c.st===2);
export function open(f,q,V,why){const G=f.g_,c=G.c[q.i];if(c.st)return false;c.st=1;c.T=FUSE;c.hp=0;V=V&&!V.done?V:f.vol();/* 噴き終わるまで「同時に撃破」の集計を閉じさせない */V.w=Math.max(V.w||0,FUSE+BLOW+.4);c.V=V;G.used++;f.emit('vopen',{p:q.p,q,why});return true}
const seg=(p,a,b)=>{const d=sub(b,a),q=dot(d,d)||1,u=sat(dot(sub(p,a),d)/q);return dist(p,mad(a,d,u))};
const flat=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
// 柱の、その高さでの太さ
export const girth=(q,c,y)=>{const h=y-q.p[1],H=c.st===2?q.h*smooth(0,.32,BLOW-c.T):q.h*.62;if(h<-4||h>H)return 0;return c.st===2?WID*(1.05+.25*sat(h/H)):WID*(1.12-.45*sat(h/H))};
export function step(f,dt){const G=f.g_;
 for(const[q,c]of around(f)){c.t+=dt;c.fl=Math.max(0,c.fl-dt*5);
  if(c.st===0){c.hot+=((1-c.hp/HP)-c.hot)*Math.min(1,dt*9);if(c.hp<HP&&c.t-(c.lh||0)>2.5)c.hp=Math.min(HP,c.hp+dt*1.5);continue}
  c.T-=dt;
  if(c.st===1){c.hot=1;if(c.T<=0){c.st=2;c.T=BLOW;c.hit=new Set();f.emit('erupt',{p:q.p.slice(),q})}}
  else if(c.st===2){const V=c.V;for(const e of f.E){if(e.own||e.hp<=0||e.gone||c.hit.has(e.id)||e.on===false&&e.k!=='carp')continue;if(flat(e.p,q.p)<girth(q,c,e.p[1])+4+e.rad*.6){c.hit.add(e.id);if(e.armor){e.hot=7;f.emit('redhot',{p:e.p.slice(),e});f.damage(e,26,V,e.p,1)}else f.damage(e,40,V,e.p,1)}}if(c.hit.size>=3&&!G.big1){G.big1=1;f.stop(.10,.10,'erupt1')}/* 初めて列をまとめて焼いた時だけ、全体が一瞬止まる */
   f.X?.scald?.(f,q,c);
   if(f.phase==='play'&&f.mode==='rail'&&flat(f.p,q.p)<WID+2.6&&girth(q,c,f.p[1])>0&&!c.me){c.me=1;f.why='溶岩柱';f.hurt(1,q.p);f.why=null}
   if(c.T<=0){c.st=3;c.T=q.ring?COOL+4:1e9;c.ct=0;f.emit('cool',{p:q.p.slice(),q})}}
  else if(c.st===3){c.ct=(c.ct||0)+dt;if(f.phase==='play'&&f.mode==='rail'&&flat(f.p,q.p)<7.6&&girth(q,c,f.p[1])>0){f.why='石の柱';f.hurt(1,q.p);f.why=null;snap(f,q,c,null)}if(q.ring&&c.T<=0){c.st=4;c.T=2.6}}
  else if(c.st===4&&q.ring&&c.T<=0){Object.assign(c,{st:0,hp:HP,hot:0,T:0,V:null,fall:0})}
  if(c.st===4)c.fall=(c.fall||0)+dt}}
// 石の柱を折る。進む向きへ倒れ、倒れた先の敵を巻き込む
export function snap(f,q,c,V){if(c.st!==3)return;c.st=4;c.T=2.6;c.fall=0;c.dir=f.f.slice();V=V&&!V.done?V:f.vol();V.w=Math.max(V.w||0,.9);f.emit('psnap',{p:add(q.p,[0,q.h*.3,0]),q});for(let i=1;i<=5;i++)f.Q.push({t:.12*i,f:()=>{const p=add(mad(q.p,c.dir,i*11),[0,q.h*(.62-.10*i),0]);for(const e of f.E)if(!e.own&&e.hp>0&&!e.gone&&dist(e.p,p)<24+e.rad)f.damage(e,14,V,e.p,1)}})}
// 火口の割れ目は、火竜より割れ目を狙った時だけ割れる。火竜への流れ弾で勝手に噴くと、狙って噴かせる遊びが消える
const aimed=(f,q)=>{if(!q.ring)return true;const w=f.asp||16/9,g=p=>{const s=f.proj(p);return s&&s[2]>30?Math.hypot((s[0]-f.cx)*w,s[1]-f.cy):9},a=g(q.p);if(a>.30)return false;const X=f.X;if(!X)return true;let m=9;for(const i of[0,3,6,10])if(X.nd[i])m=Math.min(m,g(X.nd[i].p));return a<m-.015};
// 自機の弾が割れ目か石の柱に当たったか。遠いほど当たりを広げる(人に細かい狙いを求めない)
export function touch(f,b){if(b.w)return false;const a=b.pp||b.p;for(const[q,c]of around(f)){if(c.st===1||c.st===4)continue;if(Math.abs(q.p[0]-b.p[0])>120||Math.abs(q.p[2]-b.p[2])>120)continue;
  if(c.st===3){if(!q.ring&&flat(b.p,q.p)<girth(q,c,b.p[1])+1&&girth(q,c,b.p[1])>0){if(b.k===1){snap(f,q,c,b.V)}return true}continue}if(c.st===2)continue;
  const d=dist(q.p,f.p),r=WID+3+Math.min(14,d*.036);if(seg(add(q.p,[0,3,0]),a,b.p)>r)continue;if(!(b.k===1&&b.tg?.vent===q)&&!aimed(f,q))continue;if(b.k===1)return true;if(b.k===3){hit(f,q,c,3,b.V);return true}hit(f,q,c,(b.d||.92)/.92*(b.k===2?3:1),b.V);return true}return false}
export function hit(f,q,c,n,V){c.hp-=n;c.lh=c.t;c.fl=1;f.emit('vhit',{p:q.p,q,k:1-Math.max(0,c.hp)/HP});if(c.hp<=0)open(f,q,V,0)}
// 溜めた弾は、狙いの近くの割れ目へ吸い付く
export function steer(f){for(const b of f.A){if(b.k!==1||b.w||b.sk)continue;b.sk=1;const g=b.tg,a=f.asp||16/9,ang=p=>{const s=f.proj(p);return s&&s[2]>30?Math.hypot((s[0]-f.cx)*a,s[1]-f.cy):9};let q1=null,m=.21;for(const[q,c]of around(f)){if(c.st||!q.ring&&q.s-f.s<70)continue;const d=dist(q.p,b.p);if(d>700)continue;if(!aimed(f,q))continue;const s=ang(q.p)-(q.ring&&c.hl?.08:0);if(s<m){m=s;q1=q}}
 if(!q1||g&&g.k!=='hauler'&&!g.own&&ang(g.p)<m+.03||g?.own&&f.X?.wk>0)continue;b.tg={p:add(q1.p,[0,2,0]),v:[0,0,0],hp:1,on:1,rad:0,vent:q1};b.T=clamp(dist(q1.p,b.p)/480,.2,1.3);b.t=0;f.g_.sk={q:q1,V:b.V}}}
export function blow(f,p,r,V){const big=r>36,w=big&&f.g_.sk;if(w&&dist(w.q.p,p)<70){const c=f.g_.c[w.q.i];f.g_.sk=null;if(!c.st){open(f,w.q,V||w.V,1);return}}let q1=null,m=1e9;for(const[q,c]of around(f)){if(c.st===3&&big&&flat(q.p,p)<r*.7&&p[1]<q.p[1]+q.h*.7&&!q.ring)snap(f,q,c,V);if(c.st||q.ring)continue;const d=dist(q.p,p);if(d<(big?r*.9:r*.6)&&d<m){m=d;q1=q}}if(q1)big?open(f,q1,V,1):hit(f,q1,f.g_.c[q1.i],2,V)}
export function beam(f,z,at_){if(!z.on)return;for(const[q,c]of around(f)){if(!at_(q.p,WID))continue;if(c.st===0){if(aimed(f,q))open(f,q,z.V,1)}else if(c.st===3&&!q.ring&&at_(add(q.p,[0,q.h*.3,0]),WID))snap(f,q,c,z.V)}}
// 敵の弾は、噴いている柱と石の柱で止まる
export function shade(f,b){for(const[q,c]of around(f)){if(c.st!==2&&c.st!==3)continue;if(flat(b.p,q.p)<girth(q,c,b.p[1])+1.5&&girth(q,c,b.p[1])>0){f.emit('sizzle',{p:b.p.slice()});return true}}return false}
// 敵が通る道筋: 少し先のまだ割れていない割れ目の横位置
export function lane(f,ahead=250,skip=0){let k=0;for(const q of f.g_.L){if(q.ring||q.s<f.s+ahead)continue;const c=f.g_.c[q.i];if(c.st>1)continue;if(k++<skip)continue;return q.s<f.s+ahead+420?q:null}return null}
