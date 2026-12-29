import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb
g=Glb(sys.argv[1]); q=next(m for m in g.json['meshes'] if m['name'].endswith('fartuch'))['primitives'][0]
p=g.array(q['attributes']['POSITION']).astype(float); n=g.array(q['attributes']['NORMAL']).astype(float); t=g.array(q['indices']).reshape(-1,3).astype(int)
e=np.cumsum([0]+[k for _,k in q['extras']['elementy']]); el={k:t[a:b] for (k,_),a,b in zip(q['extras']['elementy'],e,e[1:])}
s=el['przod']; c=p[s].mean(1); i=np.flatnonzero((c[:,2]<-.05)&(np.abs(np.abs(c[:,0])-.17)<.05)&(np.abs(c[:,1]-1.0)<.08))
for k in i[np.argsort(-c[i,1])]: 
    f=np.cross(p[s[k,1]]-p[s[k,0]],p[s[k,2]]-p[s[k,0]]); a=np.linalg.norm(f)
    print((p[s[k]]*1000).round().astype(int).tolist(),'pole %.1f mm2'%(a/2*1e6),(f/a).round(2),n[s[k]].round(2).tolist())
