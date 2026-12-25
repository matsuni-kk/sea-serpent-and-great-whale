// 仮の曲。150BPM、ニ短調、8小節(12.8秒)の繰り返しを、区間ごとの層に分けて計算で作る。どの層も頭と終わりがつながる。
// 層: pad 和音 / bass 低音の反復 / arp 分散和音 / lead 主題 / top 高い弦 / drA 半分の速さの太鼓 / drB 細かく割った太鼓
import{TAU,rand,fft}from'./snddsp.js';
export const BPM=150,BAR=1.6,BARS=8,LOOP=BAR*BARS,ST=BAR/16;
const N0={C:0,D:2,E:4,F:5,G:7,A:9,B:11},midi=s=>{const m=/^([A-G])([b#]?)(\d)$/.exec(s);if(!m)throw Error('音名 '+s);return N0[m[1]]+(m[2]==='b'?-1:m[2]==='#'?1:0)+12*(+m[3]+1)},hz=m=>440*Math.pow(2,(m-69)/12);
// 区間: 和音は[低音,和音の音...]。旋律は1小節ごとに 音名:長さ(16分音符の数)、-は休み
export const SCENES={
 ocean:{ch:['D2 D4 F4 A4 E5','D2 D4 F4 A4 E5','Bb1 D4 F4 A4 C5','Bb1 D4 F4 A4 C5','F2 C4 F4 A4 G5','F2 C4 F4 A4 G5','C2 C4 E4 G4 D5','A1 C#4 E4 G4 D5'],bass:'x.....x.x...x...',cut:2700,
  lead:['D5:6 A4:2 D5:8','-:16','C5:6 A4:2 C5:8','-:16','D5:6 A4:2 D5:4 E5:4','F5:16','E5:8 D5:8','-:8 A4:4 C#5:4'],arp:[0,2,1,3,2,4,3,1]},
 canyon:{ch:['D2 A3 D4 F4 A4','D2 A3 D4 F4 C5','Bb1 Bb3 D4 F4 A4','C2 G3 C4 E4 G4','G1 Bb3 D4 G4 Bb4','F2 A3 D4 F4 A4','Bb1 Bb3 D4 F4 Bb4','A1 A3 C#4 E4 G4'],bass:'x.xoO.x.xx.oO.xx',cut:2100,
  lead:['D5:6 A4:2 D5:4 E5:4','F5:10 E5:2 D5:4','F5:6 D5:2 Bb4:4 D5:4','E5:12 C5:4','D5:6 Bb4:2 G4:4 Bb4:4','A4:6 D5:2 F5:4 A5:4','F5:6 G5:2 F5:4 D5:4','E5:8 C#5:8'],arp:[0,1,2,3,1,2,3,4]},
 tunnel:{ch:['D2 D3 A3','D2 D3 A3','D2 Eb3 Bb3','D2 D3 A3','D2 D3 F3','D2 D3 F3','D2 Eb3 G3','D2 C#3 E3'],bass:'xx.xx.xoxx.xx.Ox',cut:620,
  lead:['-:12 D4:4','Eb4:6 D4:10','-:12 D4:4','F4:6 Eb4:2 D4:8','-:12 D4:4','F4:6 E4:2 D4:8','-:8 G4:4 F4:4','E4:8 C#4:8'],arp:[0,0,1,0,0,2,0,1],metal:1},
 snow:{ch:['Bb1 D4 F4 Bb4 C5','F2 C4 F4 A4 C5','G1 D4 G4 Bb4 D5','D2 D4 F4 A4 D5','Eb2 Eb4 G4 Bb4 D5','Bb1 D4 F4 Bb4 F5','C2 E4 G4 C5 E5','A1 D4 E4 A4 E5'],bass:'x..x..x...x.x...',cut:2500,
  lead:['F5:12 D5:4','C5:12 A4:4','D5:10 Bb4:2 G4:4','A4:12 D5:4','G5:12 Eb5:4','F5:12 D5:4','E5:8 G5:8','A5:12 E5:4'],arp:[4,2,3,1,2,0,1,2]},
 rift:{ch:['A1 A3 D4 E4 A4','A1 Bb3 D4 F4 Bb4','A1 C4 E4 G4 C5','A1 D4 F4 A4 D5','A1 E4 G4 Bb4 E5','A1 F4 A4 C5 F5','A1 G4 Bb4 D5 G5','A1 A4 C#5 E5 A5'],bass:'xxxxxxxxxxxxxxxx',cut:1300,grow:1,
  lead:['A4:16','Bb4:16','C5:16','D5:16','E5:16','F5:16','G5:16','A5:8 A5:8'],arp:[0,1,2,3,0,1,2,3]},
 city:{ch:['Bb1 Bb3 D4 F4 Bb4','C2 C4 E4 G4 C5','D2 D4 F4 A4 D5','F2 C4 F4 A4 C5','Bb1 D4 F4 Bb4 D5','C2 E4 G4 C5 E5','D2 D4 F4 A4 F5','A1 C#4 E4 A4 E5'],bass:'x.xxO.xxx.xxO.xO',cut:3000,
  lead:['D5:6 F5:2 Bb5:4 A5:4','G5:10 E5:2 G5:4','A5:6 F5:2 D5:4 F5:4','A5:8 C6:8','Bb5:6 A5:2 F5:4 D5:4','E5:6 G5:2 C6:4 Bb5:4','A5:12 F5:4','A5:8 G5:4 E5:4'],arp:[0,2,1,3,2,4,3,4]}};
// 帯域を制限した鋸波の表(半オクターブごと)。折り返しの濁りを出さない
const T=2048,TB=new Map();const saw=(f,sr)=>{const H=Math.max(1,Math.min(400,Math.floor(sr*.45/f))),k=Math.round(Math.log2(H)*2),q=TB.get(k);if(q)return q;const h=Math.floor(Math.pow(2,k/2)),re=new Float64Array(T),im=new Float64Array(T);for(let n=1;n<=h&&n<T/2;n++){const a=Math.pow(Math.cos(Math.PI*n/(2*h+2)),1)/n;im[n]=-a;im[T-n]=a}fft(re,im,true);const t=new Float32Array(T+1);for(let i=0;i<T;i++)t[i]=re[i]*.55;t[T]=t[0];TB.set(k,t);return t};
class Track{constructor(sr,ch){this.sr=sr;this.n=Math.round(LOOP*sr);this.c=Array.from({length:ch},()=>new Float32Array(this.n))}
 // 終わりを越えた分は頭へ回り込ませる
 put(t,len,pan,g,f){const n=len*this.sr|0,o=Math.round(t*this.sr),C=this.c,N=this.n,l=C.length>1?g*Math.cos((pan+1)*.785)*1.2:g,r=g*Math.sin((pan+1)*.785)*1.2;let k=((o%N)+N)%N;for(let i=0;i<n;i++){const x=f(i/this.sr,i);C[0][k]+=x*l;if(C[1])C[1][k]+=x*r;if(++k===N)k=0}}
 // 2周させて定常にしてから書く(つなぎ目で状態が飛ばない)
 run(mk){const F=this.c.map((_,k)=>mk(k)),L=this.c.map(c=>c.slice());for(let p=0;p<2;p++)for(let i=0;i<this.n;i++)for(let k=0;k<L.length;k++){const y=F[k](L[k][i],i);if(p)this.c[k][i]=y}return this}
 // 部屋鳴り: 8本の遅延を混ぜ合わせる。wetぶんだけ足す
 room(wet,rt=1.6,damp=3200,pre=.018){const sr=this.sr,N=this.n,D=[.0297,.0371,.0411,.0437,.0533,.0617,.0683,.0797].map(d=>d*sr|0),B=D.map(d=>new Float32Array(d)),P=D.map(()=>0),z=new Float64Array(8),v=new Float64Array(8),G=D.map(d=>Math.pow(10,-3*d/sr/rt)),c=1-Math.exp(-TAU*damp/sr),L=this.c[0].slice(),R=(this.c[1]||this.c[0]).slice(),w=pre*sr|0,hc=1-Math.exp(-TAU*180/sr);let ha=0,hb=0;
  for(let p=0;p<2;p++)for(let i=0;i<N;i++){const j=(i-w+N)%N;ha+=hc*(L[j]-ha);hb+=hc*(R[j]-hb);const a=L[j]-ha,b=R[j]-hb;let s=0;for(let k=0;k<8;k++){v[k]=B[k][P[k]];z[k]+=c*(v[k]*G[k]-z[k]);s+=z[k]}s*=.25;for(let k=0;k<8;k++){B[k][P[k]]=(k&1?b:a)*.35+z[k]-s;if(++P[k]===D[k])P[k]=0}if(p){this.c[0][i]+=(v[0]+v[2]-v[4]+v[6])*wet;if(this.c[1])this.c[1][i]+=(v[1]-v[3]+v[5]+v[7])*wet}}return this}
 echo(sec,fb,g,lp=2600){const d=Math.round(sec*this.sr);const X=this.c.map(c=>c.slice()),N=this.n,q=1-Math.exp(-TAU*lp/this.sr);for(let k=0;k<X.length;k++){const y=new Float32Array(N);let a=0;for(let p=0;p<3;p++)for(let i=0;i<N;i++){const j=(i-d+N)%N;a+=q*(X[X.length-1-k][j]+y[j]*fb-a);y[i]=a}for(let i=0;i<N;i++)this.c[k][i]+=y[i]*g}return this}
 hp(f){return this.run(()=>{let a=0;const c=1-Math.exp(-TAU*f/this.sr);return x=>{a+=c*(x-a);return x-a}})}
 lp(f){return this.run(()=>{let a=0,b=0;const c=1-Math.exp(-TAU*f/this.sr);return x=>{a+=c*(x-a);b+=c*(a-b);return b}})}
 sat(k){let m=0;for(const c of this.c)for(const v of c)m=Math.max(m,Math.abs(v));const g=k/(m||1);for(const c of this.c)for(let i=0;i<c.length;i++)c[i]=Math.tanh(c[i]*g);return this}
 level(dbfs){let s=0,m=0;for(const c of this.c)for(const v of c){s+=v*v;m=Math.max(m,Math.abs(v))}const g=Math.min(.92/(m||1),Math.pow(10,dbfs/20)/(Math.sqrt(s/this.n/this.c.length)||1));for(const c of this.c)for(let i=0;i<c.length;i++)c[i]*=g;return{sr:this.sr,ch:this.c,loop:true}}}
// 1声: ずらした鋸波を重ね、開閉するフィルターを通す
const voice=(sr,f,{det=[0],env,cut,q=.9,vib=0,R,sub=0,glide=0})=>{const S=saw(f,sr),P=det.map(()=>R()*T),D=det.map(d=>Math.pow(2,d/1200)*f*T/sr);let i1=0,i2=0,a1=0,a2=0,a3=0,G=0,sp=0,vp=R()*6;const k=1/q;return(t,i)=>{if(!(i&15)){G=Math.tan(Math.PI*Math.min(sr*.42,cut(t))/sr);a1=1/(1+G*(G+k));a2=G*a1;a3=G*a2}const v=1+(vib?vib*Math.sin(vp+TAU*5.1*t)*Math.min(1,Math.max(0,t-.12)*3):0)-glide*Math.exp(-t*30);let x=0;for(let j=0;j<P.length;j++){let p=P[j]+=D[j]*v;if(p>=T)p=P[j]-=T;const u=p|0;x+=S[u]+(S[u+1]-S[u])*(p-u)}x/=Math.sqrt(P.length);if(sub){sp+=TAU*f*.5*v/sr;x+=sub*Math.sin(sp)}const v3=x-i2,v1=a1*i1+a2*v3,v2=i2+a2*i1+a3*v3;i1=2*v1-i1;i2=2*v2-i2;return v2*env(t)}};
const ar=(a,len,r)=>t=>Math.min(1,t/a)*(t>len?Math.max(0,1-(t-len)/r):1);
const notes=L=>{const o=[];L.forEach((b,i)=>{let p=i*16;for(const w of b.split(' ')){const[n,d]=w.split(':');if(n!=='-')o.push([p*ST,midi(n),+d*ST]);p+=+d}if(p!==(i+1)*16)throw Error('小節の長さ '+b)});return o};
const LAY={
 pad(S,R){const k=new Track(24000,2);S.ch.forEach((c,b)=>{const n=c.split(' ').map(midi).slice(1),gr=S.grow?.45+.55*b/7:1;for(const[j,m]of n.entries()){const f=hz(m),pan=(j/(n.length-1||1)-.5)*1.3;k.put(b*BAR-.03,BAR+.35,pan,.16*gr,voice(24000,f,{R,det:[-11,-6,-1,4,8,13],vib:.0022,env:ar(.14,BAR,.34),cut:t=>S.cut*(S.metal?.8:.62+.38*Math.sin(TAU*(t+b*BAR)/(BAR*4)))*(S.grow?.6+.8*b/7:1)}));}const lo=hz(midi(c.split(' ')[0])+12);k.put(b*BAR-.02,BAR+.2,0,.2*gr,voice(24000,lo,{R,det:[-5,5],env:ar(.06,BAR,.2),cut:()=>420,sub:.5}))});
  // 8分で息をする。太鼓がなくても拍が分かる
  const d=S.metal?.5:.3;k.run(()=>(x,i)=>{const p=(i/24000/(ST*2))%1;return x*(1-d*Math.exp(-p*5)*Math.min(1,p*11)*1.3)});return k.hp(110).room(.34,S.metal?.9:2.4,2600).level(-21)},
 bass(S,R){const k=new Track(24000,1);S.ch.forEach((c,b)=>{const m=midi(c.split(' ')[0]),lo=m<31?m+12:m;[...S.bass].forEach((s,i)=>{if(s==='.')return;const up=s==='O'?12:s==='o'?7:0,acc=i%4?.72:1,f=hz(lo+up),gr=S.grow?.5+.5*(b*16+i)/128:1;k.put((b*16+i)*ST,ST*1.5,0,.5*acc*gr,voice(24000,f,{R,det:[-6,6],sub:0,env:t=>Math.min(1,t/.004)*Math.exp(-t*5.5)*(t>ST*1.05?Math.max(0,1-(t-ST*1.05)/.04):1),cut:t=>170+(S.metal?700:1150)*acc*gr*Math.exp(-t*17),q:1.5}));const w=TAU*f;k.put((b*16+i)*ST,ST*1.4,0,.34*acc*gr,t=>Math.sin(w*t)*Math.min(1,t/.006)*Math.exp(-t*7)*(t>ST?Math.max(0,1-(t-ST)/.04):1))})});return k.sat(2.1).lp(3200).level(-20)},
 arp(S,R){const sr=32000,k=new Track(sr,2);if(S.metal)return LAY.metal(S,R);S.ch.forEach((c,b)=>{const n=c.split(' ').map(midi).slice(1);for(let i=0;i<16;i++){const a=S.arp[i%8],m=n[a%n.length]+(a>=n.length?12:0)+(i>=8&&b%2?12:0),g=(i%4?.62:1)*(i%2?.8:1)*(S.grow?.35+.65*(b*16+i)/128:1);k.put((b*16+i)*ST,.34,i%2?.45:-.45,.3*g,voice(sr,hz(m),{R,det:[-4,5],env:t=>Math.min(1,t/.005)*Math.exp(-t*13),cut:t=>520+(S.grow?1500+2600*b/7:2700)*g*Math.exp(-t*16),q:1.2}))}});return k.hp(190).echo(ST*3,.36,.34,1900).room(.16,1.4,3400).level(-22.5)},
 // 坑道: 音程のない機械の刻み
 metal(S,R){const sr=32000,k=new Track(sr,2);const hit=(t,f,g,pan,d)=>{let a=0,b=0,y1=0,y2=0;const w=TAU*f/sr,r=Math.exp(-1/(d*sr));k.put(t,d*7,pan,g,()=>{const x=(R.n())*(y1===0&&y2===0?6:.2)*Math.exp(-a*300);a+=1/sr;const y=x+2*r*Math.cos(w)*y1-r*r*y2;y2=y1;y1=y;return y*.12*Math.sin(w)*4})};for(let b=0;b<8;b++)'x.x..x.x.xx.x..x'.split('').forEach((c,i)=>{if(c==='x')for(const q of[1,1.47,2.09])hit((b*16+i)*ST,R.in(300,330)*q*(i%8===5?.7:1),(i%4?.5:1)/q,i%2?.6:-.6,.03/q)});return k.lp(3600).room(.4,1.1,1800,.03).level(-27)},
 lead(S,R){const sr=32000,k=new Track(sr,2);for(const[t,m,d]of notes(S.lead)){const L=d*.96;for(const[o,g,p]of S.metal?[[0,1,0]]:[[0,1,-.12],[-12,.55,.15]])k.put(t,L+.25,p,.3*g,voice(sr,hz(m+o),{R,det:[-9,-3,3,9],vib:.0045,glide:.012,env:ar(.03,L,.22),cut:x=>(S.metal?700:900)+(S.metal?500:3000)*(1-Math.exp(-x*9))*Math.exp(-x*.9),q:.85}))}return k.hp(170).echo(ST*3,.3,.2,2200).room(.26,2.1,3000).level(-21)},
 top(S,R){const sr=32000,k=new Track(sr,2);S.ch.forEach((c,b)=>{const n=c.split(' ').map(midi).slice(-2),gr=S.grow?.5+.5*b/7:1;n.forEach((m,j)=>{while(m<70)m+=12;while(m>84)m-=12;k.put(b*BAR-.03,BAR+.3,j?.7:-.7,.2*gr,voice(sr,hz(m),{R,det:[-14,-8,-3,3,8,14],vib:.003,env:ar(.09,BAR,.28),cut:()=>3600}))})});
  // 16分の細かい刻み。金属の「チッ」ではなく、息の混じった擦れにする
  for(let i=0;i<128;i++){let a=0,b=0;const g=(i%4===2?1:i%2?.42:.6);k.put(i*ST,.07,i%2?.35:-.25,.3*g,t=>{const x=R.n();a+=.42*(x-a);b+=.16*(a-b);return(a-b)*Math.exp(-t*52)*Math.min(1,t/.002)})}return k.hp(260).room(.24,1.8,3400).level(-25)}};
const DR=(pat,R,{roll}={})=>{const sr=48000,k=new Track(sr,2),kick=(t,g)=>{let p=0,a=0;k.put(t,.34,0,g,(u)=>{p+=TAU*(48+120*Math.exp(-u*38))/sr;a+=.12*(R.n()-a);return Math.tanh(Math.sin(p)*1.7)*Math.exp(-u*11)*.9*Math.min(1,u/.002)+a*2*Math.exp(-u*55)})},
  snare=(t,g)=>{let a=0,b=0,c=0,p=0;k.put(t,.32,.05,g,u=>{const x=R.n();a+=.3*(x-a);b+=.045*(a-b);c+=.2*(a-c);p+=TAU*(178+70*Math.exp(-u*60))/sr;return(a-b)*1.7*Math.exp(-u*15)*Math.min(1,u/.0015)+Math.sin(p)*.55*Math.exp(-u*24)})},
  hat=(t,g,d)=>{let a=0,b=0;k.put(t,d*6,.3,g,u=>{const x=R.n();a+=.6*(x-a);b+=.32*(a-b);return(a-b)*Math.exp(-u/d)*Math.min(1,u/.001)})},
  tom=(t,g,f,pan)=>{let p=0,a=0;k.put(t,.5,pan,g,u=>{p+=TAU*f*(1+.35*Math.exp(-u*24))/sr;a+=.06*(R.n()-a);return Math.sin(p)*Math.exp(-u*8)*.8*Math.min(1,u/.003)+a*2.4*Math.exp(-u*18)})};
 for(let b=0;b<8;b++){const P=b===7&&pat.fill?pat.fill:pat;for(const[n,f]of[['k',kick],['s',snare],['h',(t,g)=>hat(t,g*.5,.022)],['o',(t,g)=>hat(t,g*.4,.07)],['l',(t,g,i)=>tom(t,g*.8,i%3?92:73,i%2?.4:-.4)]]){const L=(P[n]||pat[n]||'');for(let i=0;i<16;i++){const c=L[i];if(!c||c==='.')continue;f((b*16+i)*ST+(i%2?.003:0),(c==='X'?1:c==='x'?.7:c==='g'?.28:.45)*(roll?.35+.65*(b*16+i)/128:1),i)}}}
 return k.sat(1.5).hp(34).room(.13,.7,3600,.008).level(-19)};
const DRUMS={drA:{k:'X.........x.....',s:'........X.......',h:'..g...g...g...g.',l:'......g.......gx',fill:{k:'X.........x.....',s:'........X.....gg',l:'...x..x..x..x.xx'}},drB:{k:'X..x......X.x...',s:'....X..g.g..X..g',h:'x.gxx.gxx.gxx.gx',o:'......x.......x.',fill:{k:'X..x......X.....',s:'....X.gxg.xgXxXX',l:'..........x.x.x.'}},drT:{k:'X.....x...x.....',l:'...g..g.x..g..gx',s:'............g...'},drR:{k:'X...X...X...X...',s:'x.x.x.x.xgxgxgxg',l:'..g...g...x...xx'}};
// 太鼓は区間で使い回す
const SHARE={drA:{tunnel:'drT',rift:'drR'},drB:{tunnel:'drT',rift:'drR'}};
export const LAYERS=['pad','bass','drA','arp','drB','lead','top'];
export const layerId=(scene,l)=>l==='drA'||l==='drB'?'syn_'+(SHARE[l][scene]||l):`syn_${scene}_${l}`;
export const sceneIds=s=>[...new Set(LAYERS.map(l=>layerId(s,l)))];
export function synthMusic(id){const R=rand(id),m=/^syn_(dr\w)$/.exec(id);if(id==='bgm_finish')return finale(R);if(m)return DR(DRUMS[m[1]],R,{roll:m[1]==='drR'});const[,s,l]=/^syn_(\w+?)_(\w+)$/.exec(id);return LAY[l](SCENES[s],R)}
// ゴール: ニ長調の広い和音が1回だけ鳴り、ゆっくり消える。主題の頭の3音で閉じる
function finale(R){const k=new Track(32000,2),L=6.2;for(const[n,p,g]of[['D2',0,.5],['A2',-.2,.35],['D3',.2,.35],['F#3',-.5,.3],['A3',.5,.3],['D4',-.3,.28],['F#4',.4,.22],['A4',-.6,.18],['E5',.6,.1]])k.put(0,L,p,g*.7,voice(32000,hz(midi(n)),{R,det:[-10,-4,3,9],env:t=>Math.min(1,t/.012)*Math.exp(-t*.62)*Math.min(1,(L-t)*1.6),cut:t=>380+2700*Math.exp(-t*1.5)}));
 for(const[t,n,d]of[[.8,'D5',.6],[1.4,'A4',.2],[1.6,'D5',3.6]])k.put(t,d+.5,0,.2,voice(32000,hz(midi(n)),{R,det:[-7,0,7],vib:.004,env:u=>Math.min(1,u/.04)*Math.exp(-u*.7)*(u>d?Math.max(0,1-(u-d)/.5):1),cut:u=>700+1300*Math.exp(-u*1.3)}));
 let p=0;k.put(0,2.2,0,.6,t=>{p+=TAU*(37+60*Math.exp(-t*14))/32000;return Math.tanh(Math.sin(p)*1.5)*Math.exp(-t*2)*Math.min(1,t/.003)});k.room(.36,2.8,2800);const r=k.level(-18);const n=6.4*32000;r.ch=r.ch.map(c=>c.slice(0,n));for(const c of r.ch){const w=32000*.9|0;for(let i=0;i<w;i++)c[n-1-i]*=i/w}r.loop=false;return r}
