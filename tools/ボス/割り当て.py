# 部品を、いちばん近い骨の線へ割り当てる。 python3 割り当て.py 部品GLB 骨.json 出力の組み方.json 図.jpg
# 骨.json: {axis,scale,bones:[{n,p,o:[x,y,z],seg:[[..],[..],…](この骨が受け持つ線), r:太さの割引}], force:{部品番号:骨}}
import sys,json,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import G
from PIL import Image,ImageDraw
src,rf,out,fig=sys.argv[1:5];R=json.load(open(rf));g=G(src);B=R['bones'];P=[]
for _,nd,m in g.meshes():
    q=m['primitives'][0];a=g.acc(q['attributes']['POSITION']).astype('f4')+np.array(nd.get('translation',[0,0,0]),'f4');P.append((nd['name'],a[::max(1,len(a)//700)],len(a)))
def ds(p,s):
    s=np.array(s,'f4')
    if len(s)==1:return np.linalg.norm(p-s[0],axis=1)
    d=np.full(len(p),9.,'f4')
    for a,b in zip(s[:-1],s[1:]):
        v=b-a;t=np.clip(((p-a)@v)/max(v@v,1e-9),0,1);d=np.minimum(d,np.linalg.norm(p-a-t[:,None]*v,axis=1))
    return d
F={k if k.startswith('tripo') else 'tripo_part_'+k:v for k,v in R.get('force',{}).items()};L=[];bad=[]
for n,a,c in P:
    D=np.stack([ds(a,b['seg'])/b.get('r',1) if b.get('seg') else np.full(len(a),99.) for b in B]);k=D.argmin(0);cnt=np.bincount(k,minlength=len(B));w=cnt.argmax() if n not in F else [b['n'] for b in B].index(F[n]);L.append(w)
    if n not in F and cnt[w]<.62*len(a):bad.append((n.replace('tripo_part_',''),[(B[i]['n'],round(cnt[i]/len(a),2)) for i in np.argsort(-cnt)[:2]]))
print('迷う部品',bad)
for i,b in enumerate(B):b['parts']=[P[k][0] for k in range(len(P)) if L[k]==i];print(b['n'],len(b['parts']),end=' / ')
json.dump({k:v for k,v in R.items() if k!='force'},open(out,'w'),ensure_ascii=False)
# 図: 正面・横・上
S=900;rng=np.random.RandomState(4);col=[tuple(int(x) for x in rng.randint(60,255,3)) for _ in B];im=Image.new('RGB',(S*2,S),'#111');d=ImageDraw.Draw(im);A=np.concatenate([p[1] for p in P]);lo,hi=A.min(0),A.max(0);sc=S*.92/(hi-lo).max();c=(lo+hi)/2
for v,(ax,ay,az,sg) in enumerate(R.get('views',[[2,1,0,1],[0,1,2,1]])):
    pts=np.concatenate([np.c_[p[1],np.full(len(p[1]),L[k])] for k,p in enumerate(P)]);o=np.argsort(-pts[:,az]*sg);pts=pts[o];X=(pts[:,ax]-c[ax])*sc+S/2+v*S;Y=S/2-(pts[:,ay]-c[ay])*sc
    for x,y,l in zip(X,Y,pts[:,3]):d.rectangle([x-1,y-1,x+1,y+1],fill=col[int(l)])
    for i,b in enumerate(B):
        x=(b['o'][ax]-c[ax])*sc+S/2+v*S;y=S/2-(b['o'][ay]-c[ay])*sc;d.ellipse([x-5,y-5,x+5,y+5],outline='white',width=2);d.text((x+7,y-6),b['n'],fill='white')
im.save(fig,quality=85)
