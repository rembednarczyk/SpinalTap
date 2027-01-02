from rend import *
import glb
R='/home/user/SpinalTap/.claude/worktrees/e14a/'
def raw(path,mesh,key):
    g=glb.Glb(path);o=[]
    for q in g.json['meshes'][mesh]['primitives']:
        if key in g.json['materials'][q['material']]['name']:
            p=g.array(q['attributes']['POSITION']).astype(float);t=g.array(q['indices']).reshape(-1,3).astype(int)
            u,t=np.unique(t,return_inverse=True);o.append((p[u],t.reshape(-1,3)))
    return o
