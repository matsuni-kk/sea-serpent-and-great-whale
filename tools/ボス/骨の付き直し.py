# 敵の立体で、別の部分の骨に付いてしまった点を正しい骨へ移す。形・絵・枚数は変えない。何度実行しても同じ結果になる
#  python3 tools/ボス/骨の付き直し.py        assets/boss を直す(立体を組み直した後は、これも実行する)
# 切り分けの面だけでは、同じ面の向こうにある別の部分(後ろの脚・尾の先・耳)まで一緒に付くため、位置の条件で移す
import struct,json,numpy as np
X,Y,Z=0,1,2
FIX={ # 名前:[(元の骨, 条件, 移す先)]
'jungle_mantis':[(['a1L','a1R','a2L','a2R','a3L','a3R'],lambda p:p[:,Z]>-1.25,'body')], # 中脚の先と腹の脇が鎌に付いていた
'deep_angler':[(['lure'],lambda p:p[:,Z]>-5.2,'body')],                                # 尾びれの先と背のとげが提灯に
'deep_keeper':[(['tankR'],lambda p:p[:,X]<0,'tankL')],                                 # 左のタンクのつまみが右のタンクに
'storm_fish':[(['wR','wL'],lambda p:p[:,Y]>.35,'body')],                               # 背中の砲の一部が翼に
'under_lizard':[(['t1','t2'],lambda p:p[:,Y]>3,'t3')],                                 # 尾の先が尾の真ん中に
'under_beetle':[(['gR','gL'],lambda p:(abs(p[:,X])<4.1)&(p[:,Z]<-4.4),'body'),(['qR'],lambda p:p[:,Z]<-1.5,'gR'),(['qL'],lambda p:p[:,Z]<-1.5,'gL')], # 前脚が根元と先で別の骨に
'volcano_turtle':[(['head'],lambda p:p[:,Y]<-2.3,'body')],                             # 胸の角が頭に
'volcano_bat':[(['w1L','w1R'],lambda p:(abs(p[:,X])<1.03)&(p[:,Z]<-1.19),'body')], # 耳の先が翼に
'ice_bat':[(['w1L','w1R'],lambda p:p[:,Z]<-.9,'body'),(['icicle'],lambda p:(p[:,Y]>-1)&(abs(p[:,Z]-.1)>.8),'body')], # 耳が翼に、足先がつららに
}
for nm,R in FIX.items():
    f=f'assets/boss/{nm}.bin';b=bytearray(open(f,'rb').read());l=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+l]);O=4+l;N=[x['n'] for x in h['bones']];c=[]
    for L in h['lods']:
        n=L['v'][1];o=O+L['v'][0];V=np.frombuffer(b,np.uint8,n*32,o).reshape(n,32).copy();P=V[:,:12].copy().view('<f4').reshape(n,3);J=V[:,24:28];W=V[:,28:32];k=0
        for A,C,T in R:
            m=C(P)[:,None]&np.isin(J,[N.index(a) for a in A])&(W>0);J[m]=N.index(T);k+=int(m.any(1).sum())
        V[:,24:28]=J;b[o:o+n*32]=V.tobytes();c.append(k)
    open(f,'wb').write(b);print(nm,'移した点',c)
