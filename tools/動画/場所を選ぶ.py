# 動画/作業/<面>_探す.json から、道中の8つの型(動画/台本/型.mjs)に合う場所を選び、台本の下書きを書き出す。 python3 tools/動画/場所を選ぶ.py <面>…  → 動画/台本/下書き/<面>.mjs
import json,sys,os,re
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PT=dict(kill=1,mhit=.4,vhit=.3,mass=3,wipe=3.5,chain=1.5,cblast=1.5,squad=1,blow=.6,splash=.2,erupt=.8,gopen=3,gbreak=3,open=1,bolide=.8,lzfire=1.2,charged=.4,loop=2,roll=.4)
Z={'tt_tink','lzoff','lzon','item','bfull','tempo','ring','vopen','cryl','cryb','cryo','cryh'}
def pt(e):
    t=e['t']
    if t in Z:return 0
    p=PT.get(t,2 if re.search(r'down|boom|break|fall|burst|leap|breach|meteor',t) else .4)
    return p*(1+(e.get('n') or 4)/8 if t=='mass' else 1)
def win(D):
    W=[]
    for r in D:
        if r['c'].get('from')==2:continue
        for i in range(2,21):
            t=i*.2;L=[e for e in r['L'] if t+.2<=e[0]<t+1.5]
            W.append(dict(s=r['c']['s'],d=r['c']['seed'],at=round(1.5+t,1),p=sum(pt(e[1]) for e in L),k=sum(e[1]['t'] in('kill','mhit') for e in L),z=r['z'],g=sum(e[1]['t'] in('wipe','mass','cblast') for e in L),ms=r.get('ms',0)))
    return W
def pick(W,key,n,used,gap,zones,cap):
    # 場所が足りない面は、離す間隔と同じ種類の上限を段々ゆるめる
    o=[]
    for g,c in((gap,cap),(600,cap+1),(350,cap+2),(200,99),(-1,99)):
        for w in sorted(W,key=key):
            if len(o)>=n:return o
            if any(abs(w['s']-u['s'])<g or(w['s']==u['s']and w['d']==u['d']and abs(w['at']-u['at'])<1.8) for u in used+o) or zones.get(w['z'],0)>=c:continue
            o.append(w);zones[w['z']]=zones.get(w['z'],0)+1
    return o
M={'deep': ('ocean', 1.15, 1.5), 'desert': ('canyon', 1.05, 6), 'ice': ('snow', 1.2, 0), 'jungle': ('canyon', 1.1, 1.4), 'moon': ('tunnel', 1.1, 0), 'night': ('city', 1.2, 0), 'sea': ('ocean', 1.05, 0), 'ship': ('tunnel', 1.2, 1.5), 'sky': ('snow', 1.05, 1.6), 'space': ('city', 1.15, 1.4), 'storm': ('rift', 1.1, 1.4), 'under': ('tunnel', 1.3, 1.4)} # 面ごとの曲・明るさ・自機の照明
for id in sys.argv[1:]:
    W=win(json.load(open(f'{R}/動画/作業/{id}_探す.json')));zs=len({w['z'] for w in W});cap=2 if zs>=5 else 4;zn={}
    hot=pick(W,lambda w:-(w['k']+w['p']*.3),3,[],900,zn,cap);big=pick(W,lambda w:-(w['g']*3+w['p']*.5),1,hot,900,zn,cap);calm=pick(W,lambda w:(w['p']>1.5,abs(w['at']-3)),4,hot+big,900,zn,cap)
    calm.sort(key=lambda w:w['s']);T=[('下から',calm,0),('裂けて去る',calm,1),('砲の横',hot,0),('正面',hot,1),('振り抜く',calm,2),('目の前',calm,3),('回り込み',hot,2),('大出力',big,0)]
    o=["import*as K from'../型.mjs';","// 場所を選ぶ.py の下書き。絵を見て直してから 動画/台本/"+id+".mjs へ移す",f"export default{{title:'',music:'{M[id][0]}',expo:{M[id][1]}{',key:'+str(M[id][2]) if M[id][2] else ''},cuts:["]
    for n,L,i in T:
        if i<len(L):w=L[i];o.append(f" K.{n}({w['s']},{w['at']},{w['d']}), // {w['z']} 倒す{w['k']} 点{w['p']:.1f}")
    o.append(']};');os.makedirs(f'{R}/動画/台本/下書き',exist_ok=True);open(f'{R}/動画/台本/下書き/{id}.mjs','w').write('\n'.join(o)+'\n');print(id,'場所の種類',zs);print('\n'.join(o[3:-1]))
