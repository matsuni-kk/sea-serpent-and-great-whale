// 自機の見た目の動き。当たり判定・弾道・操作は fight.js のまま変えず、描く位置と向きだけに重さを足す。
// 傾きは横へ動くより先に入り、行き過ぎて戻る。撃つ・被弾・加速・大出力ビームは、ばねを蹴って体が動く。
import{add,sub,mul,mad,dot,norm,lerp,clamp,sat,qlook,qmul,qaxis}from'./math.js';import{K}from'./fight.js';
const sp=(w,z)=>({x:0,v:0,w,z}),go=(s,t,dt)=>{const n=Math.max(1,Math.ceil(dt*180)),h=dt/n;for(let i=0;i<n;i++){s.v+=((t-s.x)*s.w*s.w-2*s.z*s.w*s.v)*h;s.x+=s.v*h}return s.x};
// 横転: 逆へ小さく溜めてから一気に回り、勢いを残して終わる(残りの勢いは傾きのばねが受けて、行き過ぎて戻る)
const A=.10,EN=.22,spin=u=>{if(u<A)return-.024*Math.sin(u/A*1.5708);const w=(u-A)/(1-A);return-.024*Math.pow(1-w,4)+lerp(1-Math.pow(1-w,1.9),w,EN)};
export class JetFeel{
 constructor(){this.reset()}
 reset(){Object.assign(this,{ro:sp(12.5,.44),ya:sp(15,.52),pi:sp(14,.50),z:sp(9.5,.42),y:sp(11,.45),x:sp(10,.5),was:0,st:0,t:0,sd:1,p:null,q:null,on:0});return this}
 ev(e,f){const s=this;switch(e.t){
  case'laser':{const k=[1,1.25,1.55][f.lv]*(f.lz?0:1),d=e.sd>0?1:-1;s.z.v-=4.6*k;s.ya.v+=d*.16*k;s.ro.v+=d*.34*k;s.pi.v+=.10*k;break}
  case'cshot':s.z.v-=20;s.pi.v+=.9;break;
  case'lzfire':s.z.v-=46;s.pi.v+=1.5;s.ro.v+=(s.sd=-s.sd)*1.1;break;
  case'lzoff':s.z.v+=9;break;
  case'salvo':case'mshot':s.y.v-=5;s.pi.v+=.35;break;
  case'dmg':s.sd=-s.sd;s.ro.v+=s.sd*8.5;s.pi.v+=(s.sd>0?1:-.6)*2.2;s.ya.v-=s.sd*1.6;s.z.v-=17;s.y.v-=6;break;
  case'deflect':s.ro.v+=(s.sd=-s.sd)*2.4;s.z.v-=5;break;
  case'item':case'ring':s.z.v+=7;break;
  case'clutch':s.z.v+=12;break}}
 // stage=噴射の段階 pull=点火の溜め(0〜1)
 step(dt,f,stage,pull,cut){if(cut||!this.q)this.reset();const s=this,g=f.lim(),X=clamp(f.cx*1.2,-1,1),Y=clamp(f.cy*1.25,-1,1),tl=X>0?X*g[1]:X*g[0],th=Y>0?Y*g[3]:Y*g[2],mv=f.lz?2.2:3.4;s.t+=dt;
  if(dt>0){// 行きたい向きへ先に傾く。横の速さはあとから付いてくる
   const al=f.phase==='play'?1:0,ld=clamp(((tl-f.l)*mv-f.vl)*.015,-.62,.62)*al,lv=clamp(((th-f.h)*mv-f.vh)*.006,-.22,.22)*al;
   const rb=clamp(f.roll*1.12+ld,-1.38,1.38)+.018*Math.sin(s.t*1.7)+.010*Math.sin(s.t*4.3+1);
   if(f.rl>0)s.was=1;else if(s.was){s.was=0;s.ro.v+=f.dash*6.283*EN*1.25/K.rollT}
   go(s.ro,rb,dt);const a=f.aimP?norm(sub(f.aimP,f.p)):f.f,x=clamp(dot(a,f.rt),-.7,.7),y=clamp(dot(a,f.up),-.5,.5);
   go(s.ya,x*.62+f.vl*.0045+ld*.10,dt);go(s.pi,y*.62+f.vh*.0055+lv+(s.lzc||0)*-.05,dt);
   const lz=f.lz,ch=lz&&lz.t<.28?sat(lz.t/.28):0,fi=lz&&lz.t>=.28&&lz.end===undefined?1:0,tr=fi*(.16*Math.sin(s.t*83)+.12*Math.sin(s.t*131+1));s.lzc=ch;
   if(stage>s.st&&s.st>0)s.z.v+=26+8*(stage-2);s.st=stage;
   go(s.z,-1.1*pull-1.5*ch-1.7*fi+tr+(stage>2?1.3*(stage-2):0),dt);go(s.y,.16*Math.sin(s.t*1.3)+.07*Math.sin(s.t*3.1)-Math.abs(s.ro.x)*.28,dt);go(s.x,clamp(-(tl-f.l)*.020,-.8,.8)*al,dt);
   s.z.x=clamp(s.z.x,-4.2,6)}
  const jf=norm(add(f.f,add(mul(f.rt,s.ya.x),mul(f.up,s.pi.x)))),sn=f.rl>0?f.dash*6.283*spin(1-sat(f.rl/K.rollT)):0,q=qlook(jf,s.ro.x+sn);
  s.q=f.la?qmul(qaxis(f.rt,f.la),q):q;s.o=f.lp>0?[0,0,0]:add(mul(f.f,s.z.x),add(mul(f.rt,s.x.x),mul(f.up,s.y.x)));f.vq=s.q;f.vo=s.o;s.p=add(f.p,s.o);
  s.flare=!!(f.lz&&(f.lz.t<.28||f.lz.t<.75&&f.lz.end===undefined));return s}}
