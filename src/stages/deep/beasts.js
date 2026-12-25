// 生き物の敵: イカ(群れ)・アンコウ(装甲の大物)・ひれの大魚。assets/boss/deep_*.bin の骨を動かす。当たり・動く道・撃つ時刻は foes.js のまま
// 動きの型: 出る時は畳んだ形から開いて行き過ぎて戻る / 待つ間は胴→付け根→先の順に遅れる / 撃つ前に引いて止まる / 0.13秒で振って止まり、0.7秒で戻る / 倒れると力が抜けて傾く
import{add,sub,mul,mad,norm,cross,dot,lerp,sat,smooth,clamp,damp,qlook,qmul,qaxis,qrot}from'../../math.js';
const TAU=6.2831853,X_=[1,0,0],Y_=[0,1,0],Z_=[0,0,1],R=Math.random;
const pop=(t,T,c=1.9)=>{const x=sat(t/T)-1;return 1+(c+1)*x*x*x+c*x*x}; // 0→1。途中で1を1割ほど超えて戻る
const strike=t=>t<0?0:t<.13?(t/.13)**2:t<.24?1:1-smooth(.24,.95,t);
const beat=u=>{u=(u%1+1)%1;return u<.28?.5-.5*Math.cos(u/.28*Math.PI):.5+.5*Math.cos((u-.28)/.72*Math.PI)}; // 縮むのは速く、戻るのはゆっくり
export const SC={fish:.86,skate:.74,sub:1.72,torp:.66},KEY={fish:'deep_squid',torp:'deep_squid',skate:'deep_eel',sub:'deep_angler'};
const M=new Map(),dead=[];
export function clear(){M.clear();dead.length=0}
// 個体ごとの揺れ。撃たれた瞬間に押し、ばねで戻す(最初の山まで約0.09秒)
function own(e,dt){let s=M.get(e.id);if(!s)M.set(e.id,s={x:0,v:0,fl:0,n:0,k:9,shot:e.shot||0,wn:0,a:0,yaw:0});const fl=e.flash||0;if(fl>.9&&s.fl<.7&&dt>0)s.v+=((s.n++)%2?1:-1)*(e.k==='sub'?2.2:4.6);s.fl=fl;const h=Math.min(dt,.033);s.v+=(-s.x*330-s.v*13)*h;s.x+=s.v*h;s.k+=dt;return s}
export function tidy(f){if(M.size>90){const on=new Set(f.E.map(e=>e.id));for(const k of M.keys())if(!on.has(k))M.delete(k)}}
const free=(B,k)=>B.S[k]&&B.S[k].c<B.S[k].max;
function squid(B,e,cx,s,limp=0){const t=cx.time,S=cx.f.g_?.sh?.[e.g],id=e.id,T=1.6*(1+.25*((id*.618)%1-.5)),u=t/T+id*.37,w=limp?0:S?.m==='warn'?smooth(0,.42,S.t):S?.m==='dash'?1:0,hit=S?.m==='dash'?strike(S.t):0,o=limp?1:pop(e.t??9,.75),hold=1-.85*w,b=beat(u)*hold,ph=u*TAU;
 // 突っ込む前は、腕を前へ向けて縮め、灯りを強める。飛び出す瞬間に腕が伸び切る
 let q=qlook(e.f||Z_,(e.roll||0)+s.x*.9);if(w>0)q=qmul(q,qaxis(Y_,Math.PI*w));q=qmul(q,qaxis(X_,.10*Math.sin(ph-.2)*hold+s.x*.6+limp*.9));
 const fold=(1-o)*1.35,fl=.52*Math.sin(ph*1.0-.7)*hold+.2*w,op=(.86+.16*(1-b))*lerp(1,.74,w*(1-hit))*lerp(1,1.22,hit)*(.45+.55*o),bd=k=>(.20*Math.sin(ph-k)*hold+s.x*.9)*(1-w*.6)+limp*.5;
 const loc={body:{q:Q0,s:1-.07*b},wR:{q:qaxis(Z_,fl+fold)},wL:{q:qaxis(Z_,-fl-fold)},t1:{q:qmul(qaxis(X_,bd(1.0)),qaxis(Y_,.10*Math.sin(ph*.5-.8)*hold)),s:op},t2:{q:qmul(qaxis(X_,bd(1.6)*1.2),qaxis(Y_,.16*Math.sin(ph*.5-1.4)*hold)),s:lerp(1,1.08,hit)},t3:{q:qmul(qaxis(X_,bd(2.2)*1.45),qaxis(Y_,.22*Math.sin(ph*.5-2.0)*hold))}};
 const L=limp?.15:.55+.25*Math.sin(ph)+3.2*w,F=(e.flash||0)*.15;B.put(KEY.fish,B.pose(KEY.fish,e.p,q,SC.fish,loc),SC.fish,[F,0,L,w*.10],{},id)}
function eel(B,e,cx,s,limp=0){const t=cx.time,id=e.id,T=1.55*(1+.2*((id*.618)%1-.5)),ph=(t/T+id*.41)*TAU;if((e.shot||0)>s.shot){s.shot=e.shot;s.k=0}const d=e.dv?clamp((e.dv.t+.5)/.45,0,1)*(1-smooth(0,.12,e.dv.t)):0,go=e.dv?strike(e.dv.t):0,k=strike(s.k),o=limp?1:pop(e.t??9,.9,1.4);
 // 身を曲げて溜め、伸びて飛び込む。撃った時は頭が後ろへ跳ね、尾の先まで順に伝わる
 const q=qmul(qlook(e.f||Z_,(e.roll||0)*1.2+s.x*.7),qmul(qaxis(Y_,-.10*Math.sin(ph+.4)*(1-d)+s.x*.35),qaxis(X_,-.22*k+.16*d+limp*.5))),loc={body:{q:Q0}},am=(1-.8*d)*(1-.7*go);
 for(let i=1;i<6;i++){const a=(.055+.045*i)*Math.sin(ph-i*.72)*am+(i%2?1:-1)*.42*d*(1-go)+s.x*.16*i*.5+(1-o)*.5+limp*.22;loc['s'+i]={q:qmul(qaxis(Y_,a),qaxis(X_,.05*k*(6-i)*.5))}}
 B.put(KEY.skate,B.pose(KEY.skate,e.p,q,SC.skate,loc),SC.skate,[(e.flash||0)*.13,0,limp?.1:.8+2.4*Math.max(d,go*.6)+1.5*k,0],{},id)}
function angler(B,e,cx,s,limp=0){const f=cx.f,t=cx.time,dt=cx.dt,id=e.id,T=1.9*(1+.16*((id*.618)%1-.5)),ph=(t/T+id*.29)*TAU,to=norm(sub(f.p,e.p)),rt=norm(cross(to,Y_));
 // こちらを斜めににらむ。口の中と灯りの両方が見える向き
 const a=(.42+.12*Math.sin(t*.5+id))*(e.sd||1)*(1-.75*s.a),want=norm(add(mul(to,Math.cos(a)),mul(rt,Math.sin(a))));want[1]*=.35;e.fd=e.fd?norm([0,1,2].map(i=>lerp(e.fd[i],want[i],1-Math.exp(-5*dt)))):want;
 // 溜め: 口を開け、提灯を引いて止まる。撃つ瞬間に前へ出て噛む
 if(s.wn&&!e.wn&&(e.c||0)>(s.c||0))s.k=0;s.wn=e.wn;s.c=e.c||0;s.a=damp(s.a,e.wn&&!limp?1:0,e.wn?9:16,dt);const A=s.a,K=limp?0:strike(s.k),o=limp?1:pop(e.t??9,.9,1.4),w=limp?0:1-.75*A,fw=norm(e.fd);
 const p=add(add(e.p,mul(fw,-3.6*A+5.2*K)),[0,.55*Math.sin(ph)*w,0]),q=qmul(qlook(fw,.05*Math.sin(ph*.5)*w+s.x*.6+limp*.9),qmul(qaxis(X_,.16*A-.14*K+s.x*.35-limp*.5),qaxis(Y_,.05*Math.sin(ph-.3)*w)));
 const fin=.42*Math.sin(ph*1.5-.9)*w+.55*A-.5*K+(1-o)*.9,loc={body:{q:Q0,s:1+.012*Math.sin(ph-.2)},wR:{q:qmul(qaxis(Z_,fin),qaxis(Y_,-.25*Math.sin(ph*1.5-1.4)*w-.5*A))},wL:{q:qmul(qaxis(Z_,-fin),qaxis(Y_,.25*Math.sin(ph*1.5-1.4)*w+.5*A))},jaw:{q:qaxis(X_,.10+.06*Math.sin(ph-.6)*w-.52*A+.30*K-limp*.45)},lure:{q:qmul(qaxis(X_,.10*Math.sin(ph-1.2)*w+.42*A-.62*K+s.x*.5+limp*.7),qaxis(Y_,.14*Math.sin(ph*.7-1.6)*w))}};
 const W=B.pose(KEY.sub,p,q,SC.sub,loc),F=(e.flash||0)*.12,L=limp?.08:.9+.2*Math.sin(ph*2)+3.4*A+2*K,lu=W[B.S[KEY.sub].ix.lure];B.put(KEY.sub,W,SC.sub,[F,0,L,0],{lure:[F,0,L*1.5,0],jaw:[F,0,L*.8,A*.12]},id);
 e.nose=mad(p,fw,15);e.lure=add(lu.p,qrot(lu.q,mul([0,1.3,-6.4],SC.sub)));e.lit=L}
// アンコウが吐く、光る槍イカ。胴の先から突っ込む
function dart(B,e,cx,s){const f=cx.f,t=cx.time,d=norm(e.v&&Math.hypot(...e.v)>1?sub(e.v,mul(f.f,(f.vs||0)*.7)):sub(f.p,e.p)),ph=t*TAU*2.6+e.id,o=pop(e.t??9,.35);
 B.put(KEY.torp,B.pose(KEY.torp,e.p,qmul(qlook(d,t*2.2),qaxis(X_,.05*Math.sin(ph))),SC.torp,{body:{q:Q0},wR:{q:qaxis(Z_,.9*(1-o)+.35*Math.sin(ph-.5)-.35)},wL:{q:qaxis(Z_,-.9*(1-o)-.35*Math.sin(ph-.5)+.35)},t1:{q:qaxis(X_,.10*Math.sin(ph-1)),s:.62+.3*o},t2:{q:qaxis(X_,.16*Math.sin(ph-1.8))},t3:{q:qaxis(X_,.24*Math.sin(ph-2.6))}}),SC.torp,[(e.flash||0)*.2,0,3.4+1.2*Math.sin(t*22),.12],{},e.id)}
const Q0=[0,0,0,1],DO={fish:squid,skate:eel,sub:angler,torp:dart};
// 描けたら真。16体などの上限を超えた分と、形を読めない時は偽を返し、元の形で描く
export function draw(k,e,cx){const B=cx.R.big;if(!B||!free(B,KEY[k]))return false;const s=own(e,cx.dt||0);s.at=cx.time;DO[k](B,e,cx,s);return true}
// 倒れた後: 力が抜けて傾き、沈みながら泡に包まれる
export function fall(e){if(DO[e.k]&&e.k!=='torp'&&dead.length<14)dead.push({k:e.k,t:0,T:e.k==='sub'?.62:e.k==='skate'?.42:.34,e:{id:e.id,k:e.k,p:e.p.slice(),f:e.f,fd:e.fd&&e.fd.slice(),roll:e.roll||0,hp:e.hp,max:e.max,sd:e.sd,c:e.c,shot:e.shot,g:e.g,flash:.9},v:mul(e.v||[0,0,0],.55)})}
export function corpses(cx){const dt=cx.dt||0;for(let i=dead.length-1;i>=0;i--){const d=dead[i];if(M.get(d.e.id)?.at===cx.time)continue;/* 白く固まって止まっている間は、そちらを描く */d.t+=dt;if(d.t>d.T){dead.splice(i,1);continue}const u=d.t/d.T;d.e.p=add(d.e.p,add(mul(d.v,dt),[0,-14*u*dt,0]));d.e.flash=Math.max(0,.9-d.t*7);if(cx.R.big&&free(cx.R.big,KEY[d.k]))DO[d.k](cx.R.big,d.e,cx,own(d.e,dt),smooth(0,1,u))}}
