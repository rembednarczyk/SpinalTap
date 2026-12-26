import sys;sys.path.insert(0,'../glowa')
import numpy as np
from lib import load
import sculpt as sc
J,A=load();p=J['meshes'][0]['primitives'];P=A(p[0]['attributes']['POSITION']);C=np.stack([(P[:,0]-.0005)*100/sc.S,(P[:,1]-sc.Y0)*100/sc.S,-(P[:,2]+.002)*100/sc.S],1)
def bn(T): 
    # kraniec siatki po sklejeniu po pozycji
    _,g=np.unique(P.round(5),axis=0,return_inverse=True);g=g.ravel();E={}
    for t in T:
        for i in range(3):
            a,b=t[i],t[(i+1)%3];k=tuple(sorted((g[a],g[b])));E.setdefault(k,[]).append((a,b))
    return [v[0] for k,v in E.items() if len(v)==1]
T=A(p[5]['indices']).reshape(-1,3);u=np.unique(T);m=u[np.abs(C[u,0])<.05];m=m[np.argsort(C[m,1])];print('profil',C[m].round(2).tolist())
B=np.unique(np.array(bn(T)));Q=C[B];print('brzegi',len(B));
for r in Q[Q[:,0]>-.05][np.argsort(-Q[Q[:,0]>-.05][:,1])]: print(r.round(2).tolist(),end=' ')
print()
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
f,a=plt.subplots(1,2,figsize=(20,13));T2=np.concatenate([T,A(p[8]['indices']).reshape(-1,3)])
a[0].triplot(C[:,0],C[:,1],T2,lw=.5);a[1].triplot(C[:,2],C[:,1],T2[(C[T2][:,:,0]>-.1).all(1)],lw=.5)
for x in a: x.set_aspect('equal');x.grid();x.set_yticks(range(0,26));x.set_xticks(range(-12,14))
plt.tight_layout();plt.savefig('insp.png',dpi=70)
