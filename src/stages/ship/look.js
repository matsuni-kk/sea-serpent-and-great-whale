// 艦内の絵。区間ごとに断面・灯り・日光の入り方を変えて並べ、減圧と隔壁を見せる
import{meshes as parts,BAY,hexP}from'./parts.js';import{halls,SH,SZ}from'./halls.js';import{foes}from'./foes.js';import{dock}from'./dock.js';import{aft,FAN0,FANP,FANR,FANY}from'./aft.js';import{hull}from'./hull.js';import{reactor,RH,PYL,WALL}from'./reactor.js';import{escort}from'./escort.js';import{zako,units as zunits,fittings,evs,glow,clear}from'./zako.js';import{shader}from'./shade.js';import{sound,hint,hud,hudEv,breath}from'./say.js';
import{T,S_,PANES,DOORS,ESC,HALL,BELT,sect}from'./plan.js';import{gapOf,doorBand,DEC,wallAt}from'./world.js';import{RING}from'./core.js';import{coreBig}from'./core_big.js';import{at,place}from'../track.js';
import{add,sub,mul,mad,dot,cross,norm,len,dist,lerp,clamp,sat,smooth,qrot,qmul,qaxis,qlook}from'../../math.js';
const R_=Math.random,S=()=>R_()*2-1,sph=()=>{let a;do a=[S(),S(),S()];while(dot(a,a)>1);return a},Z=[0,0,0];
const hash=n=>{const x=Math.sin(n*127.1+31.7)*43758.5453;return x-Math.floor(x)};
const AMB=[1,.70,.42],WARM=[1,.86,.68],COLD=[.84,.92,1],MARK=[1,.10,.05];
// ---- 置く道具 ----
let Q=new Map(),pv=new Map(),nx=new Map();
const put=(m,p,q,s=1,t,id)=>{const o=id!==undefined?pv.get(id):null;(Q.get(m)||Q.set(m,[]).get(m)).push([p,q,s,o?.[0]||p,o?.[1]||q,o?.[2]||s,t||[1,.3,0,0]]);if(id!==undefined)nx.set(id,[p,q,s])};
let C=null;const cq=(s,dl=0)=>{const a=at(C.main,s);return qaxis([0,1,0],Math.atan2(-a.hz,a.hx))},P=(s,l,v)=>place(C.main,s,l,v);
const Mz=[1,1,-1];
// ---- 区切りの表。1つの区切りに何を置くか ----
const TAG={54:'m',46:'s',40:'l'},SOLID=['m','s','l','v'];
let BAYS=null;
// 主通路の3つの顔: A展望側(六角の廊下・右が窓・左が吹き抜け) → B機関室(床がない縦穴) → C吹き抜け(段状の甲板とガラス屋根)
const SB=2752,SC=3904;export const face=s=>s<S_.main?'-':s<SB?'A':s<SC?'B':'C';
// 区画を仕切る巨大な壁[道のり,部品]
const CAPS=[[SB,'Bc'],[3536,'Bc'],[SC,'Bc'],[4128,'Cc0'],[4656,'Cc1'],[S_.hangar,'Cc2']];
function bays(){const o=[],near=(s,A,k)=>A.find(q=>Math.abs(q.s-s)<k);
 for(let i=0;i*BAY<S_.end;i++){const s=i*BAY+BAY/2,a=at(C.main,s),b={s,t:a.t,p:P(s,0,0),q:cq(s),h:hash(i),h2:hash(i+777),i};b.y=a.y;const w=Math.round(a.w);
  if(a.t===T.hex){b.tag=s<S_.main?'s':s>S_.view&&s<S_.shaft?'v':TAG[w]||(w>50?'m':w>43?'s':'l');b.f=face(s);b.pn=null;for(const q of PANES)if(q.k==='win'&&Math.abs(q.s-s)<16.1)b.pn=q;b.door=!!near(s,DOORS,12)}
  o.push(b)}
 for(const e of[1,-1])for(let i=1,c=e>0?0:1;i<o.length-2;i++){const ok=b=>b&&b.t===T.hex&&b.f==='C'&&b.s<S_.hangar-20&&!b.door&&!neck(b.s,e)&&!neck(b.s+BAY,e)&&!neck(b.s-BAY,e)&&!CAPS.some(q=>Math.abs(q[0]-b.s)<14);if((i+(e>0?0:3))%7===2&&ok(o[i])&&ok(o[i+1])){(o[i].mg||={})[e]=1+c++%3;(o[i+1].mg||={})[e]=-1}}
 return o}
const FARD=1350,NEARD=230,COOL={'-':.35,A:.9,B:0,C:1}; // 灯具の色。展望側=冷たい白 機械の区画=橙がかった白 天窓=冷たい白
function road(cx){const{f,time}=cx,s0=f.s-60;cxT=time;const i0=Math.max(0,Math.floor((f.s-70)/BAY)),i1=Math.min(BAYS.length-1,Math.ceil((f.s+FARD)/BAY));
 for(let i=i0;i<=i1;i++){const b=BAYS[i],ds=b.s-f.s,n=ds<NEARD,g=b.tag,p=b.p,q=b.q,tn=[1,b.h,b.t===T.hex?COOL[b.f]:b.t===T.hangar?1:.35,0];
  if(b.t===T.hex&&b.f==='B'){hallB(b,p,q,tn,ds,ds<290,time);continue}if(b.t===T.hex&&b.f==='C'&&b.s<S_.hangar){hallC(b,p,q,tn,ds,n);continue}
  if(b.t!==T.hangar&&(b.t!==T.hex||b.s>S_.lock))continue;
  if(b.t===T.hex){const A=b.f;
   if(!n){const r=A==='A'&&!b.pn;if(r){put('gwf',p,q,1,tn);put('faB',p,q,1,tn);put('fa_'+g,p,q,Mz,tn);if(i%8===4&&ds<900)put('bf_'+g,P(b.s-8,0,0),q,1,tn);continue}put('fa_'+g,p,q,Mz,tn);if(b.pn){if(ds<620)hex(b,p,q,g,tn,A,1,ds,time);else put('fa_'+g,p,q,1,tn)}else put('fa_'+g,p,q,1,tn)}else hex(b,p,q,g,tn,A,0,ds,time);
   if(i%8===4&&ds<900)put('bf_'+g,P(b.s-8,0,0),q,1,tn);if(A==='A'&&i%2===0&&ds<700&&b.s>S_.main+24&&b.s<SB-24)put('gx',P(b.s-8,0,0),q,1,[1,b.h,.6,0]);
   }
  else if(b.t===T.hangar){if(i%2===0)dockBay(b,q,tn,ds,time)}}
 for(const[u,m]of CAPS){const ds=u-f.s;if(ds>-30&&ds<FARD+40)put(m,P(u,0,0),cq(u),1,[1,.35,m[0]==='B'?0:1,0])}
 // 前後の継ぎ目に非常隔壁の枠
 for(const D of f.g_?.door||[]){const ds=D.s-f.s;if(ds<-40||ds>1000)continue;door(cx,D,ds)}
 // 格納庫の走行クレーン(ゆっくり動く)
 if(f.s>S_.hangar-900&&f.s<S_.lock)for(const[k,s]of[5560,6080].entries()){const u=s+46*Math.sin(time*.16+k*1.9);put('crane',P(u,0,0),cq(u),[1,1,k%2?-1:1],[1,.5,0,0],'cr'+k)}}
// 格納庫: 艦載機の棚と発進口 → 修理中の駆逐艦 → 積み上がった荷の谷
export const HB_=6440,HC_=6840;const WL=[0,3,1,4,2,5],WR=[4,1,5,0,3,2];
function dockBay(b,q,tn,ds,time){const u=b.s+8,p=P(u,0,0),k=b.i>>1,w0=[1,b.h,.15,0],near=ds<760;put('hr',p,q,1,tn);
 if(u<HB_){put('hf'+k%4,p,q,k%8<4?1:Mz,tn);const op=u>5480&&k%5>1;for(const e of[-1,1]){const m=e>0?1:Mz;if(e>0&&op){put('ho',p,q,1,w0);continue}const w=(e>0?WR:WL)[k%6];put('hw'+w,p,q,m,w0);if(w===4)put((e>0?'hnR':'hnL')+(k*2+(e>0?1:0))%6,p,q,1,tn);if(w===5)put('hw5p',P(u,0,-8+17*Math.sin(time*.35+k)),q,m,tn,'hp'+k+e)}}
 else if(u<HC_){put('hf'+(k%2?0:2),p,q,1,tn);put('ho',p,q,1,w0);put('hd',p,q,Mz,w0);if(u>6530&&u<6750)put('scf',P(u,-96,-6),q,1,tn)}
 else{put('hf'+(k%2?1:3),p,q,k%4<2?1:Mz,tn);for(const e of[-1,1])put(e<0&&Math.abs(u-6900)<42||u>7700?'hd':'cs'+(k*3+(e>0?2:0))%4,p,q,e>0?1:Mz,w0)}
 if(k%6===2&&ds<1000)put('hb',p,q,1,tn);if(k%6===5&&ds<700&&u<HB_)for(const e of[-1,1])put('hs'+((k/6|0)*2+(e>0?1:0))%4,P(b.s,e*45,34),q,1,tn)}
function dockOnce(cx){const{f,time}=cx;if(f.s<S_.hangar-1100||f.s>S_.lock)return;if(f.s<6900&&f.s>5300)put('dst',P(6640,-96,-6),cq(6640),1,[1,.4,1,0]);
 for(const[k,[s,e]]of[[6990,1],[7150,-1],[7330,1],[7480,-1]].entries())if(s>f.s-60&&s<f.s+1100){const u=s+34*Math.sin(time*.22+k*2.1);put('stc',P(u,0,0),cq(u),e>0?1:Mz,[1,.3+k*.17,.2,0],'st'+k)}
 for(let j=0;j<12;j++){const d=j%2?1:-1,u=S_.hangar+40+(((j*211+time*(d>0?15:11)*d)%2500)+2500)%2500;if(u<f.s-20||u>f.s+700)continue;put('trk'+j%2,P(u,d*8.5,-44),qmul(cq(u),qaxis([0,1,0],d>0?0:Math.PI)),1,[1,j*.08,0,0],'tk'+j)}}
// ---- 突入口。装甲の谷を抜けて、艦の口へ ----
const NR=[0,1,0,2,0,1,0],NL=[1,0,2,0,1,0,2];
function hullRoad(cx){const{f,time}=cx,s=f.s;if(s>S_.pre&&s<S_.hall||s>S_.out-FARD)outRoad(cx);if(s>900)return;
 run(cx,0,880,32,(k,u,p,q,ds,x)=>{const n=ds<300,t=[1,hash(k),.8,0];put(n?'nk'+NR[k%7]:'nkf',p,q,[x,1,1],t);put(n?'nk'+NL[k%7]:'nkf',p,q,[x,1,-1],t)});
 for(const[k,[u,l,z]]of[[255,148,.9],[395,-150,.9],[585,152,.8]].entries())if(u>s-90){const p=P(u,l,22),q=cq(u);put('gunb',p,q,z,[1,.4,1,0]);put('gun3',p,qmul(q,qaxis([0,1,0],(l>0?.16:-.2)+.16*Math.sin(time*.23+k*2.2))),z,[1,.3+k*.2,.8,0],'mg'+k)}
 for(const[u,l,z]of[[660,-196,1],[800,214,.66]])if(u>s-60)put('twr',P(u,l,22),cq(u),z,[1,.5,.4,0]);
 for(const u of[470,724])if(u>s-20)put('arc',P(u,0,0),cq(u),1,[1,.3,1,0]);put('ent',P(880,0,0),cq(880),1,[1,.4,1,0])}
// ---- 脱出路。奥へ行くほど殻が失われ、最後は骨だけになる ----
const zE=u=>(u-S_.out)/(S_.hole-S_.out);
// 0=焼けた壁 1=穴だらけ 2=骨だけ 3=無い
const torn=(u,e,h)=>{const z=zE(u);return z<.33?0:z<.42?1:z<.60?(e>0?2:h<.5?0:1):z<.78?(e<0?2:1):h<.18?3:2};
const DEB=[...Array(110)].map((_,k)=>{const h=i=>hash(k*5.7+i*1.3),s=S_.out+1050+h(1)*2350,o=s>S_.hole,sd=h(2)<.5?-1:1;return{k,s,l:sd*(o?58+h(3)*240:74+h(3)*200),v:-110+h(4)*250,m:h(5)<.45?0:h(5)<.75?1:2,z:.6+h(6)*1.5,w:.15+h(7)*.6,ax:norm([h(8)-.5,h(9)-.5,h(10)-.5]),a:h(11)*6}});
function outRoad(cx){const{f,time}=cx,s=f.s;run(cx,S_.out,S_.hole,16,(k,u,p,q,ds,x)=>{for(const e of[-1,1]){const h=hash(k*2.3+e),m=torn(u,e,h);if(m===3)continue;const n=ds<215;put(n?m===0?'xa'+(k*2+(e>0?1:0))%3:m===1?'xb'+(k+(e>0?1:0))%3:'xc'+(k+(e>0?1:0))%2:m===2?'xcf':'xaf',p,q,[x,1,e],[1,h,.6,0])}});
 for(const[k,[z,l,r]]of[[.46,30,.02],[.505,44,-.05],[.55,70,.06],[.64,-28,.03],[.685,-46,-.06],[.73,-78,.08],[.86,120,.2],[.94,-150,-.24]].entries()){const u=S_.out+z*(S_.hole-S_.out);if(u<s-80||u>s+FARD)continue;put('cut',P(u,l,-6+k%3*7),qmul(cq(u),qaxis([1,0,.3],r+.012*Math.sin(time*.3+k))),l>0?1:Mz,[1,hash(k),.1,0],'ct'+k)}
 for(const d of DEB)if(d.s>s-30&&d.s<s+1100)put('db'+d.m,P(d.s,d.l+4*Math.sin(time*.2+d.k),d.v),qaxis(d.ax,d.a+time*d.w),d.z,[1,d.a/6,0,0],'de'+d.k)}
// ---- 後半。区間の始まりから等間隔に割って並べる ----
function run(cx,a,b,w,fn){const n=Math.round((b-a)/w),d=(b-a)/n,s=cx.f.s;for(let k=Math.max(0,Math.floor((s-60-a)/d));k<n;k++){const u=a+(k+.5)*d;if(u>s+FARD)break;fn(k,u,P(u,0,0),cq(u),u-s,d/w)}}
export const BARB=[10470,10860],REV=[9140,10240],FIN=12821.7,PLT=13905;
const paneAt=(u,e,r)=>PANES.some(q=>q.sd===e&&Math.abs(q.s-u)<r);
function aftRoad(cx){const{f,time}=cx,s=f.s;if(s<S_.lock-FARD||s>S_.hall)return;const both=(m,p,q,x,t)=>{put(m,p,q,[x,1,1],t);put(m,p,q,[x,1,-1],t)};
 const cap=(m,u,t)=>{if(u>s-20&&u<s+FARD+40)put(m,P(u,0,0),cq(u),1,t||[1,.4,.5,0])};
 cap('He',S_.lock);run(cx,S_.lock,S_.belt,32,(k,u,p,q,ds,x)=>both(ds<240?'kl':'klf',p,q,x,[1,hash(k),1,0]));
 // 搬送路
 run(cx,S_.belt,S_.view,32,(k,u,p,q,ds,x)=>{const n=ds<230,t=[1,hash(k+40),u<REV[0]?0:.25,0],rv=u>REV[0]&&u<REV[1],op=BARB.some(b=>Math.abs(b-u)<54);for(const e of[-1,1]){const cl=paneAt(u,e,30)||DOORS.some(D=>Math.abs(D.s-u)<20)&&rv;put(cl?(n?'t2':'t2f'):u<REV[0]?(n?'t0':'t0f'):rv?(n?'t1':'t1f'):op?'t2o':n?'t2':'t2f',p,q,[x,1,e],t)}});
 for(let k=0;k<11;k++){const u=REV[0]+62+k*96;if(u<s-90||u>s+FARD||u>REV[1]-30)continue;for(const e of[-1,1])if(!paneAt(u,e,64)){const p=P(u,e*100,3),q=cq(u);put('drm',p,qmul(q,qaxis([1,0,0],e*(time*.34+k*.7))),[1,1,e],[1,hash(k),.1,0],'dm'+k+e);put('drs',P(u,0,0),q,[1,1,e],[1,hash(k+9),0,0])}}
 for(const[k,b]of BARB.entries()){if(b<s-60||b>s+FARD)continue;const p=P(b,0,0),q=cq(b);put('bb',p,q,1,[1,.4,.8,0]);put('bbr',p,qmul(q,qaxis([0,1,0],.9*Math.sin(time*.11+k*2))),1,[1,.3,.6,0],'bb'+k);for(const e of[-1,1])for(const x of[-20,20]){put('hst',P(b+x,e*50.4,14),q,[1,1,e],[1,.5,0,0]);for(let j=0;j<4;j++){const v=-20+((time*7+j*24+(x>0?12:0))%96);put('sh1',P(b+x,e*48.6,v),q,1,[1,.3+j*.1,0,0],'hs'+k+e+x+'_'+j+((time*7+j*24+(x>0?12:0))/96|0))}}}
 for(const B of BELT)for(let u=B.a-40;u<B.b+40;u+=16)if(u>s-20&&u<s+900)put('rl',P(u,B.l,B.v),cq(u),1,[1,.4,.6,0]);
 // 展望廊
 run(cx,S_.view,S_.shaft,32,(k,u,p,q,ds,x)=>both(ds<260?'vw':'vwf',p,q,x,[1,hash(k),.6,0]));for(let k=0;k<4;k++){const u=S_.view+66+k*128;if(u>s-120&&u<s+1500)put('vh',P(u,0,0),cq(S_.view+280),1,[1,.3+k*.17,1,0])}
 if(s<S_.shaft&&s>S_.view-1000){put('vcl',P(S_.shaft,0,0),cq(S_.shaft),1,[1,.4,1,0]);put('Sc',P(S_.shaft-.6,0,0),cq(S_.shaft),1,[1,.4,.8,0])}
 // 中央坑
 run(cx,S_.shaft,FIN,32,(k,u,p,q,ds,x)=>{const t=[1,hash(k),1,0],n=ds<260;for(const e of[-1,1])if(!paneAt(u,e,32))put((k+(e>0?0:3))%6===2?'stw':n?'sa':'saf',p,q,[x,1,e],t);else put('saf',p,q,[x,1,e],[1,hash(k),1,0]);if(k%4===1)put('sb0',P(u,0,0),q,1,t);if(k%4===3)put('sb1',P(u,0,0),q,1,t)});
 for(let i=0;i<5;i++){const u=S_.shaft+130+i*208;if(u>s-40&&u<s+620)put('gnd',P(u,(i%2?-1:1)*39,14+46*Math.sin(time*.22+i*2.1)),cq(u),1,[1,.4,.8,0],'gd'+i)}
 for(let k=-2;k<=10;k++){const u=FAN0+k*FANP;if(u<s-70||u>s+FARD)continue;const p=P(u,0,0),q=cq(u);both('sfx',p,q,1,[1,.4,.5,0]);if(k%3===1)put('sb0',P(u+41,0,0),q,1,[1,.4,.5,0]);for(const e of[-1,1]){if(paneAt(u,e,20))continue;const m=e>0?1:Mz;if(k===2||k===7)put('swm',p,q,m,[1,hash(k+e),.4,0]);else{put(e>0?'sw':'swl',p,q,m,[1,hash(k+e),.3,0]);put('fnb',P(u,e*48,FANY),qmul(q,qaxis([0,0,1],time*(.9+.25*hash(k*3+e))*e)),m,[1,.4,0,0],'fb'+k+e)}}}
 run(cx,PLT,S_.pre,32,(k,u,p,q,ds,x)=>{for(const e of[-1,1])if(!paneAt(u,e,32))put((k+(e>0?0:2))%5===2?'sgt':ds<250?'sg':'sgf',p,q,[x,1,e],[1,hash(k+e*7),.12,0]);else put('saf',p,q,[x,1,e],[1,hash(k),.5,0]);if(k%5===2)put('sb0',P(u,0,0),q,1,[1,.4,.2,0]);if(k%5===4)put('sb1',P(u,0,0),q,1,[1,.4,.2,0])});
 for(const q of PANES)if(q.k==='win'&&q.s>S_.shaft&&q.s<S_.pre&&q.s>s-70&&q.s<s+FARD)put('spw',P(q.s,0,0),cq(q.s),q.sd>0?1:Mz,[1,.4,.6,0]);
 // 炉前。光の輪が炉へ向かって走る
 run(cx,S_.pre,S_.hall,32,(k,u,p,q,ds,x)=>{both(ds<250?'ra':'raf',p,q,x,[1,hash(k),0,0]);if(k%6===3&&!paneAt(u,1,60)&&!paneAt(u,-1,60)&&!DOORS.some(D=>Math.abs(D.s-u)<34))both('rg',p,q,1,[1,hash(k),.3,0]);const w=((u-time*210)/230%1+1)%1;put('rp',p,q,1,[1,.4,Math.exp(-w*5.5)*1.05+Math.exp(-(1-w)*22),0])})}
// B: 床のない機関室。下の段・縦の壁・屋根・底、そして回る推進軸
function hallB(b,p,q,tn,ds,n,time){const i=b.i,far=ds>520;for(const e of[-1,1])put(n?'Bs':'Bsf',P(b.s,e*SZ,SH),qmul(q,qaxis([1,0,0],-e*time*4.4)),e>0?1:Mz,[1,.4,0,0],n?'sf'+i+e:undefined);
 if(!n){put('Bfar',p,q,1,tn);put('Bfar',p,q,Mz,tn)}else{put('Br',p,q,1,tn);put('Bf',p,q,1,tn);if(i%2===0&&!b.door)put('duct',p,q,1,tn);
  for(const e of[1,-1]){const m=e>0?1:Mz,k=(i*2+(e>0?1:0)+(b.h*2|0))%3,pn=b.pn&&b.pn.sd===e;put('Bl'+k,p,q,m,tn);put('Bu'+(i+(e>0?1:0)>>1)%2,p,q,m,tn);if(pn)continue;const kw=k;if(kw===0||i%4===1)put('mc',p,q,m,tn);else{put('wa_m'+kw,p,q,m,tn);if(ds<150)put(`${e>0?'tr':'tl'}_m${kw}`,p,q,1,tn);if(kw===2&&ds<150)put('fan',P(b.s,e*53.2,1.2),qmul(q,qaxis([0,0,1],time*(2.2+b.h*2)*(i%2?1:-1))),1.05,tn,'fn'+i+e)}}}
 if(far)return;const u=b.s-8,pu=P(u,0,0),qu=cq(u);if(i%4===0)put('Bp',pu,qu,1,tn);if(i%7===3)put('Bb',pu,qu,1,tn);if(i%6===1&&!CAPS.some(c=>Math.abs(c[0]-u)<20))put('Bx',pu,qu,1,tn)}
// C: 両側が段状に開いた吹き抜け。割れる窓のある側だけ、外板がせり出す
const neck=(s,e)=>PANES.some(q=>q.k==='win'&&q.sd===e&&Math.abs(q.s-s)<33&&q.s>SC&&q.s<S_.hangar);
let cxT=0;
function hallC(b,p,q,tn,ds,n){const i=b.i,near=ds<330;put('Cl'+i%2,p,q,1,tn);put('Cl'+(i+1)%2,p,q,Mz,tn);if(near)put('Cf',p,q,1,tn);
 for(const e of[1,-1]){const m=e>0?1:Mz,nk=neck(b.s,e);if(nk){const pn=b.pn&&b.pn.sd===e;put('Cq'+i%2,p,q,m,tn);if(!pn)put('wa_m'+(1+i%2),p,q,m,tn);put(near?'Cr':'Cfr',p,q,m,tn);for(const d of[-1,1])if(!neck(b.s+d*BAY,e))put('Ce',P(b.s+d*8,0,0),q,m,tn)}
  else if(b.mg?.[e]){if(b.mg[e]>0){const u=b.s+8;put('Cz'+(b.mg[e]-1)+(near?'':'f'),P(u,0,0),cq(u),m,tn)}put(near?'Cr':'Cfr',p,q,m,tn)}
  else if(near){put('Ct'+(i*2+(e>0?1:0)+(b.h2*2|0))%3,p,q,m,tn);put('Cr',p,q,m,tn)}else put('Cfar',p,q,m,tn)}
 if(ds>900)return;const u=b.s-8,pu=P(u,0,0),qu=cq(u);if(i%4===2)put('Cs',pu,qu,1,tn);if(i%6===0&&ds<700)for(const e of[-1,1])if(!neck(u,e)&&!b.mg?.[e]&&!BAYS[i-1]?.mg?.[e]&&!CAPS.some(c=>Math.abs(c[0]-u)<20)){const m=e>0?1:Mz,v=-26+58*Math.sin(cxT*.42+i*1.7+e);put('Clm',pu,qu,m,tn);put('Clp',P(u,0,v),qu,m,tn,'lf'+i+e)}if(i%6===3&&!CAPS.some(c=>Math.abs(c[0]-u)<20)&&!neck(u,1)&&!neck(u,-1))put('Cp',pu,qu,1,tn);if(i%13===7&&!b.door&&!neck(b.s,1)&&!neck(b.s,-1))put('Cw',p,q,1,tn)}
// 窓の外を並んで飛ぶ僚艦[道のり,右,上,向きのずれ,部品,大きさ]
const FLEET=[[2060,300,-104,.03,0,1],[2560,420,-70,-.05,1,1.1],[2900,900,60,.08,0,1.2],[3300,560,20,-.10,1,1],[4720,120,300,.12,1,1],[5240,-190,270,-.10,0,1.15],[6260,520,60,.04,0,1.1],[6900,760,-60,-.05,1,1.2],[520,470,96,.06,0,1.1],[1150,620,-60,-.04,1,1]];
// 脱出した先の僚艦[航路の終わりから先へ,右,上,向きのずれ,部品,大きさ]。航路の表は終わりで止まるので、終わりの向きへまっすぐ延ばして置く
const GOAL=[[600,330,104,.62,'ecA',1],[800,-450,40,-.66,'ecB',1.05],[1500,-230,270,-.95,'ecA',1.1],[1650,860,-50,.50,'ecB',1.1],[2500,430,370,1.05,'ecA',1.2],[2300,-1150,170,-.40,'ecA',1.1]];
function goal(cx){const{f,time}=cx;if(f.s<S_.out+1000)return;const e=at(C.main,S_.end),q=cq(S_.end);for(const[k,[d,l,v,y,m,z]]of GOAL.entries()){const p=add(P(S_.end,l,v+4*Math.sin(time*.11+k*2)),[e.hx*d,0,e.hz*d]),r=qmul(q,qaxis([0,1,0],y));put(m,p,r,z,[1,.2+k*.13,1,0]);if(cx.dt>0)for(const[a,b,w]of m==='ecA'?[[-6,-20,11],[-6,20,11],[-8,0,9]]:[[-9,-46,14],[-9,46,14],[-6,0,10]])cx.fx.p(8,add(p,qrot(r,[-250*z,a*z,b*z])),Z,.03,w*2.2*z,0,[.42,.70,1],.7)}}
function fleet(cx){const{f,time}=cx;if(f.s>S_.lock&&f.s<S_.view-300||f.s>S_.shaft&&f.s<S_.out+900)return;for(const[k,[s,l,v,y,m,z]]of FLEET.entries()){if(s<f.s-300||s>f.s+1900)continue;put('shp'+m,P(s,l,v+3*Math.sin(time*.13+k*2)),qmul(cq(s),qaxis([0,1,0],y)),z,[1,.2+k*.1,1,0])}}
// 奥の階層が見える所。展望側の左
const alv=(b,e)=>!!b&&b.tag==='m'&&!b.pn&&!b.door&&b.f==='A'&&e<0&&b.i%13>3;
// 六角の廊下のひと区切り(近く)
function hex(b,p,q,g,tn,A,lite,ds,time){const v=g==='m'?1:0,k=n=>v?(b.i*7+n*3+(b.h*3|0))%2:0;put('fl_'+g,p,q,1,tn);put('ce_'+g,p,q,1,tn);if(!lite&&(A==='-'||b.i%2===0))put('rb_'+g,P(b.s-8,0,0),q,1,tn);
 for(const e of[1,-1]){const m=e>0?1:Mz,pn=b.pn&&b.pn.sd===e,al=alv(b,e);
  if(al){put(`lo_${g}${k(e)}`,p,q,m,tn);put('al',p,q,m,[1,b.h,0,0]);for(const d of[-1,1])if(!alv(BAYS[b.i+d],e))put('alE',P(b.s+d*7.6,0,0),q,m,tn);continue}
  put(`lo_${g}${k(e)}`,p,q,m,tn);if(A==='A'&&e>0&&!pn&&!lite){put('gw',p,q,1,tn);continue}
  if(!pn){const kw=v?(b.i+(e>0?1:0))%3:0,nm=A==='A'&&e>0?'ww_'+g:`wa_${g}${kw}`;put(nm,p,q,m,tn);if(nm[0]==='w'&&nm[1]==='a'){if(ds<150)put(`${e>0?'tr':'tl'}_${g}${kw}`,p,q,1,tn);if(kw===2&&!lite&&ds<150)put('fan',P(b.s,e*53.2,1.2),qmul(q,qaxis([0,0,1],time*(2.2+b.h*2)*(b.i%2?1:-1))),1.05,tn,'fn'+b.i+e)}}
  put(`up_${g}${v?k(e+3):0}`,p,q,m,tn)}
 }
// 割れる窓の壁・縞の枠・割れた後の残り
function panes(cx){const{f,time}=cx;for(const q of f.g_.pane){const ds=q.s-f.s;if(ds<-60||ds>1200)continue;if(q.k==='win'&&at(C.main,q.s).t===T.hex&&q.s<S_.hangar)put('wp',P(q.s,0,0),cq(q.s),q.sd>0?1:Mz,[1,.4,0,0]);
  const pl_=q.k==='plate',W=q.s<1520?46:pl_||q.s>S_.lock?wallAt({C},q.s,q.v):54,c=P(q.s,q.sd*(W+(pl_?-.6:.4)),q.v),qq=cq(q.s),e=q.e,z=[q.L/15,q.H/9,q.sd*(q.far?1.6:1)];if(q.open){put('stub',c,qq,z,[1,.5,0,0]);if(pl_){put('hol',c,qq,z,[1,.5,0,0]);if(q.s>S_.lock)put('plw',c,qq,z,[1,.5,0,0])}}else{if(pl_){put('plt',c,qq,z,[1,.5,0,0]);if(q.s>S_.lock)put('plw',c,qq,z,[1,.5,0,0])}const cr=e?.crk?sat(e.crk/12):0,pl=.5+.5*Math.sin(time*4.2);put('pane',c,qq,z,[1,.5,.10+.28*pl*sat(1-ds/700)+cr*1.2+(e?.flash||0),0])}}}
// 隔壁。開いている間は壁の中、動き出すと板がせり出す
function door(cx,D,ds){const{f,time}=cx,q=cq(D.s),a=at(C.main,D.s),w=a.w,c=a.c,g=gapOf(D),mv=D.t!==undefined&&!(D.shut<=0),lit=mv?1:0,hexy=a.t===T.hex&&w>50,p=P(D.s,0,0);if(hexy||a.t===T.burst)put('dfr',p,q,hexy?1:[1,1.035,1.04],[1,.2,0,0]);else{const F={[T.tube]:'dfT',[T.shaft]:'dfS',[T.ring]:'dfR'}[a.t];if(F)put(F+(D.ty==='lr'?0:1),p,q,1,[1,.2,.4,0])}
 const t=[1,.4,lit,0];const[lo,hi]=doorBand(f,D),L=f.lim(D.s),lr=D.ty==='lr',b0=lr?-(L[0]+7):-(L[2]+7),b1=lr?L[1]+7:L[3]+7,W0=lr?-w:-c,W1=lr?w:c*1.15,k=smooth(.72,1,g),e0=lerp(lo,W0+1.2,k),e1=lerp(hi,W1-1.2,k);
 if(lr){put('lfR',P(D.s,e1,0),q,1,t,'dr'+D.s);put('lfR',P(D.s,e0,0),q,[1,1,-1],t,'dl'+D.s)}else{put('lfU',P(D.s,0,e1),q,[1,1,1],t,'dr'+D.s);put('lfU',P(D.s,0,e0),q,[1,-1,1],t,'dl'+D.s)}
 if(hexy)for(const e of[-1,1])for(const v of[-6,8])put('dlamp',P(D.s-4.4,e*(w-6),v),q,1,[1,.4,mv&&Math.sin(time*13+e)>-.2?1.6:.05,0])}
// 炉心の間: 炉の橙が主役。床の溝から赤い照り返し、壁は冷たい白と暖かい灯を交互に
function hallLamp(Ls,cx){const{f,time}=cx,h=at(C.main,HALL),X=f.X,k=(1+.9*(X?.charge||0)+1.0*(1-(X?.fl??1))+0)*(X?.act==='die'?lerp(.9,.16,smooth(.05,.7,X.t))+3.6*smooth(2.9,4.2,X.t)**2:1)*(1+.05*Math.sin(time*9)),L=(a,r,y,R,c)=>Ls.push({p:[h.x+Math.cos(a)*r,h.y+y,h.z+Math.sin(a)*r],r:R,c});if(f.g_.esc)L(0,0,4,330,[26000,9800,3000]);else{L(0,0,4,300,mul([15000,6200,2000],k));for(let i=0;i<3;i++)L(time*.3+i*2.094,30,i%2?26:-22,120,mul([5200,2000,560],k))}
 // 炉が主役。床の溝の照り返しは2か所、壁の作業灯は3か所だけ点ける
 for(const a of[1.2,4.1])L(a,215,-104,170,[7000,2200,520]);for(const[a,y,c]of[[.6,92,[7600,10200,13600]],[2.0,8,[9800,7200,4300]],[3.1,92,[7600,10200,13600]],[4.2,8,[9800,7200,4300]],[5.3,92,[7600,10200,13600]]])L(a,296,y,190,c);
 // 自機の斜め後ろの上から低く当てる冷たい光。輪の厚みと縁を見せる(自機といっしょに回る)
 const th=f.mode==='ring'?f.th:2;L(th+.75,185,96,230,[9500,12400,16800]);L(th-.95,190,-40,200,[5200,4100,2700]);L(th+2.6,120,150,190,[4200,5600,7600]);
 // 炉のボスがいる間だけ: 外の輪の左右の斜め後ろから、冷たい光を縁へ当てる。橙の炉と色を分け、輪の数と重なりを背景から起こす
 if(X){const k=X.act==='die'?1.5:1;L(th+1.85,158,58,125,mul([15000,20500,29000],k));L(th-1.75,158,46,125,mul([13000,18000,26000],k));L(th-.35,175,104,120,mul([5200,7000,9800],k))}}
// 後半の灯り。区間ごとに向きと色を変える
function aftLamp(Ls,u,n,a){const L=(l,v,r,c)=>Ls.push({p:P(u,l,v),r,c}),e=n%4<2?1:-1,o=n%2;
 if(u>S_.out){const z=zE(u),fl=.72+.28*Math.sin(cxT*(7+n%5)+n*2.1)*Math.sin(cxT*3.1+n);if(z>1)return 1;if(o)L(e*50,-18+n%3*14,78,[4600*fl,1650*fl,380*fl]);else if(z<.8){L(-e*38,28,62,mul(COLD,1100));if(z<.6)L(e*52,20,56,[2600*fl,900*fl,200*fl])}return 1}
 if(u<S_.lock||u>S_.hall)return 0;if(u<S_.belt){L(0,20,80,mul([1,.86,.70],o?1700:2300));if(o)for(const e of[-1,1])L(e*33,-18,44,mul(AMB,1300));return 1}
 if(u<REV[0]){if(o)for(const e of[-1,1])L(e*47,24,46,mul(AMB,2300));else{for(const e of[-1,1])L(e*47,-8,44,mul(AMB,1900));L(0,40,76,mul(COLD,620))}return 1}
 if(u<REV[1]){if(o)for(const e of[-1,1])L(e*62,38,92,mul(WARM,3600));else{L(e*66,-22,84,[900,1350,2100]);L(0,38,70,mul(COLD,560))}return 1}
 if(u<S_.view){const b=BARB.some(b=>Math.abs(b-u)<40);if(b){L(0,84,120,mul(COLD,9000));Ls.at(-1).k=1;L(e*30,34,64,mul(COLD,1700));Ls.at(-1).k=1}else if(o)L(0,30,80,mul(COLD,700));else for(const e of[-1,1])L(e*44,-2,50,mul(AMB,1100));return 1}
 if(u<S_.shaft){L(0,o?22:-20,54,o?mul(COLD,420):mul(WARM,520));return 1}
 if(u<FIN){if(o){for(const e of[-1,1])L(e*37,48,80,[1900,2600,3500]);L(e*34,-6,52,mul(AMB,1500))}else{for(const e of[-1,1])L(e*36,-26,66,[900,1250,1750]);L(0,-54,70,mul(AMB,3000))}return 1}
 if(u<PLT){if(o){L(-30,FANY,86,[900,1450,2300]);L(24,62,80,mul(WARM,1500))}else{L(28,-26,64,mul(AMB,1300));L(0,88,70,mul(COLD,900))}return 1}
 if(u<S_.pre){for(const e of[-1,1])L(e*37,o?30:-24,68,[2300,2150,1650]);if(o)L(0,84,70,[1100,1150,1100]);return 1}
 const z=sat((u-S_.pre)/(S_.hall-S_.pre)),hk=.65+1.15*z*z;L(0,-44,96,[4600*hk,1750*hk,480*hk]);if(o)L(0,54,74,mul([520,720,1050],1.5-1.1*z));else for(const e of[-1,1])L(e*70,30,60,[2400*hk,900*hk,260*hk]);return 1}
// ---- 炉心の間 ----
function hallRoom(cx){const{f,time}=cx,h=at(C.main,HALL),c=[h.x,h.y,h.z],a0=Math.atan2(-h.hz,-h.hx),st=TAU/WALL,ring=f.mode==='ring'||!!f.X;
 for(let k=0;k<WALL;k++){const q=qaxis([0,1,0],-(a0+(k+.5)*st)),t=[1,hash(k+.3),k%3?.1:.8,0];put('b_flr',c,q,1,t);if(k===0||k===WALL-1||k===WALL/2||k===WALL/2-1)continue;put('b_wall'+k%2,c,q,1,t)}
 for(const e of[0,Math.PI])put('b_port',c,qaxis([0,1,0],-(a0+e)),1,[1,.4,.6,0]);
 for(let k=0;k<PYL;k++){const a=a0+(k+.5)/PYL*TAU,p=add(c,[Math.cos(a)*188,0,Math.sin(a)*188]),q=qaxis([0,1,0],-a),t=[1,hash(k*3),.7,0];if(ring||Math.abs(Math.sin(a-a0))>.35){put('b_pyl0',p,q,1,t);put('b_pyl1',p,q,1,t)}}
 if(!f.X)reactorDraw(cx,null,!!f.g_.esc)}
const TAU=6.28318531;let blown=0;
function reactorDraw(cx,X,gone){const{f,time}=cx,h=at(C.main,HALL),a=X?X.p:[h.x,h.y+4,h.z],dead=X?.act==='die'||!!gone,u=X?.act==='die'?X.t:gone?3.4:0,die=dead?sat(u/3.4):0,ch=X?.charge||0,fl=X?.fl??1,op=1-fl,ra=X?.ra||[0,1,2].map(i=>time*[.3,-.2,.12][i]),heat=.28+.55*ch+op*.35+die*1.6,hit=1+(X?.core?.flash||0)*.6,Y=y=>[a[0],a[1]+y,a[2]],Ry=w=>qaxis([0,1,0],w),jit=gone?0:dead?u*.35:ch*.12,cut=gone?44:0;
 let ey=a;if(cx.R.big?.has('ship_core'))ey=coreBig(cx,X,gone,a,put);else{
 // 柱と、逆向きに回る輪
 const sh=[S()*jit,S()*jit,S()*jit];put('b_col',add(a,add(sh,[0,cut,0])),Ry(0),[1,1.034,1],[1,.4,heat,0]);put('b_col',add(a,add(sh,[0,-cut,0])),Ry(.26),[1,-1.41,1],[1,.6,heat,0]);
 for(const[k,[y,w,z]]of[[-31,.9,1],[31,-.9,1],[-54,-.42,.92],[62,.5,1.05],[104,-.3,1.15]].entries())put('b_spin',Y(y-(dead?u*u*(3+k)*(y>0?1:-.4):0)),Ry(time*w*(1+ch*2.4+op)+k),[z,y>0?-z:z,z],[1,.3+k*.1,.2+heat*.4,0],'bsp'+k);
 if(!gone){const br=1+.012*Math.sin(time*5.2)+.05*ch+die*die*1.5;put('b_core',a,qmul(Ry(time*.21),qaxis([1,0,.3],.3+time*.05)),br,[hit,.5,.36+.8*ch+.5*op+die*2.2,0],'bc');
  // 爪: 息をするように開閉し、弁が開くと大きく開く
  for(let k=0;k<16;k++){const up=k<8?1:-1,an=k%8/8*TAU+(up>0?0:TAU/16)+time*.16*up+ch*ch*3.2*up,o=.05+.05*Math.sin(time*1.9+k*.8)-.05*ch+op*(.95+.12*Math.sin(time*7+k*2))+die*.9,d=[Math.cos(an),0,Math.sin(an)],fly=dead&&u>.5+k*.13?u-.5-k*.13:0,q=qmul(Ry(-an),qaxis([0,0,1],(o+fly*1.7)*up));put('b_claw',add(add(a,[0,up*20,0]),add(mul(d,10+fly*fly*46+fly*14),[0,up*fly*20-fly*fly*24,0])),q,[1,up,1],[hit,hash(k),heat,0],'bcl'+k)}
  // 目: いつも自機を追い、撃つ前にせり出して灼ける
  if(X&&!dead){const th=f.th,d=[Math.cos(th),0,Math.sin(th)],e=Math.max(ch,X.m==='beam'?1:0);put('b_eye',add(a,mul(d,21+13*smooth(0,.8,e)-op*4)),qmul(Ry(-th),qaxis([1,0,0],time*(.4+e*7))),1+.10*e,[1,.5,.2+e*1.2,0],'bey')}}
 // 防壁: 弁が開くと、内から順に上下へ割れる
 for(let i=0;i<3;i++){const k=smooth(i*.14,.62+i*.14,op),g=k*(RH[i]*1.5+6),fall=dead?Math.max(0,u-.3-i*.45):0,R=RING[i],fr=X?.rf?.[i]||0;for(const e of[1,-1]){put('b_rail'+i,Y(e*(RH[i]+3.4+g)-fall*fall*20*(e>0?1:.5)),qmul(Ry(-ra[i]*.5),qaxis([1,0,.4],fall*.10*e)),[1,e,1],[1,.4,.2,0],'brl'+i+e);for(let j=0;j<R.n;j++){const an=ra[i]+(j+.5)/R.n*TAU,o=[Math.cos(an),0,Math.sin(an)];put('b_ring'+i,add(Y(e*(g+.5)-fall*fall*24*(.7+.5*hash(i*5+j+e))),mul(o,fall*fall*9+fr*1.2)),qmul(Ry(-an),qaxis([0,0,1],-fall*(.25+.3*hash(j+i*3))*e)),[1,e,1],[1+fr*1.6,hash(i*3+j),heat*.8+fr*.8,0],'br'+i+j+e)}}}
 }
 if(X)for(const[k,v]of X.vent.entries()){const inn=norm([a[0]-v.p[0],0,a[2]-v.p[2]]),p=mad(v.p,inn,13),q=qlook(mul(inn,-1),0),o=X.exv===v&&X.ex>0;put('b_vent',p,q,1,[1,.4,v.used?0:v.on?.45+.2*Math.sin(time*6):.05,0]);if(o)put('b_vhol',p,q,1,[1,.4,0,0]);else put('b_vlid',p,qmul(q,qaxis([0,0,1],v.used?.6:0)),1,[1,.3,.2,0],'bvl'+k)}
 // 前後の口の奥に、入ってきた通路と、閉じた脱出路を残す(口から宇宙が見えると、艦の中に見えない)
 if(X)for(let k=0;k<12;k++){const w=.35+.5*Math.max(0,Math.sin(time*2.4+k*.6));let v=S_.hall-16-k*32,p=P(v,0,0),q=cq(v);for(const e of[-1,1]){put('raf',p,q,[1,1,e],[1,hash(k),0,0]);if(k===4)put('rg',p,q,[1,1,e],[1,.4,.3,0])}put('rp',p,q,1,[1,.4,w,0]);for(let j=0;j<2;j++){v=S_.out+8+k*32+j*16;p=P(v,0,0);q=cq(v);for(const e of[-1,1])put('xaf',p,q,[1,1,e],[1,hash(k*2.3+j+e),.6,0])}}
 if(X)X.rf=X.rf?.map(v=>v>.1?v*.8:0);if(X&&cx.dt>0&&!dead){// 熱の粒が柱を昇る。撃つ前は目へ吸い込まれる
  const fx=cx.fx;if(R_()<cx.dt*40){const w=R_()*TAU,r=46+R_()*50;fx.p(0,add(a,[Math.cos(w)*r,-70+R_()*30,Math.sin(w)*r]),[S()*4,26+R_()*30,S()*4],1.6+R_(),.14,0,[1,.52,.18],7)}if(ch>.05)for(let n=0;n<3;n++){const d=[Math.cos(f.th),0,Math.sin(f.th)],e=ey===a?add(a,mul(d,34)):ey,p=add(e,mul(norm(sph()),30+R_()*46)),v=sub(e,p);fx.p(22,p,mul(v,2.6),.36,.22+R_()*.2,0,[1,.66,.34],3.2*ch)}}}
// ---- 光源(全部で64まで)。灯具の溜まりを明暗交互に置く ----
function lights(Ls,cx){glow(Ls,cx.f);lamps(Ls,cx);rims(Ls,cx.f);const D=cx.f.g_.dec.find(d=>d.t<1.6);if(D){const t=D.t,k=t<.10?1.5:t<1.0?(Math.sin(t*61)*Math.sin(t*37)>.1?.35:.85):lerp(.85,1,(t-1)/.6);for(const l of Ls)if(l.lp)l.c=mul(l.c,k)}}
// 光の持ち主を絞る: 150mごとに片側だけ光だまりを残し、ほかの灯具は点いている気配だけにする。見通せるのは2〜4か所
const POOL=150;function pools(Ls,f,n0){for(let i=n0;i<Ls.length;i++){const o=Ls[i];if(o.k)continue;const q=f.inv_(o.p),s=f.s+q[0],n=Math.floor(s/POOL),e=n%2?1:-1,a=1-smooth(20,60,Math.abs(s-(n+.5)*POOL)),b=Math.abs(q[1])<14?.6:q[1]*e>0?1:.10;const z=smooth(S_.pre+300,S_.hall-200,s)*(s<S_.hall?1:0);o.c=mul(o.c,Math.max(lerp(.11,1.9,a*b),.75*z))}}
// 自機の背の上と、敵が並ぶあたりの上から、冷たい縁の光を1つずつ。暗い壁に沈ませない
function rims(Ls,f){if(Ls.length>61)return;Ls.push({p:add(mad(f.p,f.f,-9),[0,12,0]),r:32,c:[800,1000,1300]});if(f.mode==='rail'&&f.s>1100&&f.s<S_.out)Ls.push({p:P(f.s+150,0,Math.min(34,at(C.main,f.s+150).c-6)),r:115,c:[2100,2500,3100]});
 // 近い敵から5つまで、斜め上(天井の敵は斜め下)の手前から当てて輪郭を出す。固まっている群れは1つにまとめる
 const N=[];for(const e of f.E.filter(e=>e.rc&&e.hp>0&&!e.gone&&e.rc[0]>24&&e.rc[0]<210&&LITK.has(e.k)&&(e.k!=='weld'||e.out)).sort((a,b)=>a.rc[0]-b.rc[0])){if(N.length>4||Ls.length>62)break;if(N.some(q=>dist(q,e.p)<24))continue;N.push(e.p);const big=e.k==='ram';Ls.push({p:add(mad(e.p,f.f,big?-20:-9),[e.rc[1]>0?-6:6,e.rc[2]>17?-9:big?13:9,0]),r:big?52:36,c:big?[3200,3500,4000]:[1250,1400,1650]})}}
const LITK=new Set(['crab','ram','weld','drone','guard','int']);
function lamps(Ls,cx){const{f}=cx;const n0=Ls.length;lamps_(Ls,cx);for(let i=n0;i<Ls.length;i++)Ls[i].lp=1}
function lamps_(Ls,cx){const{f}=cx;if(f.mode==='ring'||f.X||f.s>S_.hall-420&&f.s<S_.out-60)hallLamp(Ls,cx);if(f.mode==='ring'||f.X)return;const n1=Ls.length;
 const s0=Math.max(0,f.s-40);for(let k=0;k<17&&Ls.length<46;k++){const u=Math.ceil(s0/32)*32+k*32,a=at(C.main,u);if(u>S_.end)break;const n=u/32|0,A=face(u);
  if(a.t===T.hex){const hi=a.c*1.15-5,dim=A==='B'?.40:A==='A'?.55:.8;if(A==='B'){if(n%2){const e=n%4<2?1:-1;Ls.push({p:P(u,e*6,-92),r:130,c:mul(AMB,3900),k:1});Ls.push({p:P(u,-e*44,-24),r:62,c:mul(AMB,1150)})}else{Ls.push({p:P(u,0,36),r:74,c:mul(COLD,560)});Ls.push({p:P(u,(n%4?1:-1)*31,-24),r:62,c:mul(WARM,820)})}continue}
   if(A==='C'){if(n%2)for(const e of[-1,1]){if(!neck(u,e)){Ls.push({p:P(u,e*76,-26),r:e>0?88:74,c:e>0?[430,640,1000]:mul(WARM,1250)});if(e>0)Ls.push({p:P(u,72,n%4<2?-46:14),r:42,c:mul(AMB,1050)})}}else{Ls.push({p:P(u,(n%4?1:-1)*46,-72),r:84,c:mul(AMB,1500)});Ls.push({p:P(u,(n%4?-1:1)*92,40),r:70,c:mul(COLD,900)})}continue}
   if(n%2===0)Ls.push({p:P(u,0,hi),r:92,c:mul(COLD,1250*dim)});else{if(A==='A')Ls.push({p:P(u,58,-26),r:86,c:[290,430,640]});for(const e of A==='A'?[-1]:[-1,1])Ls.push({p:P(u,e*(a.w-9),-7),r:58,c:mul(WARM,520)})}}
  else if(a.t===T.hangar&&u>HB_-20){if(u<HC_){if(n%2===0){Ls.push({p:P(u,-52,34),r:120,c:[9800,5600,2300]});Ls.push({p:P(u,-62,-34),r:76,c:[3000,1700,700]})}else{Ls.push({p:P(u,-58,6),r:90,c:[2300,2500,2700]});if(k<9)Ls.push({p:P(u,40,44),r:110,c:[700,1000,1500]})}}
   else if(n%2===0){for(const e of[-1,1])Ls.push({p:P(u+11,e*50,-19),r:74,c:e*(n%4-1)>0?mul(WARM,2100):mul(COLD,1900)})}else Ls.push({p:P(u,0,46),r:140,c:[1300,2000,3000]})}
  else if(a.t===T.hangar){if(n%2===0){if(k<14)for(const l of n%4?[-38,38]:[0])Ls.push({p:P(u,l,40),r:130,c:mul(COLD,l?2000:2600)})}else for(const e of[-1,1]){const v=(n>>1)%2?-26:-1;Ls.push({p:P(u,e*(v<-9?52:66),v),r:70,c:mul(AMB,1500)})}}
  else if(aftLamp(Ls,u,n,a))continue;else if(a.t===T.trench){if(n%2===0)Ls.push({p:P(u,0,-26),r:62,c:mul(COLD,700)});else for(const e of[-1,1])Ls.push({p:P(u,e*66,-12),r:52,c:mul(WARM,900)})}else{const r=95;if(n%2===0)Ls.push({p:P(u,0,a.t===T.shaft?60:a.w*.55),r,c:mul(COLD,1200)});else Ls.push({p:P(u,(n%4<2?1:-1)*a.w*.6,0),r:80,c:mul(WARM,900)})}}
 for(let k=0,i0=Math.floor(f.s/BAY);k<26&&Ls.length<58;k++){const b=BAYS[i0+k];if(!b||b.t!==T.hex||b.pn||b.door)continue;for(const e of[-1,1])if(b.i%2&&k<18&&alv(b,e)){const u=b.i%4>1;Ls.push({p:P(b.s,e*72,u?3:14.5),r:58,c:mul(u?AMB:WARM,1150)})}}
 pools(Ls,f,n1);if(f.s>S_.pre-500&&f.s<S_.hall)Ls.push({p:P(S_.hall-24,0,2),r:420,c:[60000,21000,5400],k:1});
 // 閉まりかけの隔壁の赤い回転灯・割れる窓の手前の弱い灯り
 for(const D of f.g_.door){const ds=D.s-f.s;if(D.t!==undefined&&!(D.shut<=0)&&ds>-20&&ds<620){const b=.55+.45*Math.sin(cx.time*13);for(const e of[-1,1])Ls.push({p:P(D.s-13,e*30,6),r:82,c:mul(MARK,1700*b)})}}
 for(const q of f.g_.pane){const ds=q.s-f.s;if(!q.open&&ds>0&&ds<420&&!q.far)Ls.push({p:P(q.s,q.sd*33,2),r:46,c:[430,300,60]});if(q.far&&ds>-40&&ds<520)Ls.push({p:P(q.s-6,q.sd*104,q.v+10),r:70,c:[1500,1050,260]})}}
// ---- 艦の気配: 蒸気・火花・空気の塵 ----
let stm=0;
function life(cx){const{f,fx,dt,time}=cx;if(dt<=0||f.mode==='ring')return;if(f.g_.dec.some(d=>d.t<2.6))return; // 減圧中は止める。逆向きに漂う物があると、穴への流れが読めない
 if(R_()<dt*26){const s=f.s+40+R_()*260,a=at(C.main,s);fx.p(6,P(s,S()*a.w*.7,S()*22),[S()*1.5,S()*1.5,S()*1.5],2.5,.10+R_()*.12,0,[.9,.86,.8],.5)}
 // 気密室: 天井の弁から白い蒸気が落ちる  搬送路: 帯の継ぎ目の火花  庭園: 霧と花粉  炉前: 熱の粒が炉へ流れる
 for(let k=0;k<4;k++){const s=Math.ceil(f.s/64)*64+k*64+14,h=hash(s*.7),e=h<.5?-1:1;if(s>S_.lock&&s<S_.belt){if(R_()<dt*70){const p=P(s,e*24,25);fx.p(7,p,[S()*3,-34-R_()*16,S()*3],.7+R_()*.4,.8,9,[.50,.72,1.10],.17)}}
  else if(s>S_.belt&&s<S_.view){const B=BELT.find(b=>s>b.a-20&&s<b.b+20);if(B&&Math.sin(time*2.3+h*20)>.72&&R_()<dt*55)for(let j=0;j<3;j++)fx.p(0,P(s,B.l,B.v-3),add([S()*22,-6-R_()*18,S()*22],Z),.35+R_()*.4,.07,0,[1,.72,.36],14)}
  else if(s>PLT&&s<S_.pre){if(R_()<dt*16)fx.p(7,P(s,e*(30+R_()*10),-34+R_()*60),[S()*2,3+R_()*3,S()*2],2.4,4,3,[.62,.72,.66],.045);if(R_()<dt*40)fx.p(6,P(s,S()*36,S()*34),[S()*3,1+S()*2,S()*3],2.6,.12+R_()*.10,0,[1,.94,.62],1.6)}
  else if(s>S_.pre&&s<S_.hall&&R_()<dt*70){const a=R_()*6.283,p=P(s-30,Math.cos(a)*52,4+Math.sin(a)*34),q=P(s+90,Math.cos(a+.4)*40,4+Math.sin(a+.4)*26);fx.p(22,p,mul(sub(q,p),1.5+R_()),.8,.16+R_()*.14,0,[1,.56,.22],2.2)}}
 // 脱出路: 壁の裂け目から火が噴き、奥で爆発が続き、後ろから火の粉が追い越す
 if(f.s>S_.out-60&&f.s<S_.hole+120){for(let k=0;k<7;k++){const s=Math.ceil(f.s/52)*52+k*52,z=zE(s),h=hash(s*1.3),e=hash(s+5)<.5?-1:1;if(z<0||z>.92||h<.30)continue;const v=-24+h*46;if(R_()<dt*30){const p=P(s+S()*5,e*53,v+S()*3);fx.p(1,p,add(mul(sub(P(s,0,v),p),.30),[S()*4,10+R_()*10,S()*4]),.55+R_()*.45,2.6+R_()*2.6,5,[.12,.11,.10],1.3)}if(R_()<dt*9)fx.p(5,P(s,e*49,v+7),[S()*5,13+R_()*8,S()*5],1.4+R_(),3.4,5,[.13,.12,.11],.7)}
  if((blown-=dt)<=0){blown=.34+R_()*.4;const s=f.s+190+R_()*330,z=zE(s);if(z>0&&z<.97)fx.X.boom(P(s,(R_()<.5?-1:1)*(50+R_()*26),S()*24),.7+R_()*.9,Z,{air:1,few:1,den:.8})}
  if(zE(f.s)<.8)for(let i=0;i<2;i++)if(R_()<dt*40){const s=f.s-26,p=P(s,S()*44,S()*24);fx.p(22,p,mul(f.f,(f.vs||160)+130+R_()*120),.9,.12+R_()*.16,0,[1,.52,.16],3)}}
 for(let k=0;k<3;k++){const s=Math.ceil(f.s/92)*92+k*92+20,A=face(s);if(A!=='B')continue;const e=hash(s)<.5?-1:1,on=Math.sin(time*.9+hash(s+1)*9)>-.1;if(on&&R_()<dt*60){const p=P(s,e*49,-9),d=sub(P(s,e*20,-4+hash(s)*14),p);fx.p(7,p,add(mul(norm(d),62+R_()*20),mul(sph(),5)),.55+R_()*.45,.7,11,[.62,.63,.64],.15)}}}
// ---- 減圧の見せ方 ----
function dec(cx){const{f,fx,dt}=cx,g=f.g_;if(dt<=0)return;for(const d of g.dec){const k=smooth(0,.12,d.t)*(1-smooth(2.0,3.1,d.t))*Math.min(1.2,d.k+.2);if(k<=.02||f.s>d.s+140)continue;const h=P(d.s,d.sd*52,1),out=norm(sub(P(d.s,d.sd*90,1),h));
   // 割れた瞬間: 気圧が落ちて通路いっぱいに白い霧が湧き、すぐ穴へ流れる
   if(d.t<.42){let n=dt*(d.auto?110:170);while(n>R_()){n--;const a=P(d.s-60+R_()*230,d.sd*(R_()*46-8),S()*26),w=norm(sub(h,a));fx.p(7,a,mul(w,46+R_()*60),.28+R_()*.30,4+R_()*4,12,[.74,.79,.84],.075)}}
   // 冷えた空気の筋が穴へ集まる
   let n=k*dt*420;while(n>R_()){n--;const a=P(d.s-150+R_()*330,-d.sd*(R_()*44-30),S()*26),w=sub(h,a),L=len(w),v=170+300*R_();fx.p(22,a,mul(norm(add(mul(w,1/L),mul(sph(),.10))),v),Math.min(.7,L/v),.18+R_()*.24,0,[.84,.90,.96],1.9)}
   // 曲がりながら吸い込まれる長い流れ
   for(let i=0;i<16;i++){const a0=hash(i*3.1+d.s),b0=hash(i*7.7+d.s),c0=hash(i*1.9+d.s),u=((d.t*(1.1+.8*a0)+b0)%1),A=P(d.s-170+a0*330,-d.sd*(b0*46-26),(c0-.5)*50),M=lerp3(A,h,.55);M[1]+=(c0-.5)*26;const pt=x=>{const y=sat(x)**1.5,q=1-y;return[0,1,2].map(z=>q*q*A[z]+2*q*y*M[z]+y*y*h[z])},Q_=[];for(let z=0;z<=7;z++)Q_.push(pt(u-.24+z*.034));fx.strip(Q_,x=>.04+.20*Math.sin(3.14*x),[.80,.88,.96],x=>k*.55*Math.sin(3.14*x)*Math.sin(3.14*sat(u)),21,.3)}
   // 穴の外へ噴き出す霧
   n=k*dt*64*smooth(20,110,d.s-f.s);while(n>R_()){n--;const a=add(h,add(mul(sph(),11),mul(out,4+R_()*14)));fx.p(7,a,add(mul(out,130+R_()*120),mul(sph(),18)),.6+R_()*.5,2.6,24,[.86,.89,.92],.42)}
   n=k*dt*30;while(n>R_()){n--;const a=P(d.s-60+R_()*120,-d.sd*20+S()*24,-26+R_()*34),w=norm(sub(h,a));fx.p(23,a,mul(add(w,mul(sph(),.2)),80+R_()*110),1.2,.22+R_()*.34,0,[.5,.48,.45],1)}}
 // 吸われる敵弾は細い光の筋になって消える
 for(const b of g.sk){const v=norm(b.v),L=clamp(len(b.v)*.045,2,20);fx.strip([mad(b.p,v,-L),b.p],u=>.45*u,[1,.62,.86],u=>2.2*u,21,.25)}
 for(const c of junk){c.t+=dt;if(c.d){const w=sub(c.to,c.p),k=(110+520*c.t);c.v=add(mul(c.v,Math.exp(-1.6*dt)),mul(norm(w),k*dt));if(len(w)<20)c.d=0}c.p=mad(c.p,c.v,dt);put(c.m,c.p,qmul(qaxis(c.ax,c.t*c.w),c.q0),c.s,[1,c.r,0,0],c.id)}junk=junk.filter(c=>c.t<c.T)}
const lerp3=(a,b,t)=>[0,1,2].map(i=>lerp(a[i],b[i],t));let junk=[],jid=0;
const debris=(m,p,v,s,o={})=>junk.push({m,p,v,s,t:0,T:o.T||2.6,ax:norm(sph()),w:S()*9,q0:[0,0,0,1],r:R_(),id:'j'+(jid++),...o});
const lit=e=>1+(e.flash||0)*2.2,facing=(cx,e)=>qlook(norm(sub(cx.f.p,e.p)),(e.roll||0)*.4);
const eq=(cx,e)=>e.turn?qmul(qlook(norm(sub(e.d?.p||cx.f.p,e.p)),0),qaxis([.6,.5,.62],e.sp||0)):e.f&&len(e.f)>.1?qlook(e.f,e.roll||0):facing(cx,e);
const ZH={put,P,debris:(...a)=>debris(...a),cq:s=>qmul(cq(s),qaxis([0,1,0],Math.PI/2)),eq:(cx,e)=>eq(cx,e),lit:e=>lit(e),jet:(...a)=>jet(...a)};
const jet=(cx,p,v,w=1)=>cx.dt>0&&cx.fx.p(8,p,v,.03,1.5*w,0,[1,.58,.26],7);
// 霧の計算へ、いまいる通路の軸と曲がりを渡す
function air(cx){const f=cx.f,q=cx.R.F,s=clamp(f.s,1,S_.end-200),a=at(C.main,s),b=at(C.main,s+120),h0=Math.atan2(a.hz,a.hx);let k=Math.atan2(b.hz,b.hx)-h0;k-=Math.round(k/6.28318531)*6.28318531;const z=zE(s),vac=f.mode==='ring'?0:s<880?1-sat((s-690)/170):z<0?0:.35+.65*smooth(.25,.80,z),hall=f.mode!=='ring'&&s>S_.hall-90&&s<S_.out-40,ring=f.mode==='ring'||hall,nx_=at(C.main,s<S_.hall?Math.min(s+260,S_.hall-20):s+260);if(hall)f.AC_||=at(C.main,HALL);q.xMount=hall?f.AC_.x:ring?f.AC[0]:a.x;q.xHigh=hall?f.AC_.z:ring?f.AC[2]:a.z;q.xGorge=ring?0:h0;q.xBay=(ring?400:vac>.004?800+Math.round(100*vac):Math.round(Math.max(a.w,nx_.w,s>SC-60&&s<S_.hangar?122:0,s>SB-30&&s<SC?lerp(54,66,sat((s-SB+30)/150)):0,s>REV[0]-40&&s<REV[1]?104:0))+1)+clamp(k/120/.002+.5,.001,.999)}
export default{id:'ship',title:'艦内　隔壁と炉心',win:'炉を止め、艦を脱出した',sun:[.45,.42,.78],sune:15,sunc:[24,17.2,10.8],cs:[70,300,820],expo:cx=>{const f=cx?.f;if(!f)return .46;const s=f.s;return f.mode==='ring'?.62:s<1500?lerp(.72,.46,smooth(1000,1500,s)):s>S_.hole-160?lerp(.46,.66,smooth(-160,60,s-S_.hole)):.46},chg:.42,grade:()=>[1.4,.3,.5,1],big:{ship_crab:{max:16,tex:'ship2_foes',det:.2,col:0,sw:[70,190]},ship_pusher:{max:6,tex:'ship2_foes',det:.2,col:0,sw:[90,240]},ship_welder:{max:6,tex:'ship_foes',det:.2,col:0,sw:[90,240]},ship_core:{det:.25,col:0,sw:[330,1500]}},indoor:()=>true,canyon:()=>false,grav:16,dust:[.40,.38,.36],shader,
 why:{縁:'割れた穴の近くは、強く引かれる。反対の壁へ寄る',隔壁:'赤い縁の隔壁は、黄色い窓を割ると閉まり始める。早めにすき間へ',隔壁機:'扉が開いた間に、間の光る継ぎ目を割ると真ん中を抜けられる。間に合わなければ横へ避ける',押し:'盾の壁は、縞の窓を割ると外へ吸い出せる'},
 marks:(f,win)=>[{n:'格納庫',s:S_.hangar,done:f.s>S_.lock||win,on:f.s>S_.hangar&&f.s<S_.lock},{n:'炉心',s:HALL,done:!!f.g_?.esc||win,on:!!f.X},{n:'脱出',s:S_.end,done:win,on:!!f.g_?.esc}],
 init(cx){C=cx.C;BAYS=bays();junk=[];clear()},
 meshes:()=>({...parts(),...halls(),...foes(),...dock(),...aft(),...hull(),...reactor(),...escort(),...zako()}),
 units:{
  drone(e,cx){const q=eq(cx,e);put('e_drone',e.p,q,1.25,[lit(e),(e.id*.37)%1,.35,0],e.id);if(!e.turn)jet(cx,add(e.p,qrot(q,[0,0,4.4])),qrot(q,[0,0,22]),1.1)},
  guard(e,cx){const q=eq(cx,e),t=[lit(e),(e.id*.37)%1,.4,0];put('e_guard',e.p,q,1.22,t,e.id);const k=e.shf?1:0;e.shf=0;put('e_shield',add(e.p,qrot(q,[0,0,-1.6-(e.turn?6*(e.u||0):0)])),q,1.22,[1+k*1.4,.5,k,0],e.id+.5);if(!e.turn)for(const x of[-2.7,2.7])jet(cx,add(e.p,qrot(q,[x,-8.6,4])),[0,-24,0],1.4)},
  int(e,cx){const q=eq(cx,e);put('e_int',e.p,q,1.12,[lit(e),(e.id*.37)%1,.6,0],e.id);if(!e.turn)for(const x of[-2.35,2.35])jet(cx,add(e.p,qrot(q,[x,0,6.6])),qrot(q,[0,0,34]),1.6)},
  park(e,cx){const f=cx.f,o=e.o,q=e.up?eq(cx,e):qmul(cq(o.s),qaxis([0,1,0],o.sd>0?Math.PI*.5+Math.PI*.5:0));put('e_int',e.p,e.up?q:qlook(norm(sub(P(o.s-6,o.l-o.sd*30,o.v),P(o.s,o.l,o.v))),0),1.3,[lit(e),(e.id*.37)%1,e.up?.7:.08,0],e.id);if(e.up)jet(cx,add(e.p,qrot(q,[0,0,7])),Z,2)},
  turret(e,cx){const o=e.o,q=qlook(norm(sub(cx.f.p,e.p)),0),up=norm(sub(P(o.s,0,0),e.p)),b=qlook(norm(cross(up,[up[1],up[2],up[0]])),0,up);put('e_tbase',e.p,b,1.1,[lit(e),.4,0,0],e.id+.5);put('e_tgun',e.p,q,1.1,[lit(e),(e.id*.37)%1,.4,0],e.id)},
  ammo(e,cx){put('e_ammo',e.p,qlook(at_(e.s),0),1.15,[lit(e),(e.id*.37)%1,.05,0],e.id)},
  fuel(e,cx){const o=e.o;put('e_fuel',e.p,cq(o.s),1.25,[lit(e),(e.id*.37)%1,.05,0],e.id)},
  can(e,cx){if(e.gone||e.a===undefined)return;put('e_can',e.p,qaxis([0,1,0],-e.a),1.35,[lit(e),(e.id*.37)%1,.3,0],e.id)},
  ...zunits(ZH),
  pane(){},core(e,cx){},vent(e,cx){}},
 boss(X,cx){C=cx.C;reactorDraw(cx,X)},
 lights,sound,hint,hud,hudEv,
 draw(cx){const{f,R,fx}=cx;if(!f.g_)return;breath(cx.au,f,cx.dt,f.g_.title);C=cx.C;BAYS||=bays();air(cx);if(f.X||f.mode==='ring'||f.s>S_.hall-1300&&f.s<S_.out-60)hallRoom(cx);
  if(f.mode!=='ring'){road(cx);dockOnce(cx);aftRoad(cx);hullRoad(cx);fleet(cx);goal(cx);fittings(cx,ZH);panes(cx);life(cx);dec(cx)}
  for(const[m,A]of Q)if(R.m[m])R.batch(m,()=>{for(const a of A)R.inst(...a)});Q=new Map();pv=nx;nx=new Map()},
 ev(e,cx){const{f,fx,gd,cam}=cx,sh=v=>cam.sh=Math.max(cam.sh||0,gd.sc?.shake?gd.sc.shake(v):v),vf=mul(f.f,(f.vs||0)*.8);evs(e,{fx,sh,debris,sph,P,f});switch(e.t){
  case'dec':{const h=P(e.q.s,e.q.sd*52,1),o=norm(sub(P(e.q.s,e.q.sd*90,1),h));fx.p(8,h,Z,.07,30,.4,[1,.94,.86],12);fx.shock(h,120,.32,1.1);fx.sparks(h,18,mul(o,-1),70,[1,.86,.62],40);fx.light(h,[5200,5600,6200],130,.22);
   for(let i=0;i<70;i++){const p=add(h,add(mul(sph(),6),[0,S()*8,0]));debris('shard',p,add(mul(o,60+R_()*150),mul(sph(),50)),.5+R_()*1.5,{T:1.8+R_()})}
   for(let i=0;i<22;i++){const s=e.q.s-90+R_()*190;debris('crate',P(s,-e.q.sd*(R_()*34-6),-30+R_()*4),mul(sph(),6),.8+R_()*1.1,{d:1,to:h,T:2.6,w:S()*7})}sh(e.auto?.8:1.3);break}
  case'stray':fx.X.boom(P(1296,47,1),1.3,Z,{air:1,den:.4});break;
  case'grab':fx.p(8,e.p,Z,.05,4,.3,[.9,.95,1],4);break;
  case'dshut':fx.shock(e.p,90,.3,.9);for(let i=0;i<24;i++)fx.p(0,add(e.p,[S()*4,S()*22,S()*4]),mul(sph(),60),.4+R_()*.4,.10,0,[1,.72,.42],16);sh(1.1);break;
  case'dmove':sh(.35);break;case'push':sh(.4);break;
  case'vent':fx.shock(e.p,160,.4,1.2);sh(1.4);break;case'vshut':sh(.8);fx.shock(e.p,90,.3,.8);break;
  case'cfan':{const d=[Math.cos(f.th),0,Math.sin(f.th)],q=mad(e.p,d,36);fx.p(8,q,Z,.10,13,.4,[1,.66,.34],9);fx.sparks(q,10,mul(d,40),44,[1,.70,.36],22);break}
  case'cwave':for(let i=0;i<46;i++){const a=i/46*TAU;fx.p(22,add(e.p,[Math.cos(a)*30,e.up*(20+R_()*8),Math.sin(a)*30]),[Math.cos(a)*70,e.up*26,Math.sin(a)*70],.7+R_()*.3,.5,0,[1,.50,.16],4)}fx.shock(add(e.p,[0,e.up*22,0]),130,.7,.9);sh(.5);break;
  case'slip':fx.shock(e.p,190,.5,1.0);sh(1);break;case'cans':break;
  case'jam':fx.sparks(e.p,26,Z,80,[1,.74,.40],30);sh(.7);break;
  case'escape':{const h=e.p;fx.X.boom(h,2,Z,{air:1});for(let i=0;i<14;i++)fx.X.at(i*.09,()=>fx.X.boom(add(h,mul(sph(),70)),.8+R_()*1.1,Z,{air:1,few:1}));fx.light(h,[60000,26000,8000],420,.9);sh(1.6);break}}}};
const at_=s=>{const a=at(C.main,s);return[a.hx,0,a.hz]};
