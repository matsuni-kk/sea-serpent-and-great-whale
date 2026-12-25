#!/usr/bin/env python3
# 海の面の生き物(海蛇の部品・大鯨・敵)を GLB にする。動きは計算(src/wgsl_cre*.js の変形)なので、形と絵だけを入れる
#  海.py <出力先フォルダ>
import sys,os,io,json,struct,numpy as np
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(os.path.dirname(H));sys.path.insert(0,H)
from glb import Glb;from PIL import Image
C=R+'/assets/cre/';out=sys.argv[1];os.makedirs(out,exist_ok=True)
# 名前: (形, 絵, 1単位の長さm)  src/creature.js の DEF と同じ組
L={'大鯨':('whale3','whale',300),'海蛇_頭':('head3','head2',.5),'海蛇_花びらの顎':('petal3','petal2',.5),'海蛇_喉':('throat','forms',.575),'海蛇_胴の節':('seg3','seg2',26),'海蛇_尾':('tail','forms',.8),'海蛇_核':('core','core',.13),'敵_エイ':('ray','ray',20),'敵_クラゲ':('kurage','kurage',1),'敵_ヤゴ':('yago','yago',2),'敵_戦闘機':('fighter','fighter',2)}
def jpg(im,q=92):b=io.BytesIO();im.convert('RGB').save(b,'JPEG',quality=q,subsampling=0);return b.getvalue()
S=[]
for n,(m,t,k) in L.items():
    b=open(C+m+'.bin','rb').read();l=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+l]);o=4+l;st=h.get('st',24);q=h['lods'][0]
    D=[('p','<f4',3),('n','i1',4),('uv','<f4',2)]+([('vc','u1',4),('mk','u1',4)] if st==32 else []);V=np.frombuffer(b,np.dtype(D),q['v'][1],o+q['v'][0]);I=np.frombuffer(b,'<u4',q['i'][1],o+q['i'][0]).reshape(-1,3)
    P=(V['p']*k).astype(np.float32);N=V['n'][:,:3].astype(np.float32);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6)
    g=Glb('海蛇と大鯨');a=Image.open(C+t+'_a.webp');nm=np.asarray(Image.open(C+t+'_n.webp').convert('RGB')).astype(np.float32)/127.5-1;nm=np.dstack([nm[...,0],nm[...,1],np.sqrt(np.clip(1-nm[...,0]**2-nm[...,1]**2,0,1))]);T=[g.tex(jpg(a),n+'_色'),g.tex(jpg(Image.fromarray(((nm+1)*127.5).clip(0,255).astype(np.uint8))),n+'_凹凸'),g.tex(jpg(Image.open(C+t+'_o.webp')),n+'_陰と粗さと金属')]
    M=[{'name':n,'doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':T[0]},'metallicRoughnessTexture':{'index':T[2]}},'normalTexture':{'index':T[1]},'occlusionTexture':{'index':T[2]}}]
    if os.path.exists(C+t+'_e.webp'):M[0]['emissiveTexture']={'index':g.tex(jpg(Image.open(C+t+'_e.webp')),n+'_光')};M[0]['emissiveFactor']=[1,1,1]
    A={'POSITION':g.acc(P,34962,mm=True),'NORMAL':g.acc(N,34962),'TEXCOORD_0':g.acc(np.ascontiguousarray(V['uv']).astype(np.float32),34962)};PR=[]
    if st==32: # 頂点に色と、絵を使わない所の印がある
        vc=V['vc']/255.;mk=V['mk']/255.;c=np.clip(vc[:,:3]**2*2*(2.1+(1.12-2.1)*mk[:,2:3]),0,1);A['COLOR_0']=g.acc(np.c_[c,np.ones(len(c))].astype(np.float32),34962);bare=(mk[I][:,:,1]>.5).all(1);M.append({'name':n+'_地金','doubleSided':True,'pbrMetallicRoughness':{'metallicFactor':.6,'roughnessFactor':float(vc[:,3][mk[:,1]>.5].mean()) if (mk[:,1]>.5).any() else .5}})
        for w,x in((I[~bare],0),(I[bare],1)):
            if len(w):PR.append({'attributes':A,'indices':g.acc(w.reshape(-1).astype(np.uint32),34963),'material':x})
    else:PR=[{'attributes':A,'indices':g.acc(I.reshape(-1).astype(np.uint32),34963),'material':0}]
    g.j['materials']=M;g.j['meshes'].append({'name':n,'primitives':PR});g.j['scenes'][0]['nodes'].append(g.node(name=n,mesh=0));f=f'{out}/{n}.glb';g.save(f);s=P.max(0)-P.min(0);S.append(dict(名前=n,面=len(I),大きさm=[round(float(v),1) for v in s],MB=round(os.path.getsize(f)/1e6,1)));print(S[-1],flush=True)
json.dump(S,open(out+'/一覧.json','w'),ensure_ascii=False,indent=1)
