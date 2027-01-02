import sys;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W
from sewing import nearest
from scipy.spatial import cKDTree
for fn in ('szafa1.pkl','szafa.pkl'):
    d,runs=pickle.load(open(fn,'rb'));f=object.__new__(model.Figure);f.__dict__=d
    b=[q for q in f.unseen if q.mesh=='Cialo.baked'];P=np.concatenate([q.p for q in b]);N=np.concatenate([q.n for q in b]);q=[q for q in f.unseen if q.extras.get('czesc')=='spodnie'][0]
    tr=cKDTree(P);c=q.p[q.t].mean(1);m=np.cross(q.p[q.t[:,1]]-q.p[q.t[:,0]],q.p[q.t[:,2]]-q.p[q.t[:,0]]);t=q.t[(m*N[tr.query(c)[1]]).sum(1)>0]
    k,_,_=nearest(P,q.p,t);o=(k>.001)&(k<.03)&(P[:,1]>.165)&(P[:,1]<.953)
    u,n=np.unique(np.round(P[o]/.05).astype(int)*50,axis=0,return_counts=True);print(fn,o.sum(),[(u[i].tolist(),int(n[i])) for i in np.argsort(-n)[:12]])
