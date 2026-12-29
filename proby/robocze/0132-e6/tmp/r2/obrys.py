import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
from glb import Glb
from scipy.spatial import ConvexHull
for f in ('/tmp/claude-0/s/999399459739/scratchpad/0132-e4/mori-po.vrm','/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/mori-e6-r1.vrm','/tmp/claude-0/s/999399459739/scratchpad/0132-e6/mori-e6.vrm'):
    g=Glb(f); q=next(m for m in g.json['meshes'] if 'buty' in m['name'])['primitives']
    p=np.concatenate([g.array(x['attributes']['POSITION']) for x in q]).astype(float)
    a=p[p[:,0]>0]; h=a[ConvexHull(a[:,[0,2]]).vertices][:,[0,2]]
    # scal punkty bliższe niż 2 mm
    k=[h[0]]
    for v in h[1:]:
        if np.linalg.norm(v-k[-1])>.002: k.append(v)
    h=np.array(k); e=np.roll(h,-1,0)-h; w=np.arctan2(e[:,1],e[:,0]); d=np.degrees(np.abs((w-np.roll(w,1)+np.pi)%(2*np.pi)-np.pi))
    z=h[:,1]; lo,hi=z.min(),z.max()
    print(f[-14:],'dl %.1f'%((hi-lo)*1000),'nosek %.1f'%d[z<lo+.05].max(),'pieta %.1f'%d[z>hi-.05].max(),'spod %.1f mm'%(a[:,1].min()*1000))
