// まとめ撮り: run.sh shots.mjs 幅x高さ 命令...
//  go:道のり:秒:名前   その場から自動で飛んで撮る / more:秒:名前  続けて / boss:秒:名前  門番から自動で / view:道のり:cx,cy,cz:ax,ay,az:画角:名前  景色だけ / bv:秒:cx,cy,cz:画角:名前 ボスを横から
//  x:秒:名前  ボスが現れてからその秒だけ進めて撮る(門番は自動で壊れたことにする) / xv:cx,cy,cz:画角:名前  その場で止めて、ボスの中心からその位置のカメラで / xm:秒:名前  カメラを自機へ戻して続ける
import{boot,size,grab,adv as advB}from'./boot.mjs';import{P,S}from'./base.mjs';const[wh,...cmd]=Deno.args,[w,h]=wh.split('x').map(Number),t0=performance.now(),G=await boot(),el=()=>((performance.now()-t0)/1000).toFixed(1);console.log('起動',el()+'秒','エラー',G.g.errors.length);size(w,h,1);const q=G.g.d.queue,f=G.f;
let sd=7;Math.random=()=>{sd=Math.imul(sd^sd>>>15,1|sd);sd^=sd+Math.imul(sd^sd>>>7,61|sd);return((sd^sd>>>14)>>>0)/4294967296};
const adv=(n,d)=>advB(G,n,q,d);
async function go(s,sec,from=0){globalThis.__cam=null;await G.run(0);G.start(from);const W=f.T.WAVES;if(!from){f.s=s;f.wave=0;while(f.wave<W.length&&W[f.wave][0]<s-500)f.wave++;f.mi=99;f.place_();G.ST.reset(f,0,true);f.lv=1}f.shield=9;f.inv=1e9;await adv(Math.max(14,sec*60|0))}
const note=(n)=>console.log(n,'s',f.s|0,'h',f.h|0,f.X?.act||f.zone,'敵',[...new Set(f.E.map(e=>e.k))].join(','),'三角形',(G.R.stats.tri/1e6).toFixed(2)+'M',el()+'秒');
const V=s=>s.split(',').map(Number);
//  gr:露出倍率,締まり,影r,影g,影b  以後の絵の露出と締まりを仮に変える(look.js を書き換えずに比べる)。gr:0 で元に戻す
const LKm=G.LK,LK0={e:LKm.expo,g:LKm.grade};
for(const c of cmd){const a=c.split(':'),n=a.at(-1);try{
 if(a[0]==='go')await go(+a[1],+a[2]);else if(a[0]==='more')await adv(Math.max(14,a[1]*60|0));else if(a[0]==='boss')await go(0,+a[1],2);
 else if(a[0]==='x'){await go(0,.3,2);for(let k=0;!f.X&&k<120;k++){for(const e of f.E)if(k>2)e.hp=Math.min(e.hp,.01);await adv(60,0)}console.log('ボス',f.X?'出現':'出ない',f.mode);await adv(Math.max(14,a[1]*60|0))}
 else if(a[0]==='gr'){const v=V(a[1]);if(v[0]){LKm.expo=c=>(LK0.e?.(c)??1)*v[0];LKm.grade=()=>v.slice(1);console.log('仮の露出',v.join(' '))}else{LKm.expo=LK0.e;LKm.grade=LK0.g}continue} else if(a[0]==='xm'){globalThis.__cam=null;await adv(Math.max(14,a[1]*60|0))}
 else if(a[0]==='xv'){const p=V(a[1]),X=f.X.p;globalThis.__cam={p:[X[0]+p[0],X[1]+p[1],X[2]+p[2]],t:[X[0],X[1],X[2]],f:+a[2]||1};const st=f.step;f.step=()=>{};await adv(16);f.step=st}
 else if(a[0]==='view'){await go(+a[1],.02);f.E.length=0;f.B.length=0;const p=V(a[2]),t=V(a[3]),s=+a[1];globalThis.__cam={p:f.P(s+p[0],p[1],p[2]),t:f.P(s+t[0],t[1],t[2]),f:+a[4]||1};const st=f.step;f.step=()=>{};await adv(16);f.step=st}
 else if(a[0]==='bv'){await go(0,+a[1],2);const p=V(a[2]),X=f.X.p;globalThis.__cam={p:[X[0]+p[0],X[1]+p[1],X[2]+p[2]],t:[X[0],X[1],X[2]],f:+a[3]||1};const st=f.step;f.step=()=>{};await adv(16);f.step=st}
 await grab(n);note(n)}catch(e){console.log('✗',c,e.stack.slice(0,500))}if(G.g.errors.length){console.log('GPU',G.g.errors.slice(0,3).join('\n').slice(0,1200));G.g.errors.length=0}}
Deno.exit(0);
