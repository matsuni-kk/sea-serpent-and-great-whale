# 帯1〜12 を tools/strip.js と同じ並びにし、2つ目の名前があれば手本の海と上下に並べ、strip.js と同じ式で大・中・細を測る
import json,glob,os,re,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
S=os.environ['SHOT_DIR']+'/out/';J=json.load(open(S+'strip.json'));o=sys.argv[1];T=Image.new('RGB',(1920,810));d=ImageDraw.Draw(T);F=ImageFont.truetype('/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc',17)
def lum(m):a=np.asarray(m,dtype=float);return .2126*a[...,0]+.7152*a[...,1]+.0722*a[...,2]
def grad(L):return (np.abs(L[:-1,:-1]-L[:-1,1:])+np.abs(L[:-1,:-1]-L[1:,:-1])).sum()/L.size
# 手本の海を、この道具で同じ12か所撮って測った最低の値(2026-12-25)。ブラウザ版(tools/strip.js)は縮小の方法が違うので、値を混ぜて比べない
BASE=dict(大=13.3,中=8.7,細=4.6);R=[]
for q in J:
    g=sorted(glob.glob(S+f"帯{q['i']}.*.bgra"),key=os.path.getmtime)[-1];W,H=map(int,re.search(r'\.(\d+)x(\d+)\.bgra$',g).groups());m=Image.frombytes('RGBA',(W,H),open(g,'rb').read(),'raw','BGRA').convert('RGB')
    A=lum(m.resize((960,540),Image.BILINEAR));b=m.resize((240,135),Image.BILINEAR);a=np.asarray(b,dtype=float);t=a[...,0]-a[...,2]
    r=dict(大=grad(lum(m.resize((60,34),Image.BILINEAR))),中=grad(lum(b)),細=grad(A));bad=[k for k,v in BASE.items() if r[k]<v];R.append(r)
    print(q['i'],q['zone'],q['s'],*(f'{k}{v:.1f}' for k,v in r.items()),f"黒{(A<6).mean()*100:.0f}% 白{(A>250).mean()*100:.0f}% 暖{(t>14).mean()*100:.0f}% 寒{(t<-14).mean()*100:.0f}% 三角{q['tri']}M",'← '+'・'.join(bad)+'が手本の最低より下' if bad else '')
    i=q['i']-1;X,Y=i%4*480,i//4*270;T.paste(m.resize((480,270),Image.LANCZOS),(X,Y));d.rectangle((X,Y,X+210,Y+26),fill=(0,0,0));d.text((X+8,Y+3),f"{i+1} {q['zone']} {q['s']}m",fill=(255,255,255),font=F)
T.save(o,quality=90)
if len(sys.argv)>2:
    R_=Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../下限の手本/海_全区間.jpg')).convert('RGB').resize((1920,810),Image.LANCZOS);N=Image.new('RGB',(1920,1644),(255,255,255));N.paste(R_,(0,0));N.paste(T,(0,834));N.save(sys.argv[2],quality=90)
