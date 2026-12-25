// 核の遊び: 雲に潜るほど帯電する。6割を超えて放った溜め撃ち・ビームは、敵から敵へ走る。満ちたまま粘ると自分に落ちる
// 雲の中かどうかは cloud.js の dens() (描画と同じ地図・同じ式) で決める
import{add,sub,mul,mad,dist,dot,norm,clamp,lerp,sat,damp}from'../../math.js';import{dens}from'./cloud.js';
// rate=1秒の帯電 rb=艦のまわりの雲での倍率 on=連鎖する量 warn=落雷の予兆秒 n=走る数 d=1体の強さ leak=つないだ盾を抜ける割合 rk=避雷針に普通の弾が効く割合 core=主砲へ走った時の倍率
export const Q={rate:.14,rb:1.9,on:.6,warn:1.2,n:5,d:9,leak:.12,rk:.035,core:9,hop:.07,r1:120,r2:230};
export const spark0=()=>({e:0,c:0,w:0,nc:0,zt:-9,lz:0,poles:[],arcs:0,strikes:0,zaps:0,brk:0});
const BIG=1e4,live=e=>e.on&&e.hp>0&&!e.gone&&!e.hid&&e.k!=='mine';
// 盾でつながった編隊。本当の体力は rl。盾がある間は1割しか通らない
export const mates=(f,e)=>f.E.filter(o=>o.k==='link'&&o.g===e.g&&o.rl>0&&!o.gone);
const guard=(e,rl)=>{e.rl=rl;e.sh=1;e.hp=BIG};
export const shieldUp=guard;
const open=(f,e)=>{if(!e.sh)return;e.sh=0;e.hp=Math.max(.01,e.rl)};
export function guards(f){for(const e of f.E){if(e.k==='link'&&e.sh===undefined&&!e.gone)guard(e,e.hp);
  if(!e.sh||e.gone)continue;if(e.k==='rod'&&!e.on){e.hp=BIG;continue}/* 出番の前の針は巻き添えで傷つかない */const lost=BIG-e.hp;if(lost>0){e.rl-=lost*(e.hot>0?1:e.k==='rod'?Q.rk:Q.leak);e.hp=BIG;if(!(e.tk>f.t)){e.tk=f.t+.11;f.emit('ward',{p:e.p.slice(),e})}if(e.rl<=0){e.sh=0;e.hp=.01;f.damage(e,1,null,e.p)}}
  if(e.k==='link'&&e.sh&&e.t>2&&mates(f,e).length<2)open(f,e)}}
// p から近い順に走らせる。つながった編隊に触れたら、その編隊を先に一巡する
export function shock(f,p,V,first,pow=1){const g=f.g_.z,hit=[];let a=p,k=0;const pool=f.E.filter(live),pick=(r,F)=>{let b=null,m=r;for(const e of pool){if(hit.includes(e)||F&&!F(e))continue;const d=Math.max(0,dist(e.p,a)-e.rad);if(d<m){m=d;b=e}}return b};
 let e=first&&live(first)?first:pick(Q.r1);while(e&&k<Q.n){hit.push(e);const from=a.slice(),q=e,t=k*Q.hop;f.Q.push({t,f:()=>{if(q.gone||q.hp<=0)return;f.emit('arc',{a:from,b:q.p.slice(),e:q,i:hit.indexOf(q)});q.hot=1;q.zp=f.t;if(!(q.sh&&q.k==='link'))f.damage(q,Q.d*pow*(q.k==='core'?Q.core:q.own?2.2:1),V,q.p);q.hot=0;if(q.k==='rod')f.st.rod?.(f,q)}});a=e.p;k++;const G=e.k==='link'?e.g:0,W=e.k==='rod'?e.w:-1;e=(G?pick(400,o=>o.g===G&&o.sh):W>=0?pick(500,o=>o.k==='rod'&&o.w===W):null)||pick(Q.r2)}
 if(!hit.length)return 0;g.arcs++;g.zaps+=hit.length;if(V)V.w=Math.max(V.w||0,k*Q.hop+.25);
 // 編隊の全員に同時に通ったら盾が割れる
 f.Q.push({t:k*Q.hop+.05,f:()=>{const s=new Set(hit.filter(e=>e.k==='link'&&e.sh).map(e=>e.g));for(const G of s){const A=f.E.filter(o=>o.k==='link'&&o.g===G&&o.rl>0&&!o.gone);if(!A.length||A.some(o=>!(o.zp>f.t-.7)))continue;g.brk++;f.emit('wardbreak',{p:A[0].p.slice(),n:A.length,A:A.map(o=>o.p.slice())});for(const o of A){open(f,o);f.damage(o,22,V,o.p)}}}});
 f.emit('zapn',{p:p.slice(),n:hit.length});f.stop(.06,.25,'arc');return hit.length}
// 溜め撃ちが当たった所から走る。blow は爆発のたびに呼ばれるので、帯電した弾かどうかを弾の印で見分ける
export function blow(f,p){const b=f.A.find(b=>b.k===1&&b.el&&b.gone&&!b.done&&dist(b.p,p)<90);if(!b)return;b.done=1;shock(f,p,b.V,null,b.el)}
// 自機に落ちる・狙い撃つ雷の柱。線が先に見え、T秒後に落ちる
export function pole(f,l,T=1.05,o={}){const s=f.s+(o.ring?0:f.vs*T);f.g_.z.poles.push({s,l,t:0,T,w:o.w||6.5,why:o.why||'雷の柱',src:o.src});f.emit('pole',{s,l,T})}
export function sparkStep(f,dt){const z=f.g_.z;const play=f.phase==='play';
 // 雲に潜っている濃さ。回避や宙返りでは止まらない
 z.c=damp(z.c,play?sat(dens(f.C,f.p)*1.5):0,12,dt);z.in=z.c>.25;
 if(play&&z.in&&!(f.X?.act==='die')){const o=z.e;z.e=Math.min(1,z.e+Q.rate*(f.X?Q.rb:1)*dt*lerp(.7,1.12,z.c));if(o<Q.on&&z.e>=Q.on)f.emit('ready',{});}
 if(z.e>=1&&play){if(!z.w){z.w=1e-4;f.emit('over_',{})}z.w+=dt;if(z.w>=Q.warn){z.w=0;z.e=0;z.strikes++;const s=[f.rl,f.lp,f.inv];f.rl=f.lp=f.inv=0;f.why='落雷';f.hurt(1,f.p.slice());f.why=null;f.rl=s[0];f.lp=s[1];f.emit('strike',{p:f.p.slice(),self:1})}}else z.w=0;
 for(const b of z.poles){b.t+=dt;if(!b.hit&&b.t>=b.T){b.hit=1;const d=Math.abs(f.l-b.l);f.emit('strike',{p:f.P(b.s,b.l,0),s:b.s,l:b.l});if(d<b.w&&play){f.why=b.why;f.hurt(1,f.p.slice());f.why=null}}}z.poles=z.poles.filter(b=>b.t<b.T+.5)}
// 避雷針は雷を引き寄せる: 放った方向の65度以内に針があれば、弾はそこへ曲がる。針が無ければ、45度以内の主砲へ
function toRod(f,b){const d=norm(b.v),near=(k,m)=>{let t=null;for(const e of f.E)if(e.k===k&&live(e)){const c=dot(d,norm(sub(e.p,b.p)));if(c>m){m=c;t=e}}return t},t=near('rod',.42)||near('core',.70);if(t&&b.tg!==t){b.tg=t;b.T=clamp(dist(t.p,b.p)/430,.25,1)}}
// 武器の後: 放った弾に帯電を移す。満ちる寸前まで待った一発ほど強い
export function sparkLate(f,dt){const z=f.g_.z;if(f.charges>z.nc){z.nc=f.charges;if(z.e>=Q.on){const b=f.A.filter(b=>b.k===1).pop();if(b){b.el=lerp(1,1.7,sat((z.e-Q.on)/(1-Q.on)));toRod(f,b);z.e=0;z.w=0;f.emit('discharge',{p:f.nose(),k:b.el})}}}
 const L=f.lz;if(L){if(!L.ck){L.ck=1;if(z.e>=Q.on){L.el=3;L.ew=0;L.ep=lerp(1,1.5,sat((z.e-Q.on)/(1-Q.on)));z.e=0;z.w=0;f.emit('discharge',{p:f.nose(),k:1})}}}guards(f)}
export function laser(f,L,at,dt){if(!L.el||(L.ew-=dt)>0)return;const e=f.E.filter(e=>live(e)&&at(e.p,e.rad+9)).sort((a,b)=>dist(a.p,f.p)-dist(b.p,f.p))[0];if(!e)return;L.el--;L.ew=.42;shock(f,e.p,L.V,e,L.ep)}
