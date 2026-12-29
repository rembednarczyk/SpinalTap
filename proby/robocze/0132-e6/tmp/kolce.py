import sys,numpy as np
sys.path.insert(0,'tools/blender/characters')
from glb import Glb
for f in ('0132-e4/mori-po.vrm','0132-e6/mori-e6.vrm'):
    g=Glb('/tmp/claude-0/s/999399459739/scratchpad/'+f)
    for m in g.json['meshes']:
        for q in m['primitives']:
            a=q['attributes']; W=[g.array(a[k]).astype(float) for k in('WEIGHTS_0','WEIGHTS_1') if k in a]; ct=g.json['accessors'][a['WEIGHTS_0']]['componentType']
            J=[g.array(a[k]) for k in('JOINTS_0','JOINTS_1') if k in a]
            s=sum(w.sum(1) for w in W); print(f[:7],m['name'],g.json['materials'][q['material']]['name'],len(s),'suma',s.min(),s.max(),'typ',ct,'infl',len(W)*4,'maxJ',max(j.max() for j in J), 'użyte8',int((W[1].sum(1)>0).sum()) if len(W)>1 else 0)
