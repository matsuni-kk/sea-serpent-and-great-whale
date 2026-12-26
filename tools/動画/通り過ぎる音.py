# 動画のカメラから見た自機の距離(<面>_通り.json)から、近づいて過ぎ去る噴射の轟音を作る。素材は assets/snd の噴射音だけ
import json,os,subprocess as sp,numpy as np
SR=48000
def rd(p):return np.frombuffer(sp.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).astype(np.float64)
def low(x,fc):
    X=np.fft.rfft(x,axis=0);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/np.sqrt(1+(f/fc)**4)[:,None],len(x),axis=0)
def loop(x,ph): # 位置 ph(標本) を輪の中で読む。継ぎ目は0.25秒重ねる
    n=len(x);L=int(.25*SR);m=n-L;y=x[:m].copy();w=np.linspace(0,1,L)[:,None];y[:L]=x[:L]*np.sqrt(w)+x[m:]*np.sqrt(1-w)
    i=ph%m;a=i.astype(np.int64);t=(i-a)[:,None];return y[a]*(1-t)+y[(a+1)%m]*t
def smooth(g,ms):
    k=max(1,int(SR*ms/1000));w=np.hanning(k+2)[1:-1];w/=w.sum();p=np.pad(g,(k,k),mode='edge');n=len(p)+len(w)-1;N=1<<int(np.ceil(np.log2(n)));r=np.fft.irfft(np.fft.rfft(p,N)*np.fft.rfft(w,N),N)[:n];o=(len(w)-1)//2;return r[o+k:o+k+len(g)]
def make(js,total,R):
    P=json.load(open(js));N=int(total*SR);D=np.full(int(total*60)+2,1e4);S=np.ones_like(D);A=np.zeros_like(D);K=np.zeros_like(D);V=np.zeros_like(D);hits=[]
    for c in P:
        i=round(c['t0']*60);d=np.array(c['d']);n=len(d);sp_=np.array(c['sp']);D[i:i+n]=d;S[i:i+n]=sp_;A[i:i+n]=c['pan'];K[i:i+n]=.55 if c['k'] in('mount','game') else 1;v=np.gradient(d)*60 if n>2 else d*0;V[i:i+n]=np.convolve(np.pad(v,3,mode='edge'),np.ones(7)/7,'valid')
        j=int(np.argmin(d)) # 一番近づいた瞬間に速く通り過ぎるなら、風切りを重ねる
        if d[j]<30 and 3<j<n-4 and d[:j+1].max()-d[j]>25:hits.append((c['t0']+j/60,float(np.clip(22/d[j],.5,1.3)),A[i+j]))
    t=np.arange(N)/SR*60;up=lambda a:np.interp(t,np.arange(len(a)),a)
    g=smooth(up(K*np.clip((14/np.maximum(D,6))**1.15,0,1.25)),70);rate=smooth(up(np.clip(340/(340+V*.45),.72,1.45)*(.45+.55*np.clip(S,.2,1.2))),60);pan=smooth(up(A),90);ph=np.cumsum(rate)
    A_=R+'/assets/snd/';o=np.zeros((N,2))
    for f,w,k in(('thr_4.flac',.85,1.),('thr_2.flac',.6,.82),('jet_fire.flac',.7,1.12)):
        x=rd(A_+f);near=loop(x,ph*k);far=loop(low(x,520),ph*k);b=np.clip(g*1.15,0,1)[:,None];o+=w*(near*b+far*(1-b)*1.5)
    o*=g[:,None]
    for q,(at,v,pn) in enumerate(hits):
        x=rd(A_+f'whoosh_l_{q%3+1}.flac');pk=int(np.argmax(np.abs(low(x,300)).sum(1)));i=int(at*SR)-pk;a=max(0,-i);b=min(len(x),N-i)
        if b>a:o[i+a:i+b]+=x[a:b]*v*1.25
    l=np.sqrt(np.clip(1-pan*.75,0,2)/1);r=np.sqrt(np.clip(1+pan*.75,0,2)/1);o*=np.stack([l,r],1);return o.astype(np.float32),hits
def ride(js,n): # 場面ごとの音量(dB)。ボスだけを見せる場面は、撃っている場面に負けないように上げる
    P=json.load(open(js));t=np.array([c['t0'] for c in P]);g=np.array([c.get('g',0) for c in P],float);T=np.arange(0,n/SR+.01,.01);q=g[np.clip(np.searchsorted(t,T,'right')-1,0,len(P)-1)];k=np.hanning(9)[1:-1];q=np.convolve(np.pad(q,3,mode='edge'),k/k.sum(),'valid');return 10**(np.interp(np.arange(n)/SR,T,q)/20)[:,None]
