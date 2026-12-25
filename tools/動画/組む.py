# 撮ったカットを並べ、終わりに題名を光の筋で着地させ、曲と効果音を混ぜて1本にする。 python3 組む.py <面> 題名 出力.mp4 [曲.wav] [題名の出る秒]
import sys,os,json,subprocess as sp,glob,numpy as np
from PIL import Image,ImageDraw,ImageFont
from io import BytesIO
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));W=R+'/動画/作業/';ID,TT,OUT=sys.argv[1:4];MUS=sys.argv[4] if len(sys.argv)>4 else '';TS=float(sys.argv[5]) if len(sys.argv)>5 else 25.6
FONT=os.environ.get('TITLE_FONT') or R+'/assets/fonts/title.ttf' # 題名の字体(環境変数 TITLE_FONT で渡す)
C=sorted(p for p in glob.glob(f'{W}{ID}_[0-9][0-9].mp4'))
def run(*a):sp.run(a,check=True)
def probe(p):
    j=json.loads(sp.run(['ffprobe','-v','error','-count_packets','-show_entries','stream=width,height,nb_read_packets','-of','json',p],capture_output=True,text=True).stdout)['streams'][0];return j['width'],j['height'],int(j['nb_read_packets'])
w,h,_=probe(C[0]);N=[probe(c)[2] for c in C];tot=sum(N);t0=round(TS*60);print('カット',N,'合計',tot/60,'秒')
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
sz=int(h*.165);F=ImageFont.truetype(FONT,sz);gap=int(sz*.06);ws=[F.getlength(c) for c in TT];tw=sum(ws)+gap*(len(TT)-1);x=(w-tw)/2;y=h*.40;G=[]
for c,cw in zip(TT,ws):
    m=Image.new('L',(w,h));ImageDraw.Draw(m).text((x,y),c,font=F,fill=255);G.append((np.asarray(m,np.float32)/255,x+cw/2));x+=cw+gap
Y,Xx=np.mgrid[0:h,0:w].astype(np.float32);FULL=sum(g for g,_ in G);SOFT=blur(FULL,h*.03);HALO=blur(FULL,h*.10)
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
FRESH=os.path.exists(v0) and probe(v0)[2]==tot and os.path.getmtime(v0)>max(map(os.path.getmtime,C)) # 絵が新しいままなら、音だけ混ぜ直す
if not FRESH:
 dec=sp.Popen(['ffmpeg','-v','error','-f','concat','-safe','0','-i',lst,'-vf','scale=in_color_matrix=bt709:in_range=tv,format=rgb24','-f','rawvideo','pipe:1'],stdout=sp.PIPE,bufsize=w*h*3)
 enc=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r','60','-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',*ENC,v0],stdin=sp.PIPE)
 SHD=np.clip(blur(FULL,h*.055)*1.5,0,1)*.5;end=tot
 for i in range(tot):
     b=dec.stdout.read(w*h*3)
     if len(b)<w*h*3:break
     fo=min(1,(end-i)/40)
     if i>=t0 or fo<1:
         a=np.frombuffer(b,np.uint8).reshape(h,w,3).astype(np.float32)/255;t=(i-t0)/60
         if i>=t0:
             L,H,k=title(t);dim=1-.42*min(1,t/1.2)*1;a=a*(dim*(1-SHD*k))[...,None];a=1-(1-np.clip(a,0,1))*(1-np.clip(H,0,.9)[...,None]*np.array([.75,.88,1.]));m=np.clip(L,0,1)[...,None];a=a*(1-m)+m*np.array([1.,.985,.96])
         b=(np.clip(a*fo,0,1)*255+.5).astype(np.uint8).tobytes()
     enc.stdin.write(b)
 enc.stdin.close();enc.wait();dec.wait()
# --- 音: 効果音を前に、曲は効果音が大きい所で2〜3dBだけ引く。途中で切らない
se=W+ID+'_音.f32';dur=tot/60;I=['-i',v0];f=[]
if os.path.exists(se):I+=['-f','f32le','-ar','48000','-ac','2','-i',se]
if MUS and os.path.exists(se):
    I+=['-i',MUS];f=['[1:a]highpass=f=28,loudnorm=I=-17:TP=-2:LRA=14,aresample=48000,asplit[s][k]','[2:a]loudnorm=I=-18.5:TP=-3:LRA=9,aresample=48000[m]','[m][k]sidechaincompress=threshold=.09:ratio=2:attack=60:release=520:knee=6[d]','[s][d]amix=inputs=2:normalize=0,alimiter=limit=.92:attack=3:release=90[x]']
elif os.path.exists(se):f=['[1:a]highpass=f=28[x]']
if f:
    mx=W+ID+'_混ぜ.wav';run('ffmpeg','-v','error','-y',*I,'-filter_complex',';'.join(f),'-map','[x]','-t',str(dur),mx)
    r=sp.run(['ffmpeg','-hide_banner','-i',mx,'-af','loudnorm=I=-14.5:TP=-1.5:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True).stderr;j=json.loads(r[r.rindex('{'):r.rindex('}')+1]);print({k:j[k] for k in('input_i','input_tp','input_lra')})
    af=f"loudnorm=I=-14.5:TP=-1.5:LRA=14:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=48000,afade=t=out:st={dur-.9}:d=0.9"
    run('ffmpeg','-v','error','-y','-i',v0,'-i',mx,'-map','0:v','-map','1:a','-c:v','copy','-af',af,'-c:a','aac','-b:a','320k','-movflags','+faststart',OUT)
else:run('ffmpeg','-v','error','-y','-i',v0,'-c','copy',OUT)
print('できた',OUT,round(os.path.getsize(OUT)/1e6,1),'MB')
