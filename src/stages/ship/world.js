// 艦内：隔壁と炉心。核の仕掛けは減圧 — 縞の枠を割ると敵も弾も宇宙へ吸い出されるが、自機も引かれ、前の隔壁が閉まり始める
import{trackField,at}from'../track.js';import{sat,clamp,lerp,smooth,damp,add,sub,mul,mad,norm,len,dist,dot,cross,qlook}from'../../math.js';import{K}from'../../fight.js';
import{course,sect,wallL,T,S_,HALL,HR,PANES,DOORS,ESC,PARK,BELT,GUNS,FUEL,AREAS,BASE,RAIL,PIPES}from'./plan.js';import{AR,core,coreBlock,hitVent,canAt,canOut,rimHit}from'./core.js';
const ENV=globalThis.process?.env?.SHIP_BOT||'use';
export const DEC={T:3.2,pull:95,combo:1.6,doorAt:1.2,doorT:2.5,gap:.35,gap2:.28,reach:300}; // 減圧の長さ・引く速さ・続けて割った時の倍率・隔壁が動き出すまで・閉まる時間・残るすき間
const PUSH=7.6; // 盾の壁が、撃つのをやめて押し寄せるまでの秒
const SMALL=new Set(['drone','guard','int','crab','weld']);
// 隔壁機: 扉の半幅・半分の高さ・光る縁の太さ・縁が灯るまでの秒・突っ込むまでの秒   溶接機: ふくらむ秒・跳ぶ間隔
export const RAM={Z:1.7,w:18,h:9.5,gap:5.6,on:1.5,go:5.2},WELD={sw:1.35,hop:1.95};
const wrap=d=>d-Math.round(d/6.28318531)*6.28318531;
// ---- 減圧 ----
function brk(f,q,o={}){const g=f.g_;if(q.open)return;q.open=1;q.e&&(q.e.gone=1);const run=g.dec.some(d=>d.t<2.8&&!d.auto),k=run?DEC.combo:1,d={q,s:q.s,sd:q.sd,v:q.v,p:q.p,t:0,k:o.auto?.4:k,auto:!!o.auto,V:f.vol(),n:0,took:new Set()};d.V.w=1.6;g.dec.push(d);g.cnt++;if(!o.auto)g.brks++;
 const D=g.door[q.d];if(D&&D.t===undefined){D.t=-DEC.doorAt*(run?.7:1);D.T=DEC.doorT/(run?1.3:1);D.min=o.auto?.62:run?DEC.gap2:DEC.gap;D.by=d;if(D.ty==='lr')D.c=o.auto?0:-q.sd*.40}
 f.emit('dec',{p:q.p,q,k,auto:!!o.auto,sd:q.sd});f.stop(0,0,'breach_')}
// 穴の近くの敵を引きはがす。敵は今の場所から穴へ、加速しながら飛ぶ
function suck(f,d,dt){for(const e of f.E){if(e.own||e.hp<=0||e.gone||e.m==='suck'||!SMALL.has(e.k)||d.took.has(e))continue;const r=e.rc;if(!r||r[0]<-20)continue;const x=Math.abs(f.s+r[0]-d.s);if(x>DEC.reach*(d.auto?1:Math.min(1,.45+d.t*.5)))continue;d.took.add(e);e.m0=e.m;e.m='suck';e.d=d;e.u=-(.12+x*.0016+f.r()*.22);e.r0=r.slice();e.w=(f.r()-.5)*9;e.turn=1;e.rad=.1;e.dv=null;f.emit('grab',{p:e.p.slice(),e})}
 const H=d.p;f.B=f.B.filter(b=>{if(dist(b.p,H)>340)return true;f.g_.sk.push({p:b.p.slice(),v:mul(b.r0?f.f:b.v,b.r0?-40:1),t:0,to:H});return false})}
// 自機が引かれる強さ
const pull=(f,d)=>{const ds=d.s-f.s,e=smooth(0,.3,d.t)*(1-smooth(2.3,DEC.T,d.t));return DEC.pull*d.k*e*(.30+.70*Math.exp(-(((ds-20)/(ds<0?95:190))**2)))*(d.q.far?.55:1)};
function decs(f,dt,I){const g=f.g_;f.ex=[0,0];g.pull=0;for(const d of g.dec){d.t+=dt;if(d.t<2.6)suck(f,d,dt);if(I&&I.x*d.sd<-.25)d.rs=(d.rs||0)+dt; // 逆へ舵を切っていた時間
const F=pull(f,d),ds=d.s-f.s;f.ex[0]+=d.sd*F;f.ex[1]+=clamp((d.v-f.h)/30,-1,1)*F*.4;g.pull=Math.max(g.pull,F/DEC.pull);
  // 穴の縁
  if(!d.rim&&ds<8){d.rim=1;if(d.rs>.4)g.nr=0;if(!d.q.far&&!d.auto&&d.t<DEC.T&&f.phase==='play'){const L=f.lim(d.s),c=(d.sd>0?L[1]:L[0])-d.sd*f.l;if(c<8&&Math.abs(f.h-d.v)<d.q.H+7)rimHit(f,d.rs>.4,d.p)}}}
 for(const d of g.dec)if(d.t>2.6&&!d.end){d.end=1;f.emit('decend',{p:d.p,n:d.n,auto:d.auto})}g.dec=g.dec.filter(d=>d.t<DEC.T+2.2);for(const b of g.sk){b.t+=dt;const w=sub(b.to,b.p);b.v=add(mul(b.v,Math.exp(-3*dt)),mul(norm(w),(160+620*b.t)*dt*2.2));b.p=mad(b.p,b.v,dt);if(len(w)<16||b.t>1.6)b.gone=1}g.sk=g.sk.filter(b=>!b.gone)}
// ---- 隔壁 ----
// すき間 1=全開。動き出しは重く、終わりは速い
export const gapOf=D=>D.t===undefined||D.t<=0?1:D.shut?Math.max(0,D.shut):lerp(1,D.min,Math.pow(sat(D.t/D.T),1.35));
// すき間の範囲(自機の座標)。[下限,上限]
export function doorBand(f,D){const L=f.lim(D.s),a=D.ty==='lr'?L[0]+7:L[2]+7,b=D.ty==='lr'?L[1]+7:L[3]+7,m=(b-a)/2+D.c*(a+b)/2,h=(a+b)/2,g=gapOf(D),c=lerp((b-a)/2,m,1-g);return[Math.max(-a,c-h*g),Math.min(b,c+h*g)]}
function doors(f,dt,ps){const g=f.g_;for(const D of g.door){if(D.esc&&D.t===undefined&&f.mode==='rail'&&D.s-f.s<430&&D.s>f.s){D.t=0;D.T=2.1;D.min=.36;f.emit('dwarn',{p:f.P(D.s,0,0),D})}
  if(D.t===undefined)continue;const t0=D.t;D.t+=dt;if(D.jam){D.min=damp(D.min,.68,5,dt);D.c=damp(D.c,D.c>0?.12:-.12,5,dt)}if(!D.esc&&t0<=-.6&&D.t>-.6||t0===-DEC.doorAt*.7&&!D.w){D.w=1;f.emit('dwarn',{p:f.P(D.s,0,0),D})}if(t0<=0&&D.t>0)f.emit('dmove',{p:f.P(D.s,0,0),D});
  if(D.pass){D.shut=Math.max(0,D.shut-dt*1.1);if(D.shut<=0&&!D.bang){D.bang=1;f.emit('dshut',{p:f.P(D.s,0,0),D});for(const d of g.dec)if(d.q.d===D.i)d.t=Math.max(d.t,2.6);const V=f.vol();for(const e of f.E)if(!e.own&&e.hp>0&&!e.gone&&e.m==='tail'&&!e.ov)f.damage(e,99,V,e.p)}continue}
  if(f.mode==='rail'&&ps<D.s&&f.s>=D.s){D.pass=1;D.shut=gapOf(D);const[a,b]=doorBand(f,D),x=D.ty==='lr'?f.l:f.h,M=D.ty==='lr'?4.2:2.4;if(f.phase==='play'&&(x<a+M||x>b-M)){f.why='隔壁';f.hurt(1,f.P(D.s,D.ty==='lr'?(x<a+M?a:b):f.l,D.ty==='lr'?f.h:(x<a+M?a:b)));f.why=null}else if(D.shut<.6){f.score+=300;f.emit('dpass',{p:f.p.slice(),g:D.shut})}}}}
// ---- 割れる物・固定の敵を、近づいたら置く ----
function place(f){const g=f.g_,s=f.s;
 while(g.pi<PANES.length&&PANES[g.pi].s<s+1000){const q=g.pane[g.pi++];if(q.s<s+40)continue;const W=wallAt(f,q.s,q.v);q.p=f.P(q.s,q.sd*(W+1),q.v);if(!q.auto)q.e=f.unit('pane',{m:'pane',q,hp:200,rad:q.far?17:10,p:q.p.slice()});else q.e=null}
 while(g.ki<PARK.length&&PARK[g.ki].s<s+900){const o=PARK[g.ki++];if(o.s<s+60)continue;f.unit('park',{m:'park',o,g:g.pg,sd:o.sd,p:f.P(o.s,o.l,o.v),go:o.s-150-f.r()*120-(o.r?0:40)})}
 while(g.gi<GUNS.length&&GUNS[g.gi].s<s+900){const o=GUNS[g.gi++];if(o.s<s+60)continue;f.unit('turret',{m:'turret',o,p:f.P(o.s,o.l,o.v),cd:.5+f.r()})}
 while(g.fi<FUEL.length&&FUEL[g.fi].s<s+900){const o=FUEL[g.fi++];if(o.s>s+60)f.unit('fuel',{m:'still',o,p:f.P(o.s,o.l,o.v)})}
 while(g.wi<PIPES.length&&PIPES[g.wi].s<s+430){const o=g.pipe[g.wi++];if(o.s<s+130||f.tp==='谷'||f.tp==='片付け')continue;f.unit('weld',{m:'weld',o,sd:o.sd,p:f.P(o.s,o.sd*(o.W-3),o.v)})}
 for(const[i,b]of BELT.entries()){if(s<b.a-900||s>b.b+40)continue;const G=g.belt[i];G.x-=34*f.dt_;while(G.n*26+G.x<Math.min(b.b,s+760)-b.a){const u=b.a+G.n*26+G.x;G.n++;if(u>s+70)f.unit('ammo',{m:'ammo',b,p:f.P(u,b.l,b.v),s:u})}}}
const wallAt=(f,s,v)=>{const m=f.C.main,i=clamp(Math.round(s/8),0,m.N-1);return wallL(m.t[i],v,m.w[i],m.c[i])};
const put=(f,e,ds,l,v)=>{f.rc=[ds,l,v];e.rc=f.rc;e.p=f.P(f.s+ds,l,v)};
// 敵の並び方。天井と床に食い込まないよう、艦内用に作る
const think={
 // 縦一列で前から来て、くねりながら前に居座る
 file(f,e,dt){const u=Math.max(0,e.t-e.i*.16);if(e.i%2)f.gun(e,u,[2.5+e.i*.08,4.7+e.i*.08]);return[92+e.i*7+430*Math.exp(-1.9*u),e.sd*42*Math.sin(u*1.05+.5),5+13*Math.cos(u*.85)+(u>6.4?(u-6.4)**2*6:0),7.6+e.i*.05]},
 // 壁を伝ってらせんに回る
 spin(f,e,dt){const u=e.t,a=e.a+u*.85*e.sd,r=lerp(1.25,.82,smooth(0,1.6,u));if(e.i%2)f.gun(e,u,[2.8+e.i*.1,5.2+e.i*.1]);return[98+(e.i%2)*12+360*Math.exp(-1.8*u),Math.cos(a)*50*r,5+Math.sin(a)*19*r,7.6]},
 // 盾の壁。前へ立ちはだかり、順に撃つ
 phal(f,e,dt){const c=e.i%3-1,r=e.i/3|0,u=e.t,k=Math.max(0,u-PUSH-.9);if((e.cd=(e.cd??2.4+r*.95)-dt)<=0&&u<PUSH-.4&&!e.turn){e.cd=1.9;const h=Math.min(1,world.heat(f)*1.9);if(f.r()<h)f.shoot(e.p,1.45,c*5+(f.r()-.5)*4,(f.r()-.5)*5)}if(u>PUSH&&!e.ps){e.ps=1;if(!e.i||!f.E.some(q=>q.g===e.g&&q!==e&&q.ps))f.emit('push',{p:e.p.slice()})}const ds=lerp(520,112,smooth(0,2.3,u))+(k>0?0:14*smooth(PUSH,PUSH+.9,u))-(k?14*0+150*k*k+40*k:0);if(ds<-34){e.gone=1;f.lost(e);return}return[ds,(c*26+(k?0:1)*7*Math.sin(u*.55))*1.15,-6+r*17+(k?0:2*Math.sin(u*.8+e.i)),99]},
 // 棚の機体。近づくと発進し、前へ出て撃つ。発進前に壊すと隣へうつる
 park(f,e,dt){const o=e.o,ds=o.s-f.s;if(!e.up){if(f.s<e.go){put(f,e,ds,o.l,o.v);if(ds<-30)e.gone=1;return}e.up=e.t;e.f0=ds;f.emit('launch',{p:e.p.slice()})}const u=e.t-e.up,k=smooth(.25,1.8,u),j=e.id%5-2;if(e.rc0===undefined){e.rc0=[ds,o.l,o.v];e.tg=[104+(e.id%3)*18,j*13,2+(e.id*7%4)*6]}if((e.cd=(e.cd??1.1+f.r()*1.0)-dt)<=0&&u<5&&f.E.filter(q=>q.up).length<14){e.cd=2.2;if(f.r()<Math.max(world.heat(f),f.shield>3?.55:0))f.shoot(e.p,1.6,(f.r()-.5)*8,(f.r()-.5)*6)}const q=Math.max(0,u-5.2);f.rc=[lerp(e.rc0[0]-Math.min(u,.4)*60,e.tg[0],k)+q*q*170,lerp(o.l-o.sd*22*smooth(0,.5,u),e.tg[1]+9*Math.sin(u*1.3+e.id),k),lerp(o.v,e.tg[2]+5*Math.sin(u*1.7+e.id),k)+q*q*8];f.put(e,f.P(f.s+f.rc[0],f.rc[1],f.rc[2]),dt);if(u>7){e.gone=1;f.lost(e)}},
 // 整備用のカニ: 天井の2本のレールに並んで走ってきて、先頭から順に手を離して落ちてくる。撃たない
 rail(f,e,dt){const R=RAIL.find(r=>f.s<r.b-300)||RAIL.at(-1),c=e.i>>1,sd=e.i%2?1:-1,u=Math.max(0,e.t-c*.10-(e.i%2)*.05);if(!e.i&&!e.in){e.in=1;f.emit('crabin',{p:f.P(f.s+400,0,R.v)})}
  if(!e.fall){if(e.t>4.7+e.i*.27&&e.rc){e.fall={t:0,r:e.rc.slice()};f.emit('crabgo',{p:e.p.slice()})}else{put(f,e,84+c*14+430*Math.exp(-1.9*u)+3.5*Math.sin(e.t*2.3+e.id*1.7),sd*R.l,R.v-4.4);return}}
  const q=e.fall;q.t+=dt;if(!q.to&&q.t>.4){const o=f.off(0,0);q.to=[f.l+f.vl*.35+o[0],f.h+f.vh*.35+o[1]]}const k=sat((q.t-.4)/1.2),r=q.r;put(f,e,lerp(r[0],-44,k*(.62+.38*k)),q.to?lerp(r[1],q.to[0],smooth(0,.8,k)):r[1],(q.to?lerp(r[2],q.to[1],smooth(0,.78,k)):r[2])+2.2*Math.sin(3.14*sat(q.t/.4)));if(k>=1){e.gone=1;f.lost(e)}},
 // 隔壁機: 上下の厚い扉を盾に、自機の正面へ寄せてから突っ込む。扉が開いている間だけ、間の光る継ぎ目に弾が通る。割れば扉が上下へ飛び、真ん中を抜けられる
 ram(f,e,dt){const u=e.t,k=Math.max(0,u-RAM.go);if(!e.sm){e.sm=f.unit('seam',{m:'seam',r:e,p:e.p.slice()});e.op=e.ov=0;e.l=clamp(f.l,-20,20);e.hid=1;e.on=false;e.rad=-5;f.emit('ramin',{p:f.P(f.s+420,e.l,4)})}
  // 開く→閉じる→開いたまま突っ込む。開く直前は0.35秒、扉が強く締まって震える
  const go=u>RAM.on&&u<3.3||u>3.9;e.sq=go?0:Math.max(smooth(RAM.on-.35,RAM.on-.2,u)*(u<RAM.on?1:0),smooth(3.55,3.7,u));e.ov+=(((go?1:-.10*e.sq)-e.op)*15*15-2*.42*15*e.ov)*dt;e.op=Math.max(-.12,e.op+e.ov*dt);if(go&&!e.gw){e.gw=1;f.emit('ramop',{p:e.p.slice()})}if(!go)e.gw=0;
  if(u>1&&!k)e.l+=clamp(clamp(f.l,-28,28)-e.l,-1,1)*13*dt;if(k&&!e.goes){e.goes=1;f.emit('ramgo',{p:e.p.slice()})}
  const d0=e.rc?.[0],ds=lerp(520,142,smooth(0,1.9,u))-74*smooth(1.9,RAM.go-.6,u)+12*smooth(RAM.go-.6,RAM.go,u)-60*k-210*k*k;put(f,e,ds,e.l,4+1.2*Math.sin(u*1.3+e.id));
  if(d0>0&&ds<=0&&f.phase==='play'&&f.lp<=0&&!(f.rl>.10)&&Math.abs(f.l-e.l)<RAM.w+2.4&&Math.abs(f.h-e.rc[2])<RAM.h+RAM.gap*Math.max(0,e.op)+2){f.why='隔壁機';f.hurt(1,f.p.slice());f.why=null}
  if(ds<-40){e.gone=1;f.lost(e)}},
 seam(f,e){const r=e.r;if(r.gone||!r.rc){e.gone=r.gone?1:0;return}put(f,e,r.rc[0]-2.5,r.rc[1],r.rc[2]);e.on=r.op>.45;e.rad=r.rc[0]<34||!e.on?.1:9},
 // 溶接機: 配管の継ぎ手がふくらみ、蒸気を噴いてから飛び出す。壁から壁へ跳び、着地するたびに首の先が光って1発撃つ
 weld(f,e,dt){const o=e.o,ds=o.s-f.s;if(!e.out){e.rc=null;if(!o.sw)f.emit('swell',{p:e.p.slice(),o});o.sw=Math.min(1,o.sw+dt/WELD.sw);if(o.sw>=1&&ds<245&&ds>110){e.out=e.t;e.hp=e.max=8;o.st=1;f.emit('burst_',{p:e.p.slice(),o})}else{if(ds<-20)e.gone=1;return}}
  const u=e.t-e.out,j=Math.min(3,u/WELD.hop|0),q=u-j*WELD.hop,a=smooth(0,.62,q),s0=o.sd*(j%2?-1:1),V=i=>i<0?o.v:9+7*Math.sin(i*2.4+e.id),v=lerp(V(j-1),V(j),a)+9*Math.sin(3.1416*a),x=Math.max(0,u-WELD.hop*3),d=lerp(ds,86+(e.id%2)*15,smooth(0,.95,u))+x*x*230,W=l=>Math.min(43,wallAt(f,f.s+d,l)-5);
  put(f,e,d,x>0?s0*W(v):lerp(s0*(j?W(v):o.W-3),-s0*W(v),a),v);e.j=j;e.q_=q;e.a_=a;e.wl=a<.5?s0:-s0;
  if(j<3&&q>1.35&&e.shj!==j){e.shj=j;if(f.tp!=='谷'&&f.r()<.25+world.heat(f)){e.sf=e.t;f.shoot(e.p,1.5,(f.r()-.5)*7,(f.r()-.5)*5)}}if(u>WELD.hop*3+1.2){e.gone=1;f.lost(e)}},
 // 天井と壁の砲台
 turret(f,e,dt){const o=e.o,ds=o.s-f.s;put(f,e,ds,o.l,o.v);if(ds<-20){e.gone=1;return}if(ds<430&&ds>95&&(e.cd-=dt)<=0){e.cd=1.5;e.sf=e.t;if(f.r()<.35+world.heat(f))f.shoot(e.p,1.45,(f.r()-.5)*7,(f.r()-.5)*5)}},
 // 流れる弾薬箱
 ammo(f,e,dt){e.s-=34*dt;const ds=e.s-f.s;put(f,e,ds,e.b.l,e.b.v);if(ds<-20||e.s<e.b.a-10)e.gone=1},
 still(f,e,dt){const o=e.o,ds=o.s-f.s;put(f,e,ds,o.l,o.v);if(ds<-20)e.gone=1},
 can(f,e){canAt(f,e)},
 pane(f,e,dt){e.p=e.q.p.slice();e.rc=null;if(e.q.s<f.s-30)e.gone=1},
 // 吸い出される
 suck(f,e,dt){const d=e.d;e.u+=dt/(.62+e.r0[0]*.0012);const u=sat(e.u),k=u*u*(1.6-.6*u),a=f.P(f.s+e.r0[0],e.r0[1],e.r0[2]),b=mad(d.p,norm(sub(d.p,f.P(d.s,0,d.v))),74*k);e.p=[0,1,2].map(i=>lerp(a[i],b[i],k));e.p[1]+=5*Math.sin(u*7+e.id)*(1-k);e.rc=[e.r0[0],0,0];e.sp=(e.sp||0)+e.w*dt*(1+3*u);if(e.u>=1){d.V.w=.7;d.n++;f.emit('out',{p:e.p.slice(),n:d.n,k:e.k});f.damage(e,999,d.V,e.p)}},
 // 炉のまわりへ下から上がってきて、炉と自機の間を横に流れる(円形戦)
 orbit(f,e,dt){const u=e.t-e.i*.14,q=Math.max(0,u),k=smooth(0,1.5,q),a=q*.62*e.sd+e.i*1.047;if(e.i%3===0)f.gun(e,u,[3.2]);return[128+(e.i%2)*20,Math.sin(a)*62,lerp(-88,10+Math.cos(a*1.3)*22,k)+(q>7.2?(q-7.2)**2*60:0),8.6+e.i*.14]},
 // 弁へ吸い出される
 sucv(f,e,dt){e.u+=dt/1.05;const u=sat(e.u),k=u*u*(1.6-.6*u);e.p=[0,1,2].map(i=>lerp(e.w0[i],e.to[i],k));e.p[1]+=6*Math.sin(u*7+e.id)*(1-k);e.rc=null;e.sp=(e.sp||0)+e.w*dt*(1+3*u);if(e.u>=1){const V=f.vol();V.w=.7;f.emit('out',{p:e.p.slice(),n:1,k:e.k});f.damage(e,999,V,e.p)}},
 dead(){}};
// 盾持ち: 正面からの弾は弾く。溜め撃ちは半分、ビームは4割だけ通る
const PASS=[.0,.5,.0,.4,.12];
// 縞の枠と排気弁は「割ろうとした時だけ」割れる。溜め撃ちの直撃・ビームを当て続ける・通常弾を集める の3通り。
// ミサイルは自分で的を探すので、うっかり割れないように捕まえさせない。爆風と流れ弾でも割れない
const HARD=e=>e?.k==='pane'||e?.k==='vent',NEED=12,SHELL=.22,BARE=1.1; // 炉へ通る割合。SHELL: 弁を開けていない時 BARE: 開けてむき出しの時
function guards(f,dt){for(const v of f.ev){if(v.t!=='hit')continue;const e=v.e;if(e?.k==='guard'&&!e.turn&&e.hp<e.h0){e.hp=e.h0-(e.h0-e.hp)*PASS[v.k_];v.t='tink';v.sh=1;e.shf=1}
  if(HARD(e)&&!v.seen){v.seen=1;const n=e.max-e.hp;e.crk=(e.crk||0)+(v.k_===1&&n>=9.9?NEED:v.k_===0?1:0);e.hp=e.max;if(v.k_===4||v.k_===1&&n<9.9)v.t='tink'}}
 const C=f.X?.core;if(C&&C.hp>0){if(C.h0!==undefined&&C.hp<C.h0)C.hp=C.h0-(C.h0-C.hp)*(f.X.ex>0?BARE:SHELL);C.h0=C.hp}
 for(const e of f.E){if(e.k==='guard')e.h0=e.hp;if(HARD(e)&&e.on){e.hp=e.max;if(e.crk>=NEED&&!e.used){e.used=1;e.crk=0;e.k==='vent'?hitVent(f,e):brk(f,e.q)}else e.crk=Math.max(0,(e.crk||0)-2.6*dt)}}}
// 隔壁機の扉が弾をはじく。開いた隙間に入った弾は継ぎ目へ通す
function plate(f,b){for(const e of f.E){if(e.k!=='ram'||e.hp<=0||e.gone||!e.rc||!e.sm)continue;const d=e.rc[0]-2,a=f.inv_(b.pp),c=f.inv_(b.p);if(a[0]>d||c[0]<d)continue;const k=(d-a[0])/Math.max(c[0]-a[0],1e-3),x=lerp(a[1],c[1],k)-e.rc[1],y=lerp(a[2],c[2],k)-e.rc[2],g=RAM.gap*Math.max(0,e.op);if(Math.abs(x)>RAM.w||Math.abs(y)>RAM.h+g)continue;
  if(e.sm.on&&Math.abs(y)<g+1.5){const s=e.sm;b.gone=1;b.k===1?f.burst(b.p,s,b.V):b.k===3?f.mhit(b,b.p,s):f.damage(s,b.d,b.V,b.p,b.k);return false}e.shf=1;return true}return false}
const world={id:'ship',low:-1e9,wide:[46,46,24,32],course,ring:false,K:{AR},ringY:BASE,ringLim:[30,30,20,30],titleAt:[1700,3400],
 field:C=>trackField(C,{reach:520,out:-300,vox:false,map:false,g(o,y,c){return o.t===T.hall?Math.max(Math.min(sect(T.hall,0,y-o.y,o.w,o.c),HR-Math.hypot(o.s-HALL,o.lat)),sect(T.ring,o.lat,y-o.y,60,40)):sect(o.t,o.lat,y-o.y,o.w,o.c)}}),
 layout:()=>({gates:[],obs:[],boxes:[],turb:[],girders:[],masts:[]}),
 corr:C=>Array.from({length:Math.ceil(C.L/16)},()=>[0,0,1]),
 units:{drone:{hp:2,rad:7,pt:100},guard:{hp:26,rad:8,pt:400},int:{hp:8,rad:6,pt:200},park:{hp:6,rad:8,pt:150},turret:{hp:9,rad:7,pt:250},ammo:{hp:2,rad:6,pt:60},crab:{hp:2,rad:6,pt:120},ram:{hp:999,rad:1,pt:900},seam:{hp:12,rad:9,pt:200},weld:{hp:4,rad:8,pt:350},fuel:{hp:4,rad:8,pt:150},can:{hp:5,rad:7,pt:120},pane:{hp:200,rad:10,pt:0},core:{hp:400,rad:32,pt:5000},vent:{hp:200,rad:15,pt:500}},
 swarm:['drone'],
 // 緩急: 山は編隊を切らさない。谷は、大吹き抜け・展望廊・温室と、景色が開ける所に置く
 road:{MINES:[],TEMPO:[[1960,3950,4.5],[8420,10900,5],[11760,14250,5]],DECK:{主通路:[['drone',6,'file'],['drone',6,'pass']],搬送路:[['drone',6,'spin']],中央坑:[['int',3,'pass'],['drone',7,'file']],炉前:[['drone',7,'spin'],['drone',7,'file']]},
  WAVES:[[30,'drone',6,'pass',1],[470,'drone',7,'file',-1],[880,'drone',8,'spin',1],
   [1560,'crab',8,'rail',1],[2100,'drone',8,'file',1,'P'],[2560,'crab',6,'rail',-1],[2700,'guard',6,'phal',1],[3420,'drone',8,'spin',-1,'S'],[3760,'guard',6,'phal',-1,'B'],
   [5230,'drone',7,'spin',1],[5700,'int',3,'head',-1],[6180,'drone',8,'file',1],[6400,'int',4,'tail',1],[7560,'ram',1,'ram',1],
   [8570,'drone',7,'spin',1,'P'],[9250,'drone',7,'file',-1],[9660,'ram',1,'ram',-1],[10000,'drone',7,'pass',1,'S'],[10500,'drone',8,'spin',-1],
   [11760,'guard',6,'phal',1],[12440,'int',4,'head',-1],[12640,'guard',6,'phal',-1,'S'],[13420,'int',4,'pass',1],[13620,'guard',6,'phal',1,'B'],[14330,'int',4,'tail',-1],
   [15060,'drone',9,'spin',1,'S'],[15600,'crab',10,'rail',-1],[15960,'ram',1,'ram',1],[16260,'drone',9,'spin',-1]],
  RINGS:[[260,0,0],[330,.3,.1],[400,.5,.3],[1430,0,.1],[1480,0,.1],[2150,-.4,.2],[2900,.3,.3],[3640,.2,-.2],[4760,0,.2,'S'],[5260,0,.1],[6200,-.3,.4],[6300,.3,.5],[7850,0,0],[7920,0,.2],[7990,0,.4,'S'],[9340,0,.4],[10780,0,.1,'S'],[11240,0,0],[11330,.4,.2],[11420,.7,.4],[12700,.1,.1,'S'],[13760,.2,0],[14620,0,.3],[14760,0,.1,'S'],[15900,0,.1,'S'],[16620,0,0],[16700,0,.2,'S'],
   [17760,-.2,0],[17840,-.4,0],[18190,.2,.1],[18280,.4,0],[18640,.1,.2],[18720,0,.35],[19080,-.2,.1],[19160,-.36,0],[19520,.2,0],[19600,.36,0],[19860,.2,.1],[19950,.05,.2],[20040,-.1,.3],[20130,-.05,.4],[20330,.1,.4],[20430,.2,.3],[20530,.3,.2]],
  SPD:[[0,150],[900,136],[1520,138],[5000,150],[5400,128],[7500,140],[8240,136],[11140,120],[11700,140],[15000,142],[16600,120],[17620,165]]},
 cps:[{s:0},{s:8180,n:'搬送路',lead:0},{s:16560,n:'炉心',lead:0}],areas:AREAS,
 stops:{breach_:[.085,.10,2,.8,3],vent_:[.11,.10,2,.8,3]},
 think,
 reset(f,from,title){f.g_={title:!!title,dec:[],sk:[],cnt:0,brks:0,pull:0,door:[...DOORS,...ESC].map((d,i)=>({...d,i})),pane:PANES.map(q=>({...q})),pi:0,ki:0,gi:0,fi:0,belt:BELT.map(()=>({n:0,x:0})),pg:-1,wi:0,pipe:PIPES.map(o=>({...o,sw:0,st:0,W:wallAt(f,o.s,o.v)})),kk:{crab:0,ram:0,weld:0},esc:0,tk:0,mer:0,ps:f.s};f.dt_=0},
 heat(f){const g=f.g_;if(g.dec.some(d=>d.t<2.6))return .12;return(f.mode==='ring'?1:lerp(.18,.70,sat(f.s/15000)))*(f.shield<=3?.6:1)*(g.mer>0?.3:1)},
 // 仕掛けの圧: 吸い寄せられている間と、閉まる隔壁の手前2秒
 heatK(f){const g=f.g_;return Math.min(.5,g.pull*.3+(g.door.some(D=>D.t>0&&!D.pass&&D.s>f.s&&D.s-f.s<f.vs*2)?.25:0))},
 camp:f=>lerp(.12,.42,sat(f.s/15000)),
 tick(f,dt,I){const g=f.g_;f.dt_=dt;if(f.took>g.tk)g.mer=5;g.tk=f.took;g.mer-=dt; // 当たった後の5秒は手を緩める
  place(f);for(const e of f.E)if(HARD(e))e.hid=I.ms||f.mh||ENV==='ignore'?1:0;
  const q0=g.pane[0];if(!q0.open&&f.phase!=='over'&&f.s>q0.s-360&&f.s<q0.s){q0.p||=f.P(q0.s,q0.sd*47,q0.v);f.emit('stray',{p:q0.p});brk(f,q0,{auto:1})}
  doors(f,dt,g.ps);decs(f,dt,I);g.ps=f.s;core(f,dt,I)},
 late(f,dt){guards(f,dt)},
 killed(f,e,V,k){const g=f.g_;if(g.kk[e.k]!==undefined)g.kk[e.k]++;
  if(e.k==='crab'){if(!e.turn&&!e.fall)for(const q of f.E)if(q.k==='crab'&&q.g===e.g&&!q.fall&&!q.turn&&q.hp>0&&(q.i-e.i)**2===4)f.Q.push({t:.11,f:()=>{if(q.hp>0&&!q.gone&&!q.fall&&!q.turn){f.emit('arc',{p:e.p.slice(),q:q.p.slice()});f.damage(q,9,V,q.p)}}})}
  else if(e.k==='seam'){f.emit('leaf',{p:e.p.slice()});f.damage(e.r,9999,V,e.r.p,k)}
  else if(e.k==='ram')f.pop(e.p,44,V,8);
  else if(e.k==='weld'){if(!e.out&&!e.turn){e.o.st=2;f.score+=400;f.pop(e.p,60,V,9);f.emit('blow',{p:e.p.slice(),k:.9})}}
  else if(e.k==='park')f.pop(e.p,46,V,8);else if(e.k==='ammo'){f.pop(e.p,40,V,9);f.emit('blow',{p:e.p.slice(),k:.55})}else if(e.k==='can')canOut(f,e);else if(e.k==='fuel'){f.pop(e.p,60,V,9);f.emit('blow',{p:e.p.slice(),k:1.1});const D=e.o.D===undefined?null:f.g_.door[DOORS.length+e.o.D];if(D&&!D.pass){D.jam=1;f.score+=500;f.emit('jam',{p:e.p.slice(),D})}}},
 end(f){f.win_()},
 block:(f,b)=>coreBlock(f,b)||f.mode==='rail'&&plate(f,b),laser(f,z,at,dt){for(const e of f.E)if(HARD(e)&&e.on&&!e.used&&at(e.p,e.rad*.5))e.crk=(e.crk||0)+dt*(NEED/.32+2.6)},
 view(f,asp){if(f.mode!=='ring')return null;const kl=1-Math.min(.42,.225*asp),lk=f.lp>0?Math.sin(3.1416*sat(1-f.lp/K.loopT)):0,p=add(add(mad(f.o,f.f,-24-9*lk),mul(f.rt,f.l*kl)),[0,6.6+f.h*.68,0]),t=add(mad([f.AC[0],f.ry+4+f.h*.30+f.cy*4+lk*f.lR*2,f.AC[2]],f.rt,f.cx*10+f.l*.3),[0,0,0]);return{p,q:qlook(norm(sub(t,p)),f.roll*.11),fov:1.0}},
 // ---- 自動の手: 割るかどうか・引きに逆らう・すき間を通る ----
 bot(b,f,dt,O){const g=f.g_,k=b.k;b.sp_||=new Map();const roll=(o,p)=>{if(!b.sp_.has(o))b.sp_.set(o,b.r()<p);return b.sp_.get(o)};
  const only=ENV==='only';if(only)O.ms=O.sp=O.roll=O.rh=false;
  if(f.mode==='rail'){
   // 割る判断: 近くに吸い出せる敵が多い時、または盾の壁がいる時
   let want=null;for(const e of f.E)if(e.k==='pane'&&!e.gone&&!e.q.open){const ds=e.q.s-f.s;if(ds>450||ds<70)continue;const n=f.E.filter(q=>SMALL.has(q.k)&&q.hp>0&&q.rc&&q.rc[0]>20).length,gd=f.E.some(q=>q.k==='guard'&&q.hp>0&&!q.turn),p=ENV==='ignore'?0:ENV==='spam'||only?1:.15+.85*k.av;if(ENV==='spam'||only||ENV!=='ignore'&&(n>=4||gd)&&roll(e,p)){want=e;break}}
   if(b.g?.k==='pane'&&b.g!==want){let m=1e9;b.g=null;for(const e of f.targets()){if(e.k==='pane'||only)continue;const s=f.proj(e.p);if(!s||s[2]<30||Math.abs(s[0])>.97||Math.abs(s[1])>.95)continue;const d=Math.hypot((s[0]-b.x)*1.78,s[1]-b.y);if(d<m){m=d;b.g=e}}}
   if(want){const s=f.proj(want.p);if(s&&Math.abs(s[0])<.98&&Math.abs(s[1])<.95){b.g=want;go(b,k,dt,s[0]+(b.ex||0)*.5,s[1]+(b.ey||0)*.5);if(f.over===want&&f.ch>=1){b.sh=.1;O.fire=false}else O.fire=b.sh<=0}}
   // 引きに逆らう・隔壁のすき間へ寄る
   const L=f.lim(),X=l=>clamp(l/(l>0?L[1]:L[0])/1.2,-1,1),Y=h=>clamp(h/(h>0?L[3]:L[2])/1.25,-1,1),seen=.25+.74*k.av;
   if(ENV!=='spam'&&!only)for(const d of g.dec)if(d.s-f.s<230&&d.s-f.s>-60&&d.t>k.rt*.6&&d.t<3&&!d.auto&&roll(d,seen))go(b,k,dt,-d.sd*.42,b.y);
   if(!only)for(const D of g.door)if(D.t>-.6+k.rt*.5&&!D.pass&&D.s>f.s&&(D.s-f.s)/f.vs<1.9&&roll(D,seen)){const[a,c]=doorBand(f,D),m=(a+c)/2;D.ty==='lr'?go(b,k,dt,X(m),b.y):go(b,k,dt,b.x,Y(m))}
   if(!only&&ENV!=='spam')for(const e of f.E)if(e.k==='ram'&&!e.gone&&e.rc&&e.t>4.1+k.rt&&e.rc[0]>0&&roll(e,seen)){const m=e.l+(f.l<e.l?-1:1)*29,n=e.l*2-m;go(b,k,dt,X(m>-L[0]&&m<L[1]?m:n),b.y)}
   O.x=b.x;O.y=b.y}
  else if(f.X)core.bot?.(b,f,dt,O,ENV,go);
  return O}};
// 照準を腕前の速さで動かす(元の動きの上に重ねる)
function go(b,k,dt,x,y){const dx=(x-b.x)*1.78,dy=y-b.y,d=Math.hypot(dx,dy),m=Math.min(d,k.sp*dt*3);if(d>1e-4){b.x+=dx/d*m/1.78;b.y+=dy/d*m}}
export{brk,wrap,wallAt};export default world;
