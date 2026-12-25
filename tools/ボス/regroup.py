"""Tripoの部品分けの境目を、分割前の原本（形・色・法線はそのまま）へ移す。
使い方: regroup.py <ほどいた一体GLB> <ほどいた分割GLB> <出力GLB>
三角形の重心を格子で突き合わせ、1つでも相手が見つからない・重複する場合は止める。"""
import sys,os,json,struct,time,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from glb import G
t0=time.time(); w=G(sys.argv[1]); s=G(sys.argv[2])
_,_,M=next(iter(w.meshes())); p=M['primitives'][0]; at=p['attributes']; P=w.acc(at['POSITION']).astype('f4'); I=w.acc(p['indices']).ravel().astype('i8')
T=P[I].reshape(-1,3,3); B=T.mean(1); n=len(B)
names=[];tr=[];C=[];Lb=[]
for k,nd,m in s.meshes():
    q=m['primitives'][0]; a=s.acc(q['attributes']['POSITION']).astype('f4')+np.array(nd.get('translation',[0,0,0]),'f4'); i=s.acc(q['indices']).ravel()
    C.append(a[i].reshape(-1,3,3).mean(1)); Lb.append(np.full(i.size//3,len(names),'i4')); names.append(nd['name']); tr.append(nd.get('translation',[0,0,0]))
C=np.concatenate(C); Lb=np.concatenate(Lb); assert len(C)==n,(len(C),n)
off=np.median(C.mean(0)-B.mean(0)); print('面',n,'部品',len(names),'全体の位置の差',(C.mean(0)-B.mean(0)).round(7))
h=2.0e-4; o=np.minimum(B.min(0),C.min(0))-h*2; key=lambda g:(g[:,0]<<42)|(g[:,1]<<21)|g[:,2]
gc=np.floor((C-o)/h).astype('i8'); kc=key(gc); od=np.argsort(kc,kind='stable'); ks=kc[od]
fr=(B-o)/h; g0=np.floor(fr).astype('i8'); sg=np.where(fr-g0>=.5,1,-1); best=np.full(n,np.inf,'f4'); idx=np.full(n,-1,'i8')
for d in np.ndindex(2,2,2):
    k=key(g0+sg*np.array(d)); lo=np.searchsorted(ks,k)
    for j in range(64):
        a=np.flatnonzero((lo+j<n)); a=a[ks[lo[a]+j]==k[a]]
        if not len(a): break
        c=od[lo[a]+j]; e=np.abs(C[c]-B[a]).max(1); u=e<best[a]; best[a[u]]=e[u]; idx[a[u]]=c[u]
miss=(idx<0).sum(); lab=np.where(idx>=0,Lb[idx],-1); cnt=np.bincount(lab[lab>=0],minlength=len(names)); want=np.bincount(Lb,minlength=len(names))
print('相手なし',miss,'ずれ 最大%.2e 99.9%%点%.2e'%(best[idx>=0].max(),np.percentile(best[idx>=0],99.9)),'部品ごとの面数の差 最大',np.abs(cnt-want).max(),'合計の食い違い',np.abs(cnt-want).sum(),'%.0f秒'%(time.time()-t0))
if miss>n*1e-5: sys.exit('突き合わせに失敗')
if miss:   # 相手なしは、頂点を共有する隣の三角形の部品に入れる
    v=np.full(len(P),-1,'i4'); ok=lab>=0; v[I.reshape(-1,3)[ok].ravel()]=np.repeat(lab[ok],3); q=np.flatnonzero(~ok); lab[q]=v[I.reshape(-1,3)[q]].max(1); print('隣から決めた面',len(q),'残り',(lab<0).sum())
J={'asset':{'version':'2.0','generator':'regroup'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'root','children':[]}],'meshes':[],'accessors':[],'bufferViews':[]}
for k in('materials','textures','samplers','images'): 
    if k in w.j: J[k]=json.loads(json.dumps(w.j[k]))
ext=[e for e in w.j.get('extensionsUsed',[]) if 'meshopt' not in e.lower() and 'quantization' not in e]
if ext: J['extensionsUsed']=ext
chunks=[]; pos=0
def add(b,target=None):
    global pos
    b=bytes(b); pad=(-len(b))%4; v={'buffer':0,'byteOffset':pos,'byteLength':len(b)}
    if target: v['target']=target
    J['bufferViews'].append(v); chunks.append(b+b'\0'*pad); pos+=len(b)+pad; return len(J['bufferViews'])-1
def acc(x,typ,target,mm=False):
    a={'bufferView':add(x.tobytes(),target),'componentType':5125 if x.dtype.kind=='u' else 5126,'count':len(x),'type':typ}
    if mm: a.update(min=[float(z) for z in x.min(0)],max=[float(z) for z in x.max(0)])
    J['accessors'].append(a); return len(J['accessors'])-1
for im in J.get('images',[]):
    v=w.j['bufferViews'][im['bufferView']]; o=w.o+v.get('byteOffset',0); im['bufferView']=add(w.b[o:o+v['byteLength']])
At={k:w.acc(i).astype('f4') for k,i in at.items()}; Tq=I.reshape(-1,3); order=np.argsort(lab,kind='stable'); cut=np.concatenate([[0],np.cumsum(np.bincount(lab,minlength=len(names)))])
typ={'POSITION':'VEC3','NORMAL':'VEC3','TANGENT':'VEC4','TEXCOORD_0':'VEC2'}
for k,nm in enumerate(names):
    f=Tq[np.sort(order[cut[k]:cut[k+1]])]; u,inv=np.unique(f.ravel(),return_inverse=True); A={}
    for a,x in At.items():
        y=x[u]; y=y-np.array(tr[k],'f4') if a=='POSITION' else y; A[a]=acc(y.astype('f4'),typ[a],34962,a=='POSITION')
    J['meshes'].append({'name':nm,'primitives':[{'attributes':A,'indices':acc(inv.astype('u4').reshape(-1,1),'SCALAR',34963),'material':0}]})
    J['nodes'].append({'name':nm,'mesh':k,'translation':[float(z) for z in tr[k]]}); J['nodes'][0]['children'].append(k+1)
J['buffers']=[{'byteLength':pos}]; js=json.dumps(J,separators=(',',':')).encode(); js+=b' '*((-len(js))%4)
with open(sys.argv[3]+'.tmp','wb') as f:
    f.write(struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+pos)); f.write(struct.pack('<I4s',len(js),b'JSON')); f.write(js); f.write(struct.pack('<I4s',pos,b'BIN\0')); [f.write(c) for c in chunks]
os.replace(sys.argv[3]+'.tmp',sys.argv[3]); print('保存',sys.argv[3],os.path.getsize(sys.argv[3]),'%.0f秒'%(time.time()-t0))
