import re,base64,sys,io,hashlib
from PIL import Image, ImageOps, ImageDraw, ImageFont
src,out=sys.argv[1:3]
h=open(src,encoding='utf-8',errors='replace').read()
seen={}; ims=[]
for m in re.finditer(r'data:image/(png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)',h):
    raw=base64.b64decode(m.group(2)); k=hashlib.sha256(raw).hexdigest()
    if k in seen: continue
    seen[k]=1
    im=Image.open(io.BytesIO(raw)); 
    ctx=re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',h[m.end():m.end()+900]))[:160]
    pre=h[max(0,m.start()-160):m.start()].replace('\n',' ')
    alt=re.search(r'alt="([^"]*)"',h[max(0,m.start()-200):m.end()+300][:200]+h[m.end():m.end()+300])
    n=f'{len(ims):02d}.{"jpg" if m.group(1).startswith("jp") else m.group(1)}'
    open(f'{out}/{n}','wb').write(raw)
    ims.append((n,im)); print(n,im.size,len(raw),'|',alt.group(1) if alt else '','|',ctx)
t=re.sub(r'data:image/[^"\')]+','',h)
t=re.sub(r'<(script|style).*?</\1>',' ',t,flags=re.S); t=re.sub(r'<[^>]+>',' ',t)
print('--- 本文'); print(re.sub(r'\s+',' ',t)[:3500])
big=[x for x in ims if min(x[1].size)>400]
W=620; cols=3; cell=[]
f=ImageFont.truetype('/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc',26)
for n,im in big:
    c=ImageOps.contain(im.convert('RGB'),(W,W)); b=Image.new('RGB',(W,W+36),'#222'); b.paste(c,((W-c.width)//2,36)); ImageDraw.Draw(b).text((8,3),n,font=f,fill='white'); cell.append(b)
if cell:
    rows=-(-len(cell)//cols); s=Image.new('RGB',(W*cols,(W+36)*rows),'#222')
    for i,b in enumerate(cell): s.paste(b,((i%cols)*W,(i//cols)*(W+36)))
    s.save(f'{out}/sheet.jpg',quality=88); print(s.size)
