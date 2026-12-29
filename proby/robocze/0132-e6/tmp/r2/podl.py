import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb
import bodymeasure
for f in sys.argv[1:]:
    g=Glb(f); print(f[-30:])
    j=bodymeasure.Body(g).joints if hasattr(bodymeasure,'Body') else {}
    for k in ('J_Bip_R_Foot','J_Bip_R_ToeBase','J_Bip_R_Hand'): print(' ',k,np.round(j.get(k,[0]),4))
    for m in g.json['meshes']:
        for q in m['primitives']:
            p=g.array(q['attributes']['POSITION']); i=np.unique(g.array(q['indices'])); p=p[i]
            print('  ',m['name'],g.json['materials'][q['material']]['name'],'ymin',p[:,1].min().round(4), 'z',p[p[:,1]<.06][:,2].min().round(3) if (p[:,1]<.06).any() else '', p[p[:,1]<.06][:,2].max().round(3) if (p[:,1]<.06).any() else '')
