// 煙が、自機の行く手・敵弾・空母を隠さないようにする。共通の爆発は、立体の煙を4〜6秒その場に残す。連なると画面全体が橙か茶色の一色になる
// 火の玉の大きさと明るさは変えず、残る煙だけを薄く短くする。突き抜ける時は、近づくほど薄くして前を開ける
import{sat,dist,sub,dot}from'../../math.js';
const MAX=6;
export function haze(cx){const{f,fx,dt,cam}=cx,X=fx.X,U=f.g_.U||0,ring=f.mode==='ring',c=cam?.p||f.p;let n=0;
 // 新しい煙から数え、上限を超えた古い煙は早く消す
 for(let i=X.vols.length-1;i>=0;i--){const q=X.vols[i];if(q.kind!==0||q.t<0)continue;if(!q.sw){q.sw=1;q.L*=q.k<.4?.36:.52;q.d0=q.den*(ring?.66:.80)}
  q.den=q.d0*(.10+.90*sat((Math.min(dist(q.p,c),dist(q.p,f.p)+20)-q.R*.60)/(q.R*1.0)));if(!(dt>0))continue;if(++n>MAX)q.t+=dt*2.4;
  // 円形戦の空母は水の流れの中を走っているので、煙は船尾の側へ吹き流れる
  if(ring){const k=sat(q.t*1.7);q.p=[q.p[0]-U*.62*k*dt,q.p[1]+6*k*dt,q.p[2]]}}
 // 低く飛ぶ時に機体を包む霧。波の陰に入るたびに出て敵弾を隠すので、円形戦では止める。道中は薄くする
 if(ring){X.wet=0;X.wt=1}else if(X.wa>.4)X.wa=.4}
// 煙の粒(種類2)の間引き。出す側は1コマごとに出しているので、コマ数で濃さが変わらないようにする。行く手に近い煙ほど薄くする
export const thin=(V,p)=>{if(Math.random()>V.q)return 0;if(V.ring||!V.fp)return 1;const d=sub(p,V.fp),a=dot(d,V.ff),l=Math.hypot(d[0]-V.ff[0]*a,d[1]-V.ff[1]*a,d[2]-V.ff[2]*a);return .22+.78*sat((l-14)/72)};
