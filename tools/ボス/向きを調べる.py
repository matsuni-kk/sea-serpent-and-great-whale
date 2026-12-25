# 届いた立体の正面が −x か +x かを、正面の絵と色で比べて決める。 python3 向きを調べる.py ほどいた.glb 正面の絵.png  → 「前後 そのまま|逆」
import sys,io,json,struct,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
b=np.memmap(sys.argv[1],dtype='u1',mode='r');n=struct.unpack('<I',bytes(b[12:16]))[0];j=json.loads(bytes(b[20:20+n]));o=28+n;p=j['meshes'][0]['primitives'][0]
def acc(i,k):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];q=o+v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or k*4;N=a['count'];r=np.ndarray((N,k),'<f4',b,q,(st,4));return np.array(r[::max(1,N//250000)])
P=acc(p['attributes']['POSITION'],3);N=acc(p['attributes']['NORMAL'],3);U=acc(p['attributes']['TEXCOORD_0'],2)
m=j['materials'][0]['pbrMetallicRoughness']['baseColorTexture'];x=j['textures'][m['index']];k=x.get('source',x.get('extensions',{}).get('EXT_texture_webp',{}).get('source'));v=j['bufferViews'][j['images'][k]['bufferView']];q=o+v.get('byteOffset',0)
T=np.asarray(Image.open(io.BytesIO(bytes(b[q:q+v['byteLength']]))).convert('RGB').resize((1024,1024),Image.BOX)).astype(float);C=T[np.clip((U[:,1]%1*1024).astype(int),0,1023),np.clip((U[:,0]%1*1024).astype(int),0,1023)]
F=np.asarray(Image.open(sys.argv[2]).convert('RGB')).astype(float);bg=np.median(F[:4].reshape(-1,3),axis=0);M=np.abs(F-bg).max(-1)>30;y=np.flatnonzero(M.any(1));x=np.flatnonzero(M.any(0));G=int(sys.argv[4]) if len(sys.argv)>4 else 96;Q=[]
R=np.asarray(Image.fromarray(np.uint8(F[y[0]:y[-1]+1,x[0]:x[-1]+1])).resize((G,G),Image.BOX)).astype(float);K=np.asarray(Image.fromarray(np.uint8(M[y[0]:y[-1]+1,x[0]:x[-1]+1]*255)).resize((G,G),Image.BOX))>200
lo,hi=P.min(0),P.max(0);S=[]
for s in(-1,1):
    f=N[:,0]*s>.1;u=(P[:,2]-lo[2])/(hi[2]-lo[2]);u=u if s<0 else 1-u;i=np.clip(((1-(P[:,1]-lo[1])/(hi[1]-lo[1]))*G).astype(int),0,G-1);c=np.clip((u*G).astype(int),0,G-1);d=P[:,0]*s;idx=np.flatnonzero(f);idx=idx[np.argsort(d[idx])];I=np.zeros((G,G,3));H=np.zeros((G,G),bool);I[i[idx],c[idx]]=C[idx];H[i[idx],c[idx]]=True
    Q.append(np.uint8(I));w=H&K;a=I[w]-I[w].mean(0);r=R[w]-R[w].mean(0);S.append(float((a*r).sum()/np.sqrt((a*a).sum()*(r*r).sum()+1e-9)))
print('似ている度合い 前=−x %.3f / 前=+x %.3f'%tuple(S),'前後','そのまま' if S[0]>=S[1] else '逆')
if len(sys.argv)>3:Image.fromarray(np.hstack([np.uint8(R)]+Q)).save(sys.argv[3]) # 左から: 元の絵 / −x から / +x から
