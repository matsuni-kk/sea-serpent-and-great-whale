// 検査と見本の自動の手に、波の使い方を足す。腕が立つほど、一斉射の予告で波の陰へ降り、波の頭を溜め撃ちで叩いて壁を立てる
// STORM_BOT=ignore で「波を使わない」手にする(降りない・壁を立てない)。約束2を測るため
import{crestX,height}from'./wave.js';import{big}from'./fleet.js';import{bossBot}from'./boss.js';import{mobBot}from'./mobs.js';
const IG=globalThis.process?.env?.STORM_BOT==='ignore';
export function bot(b,f,dt,O){const k=b.k,g=f.g_;if(f.phase!=='play'||IG&&f.mode==='rail')return O;b.hw=(b.hw||0)-dt;b.ww=(b.ww||0)-dt;b.zs||=new Set();
 if(f.mode!=='rail')return bossBot(b,f,dt,O,IG);
 mobBot(b,f,dt,O);
 // 一斉射の予告が見えたら、気づく遅れのあとで、弾が過ぎるまで波の陰へ
 for(const S of g.S)if(S.sv!==null&&!S.gone){const id=S.id+'_'+Math.round(f.t-S.sv);if(S.sv>k.rt&&!b.zs.has(S.id+'|'+S.vn0)){S.vn0=S.vn0||Math.round(f.t*10);b.zs.add(S.id+'|'+S.vn0);if(b.r()<k.av+.10)b.hw=Math.max(b.hw,1.3-S.sv+2.6)}}else S.vn0=0;
 // 竜巻: 遠い側へ寄る
 for(const T of g.T)if(T.ds>0&&T.ds<420&&b.hw<=0){if(T.dec===undefined)T.dec=b.r()<k.av+.25;if(T.dec&&Math.abs(T.l-f.l)<48){b.ax=T.l>f.l?-.9:.9;if(Math.abs(T.l)<14)b.ax=f.l<T.l?-.85:.85;b.ay=.1;b.av=Math.max(b.av,.12)}}
 // 波の頭を叩く: 弾か誘導弾が来ていて、溜まっていて、大波が届く距離にある
 const[d,n]=big(f,70),threat=f.E.some(e=>e.k==='sam'&&e.t>.5&&e.t<e.T*.7)||g.S.some(S=>S.sv!==null&&S.sv>.9);
 if(threat&&d<330&&b.ww<=0&&f.ch>=1&&!f.lz){b.ww=1.2;if(b.r()<k.ch){b.wt=.5;b.wn=n}}
 if(b.wt>0){b.wt-=dt;const z=f.p[2],p=[crestX(b.wn,z,g.G),0,z];p[1]=height(p[0],z,g.G)-6;const s=f.proj(p);if(s){O.x=b.x+(s[0]-b.x)*Math.min(1,dt*9);O.y=b.y+(s[1]-b.y)*Math.min(1,dt*9);b.x=O.x;b.y=O.y;O.ms=false;if(Math.hypot(s[0]-b.x,s[1]-b.y)<.09){O.fire=false;b.wt=0}else O.fire=true}return O}
 if(b.hw>0&&!f.beam){const ty=-.86;b.y+=Math.max(-k.sp*dt*2,Math.min(k.sp*dt*2,ty-b.y));O.y=b.y}
 return O}
