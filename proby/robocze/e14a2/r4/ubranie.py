import sys;sys.path.insert(0,'.')
from lib import *
import glb
from scipy.spatial import cKDTree
A,B=(glb.Glb(f) for f in('r4/po-r3.vrm','po.vrm'))
def pts(g,n): m=next(m for m in g.json['meshes'] if m['name']==n);return np.concatenate([g.array(q['attributes']['POSITION'])[np.unique(g.array(q['indices']))] for q in m['primitives']])
for n in [m['name'] for m in A.json['meshes']]:
    a,b=pts(A,n),pts(B,n);print(n,len(a),len(b),'najdalej %.2f mm'%(1000*max(cKDTree(a).query(b)[0].max(),cKDTree(b).query(a)[0].max())))
print('---')
def prim(g,n): m=next(m for m in g.json['meshes'] if m['name']==n);return [(g.json['materials'][q['material']]['name'],g.array(q['attributes']['POSITION']),g.array(q['indices']).reshape(-1,3)) for q in m['primitives']]
import raster
for (na,a,ta),(nb,b,tb) in zip(prim(A,'Spodnie.baked'),prim(B,'Spodnie.baked')):
    d=cKDTree(a).query(b)[0]*1000;k=d>1;print(na,len(a),len(b),'punktów >1 mm:',k.sum(),'zakres',b[k].min(0).round(3) if k.any() else '',b[k].max(0).round(3) if k.any() else '')
cl=['Body.baked','Bluzka.baked','Spodnie.baked','Buty.baked','Kurtka.baked']
for tu in(0,-45,-90,-135,-180):
    M=[]
    for g in(A,B):
        P=[];T=[];o=0
        for n in cl:
            for _,p,t in prim(g,n): P.append(p);T.append(t+o);o+=len(p)
        f,_=raster.shot(np.concatenate(P).astype(float),np.concatenate(T).astype(int),tu,(0,.8,0),.84,(900,1680),0);M.append(f>=0)
    x=M[0]^M[1];from scipy.ndimage import distance_transform_edt as e
    dd=np.where(x,np.where(M[0],e(M[0]),e(~M[0])),0);print('obrys w ubraniu, obrót',tu,'różnych px',x.sum(),'najdalej %.1f mm'%dd.max())
import wholebody as wb
print('=== tył | przód | szer. spodni: dziś w grze (Body) / krój r3 / krój r4')
D=[(np.concatenate([p for _,p,_ in prim(B,'Body.baked')]),None)]
def prof(g,n,y):
    r=[]
    for m,p,t in prim(g,n):
        if 'SKIN' in m: continue
        c=wb.slice_at(p.astype(float),t.astype(int),y)
        if len(c): r.append(c[np.abs(c[:,0])<.2])
    c=np.concatenate(r);return 1000*c[:,1].max(),1000*c[:,1].min(),1000*np.abs(c[:,0]).max(),1000*np.abs(c[:,0]).min()
for y in(.70,.74,.76,.78,.80,.82,.84,.86,.88,.90): print('%.2f'%y,' / '.join('%5.1f %6.1f %5.1f %4.1f'%prof(g,n,y) for g,n in((B,'Body.baked'),(A,'Spodnie.baked'),(B,'Spodnie.baked'))))
