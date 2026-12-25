# 題名画面でステージを選ぶ時の写真を作る。見せる動画の、その場所とボスがいちばん伝わる1コマを使う。
# 使い方: python3 tools/題名の絵.py [面…]  → assets/stage/<id>.jpg (320x180)   元: 動画/作業/<id>_<カット>.mp4
import os,sys,subprocess as sp
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
# 面: (カット, 0〜1の位置, 寄り 1=全体, 寄せる中心 横, 縦)
PICK=dict(sea=(11,.03,1.15,.5,.5),space=(9,.95,1.0,.5,.5),ship=(14,.7,1.0,.5,.5),moon=(12,.1,1.15,.5,.45),under=(9,.52,1.0,.5,.5),volcano=(9,.7,1.0,.5,.5),storm=(12,.1,1.0,.5,.5),deep=(9,.4,1.3,.5,.55),sky=(9,.55,1.0,.5,.5),ice=(9,.7,1.12,.5,.35),desert=(9,.9,1.3,.5,.12),night=(9,.6,1.0,.5,.5),jungle=(11,.8,1.0,.5,.5))
O=os.path.join(R,'assets','stage');os.makedirs(O,exist_ok=True)
for k,(c,u,z,x,y) in PICK.items():
    if len(sys.argv)>1 and k not in sys.argv[1:]:continue
    v=os.path.join(R,'動画','作業',f'{k}_{c:02d}.mp4')
    if not os.path.exists(v):print('カットがない',k,v);continue
    d=float(sp.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',v],capture_output=True,text=True).stdout)
    sp.run(['ffmpeg','-v','error','-y','-ss',str(d*u),'-i',v,'-frames:v','1','-vf',f'crop=iw/{z}:ih/{z}:(iw-iw/{z})*{x}:(ih-ih/{z})*{y},scale=320:180:flags=lanczos,eq=gamma=1.12','-q:v','3',os.path.join(O,k+'.jpg')],check=True)
print('できた')
