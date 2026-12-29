import sys,subprocess,tempfile,os
root=sys.argv[1]; head=sys.argv[2]
sys.path[:0]=[root+'/tools/blender/garments',root+'/tools/blender/garments/test',root+'/tools/blender/characters']
import numpy as np, garmentcheck as gc
import test_garments as T
out=tempfile.mkdtemp(prefix='v-e6-')+'/m.vrm'
T.run(T.order('mori',out,'--baza',head,garments='koszula,spodnie,fartuch'))
b=gc.Ubrany(out); k=b.piece=='kolnierz'; w=np.isin(b.layer,('koszula','spodnie','fartuch'))
f=lambda t:(np.cross(b.p[t[:,1]]-b.p[t[:,0]],b.p[t[:,2]]-b.p[t[:,0]])*b.n[t].mean(1)).sum(1)>0
print(root[-8:],'kolnierz',f(b.t[k]).mean(),(~f(b.t[k])).sum(),k.sum(),'reszta',f(b.t[w&~k]).mean(),'calosc',f(b.t[w]).mean())
t=b.t[k]; bad=~f(t); c=b.p[t].mean(1)
# czy zle trojkaty to samo podwiniecie: ich punkty leza pod lisciem (odleglosc do najblizszego dobrego trojkata) i tworza jeden pas
from scipy.spatial import cKDTree
d=cKDTree(b.p[t[~bad]].mean(1)).query(c[bad])[0]
print('odleglosc zlych od dobrych cm: max',d.max()*100 if bad.any() else None)
face=np.cross(b.p[t[:,1]]-b.p[t[:,0]],b.p[t[:,2]]-b.p[t[:,0]]); 
print('pole zlych cm2',np.linalg.norm(face[bad],axis=1).sum()/2*1e4,'kolnierza',np.linalg.norm(face,axis=1).sum()/2*1e4)
nn=b.n[t[bad]].reshape(-1,3); out=(nn*(b.p[t[bad]].reshape(-1,3)-b.p[t].reshape(-1,3).mean(0))).sum(1)>0
print('normalne zlych na zewnatrz szyi',out.mean())
