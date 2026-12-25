// 影と空の見え方の地図の範囲。航路と城のまわりだけに絞り、細かさを上げる
import{course}from'./plan.js';
export const MAP=(()=>{const C=course(),m=C.main;let a=C.AC[0],b=a,c=C.AC[2],d=c;for(let i=0;i<m.N;i+=8){a=Math.min(a,m.x[i]);b=Math.max(b,m.x[i]);c=Math.min(c,m.z[i]);d=Math.max(d,m.z[i])}const P=1500;return{box:[a-P,c-P,b-a+P*2,d-c+P*2],w:1900}})();
