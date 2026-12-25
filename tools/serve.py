# 手元確認用サーバー(127.0.0.1のみ・キャッシュなし)
import http.server,sys,os,functools
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript'}
    def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
    def log_message(self,*a):pass
    # 撮影の保存だけを受ける: 画面/<名前>.jpg
    def do_POST(self):
        from urllib.parse import unquote
        q=unquote(self.path).split('/');n=int(self.headers.get('Content-Length') or 0)
        if len(q)!=3 or q[1]!='画面' or not q[2].endswith('.jpg') or q[2].startswith('.') or not 0<n<2e7:return self.send_error(400)
        d=os.path.join(self.directory,'画面');os.makedirs(d,exist_ok=True)
        with open(os.path.join(d,q[2]),'wb') as o:o.write(self.rfile.read(n))
        self.send_response(200);self.send_header('Content-Length','0');self.end_headers()
http.server.ThreadingHTTPServer(('127.0.0.1',int(sys.argv[1])),functools.partial(H,directory=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))).serve_forever()
