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
        o=w.ubrana(i,polacz.POZIOMY[1],kto); o.prym=[q for q in o.prym if 'Mech' not in q['mat']]; s=scena.Scena(o)
        m=w.buduj(i,polacz.POZIOMY[0],kto)[0]; lo,hi=m['P'].min(0)-.05,m['P'].max(0)+.05
        on=((s.p[s.t].max(1)>lo)&(s.p[s.t].min(1)<hi)).all(1); cialo=cKDTree(probki(s.p,s.t[on],.004))
        for p in polacz.POZIOMY:
            m,_,G,_,_=w.buduj(i,p,kto); P=m['P'].astype(float); T=m['T']; W=wyspy(P,T); ks=np.unique(W)
            pr=[probki(P,T[W==k],.003) for k in ks]; tr=[cKDTree(x) for x in pr]
            naz=[m['id'][m['cz'][T[W==k][0,0]]] for k in ks]
            A=np.full((len(ks),)*2,99.)
            for a in range(len(ks)):
                for b in range(a+1,len(ks)):
                    if (pr[a].min(0)-.02>pr[b].max(0)).any() or (pr[b].min(0)-.02>pr[a].max(0)).any(): continue
                    A[a,b]=A[b,a]=tr[a].query(pr[b],distance_upper_bound=.05)[0].min()*1e3
            e=[cialo.query(x,distance_upper_bound=.2)[0].min()*1e3 for x in pr]
            # spójność: od brył dotykających ciała (do 5 mm) po stykach do 2.5 mm
            ok={a for a in range(len(ks)) if e[a]<5}
            while True:
                n={b for a in ok for b in range(len(ks)) if A[a,b]<2.5}-ok
                if not n: break
                ok|=n
            print(i,p,kto,len(ks),'brył; odczepione:',[(naz[a],'do bryly %.1f'%A[a].min(),'do ciala %.1f'%e[a],pr[a].mean(0).round(3).tolist()) for a in range(len(ks)) if a not in ok],flush=True)
print('koniec')
