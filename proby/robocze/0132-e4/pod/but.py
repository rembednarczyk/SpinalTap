import sys; sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import numpy as np
import bodymeasure as bm
from glb import Glb
b=bm.Cialo(Glb('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-przed.vrm')); g=b.glb
for k,v in b.joints.items():
    if '_R_' in k and any(s in k for s in ('Leg','Foot','Toe')): print(k,v.round(4))
def sect(p,t,ax,v):
    out=[]
    for i,j in ((0,1),(1,2),(2,0)):
        a,c=t[:,i],t[:,j]; m=(p[a,ax]>v)!=(p[c,ax]>v); a,c=a[m],c[m]; k=((v-p[a,ax])/(p[c,ax]-p[a,ax]))[:,None]; out.append(p[a]*(1-k)+p[c]*k)
    return np.concatenate(out)
for m in g.json['meshes']:
    for q in m['primitives']:
        n=g.json['materials'][q['material']]['name']
        if any(s in n for s in ('Shoes','Bottoms','Body_00')):
            p=g.array(q['attributes']['POSITION']).astype(float); t=g.array(q['indices']).reshape(-1,3).astype(int); t=t[(p[t][:,:,0]>0).all(1)&(p[t][:,:,1]<.3).all(1)]
            print(n,len(t))
            for y in (.005,.02,.04,.06,.08,.1,.12,.15,.2):
                s=sect(p,t,1,y)
                if len(s): print('  y',y,'x',s[:,0].min().round(3),s[:,0].max().round(3),'z',s[:,2].min().round(3),s[:,2].max().round(3))
            if 'Bottoms' not in n:
                for z in np.arange(-.175,.1,.03):
                    s=sect(p,t,2,z)
                    if len(s): print('  z',round(z,3),'x',s[:,0].min().round(3),s[:,0].max().round(3),'y',s[:,1].min().round(3),s[:,1].max().round(3))
