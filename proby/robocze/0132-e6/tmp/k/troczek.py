import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb
for f in sys.argv[1:]:
    g=Glb(f); q=next(m for m in g.json['meshes'] if m['name'].endswith('fartuch'))['primitives'][0]
    p=g.array(q['attributes']['POSITION']).astype(float); t=g.array(q['indices']).reshape(-1,3).astype(int); e=np.cumsum([0]+[n for _,n in q['extras']['elementy']]); el={n:t[a:b] for (n,_),a,b in zip(q['extras']['elementy'],e,e[1:])}
    a=p[np.unique(el['troczek'])]; a=a[a[:,0]>0]; a=a[np.argsort(a[:,2])][:16]; print((a*1000).round().astype(int).tolist())
    b=p[np.unique(el['przod'])]; b=b[(b[:,0]>.1)&(abs(b[:,1]-1.01)<.04)]; print(' plachta',(b*1000).round().astype(int).tolist())
