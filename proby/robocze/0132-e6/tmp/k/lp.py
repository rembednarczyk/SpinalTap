import sys,numpy as np,pickle
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import tailor,basewear
from panels import placed
on,tri,row,out,t=pickle.load(open(sys.argv[1],'rb'))
c,n=tailor.smoothed_leaf(on,tri,row,out,t); d=np.linalg.norm(c-on,axis=1)*1000
for i in np.argsort(-d)[:14]: print(row[i],(on[i]*1000).round().astype(int).tolist(),round(d[i],1))
print('ile ruszonych',(d>.1).sum(),len(d)); f=np.cross(on[tri[:,1]]-on[tri[:,0]],on[tri[:,2]]-on[tri[:,0]]); 
nn=placed(on,tri); from wearcut import normals; m=normals(on,tri); print('zgodnosc normalnych',(nn*m).sum(1).min().round(2),'na zewnatrz',((on-on.mean(0))*nn).sum(1).mean())
fall=tri[(row[tri]>4).all(1)&(row[tri]<10).all(1)]
k,s=basewear.nearest(out,on,fall); w=np.einsum('nk,nkc->nc',s,on[fall[k]])-out; h=np.linalg.norm(w,axis=1)
nk=np.einsum('nk,nkc->nc',s,nn[fall[k]]); sg=(w*nk).sum(1); u=(h<.02)&(s.min(1)>.01); print('pod',u.sum(),np.sort(sg[u]*1000)[:12].round(1), np.round(out[np.flatnonzero(u)[np.argsort(sg[u])[:6]]]*1000))
