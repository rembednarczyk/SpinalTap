from rend import *
from collections import Counter
g,a=load('po.vrm');h,o=load('dzis.vrm')
same=all(np.array_equal(x[k],y[k]) for x,y in zip(a,o) for k in('p','n','uv','j','w','t')) and [x['name'] for x in a[:len(o)]]==[x['name'] for x in o]
print('rysowane części bajt w bajt jak dziś:',same,len(o),len(a))
c=[q for q in a if q['mesh']=='Cialo.baked'];P=np.concatenate([q['p'] for q in c]);T=np.concatenate([c[0]['t'],c[1]['t']+len(c[0]['p'])])
_,own=np.unique(np.round(P/2e-6).astype(int),axis=0,return_inverse=True);T=own.ravel()[T]
e=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);d=Counter(map(tuple,np.sort(e,1).tolist()));dr=Counter(map(tuple,e.tolist()))
rim=[k for k,v in d.items() if v==1];ys=[P[np.flatnonzero(own.ravel()==k[0])[0]] for k in rim]
print('trójkąty',len(T),'brzegi',len(rim),'wysokości',np.round([min(y[1] for y in ys),max(y[1] for y in ys)],3),'krawędzie >2:',sum(v>2 for v in d.values()),'zdwojony kierunek',sum(v>1 for v in dr.values()))
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
print('kawałki',len(set(connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(T.max()+1,)*2),False)[1][np.unique(T)])))
ar=np.linalg.norm(np.cross(P[np.concatenate([c[0]['t'],c[1]['t']+len(c[0]['p'])])][:,1]-0,0*P[:1]),axis=1)
n=g.json['nodes'];print('węzły z siatką Cialo:',[x for x in n if 'mesh' in x and g.json['meshes'][x['mesh']]['name']=='Cialo.baked'],[ (m['name'],len(m['primitives'])) for m in g.json['meshes']])
print({k:v for q in g.json['meshes'][-1]['primitives'] for k,v in q['extras']['strefy'].items()}.keys().__len__(),'stref; rozmiar obrazu',c[0]['img'].shape)
import sys
for x,y in zip(a,o):
    d=(x['img']!=y['img']).any(2)
    if d.any():
        r,c_=np.nonzero(d);H,W=d.shape;u=x['uv'];f=np.stack([-(u[:,0]%1-.5)*W/H,.5-u[:,1]%1,0*u[:,0]],1);on=raster.shot(f,x['t'],0,(0,0,0),.5,(W,H))[0]>=0
        from scipy.ndimage import distance_transform_edt as E
        print(x['name'],x['mesh'],'obraz zmieniony w',(c_.min(),r.min(),c_.max(),r.max()),'z',d.shape,'najbliżej użytego miejsca px',round(float(E(~on)[d].min()),1))
