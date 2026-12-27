import sys
sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/mori-cialo/tools/blender/characters','/home/user/SpinalTap/.claude/worktrees/mori-cialo/tools/blender/garments']
import numpy as np, garmentcheck as gc
b=gc.Ubrany(sys.argv[1])
hand=np.isin(b.j,[i for i,n in enumerate(b.names) if any(k in n for k in ('Hand','Thumb','Index','Middle','Ring','Little'))])
s=b.layer==gc.SKIN
print({k:int((b.layer==k).sum()) for k in set(b.layer)}, 'dlonie', int(((hand*b.w).sum(1)[b.t[s]]>.5).all(1).sum()), len(b.t))
print('wag >4:', {k:int(((b.w[np.unique(b.t[b.layer==k])]>0).sum(1)>4).sum()) for k in set(b.layer)})
# para szwu szyi
f=np.unique(b.t[b.layer==gc.HEAD]); q=np.unique(b.t[s])
from scipy.spatial import cKDTree
d,k=cKDTree(b.p[f]).query(b.p[q]); on=d<1e-7; print('par',on.sum(), b.p[q[on]].min(0),b.p[q[on]].max(0)); 
W=np.zeros((len(b.p),len(b.names))); np.add.at(W,(np.arange(len(b.p))[:,None],b.j),b.w)
print('normalne',np.abs(b.n[q[on]]-b.n[f[k[on]]]).max(),'wagi',np.abs(W[q[on]]-W[f[k[on]]]).max())
