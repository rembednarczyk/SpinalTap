from pomiar2 import *
from scipy.spatial import cKDTree
_,o=p2.dane(H+'wzor/v1.vrm');_,q=p2.dane(H+'ok.vrm')
for m,n in zip(o,q):
    if not any(k in m[0] for k in('Shoes','Tops','Body','Bottoms')): continue
    P=m[2][np.unique(m[5])];Q=n[2][np.unique(n[5])];u=cKDTree(P).query(Q)[0]*1000;k=u>.05
    print(m[0],len(m[5]),len(n[5]),'max mm',u.max().round(2),'zmienionych',k.sum(),'y',(Q[k][:,1].min().round(3),Q[k][:,1].max().round(3)) if k.any() else '')
