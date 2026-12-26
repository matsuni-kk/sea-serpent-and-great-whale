# 使い方: 音量.py <面> 完成.mp4   場面ごとに、効果音・噴射込み・混ぜた後の音量(dB)を並べる
import numpy as np,subprocess as sp,sys,json,os
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));W=R+'/動画/作業/'+sys.argv[1]
rd=lambda *a:np.frombuffer(sp.run(['ffmpeg','-v','error',*a,'-f','f32le','-ac','1','-ar','48000','-'],capture_output=True).stdout,np.float32);raw=['-f','f32le','-ar','48000','-ac','2','-i']
Q=[rd(*raw,W+'_音.f32'),rd(*raw,W+'_音と噴射.f32'),rd('-i',sys.argv[2])];db=lambda a:20*np.log10(max(1e-6,np.sqrt(np.mean(a*a))))
P=json.load(open(W+'_通り.json'))
for i,c in enumerate(P):a=int(c['t0']*48000);b=a+len(c['d'])*800;print(f'{i+1:2}',*(f'{db(q[a:b]):6.1f}' for q in Q),end=' | ' if i%3<2 else '\n')
