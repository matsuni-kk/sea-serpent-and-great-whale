// 雪崩。右の斜面の雪庇を撃つと落ち、斜面を下りながら自機と並んで走り、下の砲台を飲み込む
import{lerp,sat,smooth,dist}from'../../math.js';
export const LIPS=[8760,9420,9980,10420,11060];
export function place(f){const G=f.g_;while(G.li<LIPS.length&&LIPS[G.li]<f.s+640){const s=LIPS[G.li++];if(s>f.s+80)f.unit('lip',{m:'lip',src:1,s,l:168,y0:31,on:false,p:f.P(s,168,31)})}}
export function start(f,s,env){const G=f.g_;G.av.push({s,s0:s,t:0,T:6.4,env,V:env?null:f.vol(),n:0});f.emit('avgo',{p:f.P(s,168,31),env})}
// 雪の先頭の左右の位置。上から1.5秒で谷の右半分まで来る
export const front=a=>lerp(170,30,smooth(0,1.7,a.t));
export function step(f,dt){const G=f.g_;for(const a of G.av){a.t+=dt;a.s+=(f.vs||150)*lerp(.55,1.04,smooth(.3,1.8,a.t))*dt;const x=front(a),ds=a.s-f.s;if(a.V)a.V.w=.4;
  for(const e of f.E){if(e.gone||e.hp<=0||!e.rc||e.k==='lip'||e.own)continue;if(e.rc[1]>x-6&&e.rc[1]<175&&Math.abs(e.rc[0]-ds+34)<128&&e.rc[2]<26){a.n++;f.emit('bury',{p:e.p.slice()});f.damage(e,99,a.V,e.p,6)}}
  // 右へ寄りすぎると、自機も巻かれる。先頭が下りきるまでの1.7秒が予兆
  if(a.t>1.5&&a.t<a.T-.4&&f.phase==='play'&&f.l>27&&ds>-40&&ds<150){f.why='雪崩';f.hurt(1,f.p);f.why=null}}
 G.av=G.av.filter(a=>a.t<a.T)}
