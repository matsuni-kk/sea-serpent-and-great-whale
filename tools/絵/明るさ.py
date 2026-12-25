# 絵の明るさの配分を測る。 使い方: 明るさ.py 画面/<面>_全区間.jpg   (4×3枚の並べた絵は1枚ずつ、それ以外は全体を測る)
import sys,numpy as np
from PIL import Image
def st(i):
    a=np.asarray(i.convert('RGB'),float)/255;L=a@[.2126,.7152,.0722];return*np.percentile(L,[25,50,90,98]),(L>.8).mean()
print('番号 下25% 真ん中 上10% 上2% 白い割合')
for f in sys.argv[1:]:
    I=Image.open(f);T=[st(I.crop((x*480+4,y*270+26,x*480+476,y*270+266)))for y in range(3)for x in range(4)]if I.size==(1920,810)else[st(I)]
    for k,t in enumerate(T):print(str(k+1).rjust(2),' '.join('%.2f'%v for v in t))
    print('中央値',' '.join('%.2f'%v for v in np.median(np.array(T),0)),f)
