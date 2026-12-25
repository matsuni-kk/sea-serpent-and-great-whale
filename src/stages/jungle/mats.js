// 機械の材質。甲虫の殻・樹皮に化けた装甲・真鍮・炉
const MAT=/*wgsl*/`
fn junM(m:i32,i:VO,n0:vec3f)->Q2{var q:Q2;q.n=n0;q.r=.5;q.ao=1.;q.c=vec3f(.4);let uv=i.uv;let W=i.w;let L=i.lp;let sd=i.t.y;let k=max(i.t.x-1.,0.);let V=normalize(F.cam.xyz-W);let nv=sat(abs(dot(n0,V)));
 let a=nz(L.xz*.31+sd*3.);let b=nz(L.zy*1.1+sd*7.);let d=nz(L.xy*3.3+sd);
 switch m{
 case 120:{ // 殻: 深い緑銅。見る角度で色が転び、縁は擦れて地金が出る
  let g=smoothstep(.36,.62,a.r*.6+b.g*.4);q.c=mix(vec3f(.060,.038,.020),vec3f(.120,.070,.024),g);q.c=mix(q.c,vec3f(.020,.075,.050),pow(1-nv,1.6)*.8);q.c=mix(q.c,vec3f(.30,.21,.12),smoothstep(.60,.70,b.r*.55+d.g*.45)*.55);q.me=.62;q.r=.20+.26*b.b;let l=line_(uv.x*.5,.03);q.c*=1-.5*l;q.n=bump(n0,W,-l*.03+b.g*.03);}
 case 121:{ // 関節の濃い鋼
  q.c=vec3f(.040,.038,.036)*(.6+.9*b.g);q.me=.75;q.r=.30+.3*a.r;let l=line_(uv.y,.05);q.c*=1-.5*l;}
 case 122:{ // 目・急所。琥珀の光
  q.c=vec3f(1.,.36,.05);q.em=(1.6+9.*i.t.z)*(.75+.25*d.r)+k*8.;q.r=.2;}
 case 123:{ // 樹皮に化けた装甲
  let t=triS(4,L*.45+sd,i.ln,.35);let mo=triS(3,L*.7+sd,i.ln,.35);q.c=t.rgb*1.25;q.r=.86;let u=smoothstep(.35,.62,n0.y*.7+a.g*.6-.05);q.c=mix(q.c,mo.rgb,u*.9);q.n=bump(n0,W,t.w*.22);q.ao=mix(.45,1.,t.w);}
 case 124:{ // 枯れ葉の羽
  let y=uv.y;let x=uv.x;let ve=smoothstep(.36,.5,abs(fract(y*6.-abs(x)*1.4)-.5));let rib=1-smoothstep(.03,.10,abs(x));q.c=mix(vec3f(.20,.105,.035),vec3f(.33,.20,.065),a.r*.7+.3*y)*(1-.35*ve)*(1+.6*rib);q.tr=.8;q.r=.6;}
 case 125:{ // 真鍮
  let w=smoothstep(.45,.65,a.g*.5+b.r*.5);q.c=mix(vec3f(.46,.27,.085),vec3f(.11,.085,.050),w);q.me=.85;q.r=.26+.30*w;}
 case 126:{ // 炉。溶けた光が中で回る
  let t=F.cam.w;let e=nz(L.xy*.05+vec2f(t*.10,-t*.07));let g=nz(L.xy*.16-vec2f(t*.21,t*.05));let h=smoothstep(.30,.72,e.r*.6+g.g*.4);q.c=mix(vec3f(1.,.14,.015),vec3f(1.,.62,.22),h);q.em=(.8+13.*i.t.z)*(.35+1.2*h)+k*6.;q.r=.4;}
 case 127:{ // 綿毛
  q.c=vec3f(.72,.67,.56)*(.8+.3*uv.y);q.tr=.9;q.r=.95;}
 default:{q.c=vec3f(.14,.10,.06)*(.7+.6*a.r);q.r=.8;} // 128 木の芯
 }
 if(k>.02&&m!=122&&m!=126){let r=pow(1-nv,1.5);q.c=mix(q.c,vec3f(1.,.56,.22),sat(k*(.20+.6*r)));q.em=max(q.em,k*(.25+2.2*r));}
 // 火がついた物
 if(i.t.w>.01){let nb=textureSampleLevel(tVol,sR,L*.09+sd,0.);let f=sat(i.t.w*1.5-nb.g*.7);q.c=mix(q.c,vec3f(.03,.02,.015),f);let e=i.t.w*smoothstep(.42,.62,nb.r+.08*sin(F.cam.w*9.+nb.b*20.));if(e>.05){q.em=max(q.em,e*9.);q.c=mix(vec3f(1.,.11,.012),vec3f(1.,.48,.11),e);}}
 return q;}
`;
export const MATS=(c,rep)=>{c=rep(c,'@fragment fn fs(i:VO)->GO{',MAT+'@fragment fn fs(i:VO)->GO{');const a='else if(m>=80){let q=mat2(m,i,n);';return rep(c,a,'else if(m>=120||(m>=-9&&m<0&&i.t.x>-1.)){let q=junM(m,i,n);c=q.c;n=q.n;r=q.r;me=q.me;em=q.em;ao=q.ao;tr=q.tr;id=.2;}\n '+a)};
