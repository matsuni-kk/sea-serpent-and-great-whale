// 針葉樹の形。枝の輪生・垂れ・枯れ枝・枝の欠けを作り分ける。uv.y に近さの段(0近 2中 4遠)を足してある。
import{Kit}from'./kit.js';import{rng,norm,add,mul,cross,sub,dot,lerp}from'./math.js';
const H=17.2;
// 種類: 0=垂れ枝の細い唐檜 1=幅の広い樅 2=半分枯れた老木
const SP=[{R:3.0,y0:1.5,up:-.30,dr:.55,pw:.78,gap:.06},{R:4.3,y0:2.4,up:.10,dr:.42,pw:.92,gap:.12},{R:2.7,y0:4.6,up:-.12,dr:.6,pw:.8,gap:.52}];
export function tree(sp,lod){const S=SP[sp],M=new Kit(),r=rng(31+sp*7),near=lod===0,o=lod*2,seg=near?8:4,R=y=>.34*Math.pow(1-y/(H+.6),.9)+.02,lean=y=>[Math.sin(sp*2+1)*.012*y*y/9,Math.cos(sp+.5)*.010*y*y/9];
 // 幹(根元は張り出す)
 const ys=near?[-1.2,.0,.5,2,5,9,13,H]:[-1.2,.6,7,H-.5];for(let j=0;j<ys.length;j++){const y=ys[j],b=lean(Math.max(0,y)),q=R(Math.max(y,0))*(y<.3?1.5:1);for(let i=0;i<=seg;i++){const a=i/seg*6.28318,k=y<.3?1+.22*Math.sin(a*3+sp):1;M.vert([b[0]+Math.cos(a)*q*k,y,b[1]+Math.sin(a)*q*k],[Math.cos(a),.05,Math.sin(a)],-127/127,i/seg*2,o+.1);if(j&&i<seg){const n=M.n;M._=1}}}
 for(let j=0;j<ys.length-1;j++)for(let i=0;i<seg;i++){const a=j*(seg+1)+i;M.i.push(a,a+seg+1,a+1,a+1,a+seg+1,a+seg+2)}
 const br=(y,a,len,w,up,dr,foli,n)=>{const c=Math.cos(a),s=Math.sin(a),b=lean(y),side=[-s,0,c],pt=t=>{const d=len*t;return[b[0]+c*d,y+d*up-dr*len*t*t*.8+.10*len*Math.max(0,t-.7),b[1]+s*d]},b0=M.n;
  for(let j=0;j<=n;j++){const t=j/n,p=pt(t),e=pt(Math.min(1,t+.05)),f=pt(Math.max(0,t-.05)),T=norm(sub(e,f)),U=norm(cross(side,T)),up_=U[1]<0?mul(U,-1):U,ww=w*Math.sin(Math.PI*Math.min(1,.16+t*.66))*(1-t*t*.55);for(const k of[-1,0,1]){const q=add(p,add(mul(side,k*ww),[0,-Math.abs(k)*ww*.42,0])),nn=norm(add(add(mul(up_,.9),mul(side,k*.55)),[c*.45*t,.05,s*.45*t]));M.vert(q,nn,foli*lerp(.30,1,t)*(k?1:.85),k,o+Math.min(.995,t))}}
  for(let j=0;j<n;j++)for(let k=0;k<2;k++){const q=b0+j*3+k;M.i.push(q,q+3,q+1,q+1,q+3,q+4)}};
 const layers=near?24:9;for(let k=0;k<layers;k++){const t=k/(layers-1),y=lerp(S.y0,H-.9,Math.pow(t,.94)),L=S.R*Math.pow(1-t,S.pw)*(1-.10*t)+.42,n=near?Math.round(lerp(7,4,t)):Math.round(lerp(7,4,t)),ph=k*2.399;for(let q=0;q<n;q++){if(r()<S.gap*(1-t*.6))continue;const l=L*(.70+r()*.46),a=ph+q/n*6.28318+(r()-.5)*.45;br(y+(r()-.5)*.38,a,l,(near?.30:.50)*l*(near?1:1)+.18,S.up+t*.75+(r()-.5)*.12,S.dr*(1-t*.8),1,near?3:2)}}
 // 梢
 for(let q=0;q<3;q++)br(H-1.5,q*2.09+.3,.55,.22,2.5,0,1,near?2:1);
 // 枯れ枝(下枝と老木)
 const dead=near?(sp===2?26:9):(sp===2?9:0);for(let q=0;q<dead;q++){const y=sp===2?lerp(1.6,H-1.5,r()):lerp(.8,S.y0+1.4,r()),a=r()*6.28,l=(sp===2?lerp(2.6,.8,y/H):1.5)*(.6+r()*.6),b=lean(y),c=Math.cos(a),s=Math.sin(a),P=[[b[0],y,b[1]],[b[0]+c*l*.55,y-.05*l,b[1]+s*l*.55],[b[0]+c*l+s*.12,y-.28*l,b[1]+s*l-c*.12]],n0=M.n;M.pipe(near?P:[P[0],P[2]],near?.035:.05,-88/127,near?4:3);for(let k=n0;k<M.n;k++)M.v[k*9+8]=o+.1}
 for(let q=6;q<M.v.length;q+=9)M.v[q]*=127;return M.out()}
// 遠景: 段の付いた笠。葉の透かしは同じ式で、色と明るさがそろう
export function treeFar(){const M=new Kit(),n=6;for(let k=0;k<4;k++){const y=1.2+k*3.5,R=3.25*(1-k*.215),h=5.6-k*.35,b=M.n;for(let i=0;i<=n;i++){const a=i/n*6.28318+k*.5,c=Math.cos(a),s=Math.sin(a);M.vert([c*R*(i%2?.86:1),y+(i%2?.35:-.25),s*R*(i%2?.86:1)],norm([c,.62,s]),100,(i%2?1:-1)*.52,4.62);M.vert([0,y+h,0],norm([c*.6,.8,s*.6]),62,0,4.02)}for(let i=0;i<n;i++){const q=b+i*2;M.i.push(q,q+1,q+2)}}return M.out()}
// 影だけの簡単な形
export function treeShadow(){const M=new Kit(),n=7;for(let k=0;k<6;k++){const y=1.7+k*2.45,R=2.75*(1-k*.155),h=2.9,b=M.n;M.vert([0,y+h,0],[0,1,0],1,0,0);for(let i=0;i<n*2;i++){const a=i/(n*2)*6.28318+k*.7,q=R*(i%2?.38:1);M.vert([Math.cos(a)*q,y-(i%2?-.2:.5),Math.sin(a)*q],[0,1,0],1,0,0)}for(let i=0;i<n*2;i++)M.tri(b,b+1+(i+1)%(n*2),b+1+i)}M.rod([0,-1,0],[0,9,0],.26,1,4);return M.out()}
