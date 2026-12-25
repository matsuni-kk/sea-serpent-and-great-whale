// 音作りを別の作業スレッドで行い、できた物から渡す(画面を止めない)
import{cook}from'./syn.js';for(const[t,k,x]of cook())postMessage([t,k,x],[x.buffer]);postMessage(null);
