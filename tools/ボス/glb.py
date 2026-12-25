import json,struct,numpy as np
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,p):
        b=np.memmap(p,dtype='u1',mode='r'); n=struct.unpack('<I',bytes(b[12:16]))[0]; s.j=json.loads(bytes(b[20:20+n])); s.o=20+n+8; s.b=b
    def acc(s,i):
        a=s.j['accessors'][i]; v=s.j['bufferViews'][a['bufferView']]; t=np.dtype(CT[a['componentType']]); c=NC[a['type']]; st=v.get('byteStride') or t.itemsize*c
        o=s.o+v.get('byteOffset',0)+a.get('byteOffset',0); n=a['count']
        r=np.asarray(s.b[o:o+st*(n-1)+t.itemsize*c])
        if st==t.itemsize*c: x=np.frombuffer(r.tobytes(),t).reshape(n,c)
        else: x=np.lib.stride_tricks.as_strided(r,(n,t.itemsize*c),(st,1)).copy().view(t).reshape(n,c)
        if a.get('normalized') and t.kind!='f': x=x.astype('f4')/np.iinfo(t).max
        return x
    def meshes(s):
        for k,nd in enumerate(s.j['nodes']):
            if 'mesh' in nd: yield k,nd,s.j['meshes'][nd['mesh']]
