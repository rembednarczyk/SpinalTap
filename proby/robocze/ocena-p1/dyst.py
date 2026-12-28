import sys; sys.path[:0]=['/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods','/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods/pomiar']
import numpy as np, warsztat, polacz
w=warsztat.Warsztat(('m','k'))
def samp(P,T,n=60000,seed=0):
    r=np.random.default_rng(seed); t=P[T]; a=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)
    i=r.choice(len(t),n,p=a/a.sum()); u=np.sort(r.random((n,2)),1); b=np.stack([u[:,0],u[:,1]-u[:,0],1-u[:,1]],1)
    return np.einsum('nk,nkc->nc',b,t[i])
from scipy.spatial import cKDTree
for kto in 'mk':
  for p in polacz.POZIOMY:
    m,c,G,b,par=w.buduj('stelaz-plecowy',p,kto)
    if p==polacz.POZIOMY[0] and kto=='m': print({k:(getattr(v,'shape',None) or v) for k,v in m.items()}, [x['id'] for x in par['czesci']])
    ids=[x['id'] for x in par['czesci']]; cz=np.asarray(m['cz']); T=np.asarray(m['T']); P=np.asarray(m['P'],float)
    fc=cz[T[:,0]] if len(cz)==len(P) else cz
    S={}
    for k in np.unique(fc): S[k]=samp(P,T[fc==k],30000)
    print(kto,p,{k:len(T[fc==k]) for k in S}, getattr(b,'nazwy',None))
    np.savez(f'{kto}-{p}.npz',P=P,T=T,fc=fc)
