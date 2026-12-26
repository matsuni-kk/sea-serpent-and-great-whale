// 内蔵ブラウザの本物の画面で、好きな瞬間を並べて見る道具(撮影の席は要らない)。 ?stage=<面>&dev=1&auto=1 を開いてから
//   const m=await import('/tools/絵/窓で見る.js');await m.grab({from:0,n:9,skip:60,when:m.side})   from=0道中 2ボス / when=残す条件 / ms=打ち切り(既定40秒)
// 絵は描いた直後の同じ処理の中で写す(後で写すと真っ黒になる)
const G=()=>window.__g;
export const side=f=>{let m=0;for(const a of f.A){if(a.k!==0||a.t<.03||a.t>.09)continue;const v=[0,1,2].map(k=>a.v[k]-f.f[k]*(f.vs||0)*.8),l=Math.hypot(...v)||1;m=Math.max(m,1-(v[0]*f.f[0]+v[1]*f.f[1]+v[2]*f.f[2])/l)}return m>.18};
export async function grab({from=null,n=9,skip=0,gap=20,when=()=>true,before,cols=3,w=640,h=360,ms=40000,dt=1/60}={}){const g=G(),f=g.f,cv=document.getElementById('c');document.getElementById('sheet')?.remove();if(from!==null)g.start(from);document.getElementById('hud').style.opacity=0;window.__stop=true;
 const c=document.createElement('canvas');c.id='sheet';c.width=cols*w;c.height=Math.ceil(n/cols)*h;const x=c.getContext('2d'),t0=performance.now(),info=[];x.font='20px sans-serif';let k=0,last=-1e9,i=0;
 for(;k<n&&performance.now()-t0<ms;i++){before?.(f,i);g.tick(dt);if(i>=skip&&i-last>=gap&&when(f,i)){last=i;const s=Math.max(w/cv.width,h/cv.height),sw=w/s,sh=h/s;x.drawImage(cv,(cv.width-sw)/2,(cv.height-sh)/2,sw,sh,k%cols*w,(k/cols|0)*h,w,h);x.fillStyle='#fff';x.fillText(String(i),k%cols*w+8,(k/cols|0)*h+24);k++}if(i%2===0)await g.g.d.queue.onSubmittedWorkDone()}
 c.style.cssText='position:fixed;inset:0;width:100%;height:auto;z-index:99999;background:#000';document.body.append(c);const X=f.X;return JSON.stringify({枚:k,コマ:i,s:f.s|0,秒:((performance.now()-t0)/1000).toFixed(1),X:X&&{act:X.act,t:+(X.t||0).toFixed(2)},err:g.g.errors?.slice(0,3)})}
export const live=()=>{document.getElementById('sheet')?.remove();window.__stop=false};
