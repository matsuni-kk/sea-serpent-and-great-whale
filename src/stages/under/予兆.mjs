// 痛い物が、予告(音か光)から何秒後に届くかを種類ごとに測る(約束6: 0.6秒以上)。node src/stages/under/予兆.mjs [腕前] [種] [開始]
// 予告が無い体当たり(飛んで来る敵・岩・虫)は、画面の中に見えてから当たるまでの秒を測る
process.env.STAGE='under';const{C,J,ST,layout}=await import('../../../tools/stage.mjs'),{Fight,LO}=await import('../../fight.js'),{Bot}=await import('../../bot.js'),{rng}=await import('../../math.js');layout();
const kind=process.argv[2]||'初めて',f=new Fight(C,J('corr.json'),J('range.json'),null,[],ST),r=rng(+(process.argv[3]||5));f.asp=16/9;f.reset(+(process.argv[4]||0),LO[0]);const b=new Bot(kind,r),I={asp:16/9,x:0,y:0},L={},add=(n,v)=>(L[n]||=[]).push(v),seen=new Map(),W={};let t=0;
while(f.phase!=='over'&&f.phase!=='clear'&&f.play<300){f.shield=Math.max(f.shield,4);Object.assign(I,{fire:false,ms:false,roll:false,rh:false,sp:false},b.step(f,1/60));
 for(const h of[0,1]){f.step(1/120,I);if(h===0)I.roll=false;t+=1/120*(f.ts??1);
  for(const e of[...f.E,...f.B]){if(e.own||seen.has(e.id))continue;const s=f.proj(e.p);if(s&&s[2]>8&&s[2]<620&&Math.abs(s[0])<1&&Math.abs(s[1])<1)seen.set(e.id,t)}
  for(const e of f.ev){if(e.t==='hot')W.hot=t;if(e.t==='burst2'&&W.hot){add('顔を出す(縁が焼けてから)',t-W.hot);W.b2=t}if(e.t==='ram')add('突進(通り道が光ってから走り出すまで)',t-W.b2);if(e.t==='wake')W.wake=t;if(e.t==='leap'&&W.wake)add('待ち伏せ(光ってから跳ぶまで)',t-W.wake);if(e.t==='bite')W.bite=t;if(e.t==='fall')W.fall=t;
   if(e.t==='dmg'){const w=e.why||'弾';if(w==='崩落')add('崩落(崩れ始めてから)',t-(W.fall??t));else if(/lurk/.test(w))add('待ち伏せの体当たり(光ってから)',t-W.wake);else if(/^体|岩/.test(w)){let m=1e9,q=null;for(const o of f.E){const d=Math.hypot(...o.p.map((v,k)=>v-f.p[k]));if(!o.own&&d<m){m=d;q=o}}if(q&&seen.has(q.id))add(w+'(見えてから)',t-seen.get(q.id));else add(w+'(見えないまま)',0)}}}f.ev.length=0;
  for(const o of f.B)if(!o.w9){o.w9=1;add('敵弾(撃たれてから届くまで)',o.T)}}}
for(const[n,A]of Object.entries(L)){A.sort((a,b)=>a-b);console.log(n,A.length+'回','最短',A[0].toFixed(2)+'秒','中央',A[A.length>>1].toFixed(2)+'秒',A[0]>=.6?'○':'× 0.6秒未満 '+A.filter(v=>v<.6).length+'回')}
