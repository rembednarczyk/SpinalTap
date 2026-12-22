"""Nowe a poprzednie: twarz, włosy, skóra, buty, spodnie co do wierzchołka; kurtka powyżej 1,165 m od powierzchni."""
import sys;sys.path.insert(0,'../ocena')
from g import *
from scipy.spatial import cKDTree
a,b=G('../seki.vrm'),G('../seki_po.vrm');d=G('../seki-docelowe_po.vrm')
print('materiały',len(b.J['materials']),[m['name'] for m in a.J['materials']]==[m['name'] for m in b.J['materials']],'trójkąty',sum(len(q['T']) for l in b.parts.values() for q in l),sum(len(q['T']) for l in d.parts.values() for q in l))
for n in a.parts:
    p,q=[np.concatenate([x['P'][x['T']].reshape(-1,3) for x in g.parts[n]]) for g in(a,b)];print(n[-24:],len(p),len(q),'max mm',round(max(cKDTree(p).query(q)[0].max(),cKDTree(q).query(p)[0].max())*1000,2))
def pr(g,n=400000):
    t=g.find('Tops')[0];P,T=t['P'],t['T'];r=np.random.default_rng(1);ar=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1);i=r.choice(len(T),n,p=ar/ar.sum());u=r.random((n,2));k=u.sum(1)>1;u[k]=1-u[k];return P[T[i,0]]*(1-u.sum(1))[:,None]+P[T[i,1]]*u[:,:1]+P[T[i,2]]*u[:,1:]
A,B=pr(a),pr(b);B=B[B[:,1]>1.165];e=cKDTree(A).query(B)[0]*1000;print('kurtka > 1,165 m: p99',e.__len__() and np.percentile(e,99).round(2),'max',e.max().round(2))
