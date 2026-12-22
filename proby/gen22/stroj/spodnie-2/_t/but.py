from krawiec import *
from scipy.spatial import cKDTree
def pr(v,m):
    for q in v.J['meshes'][1]['primitives']:
        if m in v.J['materials'][q['material']]['name']: return v.A[q['attributes']['POSITION']].astype(float),v.A[q['indices']].reshape(-1,3).astype(int)
def pts(P,T,n=400000):
    r=np.random.default_rng(1);A=P[T];ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1);i=r.choice(len(T),n,p=ar/ar.sum());b=r.dirichlet([1,1,1],n);return (A[i]*b[...,None]).sum(1)
a,b=[pts(*pr(V(H+f),'Shoes')) for f in('wzor/przed.vrm','ok.vrm')];d=cKDTree(a).query(b)[0]
for lo,hi in((0,.08),(.08,.14),(.14,.25)):
    k=(b[:,1]>lo)&(b[:,1]<hi)
    if k.any(): print(lo,hi,'p50 %.2f p99 %.2f max %.2f mm'%tuple(1000*np.percentile(d[k],[50,99,100])))
