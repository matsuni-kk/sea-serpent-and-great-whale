// 砂漠の敵。群れ・地上の装甲・砂に潜る機械。どれも柱の使いどころが違う
import{clamp,lerp,sat,smooth,damp,add,sub,mul,mad,dot,norm,len,dist}from'../../math.js';import{rock_}from'./boss.js';
const gnd=(f,ds,l)=>{const p=f.P(f.s+ds,l,0);return[p,f.d_.g(p[0],p[2])]};
export const think={rock_,
 post(f,e){if(e.q.P.ring){const P=e.q.P,d=norm([f.p[0]-P.x,0,f.p[2]-P.z]);e.p=[P.x+d[0]*P.r*.8,P.y+16,P.z+d[2]*P.r*.8];e.f=d;if(e.q.st!=='up')e.gone=1;return}const P=e.q.P;const w=e.sd*P.r*1.05,y=Math.min(P.h*.17,17);e.p=[P.x+P.R[0]*w-P.F[0]*P.r*.5,P.y+y,P.z+P.R[2]*w-P.F[2]*P.r*.5];e.f=mul(P.F,-1);if(e.q.st!=='up')e.gone=1},
 // 群れ: 道の先で渦を巻き、左右へ流れる。まとまっているので、倒れて来る柱が一番効く
 mill(f,e,dt){const t=e.t-(e.i%4)*.12,u=Math.max(t,0),a=e.a+u*(1.15+.1*(e.i%3))*e.sd,r=lerp(46,15+4*(e.i%3),smooth(0,1.7,u)),cl=e.sd*lerp(70,18*Math.cos(u*.55),smooth(0,1.8,u)),ds=lerp(330,168,smooth(0,1.9,u))+Math.cos(a)*r*1.1+(u>8.6?(u-8.6)**2*160:0);
  if(e.i%(f.s<6900?5:3)===0)f.gun(e,u,f.s<6900?[2.9+e.i*.07,5.6+e.i*.07]:[2.6+e.i*.07,4.8+e.i*.07,7+e.i*.07]);return[ds,cl+Math.sin(a)*r*1.05,6+12*Math.sin(a*.9+e.i*.8)+4*Math.sin(u*1.7+e.i),10]},
 // 地上の装甲: 列柱の外側を並んで走り、柱に守られながら撃つ。通常弾では時間がかかり、柱なら1本
 bull(f,e,dt){const u=e.t-e.i*.35,k=e.i-(e.n-1)/2,ds=lerp(430,150+k*46,smooth(0,2.1,u))+(u>13?(u-13)**2*150:0),l=e.sd*(66+3*Math.sin(u*.9+e.i)),[p,y]=gnd(f,ds,l);if(ds>620||f.mode!=='rail'){e.gone=1;f.lost(e);return}
  const o=e.p;e.p=[p[0],damp(e.y_??y+8,y+8,9,dt),p[2]];e.y_=e.p[1];e.f=f.dir(f.s+ds);e.rc=[ds,l,0];e.roll=.05*Math.sin(u*9+e.i);
  e.gu=(e.gu??2.2+e.i*.6)-dt;if(e.gu<.7&&!e.wn&&u<12.4){e.wn=1;f.emit('mark',{p:e.p.slice(),e})}if(e.gu<=0&&u<12.4){e.gu=f.s<6900?4.2:3.0;e.wn=0;if(f.tp!=='谷')f.fan(add(e.p,[0,9,0]),1.7,f.s<6900?2:3,15,6)}},
 // 砂に潜る機械: 動く砂の山しか見えず、弾も通らない。地面の揺れでだけ飛び出す
 burrow(f,e,dt){const u=e.t-e.i*.5,k=e.i-(e.n-1)/2;if(u>19&&!(e.up>0)||f.mode!=='rail'){e.gone=1;f.lost(e);return}
  const ds=lerp(420,142+(e.i%2)*26,smooth(0,2.2,u))+(u>16?(u-16)**2*60:0),l=k*22+11*Math.sin(u*.6+e.i*2.1),[p,y]=gnd(f,ds,l);
  if(e.pop&&!(e.up>0)){e.pop=0;e.up=3.4;e.u0=0;f.emit('popup',{p:[p[0],y,p[2]]})}e.pop=0;
  let v=-9;if(e.up>0){e.up-=dt;e.u0+=dt;v=lerp(-9,34+6*Math.sin(e.i*3),Math.sin(1.5708*sat(e.u0/.55)))*smooth(0,.45,e.up)+2*Math.sin(e.u0*5);e.on=e.u0>.12&&e.up>.1;if(e.up<=0){f.emit('dive',{p:[p[0],y,p[2]]});e.gu=1.6}}else e.on=false;
  e.gy=y;e.p=[p[0],y+v,p[2]];e.f=mul(f.dir(f.s+ds),-1);e.rc=[ds,l,v];
  if(!(e.up>0)&&u>1.6){e.gu=(e.gu??1.3+e.i*.8)-dt;e.wu=e.gu<.85?1-e.gu/.85:0;if(e.gu<.85&&!e.wn){e.wn=1;f.emit('mark',{p:e.p.slice(),e})}if(e.gu<=0&&u<16){e.gu=2.5;e.wn=0;if(f.tp!=='谷'){f.fan([e.p[0],y+6,e.p[2]],1.6,3,13,0);f.emit('spit',{p:[e.p[0],y+4,e.p[2]]})}}}else e.wu=0}};
// 飛ぶ敵が立っている柱をすり抜けないよう、近い時だけ横へずらす
const KEEP=new Set(['post','burrow','bull','scorp','cobra']);
export function apart(f){if(f.mode!=='rail')return;const Q=f.d_.W;for(const e of f.E){if(!e.rc||e.own||KEEP.has(e.k))continue;const s=f.s+e.rc[0];for(const q of Q){const P=q.P,a=P.s-s;if(a>34||a<-34||q.st!=='up'||e.p[1]>P.y+P.h+8)continue;const R=(P.r+e.rad*.8+3)*(1-(a/34)**2),d=e.rc[1]-P.l;if(Math.abs(d)<R){const m=(d<0||d===0&&P.l>0?-1:1)*R-d;e.p=mad(e.p,P.R,m)}}}}
