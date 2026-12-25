# GLB(無圧縮)を 正面・横・上 から点で描く(形のゆがみを見る)
import sys,json,struct,numpy as np
from PIL import Image
def go(f,S=420):
    b=np.memmap(f,dtype='u1',mode='r');n=struct.unpack('<I',bytes(b[12:16]))[0];j=json.loads(bytes(b[20:20+n]));o=28+n;out=[]
    p=j['meshes'][0]['primitives'][0]
    def A(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];st=v.get('byteStride',12)//4;q=o+v.get('byteOffset',0)+a.get('byteOffset',0);x=np.frombuffer(b,'<f4',st*(a['count']-1)+3,q);return np.stack([x[k::st] for k in range(3)],1)
    P=A(p['attributes']['POSITION'])[::2];N=A(p['attributes']['NORMAL'])[::2];h=np.abs(P-(P.max(0)+P.min(0))/2).max();P=(P-(P.max(0)+P.min(0))/2)/h*S*.48;L=np.array([.3,.7,.55])
    for ax in[(2,1,0,-1),(0,1,2,1),(2,0,1,1)]:
        u,v,d,sg=ax;x=(P[:,u]*(sg if u==2 else 1)+S/2).astype(int).clip(0,S-1);y=(S/2-P[:,v]).astype(int).clip(0,S-1);z=P[:,d]*(1 if d!=0 else 1)
        k=np.argsort(z);im=np.zeros((S,S),'u1')+20;c=(60+180*np.abs(N[:,d])*.6+60*N[:,1]).clip(30,255).astype('u1');im[y[k],x[k]]=c[k];out.append(im)
    return np.hstack(out)
R=[go(f) for f in sys.argv[2:]];Image.fromarray(np.vstack(R)).save(sys.argv[1])
