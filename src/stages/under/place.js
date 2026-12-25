// 岩に物を据えるための道具。岩の面を探す・航路の向きにそろえる・区切りごとに形をまとめる
import{Kit}from'../../kit.js';import{at}from'../track.js';import{norm,cross,add,sub,mul,mad,dot,rng}from'../../math.js';
export class Place{
 constructor(F,far=1500,step=300){this.F=F;this.C=F.course;this.m=F.course.main;this.col=F.newCol();this.B=new Map();this.far=far;this.step=step}
 D(p){const c=this.col;this.F.column(p[0],p[2],c);return this.F.density(p[0],p[1],p[2],c)}
 fr(s){const a=at(this.m,s);return{o:[a.x,a.y,a.z],f:[a.hx,0,a.hz],r:[-a.hz,0,a.hx],w:a.w,c:a.c}}
 P(s,l=0,v=0){const a=at(this.m,s);return[a.x-a.hz*l,a.y+v,a.z+a.hx*l]}
 nrm(p,e=2){const d=this.D(p);return norm([this.D([p[0]+e,p[1],p[2]])-d,this.D([p[0],p[1]+e,p[2]])-d,this.D([p[0],p[1],p[2]+e])-d])}
 // 飛ぶ線の(l,v)から角度g(0=右 90=上)へ進んで岩に当たる所
 hit(s,g,l=0,v=0,max=220,from=4){const q=this.fr(s),a=g*Math.PI/180,d=add(mul(q.r,Math.cos(a)),[0,Math.sin(a),0]),o=this.P(s,l,v);return this.ray(o,d,max,from)}
 ray(o,d,max=220,from=0){let r=from;for(;r<max;r+=3){if(this.D(mad(o,d,r))<0)break}if(r>=max)return null;let a=r-3,b=r;for(let i=0;i<5;i++){const c=(a+b)/2;this.D(mad(o,d,c))<0?b=c:a=c}const p=mad(o,d,a);return{p,r:a,n:this.nrm(mad(p,d,-1.5))}}
 // 区切り s の箱(同じ距離で消える物どうしを1つにする)
 K(s,far=this.far){const k=Math.floor(s/this.step)+':'+far;let q=this.B.get(k);if(!q)this.B.set(k,q={K:new Kit(),far});return q.K}
 out(){return[...this.B.values()].filter(q=>q.K.i.length).map(q=>({...q.K.out(),far:q.far}))}
 // (s,l,v)に置いた作業場。内側の座標は x=右 y=上 z=進む向き
 site(s,l,v,{yaw=0,far,pitch=0}={}){return new Site(this,this.K(s,far),this.P(s,l,v),this.fr(s),yaw,pitch)}
 siteAt(s,p,r,u,far){const S=Object.create(Site.prototype);S.k=this.K(s,far);S.o=p;S.u=u;S.r=r;S.f=cross(u,r);return S}}
export class Site{
 constructor(pl,k,o,q,yaw,pitch){const c=Math.cos(yaw),s=Math.sin(yaw);this.k=k;this.o=o;this.r=add(mul(q.r,c),mul(q.f,-s));this.f=add(mul(q.f,c),mul(q.r,s));this.u=[0,1,0];if(pitch){const cp=Math.cos(pitch),sp=Math.sin(pitch),f=this.f;this.f=add(mul(f,cp),[0,sp,0]);this.u=add(mul(f,-sp),[0,cp,0])}}
 W(p){return[0,1,2].map(i=>this.o[i]+this.r[i]*p[0]+this.u[i]*p[1]+this.f[i]*p[2])}
 N(v){return[0,1,2].map(i=>this.r[i]*v[0]+this.u[i]*v[1]+this.f[i]*v[2])}
 box(c,h,m,b=.05,rot){this.k.cb(this.W(c),h,m,b,rot?v=>this.N(rot(v)):v=>this.N(v));return this}
 rod(a,b,r,m,seg=7,cap=true){this.k.rod(this.W(a),this.W(b),r,m,seg,cap);return this}
 lathe(c,ax,prof,m,seg=16){this.k.lathe(this.W(c),this.N(ax),prof,m,seg);return this}
 // 角材を a から b へ。w=太さ
 beam(a,b,w,m,h=w){const A=this.W(a),B=this.W(b),d=norm(sub(B,A)),x=norm(cross(d,Math.abs(d[1])>.9?this.f:[0,1,0])),y=cross(x,d),L=Math.hypot(...sub(B,A))/2;this.k.cb(mul(add(A,B),.5),[w/2,h/2,L],m,.04,v=>[0,1,2].map(i=>x[i]*v[0]+y[i]*v[1]+d[i]*v[2]));return this}
 // トラス: a→b に沿った2本の弦と斜材
 truss(a,b,h,m,n=8,r=.22){const V=(t,k)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t+(i===1?k*h:0));this.beam(a,b,r*2,m);this.beam(V(0,1),V(1,1),r*2,m);for(let i=0;i<=n;i++){this.beam(V(i/n,0),V(i/n,1),r*1.4,m);if(i<n)this.beam(V(i/n,i%2),V((i+1)/n,1-i%2),r*1.2,m)}return this}
 // たるんだ綱
 sag(a,b,d,r,m,n=10,seg=4){let q=a;for(let i=1;i<=n;i++){const t=i/n,p=[0,1,2].map(k=>a[k]+(b[k]-a[k])*t-(k===1?d*4*t*(1-t):0));this.rod(q,p,r,m,seg,false);q=p}return this}}
// 不ぞろいな岩の円すい(つらら石・石筍・転石)。ax=伸びる向き uv.x=根元の暗がり
export function cone(K,p,ax,L,r,R,{m=36,seg=8,ring=6,tip=.04,bulge=.9,base=.34}={}){const d=norm(ax),x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x),b=K.n,ph=R()*6,w=[...Array(seg)].map(()=>.80+R()*.42),lean=[(R()-.5)*.12,(R()-.5)*.12];
 for(let j=0;j<=ring;j++){const t=j/ring,q=r*(tip+(1-tip)*Math.pow(1-t,bulge))*(1+.16*Math.sin(t*19+ph)*(1-t));for(let i=0;i<=seg;i++){const a=i/seg*6.28318+ph,k=q*(1+(w[i%seg]-1)*(1-t*.4)),C=Math.cos(a),S=Math.sin(a);K.vert([0,1,2].map(c=>p[c]+d[c]*L*t+x[c]*(C*k+lean[0]*L*t*t)+y[c]*(S*k+lean[1]*L*t*t)),norm([0,1,2].map(c=>x[c]*C+y[c]*S+d[c]*r/L*.8)),m,base+(1-base)*Math.min(1,t*2.2),t*L)}}
 for(let j=0;j<ring;j++)for(let i=0;i<seg;i++){const a=b+j*(seg+1)+i,c=a+1,e=a+seg+1,f=e+1;K.i.push(a,c,e,c,f,e)}}
// 角ばった転石
export function lump(K,p,n,r,R,m=36){const d=norm(n),x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x),seg=7,Q=[],ph=R()*6,sq=[.75+R()*.6,.75+R()*.6];for(let j=0;j<5;j++){const t=j/4,e=[.95,1.05,.86,.52,.12][j],h=[-.35,.12,.52,.82,.92][j],row=[];for(let i=0;i<seg;i++){const a=i/seg*6.28318+ph,k=r*e*(.78+R()*.44);row.push([0,1,2].map(c=>p[c]+d[c]*r*(h+(R()-.5)*.16)+x[c]*Math.cos(a)*k*sq[0]+y[c]*Math.sin(a)*k*sq[1]))}Q.push(row)}
 for(let j=0;j<4;j++)for(let i=0;i<seg;i++){const a=Q[j][i],b=Q[j][(i+1)%seg],c=Q[j+1][(i+1)%seg],e=Q[j+1][i];const u=.40+.60*Math.min(1,j/2),u2=.40+.60*Math.min(1,(j+1)/2);K.face([a,b,c],m,[[u,0],[u,r],[u2,r]]);K.face([a,c,e],m,[[u,0],[u2,r],[u2,0]])}}
// 水晶の柱。uv.y=根元0→先1 uv.x=2×番号+面の中の横位置0→1(縁を光らせるため)
export function shard(K,p,ax,L,r,R,m=123){const d=norm(ax),x=norm(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),y=cross(d,x),ph=R()*6,q=R(),at_=(t,k,i)=>{const a=i/6*6.28318+ph;return[0,1,2].map(c=>p[c]+d[c]*L*t+(x[c]*Math.cos(a)+y[c]*Math.sin(a))*r*k)},tp=.72+R()*.14,off=[0,1,2].map(c=>p[c]+d[c]*L+(x[c]*(R()-.5)+y[c]*(R()-.5))*r*.6);
 for(let i=0;i<6;i++){const a=at_(-.08,.82,i),b=at_(-.08,.82,i+1),c=at_(tp,1,i+1),e=at_(tp,1,i);const k0=m===32?i:Math.floor(q*60),g=k0*2,h=g+1;K.face([a,b,c,e],m,[[g,0],[h,0],[h,tp],[g,tp]]);K.face([e,c,off],m,[[g,tp],[h,tp],[g+.5,1]])}}
export{rng};
