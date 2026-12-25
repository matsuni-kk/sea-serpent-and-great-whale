# GLBを書く・読む。外部の道具は使わない(numpy だけ)
import json,struct,numpy as np
CT={np.dtype('float32'):5126,np.dtype('uint32'):5125,np.dtype('uint16'):5123,np.dtype('uint8'):5121};TY={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}
class Glb:
    def __init__(s,gen): s.j={'asset':{'version':'2.0','generator':gen},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'accessors':[],'bufferViews':[],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]};s.b=[];s.n=0
    def view(s,raw,target=None):
        p=-s.n%4
        if p: s.b.append(b'\0'*p);s.n+=p
        v={'buffer':0,'byteOffset':s.n,'byteLength':len(raw)}
        if target: v['target']=target
        s.b.append(raw);s.n+=len(raw);s.j['bufferViews'].append(v);return len(s.j['bufferViews'])-1
    def acc(s,a,target=None,norm=False,mm=False):
        a=np.ascontiguousarray(a);w=1 if a.ndim==1 else a.shape[1];d={'bufferView':s.view(a.tobytes(),target),'componentType':CT[a.dtype],'count':len(a),'type':TY[w]}
        if norm: d['normalized']=True
        if mm: d['min']=[float(x) for x in np.atleast_1d(a.min(0))];d['max']=[float(x) for x in np.atleast_1d(a.max(0))]
        s.j['accessors'].append(d);return len(s.j['accessors'])-1
    def tex(s,raw,name,mime='image/jpeg'):
        s.j['images'].append({'bufferView':s.view(raw),'mimeType':mime,'name':name});s.j['textures'].append({'sampler':0,'source':len(s.j['images'])-1,'name':name});return len(s.j['textures'])-1
    def node(s,**k): s.j['nodes'].append(k);return len(s.j['nodes'])-1
    def save(s,path):
        if s.n%4: s.b.append(b'\0'*(-s.n%4));s.n+=-s.n%4
        s.j['buffers']=[{'byteLength':s.n}];s.j={k:v for k,v in s.j.items() if v!=[]};t=json.dumps(s.j,ensure_ascii=False,separators=(',',':')).encode();t+=b' '*(-len(t)%4)
        with open(path,'wb') as f:
            f.write(struct.pack('<4sII',b'glTF',2,12+8+len(t)+8+s.n)+struct.pack('<I4s',len(t),b'JSON')+t+struct.pack('<I4s',s.n,b'BIN\0'))
            for x in s.b:f.write(x)
def load(path):
    b=open(path,'rb').read();m,v,n=struct.unpack('<4sII',b[:12]);assert m==b'glTF' and v==2 and n==len(b),'GLBの頭が壊れている';l,t=struct.unpack('<I4s',b[12:20]);j=json.loads(b[20:20+l]);o=20+l;n,t=struct.unpack('<I4s',b[o:o+8]);assert o+8+n==len(b);return j,memoryview(b)[o+8:]
def read(j,b,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}[a['componentType']];w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    x=np.frombuffer(b,d,a['count']*w,v.get('byteOffset',0)+a.get('byteOffset',0));return x if w==1 else x.reshape(-1,w)
