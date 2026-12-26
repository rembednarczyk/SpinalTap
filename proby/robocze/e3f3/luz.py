import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
from scipy.spatial import cKDTree
name,clip,fr=sys.argv[1],sys.argv[2],int(sys.argv[3]); pk=sys.argv[4]
b=gc.Ubrany(D+f'/mori/{name}.vrm'); P=poses(pk,1,name,clip)[fr]; f=ruch.front(b)
p,flip=b.posed(P)
leg=b.t[b.layer=='spodnie']; tri=p[leg]
# gesta probka nogawek
s=np.random.default_rng(0).dirichlet([1,1,1],8*len(tri)); q=np.einsum('nk,nkc->nc',s,np.repeat(tri,8,0)); kt=cKDTree(q)
g=p[f].reshape(16,13,3)
print('odleglosc od spodni mm, wiersze', (kt.query(g.reshape(-1,3))[0].reshape(16,13)*1000).round().astype(int)[4:])
S=b.glb.json['extras']['sheets'][0]
pl={n:-m[3,:3] for n,m in zip(b.names,b.binds)}
def node(n):
    m=np.array(P[n]).reshape(4,4); return m
import math
# promien spodni od osi uda w zgieciu, od gory
for L in S['legs']:
    m=node(L['bone']); a,c=[(np.array([*x,1])@m)[:3]*[1,1,flip] for x in (L['from'],L['to'])]
    way=c-a; t=(q-a)@way/(way@way); off=q-a-t[:,None]*way; d=np.linalg.norm(off,axis=1); up=off[:,1]/d>.8 if abs(way[1])<.2 else off[:,2]/d<-.8
    print(L['bone'], 'os',a,c,'r',L['radius'],'zmierzone od gory/przodu',[ (round(float(np.percentile(d[up&(abs(t-x)<.08)&(d<.16)],50)),3) if (up&(abs(t-x)<.08)&(d<.16)).any() else None) for x in (0,.12,.3,.5,.7,.88,1)])
