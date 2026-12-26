// 大きな生き物の動きの部品。どのボスでも使える。秒と角度(ラジアン)で書き、1コマの長さが変わっても同じ動きになる
//  blow(t,{at,w,s,h,r}) 一撃の時間。at秒に当たる。w=溜め s=振り h=止め r=戻り(秒)。返り値 [溜め0..1, 振り0..1+]
//    形 = mixP(待機, [溜め, 溜めの形], [振り, 当たった形])。溜めは「すっと引いて、じりじり深くなる」。振りはだんだん速くなり、当たった所で少し行き過ぎて止まる
//  new Springs(数, 速さ, 粘り)  たくさんの数をまとめてばねで追わせる。粘り<1で揺れ戻す。行動が変わっても勢いが残るので、形が飛ばない。push(i,v)で撃たれた揺れを足す
//  new Past(秒)  値の並びを覚え、at(遅れ秒, i)で少し前の値を読む。付け根からの距離に比例した遅れで読むと、力が付け根から先へ伝わる
//  new Limb(節の数, 節の長さ)  長さの変わらない鎖。aim[i]へ曲がろうとしながら、付け根が動くと先が置いていかれ、遅れて追いつく(尾・触手・首・腕)
//  new Trail(間隔)  通った跡をたどる体(蛇・海蛇・もぐら)。from(節)で今の体の形から始めると、つなぎ目が出ない
//  flap(φ)  羽ばたき。打ち下ろしは速く(36%)、引き上げはゆっくり。1=上 -1=下。 lift(φ) 打ち下ろすと体が上がる量
//  spread(点, u)  根元から先までの曲げの角度を、数個の数からなめらかに作る
// 目安(手本20体の測定。体長は頭から尾の先まで): 溜め0.3〜0.7秒・逆へ20〜35度、振り0.2〜0.4秒・50〜80度、止め0.6〜1.4秒、戻り0.7〜1.0秒
//  頭は腰より0.15〜0.23秒、尾の先は0.2〜0.6秒、翼の先は0.1〜0.3秒遅れる。待機の息は1周1.6〜4秒、体の上下は体長の2〜10%。体が大きいほど長い方を使う
import{sat,smooth,lerp,add,sub,mul,mad,dot,norm,len,dist,mix3}from'./math.js';
export const blow=(t,{at,w=.7,s=.3,h=.5,r=.9})=>{const a=t-(at-s-w),b=t-(at-s),c=t-at;if(a<=0)return[0,0];
 if(b<=0){const u=a/w;return[.86*(1-(1-sat(u/.62))**2.4)+.14*u,0]}
 if(c<=0){const u=b/s;return[1-smooth(0,.55,u),u**2.1]}
 const k=1+.10*Math.exp(-c*7)*Math.sin(c*21);return[0,c<h?k:k*(1-smooth(0,1,(c-h)/r))]};
// 待機の形に、溜めの形と振りの形を割合で混ぜる。形は同じ長さの数の並び
export const mixP=(n,...L)=>{const o=n.slice();for(const[k,p]of L)if(k)for(let i=0;i<o.length;i++)o[i]+=(p[i]-n[i])*k;return o};
export class Springs{constructor(n,w=12,z=.7){this.x=new Float64Array(n);this.v=new Float64Array(n);this.w=w;this.z=z}
 set(a){for(let i=0;i<a.length;i++){this.x[i]=a[i];this.v[i]=0}return this}
 push(i,v){this.v[i]+=v}
 step(a,dt,w=this.w,z=this.z){for(let i=0;i<this.x.length;i++){const k=w.length?w[i]:w,d=1+2*dt*z*k+dt*dt*k*k;this.v[i]=(this.v[i]+dt*k*k*(a[i]-this.x[i]))/d;this.x[i]+=this.v[i]*dt}return this.x}}
export class Past{constructor(T=.8){this.T=T;this.L=[];this.t=0}
 add(a,dt){this.t+=dt;this.L.push([this.t,Float64Array.from(a)]);while(this.L.length>2&&this.L[1][0]<this.t-this.T)this.L.shift()}
 at(d,i){const L=this.L,q=this.t-d;let a=0,b=L.length-1;if(b<0)return 0;if(q<=L[0][0])return L[0][1][i];if(q>=L[b][0])return L[b][1][i];while(b-a>1){const m=a+b>>1;if(L[m][0]<=q)a=m;else b=m}return lerp(L[a][1][i],L[b][1][i],(q-L[a][0])/(L[b][0]-L[a][0]||1))}}
export class Limb{constructor(n,seg){this.n=n;this.seg=seg;this.d=[];this.v=[];this.p=[]}
 // 今の体の形から始める。P=付け根から先への点(n+1個)
 from(P){this.p=P.map(p=>p.slice());this.d=[];this.v=[];for(let i=0;i<this.n;i++){this.d.push(norm(sub(P[i+1],P[i])));this.v.push([0,0,0])}return this}
 // root=付け根の新しい位置 aim=節ごとの行きたい向き w(i)=曲がる速さ z=粘り drag=付け根が動いた時に先がその場に残る割合
 step(root,aim,dt,w,z=.6,drag=1){const o=[root.slice()];for(let i=0;i<this.n;i++){let d=this.d[i];const q=norm(sub(this.p[i+1],o[i]));d=drag>=1?q:norm(mix3(d,q,drag));const k=w(i),e=sub(aim[i],d),den=1+2*dt*z*k+dt*dt*k*k;let v=mul(mad(this.v[i],e,dt*k*k),1/den);v=mad(v,d,-dot(v,d));d=norm(mad(d,v,dt));this.v[i]=v;this.d[i]=d;o.push(mad(o[i],d,this.seg))}return this.p=o}}
export class Trail{constructor(min=1){this.m=min;this.L=[]}
 from(P){this.L=P.map(p=>p.slice());return this}
 lead(p){const L=this.L;if(L.length<2||dist(L[1],p)>this.m)L.unshift(p.slice());else L[0]=p.slice()}
 // 頭から i*seg の所の点を n 個。跡が足りない所は、最後の向きへ延ばす
 pts(n,seg){const L=this.L,o=[];let j=0,d=0;for(let i=0;i<n;i++){const need=i*seg;while(j<L.length-1){const l=dist(L[j],L[j+1]);if(d+l>=need)break;d+=l;j++}if(j>=L.length-1){const e=L[L.length-1],q=L.length>1?norm(sub(e,L[L.length-2])):[0,-1,0];o.push(mad(e,q,need-d))}else o.push(mix3(L[j],L[j+1],(need-d)/(dist(L[j],L[j+1])||1)))}if(L.length>j+90)L.length=j+90;return o}}
const TAU=6.2831853,fr=a=>((a/TAU)%1+1)%1;
export const flap=a=>{const u=fr(a);return u<.36?Math.cos(u/.36*Math.PI):-Math.cos((u-.36)/.64*Math.PI)};
export const lift=a=>-flap(a-.75); // 翼が下り切る少し後に、体が一番高い
export const up_=a=>{const u=fr(a);return u<.36?0:Math.sin((u-.36)/.64*Math.PI)}; // 引き上げている間だけ1(翼を半分たたむ、膜をたるませる)
export const spread=(P,u)=>{const n=P.length-1,x=sat(u)*n,i=Math.min(n-1,x|0),t=x-i,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n,i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))};
