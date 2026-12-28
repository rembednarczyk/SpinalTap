# r4-dluga.py: Ume i Sachiko, dluga spodnica i kamizelka z dodatkow: ubranie i skora pliku widoczne przez nie, nowe wzgledem tej samej klatki dzis
import sys,glob,os,json
import numpy as np
from scipy import ndimage as nd
from importlib import import_module
M=import_module('r4-plamki')
def sk(p):
    a,t,l,c=M.kl(p+'.a.png');o=[]
    for nm,m in(('skora',a),('gora',t),('spodnica',l)):
        lb,q=nd.label(m,M.E8)
        for i,sl in enumerate(nd.find_objects(lb),1):
            z=lb[sl]==i;s=int(z.sum())
            if s<4 or sl[0].start<255 or sl[0].stop>480: continue
            z=lb==i;d=nd.binary_dilation(z,M.E8,iterations=2)&~z
            if (d&c).sum()<.7*d.sum(): continue
            o.append((nm,s,z))
    return o
def f(p):
    q=p.replace('/po/','/dzis/',1);N=sk(p);D=sk(q);r=[]
    for nm,s,z in N:
        g=nd.binary_dilation(z,M.E8,iterations=4)
        if not any((g&w).any() for n2,_,w in D if n2==nm): r.append((nm,s,*[int(v.mean()) for v in np.where(z)][::-1]))
    return p[-4:],r,len(N),len(D)
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2)
    for k in('ume','sachiko'):
        for u in sorted(os.listdir(f'm1/po/{k}')):
            F=[p[:-4] for p in sorted(glob.glob(f'm1/po/{k}/{u}/*.jpg')) if os.path.exists(p.replace('/po/','/dzis/',1)[:-4]+'.a.png')]
            if not F: continue
            R=P.map(f,F);w=[(a,r) for a,r,_,_ in R if r]
            print(k,u,len(F),'klatek z przebiciem po/dzis',sum(n>0 for *_,n,_ in R),sum(d>0 for *_,d in R),'| z nowym',len(w),'max',max([x[1] for a,r in w for x in r] or [0]),sorted(w,key=lambda t:-max(x[1] for x in t[1]))[:3],flush=True)
