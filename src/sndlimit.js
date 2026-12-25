// 出口の頭打ち。2.7ミリ秒先を見て、割れる前になめらかに下げる。標本の間の山も補間で見る。自動の持ち上げはしない
const LA=128,CEIL=.832; // -1.6dBFS
class SndLimit extends AudioWorkletProcessor{
 constructor(){super();this.d=[new Float32Array(LA),new Float32Array(LA)];this.w=new Float32Array(LA).fill(1);this.b=new Float32Array(LA).fill(1);this.s=LA;this.i=0;this.min=1;this.g=1;this.h=[[0,0,0],[0,0,0]];this.rel=1-Math.exp(-1/(.16*sampleRate));this.low=1}
 process([a],[o]){const L=a[0],R=a[1]||a[0],n=o[0].length,H=this.h;for(let i=0;i<n;i++){const x=L?L[i]:0,y=R?R[i]:0;let p=0;for(let k=0;k<2;k++){const h=H[k],v=k?y:x;p=Math.max(p,Math.abs(v),Math.abs((9*(h[1]+h[2])-h[0]-v)*.0625));h[0]=h[1];h[1]=h[2];h[2]=v}
   const j=this.i,q=p>CEIL?CEIL/p:1,old=this.w[j];this.w[j]=q;if(q<=this.min)this.min=q;else if(old===this.min){let m=1;for(let k=0;k<LA;k++)if(this.w[k]<m)m=this.w[k];this.min=m}
   this.g=this.min<this.g?this.min:this.g+(this.min-this.g)*this.rel;this.s+=this.g-this.b[j];this.b[j]=this.g;const g=this.s/LA;if(g<this.low)this.low=g;
   const l=this.d[0][j],r=this.d[1][j];this.d[0][j]=x;this.d[1][j]=y;this.i=(j+1)%LA;o[0][i]=l*g;if(o[1])o[1][i]=r*g}
  if((this.c=(this.c||0)+1)%64===0){this.port.postMessage(this.low);this.low=1}return true}}
registerProcessor('snd-limit',SndLimit);
