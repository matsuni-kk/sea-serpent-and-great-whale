# 四元数(x,y,z,w)の小さな道具。どれも最後の軸が4の配列を受ける
import numpy as np
def qmul(a,b):
    ax,ay,az,aw=np.moveaxis(np.asarray(a),-1,0);bx,by,bz,bw=np.moveaxis(np.asarray(b),-1,0)
    return np.stack([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz],-1)
def qinv(q): return np.asarray(q)*np.array([-1,-1,-1,1.])
def qrot(q,v):
    q=np.asarray(q);v=np.asarray(v);u=q[...,:3];t=2*np.cross(u,v);return v+q[...,3:]*t+np.cross(u,t)
def qnorm(q): return q/np.maximum(np.linalg.norm(q,axis=-1,keepdims=True),1e-9)
def qcont(q):
    # 隣のコマと符号をそろえる(補間が遠回りしないように)。q=[コマ,…,4]
    q=q.copy()
    for i in range(1,len(q)):
        d=(q[i]*q[i-1]).sum(-1,keepdims=True);q[i]=np.where(d<0,-q[i],q[i])
    return q
def qyaw(a):
    a=np.asarray(a);z=np.zeros_like(a);return np.stack([z,np.sin(a/2),z,np.cos(a/2)],-1)
