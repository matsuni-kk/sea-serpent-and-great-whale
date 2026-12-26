#!/usr/bin/env python3
# 写す.mjs の記録と assets/boss の立体・絵から、骨と動きの入った GLB を作る
#  組む.py <記録の置き場> <出力先フォルダ> [名前…]          GLBを書く
#  組む.py --流れ <記録の置き場> [名前…]                    状態の移り変わりと移動の大きさを見る(クリップ.json を書く時に使う)
import sys,os,json,re,struct,io,hashlib,numpy as np
H=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(H));sys.path.insert(0,H)
from 四元数 import *;from glb import Glb
FPS=30
def rec(d,n):
    m=json.load(open(f'{d}/{n}.json'));A=np.fromfile(f'{d}/{n}.f32','<f4').reshape(-1,m['stride']);return m,A
def track(m,A,t):
    a=A[t['at']:t['at']+t['n']].astype(np.float64);T=a[:,0]-a[0,0];b=a[:,1:].reshape(len(a),-1,12);st=np.empty(len(a),object);k=t['tg']
    for i,(s,g) in enumerate(k): st[s:(k[i+1][0] if i+1<len(k) else len(a))]=g
    return T,b,st,np.array(t['ref'])
def runs(mask,gap=0):
    o=[];i=0;n=len(mask)
    while i<n:
        if mask[i]:
            j=i
            while j<n and (mask[j] or mask[j:j+gap+1].any()): j+=1
            o.append((i,j));i=j
        else: i+=1
    return o
def gauss(x,dt,s):
    # 時間でならす。端は傾きを保って延ばす(止まって見えるのを防ぐ)
    n=max(1,int(3*s/dt));w=np.exp(-.5*(np.arange(-n,n+1)*dt/s)**2);w/=w.sum();m=min(len(x)-1,max(1,n//3));a=(x[m]-x[0])/m;b=(x[-1]-x[-1-m])/m
    p=np.concatenate([x[0]+a*np.arange(-n,0)[:,None],x,x[-1]+b*np.arange(1,n+1)[:,None]]);return np.stack([np.convolve(p[:,k],w,'valid') for k in range(x.shape[1])],1)
def sample(T,b,i,j):
    # ゲーム内の時刻で30コマ/秒に取り直す(当たった時の「止め」は入らない)
    t=T[i:j]-T[i];n=max(2,int(round(t[-1]*FPS))+1);u=np.minimum(np.arange(n)/FPS,t[-1]);k=np.clip(np.searchsorted(t,u,'right')-1,0,len(t)-2);w=((u-t[k])/np.maximum(t[k+1]-t[k],1e-6))[:,None,None];a=b[i:j][k];c=b[i:j][k+1]
    q0=a[:,:,3:7];q1=c[:,:,3:7];q1=np.where((q0*q1).sum(-1,keepdims=True)<0,-q1,q1);o=a*(1-w)+c*w;o[:,:,3:7]=qnorm(q0*(1-w)+q1*w)
    cut=np.linalg.norm(c[:,:1,:3]-a[:,:1,:3],axis=-1)>40 # 1/60秒で40mを超える飛びは、間を作らない
    return np.arange(n)/FPS,np.where(cut[:,:,None],a,o)
def headq(b,c):
    # 向き(水平)。c['前']=[後ろの骨,前の骨] があればその2点、なければ1本目の骨の -z
    if c.get('ax') is not None: v=b[:,c['ax'][1],:3]-b[:,c['ax'][0],:3]
    else: v=qrot(b[:,c.get('hb',0),3:7],np.array([0,0,-1.]))
    v=v.copy();v[:,1]=0;return v
def frame(b,how,c,yref,free=False):
    # 引く動き。戻り値=(位置,水平の向き)。固定=始まりの場所と向きに置く / 水平=横の移動と向きを引く / 道=高さも引く
    i=c.get('cb') or [0];p=b[:,i,:3].mean(1);v=headq(b,c);n=len(b)
    if how.startswith('固定'):
        k=slice(0,1) if not c.get('mid') else slice(None);P=np.tile(p[k].mean(0),(n,1));P[:,1]=yref;v0=v[k].mean(0);a=np.full(n,np.arctan2(-v0[0],-v0[2]))
        if '向き' in how: a=yaws(v)
        return P,a
    # なるべくゆっくりした移動だけを引き、上下の揺れや踏み込みは残す。残りが体の大きさの2割を超える時は、引く速さを上げる
    for s in(c.get('s',.4),.4,.25,.15,.09,.05,0):
        P=gauss(p,1/FPS,s) if n>4 and s else p.copy();d=(P-p)*([1,0,1] if how=='水平' else 1)
        if np.linalg.norm(d,axis=1).max()<=c.get('lim',1e9): break
    if how=='水平': P[:,1]=yref
    a=yaws(v)
    if free: a[:]=a[0]
    return P,a
def yaws(v,s=.45):
    a=np.unwrap(np.arctan2(-v[:,0],-v[:,2]));return gauss(a[:,None],1/FPS,s)[:,0] if len(a)>4 else a
def local(b,P,a,par,sc):
    q0=qinv(qyaw(a))[:,None];p=qrot(np.broadcast_to(q0,b[:,:,3:7].shape),b[:,:,:3]-P[:,None]);q=qmul(np.broadcast_to(q0,b[:,:,3:7].shape),b[:,:,3:7]);s=np.maximum(b[:,:,7]/sc,1e-3)
    T=p.copy();Q=q.copy();S=s.copy()
    for i,k in enumerate(par):
        if k>=0: iq=qinv(q[:,k]);T[:,i]=qrot(iq,p[:,i]-p[:,k])/s[:,k,None];Q[:,i]=qmul(iq,q[:,i]);S[:,i]=s[:,i]/s[:,k]
    return T,qcont(qnorm(Q)),S,p
# --- 絵
GLOW=[[1,.26,.045],[.10,.86,1.]] # ゲームの灯の色(光の量に掛ける。線形)
def image(base,col,cache):
    from PIL import Image
    os.makedirs(cache,exist_ok=True);o=[]
    def out(tag,f,q):
        p=f"{cache}/{os.path.basename(base)}_{tag}_{col}_{int(os.path.getmtime(base+'_a.webp'))}.jpg"
        if not os.path.exists(p):
            im=f();im.save(p+f'.{os.getpid()}','JPEG',quality=q,subsampling=0,optimize=True);os.replace(p+f'.{os.getpid()}',p)
        o.append(open(p,'rb').read())
    def glow():
        a=np.asarray(Image.open(base+'_a.webp').convert('RGBA'))[:,:,3];x=(np.arange(256)/255)[:,None]*np.array(GLOW[col]);x=np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055);return Image.fromarray((x*255+.5).astype(np.uint8)[a])
    out('色',lambda:Image.open(base+'_a.webp').convert('RGB'),94);out('法線',lambda:Image.open(base+'_n.webp').convert('RGB'),95);out('遮蔽粗さ金属',lambda:Image.open(base+'_o.webp').convert('RGB'),93);out('光',glow,93);return o
def material(g,name,imgs,glow,src):
    t=[g.tex(b,f'{src}_{n}') for b,n in zip(imgs,['色','法線','遮蔽粗さ金属','光'])];g.j['materials'].append({'name':name,'doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':t[0]},'metallicRoughnessTexture':{'index':t[2]}},'normalTexture':{'index':t[1]},'occlusionTexture':{'index':t[2]},'emissiveTexture':{'index':t[3]},'emissiveFactor':[1,1,1],'extensions':{'KHR_materials_emissive_strength':{'emissiveStrength':round(float(glow),2)}}});g.j['extensionsUsed']=['KHR_materials_emissive_strength']
def mesh(path,sc):
    b=open(path,'rb').read();l=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+l]);q=h['lods'][0];o=4+l;v=np.frombuffer(b,np.dtype([('p','<f4',3),('n','i1',4),('uv','<f4',2),('j','u1',4),('w','u1',4)]),q['v'][1],o+q['v'][0]);ix=np.frombuffer(b,'<u4',q['i'][1],o+q['i'][0])
    n=v['n'][:,:3].astype(np.float32);l=np.linalg.norm(n,axis=1,keepdims=True);n=np.where(l>0,n/np.maximum(l,1e-6),[0,1,0]).astype(np.float32);w=v['w'].astype(np.int32);j=v['j'].copy();k=w.argmax(1);w[np.arange(len(w)),k]+=255-w.sum(1);j[w==0]=0
    return h,v['p'].astype(np.float32)*sc,n,v['uv'].astype(np.float32),j,w.astype(np.uint8),ix
def times(g,C,n):
    if n not in C: C[n]=g.acc(np.arange(n,dtype=np.float32)/FPS,mm=True)
    return C[n]
def animate(g,name,T,Q,S,rest,nodes,TC):
    n=len(T);ch=[];sm=[]
    def put(i,path,x,r,e):
        x=x.astype(np.float32)
        if np.abs(x-r).max()<e and path!='rotation': x=x[:1]
        elif np.abs(x-x[:1]).max()<e*.2: x=x[:1]
        sm.append({'input':times(g,TC,len(x)),'interpolation':'LINEAR','output':g.acc(x)});ch.append({'sampler':len(sm)-1,'target':{'node':nodes[i],'path':path}})
    for i in range(T.shape[1]): put(i,'translation',T[:,i],rest[i],1e-3);put(i,'rotation',Q[:,i],np.array([0,0,0,1.]),1e-4);put(i,'scale',np.repeat(S[:,i,None],3,1),1,1e-3)
    g.j.setdefault('animations',[]).append({'name':name,'samplers':sm,'channels':ch})
def boneix(m,L): N={b['n']:i for i,b in enumerate(m['bones'])};return [N[x] for x in L]
def cuts(m,A,c):
    # クリップ.json の [名前, 状態の正規表現, {置き方,最長,前,後,番}] に合う区間を選ぶ
    tr=[track(m,A,t)+(t,) for t in m['tracks']];out=[]
    for name,pat,*o in c['clips']:
        o=o[0] if o else {};L=[]
        for T,b,st,ref,t in tr:
            hit=np.array([bool(re.search(pat,s)) for s in st])
            for i,j in runs(hit,3):
                a=max(0,np.searchsorted(T,T[i]-o.get('前',0)));e=min(len(T),np.searchsorted(T,T[j-1]+o.get('後',0))+1);L.append((T[min(e,len(T))-1]-T[a],T,b,a,e,t))
        if not L: print('  区間なし',m['name'],name,pat);continue
        lo,hi=o.get('最短',.3),o.get('最長',20);G=[x for x in L if x[0]>=lo] or L
        if '番' in o: x=G[min(o['番'],len(G)-1)]
        else: md=np.median([min(x[0],hi) for x in G]);x=min(G,key=lambda x:abs(min(x[0],hi)-md))if not o.get('長い') else max(G,key=lambda x:min(x[0],hi))
        d,T,b,i,j,t=x
        if d>hi: j=np.searchsorted(T,T[i]+hi) if not o.get('終わり') else j;i=i if not o.get('終わり') else np.searchsorted(T,T[j-1]-hi)
        out.append((name,o,T,b,i,j,t))
    return out
def foe_clips(m,A):
    # 敵: 撃たずに飛んだ回から、姿の動きが大きく長すぎない1体の一部始終と、攻撃の見せ場を取る。倒れる姿がある敵は、撃ち落とした回から足す(無い敵は、ゲームでは倒れた瞬間に爆発して消える)
    best=fall=None
    for t in [t for t in m['tracks'] if t['ek']] or m['tracks']: # 敵の番号が無い物は、ボスに付く部品(氷の城の鏡など)
        T,b,st,ref=track(m,A,t);k=next((i for i,s in enumerate(st) if s.startswith('倒れる')),len(st))
        if k<20: continue
        q=b[:k,:,3:7];q=np.where((q[1:]*q[:-1]).sum(-1,keepdims=True)<0,-1,1)*q[1:]-q[:-1];mv=np.linalg.norm(q,axis=-1).mean()*60;L=T[k-1];s=min(L,8)+min(mv,2)*1.5+min(b[:k,:,10].max(),6)*.5-max(0,L-13)*.4+(1 if not t['dead'] else 0)
        if best is None or s>best[0]: best=(s,T,b,k,t)
        L=T[-1]-T[k-1]
        if L>.4 and (fall is None or abs(L-1.4)<abs(fall[0]-1.4)): fall=(L,T,b,k,t)
    if best is None: return []
    s,T,b,k,t=best;i=0;e=min(k,int(np.searchsorted(T,12))+1);o=[('現れてから撃墜まで' if t['dead'] else '現れてから去るまで' if e==k else '現れてからの12秒',{'how':'道'},T,b,i,e,t)]
    if T[k-1]>4:
        # 灯の強さと手足の動きがいちばん大きい所の前後
        d=b[:k,:,3:7];r=np.linalg.norm(np.diff(np.where((d*d[:1]).sum(-1,keepdims=True)<0,-d,d),axis=0),axis=-1).mean(1)*60;h=b[1:k,:,10].max(1);x=np.minimum(r/max(np.percentile(r,98),1e-6),1)+h/max(h.max(),1e-6);w=30;x=np.convolve(x,np.ones(w)/w,'same');c=T[1+int(np.argmax(np.where((T[1:k]>.8)&(T[1:k]<T[k-1]-.5),x,-1)))];o.append(('攻撃',{'how':'道'},T,b,np.searchsorted(T,max(0,c-1.4)),min(k,np.searchsorted(T,c+1.1)+1),t))
    if fall: L,T,b,k,t=fall;o.append(('倒れる',{'how':'道','free':1},T,b,k,len(T),t))
    return o
def build(d,out,n,cfg,cache):
    m,A=rec(d,n);c=dict(cfg.get(n,{}));par=[b['p'] for b in m['bones']];boss=m['o']['max']<=1 or n in cfg;sc=float(np.median([t['sc'] for t in m['tracks']]));h,P,N,UV,J,W,IX=mesh(os.path.join(ROOT,m['o']['base'],m['o']['file']+'.bin'),sc);O=np.array([b['o'] for b in m['bones']])*sc
    if [b['n'] for b in h['bones']]!=[b['n'] for b in m['bones']]: raise SystemExit(f'{n}: 記録の後で骨が変わった。写し直す')
    if boss and not c.get('clips'):
        # クリップ.json に無いボスは、ゲーム内の状態(act)ごとに自動で切る。名前は後から クリップ.json で付け直せる
        S={};far=0
        for q in m['tracks']:
            T,b,st,_=track(m,A,q)
            for g in dict.fromkeys(st):
                r=re.search(r'act:(\w+)(?: m:(\w+))?',g)
                if not r: continue
                s,w=r.groups();S.setdefault((s,None if s in('in','die') else w));x=b[st==g][:,0][:,[0,2]];far=max(far,0 if s in('in','die') else np.ptp(x,axis=0).max())
        c['clips']=[[{'in':'現れる','die':'倒れる'}.get(s,s)+(f'_{w}' if w else ''),rf'act:{s}\b'+(rf' m:{w}\b' if w else ''),{'最長':14}] for s,w in S];c.setdefault('置き方','水平' if far>float((P.max(0)-P.min(0)).max()) else '固定');print('  自動で切り分け',n,c['置き方'])
    if c.get('ax'): c['ax']=boneix(m,c['ax'])
    if c.get('hb'): c['hb']=boneix(m,[c['hb']])[0]
    if c.get('cb'): c['cb']=boneix(m,c['cb'])
    L=cuts(m,A,c) if boss else foe_clips(m,A)
    if not L: print('動きが無い',n);return None
    c['lim']=.2*float((P.max(0)-P.min(0)).max());y=np.concatenate([A[t['at']:t['at']+t['n']][:,1+12*np.array(c.get('cb') or [0])+1].mean(1) for t in m['tracks']]);r0=O[c.get('cb') or [0]].mean(0);yref=float(np.median(y))-0.
    lamp=np.concatenate([b[i:j,:,10].max(1) for _,_,_,b,i,j,_ in L]);g=Glb('海蛇と大鯨 書き出し');material(g,n,image(os.path.join(ROOT,m['o']['base'],m['o']['tex']),m['o']['col'],cache),np.clip(np.median(lamp),1,6),m['o']['tex'])
    at={'POSITION':g.acc(P,34962,mm=True),'NORMAL':g.acc(N,34962),'TEXCOORD_0':g.acc(UV,34962),'JOINTS_0':g.acc(J,34962),'WEIGHTS_0':g.acc(W,34962,norm=True)};g.j['meshes'].append({'name':n,'primitives':[{'attributes':at,'indices':g.acc(IX.astype(np.uint32) if len(P)>65535 else IX.astype(np.uint16),34963),'material':0}]})
    rest=np.array([O[i]-(O[p] if p>=0 else 0) for i,p in enumerate(par)]);nodes=[g.node(name=b['n'],translation=[float(x) for x in rest[i]]) for i,b in enumerate(m['bones'])]
    for i,p in enumerate(par):
        if p>=0: g.j['nodes'][nodes[p]].setdefault('children',[]).append(nodes[i])
    arm=g.node(name=n+'_骨組み',children=[nodes[i] for i,p in enumerate(par) if p<0]);ib=np.tile(np.eye(4,dtype=np.float32).reshape(-1),(len(O),1));ib[:,12:15]=-O;g.j['skins']=[{'name':n,'joints':nodes,'skeleton':arm,'inverseBindMatrices':g.acc(ib.astype(np.float32))}]
    ms=g.node(name=n,mesh=0,skin=0);g.j['scenes'][0]['nodes']=[g.node(name=n+'_全体',children=[arm,ms])];TC={};info=[]
    for name,o,T,b,i,j,t in L:
        how=o.get('how') or o.get('置き方') or c.get('置き方','固定');_,B=sample(T,b,i,j);F,a=frame(B,how,{**c,**{k:v for k,v in o.items() if k!='clips'}},yref,o.get('free'));mv=np.linalg.norm(B[:,c.get('cb') or [0],:3].mean(1)-F,axis=1);mv=np.ptp(mv) if how[:2]=='固定' else mv.max();F=F-qrot(qyaw(a),np.tile(r0*[0 if how=='x' else 1,1,1],(len(a),1)));TT,Q,S,w=local(B,F,a,par,sc);animate(g,name,TT,Q,S,rest,nodes,TC);info.append({'名':name,'秒':round((len(B)-1)/FPS,2),'コマ':len(B),'置き方':how,'胴の動き_m':round(float(mv),1),'元':t['run']})
    os.makedirs(out,exist_ok=True);p=f'{out}/{n}.glb';g.save(p);r={'名前':n,'面':m['stage'],'面数':len(IX)//3,'骨':len(par),'大きさ_m':[round(float(x),1) for x in P.max(0)-P.min(0)],'MB':round(os.path.getsize(p)/1e6,1),'クリップ':info};print(n,r['面数'],'面',r['骨'],'骨',r['MB'],'MB',' / '.join(f"{x['名']} {x['秒']}秒({x['置き方']} {x['胴の動き_m']}m)" for x in info),flush=True);return r
def flow(d,n):
    m,A=rec(d,n);print('##',n,'骨',len(m['bones']))
    for t in sorted(m['tracks'],key=lambda t:-t['n'])[:2]:
        T,b,st,ref=track(m,A,t);e=[(k,s) for k,s in t['tg']];o=[]
        for x,(k,s) in enumerate(e):
            z=e[x+1][0] if x+1<len(e) else len(T);p=b[k:z,0,:3];o.append(f"{T[k]:.1f}[{re.sub('en:[^ ]* ?','',s)}]{np.ptp(p[:,0])+np.ptp(p[:,2]):.0f}/{np.ptp(p[:,1]):.0f}")
        print(' ',t['run'],f"{T[-1]:.0f}秒",' '.join(o)[:1500])
if __name__=='__main__':
    a=sys.argv[1:]
    if a and a[0]=='--流れ': d=a[1];[flow(d,n) for n in (a[2:] or sorted(x[:-5] for x in os.listdir(d) if x.endswith('.json') and not x.startswith('map_')))];sys.exit()
    d,out=a[:2];cfg=json.load(open(f'{H}/クリップ.json'));cache=os.environ.get('IMG_CACHE') or os.path.join(d,'絵');L=[]
    for n in a[2:] or sorted(x[:-5] for x in os.listdir(d) if x.endswith('.json') and not x.startswith('map_')):
        r=build(d,out,n,cfg,cache)
        if r: L.append(r)
    p=f'{out}/一覧.json';old=[x for x in (json.load(open(p)) if os.path.exists(p) else []) if x['名前'] not in [r['名前'] for r in L]];json.dump(sorted(old+L,key=lambda r:r['名前']),open(p,'w'),ensure_ascii=False,indent=1)
