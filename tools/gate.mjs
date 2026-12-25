// 提出前の関門。node tools/gate.mjs <面>  足りない物があれば一覧を出して非0で終わる。
// ここで見るのは「判断と証拠がそろっているか」だけ。絵が下限を超えているかは、下限の手本と並べて人と第三者の目で決める
import{spawnSync}from'node:child_process';import fs from'fs';import path from'path';import{fileURLToPath}from'url';
const R=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),id=process.argv[2],D=path.join(R,'src/stages',id||'?'),bad=[],has=p=>fs.existsSync(p);
if(!id||!has(D)){console.log('面の名前がありません: node tools/gate.mjs space');process.exit(2)}
// 1. 取捨選択: 施策9つすべてに、使う/捨てるの判断と理由。使う物には、見える場所と、引いた物
export const LEV=['照り返しと透け','遊べる光と光の筋','表面の細かさと濡れ','ひとつの風','手前・中・奥','大きさの比べ物','色を絞る','視線の道','光のにじみ'];
const T=path.join(D,'取捨選択.md');let on=0;
if(!has(T))bad.push('取捨選択.md がない');else{const rows=fs.readFileSync(T,'utf8').split('\n').filter(l=>l.trim().startsWith('|')).map(l=>l.split('|').slice(1,-1).map(c=>c.trim()));
 for(const v of LEV){const r=rows.find(r=>r[0]===v);if(!r){bad.push(`取捨選択: 「${v}」の行がない`);continue}const[,k,why,where,cut]=r;if(k!=='使う'&&k!=='捨てる'){bad.push(`取捨選択: 「${v}」が 使う/捨てる になっていない`);continue}if(!why||why.length<8)bad.push(`取捨選択: 「${v}」の理由がない`);if(k==='使う'){on++;if(!where||where.length<4)bad.push(`取捨選択: 「${v}」が見える場所がない`);if(!cut||cut.length<4||/^(なし|特になし|-)$/.test(cut))bad.push(`取捨選択: 「${v}」と引き換えに引いた物がない`)}}
 if(!on)bad.push('取捨選択: 使う施策が1つもない');if(on===LEV.length)bad.push('取捨選択: 9つ全部を使っている(選んでいない)')}
// 2. 証拠の画像: 全区間の一覧・ボス・手本と並べた物。共通の 画面/ では <面>_ で始まる物だけを数える(ほかの面の画像で通らないように)
const P=path.join(D,'画面'),L=[path.join(R,'画面'),P].filter(has).flatMap(d=>fs.readdirSync(d).filter(f=>/\.(jpe?g|png|webp)$/i.test(f)&&(d===P||f.startsWith(id+'_'))).map(f=>[f.normalize('NFC'),fs.statSync(path.join(d,f))])).filter(([,s])=>s.size>2e4),old=Math.max(...fs.readdirSync(D).filter(f=>/\.js$/.test(f)&&!/^dev_/.test(f)).map(f=>fs.statSync(path.join(D,f)).mtimeMs));
for(const[n,re]of[['全区間の一覧(tools/strip.js)',new RegExp(`^${id}_全区間\\.jpg$`)],['ボスの画面',/ボス/],['手本と並べた画像',/並べ/]]){const h=L.filter(([f])=>re.test(f));if(!h.length)bad.push('画像がない: '+n);else if(!h.some(([,s])=>s.mtimeMs>=old))bad.push('画像が古い(最後の変更より前): '+n)}
// 一覧の12枚が同じ場所のままなら不合格(カメラが進まないまま撮れた一覧が、日付だけで通るのを防ぐ)
{const f=[path.join(P,`${id}_全区間.jpg`),path.join(R,'画面',`${id}_全区間.jpg`)].find(has);if(f){const r=spawnSync('python3',['-c',`
import sys
from PIL import Image,ImageChops,ImageStat
a=Image.open(sys.argv[1]).convert('L');w,h=a.size;cw,ch=w//4,h//3
c=[a.crop((x*cw,y*ch+ch//9,x*cw+cw,y*ch+ch)).resize((64,32)) for y in range(3) for x in range(4)]
print(sum(ImageStat.Stat(ImageChops.difference(c[i],c[i+1])).mean[0]<3 for i in range(11)))`,f],{encoding:'utf8'});const n=+r.stdout;if(r.status!==0||!Number.isFinite(n))bad.push('全区間の一覧を読めない');else if(n)bad.push(`全区間の一覧に、隣と同じ絵が${n}組ある(カメラが進んでいない)`)}}
// 3. 測った値
const M=path.join(D,'測定.md');if(!has(M))bad.push('測定.md がない');else{const t=fs.readFileSync(M,'utf8');for(const w of['初めて','下手','普通','上手','全部連打','振り回す','ギミックを使わない','毎秒の描画'])if(!t.includes(w))bad.push(`測定.md に「${w}」がない`)}
console.log(bad.length?`${id}: 不合格 ${bad.length}件\n- `+bad.join('\n- '):`${id}: 提出できる(使う ${on} / 捨てる ${LEV.length-on})。次は親が手本と並べて見る`);process.exit(bad.length?1:0);
