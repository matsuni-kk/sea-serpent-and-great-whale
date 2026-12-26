# 動画づくりの時だけ使うサーバー(127.0.0.1のみ)。ゲームをこの番号で開くと、焼いた音(.f32)と、窓で撮った映像(.h264)と、見比べ用の画像(.png .jpg)を 動画/作業/ に受け取る
# 映像は、色の決まり(BT.709)の印を付けて .mp4 に包む。画素には手を加えない
import http.server,sys,os,functools,subprocess
from urllib.parse import unquote
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));PORT=int(sys.argv[1]);OK={f'http://{h}:{PORT}' for h in('127.0.0.1','localhost')}
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
    def log_message(self,*a):pass
    def do_POST(self):
        q=unquote(self.path).split('/');n=int(self.headers.get('Content-Length') or 0);e=os.path.splitext(q[-1])[1]
        if self.headers.get('Origin') not in OK or q[1:3]!=['動画','作業'] or len(q)!=4 or e not in('.f32','.h264','.png','.jpg') or q[3].startswith('.') or not 0<n<6e8:return self.send_error(400)
        p=os.path.join(R,*q[1:])
        with open(p,'wb') as o:
            while n>0:
                b=self.rfile.read(min(n,1<<22))
                if not b:break
                o.write(b);n-=len(b)
        r=200 if n==0 else 500
        if e=='.h264' and r==200:
            m=p[:-5]+'.mp4';t=p[:-5]+'.包み中.mp4'
            k=subprocess.run(['ffmpeg','-v','error','-y','-r','60','-f','h264','-i',p,'-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',t]).returncode
            if k==0:os.replace(t,m);os.remove(p)
            else:r=500
        self.send_response(r);self.send_header('Content-Length','0');self.end_headers()
class S(http.server.ThreadingHTTPServer):request_queue_size=128;daemon_threads=True
S(('127.0.0.1',PORT),functools.partial(H,directory=R)).serve_forever()
