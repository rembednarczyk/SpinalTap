import sys,os;H=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[H]
import lib,numpy as np
from vrmio import V,SRC
for n in('dzis','v1','v2','v3'):
    f=SRC if n=='dzis' else H+n+'.vrm';v=V(f);J,A=v.J,v.A;g={};used=set();pr=0;eye=None;skins=0
    for m in J['meshes']:
        for q in m['primitives']:
            pr+=1;nm=J['materials'][q['material']]['name'];used.add(q['material']);t=A[q['indices']].size//3
            k='włosy' if 'HAIR' in nm.upper() else 'ciało' if 'Body' in nm else 'ubranie' if 'CLOTH' in nm else 'głowa'
            g[k]=g.get(k,0)+t;g['razem']=g.get('razem',0)+t
    q=[q for m in J['meshes'] for q in m['primitives'] if 'targets' in q];mm=[m for m in J['meshes'] if 'targets' in m['primitives'][0]]
    sb=J['extensions']['VRM']['secondaryAnimation'];roots=[b for x in sb['boneGroups'] for b in x['bones']]
    # waga wlosow na stawach lancuchow (poza glowa)
    N=J['nodes'];des=set()
    def walk(i): des.add(i);[walk(c) for c in N[i].get('children',[])]
    hr=[b for b in roots if 'air' in N[b]['name']];[walk(b) for b in hr]
    fr=tot=0;fz=ft=0
    for node in N:
        if 'mesh' not in node or 'skin' not in node: continue
        jo=np.array(J['skins'][node['skin']]['joints']);isd=np.array([j in des for j in jo])
        for q in J['meshes'][node['mesh']]['primitives']:
            if 'HAIR' not in J['materials'][q['material']]['name'].upper(): continue
            u=np.unique(A[q['indices']]);a=q['attributes'];P=A[a['POSITION']][u];w=A[a['WEIGHTS_0']][u].astype(float);w/=w.sum(1,keepdims=True);jj=A[a['JOINTS_0']][u].astype(int);s=(w*isd[jj]).sum(1)
            tot+=len(u);fr+=(s>.5).sum();k=(P[:,2]<-.05)&(P[:,1]<1.50)&(np.abs(P[:,0])<.08);ft+=k.sum();fz+=(s[k]>.5).sum()
    print(n,os.path.getsize(f),g,'materialy',len(used),'prymitywy',pr,'ksztalty',len(mm[0]['primitives'][0]['targets']),'lancuchy',len(hr),'wlosy na stawach %.0f%% grzywka %.0f%%'%(100*fr/max(tot,1),100*fz/max(ft,1)),'kosci wlosow',len(des))
