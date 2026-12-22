from krawiec import *
import vrmio
for n in ('/home/user/SpinalTap/packages/app/public/models/seki','ok','../../../seki/blisko-dzis/seki-glowa_po'):
    J=vrmio.V(n+'.vrm').J;par={}
    for i,x in enumerate(J['nodes']):
        for c in x.get('children',[]): par[c]=i
    for i,x in enumerate(J['nodes']):
        if 'skin' not in x: continue
        s=J['skins'][x['skin']]['joints'];bones=[]
        def add(j):
            if j in bones: return
            p=par.get(j)
            if p in s: add(p)
            bones.append(j)
        for j in s: add(j)
        bad=[(J['nodes'][s[k]]['name'],J['nodes'][bones[k]]['name']) for k in range(len(s)) if s[k]!=bones[k]]
        m=J['meshes'][x['mesh']];nv=[J['accessors'][q['attributes']['POSITION']]['count'] for q in m['primitives']]
        print(n[-14:],x.get('name'),len(s),'przestawione',len(bad),bad[:6],nv[:6],x['skin'])
