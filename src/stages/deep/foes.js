// 海の中の敵と危険: 群れ・潜水艦・魚雷・爆雷・熱水。すべて [前後, 左右, 上下] で動き、描画は見るだけ
import{lerp,sat,smooth,clamp,damp,add,mad,mul,dist}from'../../math.js';import{VENTS}from'./plan.js';import{boom}from'./pressure.js';
export const pos=(f,ds,l,v)=>{f.rc=[ds,l,v];return f.mode==='rail'?f.P(f.s+ds,l,v):add(add(mad(f.o,f.f,ds),mul(f.rt,l)),[0,v,0])};
const HI=38,LO=-34;
// ---- 小魚型の群れ: 渦を巻いて居座り、残っていると固まって突っ込んで来る
const shoal=lv=>(f,e,dt)=>{const G=f.g_,S=G.sh[e.g]||=(()=>({t:0,tk:-1,m:'swim',k:1,c:[420,e.sd*110,lv],sd:e.sd,g:e.g,lv}))();
 if(S.tk!==f.t){S.tk=f.t;S.t+=dt;S.n=0;for(const q of f.E)if(q.g===e.g&&q.hp>0&&!q.gone)S.n++;const pk=f.tp==='山',ring=f.mode==='ring';
  if(S.m==='swim'){const u=S.t;S.c=[118+300*Math.exp(-1.9*u),S.sd*(22*Math.sin(u*.75+.4)+120*Math.exp(-1.7*u)),lv*(ring?.9:1)+4*Math.sin(u*1.1)];S.k=1;if(u>(pk?5.4:6.4)&&f.phase==='play'){S.m=S.n>=7&&f.tp!=='谷'?'warn':'flee';S.t=0;S.c0=S.c;if(S.m==='warn')f.emit('fishwarn',{p:e.p.slice(),g:e.g})}}
  else if(S.m==='warn'){S.k=lerp(1,.24,smooth(0,.8,S.t));S.c=[lerp(S.c0[0],135,smooth(0,1,S.t)),S.c0[1],lerp(S.c0[2],S.c0[2]*.7,S.t)];if(S.t>1.05){S.m='dash';S.t=0;S.c0=S.c;S.k0=f.took;S.to=[f.l+f.vl*.35,f.h+f.vh*.35];f.emit('fishdash',{p:e.p.slice()})}}
  else if(S.m==='dash'&&f.took>S.k0){S.m='flee';S.t=.35;S.c0=S.c} // 1匹でも当たったら群れは散る
  else if(S.m==='dash'){const u=S.t/1.1,q=smooth(0,.85,u);S.c=[lerp(S.c0[0],0,u)-(u>1?60*(u-1):0),lerp(S.c0[1],S.to[0],q),lerp(S.c0[2],S.to[1],q)]}
  else{S.k=1+S.t*1.5;S.c=[S.c0[0]+S.t*S.t*170,S.c0[1],S.c0[2]+S.t*18]}}
 const a=e.a+f.t*1.25*S.sd,r=.5+.5*((e.i*.618)%1),k=S.k,L=S.m==='dash'?1.7:1,ds=S.c[0]+Math.sin(a)*30*r*k*L,l=S.c[1]+Math.cos(a)*50*r*k,v=S.c[2]+(Math.sin(a*.5+e.i*2.4)*15*r+e.j[1]*8)*k;
 f.put(e,pos(f,ds,l,v),dt);if(S.m==='dash'&&S.t>1.65||S.m==='flee'&&S.t>1.6){e.gone=1;f.lost(e)}};
// ---- 装甲の潜水艦: 主砲はほとんど通らない。管が光ってから魚雷を2本
const sub=lv=>(f,e,dt)=>{if(e.arm===undefined){e.arm=1;e.gn=e.n>1?3+e.i*1.7:2.8}const u=e.t,T=16.5,o=e.i-(e.n-1)/2,ds=lerp(470,152,smooth(0,2.7,u))+Math.abs(o)*24+(u>14.5?(u-14.5)**2*110:0),l=e.sd*(20*Math.sin(u*.42+.5)+46*Math.exp(-1.2*u))+o*46,v=lv*(f.mode==='ring'?1:1)+3.5*Math.sin(u*.7+e.i*2);
 f.put(e,pos(f,ds,l,v),dt);if(u>T){e.gone=1;f.lost(e);return}
 if(u<14&&f.phase==='play'&&f.tp!=='谷'&&!e.hid){e.gn-=dt;if(e.gn<.9&&!e.wn){e.wn=1;f.emit('tubes',{p:e.p.slice(),e})}if(e.gn<=0){e.wn=0;e.c=(e.c||0)+1;e.gn=f.tp==='山'?3.1:3.7;for(const s of[-1,1])torp(f,[ds,l+s*7,v],s,e);f.emit('torpfire',{p:e.p.slice()})}}};
export function torp(f,r,sd,own){const e=f.unit('torp',{m:'torp',bio:own?1:0,r0:r,sd,T:clamp(r[0]/72,1.9,2.7),tl:f.l+sd*7,tv:f.h});e.p=pos(f,...r);return e}
const torpT=(f,e,dt)=>{const u=e.t/e.T;if(u<.74){e.tl=damp(e.tl,f.l+f.vl*.25+e.sd*2,2.6,dt);e.tv=damp(e.tv,f.h+f.vh*.25,2.6,dt)}const q=smooth(0,.86,u),w=Math.sin(e.t*7+e.sd)*1.6*(1-sat(u));f.put(e,pos(f,e.r0[0]*(1-u),lerp(e.r0[1],e.tl,q)+w,lerp(e.r0[2],e.tv,q)-5*Math.sin(3.14*sat(u))),dt);if(u>1.3){e.gone=1}};
// ---- 爆雷: 水面から沈んで来て、自機が並ぶ頃に浅い層で破裂する。撃てば周りの群れを巻き込む
const dc=(f,e,dt)=>{const ds=e.s-f.s;f.put(e,pos(f,ds,e.l,e.vf+Math.max(0,ds-24)*.30),dt);e.near=ds<230;if(ds<24&&!e.bang){e.bang=1;e.gone=1;f.emit('dcboom',{p:e.p.slice()});if(f.phase==='play'&&Math.hypot(f.l-e.l,f.h-e.vf)<15.5){f.why='爆雷';f.hurt(1,e.p);f.why=null}}};
// 見本の場面の的
const demoF=(f,e,dt)=>{const a=e.a+f.t*1.2,u=e.t;f.put(e,pos(f,132+200*Math.exp(-2.2*u)+Math.sin(a)*22,-16+Math.cos(a)*32*(.6+.4*(e.i%3)/2),27+Math.sin(a*.7+e.i)*9),dt);if(u>7)e.gone=1};
const demoS=(f,e,dt)=>{const u=e.t;f.put(e,pos(f,150+240*Math.exp(-1.5*u),16+4*Math.sin(u),-27+2*Math.sin(u*.8)),dt);if(u>8)e.gone=1};
export const think={shU:shoal(HI),shD:shoal(LO),subU:sub(HI-4),subD:sub(LO+4),torp:torpT,dc,demoF,demoS,x(){}};
// 見本: 味方の爆雷が2つ。上のは大きな泡になって群れを、下のは小さく鋭い閃光になって潜水艦を消す
export function demo(f,dt){const G=f.g_,D=G.D;if(!D)return;D.t+=dt;for(const c of D.c){const u=sat((D.t-c.t0)/(c.t1-c.t0));if(c.done)continue;c.u=u;c.p=pos(f,lerp(95,c.ds,u),c.l,lerp(76,c.v,u*u*.35+u*.65));if(D.t>=c.t1){c.done=1;boom(f,c.p,c.d,f.vol(),c.d<0?D.sub:null);if(c.d<0&&D.sub?.hp>0)f.damage(D.sub,99,null,D.sub.p,5)}}if(D.t>6)G.D=null}
export function demoIn(f){const G=f.g_;for(let i=0;i<9;i++)f.unit('fish',{m:'demoF',i,n:9,a:i/9*6.28});const sub=f.unit('sub',{m:'demoS',i:0,n:1,sd:1,hp:22,max:22,on:false});G.D={t:0,sub,c:[{t0:.7,t1:2.0,ds:132,l:-16,v:27,d:1},{t0:1.5,t1:3.5,ds:150,l:16,v:-24,d:-1}]};f.emit('demo',{})}
// ---- 熱水の柱: 近づくと根元が光り、噴き上がる。並んだ時に中にいると焼かれる
export const ventState=(f,v)=>{const ds=v.s-f.s,on=330-95*v.ph;return ds>on+150?0:ds>on?1-(ds-on)/150:ds>-60?1+sat((on-ds)/45):0}; // 0=静か 0〜1=予兆 1〜2=噴出
export function vents(f){if(f.mode!=='rail'||f.phase!=='play')return;const G=f.g_;for(const v of VENTS){const ds=v.s-f.s;if(ds>480||ds<-10)continue;const q=ventState(f,v);if(q>0&&!(G.vw?.has(v.id))){(G.vw||=new Set()).add(v.id);f.emit('ventwarn',{p:f.P(v.s,v.l,-50),v})}if(q>=1&&!(G.vb?.has(v.id))){(G.vb||=new Set()).add(v.id);f.emit('ventblow',{p:f.P(v.s,v.l,-45),v})}if(Math.abs(ds)<8&&q>1&&Math.abs(f.l-v.l)<v.r-1.2){f.why='熱水';f.hurt(1,f.P(v.s,v.l,f.h));f.why=null}}}
// ---- 自動の手のための危険の一覧: [残り秒, 当たる場所の判定, 名前]
export function threats(f){const L=[],v=Math.max(60,f.vs||140),G=f.g_;if(f.mode==='rail')for(const q of VENTS){const ds=q.s-f.s;if(ds>4&&ds<330&&ventState(f,q)>.15)L.push([ds/v,(l,h)=>Math.abs(l-q.l)<q.r+4,'v'+q.id,1,q.l])}
 for(const e of f.E){if(e.m==='dc'&&e.near)L.push([(e.s-f.s)/v,(l,h)=>Math.hypot(l-e.l,h-e.vf)<18,'d'+e.id]);else if(e.m==='torp')L.push([e.T-e.t,(l,h)=>Math.hypot(l-e.tl,h-e.tv)<10,'t'+e.id])}
 for(const k in G.sh){const S=G.sh[k];if(S.m==='dash'&&S.t<1.1&&S.n>0)L.push([1.1-S.t,(l,h)=>Math.hypot(l-S.to[0],(h-S.to[1])*1.2)<17,'s'+k])}
 const p=f.X?.slap;if(p&&p.t<p.T+.1)L.push([p.T-p.t,(l,h)=>h*p.b>p.th-1.5,'a'+p.id]);return L}
