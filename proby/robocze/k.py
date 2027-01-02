exec(open('/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/g.py').read().split('for p in sys')[0])
g,B=load('stroj-po.vrm'); g0,B0=load('stroj-przed.vrm')
for m in range(3):
    for k,(p,q) in enumerate(zip(g['meshes'][m]['primitives'],g0['meshes'][m]['primitives'])):
        print(m,k,'identyczne',all(np.array_equal(acc(g,B,p['attributes'][a]),acc(g0,B0,q['attributes'][a])) for a in p['attributes']) and np.array_equal(acc(g,B,p['indices']),acc(g0,B0,q['indices'])))
from math import *
def tri(m,k):
    p=g['meshes'][m]['primitives'][k]; return acc(g,B,p['attributes']['POSITION']).astype(float)[acc(g,B,p['indices']).reshape(-1,3)]
C=np.concatenate([tri(3,0),tri(3,1)])
def dist(P,T):
    a,b,c=T[:,0],T[:,1],T[:,2]; n=np.cross(b-a,c-a); nn=np.linalg.norm(n,axis=1)+1e-15; n=n/nn[:,None]
    out=[]
    for p in P:
        d=((p-a)*n).sum(1); q=p-d[:,None]*n
        ins=np.ones(len(T),bool); e=np.full(len(T),9.)
        for u,v in((a,b),(b,c),(c,a)):
            ins&=(np.cross(v-u,q-u)*n).sum(1)>=-1e-12
            t=np.clip(((p-u)*(v-u)).sum(1)/(((v-u)**2).sum(1)+1e-15),0,1); e=np.minimum(e,np.linalg.norm(p-u-t[:,None]*(v-u),axis=1))
        r=np.where(ins,abs(d),e); i=r.argmin(); out.append((r[i],d[i]))
    return np.array(out)
S=np.unique(tri(1,0).reshape(-1,3),axis=0); S=S[S[:,1]<1.3]
d=dist(S,C)[:,0]*1000; print('dzisiejsza skora rak -> cialo mm: mediana',np.median(d),'p95',np.percentile(d,95),'max',d.max())
for k,nm in((1,'kurtka'),(2,'spodnie')):
    T=tri(1,k); V=np.unique(C.reshape(-1,3),axis=0); lo,hi=T.min((0,1)),T.max((0,1)); V=V[(V[:,1]>lo[1]+.03)&(V[:,1]<hi[1]-.03)&(abs(V[:,0])<.2)]
    r=dist(V,T)*1000; o=r[(r[:,1]>1)&(r[:,0]<30)]
    print(nm,'pkt',len(V),'wystaje>1mm',len(o),'max',o[:,0].max() if len(o) else 0)
