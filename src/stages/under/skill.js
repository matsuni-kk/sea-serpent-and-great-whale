// 検査と題名画面の自動の手に、地下だけの判断を足す: 灯す → 寄るのを待つ → 溜めて割る。体当たりをよける
import{dist,clamp}from'../../math.js';import{around}from'./crystal.js';
const USE={初めて:.12,下手:.45,普通:.85,上手:1},ENV=globalThis.process?.env||{};
export function hand(b,f,dt,O){const G=f.g_,k=b.k,r=b.r;b.n_??=Object.keys(USE).find(n=>n===b.nm)||null;const sp=k.sp,use=b.use??(ENV.NOCRY?0:k.sp<1.1?USE.初めて:k.sp<1.5?USE.下手:k.sp<2.2?USE.普通:USE.上手);b.cw=(b.cw??1)-dt;b.ce=(b.ce||0)-dt;
 // 噛みつき・跳びかかりをよける。腕前ぶんの割合だけ気づく
 if(b.av<=0)for(const e of f.E){const T=e.dv?e.dv.t:e.a==='leap'?e.at:e.go?e.go.t:-1;if(T<k.rt*.55||T>.82||b.sn.has('b'+e.id))continue;b.sn.add('b'+e.id);if(r()>k.av)continue;if(r()<k.ro&&f.rcd<=0){b.rw=Math.max(0,.86-T);break}b.av=Math.max(.3,1.02-T);const g=f.lim(),c=(f.l+g[0])/(g[0]+g[1])*2-1;b.ax=c>.3?-.9:c<-.3?.9:r()<.5?-.9:.9;b.ay=(r()-.5)*1.3;break}
 if(f.X&&b.sn.size>4000)b.sn.clear();
 const see=q=>{const s=f.proj(q.p);return s&&s[2]>45&&Math.abs(s[0])<.92&&Math.abs(s[1])<.9?s:null},cnt=q=>{let n=0;for(const e of f.E)if(!e.own&&e.hp>0&&e.k!=='mine'&&dist(e.p,q.p)<44)n++;return n};
 if(!b.cq&&b.cw<=0&&f.phase==='play'&&b.av<=0&&!f.beam&&use>0){b.cw=.22+k.th*.6;if(r()<use){let best=null,m=0;const X=f.X,g=f.E.filter(e=>e.k==='gnat'&&e.hp>0&&!e.dv).length,lk=f.E.filter(e=>e.k==='lurk'&&e.hp>0&&e.a==='hide'&&e.q0.s-f.s<620).length;
   for(const[q,c]of around(f)){if(c.st>1)continue;const s=see(q);if(!s||s[2]>470)continue;const ds=q.ring?200:q.s-f.s;if(ds<95)continue;const n=c.st===1?cnt(q):0;let v=0,md='brk';
    if(q.ring){const up=X&&(X.act==='peek'&&!(X.wk>0)&&X.t<1.5||X.act==='beam'&&X.m!=='out')&&X.stn<9&&dist(q.p,X.ex)<100;if(up)v=6;else if(!c.st&&g>=3){v=1.5;md='lit'}else if(n>=4)v=2}
    else if(c.st===1&&n>=3&&(f.t-c.lt>.5))v=2+n*.4;else if(!c.st&&(g>=3||lk>=2)&&!G.lit.length&&ds>130){v=1.6+(ds>180&&ds<320?.5:0);md='lit'}
    if(v>m){m=v;best=[q,md]}}
   if(best){b.cq=best[0];b.cm=best[1];b.ct_=0;b.ch_=k.er*(r()-.5)*.6}}}
 if(b.cq){const q=b.cq,c=G.c[q.i],s=see(q);b.ct_+=dt;if(!s||c.st>1||b.cm==='lit'&&c.st===1||b.ct_>(b.cm==='lit'?1.1:1.9)||b.av>0||f.beam){b.cq=null}
  else{const ox=b.ox??b.x,oy=b.oy??b.y;let hold=b.cm==='brk'&&f.ch<1;const tx=s[0]+b.ch_*.5,ty=s[1]+b.ch_*.5,dx=(tx-ox)*1.78,dy=ty-oy,d=Math.hypot(dx,dy),m=Math.min(d,sp*dt*2);b.x=ox+(d>1e-4?dx/d*m/1.78:0);b.y=oy+(d>1e-4?dy/d*m:0);O.x=b.x;O.y=b.y;O.fire=true;O.ms=false;if(b.cm==='brk'&&f.ch>=1&&d<.09+k.er*.4){O.fire=false;b.cq=null;b.cw=.5}void hold}}
 // 顔を出す前から溜めておく
 if(f.X?.act==='dig'&&!b.cq&&use>.3)O.fire=true;
 b.ox=b.x;b.oy=b.y;O.roll=O.roll||false;return O}
