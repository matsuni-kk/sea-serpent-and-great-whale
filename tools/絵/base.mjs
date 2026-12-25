// P=作業フォルダ U=その file: の番地 S=取り置きと出力の置き場(一時フォルダの中) ID=面
const u=new URL('../../',import.meta.url);export const U=u.href,P=decodeURIComponent(u.pathname),S=Deno.env.get('SHOT_DIR')+'/',ID=Deno.env.get('STAGE');
