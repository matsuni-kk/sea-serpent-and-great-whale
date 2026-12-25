// 計器: 時間・速度・段階と次への進み・照準・次のゲート・進行度だけ。文字と色は stage.js に従う
import{STAGE}from'./stage.js';import{at}from'./course.js';
import{sub,add,mul,mad,dot,dist,qrot,sat,clamp}from'./math.js';
const $=i=>document.getElementById(i),TOP=STAGE.length-1;
export class Hud{
 constructor(L,C){this.L=L;this.C=C;this.seg=[...$('stg').children];this.nb=-1}
 reset(){this.nb=-1;this.dn=0;$('up').classList.remove('p')}
 // 段階が上がった瞬間だけ、大きく出してすぐ消す
 up(n){const u=$('up'),s=STAGE[n];u.textContent=s.n;u.style.color=s.h;u.style.setProperty('--k',1+n*.07);u.classList.remove('p');void u.offsetWidth;u.classList.add('p')}
 down(){this.dn=.5}
 gauge(sim,dt){const n=sim.stage,c=STAGE[n].h;$('sv').textContent=Math.round(sim.v*3.6).toLocaleString();
  if(n!==this.nb){this.nb=n;$('spd').style.setProperty('--s',c);$('sn').textContent=STAGE[n].n}
  this.dn=Math.max(0,(this.dn||0)-dt);const g=$('stg');g.classList.toggle('dn',this.dn>0);g.classList.toggle('rd',!!sim.ready);g.classList.toggle('sk',sim.skim>.25&&!(sim.firing>0)&&!sim.braking);
  // 1区切り=1段階。今の段階までは満ち、次の区切りが進みに応じて伸びる。最高段階では最後の区切りが残り時間として縮む
  this.seg.forEach((e,i)=>{const f=i<n?1:i===n?(n===TOP?sat(sim.stageP):1):i===n+1?sat(sim.stageP):0;e.firstChild.style.transform=`scaleX(${f.toFixed(3)})`})}
 draw(sim,J,cam,m,mouse,cv){const x=cv.getContext('2d'),W=cv.width,H=cv.height,d=W/innerWidth;x.clearRect(0,0,W,H);if(!m)return;
  const pj=p=>{const v=sub(p,cam.p),w=m[3]*v[0]+m[7]*v[1]+m[11]*v[2];if(w<1)return null;return[((m[0]*v[0]+m[4]*v[1]+m[8]*v[2])/w*.5+.5)*W,(.5-(m[1]*v[0]+m[5]*v[1]+m[9]*v[2])/w*.5)*H,w]},on=p=>p&&p[0]>20&&p[0]<W-20&&p[1]>20&&p[1]<H-20;
  x.lineWidth=1.6*d;x.lineCap='round';x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=4*d;const col=STAGE[sim.stage].h;
  // 照準: 機首が向く先。ブレーキ中は、離したときの押し出しの蓄えを輪で示す
  const a=pj(mad(J.p,J.f,700));if(a){const r=15*d;x.strokeStyle='rgba(255,255,255,.92)';for(const q of[0,1.5708,3.1416,4.7124]){x.beginPath();x.moveTo(a[0]+Math.cos(q)*r,a[1]+Math.sin(q)*r);x.lineTo(a[0]+Math.cos(q)*r*1.7,a[1]+Math.sin(q)*r*1.7);x.stroke()}x.beginPath();x.arc(a[0],a[1],1.6*d,0,7);x.fillStyle='#fff';x.fill();
   if(sim.braking){const c=sim.charge;x.lineWidth=4*d;x.strokeStyle='rgba(255,255,255,.22)';x.beginPath();x.arc(a[0],a[1],34*d,0,6.2832);x.stroke();if(c>.02){x.strokeStyle=c>.95?'#fff':col;x.beginPath();x.arc(a[0],a[1],34*d,-1.5708,-1.5708+6.2832*c);x.stroke()}x.lineWidth=1.6*d}
   if(mouse.on){const mx=mouse.x*d,my=mouse.y*d;x.strokeStyle=x.fillStyle='rgba(255,255,255,.75)';x.beginPath();x.arc(mx,my,3.2*d,0,7);x.fill();const l=Math.hypot(mx-a[0],my-a[1]);if(l>30*d){x.globalAlpha=.35;x.beginPath();x.moveTo(a[0]+(mx-a[0])*26*d/l,a[1]+(my-a[1])*26*d/l);x.lineTo(mx,my);x.stroke();x.globalAlpha=1}}}
  // ビームが吸い付く相手。撃っていない間も、届く物があれば薄く示す
  let t=sim.lz?.hit==='piece'?sim.lz.b:null,hot=!!t;if(!t){const b=sim.targets(1500,.9962,1)[0];if(b)t=[b.q.x,b.q.y,b.q.z]}
  if(t){const p=pj(t);if(p){const r=Math.max(12*d,Math.min(44*d,8100*d/p[2]));x.strokeStyle=hot?col:'rgba(255,255,255,.5)';x.lineWidth=(hot?2.4:1.4)*d;for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){x.beginPath();x.moveTo(p[0]+i*r,p[1]+j*r*.55);x.lineTo(p[0]+i*r,p[1]+j*r);x.lineTo(p[0]+i*r*.55,p[1]+j*r);x.stroke()}x.lineWidth=1.6*d}}
  const mark=(p,r,D,txt,c)=>{x.fillStyle=x.strokeStyle=c;x.globalAlpha=.85;x.beginPath();for(let i=0;i<4;i++){const q=i*1.5708+.785;x.moveTo(p[0]+Math.cos(q-.2)*r,p[1]+Math.sin(q-.2)*r);x.arc(p[0],p[1],r,q-.2,q+.2)}x.stroke();x.font=`600 ${12*d}px "Helvetica Neue","Hiragino Sans"`;x.textAlign='center';x.fillText(txt+Math.round(D/10)*10+'m',p[0],p[1]-r-8*d);x.globalAlpha=1};
  this.danger(x,sim,J,cam,pj,a,d,W,H,col);
  // 次のゲート。画面の外なら、曲がる向きを矢印で示す
  const g=this.L.gates[sim.gate];if(g){const p=pj(g.p),D=dist(g.p,J.p);if(on(p)){if(D>140)mark(p,Math.max(11*d,Math.min(84*d,g.r/p[2]*H*.74)),D,g.finish?'ゴール ':'','#69d6ff')}
   else{const v=sub(g.p,cam.p),r=qrot(cam.q,[1,0,0]),u=qrot(cam.q,[0,1,0]),q=Math.atan2(-dot(v,u),dot(v,r)),cx=W/2+Math.cos(q)*W*.36,cy=H/2+Math.sin(q)*H*.34;x.save();x.translate(cx,cy);x.rotate(q);x.fillStyle='#69d6ff';x.beginPath();x.moveTo(12*d,0);x.lineTo(-8*d,-9*d);x.lineTo(-3*d,0);x.lineTo(-8*d,9*d);x.fill();x.restore()}}
  // 近道の入口(ゲートの一種として示す)
  const c=sim.cut;if(c.q&&sim.line!==c.q){const l=this.C.lines[c.q];if(sim.s<l.s0+60){const e=at(l,150),q=[e.x,e.y,e.z],p=pj(q);if(on(p))mark(p,Math.max(11*d,Math.min(60*d,22/p[2]*H*.74)),dist(q,J.p),'近道 ','#7dffb0')}}}
 // --- 危険の表示(warn.js が出している間だけ) --- 点滅させず、近づくほど寄る・太る・減ることで切迫を伝える
 danger(x,sim,J,cam,pj,a,d,W,H,col){const w=sim.warn,RED='#ff3b2e',AMB='#ffb03a',T=sim.wn.turn;x.lineJoin='miter';
  const line=(ps,close)=>{x.beginPath();ps.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(close)x.closePath()};
  // 急な曲がり: 進路の上に、曲がる向きの矢羽根を並べる。いまの速さで曲がれるなら段階の色の細線、ブレーキが要るなら赤の塗りと、照準のまわりに空の輪(ブレーキの輪)
  if(T&&!w.pull&&!sim.braking){const m=T.ln?this.C.lines[T.ln]:this.C.main,hard=T.need===2;x.globalAlpha=hard?.95:.6;x.lineWidth=(hard?2:2.2)*d;x.strokeStyle=x.fillStyle=hard?RED:col;
   for(let i=0;i<7;i++){const s=T.s0+sim.v*(.6+i*.19);if(s>m.L-20)break;const q=at(m,s),z=T.dir,c=[q.x,q.y+J.p[1]*.6-sim.at.y*.6,q.z],P=(l,v)=>pj([c[0]-q.hz*l,c[1]+v,c[2]+q.hx*l]),b=hard?6:4.6,h=hard?9:7,t=hard?6:0,ps=[P(-z*b,h),P(z*b,0),P(-z*b,-h)];if(ps.some(p=>!p))continue;if(!hard){line(ps);x.stroke();continue}
    const qs=[P(-z*(b+t),-h),P(z*(b-t),0),P(-z*(b+t),h)];if(qs.some(p=>!p))continue;line([...ps,...qs],1);x.fill()}
   if(hard&&a){x.lineWidth=5*d;x.beginPath();x.arc(a[0],a[1],34*d,0,6.2832);x.stroke();const z=T.dir;for(const k of[0,1]){const r=(48+k*15)*d;line([[a[0]+z*r,a[1]-11*d],[a[0]+z*(r+10*d),a[1]],[a[0]+z*r,a[1]+11*d]]);x.stroke()}}x.globalAlpha=1}
  // 塞ぐ壁: 撃つ点を菱形で、開いた穴を壁の面に沿った白い枠で示す。枠へ向かう線の先が通り道
  const b=w.wall;if(b&&!w.pull){const o=b.o,p=pj(b.p),fr=(c,l,v)=>pj([c[0]-o.hz*l,c[1]+v,c[2]+o.hx*l]);
   if(p){const r=clamp(9000*d/p[2],15*d,46*d);x.strokeStyle=AMB;x.lineWidth=3*d;line([[p[0],p[1]-r],[p[0]+r,p[1]],[p[0],p[1]+r],[p[0]-r,p[1]]],1);x.stroke();x.lineWidth=2*d;for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){x.beginPath();x.moveTo(p[0]+i*r*.3,p[1]+j*r*.3);x.lineTo(p[0]+i*r*1.35,p[1]+j*r*1.35);x.stroke()}
    if(b.gap){const e=b.slit?4:8,h=b.slit?12:8,c=[fr(b.gap,-e,-h),fr(b.gap,e,-h),fr(b.gap,e,h),fr(b.gap,-e,h)];if(c.every(Boolean)){x.strokeStyle='#fff';x.lineWidth=3.4*d;line(c,1);x.stroke();const g=pj(b.gap),l=Math.hypot(g[0]-p[0],g[1]-p[1]);if(l>r*2.2){const u=[(g[0]-p[0])/l,(g[1]-p[1])/l];x.lineWidth=2*d;x.beginPath();x.moveTo(p[0]+u[0]*r*1.5,p[1]+u[1]*r*1.5);x.lineTo(g[0]-u[0]*14*d,g[1]-u[1]*14*d);x.stroke()}}}}}
  // 衝突: 自動で地面を避ける戦闘機の計器と同じ作法。両側の矢羽根が照準へ寄り、触れた時が衝突。逃げる向きへ三つ矢、危ない側の縁に赤い弧と残りの距離
  const q=w.pull;if(q&&a){const u=sat(1-q.t/.95),L=[q.dir[0],-q.dir[1]],N=[-L[1],L[0]];x.strokeStyle=x.fillStyle=RED;const g=(24+(1-u)*150)*d,k=26*d;x.lineWidth=(5+3*u)*d;
   for(const e of[-1,1]){const c=[a[0]+N[0]*e*g,a[1]+N[1]*e*g];line([[c[0]+N[0]*e*k+L[0]*k,c[1]+N[1]*e*k+L[1]*k],c,[c[0]+N[0]*e*k-L[0]*k,c[1]+N[1]*e*k-L[1]*k]]);x.stroke()}
   for(let i=0;i<3;i++){const r=(52+i*24)*d,z=(20+i*3)*d,t=11*d,c=[a[0]+L[0]*r,a[1]+L[1]*r],P=(n,l)=>[c[0]+N[0]*n+L[0]*l,c[1]+N[1]*n+L[1]*l];line([P(-z,0),P(0,z*.8),P(z,0),P(z,-t),P(0,z*.8-t),P(-z,-t)],1);x.fillStyle='#fff';x.fill()}
   const th=Math.atan2(-L[1],-L[0]),hw=.16+.3*u,E=(an,f)=>[W/2+Math.cos(an)*W*.455*f,H/2+Math.sin(an)*H*.44*f],A=[],B=[];for(let i=0;i<=20;i++){const an=th+(i/10-1)*hw,z=1-Math.abs(i/10-1)**2;A.push(E(an,1.035));B.unshift(E(an,1.02-(.022+.04*u)*z))}x.fillStyle=RED;line([...A,...B],1);x.fill();
   const n=Math.ceil(clamp(q.d/60,1,8));x.lineWidth=4*d;for(let i=0;i<n;i++){const r=.93-i*.032-.05*u;x.beginPath();x.moveTo(...E(th-.035,r));x.lineTo(...E(th+.035,r));x.stroke()}const e=E(th,.86-n*.032-.05*u);x.font=`700 ${24*d}px "Helvetica Neue"`;x.textAlign='center';x.fillStyle='#fff';x.fillText(String(Math.round(q.d/10)*10),e[0],e[1]+8*d)}}
}
