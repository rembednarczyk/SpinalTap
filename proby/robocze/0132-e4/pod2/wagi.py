import sys; sys.path[:0]=['tools/blender/characters']
import numpy as np
from glb import Glb
import bodymeasure as bm
g=Glb(sys.argv[1]); names=bm.Cialo(g).names
for m in g.json['meshes']:
    if 'buty' in m['name']:
        for q in m['primitives']:
            a=q['attributes']; p=g.array(a['POSITION']); j=g.array(a['JOINTS_0']).astype(int); w=g.array(a['WEIGHTS_0'])
            L=np.array(['_L_' in n for n in names]); wl=(w*L[j]).sum(1); wrong=np.where(p[:,0]>0,wl,1-wl); k=wrong>1e-3
            print('punkty z waga drugiej nogi',k.sum(),'z',len(p)); print(np.column_stack([p[k],wrong[k]]).round(3)[:12]); print('min |x|',np.abs(p[:,0]).min())
