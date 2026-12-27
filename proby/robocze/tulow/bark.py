import json,struct,sys,numpy as np
M='/home/user/SpinalTap/.claude/worktrees/tulow/packages/app/public/models/'
CT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
for f in ['seki','mori','kurosawa']:
    b=open(M+f+'.vrm','rb').read(); jl=struct.unpack('<I',b[12:16])[0]; g=json.loads(b[20:20+jl]); bn=b[28+jl:]
    def acc(i):
        a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); n=N[a['type']]; dt=np.dtype(CT[a['componentType']])
        st=v.get('byteStride') or n*dt.itemsize
        r=np.lib.stride_tricks.as_strided(np.frombuffer(bn,dt,offset=o,count=1),(0,)) if 0 else np.stack([np.frombuffer(bn,dt,count=n,offset=o+k*st) for k in range(a['count'])])
        return r/np.iinfo(dt).max if a.get('normalized') else r
    print('==',f, g.get('extensionsUsed'))
    if 'meshopt' in str(g.get('extensionsUsed')) or 'draco' in str(g.get('extensionsUsed')): print('compressed')
    for mi,m in enumerate(g['meshes']):
        node=[n for n in g['nodes'] if n.get('mesh')==mi]
        for p in m['primitives']:
            mat=g['materials'][p['material']]['name']
            if not any(k in mat for k in ('SKIN','Tops','Onepi','Bottoms')): continue
            if 'FACE' in m['name'].upper() and 0: continue
            pos=acc(p['attributes']['POSITION']); idx=acc(p['indices']).reshape(-1,3); sk=g['skins'][node[0]['skin']]; ib=acc(sk['inverseBindMatrices']).reshape(-1,4,4)
            out=[mat,m['name'],len(idx)]
            for s in 'LR':
                j=[k for k,n in enumerate(sk['joints']) if g['nodes'][n]['name'].endswith(s+'_UpperArm')]
                if not j: continue
                w=np.linalg.inv(ib[j[0]].T)[:3,3]; c=pos[idx].mean(1); d=np.linalg.norm(c-w,axis=1); out.append((s,w.round(3).tolist(),[(r,int((d<r).sum())) for r in (.06,.08,.1,.13)]))
            print(out)
