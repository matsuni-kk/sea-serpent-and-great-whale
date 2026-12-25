#!/usr/bin/env python3
# 書き出した GLB を読み直して、数と中身を機械で確かめる。1つでも壊れていれば終了番号1。  検査.py <書き出しフォルダ>
#  見る物: 面数・骨数・動きの本数と長さが一覧と合うか / 番号が範囲内か / 重みの合計 / NaN / 四元数の長さ / 世界の行列の拡大 / 元の姿勢で骨が形を動かさないか / 動いた後の形の大きさ
import sys,os,json,glob,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from 四元数 import *;from glb import load,read
def world(j,T,Q,S,order,par):
    P=np.zeros_like(T);R=Q.copy();K=S.copy()
    for i in order:
        p=par[i]
        if p<0: P[:,i]=T[:,i]
        else: P[:,i]=P[:,p]+qrot(R[:,p],T[:,i]*K[:,p]);R[:,i]=qmul(R[:,p],Q[:,i]);K[:,i]=K[:,p]*S[:,i]
    return P,R,K
def check(f,want):
    e=[];j,b=load(f);ND=j['nodes'];n=len(ND);par=[-1]*n
    for i,x in enumerate(ND):
        for c in x.get('children',[]): par[c]=i
    order=[];st=[i for i in range(n) if par[i]<0]
    while st: i=st.pop();order.append(i);st+=ND[i].get('children',[])
    tri=0;pts=None;sk=j.get('skins')
    for x in ND:
        if 'mesh' not in x: continue
        for p in j['meshes'][x['mesh']]['primitives']:
            ix=read(j,b,p['indices']);v=read(j,b,p['attributes']['POSITION']);tri+=len(ix)//3
            if ix.max()>=len(v): e.append('頂点の番号が範囲の外')
            for k,a in p['attributes'].items():
                q=read(j,b,a)
                if q.dtype==np.float32 and not np.isfinite(q).all(): e.append(k+'に壊れた値')
                if len(q)!=len(v): e.append(k+'の数が違う')
            if abs(np.linalg.norm(read(j,b,p['attributes']['NORMAL']),axis=1)-1).max()>.01: e.append('法線の長さ')
            m=j['materials'][p['material']]
            if sk:
                w=read(j,b,p['attributes']['WEIGHTS_0']).astype(int);J=read(j,b,p['attributes']['JOINTS_0'])
                if (w.sum(1)!=255).any(): e.append('重みの合計')
                if J.max()>=len(sk[0]['joints']): e.append('骨の番号が範囲の外')
                pts=(v[::max(1,len(v)//3000)].astype(float),J[::max(1,len(v)//3000)],w[::max(1,len(v)//3000)]/255.)
    for k in('baseColorTexture','metallicRoughnessTexture'):
        if k not in j['materials'][0]['pbrMetallicRoughness']: e.append(k+'が無い')
    for k in('normalTexture','emissiveTexture'):
        if k not in j['materials'][0]: e.append(k+'が無い')
    from PIL import Image;import io
    for im in j['images']: v=j['bufferViews'][im['bufferView']];Image.open(io.BytesIO(bytes(b[v['byteOffset']:v['byteOffset']+v['byteLength']]))).verify()
    T0=np.array([x.get('translation',[0,0,0]) for x in ND],float);Q0=np.array([x.get('rotation',[0,0,0,1]) for x in ND],float);S0=np.array([x.get('scale',[1,1,1]) for x in ND],float)
    if sk: ib=read(j,b,sk[0]['inverseBindMatrices']).reshape(-1,4,4);P,R,K=world(j,T0[None],Q0[None],S0[None],order,par);jn=sk[0]['joints'];d=np.abs(P[0,jn]+ib[:,3,:3]).max();size=np.ptp(pts[0],0).max();d>1e-3 and e.append(f'元の姿勢で骨がずれる {d:.4f}')
    clips=[]
    for a in j.get('animations',[]):
        N=max(j['accessors'][s['input']]['count'] for s in a['samplers']);t=0;T=np.tile(T0,(N,1,1));Q=np.tile(Q0,(N,1,1));S=np.tile(S0,(N,1,1))
        for c in a['channels']:
            s=a['samplers'][c['sampler']];x=read(j,b,s['output']);ti=read(j,b,s['input']);t=max(t,float(ti[-1]))
            if not np.isfinite(x).all(): e.append(a['name']+'に壊れた値')
            if len(ti)>1 and abs(np.diff(ti)-1/30).max()>1e-3: e.append(a['name']+'の時刻の間隔')
            if len(ti)!=len(x) : e.append(a['name']+'の数が違う')
            {'translation':T,'rotation':Q,'scale':S}[c['target']['path']][:,c['target']['node']]=x
        if abs(np.linalg.norm(Q,axis=-1)-1).max()>1e-3: e.append(a['name']+'の回転の長さ')
        P,R,K=world(j,T,Q,S,order,par);g=dict(k=float(K.max()),far=float(np.linalg.norm(P,axis=-1).max()))
        if sk:
            v,J,w=pts;O=-ib[:,3,:3];jj=np.array(jn);lo=np.full(3,1e9);hi=-lo;big=0
            for q in range(0,N,max(1,N//12)):
                X=(P[q,jj][J]+qrot(R[q,jj][J],(v[:,None]-O[J])*K[q,jj][J]));X=(X*w[:,:,None]).sum(1);big=max(big,np.ptp(X,0).max())
            g['ふくらみ']=big/size
            if big/size>3: e.append(f"{a['name']}で形が{big/size:.1f}倍に広がる")
        if g['k']>4 or g['far']>3000: e.append(f"{a['name']}の行列が極端 {g}")
        clips.append((a['name'],round(t,2),round(g.get('ふくらみ',1),2),round(g['k'],2),round(g['far'])))
    if want:
        if tri!=want['面数']: e.append(f"面数 {tri}≠{want['面数']}")
        nb=len(jn) if sk else want['骨']
        if nb!=want['骨']: e.append('骨数')
        if [c['名'] for c in want['クリップ']]!=[c[0] for c in clips] or any(abs(c['秒']-d[1])>.05 for c,d in zip(want['クリップ'],clips)): e.append('動きの名前か長さ')
    else: e.append('一覧に無い')
    return tri,len(jn) if sk else len(ND),clips,e
if __name__=='__main__':
    D=sys.argv[1];bad=0;tot=0;n=0
    for f in sorted(glob.glob(D+'/*/*.glb')):
        w={r['名前']:r for r in json.load(open(os.path.dirname(f)+'/一覧.json'))};k=os.path.basename(f)[:-4]
        try: tri,nb,c,e=check(f,w.get(k))
        except Exception as x: tri=nb=0;c=[];e=[repr(x)]
        tot+=os.path.getsize(f);n+=1;bad+=bool(e);print('×' if e else '○',os.path.relpath(f,D),tri,'面',nb,'骨',len(c),'本',' '.join(f'{q[0]}={q[1]}秒(広がり{q[2]} 拡大{q[3]})' for q in c),' / '.join(dict.fromkeys(e)))
    print(n,'個',round(tot/1e6),'MB 不合格',bad);sys.exit(1 if bad or not n else 0)
