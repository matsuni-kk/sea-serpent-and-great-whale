#!/usr/bin/env python3
# 自機の GLB を作る。ゲームの自機は絵を持たず、材質を画面上の計算で描いている。その計算(src/wgsl_jet.js)を1枚の絵へ焼き、部品ごとの節に動きを付ける
#  自機.py <記録の置き場(写す.mjs を JET=1 で動かした物)> <出力先フォルダ> [絵の大きさ]
import sys,os,json,gzip,struct,io,numpy as np
H=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(H));sys.path.insert(0,H)
from 四元数 import *;from glb import Glb;import 組む as K
from PIL import Image
FPS=30;rec,out=sys.argv[1:3];SZ=int(sys.argv[3]) if len(sys.argv)>3 else 4096
b=gzip.decompress(open(ROOT+'/assets/jet_mesh.bin','rb').read());l=struct.unpack('<I',b[:4])[0];HD=json.loads(b[4:4+l]);V=np.frombuffer(b,np.dtype([('p','<f4',3),('n','<i2',2),('at','u1',4),('uv','<u2',2)]),HD['nv'],4+l);IX=np.frombuffer(b,'<u4',HD['ni'],4+l+HD['nv']*24);AT=np.frombuffer(b,'u1',HD['atlas'][0]*HD['atlas'][1],4+l+HD['nv']*24+HD['ni']*4).reshape(HD['atlas'][::-1])
o=V['n'].astype(np.float64)/32767;N=np.stack([o[:,0],o[:,1],1-np.abs(o).sum(1)],1);m=N[:,2]<0;N[m,:2]=(1-np.abs(N[m][:,[1,0]]))*np.where(N[m][:,:2]>=0,1,-1);N=N/np.linalg.norm(N,axis=1,keepdims=True)
P=V['p'].astype(np.float64);MT=np.round(V['at'][:,1]).astype(int);AO=V['at'][:,0]/255;RND=V['at'][:,2]/255;PAR=V['at'][:,3]/255;UV0=V['uv']/65535
PARTS={k:IX[v[2]:v[2]+v[3]].reshape(-1,3)+0+(v[0] if v[1] and IX[v[2]:v[2]+v[3]].max(initial=0)<v[1] else 0) for k,v in HD['parts'].items() if v[1] and k!='missile'}
# --- 面を向きごとにまとめて平らに切り開き、1枚の絵へ詰める
T=np.concatenate(list(PARTS.values()));TP=np.concatenate([[k]*len(v) for k,v in PARTS.items()]);tm=MT[T[:,0]];bake=~np.isin(tm,[7,9,14,16]) # 7=文字と線の標識 9,14=翼端灯 16=ねじの周りの磨かれ跡(ほぼ見えないので省く)
fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);ok=np.linalg.norm(fn,axis=1)>1e-10;ax=np.abs(fn).argmax(1);sg=np.take_along_axis(fn,ax[:,None],1)[:,0]>0;key=ax*2+sg;B=np.where(bake&ok)[0]
par=np.arange(len(T))
def find(x):
    while par[x]!=x: par[x]=par[par[x]];x=par[x]
    return x
pk=np.unique(np.round(P*1e4).astype(np.int64),axis=0,return_inverse=True)[1].reshape(-1);E={}
for t in B:
    q=pk[T[t]]
    for a,c in((0,1),(1,2),(2,0)):
        e=(min(q[a],q[c]),max(q[a],q[c]),key[t],TP[t]);u=E.get(e)
        if u is None: E[e]=t
        else: par[find(t)]=find(u)
root=np.array([find(t) for t in B]);AXS=[(1,2),(0,2),(0,1)];ch={}
for t,r in zip(B,root): ch.setdefault(r,[]).append(t)
C=[]
for r,L in ch.items():
    L=np.array(L);a,c=AXS[ax[r]];q=P[T[L]][:,:,[a,c]];lo=q.reshape(-1,2).min(0);C.append([L,lo,q.reshape(-1,2).max(0)-lo])
def pack(d):
    x=y=h=2;h=0;o=[]
    for i in sorted(range(len(C)),key=lambda i:-C[i][2][1]):
        w,k=[int(np.ceil(v*d))+5 for v in C[i][2]]
        if x+w>SZ-2: x=2;y+=h;h=0
        o.append((i,x,y));x+=w;h=max(h,k)
        if y+h>SZ-2 or w>SZ-4: return None
    return o
lo,hi=20,3000
for _ in range(24):
    d=(lo+hi)/2
    if pack(d): lo=d
    else: hi=d
D=lo;UVN=np.zeros((len(T),3,2));tri=np.full((SZ,SZ),-1,np.int32);bx=np.zeros((SZ,SZ,2),np.float32)
for i,x,y in pack(D):
    L,l0,_=C[i];a,c=AXS[ax[L[0]]];q=(P[T[L]][:,:,[a,c]]-l0)*D+[x+2,y+2];UVN[L]=q/SZ
    for t,(p0,p1,p2) in zip(L,q):
        x0,y0=np.floor(np.minimum(np.minimum(p0,p1),p2)-1.6).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(p0,p1),p2)+1.6).astype(int);gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);e1=p1-p0;e2=p2-p0;dt=e1[0]*e2[1]-e1[1]*e2[0]
        if abs(dt)<1e-9: continue
        u=((gx-p0[0])*e2[1]-(gy-p0[1])*e2[0])/dt;v=(e1[0]*(gy-p0[1])-e1[1]*(gx-p0[0]))/dt;h1=abs(dt)/max(np.linalg.norm(e2),1e-6);h2=abs(dt)/max(np.linalg.norm(e1),1e-6);h3=abs(dt)/max(np.linalg.norm(p2-p1),1e-6);dd=np.minimum(np.minimum(u*h1,v*h2),(1-u-v)*h3) # 端の外へ1.5画素はみ出して塗り、継ぎ目を防ぐ
        S=(slice(y0,y1+1),slice(x0,x1+1));cur=tri[S];w=(dd>=0)|((dd>-1.6)&(cur<0));cur[w]=t;bx[S][w]=np.stack([u,v],-1)[w]
print('切り開いた面の束',len(C),'細かさ',round(D),'画素/m','埋まり',round((tri>=0).mean(),2),flush=True)
# --- 模様(src/wgsl_light.js の BAKE_NOISE2 と同じ式)
def noise():
    U=np.uint32
    def h(x,y,s):
        x=(x.astype(U)*U(1597334677))^(y.astype(U)*U(3812015801))^U((s*2798796415)&0xffffffff);x=(x^(x>>U(15)))*U(2246822519);x^=x>>U(13);y=x*U(3266489917);a=(y>>U(8)).astype(float)/16777216*6.2831853;return np.cos(a),np.sin(a)
    def g(x,y,p,s):
        ix=np.floor(x).astype(int);iy=np.floor(y).astype(int);fx=x-ix;fy=y-iy;f=lambda t:t*t*t*(t*(t*6-15)+10);r=[]
        for dy in(0,1):
            for dx in(0,1): c,k=h((ix+dx)%p,(iy+dy)%p,s);r.append(c*(fx-dx)+k*(fy-dy))
        return (r[0]*(1-f(fx))+r[1]*f(fx))*(1-f(fy))+(r[2]*(1-f(fx))+r[3]*f(fx))*f(fy)
    y,x=np.mgrid[0:512,0:512];x=(x+.5)/512;y=(y+.5)/512;o=[]
    with np.errstate(over='ignore'):
        for b0,s in((4,1),(6,40),(5,90),(9,150)):
            a=.5;r=0;f=b0
            for k in range(7): r=r+a*g(x*f,y*f,f,s+k);a*=.55;f*=2
            o.append(np.clip(r*.95+.5,0,1))
    return np.stack(o,-1).astype(np.float32)
M=[noise()]
while M[-1].shape[0]>1: q=M[-1];M.append((q[::2,::2]+q[1::2,::2]+q[::2,1::2]+q[1::2,1::2])/4)
def nz(u,v,k):
    m=M[int(np.clip(round(np.log2(max(1e-9,k*512/D))),0,9))];n=len(m);x=u*n-.5;y=v*n-.5;ix=np.floor(x).astype(int);iy=np.floor(y).astype(int);fx=(x-ix)[:,None];fy=(y-iy)[:,None];g=lambda a,b:m[b%n,a%n];return (g(ix,iy)*(1-fx)+g(ix+1,iy)*fx)*(1-fy)+(g(ix,iy+1)*(1-fx)+g(ix+1,iy+1)*fx)*fy
sat=lambda x:np.clip(x,0,1);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(sat((x-a)/(b-a)));mix=lambda a,b,t:a*(1-t)+b*t
# 灯は、道中でいちばん長く見る「高速」の段の色と明るさ
GL=np.array([.22,.62,1.]);LV=2.4;HEAT=.4
def shade(ti,uv):
    # wgsl_jet.js の fs の、見る角度に関わらない部分。戻り値: 色 粗さ 金属 光 傾き2つ
    I=T[ti];w=np.stack([1-uv.sum(1),uv[:,0],uv[:,1]],1);w=np.clip(w,0,1);w/=w.sum(1,keepdims=True);f=lambda A:(A[I]*(w[:,:,None] if A.ndim>1 else w)).sum(1);p=f(P);n=f(N);rnd=RND[I[:,0]];par=f(PAR);ao=f(AO);m=MT[I[0,0]];k=len(p);a=ax[ti];i=np.arange(k);x=np.where(a==0,p[:,1],p[:,0]);y=np.where(a==2,p[:,1],p[:,2])
    g1=nz(x*.23+rnd*3.7,y*.23+rnd*3.7,.23);g2=nz(x*1.9+rnd,y*1.9+rnd,1.9);fl=nz(x*1.7+rnd*.7,y*.055,1.7);g3=nz(x*9,y*9,9);g4=nz(x*31,y*31,31);wv=nz(x*.55+rnd*1.3,y*.55+rnd*1.3,.55);sc=nz(x*13+y*2.1+rnd,y*.62+rnd,13);soot=ss(4.2,6,p[:,2])*(.55+.9*fl[:,0]);c_=lambda *v:np.tile(np.array(v,float),(k,1));e=lambda q:q[:,None]
    c=c_(.012,.012,.012);r=np.full(k,.7);me=np.full(k,.5);em=np.zeros(k);gr=np.zeros(k);wp=.045;tx=np.zeros(k);ty=np.zeros(k)
    if m in(0,12):
        c=c_(.0098,.0106,.0124)*e(.8+.4*rnd);r=.66+.15*(rnd-.5);gr+=.13
        if m==12: c=c_(.0118,.0128,.0150);r=.44+.08*(rnd-.5);me[:]=.2;gr[:]=.09
        c=c*e(.8+.4*g1[:,0]);r=r+.10*(g1[:,1]-.5)+.09*(g2[:,0]-.5);s=ss(.5,.78,fl[:,0]+.25*(g2[:,1]-.5));c=c+c_(.0042,.0043,.0045)*e(s);r=r+.05*s;h=ss(.56,.7,g2[:,2]*.6+g1[:,2]*.4);r=r-.05*h;c=c*e(1-.15*h);s=np.minimum(soot,1);c=mix(c,c_(.0135,.0108,.0092)*e(.7+.6*fl[:,1]),e(s*.75));r=mix(r,.8,s*.7)
        s=ss(.7,.722,sc[:,0])*ss(.5,.62,g2[:,0]);c=c+.010*e(s);r=r-.1*s;h=g3[:,0]*.5+g2[:,1]*.36+g4[:,1]*.14+.07*par**6;q=ss(.735,.742,h);z=ss(.722,.735,h)*(1-q);c=mix(c,.036,e(z*.8));q=q>.5;c[q]=.130*(.7+.6*g4[q,0:1]);me[q]=.85;r[q]=.4;gr[q]=.05
    elif m==1:
        u=x/.0095;v=y/.0095;f_=1/D/.0095;K_=1-ss(.22,.75,f_);W_=np.mod((np.floor(u)+np.floor(v))*.25,1)*4>=1.5;W_=W_*1.;q=np.where(W_>.5,u%1,v%1)-.5;c=c_(.0125,.0134,.0152)*e((1+K_*.8*(W_-.5))*(1-K_*.6*ss(.36,.5,np.abs(q))));me[:]=.55;r=.43+.05*(g1[:,1]-.5)+.10*K_*(1-W_)+.05*(g2[:,0]-.5);gr+=.02;wp=.028;tx=np.where(W_>.5,0,q*.4*K_);ty=np.where(W_>.5,q*.4*K_,0);s=np.minimum(soot,1)*.6;c=mix(c,c_(.012,.0098,.0085),e(s));r=mix(r,.62,s)
    elif m==2:
        me[:]=.12;c=c_(.032,.0338,.0372);r=.36+.1*(g1[:,1]-.5)+.08*(g2[:,0]-.5);gr+=.05;wp=.02;h=g3[:,1]*.5+g2[:,0]*.36+g4[:,0]*.14;q=ss(.69,.7,h);z=ss(.672,.69,h)*(1-q);c=mix(c,c_(.062,.060,.056),e(z*.8));q=q>.5;c[q]=.17*(.6+.8*g4[q,1:2]);me[q]=.88;r[q]=.36;s=np.minimum(soot,1);c=mix(c,c_(.020,.0165,.014),e(s*.6));r=mix(r,.55,s*.5)
    elif m in(3,15):
        pt=(np.abs(p[:,0])<=.17)*(np.abs(p[:,1])<=.25)*(p[:,2]<=1.35);s=pt*ss(.07,.128,np.abs(p[:,0])+.03*(g2[:,0]-.5));t=ss(.7,.98,par+.1*(fl[:,1]-.5));h=sat(np.maximum(t,s*(.35+.5*par))+.1*(g2[:,2]-.5));q=mix(c_(.066,.066,.067),c_(.092,.074,.054),e(ss(.22,.48,h)))
        for v,a0,a1 in(((.074,.054,.068),.48,.66),((.046,.054,.074),.66,.82),((.050,.047,.045),.84,.98)): q=mix(q,c_(*v),e(ss(a0,a1,h)))
        br=nz(x*21+rnd,y*.9,21);c=q*e((.62+.42*fl[:,0]+.35*(br[:,0]-.5))*(.8+.4*rnd));c=mix(c,c_(.020,.018,.017),e(ss(.5,.72,g2[:,0]*.55+fl[:,2]*.45)*.65));me[:]=.9;r=.4+.16*g2[:,1]+.12*(br[:,1]-.5)+.1*h;gr+=.06;wp=.1
        if m==15: c=c*.45;r[:]=.5;h=par**2.2*(.12+.88*HEAT);em=h*h*2.6*(.55+.9*g2[:,0]);q=em>.05;c[q]=mix(mix(np.array([1,.2,.04]),GL,ss(.05,.5,HEAT)),1.,.25*par[q,None]*HEAT)
    elif m==4: c=c_(.006,.0065,.008);me[:]=0;r=.055+.03*g1[:,1];ao[:]=1;wp=0
    elif m==5: em[:]=LV*.55;c=np.tile(GL,(k,1))
    elif m==6: c=c_(.0085,.0085,.0088);me[:]=.55;r[:]=.93;gr+=.1
    elif m==8: em=9*(.35+.65*HEAT)*(.7+.6*g2[:,0]);c=np.tile(mix(mix(np.array([1,.36,.1]),GL,sat(HEAT*2)),1.,.35*HEAT),(k,1))
    elif m==10: c=c_(.105,.103,.1)*e(.6+.8*g2[:,0]);me[:]=.85;r=.34+.18*g1[:,1];gr+=.05;c=mix(c,c_(.018,.015,.012),e(ss(.5,.62,g3[:,2])*.7));q=par>.9;c[q]=.03*(.5+1.2*(((rnd*7.3+g2[:,2]*3)%1)>=.5)[q,None]);me[q]=.6;r[q]=.34
    elif m==11: c=c_(.011,.010,.0095);r[:]=.8;q=LV*.055*(par<=.6)*ss(.45,.62,g1[:,0]*.4+fl[:,0]*.6)*(.5+.5*np.sin(p[:,2]*31.4))**6;z=q>.08;em[z]=q[z];c[z]=mix(GL,np.array([1,.16,.03]),.35)
    elif m==13: me[:]=0;c=c_(.020,.010,.030);r[:]=.05;wp=0
    d=em<=.05;h=ss(4.4,6,p[:,2])*(np.abs(p[:,0])<=2.4);wa=wp*(1+2.2*h);tx=tx+d*((wv[:,0]-.5)*wa*2+(g3[:,1]-.5)*gr*.6+(g4[:,0]-.5)*gr);ty=ty+d*((wv[:,2]-.5)*wa*2+(g3[:,2]-.5)*gr*.6+(g4[:,2]-.5)*gr);return c,r,me,em,ao,tx,ty
yy,xx=np.where(tri>=0);ti=tri[yy,xx];uv=bx[yy,xx].astype(float);mm=MT[T[ti,0]];COL=np.zeros((SZ,SZ,3),np.uint8);COL[:]=26;ORM=np.zeros((SZ,SZ,3),np.uint8);ORM[:]=[255,168,128];NRM=np.zeros((SZ,SZ,3),np.uint8);NRM[:]=[128,128,255];EM=np.zeros((SZ,SZ,3),np.uint8);srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055);u8=lambda x:(np.clip(x,0,1)*255+.5).astype(np.uint8);EK=6.
for q in np.unique(mm):
    for s in np.array_split(np.where(mm==q)[0],max(1,(mm==q).sum()//400000)):
        c,r,me,em,ao,tx,ty=shade(ti[s],uv[s]);y,x=yy[s],xx[s];g=em>.05;COL[y,x]=u8(srgb(np.where(g[:,None],0,c)));EM[y,x]=u8(srgb(np.where(g[:,None],np.clip(c,0,1)*em[:,None]/EK,0)));ORM[y,x]=np.stack([u8(ao),u8(np.clip(r,.04,1)),u8(me)],1);n=np.stack([tx,-ty,np.ones_like(tx)],1);n/=np.linalg.norm(n,axis=1,keepdims=True);NRM[y,x]=u8(n*.5+.5) # 絵の縦は、機体の軸と逆向き(glTFの緑は絵の上向き)
def jpg(a,q=95): f=io.BytesIO();Image.fromarray(a).save(f,'JPEG',quality=q,subsampling=0,optimize=True);return f.getvalue()
g=Glb('海蛇と大鯨 書き出し');K.material(g,'自機',[jpg(COL,97),jpg(NRM),jpg(ORM),jpg(EM)],EK,'自機')
f=io.BytesIO();a=AT;Image.fromarray(np.dstack([np.full(a.shape+(3,),156,np.uint8),a])).save(f,'PNG',optimize=True);dt=g.tex(f.getvalue(),'標識','image/png');g.j['materials']+=[{'name':'標識','doubleSided':True,'alphaMode':'MASK','alphaCutoff':.42,'pbrMetallicRoughness':{'baseColorTexture':{'index':dt},'metallicFactor':.1,'roughnessFactor':.62}}]+[{'name':n,'pbrMetallicRoughness':{'baseColorFactor':[0,0,0,1]},'emissiveFactor':c,'extensions':{'KHR_materials_emissive_strength':{'emissiveStrength':8}}} for n,c in(('翼端灯_右_緑',[.05,1,.25]),('翼端灯_左_赤',[1,.05,.03]))]
# --- 部品の形。左右は鏡写し(節の大きさを負にせず、裏返した形を別に持つ)
def geo(ks,mir):
    pr=[];nf=0;t=np.where(np.isin(TP,ks)&(tm!=16))[0]
    for mat,sel in((0,bake[t]),(1,tm[t]==7),(3 if mir else 2,np.isin(tm[t],[9,14]))):
        q=t[sel]
        if not len(q): continue
        I=T[q].reshape(-1);u=UVN[q].reshape(-1,2) if mat==0 else UV0[I];rows=np.concatenate([I[:,None].astype(float),np.round(u,6)],1);w,inv=np.unique(rows,axis=0,return_inverse=True);inv=inv.reshape(-1,3);vi=w[:,0].astype(int);p=P[vi]*([-1,1,1] if mir else 1);n=N[vi]*([-1,1,1] if mir else 1)
        if mir: inv=inv[:,::-1]
        at={'POSITION':g.acc(p.astype(np.float32),34962,mm=True),'NORMAL':g.acc(n.astype(np.float32),34962)}
        if mat<2: at['TEXCOORD_0']=g.acc(w[:,1:].astype(np.float32),34962)
        pr.append({'attributes':at,'indices':g.acc(np.ascontiguousarray(inv.reshape(-1)).astype(np.uint32),34963),'material':mat});nf+=len(q)
    if not pr: return None,0
    g.j['meshes'].append({'name':'_'.join(ks)+('_左' if mir else ''),'primitives':pr});return len(g.j['meshes'])-1,nf
R=json.load(open(rec+'/自機.json'));A=np.fromfile(rec+'/自機.f32','<f4').reshape(-1,R['stride']).astype(float);names=[k[2:] for k in R['parts']];X=A[:,16:].reshape(len(A),-1,10);JP={'body':'胴','blade':'可変翼','cyl':'可変翼の筒','rod':'可変翼の棒','elev':'水平尾翼','vent':'排熱板','brk':'制動板','noz':'噴射口','petal':'噴射口の羽根'};GEO={};nodes=[];SL=[];faces=0;cnt={};BB=[]
root=g.node(name='自機_機体',children=[])
for s,k in enumerate(names):
    if k in('bodyF','dec','decF','bladeF','bladeD') or k not in JP: continue
    mir=X[0,s,7]<0;ks=[k]+{'body':['bodyF'],'blade':['bladeF','bladeD']}.get(k,[]);ks=[q for q in ks if q in PARTS]
    for M_ in((False,True) if k=='body' else (mir,)):
        if (k,M_) not in GEO: GEO[k,M_]=geo(ks,M_)
        BB.append(qrot(np.broadcast_to(X[0,s,3:7],(1,4)),P[np.unique(np.concatenate([PARTS[q] for q in ks]))]*([-1,1,1] if M_ else 1)*np.abs(X[0,s,7:10]))+X[0,s,:3])
        me,nf=GEO[k,M_];faces+=nf;side='左' if M_ else '右';cnt[k,M_]=cnt.get((k,M_),0)+1;nodes.append(g.node(name=f'{JP[k]}_{side}{cnt[k,M_]}',mesh=me));SL.append(s);g.j['nodes'][root]['children'].append(nodes[-1])
for ks in(['dec','decF'],): # 標識は左右で文字が反転しないよう、胴とは別に1つだけ持つ
    me,nf=geo([q for q in ks if q in PARTS],False);faces+=nf;g.j['nodes'][root]['children'].append(g.node(name='標識',mesh=me))
top=g.node(name='自機_全体',children=[root]);g.j['scenes'][0]['nodes']=[top];GN=g.j['nodes'];SL=np.array(SL);Q0=X[:,SL,3:7];S0=np.abs(X[:,SL,7:10]);P0=X[:,SL,:3]
for i,n in enumerate(nodes): GN[n]['translation']=P0[0,i].tolist();GN[n]['rotation']=qnorm(Q0[0,i]).tolist();GN[n]['scale']=S0[0,i].tolist()
TC={};info=[]
def clip(name,i,j):
    tm_=A[i:j,0]-A[i,0];n=int(round(tm_[-1]*FPS))+1;k=np.clip(np.searchsorted(tm_,np.arange(n)/FPS),0,j-i-1)+i;pos=A[k,1:4];q=A[k,4:8];ref=K.gauss(pos,1/FPS,.15);yaw=np.unwrap(A[k,8])
    if name.startswith('宙返り'): ref=pos # 位置は引ききる
    qi=qinv(qyaw(yaw));RT=qrot(qi,pos-ref);RQ=qcont(qnorm(qmul(qi,q)));sm=[];ch=[]
    def put(nd,path,x,e):
        x=x.astype(np.float32);x=x[:1] if np.abs(x-x[:1]).max()<e else x;sm.append({'input':K.times(g,TC,len(x)),'interpolation':'LINEAR','output':g.acc(x)});ch.append({'sampler':len(sm)-1,'target':{'node':nd,'path':path}})
    put(root,'translation',RT,1e-3);put(root,'rotation',RQ,1e-4)
    for a,nd in enumerate(nodes): put(nd,'translation',P0[k,a],1e-4);put(nd,'rotation',qcont(qnorm(Q0[k,a])),1e-4);put(nd,'scale',S0[k,a],1e-3)
    g.j.setdefault('animations',[]).append({'name':name,'samplers':sm,'channels':ch});info.append({'名':name,'秒':round((n-1)/FPS,2),'コマ':n,'置き方':'道','胴の動き_m':round(float(np.linalg.norm(RT,axis=1).max()),1),'元':'道中'})
tag=np.empty(len(A),object)
for t in R['tracks']: tag[t['at']:t['at']+t['n']]=t['tg']
br=[t['at'] for t in R['tracks']]+[len(A)];seg=lambda i:max(b for b in br if b<=i);end=lambda i:min(b for b in br if b>i)
def near(L,sec): return min(L,key=lambda r:abs((A[r[1]-1,0]-A[r[0],0])-sec))
for name,w in(('宙返り','宙返り'),('横転','横転'),('加速','加速')):
    L=[r for r in K.runs(tag==w) if r[1]-r[0]>12 and r[0]-seg(r[0])>30 and end(r[0])-r[1]>40]
    if L: i,j=L[len(L)//2];clip(name,i-15,min(j,i+360)+30)
rl=A[:,9];calm=(tag!='宙返り')&(tag!='横転');best={}
for i in range(0,len(A)-180,15):
    j=i+180
    if seg(i)!=seg(j) or not calm[i:j].all(): continue
    for n,s in(('右へ曲がる',np.max(rl[i:j])-abs(rl[i])-abs(rl[j])),('左へ曲がる',-np.min(rl[i:j])-abs(rl[i])-abs(rl[j])),('まっすぐ飛ぶ',-np.abs(rl[i:j]).max())):
        if n not in best or s>best[n][0]: best[n]=(s,i,j)
for n,(s,i,j) in best.items(): clip(n,i,j)
os.makedirs(out,exist_ok=True);p=out+'/自機.glb';g.save(p);r=[{'名前':'自機','面':'共通','面数':int(faces),'骨':len(nodes)+1,'大きさ_m':[round(float(x),1) for x in np.ptp(np.concatenate(BB),axis=0)],'MB':round(os.path.getsize(p)/1e6,1),'クリップ':info}];json.dump(r,open(out+'/一覧.json','w'),ensure_ascii=False,indent=1);print('自機',faces,'面',len(nodes)+1,'節',r[0]['MB'],'MB',' / '.join(f"{x['名']} {x['秒']}秒" for x in info))
