import numpy as np,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/v4-gladkie')
from an import load
from scipy.spatial import cKDTree
def parts(P,I):
    # connected by shared vertices
    p=list(range(len(P)))
    def f(a):
        while p[a]!=a: p[a]=p[p[a]]; a=p[a]
        return a
    for a,b,c in I: p[f(a)]=f(b); p[f(b)]=f(c)
    g={}
    for t in I: g.setdefault(f(t[0]),[]).append(t)
    return list(g.values())
def samp(P,T,v=0.09):
    o=[]
    for a,b,c in P[np.array(T)]:
        n=int(max(np.linalg.norm(b-a),np.linalg.norm(c-a),np.linalg.norm(c-b))/v)+1
        u=np.arange(n+1)/n;U,V=np.meshgrid(u,u);k=U+V<=1+1e-9
        o.append(a+(b-a)*U[k][:,None]+(c-a)*V[k][:,None])
    return np.vstack(o)

from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import time
for sp in range(5):
  for w in range(3):
    P,I,C,N=load(f'far-{sp}-{w}'); g=parts(P,I); s=[samp(P,t) for t in g]; own=np.repeat(np.arange(len(g)),[len(x) for x in s]); X=np.vstack(s); K=cKDTree(X)
    pr=K.query_pairs(0.09,output_type='ndarray'); n=len(g)
    m=coo_matrix((np.ones(len(pr)),(own[pr[:,0]],own[pr[:,1]])),shape=(n,n)); k,lab=connected_components(m,False)
    sz=[sum(len(g[i]) for i in np.where(lab==c)[0]) for c in range(k)]; big=int(np.argmax(sz)); cards=[]; out=[]
    for c in range(k):
        if c==big: continue
        q=X[lab[own]==c]; d=cKDTree(X[lab[own]!=c]).query(q)[0].min()
        if sz[c]==2: cards.append(round(float(d),2))
        else: out.append(([len(g[i]) for i in np.where(lab==c)[0]],np.round(np.ptp(q,0),1).tolist(),'przerwa %.2f'%d))
    print(sp,w,'luzne karty',len(cards),'max',max(cards or [0]),'| bryly/pien:',out,flush=True)
