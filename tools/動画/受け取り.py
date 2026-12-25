# 動画の音を焼く時だけ使うサーバー(127.0.0.1のみ)。焼いた音 動画/作業/<名前>.f32 だけを受け取る
import http.server,sys,os,functools
from urllib.parse import unquote
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
    def log_message(self,*a):pass
    def do_POST(self):
        q=unquote(self.path).split('/');n=int(self.headers.get('Content-Length') or 0)
        if q[1:3]!=['動画','作業'] or len(q)!=4 or not q[3].endswith('.f32') or q[3].startswith('.') or not 0<n<2e8:return self.send_error(400)
        with open(os.path.join(R,*q[1:]),'wb') as o:o.write(self.rfile.read(n))
        self.send_response(200);self.send_header('Content-Length','0');self.end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),functools.partial(H,directory=R)).serve_forever()
