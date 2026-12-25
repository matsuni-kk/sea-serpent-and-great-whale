# out/*.bgra を1枚に: sheet.py 出力 列 幅 名前...  (名前ごとに最新の大きさを使う)
import sys,glob,os,re
from PIL import Image,ImageDraw
S=os.environ['SHOT_DIR']+'/out/';o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);N=sys.argv[4:];I=[]
for k in N:
    g=sorted(glob.glob(S+glob.escape(k)+'.*.bgra'),key=os.path.getmtime)
    if not g:print('ない',k);continue
    W,H=map(int,re.search(r'\.(\d+)x(\d+)\.bgra$',g[-1]).groups());I.append((k,Image.frombytes('RGBA',(W,H),open(g[-1],'rb').read(),'raw','BGRA').convert('RGB')))
h=w*9//16;r=(len(I)+c-1)//c;T=Image.new('RGB',(c*w,r*h));d=ImageDraw.Draw(T);from PIL import ImageFont;F=ImageFont.truetype('/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc',15)
for i,(k,m) in enumerate(I):T.paste(m.resize((w,h),Image.LANCZOS),(i%c*w,i//c*h));d.text((i%c*w+6,i//c*h+4),k,fill=(255,255,0),font=F)
T.save(o,quality=90)
