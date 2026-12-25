// 区域ごとの空・光・水の色。描画だけが読む。s=道のりm。隣の区域とは700mかけて混ぜる
import{lerp,smooth,norm,mix3,clamp}from'../../math.js';import{SKYS}from'./sky.js';
const D={cool:.1,gain:[1,1,1],cc:[.10,.13,.16],rays:0,disc:1,curt:0,rain:0,rainW:0,rough:1,streak:.25,foam:.8,refl:1,glow:1,expo:1,wind:[-.96,.28],haze:1.2e-4,frox:1,gap:.4};
export const KEYS=[
 // 時化の外縁: 青灰の一面の雲。水平線だけが白く明るい
 {s:0,a:0,gain:[.84,.98,1.10],sunc:[5.6,6.4,7.0],cool:.8,sc:[.006,.066,.088],gl:[.42,1,.98],gap:.30,haze:1.5e-4,frox:1.6,curt:.85,cc:[.20,.25,.30],rain:.7,rainW:.8,rough:1.15,streak:.42,foam:1.25,rays:0,disc:0,glow:2.3,expo:.80},
 // 光の裂け目: 正面の低い太陽。金色の筋と、緑に透ける頭
 {s:4300,a:1,sunc:[18.4,15.6,11.8],cool:.42,sc:[.005,.044,.046],gl:[.46,.92,.78],glow:1.7,gap:.52,haze:0.9e-4,frox:1.5,curt:.35,cc:[.34,.30,.26],rays:1,rain:.12,rainW:.15,rough:1,streak:.30,foam:.9,expo:.48},
 // 三本の竜巻: 黒緑。稲光
 {s:9600,a:2,gain:[.86,1.0,.95],sunc:[2.8,3.9,3.4],cool:.45,sc:[.003,.044,.038],gl:[.42,1,.74],gap:.45,haze:1.9e-4,frox:2.2,curt:1,cc:[.050,.068,.058],rain:.85,rainW:1,rough:1.3,streak:.70,foam:1.4,glow:2.4,disc:0,expo:.90},
 // 艦の谷間: 夜。雲の切れ目の月が波を銀に光らせ、燃える艦隊が雲の底を赤く照らす。探照灯と曳光弾
 {s:14000,a:4,gain:[.62,.68,.86],sunc:[2.5,2.9,3.7],cool:.25,sc:[.003,.012,.022],gl:[.5,.8,1],gap:.6,haze:2.2e-4,frox:2.0,curt:.35,cc:[.030,.034,.046],rain:.6,rainW:.7,rough:1.1,streak:.4,foam:.85,disc:0,expo:.68},
 // 嵐の目: 晴れ間。明るい青緑の水と白い雲の壁
 {s:18500,a:3,sunc:[18.4,18.0,17.0],sc:[.008,.075,.085],gl:[.55,1,.85],glow:1.2,gap:1,haze:.45e-4,frox:.35,curt:0,rain:0,rainW:0,rough:.85,streak:.12,foam:.52,expo:.48}].map(k=>({...D,...k}));
const mixv=(a,b,t)=>typeof a==='number'?lerp(a,b,t):a.map((x,i)=>lerp(x,b[i],t));
export function mood(s,o={}){let i=0;while(i<KEYS.length-1&&s>KEYS[i+1].s-450)i++;const A=KEYS[i],B=KEYS[i+1];let t=0;if(B)t=0;const P=KEYS[i-1];// 境目の手前450mから先350mで混ぜる
 const q=P&&s<A.s+350?smooth(A.s-450,A.s+350,s):1,F=q<1?P:A,T=A;for(const k in T)if(k!=='s'&&k!=='a')o[k]=q<1?mixv(F[k],T[k],q):T[k];if(q<1&&F.a!==T.a){o.a=F.a;o.b=T.a;o.k=q}else{o.a=T.a;o.b=T.a===3?2:T.a+1>3?2:T.a+1;o.k=0;o.b=T.a+1<=3?T.a+1:2}
 if(q<1&&F.a===T.a){o.a=T.a;o.b=Math.min(3,T.a+1);o.k=0}
 o.sun=norm(mix3(norm(SKYS[o.a].sun),norm(SKYS[o.b].sun),o.k));o.i=i;return o}
