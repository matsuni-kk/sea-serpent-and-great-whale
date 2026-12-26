// 鏡の城。中心の橙の心臓は、こちらを向く氷の盾で守られている。まわりを回る6枚の鏡の板に当てて、脇や裏から光を通す
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,sat,smooth,clamp,damp}from'../../math.js';import{LAKE,RY}from'./plan.js';import{move,jolt,tip,spr}from'./castle_move.js';
export const GE={R:122,HY:60,PW:23,PH:30,TOL:.25,SH:34};
// 向きの合わない鏡へ当て続けると光が返る。BACK=返るまでに当てる量。毎秒6ずつ薄れるので、流れ弾では返らない
const BACK=+(globalThis.process?.env?.ICE_BACK||12),TAU=6.2831853,wrap=d=>d-Math.round(d/TAU)*TAU,dir=(a,y=0)=>[Math.cos(a),y,Math.sin(a)];
export function castleIn(f){const A=f.AC,X=f.boss_({k:'castle',name:'鏡の城',en:'MIRROR CASTLE',act:'in',t:0,T:0,p:[A[0],LAKE,A[2]],rot:f.a0+.5,lt:2.4,wk:0,op:false,add:6,rg:0,ez0:sat(.30+(f.took-3)/28),miss:0,g:1.2});
 X.pl=Array.from({length:6},(_,i)=>f.unit('mirror',{own:X,m:'x',on:false,i,a:i*TAU/6,off:0,o0:0,o1:0,tt:1,h:.6+i*.35,dy:(i%2?13:-9)}));X.heart=f.unit('heart',{own:X,m:'x',on:false});X.parts=[X.heart,...X.pl];X.mouth=X.core=X.heart;
 X.bars=()=>[[X.heart.hp/X.heart.max,1.6]];X.label=()=>X.act==='die'?['心臓','']:[String(X.pl.filter(e=>e.hp>0).length),'鏡'];if(f.shield<=3)f.aid(X,X.heart);return X}
// 鏡の板の理想の向き: 自機から来た光が、心臓へ抜ける角度
const ideal=(f,X,e)=>{const h=norm(sub(X.heart.p,e.p)),j=norm(sub(f.p,e.p)),b=norm(add([h[0],0,h[2]],[j[0],0,j[2]]));return Math.atan2(b[2],b[0])};
export const phi=(f,X,e)=>wrap(X.rot+e.a-Math.atan2(f.p[2]-X.p[2],f.p[0]-X.p[0]));
export function boss(f,dt){const X=f.X;if(!X)return;X.t+=dt;X.T+=dt;const P=f.phase==='play',H=X.heart,hp=H.hp/H.max,rg=sat((X.T-95)/40),L=X.pl.filter(e=>e.hp>0),fast=1+.35*(hp<.5)+.4*rg;const go=a=>{X.act=a;X.t=0};
 const F=[f.p[0]-X.p[0],0,f.p[2]-X.p[2]],die=X.act==='die';move(f,X,dt);const M=X.M;H.p=[M.hp[0],GE.HY+3*Math.sin(X.T*.8)-(X.wk>0?2:0),M.hp[2]];if((H.flash||0)>.95&&!(X.jt>0)){X.jt=.5;jolt(X,f.p,.30)}X.jt=(X.jt||0)-dt;H.f=norm(sub(f.p,H.p));X.sh=damp(X.sh??1,X.wk>0||X.act==='die'?0:1,X.wk>0?9:3,dt);X.gd=damp(X.gd||0,0,6,dt);if(H.gd_){X.gd=1;H.gd_=0}
 const tick=.2+1.6*Math.sin(X.T*1.31)**2;X.rot+=(die?.05*Math.exp(-3*X.t):.055*fast*tick)*dt;let ok=0;
 for(const e of X.pl){if(e.hb)e.hb=Math.max(0,e.hb-6*dt);const a=X.rot+e.a,u=X.act==='in'?smooth(1+e.i*.25,2.4+e.i*.25,X.t):1;e.p=[X.p[0]+Math.cos(a)*GE.R,RY+e.dy+lerp(-90,0,u)+(X.act==='in'?9*Math.sin(3.14*smooth(1.9+e.i*.25,3.0+e.i*.25,X.t)):0)+2.2*Math.sin(X.T*.9+e.i*1.7)-(e.sg||0),X.p[2]+Math.sin(a)*GE.R];plate(f,X,e,dt,norm(F),a);const id=ideal(f,X,e),ph=phi(f,X,e),vis=Math.abs(ph)>.80&&Math.abs(ph)<2.65;
  if(X.act==='fight'&&e.hp>0){if(e.tt<1){e.tt=Math.min(1,e.tt+dt/.75);e.off=lerp(e.o0,e.o1,swing(e.tt));if(e.tt>=1)e.h=(e.want?3.9*(1+.8*X.ez0):1.9)/fast+f.r()*.5}else if((e.h-=dt)<=0){turn(f,X,e,vis&&L.filter(q=>q.want&&q!==e).length<(hp<.5?2:1)&&f.r()<.6)}}
  // 光が抜ける向きに止まった板だけが、心臓の橙を映す。向きは止まっている間、自機に合わせてわずかに付いてくる
  if(e.want&&e.tt>=1){const g=wrap(id-a);const q=e.ray?2.4:.30;e.off+=clamp(wrap(g-e.off),-q*dt,q*dt)}
  e.na=a+e.off;e.n=dir(e.na);const er=Math.abs(wrap(e.na-id));e.al=e.hp>0&&X.act==='fight'&&vis&&e.tt>.85&&er<GE.TOL+.13*X.ez0;e.lit=damp(e.lit||0,e.al?1:0,e.al?9:6,dt);if(e.al)ok++;e.on=e.hp>0&&X.act==='fight'&&Math.abs(ph)<2.65;e.rad=20;e.f=e.n}
 if(X.act==='in'){if(X.t<.6)f.B=[];if(X.t>4.2){go('fight');X.m='fan';X.mt=0;for(const e of X.pl)e.h=.2+e.i*.25}}
 else if(X.act==='fight'){H.on=H.hp>0;
  if(L.length&&!ok){if((X.miss+=dt)>1.6-.8*X.ez0){X.miss=0;const c=L.filter(e=>{const q=Math.abs(phi(f,X,e));return q>.95&&q<2.3&&e.tt>=1});if(c.length)turn(f,X,c[f.r()*c.length|0],true)}}else X.miss=0;
  // 板が1枚以下になると、城は板を作り直す
  if(L.length<=1){if((X.rg+=dt)>5){X.rg=0;for(const e of X.pl)if(e.hp<=0){e.hp=e.max;e.gone=0;e.dead=0;e.tt=1;e.h=.4+e.i*.2;e.off=(f.r()-.5)*2;e.lit=0}f.emit('regrow',{p:H.p.slice()})}}else X.rg=0;
  if(P&&H.hp>0){f.maw(X,H,dt,{tf:(hp<.5?7.2:8.0)*(1+.4*X.ez0),tc:5.2,need:36,next:()=>'fan',fan:()=>{}});const st=X.wk>0;
   if(!st&&X.m==='fan'){if((X.g-=dt)<=0){X.n_=(X.n_||0)+1;X.g=lerp(2.5,1.6,rg)*(1+1.4*X.ez0);const q=tip(M,M.front);f.fan(q,2.0,X.n_%2?5:3,X.n_%2?26:12,X.n_%3?0:9)}
    if((X.lt-=dt)<=0)light(f,X,L,hp,rg)}}
  if(P&&H.hp<=0){f.kill_(add([X.p[0],LAKE+24,X.p[2]],mul(norm(F),-300)),20000);X.dt=0;for(const e of X.pl)e.ray=null;f.E=f.E.filter(e=>e.own)}
  if(P&&X.act==='fight'&&(X.add-=dt)<=0){X.add=12;const s=f.shield<=3&&(X.sp=(X.sp||0)+1)<=2;f.squad('mite',s?4:6,'sky',f.dir_,s?'S':'B')}}
 else if(X.act==='die'){H.on=false;const B=mul(norm(F),-1),R=[-B[2],0,B[0]];
  // 砕ける音と粒は、形を隠さないよう体の後ろと外側で出す
  if((X.dt-=dt)<=0&&X.t<4.9){X.dt=.22;const w=f.r()*2-1;f.emit('crumble',{p:add(add([X.p[0],LAKE+16+f.r()*70*(1-X.t/6),X.p[2]],mul(B,95+f.r()*45)),mul(R,w*110)),k:.7+f.r()*.5})}
  for(const e of X.pl)if(e.hp>0&&X.t>shatterAt(e)){e.hp=0;f.emit('shatter',{p:e.p.slice(),n:e.n})}
  if(M.hit&&!X.fin){X.fin=1;f.emit('fall',{p:add([X.p[0],LAKE+30,X.p[2]],mul(B,150))})}if(X.t>6.9){f.X=null;f.win_();return}}
 lights(f,X,dt)}
// 倒した時に鏡が割れる順番
export const shatterAt=e=>.85+[0,3,1,4,2,5][e.i]*.34;
// 向きを変える: 逆へ少し引き、勢いよく回り、行き過ぎて戻る
const swing=u=>u<.24?-.10*smooth(0,.24,u):u<.78?lerp(-.10,1.09,smooth(.24,.78,u)**1.2):lerp(1.09,1,smooth(.78,1,u));
// 鏡1枚の位置と傾き。撃つ板は、引いて溜め、自機へ滑り出て止まり、放った反動で戻る。lu=自機へ出た量 pi=前後の傾き ro=ひねり sg=沈み gl=合図の光
function plate(f,X,e,dt,F,a){const M=X.M,r=e.ray,u=r?r.t/r.T:0,j=((e.i-(M.wd||0))%6+6)%6,w=M.wt-.17*j,st=X.wk>0,die=X.act==='die',fly=r&&r.t>=0&&!r.go;let to=0,pi=.035*Math.sin(X.T*1.1+e.i*2),ro=.05*Math.sin(X.T*.7+e.i),v=5.5;
 if(fly){to=u<.26?-12:38;pi=u<.26?-.24:.16;v=u<.26?9:7}if(r?.go&&!r.kb){r.kb=1;e.luv=(e.luv||0)-150;e.piv=(e.piv||0)-3.4}if(st){pi=.34+.1*Math.sin(e.i*2.3);ro=.30*(e.i%2?1:-1);v=3}if(X.act==='in'&&X.t>3.3){pi=.20;to=12}if(die){const k=smooth(shatterAt(e)-.5,shatterAt(e),X.t);pi=.75*k*k;ro=.35*k*(e.i%2?1:-1);v=9}
 pi+=-.40*Math.exp(-(((w-.12)/.09)**2))+.14*Math.exp(-(((w-.38)/.12)**2));e.gl=e.hp>0&&!die?Math.exp(-(((w-.13)/.07)**2)):0;if(e.want&&e.tt<1)ro+=.10*Math.sin(e.tt*6.28);
 spr(e,'lu',to,v,.46,dt);spr(e,'pi',pi,9,.32,dt);spr(e,'ro',ro,4.4,.24,dt);spr(e,'sg',st?11:0,3.4,.22,dt);e.p=add(e.p,mul(F,e.lu))}
function turn(f,X,e,want){const a=X.rot+e.a,g=wrap(ideal(f,X,e)-a);e.want=want?1:0;e.o0=e.off;e.o1=want?g:g+(f.r()<.5?-1:1)*(.6+f.r()*.7);e.tt=0;f.emit('turn',{p:e.p.slice(),want})}
// 心臓の光を、向きの合った板で折って撃つ。撃つ板は、こちらが光を通せる板でもある
function light(f,X,L,hp,rg){const c=L.filter(e=>e.al&&!e.ray);if(!c.length){X.lt=.25;return}X.lt=lerp(3.4,2.0,rg)*(1+1.5*X.ez0)*Math.pow(6/Math.max(2,L.length),.30);const k=hp<.55&&c.length>1&&X.ez0<.5?2:1;for(let i=0;i<k;i++){const e=c.splice(f.r()*c.length|0,1)[0];e.ray={t:-i*.35,T:1.02+.40*X.ez0,on:.30,l:f.l+f.vl*.3+i*8*(f.r()-.5),h:f.h+f.vh*.3,th:f.th-f.w*.95}}f.emit('rayaim',{p:X.heart.p.slice()})}
export const lightTo=(f,r)=>{const[c,d]=f.orb(r.th);return add(mad(c,norm(cross(d,[0,1,0])),r.l),[0,r.h,0])};
function lights(f,X,dt){for(const e of X.pl){const r=e.ray;if(!r)continue;r.t+=dt;if(e.hp<=0||X.act!=='fight'){e.ray=null;continue}if(r.t>=r.T&&!r.go){r.go=1;const q=lightTo(f,r);f.emit('ray',r.rt?{p:e.p.slice(),q,r:q}:{p:X.heart.p.slice(),q:e.p.slice(),r:q})}if(r.go&&!r.did&&f.phase==='play'){const q=lightTo(f,r),u=norm(sub(q,e.p)),w=sub(f.p,e.p);if(len(mad(w,u,-dot(w,u)))<5.6){r.did=1;f.why='折れ光';f.hurt(1,f.p);f.why=null}}if(r.t>r.T+r.on)e.ray=null}}
// 自機から出た線が最初に当たる板と、その先
export function plateRay(f,p,d){const X=f.X;if(!X?.pl||X.act!=='fight')return null;let b=null,m=1e9;for(const e of X.pl){if(e.hp<=0||!e.on)continue;const w=sub(e.p,p),k=dot(w,d);if(k<30||k>m)continue;if(len(mad(w,d,-k))>e.rad+3)continue;m=k;b=e}if(!b)return null;const q=mad(p,d,m);if(b.al)return{p:q,e:b,ok:true,end:X.heart.p.slice()};const r=norm(mad(d,b.n,-2*dot(d,b.n)));return{p:q,e:b,ok:false,end:mad(q,r,90)}}
// 盾の円: 正面から来た弾は、心臓に届く前に砕ける
export function plateHit(f,b){const X=f.X;if(!X?.pl||b.bn||X.wk>0||X.act!=='fight')return false;const w=sub(b.p,X.heart.p);if(dot(w,w)<GE.SH*GE.SH&&dot(w,X.heart.f)>0){X.gd=1;f.emit('clink',{p:b.pp.slice(),k:b.k});return true}return false}
// 板に当たった時: 向きが合っていれば心臓へ跳ね返る。合っていなければ板が欠ける
export function mirror(f,e,n,V,p,k){const X=e.own,H=X.heart,B=Object.getPrototypeOf(f).damage;if(e.hp<=0)return;p=p||e.p;
 if(e.al&&k!==4&&k!==9&&!V?.bn){if(k===3){e.flash=.4;return}const d=norm(sub(H.p,p)),D=dist(H.p,p);if(k===1){V.bn=1;f.A.push({id:f.id++,k:1,p:p.slice(),pp:p.slice(),v:mul(d,430),tg:H,t:0,T:D/430,d:10,V,bn:1,hs:[e]})}else f.A.push({id:f.id++,k:0,g:0,p:p.slice(),pp:p.slice(),v:mul(d,820),tg:H,t:0,T:D/820,d:n*1.5,V:{kills:0,w:0,t:0,bn:1},sd:1,bn:1,hs:[e]});f.g_.bn++;e.flash=.5;f.emit('bounce',{p:p.slice(),n:e.n,big:k===1,d});return}
 // 読まずに撃ち続けると、鏡がこちらへ向けて光を返す。1秒前に線で見せる
 if((k===0||k===1||k===3)&&!e.ray&&e.on&&X.act==='fight'&&f.phase==='play'){e.hb=(e.hb||0)+n;if(e.hb>BACK*(1+1.5*X.ez0)&&X.T>(X.nb||0)){e.hb=0;X.nb=X.T+1.7+1.8*X.ez0;X.rb=(X.rb||0)+1;e.ray={t:0,T:1.0+.4*X.ez0,on:.30,l:f.l+f.vl*.3,h:f.h+f.vh*.3,th:f.th-f.w*.95,rt:1};f.emit('rayaim',{p:e.p.slice()})}}
 const t=X.took;B.call(f,e,n*(k===4?1.5:k===3?.45:.6),V?.bn?null:V,p,k);X.took=t;e.piv=(e.piv||0)-Math.min(2.2,n*.10);if(e.hp<=0&&!e.dn_){jolt(X,e.p,1);f.stop(.07,.12,'glass');f.emit('shatter',{p:e.p.slice(),n:e.n});e.ray=null}}
