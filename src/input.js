// 鍵盤・マウス・ゲームパッドの入力を、同じ舵 x,y(-1..1) に直す。本番(main.js)と試走(tools/fly.mjs)が同じ関数を使う。
import{damp,clamp}from'./math.js';
// 鍵盤: 押す・離すだけの入力を滑らかな舵に変える。戻しは入れより速く、逆へ切り返すときは中央から始める
export const keyAxis=(a,dir,dt)=>damp(dir&&a*dir<0?0:a,dir,dir?11:17,dt);
// ゲームパッド: 遊びを除き、中央付近を細かくする
export const stickAxis=v=>{const a=Math.abs(v);if(a<.1)return 0;const t=Math.min(1,(a-.1)/.85);return Math.sign(v)*t*(.7+.3*t)};
// sim側の舵の効き(中央が細かい)と、その逆。rate=出したい回頭の速さ÷最大の速さ
export const curve=x=>x*(.62+.38*Math.abs(x));
export const invCurve=r=>{const a=Math.min(1,Math.abs(r));return Math.sign(r)*(Math.sqrt(.3844+1.52*a)-.62)/.76};
// マウス: 機首と照準の角度のずれ(rad)を、照準へ追いつく舵に変える。max=いま出せる最大の回頭rad/s
export const aimAxis=(err,max)=>Math.abs(err)<.012?0:clamp(invCurve((err-Math.sign(err)*.012)*3.4/max),-1,1);
