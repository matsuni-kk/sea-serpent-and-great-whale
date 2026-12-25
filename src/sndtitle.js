// 読み込み〜タイトル〜発進の音。title_flow{p} title_hush title_boom title_pass{dir} title_hover title_launch{d} を受け取る。
// 画面側はいつでも知らせてよい。音がまだ出せない(最初の操作の前)間は場面と時刻だけを覚え、出せるようになった瞬間に、いまの場面の途中から加わる
import{clamp}from'./math.js';
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const LAUNCH=.5; // title_launch から点火までの秒。画面側が d を渡せばそちらに合わせる
export class Title{
 constructor(au){this.au=au;this.off()}
 off(){this.ph='';this.p=0;this.at=0;this.d=LAUNCH;this.T=0}
 // 曲を止めておく場面か。発進の直後は、場面が切り替わっても音を切らない
 get mute(){return this.ph==='flow'||this.ph==='hush'}
 get idle(){return this.ph==='idle'}
 get gone(){return this.ph==='gone'&&this.au.clock()-this.at<this.d+2.5}
 age(){return this.au.clock()-this.at}
 ev(e){const a=this.au,k=e.t.slice(6),live=a.m&&a.c.state==='running',big=k==='flow'||k==='hush'||k==='boom';
  if(k==='flow'&&this.ph&&this.ph!=='flow'&&this.ph!=='gone'&&!(e.p<.9))return; // 決まった後に届いた残りの知らせ
  if(big&&(!this.ph||this.ph==='gone')&&a.ph&&live)a.quiet(); // 走行や結果から戻った
  if(k==='flow'){this.ph='flow';this.p=clamp(e.p||0,0,1);if(live)this.step(true);return}
  if(k==='hush')this.ph='hush';else if(k==='boom')this.ph='idle';else if(k==='launch'){if(this.gone)return;this.ph='gone';this.d=clamp(e.d??LAUNCH,.05,1.5)}
  if(k!=='pass'&&k!=='hover')this.at=a.clock();if(live)this.play(k,e,0)}
 // late: その出来事から何秒遅れて鳴らし始めるか
 play(k,e,late){const a=this.au,m=a.m,t=m.now;this.step(true);
  if(k==='hush')m.fire('title_hush',{skip:late});
  else if(k==='boom'){m.stopCue('title_hush',.02);m.fire('title_boom',{skip:late,g:late>.05?-3:0});a.mu.hit(0,t,'ocean','title',true);a.mu.level(.7,t)}
  else if(k==='pass'){const d=e?.dir?.[0]??e?.dir??1;m.fire('title_pass',{pan:clamp(d,-1,1)*.8,sweep:.3})}
  else if(k==='hover')m.fire('title_hover');
  else if(k==='launch'){const w=Math.max(.03,this.d-late),b=a.bank.pick('ttl_suck'),l=b?.duration||1.2;this.T=t+w;m.stopCue('title_boom',.3);if(w>.08)m.fire('title_suck',{skip:Math.max(0,l-w),delay:Math.max(0,w-l)});m.suck(this.T,.1);m.fire('title_ignite',{delay:w});a.mu.hit(0,this.T,'ocean','bed',true);a.mu.level(.75,this.T)}}
 // 音が出せるようになった瞬間
 join(){if(!this.ph)return;const l=this.age();if(this.ph==='idle'&&l<1.6)this.play('boom',null,l);else if(this.ph==='hush'&&l<.3)this.play('hush',null,l);else if(this.ph==='gone'&&l<this.d+.25)this.play('launch',null,l);else this.step()}
 // 気流: 細い筋→胴のある流れ→轟音。進みがそのまま量・高さ・明るさになる
 step(ev){const a=this.au,c=a.cr;if(!c)return;if(!this.ph){if(this.was){this.was=false;for(const k of['thin','body','roar'])c.set('tfl_'+k,0)}return}this.was=true;c.build();
  if(this.ph==='hush'&&!ev&&this.age()>2.5){this.ph='idle';this.at=a.clock()}
  const p=this.p,F=this.ph==='flow',I=this.ph==='idle',s=Math.sin(a.clock()*.31),tc=this.ph==='hush'?.035:F?.22:I?.5:Math.max(.05,this.d*.3);
  c.set('tfl_thin',F?.45+.55*smooth(0,.3,p)-.45*smooth(.5,1,p):I?.34:0,F?.8+.5*p:.82+.05*s,.45*s*(1-.6*p),F?1500+7000*p:3200,tc);
  c.set('tfl_body',F?Math.pow(smooth(.08,.95,p),1.2):I?.16:0,F?.78+.42*p:.8,-.2*s,F?700+6500*p:1100,tc);
  c.set('tfl_roar',F?Math.pow(smooth(.45,1,p),1.4):0,F?.8+.35*p:.8,0,F?900+7000*p*p:900,tc)}}
