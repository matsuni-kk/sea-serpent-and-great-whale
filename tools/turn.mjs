// 重い作業の順番待ち。12人が同時に動くので、重い物だけ席を取ってから使う。席は 検査=3 画面=3(19:52 ほかの重い処理が終わり、メモリに余裕が出たため2から戻した。これ以上は増やさない)
//   node tools/turn.mjs 検査 <面> -- node tools/try.mjs 普通 4      席が空くまで待って実行し、終わったら席を返す
//   node tools/turn.mjs 画面 <面> 取る                              ゲームの画面を開く前。取れなければ終了番号3(画面を使わない作業を先に進める)
//   node tools/turn.mjs 画面 <面> 待つ                              席が空くまで最長40分待つ(裏で動かす。並んだ順に取れる)
//   node tools/turn.mjs 画面 <面> -- <命令>                         画面の席で命令を実行し、終わったらすぐ返す(tools/絵/撮る.sh が使う)
//   node tools/turn.mjs 画面 <面> 返す                              見終わったらタブを閉じてから返す
//   node tools/turn.mjs 見る                                        いま誰が使っているか
import fs from'fs';import os from'os';import path from'path';import{spawn}from'child_process';
const D=path.join(os.tmpdir(),'serpent_stage_turn'),N={検査:3,画面:3},HOLD=12*60e3,SHARE=+(process.env.TURN_SHARE||5*60e3)/* 画面の席は、待っている人がいれば5分、いなければ12分で自動的に空く */,[kind,id,...rest]=process.argv.slice(2),CMD=rest[0]==='--'?1:0;fs.mkdirSync(D,{recursive:true});
const alive=p=>{try{process.kill(p,0);return true}catch(e){return e.code==='EPERM'}},file=(k,i)=>path.join(D,`${k}_${i}`),read=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return null}};
const LIVE=8e3,others=(k,own)=>/* 席の持ち主own以外に、いま待っている人がいるか */fs.readdirSync(D).some(n=>{const m=n.normalize('NFC');if(!m.startsWith(`待ち_${k}_`)||m===`待ち_${k}_${own}`)return false;const o=read(path.join(D,n));return o&&Date.now()-o.seen<LIVE});
const seats=k=>[...Array(N[k])].map((_,i)=>{const f=file(k,i);let o=read(f);if(o&&(k==='検査'||o.cmd?!alive(o.pid):Date.now()-o.t>SHARE&&(Date.now()-o.t>HOLD||others(k,o.id)))){try{fs.unlinkSync(f)}catch{}o=null}return{f,o}});
const take=()=>{const S=seats(kind);if(kind==='画面'&&!CMD){const m=S.find(q=>q.o?.id===id&&!q.o.cmd);if(m){if(!others(kind,id))fs.writeFileSync(m.f,JSON.stringify({id,t:Date.now()}));/* 待っている人がいる間は延長しない */return m.f}}for(const q of S)if(!q.o)try{fs.writeFileSync(q.f,JSON.stringify({id,pid:process.pid,t:Date.now(),cmd:CMD}),{flag:'wx'});return q.f}catch{}return null};
// 先に並んだ人から取る。並んだ時刻は、いったん諦めても画面は40分、検査は5分覚えておく(画面の席は80秒で諦めて別の作業へ戻るため)
const PRE=`待ち_${kind}_`,TK=path.join(D,PRE+id+(kind==='検査'||CMD?'_'+process.pid:'')),QUIT=kind==='画面'?2400e3:300e3;
const mine=()=>kind==='画面'&&!CMD&&seats(kind).some(q=>q.o?.id===id&&!q.o.cmd);
const turn=()=>{const now=Date.now(),me=read(TK),t=me&&now-me.seen<QUIT?me.t:now;fs.writeFileSync(TK,JSON.stringify({t,seen:now}));let ahead=0;for(const n of fs.readdirSync(D)){const f=path.join(D,n);if(!n.normalize('NFC').startsWith(PRE)||n.normalize('NFC')===path.basename(TK))continue;const o=read(f);if(!o)continue;if(now-o.seen>QUIT){try{fs.unlinkSync(f)}catch{}continue}if(now-o.seen<LIVE&&(o.t<t||o.t===t&&n<path.basename(TK)))ahead++}return ahead<seats(kind).filter(q=>!q.o).length};
const wait=async ms=>{const t0=Date.now();for(;;){if(mine()||turn()){const f=take();if(f){try{fs.unlinkSync(TK)}catch{}return f}}if(Date.now()-t0>ms)return null;await new Promise(r=>setTimeout(r,1500+Math.random()*1500))}};
const show=()=>{for(const k in N)console.log(k,seats(k).map(q=>q.o?`${q.o.id}(${Math.round((Date.now()-q.o.t)/1e3)}秒)`:'空き').join(' '))};
if(kind==='見る'){show();process.exit(0)}
if(!N[kind]||!id){console.log('使い方は tools/turn.mjs の先頭');process.exit(2)}
if(kind==='画面'&&!CMD){if(rest[0]==='返す'){for(const q of seats(kind))if(q.o?.id===id&&!q.o.cmd)fs.unlinkSync(q.f);console.log('返した');process.exit(0)}const f=await wait(rest[0]==='待つ'?2400e3:80e3);if(!f){console.log('満席。画面を使わない作業を先に進める。並んだ順番は40分覚えている');show();process.exit(3)}console.log('取れた。席は全員で共有なので、見たい物をまとめて撮り、すぐタブを閉じて 返す。待っている人がいる間は5分で自動的に交代(延長なし)。残り'+Math.max(0,Math.round((SHARE-(Date.now()-(read(f)?.t||Date.now())))/1e3))+'秒');process.exit(0)}
const cmd=rest[0]==='--'?rest.slice(1):rest;if(!cmd.length){console.log('実行する命令がない');process.exit(2)}
const f=await wait(kind==='画面'?40*60e3:9*60e3);if(!f){console.log('満席のまま時間切れ');show();process.exit(3)}
const free=()=>{try{if(read(f)?.pid===process.pid)fs.unlinkSync(f)}catch{}},c=spawn(cmd[0],cmd.slice(1),{stdio:'inherit',env:process.env});for(const s of['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{c.kill(s);free();process.exit(130)});c.on('error',e=>{console.log(String(e));free();process.exit(127)});c.on('exit',(k,s)=>{free();process.exit(s?130:k)});
