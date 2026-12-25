# 生成原画 → 継ぎ目なしアルベド + (法線xy, 高さ) 。照明ムラを落として物理ベースの素材にする。
import numpy as np,sys
from PIL import Image,ImageFilter
src,out=sys.argv[1],sys.argv[2];S=1536
def blur(a,r):
    f=np.fft.rfft2(a,axes=(0,1));fy=np.fft.fftfreq(a.shape[0])[:,None];fx=np.fft.rfftfreq(a.shape[1])[None]
    g=np.exp(-2*(np.pi*r)**2*(fx*fx+fy*fy));g=g[...,None] if a.ndim==3 else g
    return np.fft.irfft2(f*g,s=a.shape[:2],axes=(0,1))
def tile(a,b=.16):
    for ax in(0,1):
        n=a.shape[ax];m=int(n*b);keep=n-m;i=np.arange(m)/m;w=i*i*(3-2*i)
        sh=[1]*a.ndim;sh[ax]=m;w=w.reshape(sh);h=np.take(a,range(0,m),ax);t=np.take(a,range(keep,n),ax);r=np.take(a,range(0,keep),ax).copy()
        mean=a.mean((0,1),keepdims=True);nrm=np.sqrt(w*w+(1-w)**2);mixv=((h-mean)*w+(t-mean)*(1-w))/nrm+mean
        idx=[slice(None)]*a.ndim;idx[ax]=slice(0,m);r[tuple(idx)]=mixv;a=r
    return a
for name,wt,ns in(('rock',(1,.55,.35,.5),2.6),('ground',(1,.7,.5,.15),2.0)):
    im=Image.open(f'{src}/{name}.png').convert('RGB');a=np.asarray(im,dtype=np.float32)/255
    a=tile(a);a=np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).resize((S,S),Image.LANCZOS),dtype=np.float32)/255
    lin=a**2.2;L=lin.mean(2,keepdims=True);big=blur(L,170);lin=lin*(L.mean()/np.maximum(big,.02))**.8
    l=np.clip(lin,0,1).mean(2)**.45
    h=sum(w*(blur(l,r)-blur(l,r*3.2)) for w,r in zip(wt,(1.1,3.5,11,34)));h=(h-h.mean())/h.std()
    k=ns*1.6;nx=(np.roll(h,1,1)-np.roll(h,-1,1))*k*.18;ny=(np.roll(h,1,0)-np.roll(h,-1,0))*k*.18
    q=1/np.sqrt(nx*nx+ny*ny+1);n=np.stack([nx*q*.5+.5,ny*q*.5+.5,np.clip(h*.17+.5,0,1)],2)
    # 溝の焼き込み影を少し戻してアルベドを平らにする
    lin=lin*np.clip(1-.10*h,.8,1.35)[...,None]
    Image.fromarray((np.clip(lin,0,1)**(1/2.2)*255).astype('uint8')).save(f'{out}/{name}_a.jpg',quality=90)
    Image.fromarray((np.clip(n,0,1)*255).astype('uint8')).save(f'{out}/{name}_n.jpg',quality=92,subsampling=0)
    print(name,lin.mean((0,1)))
