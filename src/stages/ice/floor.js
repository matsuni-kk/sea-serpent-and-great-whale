// 床と谷の大きな見せ場: 融け水の川・岩の筋・雪上車の跡・巨大な骨の門・雪崩の跡・洞の柱
import{Kit,rx,ry,rz}from'../../kit.js';import{rng,norm,cross,sub,add,mul,lerp,sat,smooth}from'../../math.js';import{M,cry,chunk,lump,horn}from'./form.js';import{LIPS}from'./slope.js';import{at,place,faceAt,roof,ROOF,river,WATER,Z0}from'./plan.js';
export function floors(F,m,top,out,LAMPS){let W;const T_=F.newCol(),fl_=(s,l)=>{let v=-14;const p=place(m,s,l,0);F.column(p[0],p[2],T_);while(v>-80&&F.density(p[0],p[1]+v,p[2],T_)>0)v-=.8;return p[1]+v};
 // 川の水面。流れの向きを uv.y に持たせる
 for(let a=3680;a<7950;a+=430){W=new Kit();const P=[];for(let s=a;s<=Math.min(7952,a+430);s+=6)P.push(s);const b=W.n;P.forEach((s,i)=>{const r=river(s),q=at(m,s),y=q.y-q.c+r.f-WATER-(1-r.k)*3;for(const e of[-1,-.5,0,.5,1]){const p=place(m,s,r.c+e*9.5,0);W.vert([p[0],y,p[2]],[0,1,0],M.water,e,s)}});for(let i=0;i<P.length-1;i++)for(let j=0;j<4;j++){const o=b+i*5+j;W.tri(o,o+1,o+5);W.tri(o+1,o+6,o+5)}out(W,1900)}
 // 岸の氷のかけらと、岩の筋(氷河が運んだ石の列)
 {const R=rng(207);let c=0;W=new Kit();const put=(s,l,r,mt)=>{const p=place(m,s,l,0),y=top(p[0],p[2]);(mt===M.snow?lump:chunk)(W,[p[0],y+r*.18,p[2]],[r*(.8+R()*.6),r*(.55+R()*.5),r*(.7+R()*.6)],mt,R);if(++c%420===0){out(W,900);W=new Kit()}};
  for(let s=3720;s<16460;s+=2.1){const v=river(s),w=at(m,s).w;if(v.k>.5&&R()<.62)put(s,v.c+(R()<.5?-1:1)*(8.6+R()*R()*7),.25+R()*R()*1.5,R()<.45?M.rock:R()<.5?M.firn:M.snow);
   const z2=s>8000&&s<11700,l=z2?-(w*.30)+7*Math.sin(s/140):s>11700?9*Math.sin(s/120)+4*Math.sin(s/37):v.c+(v.c>0?-1:1)*(27+5*Math.sin(s/90));if(Math.abs(l)<w-6&&Math.sin(s/210)+Math.sin(s/77)*.5>-.55)for(let j=0;j<(R()<.5?2:1);j++)put(s+R()*2,l+(R()-.5)*(4+7*R()),.22+R()*R()*R()*2.3,M.rock)}out(W,900)}
 // 雪上車の跡
 {const strip=(s0,s1,fn)=>{W=new Kit();for(const e of[-1.15,1.15]){const b=W.n;let n=0;for(let s=s0;s<=s1;s+=2.4,n++)for(const h of[-.42,.42]){const p=place(m,s,fn(s)+e+h,0);W.vert([p[0],top(p[0],p[2])+.22,p[2]],[0,1,0],M.track,h>0?1:0,s)}for(let i=0;i<n-1;i++){const o=b+i*2;W.tri(o,o+1,o+2);W.tri(o+1,o+3,o+2)}}out(W,900)};
  strip(4080,4290,s=>8+9*Math.sin(s/60)+(s-4080)*.05);strip(4330,5000,s=>18+14*Math.sin(s/95));for(const a of[8080,8900,9700,10500])strip(a,a+800,s=>-12+10*Math.sin(s/110)+5*Math.sin(s/41));strip(8300,9100,s=>6+8*Math.sin(s/83))}
 // 川を渡る小さな橋。基地の前
 {const s=4215,r=river(s),q=at(m,s),y=q.y-q.c+r.f+1.6;W=new Kit();const P=(a,l,h)=>{const p=place(m,s+a,r.c+l,0);return[p[0],y+h,p[2]]};for(const e of[-1.4,1.4]){W.rod(P(e,-14,0),P(e,14,0),.28,M.st,6);W.rod(P(e,-14,1.4),P(e,14,1.4),.07,M.st,4);for(let l=-14;l<=14;l+=2.8)W.rod(P(e,l,0),P(e,l,1.4),.07,M.st,3)}for(let l=-13.6;l<14;l+=.9)W.rod(P(-1.5,l,.3),P(1.5,l,.3),.20,M.hull,4);for(const l of[-14,14])for(const e of[-1.6,1.6]){W.rod(P(e,l,-3),P(e,l,3.6),.14,M.st,5);W.lathe(P(e,l,3.6),[0,1,0],[[0,.36],[.7,.36],[.9,0]],M.lamp,8)}out(W,1300);LAMPS.push(P(0,-14,4),P(0,14,4))}
 // 巨大な骨: 背骨の下を、肋の間をくぐって飛び、あごの骨の門を抜ける
 {const R=rng(331),V=s=>60+5*Math.sin((s-5700)/420*3.1),A=(s,l,v)=>place(m,s,l,v);W=new Kit();
  for(let i=0,s=5690;s<6090;s+=9.6,i++){const v=V(s),k=smooth(5680,5790,s),r=1.5+2.3*k,a=A(s-3.7,0,v),b=A(s+3.7,0,v),d=norm(sub(b,a));W.lathe(a,d,[[0,r*.7],[.5,r*1.12],[1.6,r*.86],[5.8,r*.86],[6.9,r*1.12],[7.4,r*.7]],M.bone,11);horn(W,[A(s,0,v+r*.6),A(s-1.5,0,v+r*1.9),A(s-4.2,0,v+r*3.4)],u=>r*(.62-.40*u),M.bone,7);for(const e of[-1,1])horn(W,[A(s,e*r*.6,v),A(s-.8,e*r*1.9,v-.5),A(s-1.6,e*r*3,v-1.8)],u=>r*(.48-.30*u),M.bone,7)}
  for(let i=0,s=5800;s<6062;i++,s+=13+R()*R()*24)for(const e of[-1,1]){const w=at(m,s).w+3.5,v0=V(s)-2,g=1-.30*Math.abs(s-5925)/140,q=R(),th=.62+.75*R(),ln=(R()-.5)*16;if(q<.17){// 抜けて床に落ちた骨
    const p=A(s+R()*12,e*(20+R()*18),0),y=top(p[0],p[2]),an=R()*3,L=[];for(let j=0;j<=9;j++){const t=j/9*1.9;L.push([p[0]+Math.cos(an)*(t-1)*17,y+.6+Math.sin(t/1.9*3.1416)*(4+R()*.3),p[2]+Math.sin(an)*(t-1)*17])}horn(W,L,u=>2.2*th*(1-.5*u),M.bone,8);continue}
   const cut=q<.42?.36+R()*.36:1,P=[],bw=(R()-.5)*.09,bp=R()*6;for(let j=0;j<=22;j++){const u=j/22*cut,t=u*2.62,x=Math.pow(Math.abs(Math.sin(t)),.52)*w*(.95+bw*Math.sin(u*3.4+bp)*u),y=v0-(1-Math.cos(t))*(v0+34)*.54*g;P.push(A(s-9*u*u-3+ln*u+1.4*bw*20*Math.sin(u*4.1+bp)*u,e*Math.max(x,3),y))}horn(W,P,u=>3.0*th*(1-.58*u*cut)*(1-.3*smooth(0,.12,.12-u)),M.bone,9);
   if(R()<.5)for(let j=5;j<20;j+=2+(R()*4|0)){const p=P[j];cry(W,p,[0,-1,0],1+R()*R()*7,.2+R()*.2,M.ice,R,5,.3)}}
  out(W,2400);W=new Kit();
  // あごの骨。左右から立ち上がり、頭の上で合わさる
  {const s=6112,w=at(m,s).w;for(const e of[-1,1]){const P=[];for(let j=0;j<=16;j++){const u=j/16;P.push(A(s+16*Math.sin(u*3.1),e*(w+5)*Math.pow(Math.cos(u*1.52),.62)+e*.6,-at(m,s).c-5+(at(m,s).c+76)*Math.pow(u,.82)))}horn(W,P,u=>4.6*(1-.58*u),M.bone,11);for(let j=2;j<9;j++){const p=P[j],q=P[j+1];horn(W,[p,add(p,mul(norm(sub(A(s,0,-20),p)),4.8)),add(p,add(mul(norm(sub(A(s,0,-20),p)),8),[0,2.4,0]))],u=>1.15*(1-.92*u),M.bone,7)}}}
  out(W,2600)}
 // 雪崩が落ちた跡: 斜面の下に広がる雪の塊
 {const R=rng(93);for(const s0 of LIPS){W=new Kit();for(let i=0;i<120;i++){const t=Math.pow(R(),.7),l=lerp(128,40,t),s=s0-30+(R()-.5)*(34+92*t),r=.5+R()*R()*3*(.5+t),p=place(m,s,l,0),y=top(p[0],p[2]);if(R()<.86)lump(W,[p[0],y+r*.18,p[2]],[r*(.8+R()*.6),r*(.55+R()*.4),r*(.8+R()*.6)],M.snow,R);else chunk(W,[p[0],y+r*.2,p[2]],[r*(.6+R()*.4),r*(.5+R()*.4),r*(.6+R()*.4)],M.firn,R)}out(W,1600)}}
 // 雪崩に押し流された索道の柱とゴンドラ、折れた木、裂けた柵。雪の塊に半分うまる
 {const R=rng(149);for(const[s0,l0,sd]of[[9318,30,1],[10330,-24,-1],[11180,33,1]]){W=new Kit();const G=(s,l,h)=>{const p=place(m,s,l,0);return[p[0],top(p[0],p[2])+h,p[2]]};
  const a=G(s0-6,l0+6,-1.5),b=G(s0+19,l0-9*sd,10.5),d=sub(b,a),x=norm(cross(d,[0,1,0])),y=norm(cross(x,d)),q=(u,e,f,w)=>add(add(a,mul(d,u)),add(mul(x,e*w),mul(y,f*w)));
  for(const e of[-1,1])for(const f of[-1,1])W.rod(q(0,e,f,2.1),q(1,e,f,.6),.20,M.st,6);for(let i=0;i<8;i++){const u=i/8,v=(i+1)/8,w=2.1-1.5*u,z=2.1-1.5*v;for(const e of[-1,1]){W.rod(q(u,-1,e,w),q(v,1,e,z),.08,M.st,4);W.rod(q(u,1,e,w),q(v,-1,e,z),.08,M.st,4);W.rod(q(u,e,-1,w),q(v,e,1,z),.08,M.st,4);W.rod(q(u,e,1,w),q(v,e,-1,z),.08,M.st,4)}}
  W.rod(q(1,-1,0,4.4),q(1,1,0,4.4),.34,M.st,6);W.lathe(add(b,[0,.5,0]),[0,1,0],[[0,.45],[1,.45],[1.2,0]],M.lamp,8);LAMPS.push(add(b,[0,1.6,0]));
  // 垂れて切れた綱
  for(const e of[-1,1]){const P=[],o=q(1,e,0,4.2),g=G(s0+44,l0-16*sd+e*7,.2);for(let i=0;i<=9;i++){const u=i/9;P.push([lerp(o[0],g[0],u),lerp(o[1],g[1],u)-7*u*(1-u)*(e>0?1:.5),lerp(o[2],g[2],u)])}W.pipe(P,.11,M.st,4)}
  // 落ちたゴンドラ2つ。窓はまだ点いている
  for(const[ds,dl,an,tl]of[[31,-14*sd,.7,.42],[-13,-7*sd,2.3,-.62]]){const c=G(s0+ds,l0+dl,1.5),T=v=>ry(an)(rz(tl)(rx(tl*.4)(v))),P=v=>add(T(v),c);W.cb(c,[3.1,2.3,2.1],M.red,.5,T);W.cb(P([0,2.45,0]),[2.7,.2,1.8],M.snow,.1,T);for(const e of[-1,1])for(const u of[-1.75,0,1.75])W.cb(P([u,.55,e*2.13]),[.72,.75,.05],M.lamp,0,T);W.rod(P([0,2.4,0]),P([.6,6.2,.4]),.16,M.st,5);LAMPS.push(add(c,[0,4.2,0]))}
  // 折れた木と、裂けた柵
  for(let i=0;i<13;i++){const s=s0-26+R()*78,l=l0+(R()-.5)*32,c=G(s,l,.3),v=norm([R()-.5,.10+R()*.35,R()-.5]),L=5+R()*8;W.rod(c,add(c,mul(v,L)),.20+R()*.14,M.hull,5);for(let j=0;j<5;j++){const o=add(c,mul(v,L*(.25+.15*j)));W.rod(o,add(o,mul(norm([R()-.5,.2+R()*.6,R()-.5]),1+R()*1.6)),.07,M.hull,3)}}
  for(let i=0;i<26;i++){const r=.8+R()*R()*3.4,c=G(s0-30+R()*74,l0+(R()-.5)*30,0);lump(W,[c[0],c[1]+r*.10,c[2]],[r*(.9+R()*.6),r*(.55+R()*.4),r*(.9+R()*.6)],M.snow,R)}out(W,1700)}}
 // 斜面から突き出した岩場。雪崩の通り道は空ける
 {const R=rng(173);let c=0;W=new Kit();for(let s=8060;s<11720;s+=46+R()*44){const near=LIPS.some(q=>Math.abs(s-q)<78);for(let j=0;j<2;j++){const l=(j?178+R()*70:106+R()*44)+(near?70:0),g=3+(R()*5|0),h0=3+R()*R()*11;for(let i=0;i<g;i++){const k=i?.35+R()*.45:1,p=place(m,s+(R()-.5)*h0*3.2,l+(R()-.5)*h0*2.6,0),y=top(p[0],p[2]),h=h0*k;if(!isFinite(y))continue;if(i%2)chunk(W,[p[0],y+h*.10,p[2]],[h*(.55+R()*.4),h*(.8+R()*.5),h*(.55+R()*.4)],M.rock,R);else cry(W,[p[0],y-h*.5,p[2]],norm([(R()-.5)*.7,1,(R()-.5)*.7]),h*(1.5+R()*.9),h*(.55+R()*.35),M.rock,R,6+(R()*2|0),.45);if(++c%130===0){out(W,2600);W=new Kit()}}}}out(W,2600)}
 // 洞の柱: 床から立つ太い氷と、天井から下がる太いつらら。磨かれた壁の前には置かない
 {const R=rng(57);for(const[a,b]of ROOF){if(b-a<200)continue;W=new Kit();for(let s=a+30;s<b-20;s+=15+R()*22)for(const e of[-1,1]){if(faceAt(s,e,8))continue;const g=at(m,s),l=e*(g.w-1+R()*4),p=place(m,s,l,0),y=fl_(s,e*(g.w-5))-3;cry(W,[p[0],y,p[2]],norm([(R()-.5)*.12,1,(R()-.5)*.12]),16+R()*R()*52,2.4+R()*4,M.big,R,7,.6);if(R()<.6)cry(W,[p[0]+R()*4,y,p[2]+R()*4],norm([(R()-.5)*.3,1,(R()-.5)*.3]),7+R()*14,1.3+R()*1.8,M.big,R,6,.6);const t=place(m,s+R()*8,e*(g.w-10-R()*20),66+R()*9);cry(W,t,[0,-1,0],10+R()*19,1.0+R()*1.6,M.big,R,7,.5)}out(W,1300)}}}
