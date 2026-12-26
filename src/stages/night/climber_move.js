// 塔登りの行動ごとの形。[秒, つなぎ方, 形]を並べ、腰→胸→頭→手の順に早く読むので、力が腰から爪へ伝わる。絵も弱点も、ここで決めた同じ体を使う
//  形: dy=上下 fw=壁から外へ sd=自分の右へ(m) yw=右へひねる pt=前へ倒す rl=右へ傾く wy,wp,wr=腰のひねり・前・右 hy,hp=頭(右・下) hz=頭を突き出す(m) co=放電塔を開く ai=右手を自機へ伸ばす割合
//  LH,RH,LF,RF=壁から離した手足の行き先[右,上,外](胸の真ん中から,m)。書かない手足は壁をつかんだまま。つかんだ爪は壁の1点から動かず、体だけが動く
//  つなぎ方: s=なめらか o=すっと動いてじりじり深くなる(溜め・止め) i=だんだん速くなって当たる(振り)
import{add,sub,mul,mad,norm,dot,len,lerp,clamp,sat,smooth,damp,qaxis,qmul,qlook,qrot}from'../../math.js';import{Springs}from'../../motion.js';
const N=['dy','fw','sd','yw','pt','rl','wy','wp','wr','hy','hp','hz','co','ai'],B0=14,HK=['LH','RF','RH','LF'],M=B0+16;
const LEAD=[.15,.15,.15,.10,.09,.10,.14,.14,.14,-.03,-.04,-.03,-.06,0]; // 腰が手より0.15秒早く動き出し、力が腰→胸→手の順に伝わる
const E={s:u=>u*u*(3-2*u),o:u=>.84*(1-(1-sat(u/.55))**2.6)+.16*u,i:u=>u**2.2,l:u=>u};
const kf=K=>{const V=K.map(([t,e,p])=>{const v=new Float64Array(M);N.forEach((k,i)=>{v[i]=p[k]||0});HK.forEach((k,j)=>{if(p[k]){const a=B0+j*4;v[a]=p[k][0];v[a+1]=p[k][1];v[a+2]=p[k][2];v[a+3]=1}});return[t,E[e],v]});
 for(let j=0;j<4;j++){const a=B0+j*4;for(const S of[V,[...V].reverse()]){let l=null;for(const q of S){if(q[2][a+3])l=q[2];else if(l&&!q[2][a]&&!q[2][a+1])for(let i=0;i<3;i++)q[2][a+i]=l[a+i]}}}return V};
const at=(K,t,o)=>{const n=K.length-1;for(let i=0;i<M;i++){const q=t+(i<B0?LEAD[i]:0);let j=0;while(j<n&&K[j+1][0]<=q)j++;o[i]=j>=n?K[n][2][i]:q<=K[0][0]?K[0][2][i]:lerp(K[j][2][i],K[j+1][2][i],K[j+1][1]((q-K[j][0])/(K[j+1][0]-K[j][0])))}return o};
// 外壁投げ: つかんだ壁を体ごと引いて剥がし(RIP)、担いで胸を開き、短く止めて、自機へ腕を伸ばし切って投げる(REL)。手が画面へ迫る
export const RIP=.42,REL=1.66,THR=3.2;
const THROW=kf([[0,'s',{}],[.36,'o',{dy:-11,fw:-5,sd:-6,yw:.16,pt:-.10,rl:.10,wp:.12,hp:-.30,hy:.2}],
 [.52,'i',{dy:-3,fw:16,sd:-10,yw:.34,pt:.06,rl:-.14,hy:.1,RH:[72,84,6]}],
 [1.02,'s',{dy:5,fw:8,sd:-17,yw:.46,pt:-.24,rl:-.26,wy:-.24,wp:.14,wr:.1,hy:-.42,hp:.04,RH:[106,84,-4]}],
 [1.46,'o',{dy:8,fw:4,sd:-20,yw:.58,pt:-.33,rl:-.31,wy:-.30,wp:.18,wr:.14,hy:-.52,hp:.10,RH:[114,80,-16]}],
 [1.68,'i',{dy:-9,fw:66,sd:4,yw:-.42,pt:.36,rl:.18,wy:.28,wp:-.22,wr:-.1,hy:.26,hp:-.24,hz:3,RH:[34,6,132],ai:1}],
 [2.02,'o',{dy:-19,fw:76,sd:7,yw:-.50,pt:.46,rl:.24,wy:.34,wp:-.28,wr:-.14,hy:.34,hp:-.32,hz:4,RH:[24,4,126],ai:.9}],
 [2.44,'o',{dy:-22,fw:60,sd:8,yw:-.56,pt:.46,rl:.24,wy:.3,wp:-.28,hy:.34,hp:-.32,hz:3,RH:[26,-46,100],ai:.25}],
 [2.82,'s',{dy:-4,fw:22,sd:-4,yw:.06,pt:.10,rl:-.10,hp:-.3,RH:[52,88,22]}],[3.08,'i',{dy:4,fw:-6,yw:.05,pt:-.04,hp:-.15}],[3.3,'s',{}]]);
// 縦の雷: 身を縮めて放電塔を伏せ、反り返って吠え、落ちる瞬間(1.45秒)に全身を振り下ろす。片手は振り上げる
const bolt=both=>{const L=(x,y,z)=>both?{LH:[-x,y,z]}:{};return kf([[0,'s',{}],[.40,'s',{dy:-17,fw:2,pt:.36,rl:.06,wp:-.30,hp:.30,co:-.30}],[.62,'o',{dy:-21,fw:0,pt:.42,rl:.07,wp:-.36,hp:.36,co:-.38,RH:[62,24,36],...L(62,24,36)}],
 [.86,'i',{dy:15,fw:28,pt:-.36,rl:-.10,wp:.26,hp:-.55,hz:4,co:.42,RH:[104,72,24],...L(104,72,24)}],[1.36,'o',{dy:19,fw:33,pt:-.46,rl:-.13,wp:.34,hp:-.66,hz:5,co:.52,RH:[112,84,8],...L(112,84,8)}],
 [1.52,'i',{dy:-13,fw:42,pt:.34,rl:.14,wp:-.2,hp:.02,hz:6,co:-.2,RH:[56,-18,84],...L(56,-18,84)}],[2.02,'o',{dy:-18,fw:44,pt:.40,rl:.16,wp:-.24,hp:-.10,hz:4,co:-.12,RH:[50,-34,74],...L(50,-34,74)}],
 [2.42,'s',{dy:-2,fw:18,pt:.04,rl:-.06,hp:-.2,RH:[54,88,20],...L(54,88,20)}],[2.66,'i',{dy:4,fw:-6,pt:-.04}],[2.9,'s',{}]])};
const BOLT=bolt(0),BOLT2=bolt(1);export const BLT=2.9;
// 停電: 力が抜けて右手が外れ、左手と足で斜めにぶら下がる。頭が落ち、弱点が前へ出る
const LIMP=kf([[0,'s',{}],[.16,'i',{dy:4,fw:12,pt:-.22,rl:.10,hp:-.4,co:.3}],[.52,'i',{dy:-34,fw:24,sd:26,pt:.12,rl:.46,yw:.12,wr:-.30,wy:-.14,hp:.34,hy:.1,co:-.35,RH:[72,-52,26]}],[.86,'o',{dy:-26,fw:20,sd:20,pt:.03,rl:.37,yw:.06,wr:-.24,wy:-.10,hp:.22,co:-.3,RH:[66,-66,16]}],[1.5,'s',{dy:-29,fw:21,sd:22,pt:.05,rl:.40,yw:.08,wr:-.26,wy:-.12,hp:.24,co:-.34,RH:[66,-70,14]}]]);
// 停電の間のもがき(2.7秒で1回): 空いた手を振って溜め、壁に爪を立てて体を引き上げ(GRP)、爪が壁を裂いて滑り、外れてまた吊られる
export const LM0=1.5,LMP=2.7,GRP=.78,TEARS=1.02,TEARE=1.46,strug=t=>t===undefined||t<LM0?-1:(t-LM0)%LMP;
const STRUG=kf([[0,'s',{}],[.42,'o',{dy:-7,fw:4,sd:7,rl:.10,pt:.10,hp:.12,co:-.1,RH:[84,-26,34]}],[.80,'i',{dy:14,fw:-10,sd:-14,rl:-.26,yw:-.06,pt:-.16,wr:.2,hp:-.55,co:.2}],[1.02,'o',{dy:20,fw:-12,sd:-17,rl:-.33,yw:-.08,pt:-.20,wr:.24,hp:-.62,co:.25}],
 [1.44,'l',{dy:4,fw:-4,sd:-6,rl:-.12,pt:-.04,wr:.1,hp:-.25,RH:[80,60,14]}],[1.66,'i',{dy:-15,fw:7,sd:11,rl:.22,pt:.15,wr:-.1,hp:.38,co:-.2,RH:[92,8,24]}],[1.98,'o',{dy:-6,fw:2,sd:4,rl:.03,pt:.03,hp:.08,RH:[64,-82,12]}],[2.7,'s',{}]]);
const WAKE=kf([[0,'s',{dy:-29,fw:21,sd:22,pt:.05,rl:.40,yw:.08,wr:-.26,wy:-.12,hp:.24,co:-.34,RH:[66,-70,14]}],[.30,'o',{dy:-34,fw:16,sd:26,pt:.16,rl:.46,yw:.2,wr:-.3,hp:.1,RH:[80,-20,30]}],[.62,'i',{dy:8,fw:-5,sd:-4,pt:-.10,rl:-.10,hp:-.3,co:.2}],[1.05,'s',{}]]);
// 手が外れて落ちる: 爆ぜて両手がはじけ、足で壁を削って落ち、右手1本でつかみ(CATCH)、振り子に振られてから左手と足を掛け直す
export const CATCH=.92,SLP=3.1;
const SLIP=kf([[0,'s',{}],[.14,'o',{dy:5,fw:26,pt:-.42,rl:-.12,hp:-.6,co:.4,LH:[-88,66,34],RH:[92,58,40]}],[.45,'o',{dy:2,fw:34,pt:-.52,rl:-.18,hp:-.7,co:.4,LH:[-104,46,30],RH:[86,78,26]}],
 [.76,'s',{dy:0,fw:26,sd:-6,pt:-.16,rl:-.22,hp:-.35,LH:[-98,76,8],RH:[58,104,6]}],[.92,'i',{dy:-5,fw:16,sd:-14,pt:.05,rl:-.18,hp:-.2,LH:[-90,92,0]}],
 [1.22,'i',{dy:-27,fw:20,sd:-30,yw:-.22,pt:.24,rl:-.56,wr:.3,wy:.2,hp:.4,LH:[-86,34,20],LF:[-52,-92,24]}],[1.50,'o',{dy:-22,fw:18,sd:-34,yw:-.26,pt:.16,rl:-.60,wr:.34,wy:.24,hp:.22,LH:[-98,8,26],LF:[-66,-86,30]}],
 [1.96,'s',{dy:-14,fw:14,sd:14,yw:.10,pt:.04,rl:.16,wr:-.2,hp:-.25,LH:[-50,84,24],LF:[-30,-104,10]}],[2.18,'i',{dy:-6,fw:4,sd:6,pt:.02,rl:.05,hp:-.3,LF:[-40,-98,14]}],[2.42,'i',{dy:4,fw:-6,pt:-.05}],[3.1,'s',{}]]);
// 隣の鉄塔へ跳ぶ: 右手と足を放して左手1本でぶら下がり、後ろへ振って反動で跳び(JMP)、右手で鉄塔をつかんで(GRB)振られ、自機の目の前で吠え、跳んで塔へ戻る(BACK→LND)
export const JMP=1.16,GRB=1.98,BACK=4.36,LND=5.16,LPE=6.1;
const LEAP=kf([[0,'s',{}],[.42,'i',{dy:-20,fw:14,sd:12,pt:.10,rl:.32,yw:-.1,wr:-.2,hp:.15,RH:[76,-14,24],RF:[50,-92,16]}],[.86,'o',{dy:-23,fw:2,sd:30,pt:-.06,rl:.56,yw:-.3,wr:-.34,hp:-.2,hy:-.2,RH:[92,-30,-16],RF:[60,-92,-20],LF:[10,-108,-16]}],
 [1.14,'i',{dy:-4,fw:46,sd:-4,pt:.20,rl:-.16,yw:.10,wp:.2,hp:-.4,RH:[56,50,92],LH:[-40,96,-10],RF:[34,-86,-46],LF:[-34,-90,-52]}],
 [1.52,'o',{dy:4,fw:34,pt:.34,rl:-.10,yw:.05,wp:.34,hp:-.5,RH:[46,64,112],LH:[-52,58,100],RF:[40,-76,-62],LF:[-42,-82,-54]}],[1.80,'s',{dy:4,fw:12,pt:.20,wp:.1,hp:-.4,RH:[30,66,96],LH:[-44,60,92],RF:[40,-92,-20],LF:[-42,-96,-14]}],
 [1.98,'i',{dy:0,pt:.06,hp:-.2,LH:[-40,58,84],RF:[40,-100,10],LF:[-42,-100,16]}],[2.07,'i',{fw:6,pt:-.08,RF:[36,-92,40],LF:[-38,-92,44]}],[2.27,'i',{dy:-16,fw:8,pt:-.36,wp:-.3,rl:.06,hp:.3}],[2.46,'o',{dy:-22,fw:2,pt:-.20,wp:-.1,rl:.05,hp:.1}],
 [2.72,'s',{dy:-20,fw:-12,sd:6,pt:.22,wp:-.2,hp:.3,co:-.3}],[2.92,'o',{dy:-24,fw:-15,sd:8,pt:.28,wp:-.26,hp:.36,co:-.36}],
 [3.10,'i',{dy:12,fw:18,sd:30,rl:.12,yw:-.14,pt:-.10,hp:-.32,hz:9,co:.5,RH:[96,44,74]}],[3.72,'o',{dy:8,fw:26,sd:37,rl:.17,yw:-.17,pt:.02,hp:-.34,hz:11,co:.5,RH:[92,26,98]}],[3.94,'s',{dy:-8,fw:4,sd:16,pt:.14,hp:-.1,RH:[60,56,70]}],[4.12,'i',{dy:-20,fw:-10,pt:.30,wp:-.3,hp:-.1}],[4.34,'o',{dy:-24,fw:-12,pt:.34,wp:-.34,hp:-.15}],
 [4.48,'i',{dy:8,fw:4,pt:-.20,rl:.1,wp:.2,hp:.2,LH:[-80,50,40],RH:[80,40,44],LF:[-40,-88,40],RF:[40,-92,40]}],[4.86,'o',{dy:4,fw:12,pt:-.12,rl:.08,hp:.3,LH:[-74,84,20],RH:[76,80,24],LF:[-44,-84,36],RF:[44,-84,36]}],
 [5.16,'i',{dy:-4,fw:-4,pt:.10,hp:.2,LF:[-40,-96,10]}],[5.26,'i',{dy:-22,fw:0,pt:.30,rl:-.06,wp:-.2,hp:.3}],[5.56,'o',{dy:-17,fw:-3,pt:.2,rl:-.05,wp:-.14,hp:-.1}],[6.1,'s',{}]]);
// 登場: 塔の裏から右手が先に回り込んで壁に刺さり、左手も掛け、体をひねって一気に表へ出て、縮んで息を吸う。表へ出た後の吠えは ROAR
export const IN1=.72,IN2=1.18;
const BIRTH=kf([[0,'s',{dy:-14,fw:-4,pt:.2,hp:.2}],[.22,'s',{dy:-16,fw:-2,pt:.2,rl:-.12,yw:.2,hp:.1,RH:[84,62,24]}],[.52,'o',{dy:-14,fw:4,sd:4,pt:.1,rl:-.16,yw:.34,hp:-.1,RH:[92,86,-20]}],[.72,'i',{dy:-12,fw:4,sd:12,rl:.10,yw:.2,pt:.1,hp:-.1}],
 [.80,'s',{dy:-12,fw:6,sd:14,rl:.12,yw:.2,pt:.1,LH:[-60,92,16]}],[1.0,'o',{dy:-8,fw:10,sd:18,rl:.20,yw:.35,pt:.05,hp:-.3,LH:[-20,112,24]}],[1.18,'i',{dy:-10,fw:12,sd:16,rl:.24,yw:.3,pt:.1,hp:-.3}],
 [1.42,'o',{dy:-18,fw:22,sd:20,rl:.40,yw:.45,pt:.22,hp:-.35,hy:.4,LF:[-50,-90,10],RF:[56,-84,20]}],[1.86,'s',{dy:-4,fw:34,sd:6,rl:.10,yw:.1,pt:.02,hp:-.25,LF:[-56,-84,24],RF:[56,-88,20]}],[2.06,'i',{dy:-10,fw:6,sd:0,rl:-.05,pt:.1,hp:-.1,LF:[-46,-92,14]}],[2.2,'i',{dy:-12,fw:0,pt:.16,hp:.1}],
 [2.56,'s',{dy:-22,fw:-4,pt:.40,wp:-.34,hp:.36,co:-.35}],[3.2,'o',{dy:-26,fw:-6,pt:.46,wp:-.4,hp:.42,co:-.42}]]);
const ROAR=kf([[0,'s',{dy:-24,fw:-5,pt:.44,wp:-.38,hp:.40,co:-.4}],[.10,'l',{dy:-26,fw:-6,pt:.46,wp:-.4,hp:.42,co:-.42}],[.34,'i',{dy:14,fw:32,pt:-.34,rl:-.08,wp:.24,hp:-.55,hz:7,co:.5,RH:[106,58,40]}],[.98,'o',{dy:12,fw:44,pt:-.30,rl:-.14,wp:.24,hp:-.62,hz:9,co:.55,RH:[114,72,24]}],[1.6,'o',{dy:6,fw:46,pt:-.16,rl:-.12,wp:.12,hp:-.50,hz:8,co:.5,RH:[110,60,30]}],
 [1.98,'s',{dy:-2,fw:20,pt:.04,rl:-.06,hp:-.2,RH:[56,90,20]}],[2.22,'i',{dy:4,fw:-6,pt:-.04}],[2.6,'s',{}]]);export const ROR=2.6;
// 炉の光: 溜めは体を壁へ引きつけて縮み(割合で読む)、放つと胸を突き出して踏ん張る。止められたら両手でぶら下がってうなだれる
const CHG=kf([[0,'s',{fw:10,pt:-.10,hp:-.1,co:.1}],[.35,'s',{dy:-10,fw:-2,pt:.18,wp:-.2,hp:.18,co:-.2}],[.86,'o',{dy:-16,fw:-6,pt:.26,wp:-.3,hp:.28,co:-.36}],[1,'o',{dy:-18,fw:-7,pt:.29,wp:-.33,hp:.32,co:-.4}]]);
const BEAM=kf([[0,'s',{dy:-18,fw:-7,pt:.29,wp:-.33,hp:.32,co:-.4}],[.14,'i',{dy:8,fw:44,pt:-.22,wp:.2,hp:-.45,hz:4,co:.5}],[.8,'o',{dy:4,fw:36,pt:-.14,wp:.12,hp:-.36,hz:3,co:.42}]]);
const STUN=kf([[0,'s',{}],[.14,'o',{dy:6,fw:30,pt:-.44,rl:.1,hp:-.7,co:.4,RH:[96,54,40]}],[.62,'i',{dy:-26,fw:34,sd:10,pt:.26,rl:.30,wr:-.2,hp:.5,co:-.4,RH:[72,-56,22]}],[.95,'o',{dy:-20,fw:30,sd:8,pt:.18,rl:.24,wr:-.16,hp:.44,co:-.36,RH:[66,-68,16]}],[1.9,'s',{dy:-22,fw:31,sd:9,pt:.2,rl:.26,wr:-.17,hp:.46,co:-.38,RH:[66,-72,14]}]]);
// 最期: 胸が爆ぜて右手が離れ、右足、左足の順に外れて左手1本で垂れ、その爪が壁を裂いて下がり(SCR〜OFF)、離れて前へ倒れながら落ちる。手足は遅れて上へなびく
export const SCR=1.10,OFF=1.86;
const DIE=kf([[0,'s',{fw:20,pt:-.1}],[.20,'o',{dy:8,fw:34,pt:-.52,yw:.3,rl:-.10,hp:-.8,co:.5,RH:[98,64,46]}],[.52,'o',{dy:6,fw:38,sd:-3,pt:-.60,yw:.36,rl:-.16,hp:-.9,co:.5,RH:[112,44,40]}],
 [.80,'i',{dy:-8,fw:32,sd:-8,pt:-.12,yw:.2,rl:.22,hp:-.1,RH:[90,-24,34],RF:[56,-88,30]}],[1.10,'i',{dy:-26,fw:22,sd:14,pt:.20,yw:-.1,rl:.52,wr:-.3,hp:.5,co:-.4,RH:[74,-62,20],RF:[46,-104,16],LF:[-20,-108,10]}],
 [1.44,'s',{dy:-28,fw:22,sd:10,pt:.24,yw:0,rl:.42,wr:-.2,hp:.55,co:-.45,RH:[66,-74,14],RF:[30,-110,10],LF:[-30,-110,8]}],[1.86,'o',{dy:-29,fw:26,sd:15,pt:.26,rl:.50,wr:-.26,hp:.5,co:-.45,RH:[70,-72,12],RF:[36,-110,8],LF:[-22,-112,6]}],
 [2.02,'i',{dy:-22,fw:40,sd:8,pt:.36,rl:.30,hp:.2,RH:[86,-10,10],LH:[-56,108,-8],RF:[44,-96,-20],LF:[-34,-98,-24]}],[2.8,'s',{dy:0,fw:58,sd:0,pt:.86,rl:.06,yw:.2,wp:.3,hp:-.35,RH:[88,66,-56],LH:[-78,86,-60],RF:[50,-66,-70],LF:[-46,-58,-78]}],[4.2,'l',{fw:62,pt:1.0,rl:-.1,yw:.35,wp:.3,hp:-.45,RH:[94,58,-64],LH:[-86,80,-66],RF:[52,-60,-74],LF:[-48,-54,-80]}]]);
const CRASH=kf([[0,'s',{fw:60,pt:.95,yw:.25,wp:.3,hp:-.4,RH:[90,62,-60],LH:[-82,82,-62],RF:[50,-62,-72],LF:[-46,-56,-78]}],[.10,'i',{dy:-20,fw:66,pt:1.25,yw:.25,wp:.05,hp:-.1,RH:[94,40,-30],LH:[-86,56,-34],RF:[54,-80,-30],LF:[-50,-74,-40]}],[.34,'o',{dy:-12,fw:70,pt:1.18,rl:.08,yw:.25,wp:-.12,hp:-.35,RH:[98,48,0],LH:[-88,72,-8],RF:[58,-84,-8],LF:[-56,-78,-20]}],
 [.60,'i',{dy:-25,fw:72,pt:1.36,rl:.05,yw:.25,wp:-.05,hp:.1,RH:[92,58,34],LH:[-80,86,28],RF:[60,-86,14],LF:[-58,-80,8]}],[.76,'o',{dy:-22,fw:72,pt:1.32,rl:.06,yw:.25,hp:.02,RH:[90,60,30],LH:[-80,88,24],RF:[60,-86,14],LF:[-58,-80,8]}],[1.05,'i',{dy:-27,fw:73,pt:1.40,rl:.05,yw:.25,hp:.26,RH:[92,56,36],LH:[-82,84,30],RF:[62,-84,16],LF:[-60,-78,12]}],[2.6,'l',{dy:-32,fw:73,pt:1.42,rl:.05,yw:.25,hp:.30,RH:[92,54,37],LH:[-82,82,31],RF:[62,-84,16],LF:[-60,-78,12]}]]);
const o1=new Float64Array(M),MIR=[2,3,5,6,8,9];
const mir=o=>{for(const i of MIR)o[i]*=-1;for(const[a,b]of[[0,2],[3,1]])for(let i=0;i<4;i++){const p=B0+a*4+i,q=B0+b*4+i,v=o[p];o[p]=o[q]*(i?1:-1);o[q]=v*(i?1:-1)}};
const mix=(T,o,k)=>{for(let i=0;i<B0;i++)T[i]+=o[i]*k;for(let j=0;j<4;j++){const a=B0+j*4,w=o[a+3]*k,q=T[a+3];if(w<.001)continue;const m=Math.max(w/(1-(1-w)*(1-q)),q>.001?0:1);for(let i=0;i<3;i++)T[a+i]=lerp(T[a+i],o[a+i],m);T[a+3]=1-(1-w)*(1-q)}};
// いまの形。X.tw=外壁投げの秒 X.rs=雷の吠え X.lm/wk_=停電・復帰 X.sf=落ちる X.lj=鉄塔へ跳ぶ X.it=登場 X.rr=登場の吠え
export function layer(X,dt){const T=X.tg||(X.tg=new Float64Array(M)),TT=X.TT||0;T.fill(0);let w=11;
 // 息と、爪を1本ずつ送る登り: 掛けた手へ体重を移し(溜め)、爪が刺さってから体を引き上げる
 const b=Math.sin(TT*1.5+.45*Math.sin(TT*1.5));T[0]+=1.6*b;T[4]+=.022*b;T[7]-=.018*Math.sin(TT*1.5-.5);T[10]+=.03*Math.sin(TT*1.5-1);
 const act=[X.tw,X.rs,X.lm,X.sf,X.lj,X.it,X.rr].some(v=>v!==undefined),gk=X.gk=damp(X.gk??0,act||X.act==='die'?0:1,act?8:4,dt);
 if(gk>.01&&X.gs){const e=X.gs,u=X.gt,r=smooth(0,.16,u)*(1-smooth(.26,.36,u)),h=smooth(.30,.44,u)*(1-smooth(.70,1,u));T[0]+=gk*(-12*r+7*h);T[1]+=gk*(12*r-6*h);T[2]+=gk*e*(-22*r+16*h);T[5]+=gk*e*(-.34*r+.26*h);T[3]+=gk*e*(-.34*r+.30*h);T[8]+=gk*e*(.26*r-.26*h);T[6]+=gk*e*(.2*r-.2*h);T[4]+=gk*(-.14*r+.20*h);T[10]+=gk*(-.42*r+.14*h);T[9]+=gk*e*(.34*r-.08*h)}
 const L=(K,t,k=1,s=1)=>{at(K,t,o1);if(s<0)mir(o1);mix(T,o1,k)};
 // 撃つ前後: 探照灯は頭ごと、腕の砲は撃つ側の腰を入れて構え、放つと反動で押し戻される
 const fr=1-.8*sat((X.tw!==undefined?1:0)+(X.sf!==undefined?1:0)+(X.lj!==undefined?1:0));for(const e of X.g?.[2]||[])if(e.hp>0){const c=e.ch||0,s=e.q[1]>0?-1:1,k=.7*c*c*(3-2*c)*fr;T[0]-=8*k;T[1]-=4*k;T[3]+=s*-.26*k;T[5]+=s*.16*k;T[6]+=s*.16*k}
 for(const e of X.g?.[0]||[])if(e.hp>0){const c=e.ch||0,k=c*c*(3-2*c)*fr;T[11]-=5*k;T[10]+=.07*k;T[4]-=.05*k}
 if(X.lm!==undefined){const k=1-.8*(X.tw!==undefined?smooth(0,.3,X.tw)*(1-smooth(2.6,3,X.tw)):0)-.7*(X.rs!==undefined?smooth(0,.3,X.rs)*(1-smooth(2.3,2.7,X.rs)):0);L(LIMP,X.lm,k,X.ls);const q=Math.exp(-X.lm*.28)*smooth(.5,1.2,X.lm)*k;T[2]+=X.ls*7*q*Math.sin(X.lm*2.3);T[5]+=X.ls*.10*q*Math.sin(X.lm*2.3-.4);T[10]+=.05*q*Math.sin(X.lm*2.3-1.2);const s=B0+(X.ls>0?2:0)*4;T[s]+=9*q*Math.sin(X.lm*2.3-1);{const u=strug(X.lm);if(u>=0&&k>.99){L(STRUG,u,1,X.ls);T[s+3]*=1-smooth(.46,GRP,u)*(1-smooth(TEARE,1.62,u));w=u>.4&&u<.95||u>1.4&&u<1.8?20:12}}if(X.lm<.8)w=18}
 if(X.wk_!==undefined){L(WAKE,X.wk_,1,X.ls);w=18}
 if(X.act==='core'&&X.sf===undefined){if(X.wk>0){L(STUN,2.4-Math.min(2.4,X.wk),1,X.ls||1);w=X.wk>1.8?22:12}else if(X.m==='chg'){const c=X.charge||0;L(CHG,c);const q=.012*c*c;T[4]+=q*Math.sin(TT*49);T[5]+=q*Math.sin(TT*41);w=9}else if(X.m==='beam'){L(BEAM,X.mt||0);T[0]+=1.4*Math.sin(TT*37);T[4]+=.012*Math.sin(TT*43);w=X.mt<.4?26:14}else{T[1]+=8;T[4]-=.08}}
 if(X.tw!==undefined){L(THROW,X.tw,1,X.ts);w=X.tw>1.46&&X.tw<2.0?34:X.tw>.36&&X.tw<.6?24:X.tw>2.8?20:14}
 if(X.rs!==undefined){L(X.top?BOLT2:BOLT,X.rs,1,X.rq);if(X.rs>.84&&X.rs<1.4){T[4]+=.018*Math.sin(TT*47);T[10]+=.05*Math.sin(TT*53)}w=X.rs>.62&&X.rs<1.8?26:15}
 if(X.rr!==undefined){L(ROAR,X.rr);{const q=smooth(.4,.7,X.rr)*(1-smooth(1.4,1.8,X.rr)),v=Math.sin((X.rr-.4)*4.4);T[9]+=.34*q*v;T[3]+=.13*q*v;T[5]+=.05*q*v}if(X.rr>.3&&X.rr<1.7){const q=1-smooth(1.3,1.7,X.rr);T[4]+=.02*q*Math.sin(TT*47);T[10]+=.06*q*Math.sin(TT*53);T[5]+=.012*q*Math.sin(TT*39)}w=X.rr<.6?28:14}
 if(X.it!==undefined){L(BIRTH,X.it,1,X.is||1);w=17}
 if(X.sf!==undefined){L(SLIP,X.sf,1,X.ss);w=X.sf<.5||X.sf>.8&&X.sf<1.3?24:13}
 if(X.lj!==undefined){L(LEAP,X.lj,1,X.lh);if(X.lj>3.12&&X.lj<3.9){T[4]+=.02*Math.sin(TT*47);T[10]+=.06*Math.sin(TT*53)}w=X.lj>.86&&X.lj<1.3||X.lj>1.9&&X.lj<2.35||X.lj>2.7&&X.lj<3.4||X.lj>4.3&&X.lj<4.6||X.lj>5?26:14}
 if(X.act==='die'){if(X.cr!==undefined)L(CRASH,X.cr);else L(DIE,X.t);if(X.t<.6){T[4]+=.03*Math.sin(TT*61);T[5]+=.03*Math.sin(TT*47)}w=X.cr<1.3?30:X.t<.4?24:13}
 const S=X.q_||(X.q_=new Springs(M,11,.66).set(T));
 // 行動が途中で切り替わって、離していた手の行き先が急に無くなった時は、0.3秒かけて壁へ戻す
 const W=X.wp||(X.wp=[0,0,0,0]),Z=X.wz||(X.wz=[0,0,0,0]);for(let j=0;j<4;j++){const a=B0+j*4,t=T[a+3];if(t<.001)for(let i=0;i<3;i++)T[a+i]=S.x[a+i];if(t<W[j]-.2)Z[j]=1;if(Z[j]){T[a+3]=Math.max(t,W[j]-dt*(1.6+4*(1-W[j])));if(T[a+3]<=t)Z[j]=0}W[j]=T[a+3]}
 if(X.jp){for(const[i,v]of X.jp)S.push(i,v);X.jp=null}S.step(T,dt,w);for(let j=0;j<4;j++)S.x[B0+j*4+3]=T[B0+j*4+3];return S.x}
export const push=(X,...a)=>{(X.jp||=[]).push(...a)};
// ---- 体の座標。横=自分の右 上 前=-z。胸の真ん中 C0 を軸に傾ける
export const OF=[0,-32,-26],LS=1.22,C0=[0,2.5,-44];const V=(a,b)=>sub(a,b);
const BN={waist:[0,-3,-9],hip:[0,-21,-9],head:[0,66,-15],ua:[49.5,54.9,-9],ul:[37.5,-24.9,-9]};for(const k in BN)BN[k]=add(BN[k],OF);
export const LEN=[[40.9*LS,43*LS],[49.4*LS,50.4*LS]];
const X1=[1,0,0],Y1=[0,1,0],Z1=[0,0,1];
// 形から、体・腰・頭の置き場所と向きを決める。つかんでいる手足が届かない分は、体が引き戻される(腕でぶら下がる)
export function body(X,x,f){const c=Math.cos(X.yaw),s=Math.sin(X.yaw),out=[c,0,s],rt=[-s,0,c],P=X.bd||(X.bd={}),ax=X.ax||X.o;P.out=out;P.rt=rt;
 P.q=qmul(qmul(qmul(qlook(out,0),qaxis(Y1,-x[3])),qaxis(X1,-x[4])),qaxis(Z1,-x[5]));P.C=add(add([ax[0],X.y+x[0]+C0[1],ax[2]],mul(out,-C0[2]+x[1])),mul(rt,x[2]));P.B=sub(P.C,qrot(P.q,C0));
 P.wq=qmul(qmul(qaxis(Y1,-x[6]),qaxis(X1,-x[7])),qaxis(Z1,-x[8]));
 // 頭は自機を追う(首の届く範囲まで)
 {const v=f?norm(sub(f.p,add(P.B,qrot(P.q,BN.head)))):out,q=P.q,l=qrot([-q[0],-q[1],-q[2],q[3]],v),e=!X.g||X.g[0].some(e=>e.hp>0),g=X.act==='die'?0:X.lm!==undefined||X.wk>0?.35:1;P.hy=(e?clamp(Math.atan2(-l[0],-l[2]),-.6,.6):0)*g-x[9];P.hp=(e?clamp(Math.atan2(l[1],Math.hypot(l[0],l[2])),-.45,.45):-.2)*g*.8-x[10];P.hq=qmul(qaxis(Y1,P.hy),qaxis(X1,P.hp));P.ho=[0,0,-x[11]]}
 P.co=x[12];P.ai=x[13];return P}
export const w3=(P,v)=>add(P.B,qrot(P.q,v));
export const root=(P,L)=>{const n=L.u>0?BN.ua:BN.ul,v=[n[0]*L.e,n[1],n[2]];if(L.u>0)return w3(P,v);const h=add(BN.waist,qrot(P.wq,sub(BN.hip,BN.waist)));return w3(P,add(h,qrot(P.wq,sub(v,BN.hip))))};
export const shift=(P,d)=>{P.C=add(P.C,d);P.B=add(P.B,d)};
export const headPt=(P,v)=>w3(P,add(add(BN.head,P.ho),qrot(P.hq,sub(v,BN.head))));
export const HANDS=B0;
