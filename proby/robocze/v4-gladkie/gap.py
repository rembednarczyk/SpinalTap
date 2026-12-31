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
def samp(P,T,v=0.04):
    o=[]
    for a,b,c in P[np.array(T)]:
        n=int(max(np.linalg.norm(b-a),np.linalg.norm(c-a),np.linalg.norm(c-b))/v)+1
        u=np.arange(n+1)/n;U,V=np.meshgrid(u,u);k=U+V<=1+1e-9
        o.append(a+(b-a)*U[k][:,None]+(c-a)*V[k][:,None])
    return np.vstack(o)
for sp in range(5):
  for w in range(3):
    P,I,C,N=load(f'far-{sp}-{w}'); g=parts(P,I); s=[samp(P,t) for t in g]; k=[cKDTree(x) for x in s]
    n=len(g); D=np.full((n,n),9.)
    for i in range(n):
        for j in range(n):
            if i!=j: D[i,j]=k[j].query(s[i])[0].min()
    # merge touching <0.05
    lab=list(range(n))
    def f(a):
        while lab[a]!=a:a=lab[a]
        return a
    for i in range(n):
        for j in range(n):
            if D[i,j]<0.05: lab[f(i)]=f(j)
    cl={}
    for i in range(n): cl.setdefault(f(i),[]).append(i)
    big=max(cl.values(),key=lambda c:sum(len(g[i]) for i in c))
    out=[]
    for c in cl.values():
        if c is big: continue
        tr=sum(len(g[i]) for i in c); rest=[j for j in range(n) if j not in c]
        q=np.vstack([s[i] for i in c]); out.append((tr,[len(g[i]) for i in c],np.round(np.ptp(q,0),2).tolist(),'przerwa %.2f'%D[np.ix_(c,rest)].min()))
    print(sp,w,'czesci',sorted([len(x) for x in g],reverse=True)[:9]); 
    for o in sorted(out,reverse=True,key=lambda o:o[0]): print('    ',o)
