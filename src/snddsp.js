// 仮の合成音の部品。帯域ごとに立ち上がりと減衰が違う雑音、粒、共鳴体、周期のある環境音を作る。ブラウザの作業スレッドとNodeの両方で動く。
import{rng}from'./math.js';
export const SR=48000,TAU=Math.PI*2;
export const seedOf=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
export const rand=s=>{const r=rng(typeof s==='string'?seedOf(s):s),f=()=>r();f.n=()=>r()*2-1;f.in=(a,b)=>a+(b-a)*r();f.log=(a,b)=>a*Math.pow(b/a,r());return f};
export const buf=(sec,sr=SR)=>new Float32Array(Math.round(sec*sr));
// 帯域雑音: 中心の2.6倍より上を2段で落とし、砂嵐のような高域を残さない。f→f1へfd秒で動く中心, q=鋭さ, g=実効値, a=立ち上がり, d=減衰(時定数), t=開始, am=[速さHz,深さ]の不規則な揺れ
export function noise(o,R,{f,f1=f,fd=.2,q=.8,g=1,a=.002,d=.2,t=0,am,len},sr=SR){
 const s0=Math.max(0,t*sr|0),n=Math.min(o.length-s0,((len??a*3+d*8)*sr)|0);let i1=0,i2=0,G=0,k=1/q,a1=0,a2=0,a3=0,e0=0,e1=0,nr=0,m=1,mt=1,h1=0,h2=0,hc=1;const da=Math.exp(-16/(a*sr)),dd=Math.exp(-16/(d*sr)),df=Math.exp(-16/(fd*sr));let ea=1,ed=1,ef=1;const mk=am?1-Math.exp(-TAU*am[0]*16/sr):0;
 for(let i=0;i<n;i++){const j=i&15;if(!j){const F=Math.min(sr*.45,f1+(f-f1)*ef);G=Math.tan(Math.PI*F/sr);a1=1/(1+G*(G+k));a2=G*a1;a3=G*a2;nr=g*Math.sqrt(3*q*sr/(Math.PI*F))*k;hc=1-Math.exp(-TAU*Math.min(sr*.4,F*2.6)/sr);ef*=df;e0=e1;ea*=da;ed*=dd;if(am){mt+=(R.n()*6*Math.sqrt(mk)-(mt-1))*mk;m=Math.max(0,1+(mt-1)*am[1]*2)}e1=(1-ea)*ed*m*nr}
  const v3=R.n()-i2,v1=a1*i1+a2*v3,v2=i2+a2*i1+a3*v3;i1=2*v1-i1;i2=2*v2-i2;h1+=hc*(v1-h1);h2+=hc*(h1-h2);o[s0+i]+=h2*(e0+(e1-e0)*(j+1)/16)}
 return o}
export const bands=(o,R,L)=>{for(const b of L)noise(o,R,b);return o};
// 粒: 非周期の砕け・燃えの質感。時刻は前に寄せ(p>1)、高さと長さは対数でばらす
export function grains(o,R,{n,t0=0,t1,p=2,f,q=[1,3],d=[.004,.03],g=1,fall=1,sweep=.8}){for(let i=0;i<n;i++){const u=Math.pow(R(),p),F=R.log(f[0],f[1]),D=R.log(d[0],d[1]);noise(o,R,{f:F,f1:F*sweep,fd:D,q:R.in(q[0],q[1]),g:g*Math.pow(1-u,fall)*R.in(.35,1.3),a:.0008+D*.08,d:D,t:t0+(t1-t0)*u})}return o}
// 共鳴体: 高い成分ほど早く消える不協和な部分音。雑音の短い打撃で鳴らすので、同じ音程の鐘にならない
export function modal(o,R,{n=36,f=[120,2600],d=[.5,.03],hits=[[0,1]],g=1,w=.004,tilt=.6}){const M=[];for(let i=0;i<n;i++){const F=R.log(f[0],f[1]),u=Math.log(F/f[0])/Math.log(f[1]/f[0]);M.push([F,d[0]*Math.pow(d[1]/d[0],u)*R.in(.6,1.4),Math.pow(f[0]/F,tilt)*R.in(.4,1)])}
 const ex=new Float32Array(o.length);for(const[t,a]of hits)noise(ex,R,{f:900,q:.4,g:a,a:.0004,d:w,t});const y=new Float32Array(o.length);
 for(const[F,D,A]of M){const r=Math.exp(-1/(D*SR)),c=2*r*Math.cos(TAU*F/SR),b=-r*r,k=A*Math.sin(TAU*F/SR);let y1=0,y2=0;for(let i=0;i<y.length;i++){const v=ex[i]*k+c*y1+b*y2;y2=y1;y1=v;y[i]+=v}}
 const s=g/(rmsPeak(y)||1);for(let i=0;i<o.length;i++)o[i]+=y[i]*s;return o}
// 重低音: 下がる正弦に倍音を足し、小さなスピーカーでも重さが分かるようにする
export function sub(o,{f0=110,f1=40,fd=.06,a=.004,d=.3,g=1,t=0,drive=1.6}){let p=0;const s=t*SR|0;for(let i=0;i<o.length-s;i++){const u=i/SR,e=(1-Math.exp(-u/a))*Math.exp(-u/d);if(u>d*9)break;p+=TAU*(f1+(f0-f1)*Math.exp(-u/fd))/SR;o[s+i]+=Math.tanh((Math.sin(p)+.28*Math.sin(2*p)*Math.exp(-u/.08))*drive*e)*g/Math.tanh(drive)}return o}
export const rmsPeak=x=>{let m=0;const w=480;for(let i=0;i<x.length;i+=w){let s=0;const n=Math.min(w,x.length-i);for(let j=0;j<n;j++)s+=x[i+j]*x[i+j];m=Math.max(m,s/w)}return Math.sqrt(m)};
export const peak=x=>{let m=0;for(const v of x)m=Math.max(m,Math.abs(v));return m};
export const map=(x,f)=>{for(let i=0;i<x.length;i++)x[i]=f(x[i],i/SR,i);return x};
export function lowpass(x,f,o=2,sr=SR){for(let k=0;k<o;k++){let a=0;const c=1-Math.exp(-TAU*f/sr);for(let i=0;i<x.length;i++){a+=c*(x[i]-a);x[i]=a}}return x}
export function highpass(x,f,o=1,sr=SR){for(let k=0;k<o;k++){let a=0;const c=1-Math.exp(-TAU*f/sr);for(let i=0;i<x.length;i++){a+=c*(x[i]-a);x[i]-=a}}return x}
export const reverse=x=>x.reverse();
// 屋外の返り: まばらな反射をだんだん密に、だんだんこもらせて足す
export function slap(x,R,{n=18,dur=.7,g=.35,lp=2200,pre=.03}){const w=lowpass(x.slice(),lp),m=x.length;for(let i=0;i<n;i++){const u=(i+R())/n,d=(pre+dur*Math.pow(u,.8))*SR|0,a=g*Math.exp(-u*2.6)*(R()<.5?-1:1)*R.in(.5,1);for(let j=m-1;j>=d;j--)x[j]+=w[j-d]*a}return x}
export function fin(x,{peak:p=.7,out=.03,inn=0,cut=28}={}){highpass(x,cut);const n=x.length,o=Math.min(n,out*SR|0),q=inn*SR|0;for(let i=0;i<q;i++)x[i]*=i/q;for(let i=0;i<o;i++){const k=i/o;x[n-1-i]*=k*k*(3-2*k)}const m=peak(x)||1;for(let i=0;i<n;i++)x[i]*=p/m;return x}
export const soft=(x,k)=>{const n=1/Math.tanh(k),m=peak(x)||1;for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]/m*k)*n;return x};
// ---- 周期のある環境音: 好きな帯域の形から逆変換で作る。端と頭が必ずつながる ----
export function fft(re,im,inv){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let l=2;l<=n;l<<=1){const h=l>>1,a=(inv?TAU:-TAU)/l,C=new Float64Array(h),S=new Float64Array(h);for(let k=0;k<h;k++){C[k]=Math.cos(a*k);S[k]=Math.sin(a*k)}for(let i=0;i<n;i+=l)for(let k=0;k<h;k++){const p=i+k,q=p+h,xr=re[q]*C[k]-im[q]*S[k],xi=re[q]*S[k]+im[q]*C[k];re[q]=re[p]-xr;im[q]=im[p]-xi;re[p]+=xr;im[p]+=xi}}}
const curve=(P,f)=>{if(f<=P[0][0])return P[0][1]-(Math.log2(P[0][0]/Math.max(f,1)))*18;for(let i=1;i<P.length;i++)if(f<P[i][0]){const u=Math.log(f/P[i-1][0])/Math.log(P[i][0]/P[i-1][0]);return P[i-1][1]+(P[i][1]-P[i-1][1])*u}return P.at(-1)[1]-Math.log2(f/P.at(-1)[0])*18};
// P=[[Hz,dB]...]  戻り値は実効値1、長さN(2のべき)
export function loopNoise(R,N,P,lo=20){const re=new Float64Array(N),im=new Float64Array(N);for(let k=1;k<N/2;k++){const f=k*SR/N;if(f<lo)continue;const a=Math.pow(10,curve(P,f)/20),t=R()*TAU,g=Math.sqrt(-2*Math.log(1-R()*.9999));re[k]=a*g*Math.cos(t);im[k]=a*g*Math.sin(t);re[N-k]=re[k];im[N-k]=-im[k]}fft(re,im,true);let s=0;for(const v of re)s+=v*v;s=1/Math.sqrt(s/N);const o=new Float32Array(N);for(let i=0;i<N;i++)o[i]=re[i]*s;return o}
// 周期のある不規則な揺れ(平均1, 深さd, 中心の速さf)
export function loopSway(R,N,f,d){const re=new Float64Array(N),im=new Float64Array(N);for(let k=1;k<N/2;k++){const h=k*SR/N;if(h>f*5)break;const a=Math.exp(-Math.pow(Math.log(h/f)/.7,2)),t=R()*TAU;re[k]=a*Math.cos(t);im[k]=a*Math.sin(t);re[N-k]=re[k];im[N-k]=-im[k]}fft(re,im,true);let s=0;for(const v of re)s+=v*v;s=1/Math.sqrt(s/N);const o=new Float32Array(N);for(let i=0;i<N;i++)o[i]=Math.max(.05,1+re[i]*s*d);return o}
// 噴流の裂け: 圧力の山だけが鋭い非対称な波形にする(ロケットの「バリバリ」)
export function crackle(x,k){let m=0;for(let i=0;i<x.length;i++){x[i]=Math.exp(Math.min(3.2,x[i]*k))-1;m+=x[i]}m/=x.length;for(let i=0;i<x.length;i++)x[i]-=m;let s=0;for(const v of x)s+=v*v;s=1/Math.sqrt(s/x.length);for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*s*.5)*2;return x}
// 周期を保ったまま低域通過(2周して定常にする)
export function loopLP(x,f){let a=0,b=0;const c=1-Math.exp(-TAU*f/SR);for(let p=0;p<2;p++)for(let i=0;i<x.length;i++){a+=c*(x[i]-a);b+=c*(a-b);if(p)x[i]=b}return x}
export const mixTo=(o,x,g=1)=>{const n=Math.min(o.length,x.length);for(let i=0;i<n;i++)o[i]+=x[i]*g;return o};
