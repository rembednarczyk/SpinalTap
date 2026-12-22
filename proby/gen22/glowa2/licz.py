import time,numpy as np
import A,B,headB as H,headA as G,sculpt as sc
from collections import Counter
for M,n in((A,'A'),(B,'B')):
    c=Counter()
    for p in M.build(): c[p.name]+=len(p.T)
    cl=c.pop('ubranie');print(n,'razem bez ubrania',sum(c.values()),'ubranie',cl,dict(c))
P,N,_=G.geo();d,i=G.TREE.query(P);print('A po przyklejeniu: odl. od rzeźby mm śr/maks',d.mean()*10*sc.S,np.percentile(d,95)*10*sc.S,d.max()*10*sc.S)
P,N,_=G.geo(snap=0.);d,i=G.TREE.query(P);print('A bez przyklejenia',d.mean()*10*sc.S,np.percentile(d,95)*10*sc.S,d.max()*10*sc.S,'punktow RBF',len(G.LS))
t=H.lid(np.linspace(-1,1,99));print('oko B szer/wys cm',2*H.EHW*sc.S,((t[0]-t[1]).max())*sc.S)
import seki
for n in('seki','ganger'):
    for p in seki.vrm(n):
        if 'White' in p.name: q=p.P[p.P[:,0]>0];print(n,'bialko szer/wys cm',np.ptp(q[:,0])*100,np.ptp(q[:,1])*100)
