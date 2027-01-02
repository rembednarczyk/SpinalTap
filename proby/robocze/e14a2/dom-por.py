import sys,os
sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/rysunek/tools/blender/characters')
import glb,numpy as np
A,B=glb.Glb('/root/wzor-seki/e14a2/main.vrm'),glb.Glb(sys.argv[1])
def m(g): return {x['name']:x for x in g.json['meshes']}
a,b=m(A),m(B)
print(A.json.get('materials') and [x['name'] for x in A.json['materials']]); print([x['name'] for x in B.json['materials']])
for k in b:
    if k not in a: print('new',k); continue
    for i,(q,r) in enumerate(zip(a[k]['primitives'],b[k]['primitives'])):
        d=[]
        for z in q['attributes']:
            u,v=A.array(q['attributes'][z]),B.array(r['attributes'][z])
            d.append((z, 'eq' if u.shape==v.shape and (u==v).all() else (u.shape,v.shape, float(np.abs(u.astype(float)-v).max()) if u.shape==v.shape else None)))
        u,v=A.array(q['indices']),B.array(r['indices'])
        print(k,i,A.json['materials'][q['material']]['name'],'idx',u.shape==v.shape and bool((u==v).all()),[x for x in d if x[1]!='eq'])
for i,x in enumerate(A.json['materials']):
    print(x['name'], A.image(i)==B.image(i) if i<len(B.json['materials']) else None)
