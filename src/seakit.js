// 海と港の形を起こす道具。頂点は街と同じ geo.js の並び。材質番号は130〜169(Int8では負の値になり、wgsl_sea.js で戻す)。
import{Geo,rect}from'./geo.js';import{GL}from'./kit.js';
export const M={hull:130,deck:131,paint:132,cont:133,win:134,lat:135,glass:136,conc:137,lite:138,spray:139,cable:140,rail:141,rust:142,fac:143,mtn:144,road:145,fdeck:146,land:147,cloth:148,bird:149,text:150,tank:151,blade:152,roof:153};
// 塗装色: 色, 粗さ, 金属度
const P={white:[.74,.74,.72,.38,0],haze:[.235,.26,.275,.48,.05],hazeD:[.115,.128,.138,.55,.05],black:[.022,.023,.026,.5,0],navy:[.022,.045,.11,.36,0],red:[.44,.035,.025,.42,0],maroon:[.17,.035,.028,.55,0],orange:[.78,.19,.02,.45,0],yellow:[.78,.50,.03,.45,0],blue:[.03,.13,.34,.38,0],teal:[.03,.22,.24,.42,0],green:[.045,.15,.085,.55,0],
 rust:[.20,.085,.04,.85,.05],galv:[.44,.46,.47,.42,.65],grey:[.34,.35,.355,.5,.05],dark:[.06,.064,.07,.45,.4],cream:[.64,.58,.44,.5,0],tan:[.50,.34,.20,.55,0],sky:[.16,.36,.52,.42,0],lng:[.70,.66,.55,.40,0],deckR:[.20,.062,.045,.72,0],deckG:[.055,.13,.10,.7,0],wood:[.28,.19,.12,.75,0],rubber:[.02,.02,.022,.9,0],silver:[.58,.60,.61,.28,.85],skin:[.10,.105,.12,.5,0],intl:[.50,.085,.030,.46,0]};
export const C=Object.fromEntries(Object.keys(P).map((k,i)=>[k,i]));
const v=a=>'vec4f('+a.map(x=>(+x).toFixed(4)).join(',')+')';
export const PAL_WGSL=`const SPA=array<vec4f,${Object.keys(P).length}>(${Object.values(P).map(p=>v(p.slice(0,4))).join(',')});const SPM=array<f32,${Object.keys(P).length}>(${Object.values(P).map(p=>(+p[4]).toFixed(3)).join(',')});`;
const ALPHA=new Set([M.lat,M.spray,M.rail].map(m=>m-256));
export class SG extends Geo{
 // 透ける材質の三角形を後ろへ回して書き出す
 done(){const n=this.n,s=this.s,f=this.f,I=this.ix,K=this.k,o=new Uint32Array(K);let a=0,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let k=0;k<K;k+=3)if(!ALPHA.has(s[I[k]*24+15]))a+=3;let w0=0,w1=a;for(let k=0;k<K;k+=3){const g=ALPHA.has(s[I[k]*24+15]);const w=g?w1:w0;if(g)w1+=3;else w0+=3;o[w]=I[k];o[w+1]=I[k+1];o[w+2]=I[k+2]}
  for(let k=0;k<n;k++)for(let q=0;q<3;q++){const x=f[k*6+q];if(x<lo[q])lo[q]=x;if(x>hi[q])hi[q]=x}return{v:new Uint8Array(this.b.slice(0,n*24)),i:o,no:a,n:K,lo,hi}}
 pbox(x,y,z,hx,hy,hz,c,skip='y'){this.box(x,y,z,hx,hy,hz,M.paint,c,skip)}
 // 四隅が内へ倒れた箱(艦橋・煙突)。t=上端の縮み [前,後,左右]
 tap(x0,x1,z,y0,y1,t,m,at=0,z0=0){const a=[[x0,z0+z],[x1,z0+z],[x1,z0-z],[x0,z0-z]],b=[[x0+t[1],z0+z-t[2]],[x1-t[0],z0+z-t[2]],[x1-t[0],z0-z+t[2]],[x0+t[1],z0-z+t[2]]];this.walls(a,y0,b,y1,m,at);this.cap(b,y1,1,m===M.win?M.deck:m,m===M.win?C.hazeD:at)}
 // 格子の柱・腕。near=実際の部材、遠くは網の板4枚
 lattice(a,b,w0,w1,n,r,at,near,m=M.paint){const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d),u=d.map(x=>x/L),up=Math.abs(u[1])>.9?[1,0,0]:[0,1,0];let s=[u[1]*up[2]-u[2]*up[1],u[2]*up[0]-u[0]*up[2],u[0]*up[1]-u[1]*up[0]];const l=Math.hypot(...s);s=s.map(x=>x/l);const t=[s[1]*u[2]-s[2]*u[1],s[2]*u[0]-s[0]*u[2],s[0]*u[1]-s[1]*u[0]],p=(k,i,j)=>{const w=w0+(w1-w0)*k;return[0,1,2].map(q=>a[q]+d[q]*k+(s[q]*i+t[q]*j)*w)},Q=[[-1,-1],[1,-1],[1,1],[-1,1]];
  if(!near){for(let k=0;k<4;k++){const A=Q[k],B=Q[(k+1)%4];this.quad(p(0,...A),p(0,...B),p(1,...B),p(1,...A),M.lat,at,0,0,w0*2,L)}return}
  for(const q of Q)this.beam(p(0,...q),p(1,...q),r,r,m,at);for(let i=0;i<n;i++)for(let k=0;k<4;k++){const A=Q[k],B=Q[(k+1)%4],k0=i/n,k1=(i+1)/n;this.beam(p(k0,...(i&1?A:B)),p(k1,...(i&1?B:A)),r*.6,r*.6,m,at);this.beam(p(k1,...A),p(k1,...B),r*.6,r*.6,m,at)}}
 // 折れ線に沿う手すり(高さ1.1m)
 railing(P,h=1.1,at=0){for(let k=1;k<P.length;k++){const a=P[k-1],b=P[k],L=Math.hypot(b[0]-a[0],b[2]-a[2]);this.quad(a,b,[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]],M.rail,at,0,0,L,h)}}
 lamp(x,y,z,r,at=0){this.box(x,y,z,r,r,r,M.lite,at)}
 // 文字。c=中心 u=右向き v=上向き(単位ベクトル) h=高さ
 text(s,c,u,v,h,col){const w=h*.72,W=s.length*w;for(let k=0;k<s.length;k++){const g=GL.indexOf(s[k]);if(g<0||s[k]===' ')continue;const x=-W/2+k*w,q=(a,b)=>[0,1,2].map(i=>c[i]+u[i]*a+v[i]*b);this.quad(q(x,-h/2),q(x+w*.86,-h/2),q(x+w*.86,h/2),q(x,h/2),M.text,col,g*2,0,g*2+1,1)}}
 // 船体。x=前。y=0が喫水線。o:{L,B,fb舷の高さ,T喫水,bow船首の反り,rake船首の前への張り,tb平行部の終わり,ts平行部の始まり,tr船尾の幅,bulb}
 hull(o,col,deck,n=26,skipDeck=false){const{L,B,fb,T}=o,h=L/2,b=B/2,S=[],top=[],bow=o.bow??fb*.35,rk=o.rake??fb*.7,tb=o.tb??.72,ts=o.ts??.16,tr=o.tr??.85;
  for(let j=0;j<=n;j++){const e=j/n,t=e<.5?e*e*2*.9+e*.1:1-(1-e)*(1-e)*2*.9-(1-e)*.1,x=-h+L*t,q=Math.max(0,(t-tb)/(1-tb)),a=Math.max(0,1-t/ts),yd=fb+bow*q*q+(o.stern??0)*a*a;
   const wf=k=>{const f=q>0?Math.max(0,1-Math.pow(q,1.5+k*1.5)):1;const s=1-(1-(k>.45?tr:tr*k*1.7))*a*a;return Math.max(.004,f)*Math.min(1,s)},X=k=>x+rk*q*q*(k-.45)*1.7,P=[];
   for(const[k,y,w]of[[1,yd,1],[.78,yd*.55,.995],[.55,yd*.14,.99],[.45,-.1,.985],[.36,-T*.4,.97],[.15,-T*.82,.88],[0,-T,.62]])P.push([X(k),y,b*w*wf(k)]);top.push(P[0]);S.push([...P,...P.slice().reverse().map(p=>[p[0],p[1],-p[2]])])}
  this.loft(S,M.hull,col);const s=S[0],I=s.length;for(let i=0;i<3;i++)this.quad(s[I-2-i],s[i+1],s[i],s[I-1-i],M.hull,col,s[i+1][2],s[i+1][1],-s[i][2],s[i][1]);
  if(o.bulb){const R=[];for(let j=0;j<=8;j++){const t=j/8,r=Math.max(.12,o.bulb*Math.sqrt(Math.max(0,1-((t-.4)/.6)**2*(t>.4?1:0))));const ring=[];for(let i=0;i<=10;i++){const a=i/10*6.28318;ring.push([h-o.bulb*3+t*o.bulb*4.4,-T*.52+Math.cos(a)*r*1.15,Math.sin(a)*r*.8])}R.push(ring)}this.loft(R,M.hull,col)}
  if(!skipDeck)for(let j=0;j<n;j++){const a=top[j],c=top[j+1],y=o.bul??0;this.quad([a[0],a[1]-y,a[2]],[c[0],c[1]-y,c[2]],[c[0],c[1]-y,-c[2]],[a[0],a[1]-y,-a[2]],M.deck,deck,a[0],a[2],c[0],-a[2]);if(y)for(const s of[1,-1]){const A=[a[0],a[1],a[2]*s*.985],Bb=[c[0],c[1],c[2]*s*.985],D=[a[0],a[1]-y,a[2]*s*.985],E=[c[0],c[1]-y,c[2]*s*.985];s>0?this.quad(E,D,A,Bb,M.paint,col):this.quad(D,E,Bb,A,M.paint,col)}}
  return top}
 // 係留索。垂れ下がる線
 rope(a,b,sag,r=.07,n=7){let p=a;for(let k=1;k<=n;k++){const t=k/n,q=[0,1,2].map(i=>a[i]+(b[i]-a[i])*t);q[1]-=sag*4*t*(1-t);this.beam(p,q,r,r,M.cable,0);p=q}}
}
export{rect};
