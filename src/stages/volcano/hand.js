// 検査と題名画面の自動の手に、火山だけの判断を足す: 列の先の割れ目を撃ち抜く・立った柱をよける・溶岩の幕の切れ目を広げてくぐる・火の玉をよける
import{dist,clamp}from'../../math.js';import{around}from'./vent.js';
const USE={初めて:.14,下手:.45,普通:.85,上手:1},ENV=globalThis.process?.env||{};
export function hand(b,f,dt,O){const G=f.g_,k=b.k,r=b.r,sp=k.sp,use=b.use??(ENV.NOVENT?0:sp<1.1?USE.初めて:sp<1.5?USE.下手:sp<2.2?USE.普通:USE.上手);b.cw=(b.cw??1)-dt;const X=f.X,co=f.mode==='rail'?f.co(f.s)[0]:0;
 // 前に立つ柱・石の柱をよける
 if(f.mode==='rail'&&b.av<=0)for(const[q,c]of around(f)){if(c.st<1||c.st===4)continue;const ds=q.s-f.s;if(ds<15||ds>90+k.rt*260||b.sn.has('v'+q.i))continue;const l=q.l-f.co(q.s)[0],d=f.l-l;if(Math.abs(d)>15)continue;b.sn.add('v'+q.i);if(r()>.35+k.av*.68)continue;const g=f.lim();b.av=clamp(ds/(f.vs||150)+.1,.3,1.1);const to=d>=0?l+21:l-21,x=to>g[1]-2?l-21:to<-g[0]+2?l+21:to;b.ax=clamp(x/(x>0?g[1]:g[0]),-1,1)/1.2;b.ay=clamp(f.cy,-.5,.5);break}
 if(X)for(const o of X.bol){if(b.sn.has('o'+o.id)||o.t<k.rt*.7)continue;b.sn.add('o'+o.id);if(r()>k.av||Math.abs(o.l-f.l)>15)continue;b.av=Math.max(.3,o.T-o.t+.1);b.ax=o.l>f.l&&f.l>-14||f.l>14?-.9:.9;b.ay=0}
 const see=p=>{const s=f.proj(p);return s&&s[2]>40&&Math.abs(s[0])<.94&&Math.abs(s[1])<.93?s:null};
 // 溶岩の幕: 切れ目へ向けて撃ち、中をくぐる
 const gt=G.gate?.find(g=>g.s>f.s&&g.s-f.s<460);if(gt&&f.mode==='rail'&&b.av<=0&&r()<.5+use*.5||b.gt_===gt&&gt){b.gt_=gt;const p=f.P(gt.s,gt.l-f.co(gt.s)[0],4),s=see(p);const g=f.lim(),l=gt.l-f.co(gt.s)[0];if(gt.s-f.s<240||!s){O.x=clamp(l/(l>0?g[1]:g[0]),-1,1)/1.2+(r()-.5)*k.er*.2;O.y=O.y*.6}else{O.x=s[0];O.y=s[1]}const ox=b.ox??b.x,m=sp*dt*1.4;b.x=O.x=clamp(O.x,ox-m,ox+m);O.fire=true;b.ox=b.x;b.oy=b.y;return O}else b.gt_=null;
 // 列の先の割れ目
 if(!b.cq&&b.cw<=0&&f.phase==='play'&&b.av<=0&&!f.beam&&use>0){b.cw=.2+k.th*.6;if(r()<use){let best=null,m=0;for(const[q,c]of around(f)){if(c.st)continue;const s=see(q.p);if(!s)continue;let v=0;if(q.ring){if(c.hl&&!(X?.heat>0))v=5}else{const ds=q.s-f.s;if(ds<235||ds>640)continue;for(const e of f.E){if(e.own||e.hp<=0||!e.rc)continue;const l=e.rc[1]+co,D=e.rc[0];if(Math.abs(l-q.l)<15&&D<ds-20&&D>ds-330)v+=e.armor?(e.hot>0?0:5):1}if(v<3)v=0;else v+=1-Math.abs(ds-380)/400}if(v>m){m=v;best=q}}if(best){b.cq=best;b.ct_=0;b.ch_=k.er*(r()-.5)*.5}}}
 if(b.cq){const q=b.cq,c=G.c[q.i],s=see(q.p);b.ct_+=dt;if(!s||c.st||b.ct_>1.7||b.av>0||f.beam){b.cq=null}else{const ox=b.ox??b.x,oy=b.oy??b.y,dx=(s[0]+b.ch_-ox)*1.78,dy=s[1]+b.ch_*.6-oy,d=Math.hypot(dx,dy),m=Math.min(d,sp*dt*2);b.x=ox+(d>1e-4?dx/d*m/1.78:0);b.y=oy+(d>1e-4?dy/d*m:0);O.x=b.x;O.y=b.y;O.ms=false;O.fire=!(f.ch>=1&&d<.12)}}
 b.ox=b.x;b.oy=b.y;return O}
