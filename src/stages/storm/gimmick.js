// 波が弾をさえぎる・波頭を叩くと立つ水の壁・竜巻
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,norm,dist}from'../../math.js';import{height,hOf,near,crestX,CW}from'./wave.js';import{SPOUTS}from'./road.js';
export const WALL={T:1.6,w:44,top:98};
export const wtop=(w,z)=>{const x=(z-w.z)/w.w;return Math.abs(x)>=1?-1e9:w.y+(WALL.top-w.y)*(1-Math.pow(Math.abs(x),3))*sat(w.t/.22)*smooth(WALL.T,WALL.T*.8,w.t)};
// 大波の頭を叩く。その場所の水が立ち上がり、波と一緒に進む
export function raise(f,n,z,why){const g=f.g_;for(const w of g.walls)if(w.n===n&&Math.abs(w.z-z)<34){return false}const w={n,z,t:0,seed:f.r()*9,w:WALL.w,x:crestX(n,z,g.G),y:hOf(n)*.8,c:0};w.y=height(w.x,z,g.G);g.walls.push(w);if(g.walls.length>4)g.walls.shift();g.nw++;f.emit('wall',{p:[w.x,w.y,z],why});
 // 波頭に居た小型艇は、まとめて跳ね上げられる
 const V=f.vol();V.w=.4;for(const e of f.E)if((e.k==='skiff'||e.k==='sam')&&e.hp>0&&!e.gone&&Math.abs(e.p[2]-z)<w.w&&Math.abs(e.p[0]-w.x)<60)f.damage(e,99,V,e.p,1);return true}
// 溜め弾の爆発・ビームが届いた所に大波の頭があれば立てる
export function strike(f,p,r,why){const G=f.g_.G,n0=near(p[0],G);for(const n of[n0-1,n0,n0+1]){if(n<0||hOf(n)<24)continue;const x=crestX(n,p[2],G),d=p[0]-x;if(d>-r-14&&d<r&&p[1]<hOf(n)+r*.7){return raise(f,n,p[2],why)}}return false}
export function step(f,dt){const g=f.g_,G=g.G;for(const w of g.walls){w.t+=dt;w.x=crestX(w.n,w.z,G);w.y=height(w.x,w.z,G)}g.walls=g.walls.filter(w=>w.t<WALL.T&&(f.mode!=='rail'||w.x>f.p[0]-30));for(const a of g.foam)a.t+=dt,a.x+=g.vx*dt;g.foam=g.foam.filter(a=>a.t<2.6);
 if(g.walls.length)for(const e of f.E)if(e.k==='sam'&&e.hp>0)for(const w of g.walls)if(w.t>.12&&Math.abs(e.p[0]-w.x)<20&&e.p[1]<wtop(w,e.p[2])){f.damage(e,99,null,e.p,2);w.c++;f.gain(.02);f.emit('wallhit',{p:e.p.slice()});break}}
export const foam=(f,p,r,k)=>{const F=f.g_.foam;F.push({x:p[0],z:p[2],r,k,t:0});if(F.length>24)F.shift()};
// 敵弾: 水の壁と波の腹で止まる。絵と同じ height を使う
export function cover(f,b){const g=f.g_,G=g.G;if(b.tr){if(b.t<b.T*.6){const T=b.T-b.t;b.tl+=(f.l-b.fl)*.9;b.fl=f.l;const q=f.P(f.s+145*T,b.tl,0);b.to=[b.tl,Math.max(f.h+(f.vh||0)*.2-9,height(q[0]+CW*T,q[2],G)+13-q[1])+b.rv]}else if(b.t>b.T*.9&&f.rl<=.10&&f.lp<=0&&f.inv<=0&&dist(b.p,f.p)<3.4){f.why='一斉射';f.hurt(1,b.p);f.why=null;return true}}if(b.arc){const u=sat(b.t/b.T);b.p[1]+=b.arc*4*u*(1-u)}
 for(const w of g.walls)if(w.t>.10&&b.p[0]<w.x+16&&(b.pp?.[0]??b.p[0])>w.x-16&&b.p[1]<wtop(w,b.p[2])){w.c++;f.gain(.012);if(w.c<9||w.c%4===0)f.emit('wallhit',{p:b.p.slice()});return true}
 if(b.sc&&dist(b.p,f.p)<13){f.emit('col',{p:[b.p[0],height(b.p[0],b.p[2],G),b.p[2]],sh:1});return true}/* 空母の一斉射は大口径。まともに受けると2つ減る。回避と宙返りは共通の決まりのまま */if(b.lv&&b.t>b.T*.8&&f.rl<=.10&&f.lp<=0&&f.inv<=0&&dist(b.p,f.p)<3.4){f.why='一斉射';f.hurt(b.hv,b.p);f.why=null;return true}
 const h=height(b.p[0],b.p[2],G);if(b.p[1]<h-.6&&dist(b.p,f.p)>14){if(b.sh||f.r()<.6){f.emit('col',{p:[b.p[0],h,b.p[2]],sh:b.sh?1:0});foam(f,b.p,b.sh?15:8,.9)}g.sv++;return true}return false}
// 自分の弾も波を抜けない。大波の腹へ溜め弾を当てれば壁になる
export function block(f,b){const G=f.g_.G,h=height(b.p[0],b.p[2],G);if(b.k===3){if(b.t-b.dl<.7||!b.tg){if(b.p[1]<h+1.5){b.p=[b.p[0],h+1.5,b.p[2]];if(b.v[1]<0)b.v=[b.v[0],Math.abs(b.v[1])*.3,b.v[2]]}return false}if(b.p[1]<h+2&&b.p[1]>h-7){b.p=[b.p[0],h+2,b.p[2]];return false}return b.p[1]<h-7}
 if(b.p[1]>=h-.4)return false;if(b.k!==1&&f.r()<.5){f.emit('pit',{p:[b.pp[0],h,b.pp[2]]})}return true}
export function blow(f,p,r,why,V){if(r>30&&why===2)strike(f,p,r,'charge')}
export function laser(f,z,at,dt){const g=f.g_,G=g.G;z.wt=(z.wt||0)-dt;if(z.wt>0)return;z.wt=.09;for(let k=40;k<760;k+=14){const q=mad(z.p,z.d,k),h=height(q[0],q[2],G);if(q[1]<h){f.emit('lzsea',{p:[q[0],h,q[2]]});foam(f,q,14,1);if(strike(f,q,26,'beam'))z.wt=.35;return}}}
// 竜巻: 近づくほど吸い寄せ、芯に入ると打ち上げられて傷む
export function spouts(f,dt){const g=f.g_;while(g.ti<SPOUTS.length&&SPOUTS[g.ti][0]<f.s+2600){const[s,l,r]=SPOUTS[g.ti++];if(s<f.s-50)continue;const T={s,l,r,p:f.P(s,l,0),t:0,id:f.id++};g.T.push(T);for(let i=0;i<5;i++)f.unit('skiff',{m:'orb',T,i,n:5,a:i*1.2566,on:false,hp:8})}
 let ex=0,ey=0,k0=0;for(const T of g.T){T.t+=dt;const l=T.l+9*Math.sin(T.t*.31+T.s);T.p=f.P(T.s,l,0);const ds=T.s-f.s;T.ds=ds;if(ds<-500){T.gone=1;continue}if(Math.abs(ds)>330||f.mode!=='rail')continue;const k=smooth(330,60,Math.abs(ds)),dl=l-f.l,far=Math.abs(dl);ex+=Math.sign(dl)*k*lerp(24,10,sat(far/70));k0=Math.max(k0,k*sat(1.3-far/70));
   if(!T.w&&ds<330&&ds>0){T.w=1;f.emit('spoutin',{p:T.p.slice()})}
   if(!T.hit&&Math.abs(ds)<T.r*.8&&far<T.r*.62&&f.phase==='play'){T.hit=1;f.why='竜巻';f.hurt(1,f.p);f.why=null;f.kv=60;f.emit('spouthit',{p:f.p.slice()})}}
 g.T=g.T.filter(T=>!T.gone);g.pull=k0;f.kv=damp(f.kv||0,0,2.2,dt);f.ex=[ex,f.kv]}
// 竜巻に吸われて回る小型艇
export const orb=(f,e,dt)=>{const T=e.T;if(T.gone){e.gone=1;return null}const w=e.a+e.t*(1.25-.1*e.i),r=T.r*(1.9+.35*e.i),y=16+e.i*17+5*Math.sin(e.t*1.3+e.i),p=[T.p[0]+Math.cos(w)*r,y,T.p[2]+Math.sin(w)*r];e.on=T.ds<760&&T.ds>20;const ds=T.ds;f.rc=[ds,T.l,y-36];f.put(e,p,dt);e.roll=.9;if(e.on&&ds<520&&!(e.i%2)&&!e.shot&&f.tp!=='谷'){if((e.gw=(e.gw??f.r()*1.4)-dt)<=0){e.shot=1;f.shoot(p,1.7,4*(f.r()-.5),4*(f.r()-.5))}}return null};
