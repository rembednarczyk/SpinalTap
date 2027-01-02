import sys; sys.path[:0]=['/home/user/SpinalTap/.claude/worktrees/e14a/tools/blender/characters']
import glb,numpy as np
for path in sys.argv[1:]:
    g=glb.Glb(path);print('==',path[-40:])
    for mi,m in enumerate(g.json['meshes']):
        for q in m['primitives']:
            t=g.array(q['indices']).ravel();P=g.array(q['attributes']['POSITION']);u=np.unique(t)
            print(mi,m['name'],g.json['materials'][q['material']]['name'],'tri',len(t)//3,'acc',q['attributes']['POSITION'],'verts',len(P),'used',len(u),P[u].min(0).round(3),P[u].max(0).round(3), 'all', P.min(0).round(3),P.max(0).round(3))
