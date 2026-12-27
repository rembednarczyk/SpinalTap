"""stopy.py plik.vrm pozy.json: najnizszy punkt buta kazdej stopy (cm) w kazdej klatce, z miejscem na bucie."""
import sys, json
sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/mori-cialo/tools/blender/characters']
import numpy as np
from glb import Glb
f,poses=sys.argv[1:3]
g=Glb(f); sk=g.json['skins'][1] if len(g.json['skins'])>1 else g.json['skins'][0]
P=[];J=[];W=[]
import bodymeasure as bm
sk=g.json['skins'][bm.BODY]
names=[g.json['nodes'][j]['name'] for j in sk['joints']]
binds=g.array(sk['inverseBindMatrices']).reshape(-1,4,4).astype(float)
for m in g.json['meshes']:
    for q in m['primitives']:
        if 'Shoes' in g.json['materials'][q['material']]['name']:
            u=np.unique(g.array(q['indices']).astype(int)); a=q['attributes']
            P.append(g.array(a['POSITION'])[u].astype(float));J.append(g.array(a['JOINTS_0'])[u].astype(int));W.append(g.array(a['WEIGHTS_0'])[u].astype(float))
P,J,W=map(np.concatenate,(P,J,W))
H=np.column_stack([P,np.ones(len(P))])
ank=bm.Cialo(g).joints['J_Bip_R_Foot']; print('kostka',ank.round(3),'min y',P[:,1].min().round(4),'z',P[:,2].min().round(3),P[:,2].max().round(3))
d=json.load(open(poses))[f]
for c,frames in d.items():
    rows=[]
    for b in frames:
        M=np.stack([B@np.array(b[n]).reshape(4,4) if n in b else np.zeros((4,4)) for n,B in zip(names,binds)])
        q=np.einsum('ij,ijk->ik',W,np.einsum('ik,ijkl->ijl',H,M[J]))
        r=[]
        for s in (1,-1):
            o=np.flatnonzero(P[:,0]*s>0); i=o[q[o,1].argmin()]
            r+= [q[i,1]*100,(P[i,2]-ank[2])*100]
        rows.append(r)
    r=np.array(rows); low=np.minimum(r[:,0],r[:,2])
    print(f'{c:14s} nizsza stopa: min {low.min():6.2f} med {np.median(low):6.2f} max {low.max():6.2f}  | R {r[:,0].min():6.2f}..{r[:,0].max():6.2f} L {r[:,2].min():6.2f}..{r[:,2].max():6.2f} koniec R {r[-1,0]:.2f} (z {r[-1,1]:.0f}) L {r[-1,2]:.2f} (z {r[-1,3]:.0f})')
    if len(sys.argv)>3 and c in sys.argv[3:]: print(r.round(1)[::4])
