import json,struct,numpy as np
S='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/'
M={'przed':S+'spodnie-2/seki_po.vrm','po':S+'talia-3/seki.vrm','przedD':S+'spodnie-2/seki-docelowe_po.vrm','poD':S+'talia-3/seki-docelowe.vrm'}
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,p):
        b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.J=json.loads(b[20:20+n]);s.B=b[28+n:]
        J=s.J;s.parts={}
        for mi,m in enumerate(J['meshes']):
            for q in m['primitives']:
                nm=J['materials'][q['material']]['name'];a=q['attributes']
                s.parts.setdefault(nm,[]).append(dict(mesh=mi,P=s.acc(a['POSITION']).astype(float),N=s.acc(a['NORMAL']).astype(float),T=s.acc(q['indices']).reshape(-1,3).astype(int),J=s.acc(a['JOINTS_0']).astype(int),W=s.nrm(a['WEIGHTS_0']),prim=q))
        par={c:i for i,n in enumerate(J['nodes']) for c in n.get('children',[])};s.par=par;s.names=[n.get('name','') for n in J['nodes']]
    def nrm(s,i):
        a=s.acc(i).astype(float);return a/a.sum(1,keepdims=True)
    def acc(s,i):
        a=s.J['accessors'][i];v=s.J['bufferViews'][a['bufferView']];d=np.dtype('<'+CT[a['componentType']]);k=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or d.itemsize*k
        r=np.ndarray((a['count'],k),d,s.B,o,(st,d.itemsize)).copy();return r[:,0] if k==1 else r
    def loc(s,i,R=None):
        n=s.J['nodes'][i]
        if 'matrix' in n: m=np.array(n['matrix'],float).reshape(4,4).T
        else:
            x,y,z,w=n.get('rotation',[0,0,0,1]);m=np.eye(4);m[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*np.array(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0])
        if R is not None: m=m.copy();m[:3,:3]=m[:3,:3]@R
        return m
    def world(s,pose={}):
        w={}
        def f(i):
            if i in w: return w[i]
            l=s.loc(i,pose.get(s.names[i]));w[i]=f(s.par[i])@l if i in s.par else l;return w[i]
        return [f(i) for i in range(len(s.names))]
    def skin(s,q,pose={}):
        nd=[n for n in s.J['nodes'] if n.get('mesh')==q['mesh']][0];sk=s.J['skins'][nd['skin']];ib=s.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float);w=s.world(pose);A=np.stack([w[j]@ib[k] for k,j in enumerate(sk['joints'])])
        p=np.c_[q['P'],np.ones(len(q['P']))];return np.einsum('vk,vkij,vj->vi',q['W'],A[q['J']],p)[:,:3]
    def find(s,k): return [q for n,l in s.parts.items() if k.lower() in n.lower() for q in l]
def cut(P,T,y):
    p=P[T];s=p[:,:,1]-y;o=[]
    for i in range(3):
        j=(i+1)%3;k=s[:,i]*s[:,j]<0;t=s[k,i]/(s[k,i]-s[k,j]);o.append(p[k,i]*(1-t[:,None])+p[k,j]*t[:,None])
    return np.concatenate(o)[:,[0,2]]
