import sys,numpy as np;sys.argv=['x']
exec(open('zloz.py').read().split('def ')[0]) if 0 else None
import re
from krawiec import *
import vrmio
for n in sys.argv[1:] or ['ok','../../../seki/po/v1','../../../seki/blisko-dzis/seki-glowa_po']:
    v=vrmio.V(n+'.vrm');J=v.J
    for mi,m in enumerate(J['meshes']):
        for q in m['primitives']:
            mat=J['materials'][q['material']]['name']
            a=q['attributes'];P=v.A[a['POSITION']];T=v.A[q['indices']].reshape(-1,3);c=P[T].mean(1);k=(c[:,1]>1.34)&(c[:,1]<1.45)&(np.abs(c[:,0])<.07)&(c[:,2]>-.01)
            if 'Hair_00' in mat or not k.any(): continue
            node=[x for x in J['nodes'] if x.get('mesh')==mi][0];jn=J['skins'][node['skin']]['joints'];Jv=v.A[a['JOINTS_0']];W=v.A[a['WEIGHTS_0']];vv=np.unique(T[k]);d=np.take_along_axis(Jv[vv],W[vv].argmax(1)[:,None],1)[:,0]
            nm=[J['nodes'][jn[i]]['name'] for i in d];u,ct=np.unique(nm,return_counts=True);print(n[-14:],m['name'],mat,k.sum(),dict(zip(u,ct)),[(x,P[vv][np.array(nm)==x][:,1].min().round(3),P[vv][np.array(nm)==x][:,1].max().round(3)) for x in u])
