// 跳ね返り。磨かれた青い氷に当たった弾とビームは1回だけ跳ね、強さが1.5倍になる。白い雪と荒れた氷では砕けて消える
import{add,sub,mul,mad,dot,cross,norm,len,dist,sat,lerp,clamp}from'../../math.js';import{at,faceAt,zone,Z0}from'./plan.js';import{plateHit,plateRay}from'./castle.js';import{armor}from'./mobs.js';
export const UP=1.5,RNG=330;
const right=(f,s)=>norm(cross(f.dir(s),[0,1,0])),W=(f,s)=>at(f.C.main,clamp(s,0,f.end)).w;
// 荒れた面のおおよその位置。弾が雪に当たった時だけ使う
const soft=(f,s,l,v,w)=>{const z=zone(s),a=Math.abs(l),c=at(f.C.main,clamp(s,0,f.end)).c;if(v<-c-3)return true;if(z===1||z===3)return a>w+11;if(z===2){if(l<0)return a>w+10&&v<58;const e=Math.max(0,l-w*.35);return v<-c+e*e/(e+70)*.7-2}return false};
// 自機から見た、まっすぐな線が最初に当たる磨かれた氷。無ければ null
export function trace(f,p,d,max=430){let a=f.inv_(p);const st=11;for(let k=st;k<=max;k+=st){const b=f.inv_(mad(p,d,k)),s=f.s+b[0],w=W(f,s);if(Math.abs(b[1])>=w){const x=Math.abs(a[1]),u=sat((w-x)/(Math.abs(b[1])-x||1)),q=mad(p,d,k-st+st*u),sd=b[1]<0?-1:1,v=lerp(a[2],b[2],u),F=faceAt(f.s+lerp(a[0],b[0],u),sd);if(!F||v>F.v1+3||v<-40)return{p:q,s,sd,F:null};const r=right(f,s);return{p:q,s,sd,F,d:norm(mad(d,r,-2*dot(d,r))),v}}a=b}return null}
// 跳ねた後の線の近くにいる相手。盾の機械は広めに拾う
export function pick(f,p,d,no){let g=null,m=1e9;for(const e of f.targets()){if(e===no||e.k==='lip')continue;const w=sub(e.p,p),k=dot(w,d);if(k<8||k>RNG)continue;const x=len(mad(w,d,-k)),R=(e.k==='aegis'?11+k*.055:5+k*.02)+e.rad*.5;if(x<R&&x-(e.k==='aegis'?8:0)<m){m=x-(e.k==='aegis'?8:0);g=e}}return g}
// 照準の先の予告。hit=当たる点 end=跳ねた先 e=跳ねた先で当たる相手
export function look(f){const G=f.g_;G.pv=null;if(f.phase!=='play'||!f.aimP)return;const p=f.nose(),d=norm(sub(f.aimP,p));
 if(f.mode==='ring'){const h=plateRay(f,p,d);if(h)G.pv={a:h.p,b:h.end,e:h.ok?f.X.heart:null,pl:h.e,ok:h.ok};return}
 const h=trace(f,p,d);if(!h)return;if(!h.F){G.pv=null;G.sn_=h.p;return}const e=pick(f,h.p,h.d);G.pv={a:h.p,b:e?e.p.slice():mad(h.p,h.d,150),e,F:h.F,ok:!!e}}
const vol=()=>({kills:0,w:0,t:0,bn:1});
// 弾を1つずつ調べる。true を返すと弾は消える
export function block(f,b){if(b.k===3||b.w||b.k===2)return false;if(f.mode==='ring')return plateHit(f,b);
 const n=f.inv_(b.p),s=f.s+n[0],w=W(f,s),v=n[2];if(Math.abs(n[1])<w-.5)return v<-at(f.C.main,clamp(s,0,f.end)).c-2&&zone(s)>0?puff(f,b,b.p):false;
 const sd=n[1]<0?-1:1,F=faceAt(s,sd);if(F&&v<F.v1+3&&v>-40){if(b.bn)return puff(f,b,b.pp,1);
  const fv=mul(f.f,f.vs||0),r=right(f,s),o=sub(b.v,fv);if(dot(o,r)*sd<=0)return false;const p=mad(b.p,r,-(Math.abs(n[1])-w+.4)*sd),V=len(o),d=norm(mad(o,r,-2*dot(o,r))),e=pick(f,p,d);
  b.p=p;b.bn=1;b.d*=UP;b.tg=e;b.t=0;const D=e?dist(e.p,p):0;if(b.k===1){b.V.bn=1;b.T=e?clamp(D/430,.12,1):.7}else{b.V=vol();b.T=Math.max(.05,D/Math.max(V,1))}b.v=add(e?mul(norm(sub(e.p,p)),V):mul(d,V),fv);if(b.hs)b.hs=[];
  f.g_.bn++;f.emit('bounce',{p:p.slice(),n:mul(r,-sd),big:b.k===1,d});return false}
 return soft(f,s,n[1],v,w)?puff(f,b,b.p):false}
const puff=(f,b,p,ice)=>{f.emit('puff',{p:p.slice(),ice,big:b.k===1});return true};
// ビーム: 氷に当たった先へもう1本。跳ねた光は盾の裏を焼く
export function laser(f,z,at_,dt){const G=f.g_;G.lz=null;if(!z.on||z.end!==undefined)return;if(f.mode==='ring'){const h=plateRay(f,z.p,z.d);if(h){G.lz={a:h.p,b:h.end,e:h.ok?f.X.heart:null};if(h.ok&&(z.tb=(z.tb||0)-dt)<=0){z.tb+=.1;f.damage(f.X.heart,2.2*f.lo.bD*z.k*UP,z.Vb||=vol(),f.X.heart.p,3)}}return}
 const h=trace(f,z.p,z.d,520);if(!h?.F)return;const e=pick(f,h.p,h.d),d=e?norm(sub(e.p,h.p)):h.d;G.lz={a:h.p,b:mad(h.p,d,300),e};G.pv=null;
 if((z.tb=(z.tb||0)-dt)>0)return;z.tb+=.1;z.Vb||=vol();for(const q of f.targets()){const w=sub(q.p,h.p),k=dot(w,d);if(k<0||k>300||len(mad(w,d,-k))>q.rad+9)continue;const a=q.hp;f.damage(q,4*UP*f.lo.bD*z.k,z.Vb,q.p,3);if(a>0&&q.hp<=0)z.V.kills++}}
// 正面を受け止める氷の盾。跳ねて裏から来た弾・雪崩・押し合いだけが通る
export function wrap(f){if(f.hasOwnProperty('damage'))return;const B=Object.getPrototypeOf(f);
 f.damage=function(e,n,V,p,k=0){const bn=V?.bn;if(bn&&k===1)n*=UP;
  if(e.k==='aegis'&&!bn&&k!==6&&k!==9){if(k===4)n*=.22;else return clink(this,e,p,k)}
  if(e.k==='heart'&&!bn&&k!==5&&!(e.own.wk>0)){return clink(this,e,p,k)}
  if(e.k==='wolf'&&armor(this,e,n,bn,k,p)===0)return;if(e.k==='mirror')return this.st.mirror(this,e,n,V,p,k);
  if(e.k==='heart')n*=(1+.42*(e.own.ez0||0))*(k===5?.5:bn?1.12:1);// 押し返しは隙を作る技。心臓を大きく削るのは、鏡に通した光
  if(bn&&e.k==='aegis'&&e.hp>0)this.g_.bk=(this.g_.bk||0)+1;
  return B.damage.call(this,e,n,V,p,k)};
 // 予告の線が盾の裏へ通っている時は、近くの敵へ弾を吸い寄せない
 f.bolt=function(P,e){return B.bolt.call(this,P,free(this)?null:e)};f.big=function(P,e,V){return B.big.call(this,P,free(this)?null:e,V)}}
const free=f=>{const q=f.g_?.pv;return q&&q.ok&&f.mode==='rail'};
function clink(f,e,p,k){e.gd_=1;if(!(f.t-(e.ck_||-9)<.09)){e.ck_=f.t;f.emit('clink',{p:(p||e.p).slice(),e,k})}f.g_.cl=(f.g_.cl||0)+1}
