// シェーダーの差し替え道具。look.shader(名前, 元の文, {swap,rep}) から使う
// swap(文,'関数名',新しい関数の全文): 同じ名前の関数をまるごと入れ替える。無ければ止める(元の文が変わった時に黙って素通りしない)
export function swap(code,name,src){const m=new RegExp(`(@[a-z_]+(\\([^)]*\\))?\\s*)*fn\\s+${name}\\s*\\(`).exec(code);if(!m)throw Error('差し替える関数がない: '+name);let i=code.indexOf('{',m.index+m[0].length),n=0;const s=m.index;for(;i<code.length;i++){if(code[i]==='{')n++;else if(code[i]==='}'&&--n===0)break}return code.slice(0,s)+src+code.slice(i+1)}
// rep(文, 元の部分, 新しい部分): 1か所だけにある部分を入れ替える
export function rep(code,a,b){const n=code.split(a).length-1;if(n!==1)throw Error(`差し替える部分が${n}か所: ${a.slice(0,60)}`);return code.replace(a,()=>b)}
export const has=(code,name)=>new RegExp(`fn\\s+${name}\\s*\\(`).test(code);
