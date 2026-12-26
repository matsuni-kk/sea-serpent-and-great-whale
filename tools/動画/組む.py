# 撮ったカットを並べ、(題名があれば終わりに光の筋で着地させ、題名が '' なら最後の場面を暗くしながら終える)曲と効果音を混ぜて1本にする。 python3 組む.py <面> 題名 出力.mp4 [曲.wav] [題名の出る秒]
import sys,os,re,json,subprocess as sp,glob,numpy as np
from PIL import Image,ImageDraw,ImageFont
from io import BytesIO
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));W=R+'/動画/作業/';ID,TT,OUT=sys.argv[1:4];MUS=sys.argv[4] if len(sys.argv)>4 else '';TS=float(sys.argv[5]) if len(sys.argv)>5 else 25.6
FONT=os.environ.get('TITLE_FONT') or R+'/assets/fonts/title.ttf' # 題名の字体(環境変数 TITLE_FONT で渡す)
C=sorted(p for p in glob.glob(f'{W}{ID}_[0-9][0-9].mp4'))
def run(*a):sp.run(a,check=True)
def probe(p):
    j=json.loads(sp.run(['ffprobe','-v','error','-count_packets','-show_entries','stream=width,height,nb_read_packets','-of','json',p],capture_output=True,text=True).stdout)['streams'][0];return j['width'],j['height'],int(j['nb_read_packets'])
w,h,_=probe(C[0]);N=[probe(c)[2] for c in C];cut=sum(N);BLK=round(float(os.environ.get('BLACK','0'))*60) if not TT else 0;tot=cut+BLK;t0=round(TS*60) if TT else 10**9;print('カット',N,'合計',tot/60,'秒')
lst=W+ID+'_並び.txt';open(lst,'w').write(''.join(f"file '{c}'\n" for c in C))
# --- 題名の字。1字ずつ、左右から光の筋になって飛んでくる
def box(a,k):
    k=int(k)
    if k<2:return a
    p=np.pad(a,((0,0),(k,k)));c=np.cumsum(p,1);o=(c[:,k:]-c[:,:-k])/k;s=k//2+(k-k//2)-k//2;return o[:,k//2:k//2+a.shape[1]]
def blur(a,s):
    k=max(2,int(s*1.9))
    for _ in range(3):a=box(a,k);a=box(a.T,k).T
    return a
sz=int(h*.165);F=ImageFont.truetype(FONT,sz) if TT else None;gap=int(sz*.06);ws=[F.getlength(c) for c in TT] if TT else [];tw=sum(ws)+gap*(len(TT)-1);x=(w-tw)/2;y=h*.40;G=[]
for c,cw in zip(TT,ws):
    m=Image.new('L',(w,h));ImageDraw.Draw(m).text((x,y),c,font=F,fill=255);G.append((np.asarray(m,np.float32)/255,x+cw/2));x+=cw+gap
Y,Xx=np.mgrid[0:h,0:w].astype(np.float32);FULL=sum(g for g,_ in G) if G else np.zeros((h,w),np.float32);SOFT=blur(FULL,h*.03);HALO=blur(FULL,h*.10)
def ease(t):return 1-(1-min(1,max(0,t)))**4
def title(t):
    L=np.zeros((h,w),np.float32)
    for i,(g,cx) in enumerate(G):
        u=(t-i*.045)/.55
        if u<=0:continue
        e=ease(u);d=(1-e);k=d*w*.75;sg=1 if i%2 else -1;a=np.roll(g,int(sg*d*w*.35),1)
        if k>2:
            c=box(a,max(2,k*.6));a=c*min(3.2,1+k*.010)+a*e*.7
        L+=a*min(1,u*3)
    p=max(0,1-abs(t-.55)/.35);br=1+.9*p;sx=(t-.7)/1.5*1.5-.25;sheen=np.exp(-((Xx/w-(sx+(Y/h-.5)*.12))/.05)**2)*FULL*.55 if t>.6 else 0
    k=min(1,max(0,(t-.15)/.5));return L*br+sheen,(SOFT*.35+HALO*.30)*k*(1+1.2*p),k
v0=W+ID+'_絵.mp4';ENC=['-c:v','h264_videotoolbox','-b:v','38M','-profile:v','high','-g','60','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart']
def whole(p): # 途中で止めた書きかけの映像は、読めないので作り直す
    try:return probe(p)[2]==tot
    except(KeyError,IndexError,ValueError):return False
FRESH=os.path.exists(v0) and whole(v0) and os.path.getmtime(v0)>max(map(os.path.getmtime,C)) # 絵が新しいままなら、音だけ混ぜ直す
if not FRESH and not TT: # 題名なしなら、つないで終わりの0.8秒を暗くするだけ
    run('ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',lst,'-vf',(f'tpad=stop_mode=add:stop={BLK}:color=black,' if BLK else '')+f'fade=t=out:st={cut/60-.8:.4f}:d=0.8,scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv','-r','60',*ENC,v0);assert probe(v0)[2]==tot,(probe(v0),tot)
elif not FRESH:
 dec=sp.Popen(['ffmpeg','-v','error','-f','concat','-safe','0','-i',lst,'-vf','scale=in_color_matrix=bt709:in_range=tv,format=rgb24','-f','rawvideo','pipe:1'],stdout=sp.PIPE,bufsize=w*h*3)
 enc=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r','60','-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv',*ENC,v0],stdin=sp.PIPE)
 SHD=np.clip(blur(FULL,h*.055)*1.5,0,1)*.5;end=tot
 for i in range(tot):
     if i>=cut:enc.stdin.write(bytes(w*h*3));continue # 題名なしの時は、最後の一撃で黒へ切り、音の余韻だけ残す
     b=dec.stdout.read(w*h*3)
     if len(b)<w*h*3:break
     fo=min(1,(end-i)/40) if TT else 1
     if i>=t0 or fo<1:
         a=np.frombuffer(b,np.uint8).reshape(h,w,3).astype(np.float32)/255;t=(i-t0)/60
         if i>=t0:
             L,H,k=title(t);dim=1-.42*min(1,t/1.2)*1;a=a*(dim*(1-SHD*k))[...,None];a=1-(1-np.clip(a,0,1))*(1-np.clip(H,0,.9)[...,None]*np.array([.75,.88,1.]));m=np.clip(L,0,1)[...,None];a=a*(1-m)+m*np.array([1.,.985,.96])
         b=(np.clip(a*fo,0,1)*255+.5).astype(np.uint8).tobytes()
     enc.stdin.write(b)
 enc.stdin.close();enc.wait();dec.wait()
# --- 音: 効果音を前に、曲は効果音が大きい所で2〜3dBだけ引く。途中で切らない
se=W+ID+'_音.f32';dur=tot/60;I=['-i',v0];f=[]
js=W+ID+'_通り.json'
if os.path.exists(se) and os.path.exists(js): # 自機が近づいて過ぎ去る噴射の轟音を、効果音へ足す
    import importlib.util as iu;q=iu.spec_from_file_location('pass_',R+'/tools/動画/通り過ぎる音.py');P_=iu.module_from_spec(q);q.loader.exec_module(P_)
    assert os.path.getmtime(se)>=os.path.getmtime(js)-1,'音を焼き直していない(焼く.html)'
    a=np.fromfile(se,np.float32).reshape(-1,2).copy();e,hits=P_.make(js,dur,R);n=min(len(a),len(e));win=int(.4*48000)
    rms=lambda x:np.sqrt(np.diff(np.r_[0,np.cumsum((x.astype(np.float64)**2).mean(1))][::win])/win+1e-12)
    ge=np.percentile(rms(a[:n]),90)*float(os.environ.get('JET','.9'))/np.percentile(rms(e[:n]),90);a=(a*P_.ride(js,len(a))).astype(np.float32);a[:n]+=e[:n]*ge;se=W+ID+'_音と噴射.f32';a.tofile(se);print('通り過ぎ',[(round(h[0],2),round(h[1],2)) for h in hits],'噴射',round(20*np.log10(ge),1),'dB')
if os.path.exists(se):I+=['-f','f32le','-ar','48000','-ac','2','-i',se]
if MUS and os.path.exists(se):
    # 音量は1回測って一定の倍率だけ掛ける(強弱を平らにしない)。曲は効果音より下に置き、大きい音の間だけ引く
    def loud(a):
        r=sp.run(['ffmpeg','-hide_banner','-nostats',*a,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1])
    gs=-17-loud(['-f','f32le','-ar','48000','-ac','2','-i',se]);gm=float(os.environ.get('MUSIC_LUFS','-20.5'))-loud(['-i',MUS]);print('効果音',round(gs,1),'dB 曲',round(gm,1),'dB')
    I+=['-i',MUS];f=[f'[1:a]highpass=f=28,volume={gs:.2f}dB,asplit[s][k]',f'[2:a]volume={gm:.2f}dB,aresample=48000[m]','[m][k]sidechaincompress=threshold=.09:ratio=3.5:attack=40:release=480:knee=6[d]','[s][d]amix=inputs=2:normalize=0,volume=-3dB[x]']
elif os.path.exists(se):f=['[1:a]highpass=f=28[x]']
if f:
    mx=W+ID+'_混ぜ.wav';run('ffmpeg','-v','error','-y',*I,'-filter_complex',';'.join(f),'-map','[x]','-t',str(dur),mx)
    r=sp.run(['ffmpeg','-hide_banner','-i',mx,'-af','loudnorm=I=-14.5:TP=-1.5:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True).stderr;j=json.loads(r[r.rindex('{'):r.rindex('}')+1]);print({k:j[k] for k in('input_i','input_tp','input_lra')})
    af=f"volume={-14.3-float(j['input_i']):.2f}dB,aresample=192000,alimiter=limit=.755:attack=2:release=80:level=0,aresample=48000,afade=t=out:st={dur-.9}:d=0.9"
    run('ffmpeg','-v','error','-y','-i',v0,'-i',mx,'-map','0:v','-map','1:a','-c:v','copy','-af',af,'-c:a','aac','-b:a','320k','-movflags','+faststart',OUT)
else:run('ffmpeg','-v','error','-y','-i',v0,'-c','copy',OUT)
print('できた',OUT,round(os.path.getsize(OUT)/1e6,1),'MB')
