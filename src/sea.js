// 海と湾の割り付け。位置・向き・当たりの箱をここだけで決め、描画(seadraw.js)と飛行(sim.js)が同じ一覧を読む。
// 位置は道のりsと左右l(右+)。終点より先は u=s-L としてまっすぐ延ばす。
import{at}from'./course.js';import{rng}from'./math.js';import{RIG,WT}from'./searigs.js';import{BRG2}from'./harbor.js';
export const DECK_Y=28,CAR_S=56;
// 局所の当たり [x,y,z,半分x,半分y,半分z]
const slant=(a,b,r,n)=>[...Array(n)].map((_,i)=>{const p=[0,1,2].map(k=>a[k]+(b[k]-a[k])*(i+.5)/n),h=[0,1,2].map(k=>Math.max(r,Math.abs(b[k]-a[k])/n/2));return[...p,...h]});
const ship=(L,B,fb,o=[])=>[[-L*.07,fb/2-2,0,L*.43,fb/2+2,B/2],[L*.42,fb/2-1,0,L*.075,fb/2+2,B*.28],[L*.515,fb*.75,0,L*.035,fb*.55,B*.08],...o];
export const HB={
 carrier:[[-10,8,0,185,9,21],[-32,23,-2.5,174,5,40],[188,16,0,14,10,12],[172,24,0,34,4,20],[-18,33.5,31.5,26,5.5,5.6],[-16.5,42.5,31.5,21.5,3.5,5.4],[-16.5,50.5,31.5,17,4.5,5.6],[-18,59.5,31.5,10,4.5,3],[-18,75,31.5,1.6,11,3]],
 ddg:[[-6,3.5,0,73,4.6,10],[70,5,0,10,5,3.5],[23,15,0,17,8,8],[-15,12,0,19,5.5,6.2],[-45,10,0,9,3.6,8.8],[21,38,0,1,12,1.4]],
 boxship:ship(398,59,17,[[-30,29,0,150,12,29.4],[72,38,0,7.5,21.5,29.5],[-104,37,0,8.5,24,11],[155,26,0,22,8,18]]),
 boxship1:ship(300,43,13,[[-22,25,0,113,12,21.4],[54,34,0,7.5,21.5,21.5],[-78,33,0,8.5,24,8]]),
 lng:ship(288,48,15,[...[0,1,2,3].flatMap(k=>[[80.6-k*47,21,0,18.5,7,18.5],[80.6-k*47,32,0,12,6.6,12]]),[-111,28,0,16,15,22]]),
 tanker:ship(330,58,11,[[-135,24,0,14,15,25],[14,18,0,1,9,10]]),
 cruise:ship(342,47,13,[[-28,30,0,128,17.5,22.4],[82,49,0,20,3.4,24],[-66,60,0,14,9,8]]),
 ferry:[[-3,8,0,46,6,12],[-6,17,0,32,3.4,9]],
 yacht:[[0,1.6,0,18,2,3.6],[-4,5.4,0,10,2.6,3]],yacht1:[[0,3,0,29,3,5.8],[-6,10,0,18,5,4.6]],
 sail:[[0,.8,0,8,1.4,2],[1.5,12,0,.4,11.5,.4]],tug:[[0,1.4,0,16,2,6],[4,6,0,5,4.4,4]],patrol:[[0,2.4,0,22,2.8,4.3],[2,7,0,8,3.4,2.8]],patrol1:[[0,.8,0,6,1.2,1.2]],
 rig:(()=>{const{x,z,r,y,h}=RIG,o=[[0,y+h/2+.4,0,58,h/2+1.6,80],[0,y+h+44,0,4.4,43,4.4],[0,y+h+6,0,11,5.5,11],[-42,y+h+9,44,11,8,20],[-46,y+h+19.6,66,13,.9,13],[40,y+h+11,-66,3,10,3],[36,y+h+11,64,3,10,3]];
  for(const e of[-1,1]){for(const q of[-1,1])o.push([q*x,y/2,e*z,r*.92,y/2,r*.92],...slant([q*(x-7),y-20,e*z],[q*(x-24),y,e*z],1.4,3),...slant([q*x,y-20,e*(z-7)],[q*x,y,e*(z-24)],1.4,3),...slant([q*x,16,e*z],[0,y-4,e*z],1.7,8));o.push([0,16,e*z,x,2.6,2.6])}
  o.push(...slant([40,y+h+20,-66],[40+Math.cos(.9)*46,y+h+43,-66+Math.sin(.9)*46],1.2,5),...slant([36,y+h+20,64],[36+Math.cos(2.4)*46,y+h+43,64+Math.sin(2.4)*46],1.2,5),...slant([-50,y+h+1,-70],[-86,y+h+45,-104],1.5,6));return o})(),
 launch:[[0,38,0,68,5,48],...[-1,1].flatMap(e=>[[0,12,e*36,46,1.6,1.6],[e*46,12,0,1.6,1.6,36],...[-46,0,46].map(x=>[x,17,e*36,5.6,17,5.6])]),[-60,59.5,-40,12,1.4,12],[-52,49,0,13,6.4,34],[16,106,0,6.4,64,6.4],[-4.6,98,0,5.2,55,5.2],[-4.6,64,0,8.6,22,8.6],...[[60,40],[60,-40],[-30,44],[-30,-44]].map(([a,b])=>[a,86,b,1.2,44,1.2]),[48,48,0,9,5,30]],
 wt:[[0,74,0,4.3,76,4.3],[4,WT.hub,0,12,4.2,4.2]],light:[[0,1,0,17,3.4,17],[0,30,0,4.2,26,4.2]],buoy:[[0,3,0,1.6,4,1.6]],
 ...(()=>{const f=[...[-9.5,9.5].flatMap(x=>[...[-15,15].map(z=>[x,31,z,1.2,28,1.2]),[x,21.2,0,1,1.1,15],[x,57.2,0,1.2,1.2,15],...slant([x,21.2,-15],[x,57.2,15],.8,4),...slant([x,57.2,15],[x*.35,83.2,12],.8,3)]),...[-15,15].flatMap(z=>[[0,21.2,z,9.5,1.1,1.1],[0,57.2,z,9.5,1.2,1.2]]),[0,60,-12,4.4,2.2,28],[0,63.2,-29,5.2,3.2,8.4]];
  return{sts:[...f,[0,59.8,48,4,1.8,33],[0,42.6,45,6.2,2.4,1.6],[0,57.6,43,5.8,1.6,4.4],...slant([0,83,12],[0,60,77],1.2,7)],stsUp:[...f,...slant([0,59.6,15],[0,120.6,40],2.4,8)]}})(),
 goliath:[[0,87,0,8,5.6,86],[0,36,3,12,6.4,24],...[-1,1].flatMap(e=>[[0,6,e*74,22,1.6,1.6],...[-1,1].flatMap(x=>slant([x*22,2,e*74],[x*(e>0?4.4:7),82,e*74],2.2,8))])],
 gantry:[[0,87,0,8,5.6,86],...[-24,30].map(z=>[0,79,z,6.4,2,3.4]),...[-1,1].flatMap(e=>[[0,1.6,e*74,46,2.6,9.2],[-37,9,e*74,5,6,6],[37,6.5,e*74,3.4,3,3.4],[0,6,e*74,22,1.6,1.6],...[-1,1].flatMap(x=>slant([x*22,2,e*74],[x*(e>0?4.4:7),82,e*74],2.2,8))])],
 susp:(()=>{const{S,yd,H,w,side}=BRG2,xe=S+side,o=[[0,yd+2,0,xe,2.2,w]];for(const e of[-1,1]){for(const z of[-1,1])o.push([e*S,H/2,z*(w+4.4),5.5,H/2,4]);for(const y of[138,206,270])o.push([e*S,y,0,3,5,w])}return o})()};
export const boatKind=k=>['ferry','yacht','yacht1','sail','tug','fire','patrol','patrol1','buoy'].includes(k);
export function seaPlan(m,boxes){const L=(m.N-1)*8,items=[],rotors=[],r=rng(90210);
 const P=(s,l)=>{const a=at(m,s<0?0:Math.min(s,L-1)),d=s<0?s:s>L-1?s-L+1:0;return[a.x+a.hx*d-a.hz*l,a.z+a.hz*d+a.hx*l,Math.atan2(-a.hz,a.hx)]};
 // rot: 船首の向き(右回り+)。wk=航跡の強さ(進んでいる船) md=当たりの種類
 const put=(k,s,l,rot=0,o={})=>{const[x,z,y]=P(s,l),q={k,x,y:0,z,yaw:y-rot,s,l,id:items.length,ph:r()*6.28,...o};items.push(q);const hb=HB[o.hb||k];if(hb&&!o.nohit){const c=Math.cos(q.yaw),d=Math.sin(q.yaw);for(const b of hb)boxes.push({x:x+b[0]*c+b[2]*d,y:q.y+b[1],z:z-b[0]*d+b[2]*c,yaw:q.yaw,hu:b[3],hv:b[4],hl:b[5],mat:-1,nodraw:true,sea:true})}return q};
 const turb=(s,l,o={})=>{const q=put('wt',s,l,(r()-.5)*.0+(o.rot||0));const c=Math.cos(q.yaw),d=Math.sin(q.yaw);rotors.push(q.rt={x:q.x+c*-8.6,y:WT.hub,z:q.z-d*-8.6,yaw:q.yaw,c,s:d,ph:r()*6.28,sp:.62+r()*.12,R:WT.R})};
 const PI=Math.PI;
 // ---- 出発の海 ----
 put('carrier',CAR_S,0,0,{wk:1.6});
 put('ddg',438,-94,0,{wk:1.2,num:0});put('ddg',596,92,0,{wk:1.2,num:1});put('ddg',822,-112,0,{wk:1.2,num:2});put('ddg',300,-420,0,{wk:1.1,num:1});put('ddg',760,560,0,{wk:1.1,num:0});put('tanker',-40,-560,0,{wk:1.2,col:'hazeD'});
 put('launch',1040,470,-.42);
 put('boxship',1420,-430,PI+.10,{wk:1.3,v:0});put('patrol',735,44,PI-.2,{wk:.9});put('patrol',1195,-52,.25,{wk:.9});
 put('rig',1760,0,0);for(const[s,l]of[[2060,-187],[2060,187],[2226,-187],[2226,192]])turb(s,l);
 put('tug',1688,118,.5,{wk:.5});put('ferry',1930,-300,-.5,{wk:1,v:1});
 for(const l of[-600,-1020,-1470])for(let s=620;s<3300;s+=470){const q=s+(l%7)*22;if(q>1950&&l<-900)continue;if(Math.abs(q-1420)<230&&l>-700)continue;turb(q,l+(r()-.5)*60)}
 for(const l of[860,1310,1790])for(let s=900;s<3000;s+=520)turb(s+(l%9)*24,l+(r()-.5)*60);
 put('lng',2700,345,PI-.12,{wk:1.1});put('sail',2560,-118,.8,{v:0,wk:.3});put('sail',2620,-150,.9,{v:1,wk:.3});put('light',3235,-128,0);put('patrol',3010,96,PI,{wk:.8});
 for(const[s,l]of[[560,-58],[1000,72],[1390,-74],[1560,70],[2340,-64],[2560,72],[2880,58],[3180,66],[3330,-70]])put('buoy',s,l,0,{v:l>0?1:0});
 // ---- 渓谷を抜けた口。巨大船2隻の船首の間から街へ入る ----
 put('gantry',23286,0,0);
 put('boxship',23392,-282,PI/2-.03,{v:2});put('cruise',23396,268,-PI/2+.03,{});put('tug',23330,-62,1.1,{wk:.4});put('tug',23440,-66,.6,{wk:.4});put('yacht',23350,66,-1.1,{v:0,wk:.5});put('patrol',23290,34,.1,{wk:.7});
 // 街の外側の錨地
 put('tanker',24260,-930,.5,{col:'black'});put('lng',24900,-1180,2.6);put('boxship1',24150,980,2.2,{k2:'boxship',v:1,c:'teal'});put('ferry',24700,760,.2,{wk:1,v:0});for(let k=0;k<9;k++)put('sail',24050+k*190,(k&1?-1:1)*(690+r()*160),r()*6,{v:k%3,wk:.25});
 // ---- ゴールの水路: 見物の艇と放水艇 ----
 for(let s=25985,k=0;s<26570;s+=39,k++)for(const e of[-1,1]){if(Math.abs(s-26270)<24)continue;const j=k*2+(e>0?1:0),kd=['yacht','sail','patrol1','yacht','yacht1','sail','ferry'][(j*5+k)%7];if(kd==='ferry'){put('yacht',s,e*45,e>0?.04:PI,{v:2});continue}put(kd,s+(r()-.5)*8,e*(kd==='yacht1'?43:45.5),e>0?.05*r():PI-.05*r(),{v:j%3===1&&kd!=='yacht1'?1:j%3,k2:kd==='yacht1'?'yacht':kd==='patrol1'?'patrol':undefined,vv:kd})}
 for(const e of[-1,1]){put('fire',26216,e*36,e>0?-.25:.25,{hb:'tug',jet:e});put('fire',26436,e*40,e>0?-.2+PI:.2+PI,{hb:'tug',jet:-e})}
 // ---- 湾 (u=終点から先) ----
 const U=u=>L+u;
 for(let k=0;k<9;k++)put('sts',U(430+k*88+(k>3?60:0)),-499,0,{up:k===3||k===8?1:0,hb:k===3||k===8?'stsUp':'sts',v:k&1});
 put('boxship',U(640),-446,0,{v:0});put('boxship1',U(1080),-453,PI,{k2:'boxship',v:1,c:'maroon'});for(let k=0;k<14;k++)put('rtg',U(560+(k%7)*170+20),-600-(k/7|0)*190-(k%3)*0,0,{y:5.2,nohit:1});
 put('port',U(0),0,0,{nohit:1});put('yard',U(0),0,0,{nohit:1});put('goliath',U(700),560,0,{y:5.2,hb:'goliath'});put('goliath',U(905),560,0,{y:5.2});put('wip',U(770),560,PI,{y:11,nohit:1});
 put('susp',U(1300),0,-PI/2);put('light',U(1530),410,0,{});put('light',U(1640),-300,0,{});put('light',U(150),-352,0,{});
 put('ferry',U(560),-60,2.9,{v:1,wk:1});put('boxship',U(1230),95,PI+.05,{v:1,c:'red',k3:1,wk:1.2,hb:'boxship1',k2:'boxship'});put('cruise',U(400),318,PI-.30,{wk:.7});put('tanker',U(2380),-520,.7,{col:'navy',wk:.8});put('ddg',U(860),285,PI+.1,{num:2,wk:.8});
 for(let k=0;k<16;k++)put(k%4===3?'yacht':'sail',U(430+r()*900),-280+r()*500,r()*6.28,{v:k%3,wk:.3});for(let k=0;k<4;k++)put('tug',U(600+k*260),-370+(k&1)*60,.3+k,{wk:.4});
 for(const[u,l]of[[420,-90],[420,90],[760,-90],[760,90],[1100,-95],[1100,95],[1500,-100],[1500,100]])put('buoy',U(u),l,0,{v:l>0?1:0});
 return{items,rotors,P,time:0,L}}
// 回る羽根までの距離(飛行の当たり)。描画と同じ時刻を使う
export function rotorDist(S,p,d){if(!S.rg){S.rg=new Map();for(const q of S.rotors)for(let i=Math.floor((q.x-141)/64);i<=(q.x+141)/64;i++)(S.rg.get(i)||S.rg.set(i,[]).get(i)).push(q)}const G=S.rg.get(Math.floor(p[0]/64));if(!G)return d;for(const q of G){const u=p[0]-q.x,w=p[2]-q.z,y=p[1]-q.y;if(w>140||w<-140||y*y>19600)continue;const a=u*q.c-w*q.s,b=u*q.s+w*q.c,h=Math.hypot(b,y);if(h>q.R+9||Math.abs(a)>16)continue;for(let k=0;k<3;k++){const an=q.ph+S.time*q.sp+k*2.0944,c=Math.cos(an),s=Math.sin(an),t=Math.max(0,Math.min(q.R,y*c+b*s)),z=b*c-y*s,wd=t<20?2.4:3.2*(1-t/q.R)+.4,e=Math.hypot(Math.max(0,Math.abs(a+4*(t/q.R)**2)-.6),Math.max(0,Math.abs(z)-wd),h>q.R?h-q.R:0);if(e<d)d=e}}return d}
