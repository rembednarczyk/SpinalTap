"""Ile niższa warstwa wychodzi przez wyższą w pozach gry (macierze kości z E14a)."""
import sys,json;sys.path.insert(0,"/tmp/claude-0/s/999399459739/scratchpad/e14b")
from lib import *
import wardrobe as W
d=json.load(open('/tmp/claude-0/s/999399459739/scratchpad/e14a/pozy.json'))
s,runs=pickle.load(open('szafa.pkl','rb'));f=object.__new__(model.Figure);f.__dict__=s
def cat(qs):
    o=np.cumsum([0]+[len(q.p) for q in qs]);return [np.concatenate([getattr(q,k) for q in qs]) for k in('p','j','w')]+[np.concatenate([q.t+a for q,a in zip(qs,o)])]
G={'ciało':cat([q for q in f.unseen if q.mesh=='Cialo.baked'])}
for n in W.ORDER: G[n]=cat([q for q in f.unseen if q.extras.get('czesc')==n][:1])
B0=G['ciało'];bn=normals(B0[0],B0[3]);from scipy.spatial import cKDTree;tr=cKDTree(B0[0])
OUT={}
for n,(p,j,w,t) in G.items():  # zewnętrzna strona materiału
    c=p[t].mean(1);m=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]]);OUT[n]=t if n=='ciało' else t[(m*bn[tr.query(c)[1]]).sum(1)>0]
def skin(q,B):
    p,j,w,_=q;return np.einsum('ni,nkij,nk->nj',np.c_[p,np.ones(len(p))],B[j],w/w.sum(1,keepdims=True))[:,:3]
pairs=[('ciało','bluzka'),('ciało','spodnie'),('ciało','buty'),('ciało','kurtka'),('bluzka','spodnie'),('bluzka','kurtka'),('spodnie','buty'),('spodnie','kurtka')]
I=np.tile(np.eye(4),(len(f.joints),1,1));R={}
for a,b in pairs:  # miejsca, nad którymi w spoczynku leży wyższa warstwa
    p=G[a][0];k,_,_=W.nearest(p,G[b][0],OUT[b]);u=np.unique(OUT[a]);q=G[b][0];lo,hi=q[:,1].min()+.012,q[:,1].max()-.012
    x=np.abs(p[:,0]);ok=np.zeros(len(p),bool);ok[u]=True;ok&=(np.abs(k)<.03)&(p[:,1]>lo)&(p[:,1]<hi)
    if b in('kurtka','bluzka'): ok&=(x<(.25 if b=='bluzka' else .39))&(p[:,1]<1.27)
    if b=='buty': ok&=p[:,1]>.055
    R[a,b]=np.flatnonzero(ok)
res={}
for fr in [{'name':'spoczynek','bones':I}]+d['frames']:
    B=np.array(fr['bones'],float).reshape(-1,4,4);P={n:skin(q,B) for n,q in G.items()}
    for a,b in pairs:
        k,_,_=W.nearest(P[a][R[a,b]],P[b],OUT[b]);res.setdefault((a,b),{}).setdefault(fr['name'],[]).append(k[k<.05])
for (a,b),r in res.items():
    print(f'{a} przez {b} ({len(R[a,b])} miejsc): '+'; '.join(f'{n} {100*(v>.001).mean():.1f} % do {max(v.max(),0)*1000:.0f} mm' for n,v in((n,np.concatenate(v)) for n,v in r.items())))
