import numpy as np
from model import unit
from scipy.spatial import cKDTree
def daj(b,w):
    n=unit(b.n).copy();c=b.p[b.t].mean(1);bez=np.zeros(len(c),bool);p=b.p
    toe=(p[:,1]<.05)&(p[:,2]<-.075);tip=np.abs(p[:,0])>.60
    if 'h' in w: bez=((c[:,1]<.05)&(c[:,2]<-.075))|(np.abs(c[:,0])>.62)
    if 'n' in w:
        for side in (-1,1):
            for m,r in((toe&(p[:,0]*side>0),.016),):
                k=np.flatnonzero(m);tr=cKDTree(p[k]);q=n[k].copy()
                out=np.zeros_like(q)
                for a,near in enumerate(tr.query_ball_point(p[k],r)):
                    v=n[k[near]];g=(1-np.linalg.norm(p[k[near]]-p[k[a]],axis=1)/r);keep=(v@n[k[a]]>-.2);out[a]=(v*(g*keep)[:,None]).sum(0)
                n[k]=unit(out+1e-6*q)
    if 'c' in w:
        n[toe]=unit(np.array([0,.6,-.8]));t2=np.abs(p[:,0])>.655;n[t2]=np.array([0,1.,0])
    return n,bez
