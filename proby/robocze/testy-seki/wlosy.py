import sys; sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/seki-testy-ci/tools/blender/characters']
import glb, numpy as np
S=sys.argv[1]; g,h=glb.Glb('packages/app/public/models/seki.vrm'),glb.Glb(S+'/seki-avx2.vrm')
def hair(g):
    q=next(m for m in g.json['meshes'] if m['name']=='Hair001.baked')['primitives'][0]
    return g.array(q['attributes']['POSITION']).astype(float), g.array(q['indices']).reshape(-1,3)
p,t=hair(g); _,u=hair(h)
a={tuple(x) for x in t.tolist()}; b={tuple(x) for x in u.tolist()}
print(len(t),len(u),'tylko gra',len(a-b),'tylko avx2',len(b-a))
for x in list(a-b)+list(b-a): print(x, p[list(x)].round(4).tolist())
i=[k for k,m in enumerate(g.json['meshes']) if m['name'] in('Body.baked','Buty.baked')]
q=[m for m in g.json['meshes'] if m['name']=='Buty.baked'][0]['primitives'][0]; r=[m for m in h.json['meshes'] if m['name']=='Buty.baked'][0]['primitives'][0]
n,o=g.array(q['attributes']['NORMAL']),h.array(r['attributes']['NORMAL']); d=np.flatnonzero((n!=o).any(1)); print(n[d].tolist(), o[d].tolist())
