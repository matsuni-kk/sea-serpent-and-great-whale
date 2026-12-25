// 光る結晶。軽く撃つと灯り、灯りは鉱脈に沿って奥へ走る。溜め撃ちかビームで割ると0.35秒の共鳴のあと、光の槍が隣の結晶へつながる。割れた結晶は二度と灯らない
import{add,sub,mul,mad,dot,cross,norm,len,dist,sat,clamp,rng}from'../../math.js';import{RY,coreR}from'./cave.js';import{at}from'../track.js';
export const LIT=4,RES=.35,REACH=190,ATT=[40,430]; // 灯っている秒 / 共鳴の秒 / 槍が届く距離 / 羽虫が寄る前後の範囲
// 鉱脈: [始まり, 数, 間隔, 型]  型 0=左右の壁を交互 1=天井と壁を渡る 2=らせん 3=床と天井 4=片側に固まる
export const VEIN=[[640,5,84,5],[1200,6,92,1],[1880,4,90,0],
 [2480,6,96,1],[3170,6,98,0],[3880,6,98,3],[4620,6,98,1],[5380,6,96,0],
 [6520,4,92,1],[7360,4,96,3],[8200,4,94,0],[8980,3,92,1],
 [10010,11,66,2],
 [11680,6,104,0],[12440,6,104,1],[13240,7,102,3],[14060,6,104,0],[14850,6,100,1],
 [16180,5,104,1],[16980,5,104,0],[17760,4,100,1],[19060,4,96,0]];
const ANG=[k=>k%2?162:18,k=>[24,96,158,84][k%4],k=>k*52+20,k=>[262,72,285,108][k%4],k=>[12,30,-8][k%3],k=>[112,64,128,50][k%4]];
let CC=null; // 岩に根付く場所は面ごとに1回だけ調べる
// 絵の側(形を作る時)は、面の進行が始まる前に同じ場所を引く
export const spots=F=>build({P:(s,l=0,v=0)=>{const a=at(F.course.main,s);return[a.x-a.hz*l,a.y+v,a.z+a.hx*l]},dir:s=>{const g=q=>{const a=at(F.course.main,q);return[a.x,a.y,a.z]};return norm(sub(g(s+10),g(s-10)))},C:F.course},F);
export function build(f,F){if(CC)return CC;const L=[],R=rng(911),col=F.newCol(),D=p=>{F.column(p[0],p[2],col);return F.density(p[0],p[1],p[2],col)},nrm=p=>{const e=2,d=D(p);return norm([D([p[0]+e,p[1],p[2]])-d,D([p[0],p[1]+e,p[2]])-d,D([p[0],p[1],p[2]+e])-d])};
 VEIN.forEach(([s0,n,gap,ty],g)=>{for(let k=0;k<n;k++){const s=s0+k*gap+(R()-.5)*18,a=(ANG[ty](k+g)+(R()-.5)*16)*Math.PI/180,o=f.P(s),fw=f.dir(s),rt=norm(cross(fw,[0,1,0])),d=add(mul(rt,Math.cos(a)),[0,Math.sin(a),0]);let r=10;while(r<170&&D(mad(o,d,r))>0)r+=2;const p=mad(o,d,r-1.5);L.push({i:L.length,g,k,s,l:Math.cos(a)*r,v:Math.sin(a)*r,p,n:nrm(mad(o,d,r-3)),z:4.2+R()*2.6,nx:-1})}});
 for(const q of L){const b=L[q.i+1];if(b&&b.g===q.g)q.nx=b.i}
 // 大空洞の12個。中央の柱に6方向×上下2段
 const A=f.C.AC;for(let j=0;j<12;j++){const a=j*Math.PI/6+.2,v=j%2?46+8*Math.sin(j):-24+7*Math.cos(j*1.7),d=[Math.cos(a),0,Math.sin(a)];let r=coreR(v)+40;while(r>30&&D([A[0]+d[0]*r,RY+v,A[2]+d[2]*r])>0)r-=2;L.push({i:L.length,g:99,k:j,ring:1,a,v,s:1e9,l:0,p:[A[0]+d[0]*(r+1),RY+v,A[2]+d[2]*(r+1)],n:norm([d[0],v>0?-.25:.35,d[2]]),z:7.5,nx:-1})}
 return CC=L}
export const fresh=L=>L.map(()=>({st:0,T:0,h:0,lt:-99,c:0})); // st 0=眠っている 1=灯っている 2=共鳴している 3=割れた  h=見た目の明るさ
const near=(f,q)=>q.ring?f.mode==='ring'||!!f.X:q.s>f.s-60&&q.s<f.s+760;
// 近くの結晶。1コマに1回だけ選び直す(何度も引かれるため)
export function around(f){const G=f.g_;if(G.nT!==f.t||!G.nr){G.nT=f.t;G.nr=[];for(const q of G.L)if(near(f,q))G.nr.push([q,G.c[q.i]])}return G.nr}
// 灯す。hop=この先へ灯りが走る数
export function light(f,q,hop=4){const G=f.g_,c=G.c[q.i];if(c.st>1)return;const was=c.st===1;if(!was||f.t-c.lt>.8){f.emit('cryl',{p:q.p,q,first:!was,hop});if(q.ring){if(hop>2)for(const o of G.L)if(o.ring&&o!==q&&dist(o.p,q.p)<95)G.w.push({t:.14,q:o,h:0})}else if(q.nx>=0&&hop>0)G.w.push({t:.15,q:G.L[q.nx],h:hop-1})}c.st=1;c.T=LIT;c.lt=f.t;G.nl++}
// 割る。n=この先へつながる槍の数
export function crack(f,q,n,V){const G=f.g_,c=G.c[q.i];if(c.st>1)return false;c.st=2;c.T=RES;c.n=n;/* 槍が走り切るまで「まとめ撃ち」の集計を閉じさせない */V=V&&!V.done?V:f.vol();V.w=Math.max(V.w||0,RES+.6+.1*n);c.V=V;f.emit('cryh',{p:q.p,q});return true}
function lance(f,a,b,V){const G=f.g_;G.ln.push({a:a.slice(),b:b.slice(),t:0,hit:new Set(),V});G.nq++;f.emit('lance',{p:a.slice(),q:b.slice()})}
const seg=(p,a,b)=>{const d=sub(b,a),q=dot(d,d)||1,u=sat(dot(sub(p,a),d)/q);return dist(p,mad(a,d,u))};
export function step(f,dt){const G=f.g_;
 if(G.w.length){for(const w of G.w)w.t-=dt;const D=G.w.filter(w=>w.t<=0);G.w=G.w.filter(w=>w.t>0);for(const w of D)light(f,w.q,w.h)}
 G.lit=[];for(const[q,c]of around(f)){
  if(c.st===1){if((c.T-=dt)<=0){c.st=0;G.out=f.t;f.emit('cryo',{p:q.p,q})}else G.lit.push(q)}
  else if(c.st===2){G.lit.push(q);if((c.T-=dt)<=0){c.st=3;G.used++;const V=c.V;f.emit('cryb',{p:q.p,q,n:c.n});
    for(const e of f.E)if(!e.own&&e.hp>0&&!e.gone&&dist(e.p,q.p)<32+e.rad*.5)f.damage(e,e.heavy?26:12,V,e.p,1);
    // 土竜が顔を出していれば、槍はそこへ走る
    const X=f.X,m=q.ring&&X?.bait?.(f,q);if(m){lance(f,q.p,m,V);X.speared(f,q);continue}
    let to=null;if(c.n>0&&!q.ring){/* 大空洞では連鎖させない。12個を1つずつ使う */if(q.nx>=0&&G.c[q.nx].st<2)to=G.L[q.nx];else{let b=REACH;for(const[o,k]of around(f))if(o!==q&&k.st<2&&(o.ring||o.s>f.s+40)){const d=dist(o.p,q.p);if(d<b){b=d;to=o}}}}
    if(to){lance(f,q.p,to.p,V);if(V)V.w=Math.max(V.w||0,.5);G.Q.push({t:.07,q:to,n:c.n-1,V})}
    else{// 行き先の結晶がなければ、いちばん近い敵へ走る
     let b=170,e_=null;for(const e of f.E)if(!e.own&&e.hp>0&&!e.gone){const d=dist(e.p,q.p);if(d<b&&d>20){b=d;e_=e}}if(e_)lance(f,q.p,mad(q.p,norm(sub(e_.p,q.p)),Math.min(190,b+60)),V)}}}
  c.h+=((c.st===1?1:c.st===2?1.9:c.st===3?0:.13)-c.h)*(1-Math.exp(-(c.st===0?1.6:9)*dt))}
 // つながった結晶は、槍が届いた時に割れる(共鳴は短い)
 if(G.Q.length){for(const w of G.Q)w.t-=dt;const D=G.Q.filter(w=>w.t<=0);G.Q=G.Q.filter(w=>w.t>0);for(const w of D){const c=G.c[w.q.i];if(c.st<2){c.st=2;c.T=.05;c.n=w.n;c.V=w.V}}}
 for(const l of G.ln){l.t+=dt;if(l.t<.22){for(const e of f.E)if(!e.own&&e.hp>0&&!e.gone&&!l.hit.has(e.id)&&seg(e.p,l.a,l.b)<11+e.rad){l.hit.add(e.id);f.damage(e,e.heavy?30:14,l.V,e.p,1)}for(const b of f.B)if(!b.gone&&seg(b.p,l.a,l.b)<12){b.gone=1;f.emit('kill',{p:b.p,k:'bullet',e:b,v:[0,0,0]})}}}G.ln=G.ln.filter(l=>l.t<.6)}
// その場所の明るさ 0..1。眠っている結晶もわずかに光る
export function lum(f,p){const G=f.g_;let v=0;for(const[q,c]of around(f)){if(c.st===3)continue;const d=dist(q.p,p),R=c.st?300:150;if(d<R)v+=(c.st?.85:.16)*(1-d/R)}return sat(v)}
// 自機の弾が結晶のそばを通ったか。遠いほど当たりを広げる(人に細かい狙いを求めない)
export function touch(f,b){if(b.w)return false;const G=f.g_,a=b.pp||b.p,z=b.k===1?5:4;for(const[q,c]of around(f)){if(c.st>1)continue;const d=dist(q.p,f.p),r=q.z+z+Math.min(11,d*.034);if(Math.abs(q.p[0]-b.p[0])>90||Math.abs(q.p[2]-b.p[2])>90||seg(q.p,a,b.p)>r)continue;if(b.k===1)return true;light(f,q)}return false}
// 溜めた弾は、狙いの近くの結晶へ吸い付く。人には「灯った所へ向けて離す」だけを求める(細かい狙いは要らない)
export function steer(f){for(const b of f.A){if(b.k!==1||b.w||b.sk)continue;b.sk=1;const g=b.tg,cx=f.cx,cy=f.cy,a=f.asp||16/9,at=p=>{const s=f.proj(p);return s&&s[2]>30?Math.hypot((s[0]-cx)*a,s[1]-cy):9},bait=q=>q.ring&&f.X?.bait?.(f,q);
 let q1=null,m=1e9;for(const[q,c]of around(f)){if(c.st>1)continue;const d=dist(q.p,b.p);if(d>520||!q.ring&&q.s-f.s<45)continue;const s=at(q.p),l=c.st===1,z=s-(l?.12:0)-(g?.lamp===q?.12:0)-(bait(q)?.15:0);if(s<(l?.32:.19)&&z<m){m=z;q1=q}}
 // 狙いが敵そのものに合っている時は、その敵を撃つ
 if(!q1||g&&!g.lamp&&g.k!=='lump'&&at(g.p)<m+(g.own?.10:.04)&&!bait(q1))continue;
 f.g_.sk={q:q1,V:b.V};b.tg={p:q1.p,v:[0,0,0],hp:1,on:1,rad:0,lamp:q1};b.T=clamp(dist(q1.p,b.p)/(q1.ring?330:340),.2,1.5)}}
export function blow(f,p,r,V){const big=r>36;/* 溜め撃ちの爆発だけが割る。ミサイルの爆風は灯す */let q1=null,m=1e9;for(const[q,c]of around(f)){if(c.st>1)continue;const d=dist(q.p,p);if(d>(big?r*.62:r*.7))continue;if(!big)light(f,q);else if(d<m){m=d;q1=q}}const w=big&&f.g_.sk;if(w&&f.g_.c[w.q.i].st<2&&dist(w.q.p,p)<62){q1=w.q;V=w.V;f.g_.sk=null}if(q1)crack(f,q1,2,V)}
export function beam(f,z,at){let q1=null,m=1e9;const G=f.g_;if(!z.on||f.t-(G.bT||-9)<.5)return;for(const[q,c]of around(f))if(c.st<2&&at(q.p,q.z)){const d=dist(q.p,f.p);if(d<m&&d<520){m=d;q1=q}}if(q1){G.bT=f.t;crack(f,q1,3,z.V)}}
