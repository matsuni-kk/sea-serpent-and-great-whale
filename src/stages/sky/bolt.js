// 稲妻の線。a→b を中点で折っていき、枝を出す。fx.strip は1コマだけの線なので、毎コマ形を変えて呼ぶ
import{add,sub,mul,mad,norm,cross,len,lerp}from'../../math.js';
const R=Math.random,S=()=>R()*2-1;
export const zig=(a,b,j=.16,n=4)=>{let P=[a,b],L=len(sub(b,a))*j;const d=norm(sub(b,a)),x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x);for(let k=0;k<n;k++){const Q=[P[0]];for(let i=1;i<P.length;i++){const m=mul(add(P[i-1],P[i]),.5);Q.push(add(m,add(mul(x,S()*L),mul(y,S()*L))),P[i])}P=Q;L*=.54}return P};
export const WARM=[1,.90,.72],COOL=[.62,.86,1];
// w=芯の太さ k=明るさ c=色 br=枝の数
export function bolt(fx,a,b,{w=.5,k=1,c=COOL,br=0,j=.16,n=4,glow=1}={}){const P=zig(a,b,j,n),N=P.length-1;fx.strip(P,i=>w*(.55+.45*R()),[1,1,1],i=>(26*k)*(.7+.3*R()),21,.25);if(glow)fx.strip(P,()=>w*5.5,c,()=>2.1*k,21,.12);
 for(let q=0;q<br;q++){const i=1+(R()*(N-2)|0),d=sub(b,a),e=add(P[i],add(mul(d,.10+.16*R()),mul([S(),S(),S()],len(d)*.16))),B=zig(P[i],e,.2,3),M=B.length-1;fx.strip(B,i=>w*.5*(1-i/M*.7),[1,1,1],i=>15*k*(1-i/M),21,.25);if(glow)fx.strip(B,()=>w*2.8,c,i=>1.3*k*(1-i/M),21,.12)}return P}
