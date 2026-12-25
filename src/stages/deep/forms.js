// 敵と門番の形と材質。前は -z。t=(被弾の光, へこみ, 灯り, 揺れの位相)
import{Org}from'./wreck.js';import{rng}from'../../math.js';
const TAU=6.2831853,C=Math.cos,S=Math.sin;
class Fm extends Org{
 // 断面を z に沿って並べる。s=[z, 半幅, 半高, 中心の高さ, 角ばり]
 loft(L,seg,m,cap=true){const Q=[];let u=0;L.forEach((s,j)=>{const[z,rx,ry,cy=0,e=1]=s,a=L[Math.max(0,j-1)],b=L[Math.min(L.length-1,j+1)],dz=b[0]-a[0]||1,sl=((b[1]+b[2])-(a[1]+a[2]))/2/dz,o=this.V.length;for(let i=0;i<=seg;i++){const t=i/seg*TAU,c=C(t),q=S(t),x=Math.sign(c)*Math.abs(c)**e,y=Math.sign(q)*Math.abs(q)**e;this.v([x*rx,cy+y*ry,z],[x/Math.max(rx,.05),y/Math.max(ry,.05),-sl/Math.max(.05,(rx+ry)/2)],m,z,t/TAU)}Q.push(o)});for(let j=1;j<Q.length;j++)this.lace(Q[j-1],Q[j],seg);if(cap)for(const[j,d]of[[0,-1],[L.length-1,1]]){const s=L[j];if(s[1]<.06)continue;const c=this.v([0,s[3]||0,s[0]],[0,0,d],m,s[0],0),o=this.V.length;for(let i=0;i<=seg;i++){const p=this.V[Q[j]+i];this.v([p[0],p[1],p[2]],[0,0,d],m,p[0],p[1])}for(let i=0;i<seg;i++)this.I.push(c,o+i,o+i+1)}return this}
 quad(a,b,c,d,m,U=[0,0,1,1]){const u=[0,1,2].map(k=>b[k]-a[k]),w=[0,1,2].map(k=>d[k]-a[k]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],s=this.V.length;this.v(a,n,m,U[0],U[1]);this.v(b,n,m,U[2],U[1]);this.v(c,n,m,U[2],U[3]);this.v(d,n,m,U[0],U[3]);this.I.push(s,s+1,s+2,s,s+2,s+3);return this}
 box(x,y,z,a,b,c,m){const p=(i,j,k)=>[x+i*a,y+j*b,z+k*c];for(const[A,B,D,E,U]of[[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[a,b]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1],[a,b]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1],[c,b]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1],[c,b]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1],[a,c]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[a,c]]])this.quad(p(...A),p(...B),p(...D),p(...E),m,[-U[0],-U[1],U[0],U[1]]);return this}
 // 厚みのあるひれ。P=[[前後z,高さ,厚み]…] を軸に沿って並べる f(z,h,t)->位置
 fin(P,f,m){let q=null;for(const[z0,z1,h,t]of P){const s=[f(z0,h,0),f((z0+z1)/2,h,t),f(z1,h,0),f((z0+z1)/2,h,-t)];if(q)for(let i=0;i<4;i++)this.quad(q[i],q[(i+1)%4],s[(i+1)%4],s[i],m,[z0,h,z1,h+1]);q=s}this.quad(q[0],q[1],q[2],q[3],m);return this}
 // 縦軸まわりの回転体。L=[[半径,高さ]…]
 lathe(L,seg,m,fn=(r,y,a)=>[r*C(a),y,r*S(a)]){const Q=[];L.forEach(([r,y,mm],j)=>{const a=L[Math.max(0,j-1)],b=L[Math.min(L.length-1,j+1)],dr=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dr,dy)||1,o=this.V.length;for(let i=0;i<=seg;i++){const t=i/seg*TAU;this.v(fn(r,y,t),[dy/l*C(t),-dr/l,dy/l*S(t)],mm||m,t/TAU,y)}Q.push(o)});for(let j=1;j<Q.length;j++)this.lace(Q[j-1],Q[j],seg);return this}
}
export function fish(){const O=new Fm();O.loft([[-5.2,.04,.05,-.1],[-4.7,.40,.42,-.1],[-3.6,.78,1.0,-.02],[-2.0,1.02,1.52,.05],[-.2,1.02,1.62,.06],[1.6,.74,1.22,.05],[3.2,.36,.68,.02],[4.4,.17,.42,0]],14,10);
 O.fin([[3.9,5.0,0,.10],[4.7,6.3,1.6,.07],[6.2,7.3,3.1,.02]],(z,h,t)=>[t,h,z],10);O.fin([[3.9,5.0,0,.10],[4.7,6.1,-1.4,.07],[5.9,6.8,-2.6,.02]],(z,h,t)=>[t,h,z],10);O.fin([[-2.4,1.2,1.35,.12],[-1.0,1.5,2.2,.08],[.6,2.0,3.0,.02]],(z,h,t)=>[t,h,z],10);
 for(const e of[-1,1]){O.fin([[-1.6,.6,.8,.09],[-.6,1.3,1.9,.06],[.9,1.8,3.1,.02]],(z,h,t)=>[e*h,-.35-h*.28+t,z],10);O.quad([e*.86,.22,-3.35],[e*1.05,.24,-1.7],[e*1.05,.46,-1.7],[e*.83,.44,-3.35],11);O.box(e*.60,.30,-4.05,.13,.13,.20,11)}return O.done()}
export function skate(){const O=new Fm(),N=10,G=[];for(const up of[1,-1]){const o=O.V.length;for(let i=-N;i<=N;i++){const u=i/N,a=Math.abs(u),zf=-4.6+6.2*Math.pow(a,1.15)-1.0*Math.exp(-((a-.16)**2)*90),zb=3.6-1.3*Math.sin(a*2.6)+.6*a,th=(.95*Math.pow(1-a,1.25)+.05);for(let j=0;j<=6;j++){const w=j/6,z=zf+(zb-zf)*w,h=th*Math.pow(Math.sin(Math.PI*Math.min(1,w*.92+.04)),.7);O.v([u*9.2,up*h*(up>0?1.15:.7),z],[u*.25,up,(w-.4)*.5],26,z,u*9.2)}}for(let i=0;i<2*N;i++)for(let j=0;j<6;j++){const a=o+i*7+j;O.I.push(a,a+7,a+8,a,a+8,a+1)}}
 O.loft([[-4.2,.5,.42,.25],[-2.4,1.1,.95,.35],[0,1.0,1.0,.35],[2.6,.5,.5,.2],[4.4,.18,.18,.05],[9.5,.05,.05,0]],10,26);for(const e of[-1,1]){O.quad([e*1.3,.98,-2.2],[e*4.6,.62,.6],[e*4.6,.64,.95],[e*1.3,1.02,-1.7],27);O.box(e*1.5,.45,-4.35,.22,.16,.3,27);O.fin([[2.2,3.9,.4,.12],[3.0,4.7,2.1,.03]],(z,h,t)=>[e*(1.1+h*.35)+t,h,z],26)}return O.done()}
// 装甲の潜水艦(全長46m)
export function sub(){const O=new Fm();O.loft([[-23,.5,.5],[-22.4,2.2,2.2],[-20.6,3.7,3.8],[-17,4.8,5.0],[-11,5.2,5.4],[8,5.2,5.4],[14,4.3,4.4],[19,2.5,2.5],[22.2,1.2,1.2]],26,12);
 // 外付けの装甲板。隙間が影になる
 for(let k=0;k<5;k++)for(const e of[0,1,2,3,4,5]){const a=(e+.5)/6*TAU,z=-13.2+k*5.0,w=.44,r=5.75,A=a-w,B=a+w,q=(t,zz,rr)=>[C(t)*rr*.98,S(t)*rr*1.02,zz];const n=3;for(let i=0;i<n;i++){const t0=A+(B-A)*i/n,t1=A+(B-A)*(i+1)/n;O.quad(q(t0,z+2.2,r),q(t1,z+2.2,r),q(t1,z-2.2,r),q(t0,z-2.2,r),12,[z,t0*5,z+4.4,t1*5]);O.quad(q(t0,z-2.2,r),q(t1,z-2.2,r),q(t1,z-2.35,r-.55),q(t0,z-2.35,r-.55),12);O.quad(q(t1,z+2.2,r),q(t0,z+2.2,r),q(t0,z+2.35,r-.55),q(t1,z+2.35,r-.55),12)}O.quad(q(A,z+2.2,r),q(A,z-2.2,r),q(A,z-2.2,r-.6),q(A,z+2.2,r-.6),12);O.quad(q(B,z-2.2,r),q(B,z+2.2,r),q(B,z+2.2,r-.6),q(B,z-2.2,r-.6),12)}
 // 司令塔
 O.loft([[-10.4,.25,2.3,7.2],[-9.6,1.05,2.5,7.4],[-7,1.55,2.7,7.6],[-3,1.4,2.6,7.5],[-.4,.35,2.3,7.2]],14,12);O.box(-.6,11.6,-6.2,.16,2.0,.22,14);O.box(.5,11.0,-5.2,.20,1.6,.20,14);O.box(0,10.9,-3.8,.12,1.2,.5,14);for(const e of[-1,1]){O.fin([[-8.6,-4.8,1.2,.22],[-7.8,-5.4,4.8,.08]],(z,h,t)=>[e*h,7.0+t,z],12);O.box(e*1.62,8.3,-8.4,.10,.24,.5,13)}
 for(let k=0;k<4;k++){const a=TAU*(k+.5)/4,c=C(a),s=S(a);O.fin([[15.4,20.4,1.6,.30],[17.4,21.2,7.0,.10]],(z,h,t)=>[c*h-s*t,s*h+c*t,z],12)}
 // 管: 舳先に6つ。撃つ前に灯る
 for(let k=0;k<6;k++){const a=k/6*TAU+.52,x=C(a)*2.5,y=S(a)*2.5;O.loft([[-22.7,.72,.72,0],[-21.0,.80,.80,0]],10,14,false);const L=O.V.length;for(let i=L-22;i<L;i++){O.V[i][0]+=x;O.V[i][1]+=y}const c=O.v([x,y,-22.35],[0,0,-1],13,0,0),o=O.V.length;for(let i=0;i<=10;i++){const t=i/10*TAU;O.v([x+C(t)*.62,y+S(t)*.62,-22.35],[0,0,-1],13,1,0)}for(let i=0;i<10;i++)O.I.push(c,o+i,o+i+1)}
 for(const e of[-1,1])for(let k=0;k<5;k++)O.box(e*5.32,-1.4,-9.5+k*5,.10,.22,.55,13);
 O.lathe([[2.7,-1],[3.0,-.6],[3.0,.7],[2.7,1.1],[2.55,.5],[2.6,-.6],[2.7,-1]],22,14,(r,y,a)=>[r*C(a),r*S(a),22.8+y]);for(let k=0;k<7;k++){const a=k/7*TAU;O.fin([[22.2,22.9,.4,.10],[22.0,23.4,1.6,.05],[22.5,23.5,2.5,.02]],(z,h,t)=>[C(a+(z-22.7)*.5)*h-S(a)*t,S(a+(z-22.7)*.5)*h+C(a)*t,z],15)}return O.done()}
export function torp(){const O=new Fm();O.loft([[-4,.10,.10],[-3.8,.42,.42],[-3.2,.60,.60],[2.2,.60,.60],[3.6,.28,.28],[4,.12,.12]],14,16);O.loft([[-4.12,.05,.05],[-3.98,.34,.34],[-3.72,.50,.50]],12,17,false);for(let k=0;k<4;k++){const a=k/4*TAU;O.fin([[2.2,3.5,.3,.06],[2.9,3.9,1.25,.02]],(z,h,t)=>[C(a)*h-S(a)*t,S(a)*h+C(a)*t,z],16)}for(let k=0;k<5;k++){const a=k/5*TAU;O.fin([[3.9,4.25,.1,.05],[3.85,4.4,.85,.02]],(z,h,t)=>[C(a+z)*h,S(a+z)*h,z+t],15)}return O.done()}
// 爆雷: 縦に沈む鋼の樽。ally=味方の見本(白帯)
export function charge(ally){const m=ally?25:28,O=new Fm();O.lathe([[0,-2.5],[1.3,-2.5],[1.62,-2.2],[1.72,-1.7],[1.62,-1.5],[1.62,-.2],[1.75,0],[1.62,.2],[1.62,1.5],[1.72,1.7],[1.62,2.2],[1.3,2.5],[0,2.5]],20,m);O.lathe([[.5,2.5],[.5,3.0],[.3,3.2],[0,3.2]],10,17);for(let k=0;k<4;k++){const a=k/4*TAU+.4;O.fin([[2.3,3.6,.9,.06],[2.7,4.3,2.1,.03]],(z,h,t)=>[C(a)*h-S(a)*t,z,S(a)*h+C(a)*t],m)}return O.done()}
// 触手の節・関節・爪
export function seg(){const O=new Fm();O.loft([[-1,.80,.80],[-.86,1,1],[-.50,1,1],[-.44,.84,.84],[.02,.84,.84],[.08,.97,.97],[.52,.97,.97],[.60,.76,.76],[1,.76,.76]],16,21,false);for(let k=0;k<5;k++){const a=k/5*TAU;O.fin([[-.82,.4,.95,.10],[-.55,.2,1.22,.05]],(z,h,t)=>[C(a)*h-S(a)*t,S(a)*h+C(a)*t,z],21)}return O.done()}
export function joint(){const O=new Fm(),L=[];for(let j=0;j<=14;j++){const a=j/14*Math.PI;L.push([Math.max(.02,S(a))*(1+.05*(j%2)),-C(a)*1.05])}O.lathe(L,22,22);for(const y of[-.62,0,.62]){const r=Math.sqrt(1-(y/1.05)**2)*1.13;O.lathe([[r*.93,y-.13],[r*1.03,y-.10],[r*1.03,y+.10],[r*.93,y+.13]],22,21)}for(let k=0;k<6;k++){const a=k/6*TAU;O.fin([[-.86,.86,.62,.07],[-.5,.5,1.24,.04]],(z,h,t)=>[C(a)*h-S(a)*t,z,S(a)*h+C(a)*t],21)}return O.done()}
export function claw(){const O=new Fm();O.loft([[1,.76,.76],[.4,1.0,1.0],[-.3,1.12,1.12],[-.7,.8,.8]],16,21);for(let k=0;k<3;k++){const a=k/3*TAU+.5,q=(z,h,t)=>[C(a)*h-S(a)*t,S(a)*h+C(a)*t,z];let P=[[0,1.0,.34],[-1.1,1.65,.36],[-2.4,1.75,.27],[-3.5,1.2,.15],[-4.2,.35,.02]];for(let i=1;i<P.length;i++){const[z0,h0,t0]=P[i-1],[z1,h1,t1]=P[i];const A=[q(z0,h0+t0,0),q(z0,h0,t0*.7),q(z0,h0-t0,0),q(z0,h0,-t0*.7)],B=[q(z1,h1+t1,0),q(z1,h1,t1*.7),q(z1,h1-t1,0),q(z1,h1,-t1*.7)];for(let e=0;e<4;e++)O.quad(A[e],A[(e+1)%4],B[(e+1)%4],B[e],23,[i,0,i+1,1])}}return O.done()}
export function link(){const O=new Fm(),n=20,sg=8,Q=[];for(let i=0;i<=n;i++){const t=i/n*TAU,cx=C(t),sx=S(t),c=[0,sx*.62,cx*.55+Math.sign(cx)*.62*Math.min(1,Math.abs(cx)*3)],d=[0,sx,cx],o=O.V.length;for(let j=0;j<=sg;j++){const a=j/sg*TAU,k=C(a)*.20,x=S(a)*.20;O.v([x,c[1]+d[1]*k,c[2]+d[2]*k],[S(a),d[1]*C(a),d[2]*C(a)],24,i,a)}Q.push(o)}for(let i=0;i<n;i++)O.lace(Q[i],Q[i+1],sg);return O.done()}
// ---- 門番の本体。縦に積んだ耐圧の輪。正面(-z)に炉の口が開く
export const RAD=[[8,-80],[20,-79],[30,-74],[33,-66],[44,-62],[46,-54],[54,-50],[55,-40],[60,-36],[60,-24],[62,-20],[62,20],[60,24],[60,36],[55,40],[54,50],[46,54],[44,62],[33,66],[30,74],[17,79],[15,86]];
export function hull(){const O=new Fm(),seg=72,r=rng(31);
 // 胴。前の口(半径20m)は抜いておく
 const Q=[],Y=[];for(let j=1;j<RAD.length;j++){const[a,ya]=RAD[j-1],[b,yb]=RAD[j],n=Math.max(1,Math.round(Math.abs(yb-ya)/5));for(let k=0;k<n;k++)Y.push([a+(b-a)*k/n,ya+(yb-ya)*k/n])}Y.push(RAD.at(-1));
 Y.forEach(([R,y],j)=>{const a=Y[Math.max(0,j-1)],b=Y[Math.min(Y.length-1,j+1)],dr=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dr,dy)||1,o=O.V.length;for(let i=0;i<=seg;i++){const t=i/seg*TAU,x=S(t)*R,z=-C(t)*R;O.v([x,y,z],[S(t)*dy/l,-dr/l,-C(t)*dy/l],18,t*R,y)}Q.push(o)});
 for(let j=1;j<Q.length;j++)for(let i=0;i<seg;i++){const t=(i+.5)/seg*TAU,R=(Y[j][0]+Y[j-1][0])/2,y=(Y[j][1]+Y[j-1][1])/2;if(C(t)>0&&Math.hypot(S(t)*R,y+4)<21.5)continue;O.I.push(Q[j-1]+i,Q[j-1]+i+1,Q[j]+i+1,Q[j-1]+i,Q[j]+i+1,Q[j]+i)}
 // 縦の肋骨
 for(let k=0;k<18;k++){const t=(k+.5)/18*TAU;if(C(t)>.93)continue;let q=null;for(const[R,y]of Y){if(Math.abs(y)>74)continue;const w=1.15,h=2.6,f=(d,e)=>{const x=S(t)*(R+d)+C(t)*e,z=-C(t)*(R+d)+S(t)*e;return[x,y,z]};if(C(t)>.6&&Math.abs(y+4)<26){q=null;continue}const s=[f(-1,-w),f(h,-w*.7),f(h,w*.7),f(-1,w)];if(q)for(let i=0;i<3;i++)O.quad(q[i],q[i+1],s[i+1],s[i],18,[i,y,i+1,y+5]);q=s}}
 // 窓の帯(上下2段ずつ)と作業灯
 for(const[y,R,n]of[[30,60.4,40],[-30,60.4,40],[45,54.8,34],[-45,54.8,34]])for(let k=0;k<n;k++){const t=(k+.5)/n*TAU;if(r()<.22||(C(t)>.8&&Math.abs(y)<32))continue;const w=.028,p=(a,h)=>[S(a)*R,y+h,-C(a)*R];O.quad(p(t-w,-1.1),p(t+w,-1.1),p(t+w,1.1),p(t-w,1.1),19,[r(),0,1,1])}
 // 口の縁: 厚い輪と留め具
 const at=(a,R,z)=>[S(a)*R,-4+C(a)*R,z];const ring=[[23.5,-56],[25.5,-60],[25.5,-69],[23.6,-72],[20.6,-72],[19.2,-68],[19.2,-50]];let q=null;for(const[R,z]of ring){const o=O.V.length;for(let i=0;i<=48;i++){const a=i/48*TAU;O.v(at(a,R,z),[S(a)*(R>21?1:-1),C(a)*(R>21?1:-1),R>19.5&&z<-70?-1:-.2],18,a*R,z)}if(q!==null)O.lace(q,o,48);q=o}
 for(let k=0;k<16;k++){const a=k/16*TAU,[x,y]=at(a,22.1,0);O.box(x,y,-72.6,.9,.9,.9,14)}
 // 背の塔・上下の係留の首・起重機
 O.lathe([[15,86],[19,87],[19,91],[9,93],[8,106],[10,107],[10,110],[3,111],[2,126],[0,127]],24,18);O.lathe([[0,-104],[7,-103],[9,-96],[16,-92],[16,-86],[12,-80]],24,18);for(let k=0;k<6;k++){const t=(k+.5)/6*TAU,x=S(t)*40,z=-C(t)*40;O.box(x*1.02,-70,z*1.02,3.2,5.5,3.2,18);O.box(x*1.02,70,z*1.02,3.2,5.5,3.2,18)}
 for(const e of[-1,1]){const x=e*20;O.box(x,96,6,1.1,12,1.1,14);O.box(x+e*12,107,6,15,.9,.9,14);O.box(x+e*26,102,6,.25,5,.25,14);O.box(x+e*26,96,6,1.2,1.2,1.2,19)}
 // 海溝の縁をつかむ6本の脚。根元は太く、膝で折れて、先は3本の爪
 const pol=(t,R,y,e=0)=>[S(t)*R+C(t)*e,y,-C(t)*R+S(t)*e],leg=(t,P,m)=>{let q=null;for(const[R,y,w,h]of P){const s=[pol(t,R-h*.75,y-h*.6,-w),pol(t,R+h*.75,y+h*.6,-w*.72),pol(t,R+h*.75,y+h*.6,w*.72),pol(t,R-h*.75,y-h*.6,w)];if(q)for(let i=0;i<4;i++)O.quad(q[i],q[(i+1)%4],s[(i+1)%4],s[i],m,[i*3,y,i*3+3,y+9]);else O.quad(s[3],s[2],s[1],s[0],m);q=s}O.quad(q[0],q[1],q[2],q[3],m)};
 for(let k=0;k<6;k++){const t=(k+.5)/6*TAU;leg(t,[[50,-40,6.4,8],[66,-44,6.0,7.4],[83,-56,5.0,6.2],[93,-76,4.4,5.0],[97,-100,3.6,4.0]],18);leg(t,[[86,-52,7.0,3.2],[90,-60,7.0,3.2]],14);for(const e of[-.055,0,.055])leg(t+e,[[96,-97,1.5,2.4],[104,-108,1.2,2.0],[103,-122,.35,.6]],14);leg(t,[[44,58,4.2,5.4],[60,66,3.6,4.6],[66,80,2.6,3.2]],18);O.box(...pol(t,68,82),2.6,2.6,2.6,14);O.box(...pol(t,91,-50),1.1,1.1,1.1,19);
  // 脚の付け根へ降りる油圧の筒
  for(const e of[-3.2,3.2])leg(t+e/90,[[63,-20,1.1,1.5],[78,-46,.8,1.1]],15)}
 // 張り出した回廊: 炉の口の前だけ途切れる。床・手すり・斜めの支え・灯り
 for(const[y,R0,R1,g]of[[37.6,55,70,1],[-37.6,55,69,-1]]){const N=56,a0=.60,a1=TAU-.60;let q=null;for(let i=0;i<=N;i++){const t=a0+(a1-a0)*i/N,s=[pol(t,R0,y-.8),pol(t,R0,y+.8),pol(t,R1,y+.8),pol(t,R1,y-.8)];if(q)for(let j=0;j<4;j++)O.quad(q[j],q[(j+1)%4],s[(j+1)%4],s[j],j===1||j===3?18:14,[i*4,j*4,i*4+4,j*4+4]);if(q)for(const h of[2.4,4.4]){const u=[pol(t-(a1-a0)/N,R1-.3,y+h-.14),pol(t-(a1-a0)/N,R1-.3,y+h+.14),pol(t,R1-.3,y+h+.14),pol(t,R1-.3,y+h-.14)];O.quad(...u,14)}q=s;O.box(...pol(t,R1-.3,y+2.6),.18,1.9,.18,14);if(i%4===2){leg(t,[[R0-1,y-14*g,.8,1.0],[R1-2.5,y-1.6*g,.7,.9]],14);if(i%8===2)O.box(...pol(t,R1+.9,y-.2),.9,.7,.9,19)}}}
 // 肩の浮力タンク
 for(let k=0;k<14;k++){const t=(k+.5)/14*TAU;if(C(t)>.88)continue;const[x,,z]=pol(t,57.5,0);O.lathe([[.1,43.4],[2.6,44],[4.1,46.4],[4.1,57],[2.6,59.4],[.1,60]],10,k%3===1?15:18,(r,y,a)=>[x+r*C(a),y,z+r*S(a)])}
 for(let k=0;k<10;k++){const t=.55+k/10*(TAU-1.1),y=(k%2?12:-14);O.box(S(t)*63.4,y,-C(t)*63.4,2.4,4.2,2.4,14);O.box(S(t)*66,y+1.6,-C(t)*66,.7,.7,.7,19)}return O.done()}
// 炉の口の羽根(8枚)。前面に重なって開く
export function blade(){const O=new Fm(),P=[[0,0],[9.5,-5.2],[19.6,-2.2],[19.6,7.4],[10,7.8]];const c=(p,z)=>[p[0]-9,p[1],z];for(const z of[-.8,.8])for(let i=1;i<P.length-1;i++)z<0?O.quad(c(P[0],z),c(P[i+1],z),c(P[i],z),c(P[0],z),18,[0,0,9,9]):O.quad(c(P[0],z),c(P[i],z),c(P[i+1],z),c(P[0],z),18,[0,0,9,9]);for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];O.quad(c(a,-.8),c(b,-.8),c(b,.8),c(a,.8),18)}O.box(1.5,1.2,-1.0,6,.45,.3,14);return O.done()}
// 炉: 格子のかかった球と、奥の筒
export function core(){const O=new Fm(),L=[];for(let j=0;j<=16;j++){const a=j/16*Math.PI;L.push([Math.max(.01,S(a))*10,-C(a)*10])}O.lathe(L,30,20);for(let k=0;k<6;k++){const a=k/6*Math.PI;let q=null;for(let j=0;j<=24;j++){const t=j/24*TAU,f=(R,w)=>{const x=S(t)*R,y=C(t)*R;return[x*C(a)-w*S(a),y,x*S(a)+w*C(a)]},s=[f(10.3,-.45),f(11.5,-.35),f(11.5,.35),f(10.3,.45)];if(q)for(let i=0;i<3;i++)O.quad(q[i],q[i+1],s[i+1],s[i],14);q=s}}return O.done()}
export function well(){const O=new Fm();O.lathe([[19.2,0],[19.2,22],[14,30],[0,31]],36,18,(r,y,a)=>[S(a)*r,C(a)*r,y]);for(let k=0;k<12;k++){const a=k/12*TAU;O.box(S(a)*18.4,C(a)*18.4,11,.5,.5,10,k%3?14:19)}return O.done()}
export const FORMS={fish,skate,sub,torp,dc:()=>charge(false),ally:()=>charge(true),seg,joint,claw,link,hull,blade,core,well};
// ---- 形の変形: 魚の泳ぎ・えいの羽ばたき・外殻のへこみと圧壊
export const DEFORM=`struct Df{p:vec3f,n:vec3f};
fn dentN(p:vec3f)->f32{return textureSampleLevel(tVol,sR,p*.0085,0.).r*.62+textureSampleLevel(tVol,sR,p*.021+.3,0.).g*.38;}
fn deform(p0:vec3f,n0:vec3f,uv:vec2f,m:i32,t:vec4f)->Df{var p=p0;var n=n0;
 if(m==10||m==11){let k=sat((p.z+5.2)/12.);p.x+=sin(t.w-p.z*.52)*k*k*2.3;}
 else if(m==26||m==27){let a=abs(p.x);p.y+=(sin(t.w-a*.20)*a*.30+a*a*.012);p.z+=a*.06*cos(t.w-a*.2);}
 else if(m==18||m==19||(m==14&&length(p)>40.)){let nn=dentN(p);let c=t.z;let d=smoothstep(.50-.12*t.y,.70-.16*t.y,nn)*t.y;let o=normalize(p+vec3f(0.,.01,0.));p-=n*d*7.5+o*d*3.;let w=dentN(p0*1.7+7.);let r=1-c*(.50+.75*(w-.4));p=vec3f(p.x*r,p.y*(1-.40*c)+sin(p.x*.09+w*8.)*c*7.,p.z*r)+n*c*(nn-.5)*30.;}
 return Df(p,n);}
`;
// ---- 材質
export const ENEMY=`
 case 10:{ // 小魚型: 鋼の鱗板。背は暗く、腹は明るい
  let l=band(uv.x/1.15+.2*sin(uv.y*6.2831*2.),.03,D*.0011);let c=nk(vec2f(lp.x+lp.z,lp.y+lp.z*.3)*.21,D,.21);let b=smoothstep(-.35,.45,ln.y);q.c=mix(vec3f(.56,.55,.47),vec3f(.105,.105,.092),b)*(.75+.5*c.r);q.c=mix(q.c,vec3f(.32,.15,.06),smoothstep(.56,.66,c.g)*.7);q.c*=1-.55*l;q.h=-.04*l;q.r=.40+.2*c.b;q.me=.45;}
 case 26:{ // えい型: 背は暗い鋼。肩に白い印、縁に錆。腹は灰色で、鰓の切れ目が並ぶ
  let c=nk(vec2f(lp.x*.5+3.,lp.z*.5)*.21,D,.21);let c2=nk(lp.xz*.9,D,.9);let b=smoothstep(-.30,.30,ln.y);let ax=abs(lp.x);let l=max(band(ax/1.9+lp.z*.12,.022,D*.0009),band(lp.z/1.5-ax*.16,.022,D*.0009));
  let sh=smoothstep(.55,.35,abs(length(vec2f(ax-3.1,(lp.z+1.6)*1.3))-1.35))*smoothstep(.3,.45,c.r);var back=mix(vec3f(.050,.055,.058),vec3f(.092,.088,.076),c.r);back=mix(back,vec3f(.52,.49,.41),sh*.8);back=mix(back,vec3f(.30,.115,.040),smoothstep(.50,.64,c2.g*.5+c.g*.5)*.8);
  let gill=smoothstep(.62,.86,abs(fract(lp.z*1.45)-.5)*2.)*step(ax,3.4)*step(1.5,ax)*step(abs(lp.z+.4),2.2);var bel=mix(vec3f(.21,.205,.185),vec3f(.115,.110,.098),smoothstep(.45,.60,c.g));bel=mix(bel,vec3f(.27,.115,.045),smoothstep(.54,.66,c2.r)*.7);bel*=1-.8*gill;
  q.c=mix(bel,back,b)*(1-.6*sat(l));q.h=-.05*sat(l)-.08*gill*(1-b);q.r=.42+.25*c2.b;q.me=.40;
  // 翼の骨組み: 根元から先へ走る桁と、桁をつなぐ肋。面に陰を付ける
  let rb=band(ax/1.15,.06,D*.0016);let sp=max(band(lp.z/1.05-ax*.30,.07,D*.0016),0.);q.h+=(.10*rb+.13*sp)*(1-b*.55);q.c*=mix(1.,.66+.5*max(rb,sp),.75);q.c*=.62+.5*smoothstep(8.5,2.,ax);
  // 翼の先: 3本の細い灯り
  let ed=smoothstep(7.7,7.8,ax)*smoothstep(.62,.80,abs(fract(ax*2.2)-.5)*2.);q.c=mix(q.c,vec3f(1.,.50,.14),ed);q.em=ed*3.2;}
 case 11:{q.c=vec3f(1.,.50,.13);q.em=1.6+13.*t.z;}
 case 27:{let g=smoothstep(.55,.75,abs(fract((lp.x+lp.z)*1.7)-.5)*2.);q.c=mix(vec3f(.05,.045,.04),vec3f(1.,.50,.13),g);q.em=g*(1.2+11.*t.z);q.r=.5;}
 case 12:{ // 潜水艦の装甲: 目地・溶接・吃水の印・錆
  let l=max(band(uv.x/4.6+.38,.006,D*.0003),band(uv.y*3.+.1,.004,D*.0002));let c=nk(vec2f(lp.z*.8+lp.x*.4,lp.y)*.06,D,.06);let c2=nk(vec2f(lp.z+lp.x,lp.y)*.31,D,.31);let s=nk(vec2f((lp.z+lp.x)*.33,lp.y*.028),D,.33);q.c=mix(vec3f(.135,.140,.132),vec3f(.205,.205,.185),smoothstep(.35,.7,c.g))*(.8+.4*c2.r);q.c=mix(q.c,vec3f(.23,.070,.040),smoothstep(-1.4,-1.7,lp.y)*.85);q.c=mix(q.c,vec3f(.27,.115,.045),smoothstep(.53,.68,s.g*.6+c2.g*.4)*.75);q.c=mix(q.c,vec3f(.42,.40,.30),smoothstep(.60,.70,c2.b*.6+c.r*.4)*.6);q.c*=1-.5*sat(l);q.h=-.05*sat(l)+.03*c2.r;q.r=.52+.2*c2.g;q.me=.30;}
 case 13:{q.c=vec3f(1.,.56,.16);q.em=.9+22.*t.z;}
 case 14:{let c=nk(vec2f(lp.x+lp.z,lp.y)*.13,D,.13);q.c=mix(vec3f(.045,.047,.046),vec3f(.19,.085,.036),smoothstep(.5,.66,c.g)*.8);q.r=.66;q.me=.3;}
 case 15:{q.c=vec3f(.50,.33,.13);q.r=.34;q.me=.8;}
 case 16:{let b=step(abs(uv.x+1.7),.35);q.c=mix(vec3f(.24,.235,.21),vec3f(.60,.33,.05),b);q.r=.4;q.me=.35;}
 case 17:{q.c=vec3f(1.,.42,.08);q.em=7.+9.*pow(.5+.5*sin(tm*16.),3.);}
 case 25,28:{let c=nk(vec2f(uv.x*2.6,lp.y*.21),D,.21);let b=step(abs(lp.y),.62);q.c=mix(vec3f(.17,.15,.12),vec3f(.25,.10,.04),smoothstep(.45,.62,c.g));q.c=mix(q.c,select(vec3f(.62,.36,.05),vec3f(.82,.82,.76),m==25),b*(1-smoothstep(.58,.66,c.r)*.8));q.r=.6;q.me=.3;q.h=.03*c.r;}
 case 18:{ // 門番の外殻: 厚い板・びょう・錆だれ・殻
  let pu=vec2f(uv.x,lp.y);let l=max(band(pu.x/9.4,.012,D*.00018),band(pu.y/7.1+.3,.013,D*.00020));let rv=smoothstep(.34,.26,length(fract(pu/1.18)-.5))*max(band(pu.x/9.4,.10,.02),band(pu.y/7.1+.3,.13,.02))*(1-smoothstep(150.,330.,D));let id=h21(floor(vec2f(pu.x/9.4+.5,pu.y/7.1+.8)));let c=nk(pu*.021,D,.021);let c2=nk(pu*.12,D,.12);let s=nk(vec2f(pu.x*.12,pu.y*.009),D,.12);q.c=mix(vec3f(.175,.178,.165),vec3f(.255,.245,.205),id)*(.72+.5*c2.r);q.c=mix(q.c,vec3f(.30,.130,.050),smoothstep(.50,.66,s.g*.55+c.g*.45)*.85);q.c=mix(q.c,vec3f(.125,.050,.026),smoothstep(.60,.70,c2.g)*.6);let en=smoothstep(.57,.64,c.r*.5+c2.b*.5);q.c=mix(q.c,mix(vec3f(.46,.41,.30),vec3f(.50,.27,.11),c2.g),en*.85);q.c*=1-.62*sat(l);q.h=-.16*sat(l)+.10*rv+en*.22*c2.b;q.r=mix(.55,.92,en);q.me=.25*(1-en);let hot=t.z*.0;q.em=hot;
  let bk=smoothstep(.34,.62,t.y+dentN(lp)*.5-.12)*smoothstep(.46,.50,nk(pu*.06,D,.06).r)*step(.35,t.y);q.c=mix(q.c,vec3f(.028,.018,.014),bk*.7);}
 case 19:{let k=step(.12+t.y*.75,h21(vec2f(uv.x*31.,1.)))*(1-t.z);q.c=mix(vec3f(.02),vec3f(1.,.60,.22),k);q.em=k*(4.6+1.2*sin(tm*2.+uv.x*40.));}
 case 20:{let v=normalize(F.cam.xyz-W);let c=nk(vec2f(lp.x+lp.z*.4,lp.y)*.09+vec2f(tm*.05,-tm*.13),D,.09);let f=sat(dot(n0,v));q.c=mix(vec3f(1.,.30,.05),vec3f(1.,.80,.48),pow(f,2.)*(.6+.6*c.r));q.em=(2.+10.*c.g*c.g*2.)*(.15+t.z)+30.*t.w;}
 case 21:{let c=nk(vec2f(lp.x*2.+lp.z*2.,lp.y*2.+t.w),D,.6);let c2=nk(vec2f(lp.x-lp.z,lp.y)*.6+t.w,D,.4);q.c=mix(vec3f(.150,.150,.138),vec3f(.265,.115,.046),smoothstep(.42,.62,c.g*.5+c2.g*.5));q.c=mix(q.c,vec3f(.46,.41,.30),smoothstep(.60,.68,c.r)*.7);q.r=.6;q.me=.3;q.h=.1*c.r;q.c*=mix(1.,.35,t.y);}
 case 22:{ // 関節の膜: やわらかい所。暖かく透ける
  let c=nk(vec2f(uv.x*3.,lp.y*.30)+vec2f(0.,tm*.05),D,.8);let v=normalize(F.cam.xyz-W);let f=sat(dot(n0,v));q.c=mix(vec3f(.62,.24,.055),vec3f(.95,.62,.24),c.r*f);q.em=(.5+3.2*c.g*(.4+.6*f))*t.z*(1+.35*sin(tm*3.+t.w));q.r=.32;q.tr=.8;q.c*=mix(1.,.10,t.y);}
 case 23:{let c=nk(vec2f(lp.x+lp.z,lp.y)*.4,D,.4);q.c=mix(vec3f(.36,.34,.28),vec3f(.20,.09,.04),smoothstep(.42,.62,c.g));q.r=.42;q.me=.5;}
 case 24:{let c=nk(vec2f(lp.x+lp.z,lp.y)*.5+t.w,D,.4);q.c=mix(vec3f(.13,.075,.045),vec3f(.40,.36,.26),smoothstep(.52,.64,c.r));q.r=.85;q.h=.05*c.g;}
`;
export const FLASH=`if(i.m>=10&&i.m<50&&i.m!=29&&t.x>0.){let fz=pow(1-sat(dot(n,v)),2.);let l0=lum(q.c);q.c=mix(q.c,vec3f(1.,.70,.38)*(.22+2.*l0),sat(t.x)*.65);q.em=max(q.em,t.x*(.16+.62*sat(n.y*.6+.4)+1.7*fz)*(.45+2.4*l0));}`; // 当たった光。元の明暗と縁を残す(一色の板にしない)
