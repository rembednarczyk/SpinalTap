import sys,io
sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters','/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters/seki']
import glb,numpy as np
from PIL import Image
from model import Part
import over
from scipy.ndimage import distance_transform_edt
A,B=glb.Glb('/root/wzor-seki/e14a2/main.vrm'),glb.Glb(sys.argv[1])
for i in (0,4):
    a,b=(np.asarray(Image.open(io.BytesIO(g.image(i))).convert('RGBA')).astype(int) for g in (A,B))
    used=np.zeros(a.shape[:2],bool)
    for m in A.json['meshes'][:3]+[x for x in A.json['meshes'] if x['name'] in('Bluzka.baked','Spodnie.baked','Buty.baked','Kurtka.baked')]:
        for q in m['primitives']:
            if q['material']!=i: continue
            r=[A.array(q['attributes'][k]) for k in('POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0')]
            c=over.Canvas(Part(*r,A.array(q['indices']).reshape(-1,3).astype(int),Image.new('RGBA',a.shape[1::-1]),'x')); used|=c.on
    d=np.abs(a-b).max(2); far=distance_transform_edt(~used)
    print(i,a.shape,b.shape,'rozne',(d>0).sum(),'uzyte',used.sum(),'rozne w uzytych',(d[used]>0).sum(),'max',d[used].max(),'najblizsza roznica px',far[d>0].min() if (d>0).any() else None)
