# 一体の立体の絵を、ゲーム用の3枚にする。_a=色+光る所(A) _n=法線 _o=陰・粗さ・金属。 python3 tex.py 一体.glb 出力の頭 大きさ [灯の色: amber|cyan|lava|paint]
import sys,io,json,struct,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
src,out,S=sys.argv[1:4];S=int(S);K=sys.argv[4] if len(sys.argv)>4 else 'amber'
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
b=np.memmap(src,dtype='u1',mode='r');n=struct.unpack('<I',bytes(b[12:16]))[0];j=json.loads(bytes(b[20:20+n]));o=28+n;m=j['materials'][0]
def im(t):
    x=j['textures'][t['index']];k=x.get('source',x.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));v=j['bufferViews'][j['images'][k]['bufferView']];q=o+v.get('byteOffset',0);i=Image.open(io.BytesIO(bytes(b[q:q+v['byteLength']]))).convert('RGB');print(t,i.size);return np.asarray(i.resize((S,S),Image.LANCZOS) if i.width!=S else i,dtype='f4')/255
p=m['pbrMetallicRoughness'];c=im(p['baseColorTexture']);mx=c.max(-1);mn=c.min(-1);sat=(mx-mn)/np.maximum(mx,.02);r,g,bl=c[...,0],c[...,1],c[...,2]
if K=='cyan':e=sm(.45,.75,bl)*sm(.35,.6,sat)*sm(.05,.2,bl-r)
elif K=='paint':e=sm(.88,.99,r)*sm(.30,.55,g)*sm(.55,.8,sat)*sm(.45,.7,r-bl) # 黄色い塗装や金箔を灯と間違えない
elif K=='lava':e=sm(.55,.85,r)*sm(.6,.8,sat)*sm(.2,.45,r-bl)
else:e=sm(.72,.92,r)*sm(.45,.70,g)*sm(.45,.7,sat)*sm(.3,.5,r-bl)
print('光る所の割合 %.4f'%(e>.5).mean())
def save(k,a,q): Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5)).save(f'{out}_{k}.webp',quality=q,method=2,exact=True)
save('a',np.dstack([c,e]),92);save('n',im(m['normalTexture']),94)
if 'metallicRoughnessTexture' in p:
    q=im(p['metallicRoughnessTexture'])
    if 'occlusionTexture' in m: q=np.dstack([im(m['occlusionTexture'])[...,0],q[...,1:]])
    elif q[...,0].mean()<.05: q[...,0]=1
    print('陰',q[...,0].mean(),'粗さ',q[...,1].mean(),'金属',q[...,2].mean());save('o',q,90)
