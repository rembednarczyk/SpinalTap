"""Odchyłka brzegu materiału od linii kroju: każda krawędź skóra/materiał, 9 punktów na krawędź."""
from rend import *
import pickle,baselayer as B
b=pickle.load(open('cialo.pkl','rb'))
P=np.concatenate([q.p for q in b]);T=np.concatenate([b[0].t,b[1].t+len(b[0].p)])
kol=b[1].uv[b[1].t[:,0],0];K=np.r_[np.zeros(len(b[0].t)),np.floor(kol*4)].astype(int)
_,own=np.unique(np.round(P/2e-6).astype(int),axis=0,return_inverse=True);own=own.ravel();U=np.zeros((own.max()+1,3));U[own]=P;T=own[T]
E={}
for k,t in enumerate(T):
    for i in range(3):E.setdefault(tuple(sorted((t[i],t[(i+1)%3]))),[]).append(k)
print('krawędzie z 1 trójkątem',sum(len(v)==1 for v in E.values()),'>2',sum(len(v)>2 for v in E.values()))
ed=np.array([e for e,v in E.items() if len(v)==2 and K[v[0]]!=K[v[1]]]);sk=np.array([0 in(K[E[tuple(e)][0]],K[E[tuple(e)][1]]) for e in ed])
s=np.linspace(0,1,9)[:,None]
def dist(a,bb):
    q=a+(bb-a)*s;f=B.borders(q);g=np.zeros_like(f)
    for ax in range(3):
        h=np.zeros(3);h[ax]=5e-4;g+=((B.borders(q+h)-B.borders(q-h))/1e-3)**2
    return np.nanmin(np.nanmax(abs(f)/np.sqrt(g+1e-9),axis=0))*1000 if 1 else 0
d=np.array([dist(U[a],U[c]) for a,c in ed])
print('krawędzie',len(ed),'odchyłka mm: mediana %.2f p95 %.2f p99 %.2f max %.2f'%(np.median(d),*np.percentile(d,[95,99]),d.max()),'ponad 2 mm:',(d>2).sum())
for i in np.argsort(-d)[:24]: print(round(d[i],1),np.round(U[ed[i]]*1000).tolist(),'skóra' if sk[i] else '')
