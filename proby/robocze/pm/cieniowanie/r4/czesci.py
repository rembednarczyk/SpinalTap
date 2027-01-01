import json,struct,sys,numpy as np
sys.argv=['x',sys.argv[1]]
src=open('r4/geo.py').read().split("for m in g['meshes']")[0]; exec(src)
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as cc
for m in g['meshes']:
    for p in m['primitives']:
        nm=g['materials'][p['material']]['name']
        if not m['name'].startswith('Face') or 'SKIN' in nm: print(m['name'],nm); continue
        P=acc(p['attributes']['POSITION']); I=acc(p['indices']).ravel(); u,inv=np.unique(P[I].round(5),axis=0,return_inverse=True); T=inv.reshape(-1,3); k=len(u); e=np.concatenate([T[:,:2],T[:,1:]]); c,l=cc(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(k,k)),directed=False)
        for q in range(c):
            w=u[l==q]; s=np.linalg.svd(w-w.mean(0),full_matrices=False); pr=(w-w.mean(0))@s[2].T; ex=1000*np.ptp(pr,axis=0)
            t=T[l[T[:,0]]==q]; E={}
            for a in t:
                for i in range(3): x=tuple(sorted((a[i],a[(i+1)%3]))); E[x]=E.get(x,0)+1
            print(nm,q,'tr',len(t),'mm',ex.round(2),'otwarte',sum(v==1 for v in E.values()),w.min(0).round(3),w.max(0).round(3))
