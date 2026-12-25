// 題名画面の見本と検査で使う自動の手。照準を動かす速さ・気づく遅さ・狙いのずれ・避け方で腕前を変える
// sp=照準の速さ th=考え直す間隔 er=狙いのずれ av=弾を避ける割合 rt=気づく遅さ ch=溜め撃ち ro=回避で受ける割合 lp=宙返り bm=ビーム cl=光を押し返しに行く割合 ms=ミサイルを使う割合
export const SKILL={初めて:{sp:1.0,th:.5,er:.16,av:0,rt:.9,ch:0,ro:0,lp:0,bm:.1,cl:0,ms:.15},下手:{sp:1.3,th:.36,er:.11,av:.35,rt:.6,ch:.15,ro:.1,lp:.15,bm:.3,cl:.2,ms:.4},普通:{sp:1.9,th:.2,er:.06,av:.7,rt:.4,ch:.4,ro:.4,lp:.55,bm:.6,cl:.6,ms:.75},上手:{sp:2.6,th:.11,er:.03,av:.95,rt:.24,ch:.7,ro:.85,lp:.95,bm:.8,cl:.95,ms:1}};
export class Bot{
 constructor(k='普通',r=Math.random){this.k=SKILL[k]||k;this.r=r;this.x=this.y=this.tx=this.ty=this.th=this.ct=0;this.g=null;this.av=0;this.sn=new Set();this.lh=0;this.bt=0;this.tl=0;this.mt=0;this.mw=1;this.sh=0;this.bk=null}
 step(f,dt){const k=this.k,r=this.r;let roll=false;for(const q of['lh','bt','ct','th','av','mt','mw','sh'])this[q]-=dt;const vis=e=>{if(!e.on||e.hp<=0||e.gone)return null;const s=f.proj(e.p);return s&&s[2]>30&&Math.abs(s[0])<.97&&Math.abs(s[1])<.95?s:null};
  if(this.th<=0){this.th=k.th*(.8+r()*.5);let b=1e9;this.g=null;this.near=0;for(const e of f.targets()){const s=vis(e);if(!s)continue;this.near++;if(this.mt>0&&f.lks.includes(e)&&!e.own&&e.k!=='oya')continue;let d=Math.hypot((s[0]-this.x)*1.78,s[1]-this.y)+s[2]*.0006;if(d<b){b=d;this.g=e}}this.ex=(r()-.5)*k.er;this.ey=(r()-.5)*k.er}
  // ボスの太い光: 押し返せるだけゲージがあれば口を狙う
  const B=f.beam;if(B&&B.el&&!this.bk){this.bk={go:r()<k.cl&&f.bg>=.45,w:k.rt*.6}}if(!B)this.bk=null;const cl=this.bk?.go&&B&&(this.bk.w-=dt)<=0;if(cl)this.g=B.el;
  if(this.g&&this.g.hp>0&&!this.g.gone){const s=f.proj(this.g.p);if(s){this.tx=s[0]+(this.ex||0);this.ty=s[1]+(this.ey||0)}}else{const o=f.O[0];if(o){const s=f.proj(o.p);if(s&&s[2]>10){this.tx=s[0];this.ty=s[1]}}}
  // 避ける: 当たりそうな弾に気づいたら横へ逃げるか、寸前で回避する
  if(this.av<=0&&!cl)for(const b of f.B){if(this.sn.has(b.id)||b.bk&&r()<.3)continue;const left=b.T-b.t;if(left>k.rt+.55)continue;this.sn.add(b.id);if(r()>k.av)continue;if(r()<k.ro&&f.rcd<=0&&left<.6){this.rw=Math.max(0,left-.16-r()*.1);break}this.av=Math.min(.55,left+.05);const g=f.lim(),c=(f.l+g[0])/(g[0]+g[1])*2-1;this.ax=c>.35?-.9:c<-.35?.9:(r()<.5?-.9:.9);this.ay=(r()-.5)*1.2;break}
  if(this.rw!==undefined&&(this.rw-=dt)<=0){roll=true;this.rw=undefined}if(B&&!cl&&this.av<=0&&k.av>.2){this.av=.5;this.ax=f.l>0?-.95:.95;this.ay=.3}
  const S=f.S||f.X;if(S?.m==='ram'&&S.mt>.75+k.rt*.5&&this.av<=0&&r()<k.av*.3){this.av=.8;this.ax=f.l>0?-.95:.95;this.ay=.2}
  // 後ろに付かれた時・薙ぎ払い・突進は宙返り
  const T=f.E.some(e=>e.m==='tail'&&!e.ov&&e.t>1.6),W=B&&!cl&&(B.md==='sweep'?B.t>B.W+.15:true)||S?.m==='ram'&&S.mt>1.15;if((T||W)&&!this.tl){this.tl=1;if(r()<k.lp)this.lw=(T?.3:0)+k.rt*.6+r()*.3}if(!T&&!W)this.tl=0;if(this.lw!==undefined&&(this.lw-=dt)<=0){this.lw=undefined;this.lh=.3}
  // 大出力ビーム: 押し合い、敵が多い時、弱点が開いた時
  let sp=!!cl&&B.t>.35;if(!sp&&f.lz&&this.bt>-1.4&&this.g)sp=true;if(!f.lz&&!sp&&f.bg>=.85&&this.bt<=0){this.bt=.8;if(this.g&&(this.near>=5||this.g.own&&!f.S?.back||this.g.k==='oya')&&r()<k.bm)sp=true}
  // ミサイル: 敵が重なったら押して捕まえ、集まったら離す
  const N=Math.floor(f.tb);if(this.mt<=0&&this.mw<=0){this.mw=.4+k.th;if(this.g&&N>=Math.min(3,f.tubes)&&(this.near>=2||this.g.own||this.g.k==='oya')&&r()<k.ms)this.mt=.35+k.th+r()*.5}const ms=this.mt>0&&!(this.mt<.3&&f.lks.length>=N);if(!ms)this.mt=Math.min(this.mt,0);
  const px=this.av>0?this.ax:this.tx,py=this.av>0?this.ay:this.ty,dx=(px-this.x)*1.78,dy=py-this.y,d=Math.hypot(dx,dy),m=Math.min(d,k.sp*dt*2);if(d>1e-4){this.x+=dx/d*m/1.78;this.y+=dy/d*m}
  // 撃つ: 敵がいる間は押し続け、溜まったら時々離してチャージ弾
  let fire=!!this.g&&this.sh<=0;if(fire&&f.ch>=1&&this.ct<=0){this.ct=k.th*2;if((this.near>=2||this.g.own)&&r()<k.ch){this.sh=.1;fire=false}}
  const O={x:this.x,y:this.y,fire,ms,roll,rh:this.lh>0,sp};return f.st?.bot?.(this,f,dt,O)||O}
}
