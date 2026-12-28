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
            if s<4 or sl[0].start<255 or sl[0].stop>430: continue
            z=lb==i;d=nd.binary_dilation(z,M.E8,iterations=2)&~z
            if (d&c).sum()<.7*d.sum(): continue
            o.append((nm,s,z))
    return o
def f(p):
    q=p.replace('/po/','/dzis/',1);N=sk(p);D=sk(q);r=[]
    for nm,s,z in N:
        g=nd.binary_dilation(z,M.E8,iterations=4)
        if not any((g&w).any() for n2,_,w in D if n2==nm): r.append((nm,s,*[int(v.mean()) for v in np.where(z)][::-1]))
    return p[-4:],r,sum(x[1] for x in N),sum(x[1] for x in D)
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2)
    for k in sys.argv[1:]:
        for u in sorted(os.listdir(f'm1/po/{k}')):
            F=[p[:-4] for p in sorted(glob.glob(f'm1/po/{k}/{u}/*.jpg')) if os.path.exists(p.replace('/po/','/dzis/',1)[:-4]+'.a.png')]
            if not F: continue
            R=P.map(f,F);j={'ujecie':u,'klatek':len(F),'po':sum(n>0 for *_,n,_ in R),'dzis':sum(d>0 for *_,d in R),'px_po':sum(n for *_,n,_ in R)//len(F),'px_dzis':sum(d for *_,d in R)//len(F),'nowe':sum(bool(r) for _,r,_,_ in R)}
            json.dump(j,open(f'm1/po/{k}/{u}/dluga.json','w'));print(k,j,flush=True)
