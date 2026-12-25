// 全区間の撮影と、弱い区間探し。都合のよい1枚だけで判断しないため、道のりを等間隔に切って、ゲーム中のカメラのまま撮る。
// 画面のコンソールで: import('/tools/strip.js').then(m=>m.strip())  → 終わると window.__strip に結果。画像は 画面/<面>_全区間.jpg
// 数字は「先に見直す区間」を探すためだけの物。合格の証明には使わない(合否は 下限の手本 と並べて、経緯を知らない人の目で決める)
const N=(c,w,h)=>{const k=document.createElement('canvas');k.width=w;k.height=h;k.getContext('2d',{willReadFrequently:true}).drawImage(c,0,0,w,h);return k};
const lum=k=>{const d=k.getContext('2d').getImageData(0,0,k.width,k.height).data,o=new Float32Array(d.length/4);for(let i=0;i<o.length;i++)o[i]=(.2126*d[i*4]+.7152*d[i*4+1]+.0722*d[i*4+2]);return o};
const grad=(L,w,h)=>{let s=0;for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){const i=y*w+x;s+=Math.abs(L[i]-L[i+1])+Math.abs(L[i]-L[i+w])}return s/(w*h)};
// 大=形の抜き差し 中=模様や部材 細=表面。どれか1つでも手本の最低より下なら、その区間を先に見直す
export function measure(c){const a=N(c,960,540),b=N(c,240,135),d=N(c,60,34),A=lum(a),B=lum(b),D=lum(d);let k=0,w=0;for(const v of A){if(v<6)k++;if(v>250)w++}
 const px=b.getContext('2d').getImageData(0,0,240,135).data;let warm=0,cool=0;for(let i=0;i<px.length;i+=4){const t=px[i]-px[i+2];if(t>14)warm++;else if(t<-14)cool++}const n=240*135;
 return{大:+grad(D,60,34).toFixed(1),中:+grad(B,240,135).toFixed(1),細:+grad(A,960,540).toFixed(2),黒つぶれ:+(k/A.length*100).toFixed(1),白とび:+(w/A.length*100).toFixed(1),暖色:Math.round(warm/n*100),寒色:Math.round(cool/n*100)}}
const send=async(name,k)=>{const b=await new Promise(r=>k.toBlob(r,'image/jpeg',.9));try{return(await fetch('/画面/'+encodeURIComponent(name),{method:'POST',body:b})).status}catch(e){return String(e)}};
export async function strip({n=12,sec=1.2,from=.02,to=.97,save=true}={}){const g=__g,f=g.f,id=g.ST.id,cp=g.ST.cps?.at(-1),/* 航路の途中からボスが始まる面は、そこまでを道中とする */L=id!=='sea'&&cp&&g.ST.cps.length>1&&cp.s>g.C.L*.3?Math.min(g.C.L,cp.s):g.C.L,c=document.getElementById('c'),R=[],S=document.createElement('canvas');window.__stop=true;window.__strip='撮影中';S.width=480*4;S.height=270*Math.ceil(n/4);const x=S.getContext('2d');x.font='600 18px sans-serif';
 const hud=['hud','ov'].map(i=>document.getElementById(i));for(const h of hud)h.style.opacity=0;document.getElementById('title')?.classList.remove('on');
 for(let i=0;i<n;i++){const s=L*(from+(to-from)*i/(n-1));g.start(0);f.s=s;f.lv=1;f.shield=9;const W=f.T.WAVES,M=f.T.MINES,O=f.T.RINGS;f.wave=f.mi=f.ri=0;while(f.wave<W.length&&W[f.wave][0]<s-120)f.wave++;while(f.mi<M.length&&M[f.mi][0]<s+200)f.mi++;while(f.ri<O.length&&O[f.ri][0]<s+40)f.ri++;f.place_();g.ST.reset?.(f,0,false);g.cutNow();
  await g.run(sec);g.tick(1/600);/* 描いた直後でないと黒く写る */const m=measure(c);m.s=f.s|0;m.区域=f.zone;m.三角形=+(g.R.stats.tri/1e6).toFixed(2);R.push(m);const X=i%4*480,Y=(i>>2)*270;x.drawImage(c,X,Y,480,270);x.fillStyle='#000a';x.fillRect(X,Y,210,26);x.fillStyle='#fff';x.fillText(`${i+1} ${m.区域} ${m.s}m`,X+8,Y+19);window.__strip=`撮影中 ${i+1}/${n}`}
 for(const h of hud)h.style.opacity='';const st=save?await send(id+'_全区間.jpg',S):0;return window.__strip={面:id,保存:st,行:R,エラー:g.g.errors.slice(0,3)}}
