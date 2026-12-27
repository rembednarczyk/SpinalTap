import sys; sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import numpy as np
from glb import Glb
import neckseam, finish, bodymeasure as bm
g=Glb('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm'); b=bm.Cialo(g); f=finish.face_of(g)
P=g.array(f['attributes']['POSITION']); N=g.array(f['attributes']['NORMAL']); W=neckseam.row_weights(g,f['attributes'],len(b.names))
q=b.points.astype('f4'); n=g.array(b.at['NORMAL']); w=neckseam.row_weights(g,b.at,len(b.names))
same=[(i,j) for i in range(len(P)) for j in np.flatnonzero((q==P[i]).all(1))]; print('wspolne punkty szwu',len(same),'normalne',max(np.abs(N[i]-n[j]).max() for i,j in same),'wagi',max(np.abs(W[i]-w[j]).max() for i,j in same))
hb=[k for k,x in enumerate(b.names) if any(y in x for y in ('Hand','Index','Middle','Ring','Little','Thumb'))]
print('dlonie trojkaty',int((w[:,hb].sum(1)[b.t].mean(1)>.5).sum()),'skora',len(b.t))
for m in g.json['meshes']:
    for r in m['primitives']:
        ww=g.array(r['attributes']['WEIGHTS_0']).astype(float); 
        if 'WEIGHTS_1' in r['attributes']: print(m['name'],'8 wag:',int((g.array(r['attributes']['WEIGHTS_1']).sum(1)>0).sum()))
        else: assert abs(ww.sum(1)-1).max()<1e-4
