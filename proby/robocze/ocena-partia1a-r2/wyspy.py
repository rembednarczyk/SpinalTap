# niezależny pomiar: rozłączne bryły i ich odległość do reszty modyfikacji oraz do ciała/ubrania
import sys; sys.dont_write_bytecode=True
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/gen22/katalog/partia1/mods/pomiar')
from warsztat import *; import scena, numpy as np
from scipy.spatial import cKDTree
def probki(P,T,k):
    a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]]
    out=[]
    for t in range(len(T)):
        L=max(np.linalg.norm(a[t]-b[t]),np.linalg.norm(b[t]-c[t]),np.linalg.norm(a[t]-c[t])); n=max(1,int(np.ceil(L/k)))
        i,j=np.meshgrid(np.arange(n+1),np.arange(n+1)); on=i+j<=n; u,v=i[on]/n,j[on]/n
        out.append(a[t]+u[:,None]*(b[t]-a[t])+v[:,None]*(c[t]-a[t]))
    return np.concatenate(out)
def wyspy(P,T):
    _,q=np.unique(np.round(P*1e5),axis=0,return_inverse=True); q=q.ravel(); r=np.arange(q.max()+1)
    def f(x):
        while r[x]!=x: r[x]=r[r[x]]; x=r[x]
        return x
    for t in q[T]:
        a,b,c=map(f,t); r[b]=a; r[f(c)]=f(a)
    return np.array([f(x) for x in q[T[:,0]]])
w=Warsztat(('m','k'))
for i in KARTY:
    for kto in 'mk':
        cz=scena.Scena(w.czysta(kto)); u=scena.Scena(w.ubrana(i,polacz.POZIOMY[0],kto))
        for p in polacz.POZIOMY:
            m,_,G,_,_=w.buduj(i,p,kto); P=m['P'].astype(float); T=m['T']; W=wyspy(P,T)
            o=w.ubrana(i,p,kto); o.prym=[q for q in o.prym if 'Mech' not in q['mat']]; s=scena.Scena(o)
            lo,hi=P.min(0)-.05,P.max(0)+.05
            on=((s.p[s.t].max(1)>lo)&(s.p[s.t].min(1)<hi)).all(1); cialo=cKDTree(probki(s.p,s.t[on],.003))
            pr={k:probki(P,T[W==k],.0015) for k in np.unique(W)}
            for k in pr:
                r=np.concatenate([pr[j] for j in pr if j!=k]) if len(pr)>1 else np.full((1,3),9.)
                d=cKDTree(r).query(pr[k])[0].min()*1e3; e=cialo.query(pr[k])[0].min()*1e3
                if min(d,e)>1.5: print(i,p,kto,m['id'][m['cz'][T[W==k][0,0]]],'do reszty %.1f mm, do ciala %.1f mm'%(d,e),'srodek',pr[k].mean(0).round(3),len(pr[k]))
print('koniec')
