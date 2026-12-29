import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb
g=Glb(sys.argv[1])
lo,hi=np.array(eval(sys.argv[2])),np.array(eval(sys.argv[3]))
for m in g.json['meshes']:
  for q in m['primitives']:
    p=g.array(q['attributes']['POSITION']).astype(float); t=g.array(q['indices']).reshape(-1,3).astype(int)
    e=q.get('extras',{}).get('elementy') or [[g.json['materials'][q['material']]['name'],len(t)]]
    a=0
    for k,c in e:
      s=t[a:a+c]; a+=c; x=p[s]; ok=((x.max(1)>lo)&(x.min(1)<hi)).all(1)
      if ok.any(): print(m['name'],k,ok.sum(),(x[ok].reshape(-1,3).min(0)*1000).round(),(x[ok].reshape(-1,3).max(0)*1000).round())
