import sys, io, contextlib, unittest, traceback
import numpy as np
R='/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters/test'
sys.path.insert(0,R)
import test_wardrobe as T
real=T.Worn.within
def within(self,v,lo,hi,what=''):
    m=min(v-lo,hi-v)/(hi-lo)
    print(f'{m:6.3f} {self._testMethodName:45s} {what!s:14} {v:.5f} in {lo:.5f}..{hi:.5f}', '<<<' if m<.12 else '')
    return real(self,v,lo,hi,what)
T.Worn.within=within
orig=T.Shirt.test_ends
def ends(self):
    y=self.cloth.p[:,1]; r=T.sewing.welded(self.cloth.p)
    low=y[y<.8945]; print('hem points',np.round(np.sort(low)*1000,2).tolist())
    g=T.glb.Glb(T.FILE)
    q=next(m for m in g.json['meshes'] if m['name']=='Bluzka.baked')['primitives']
    for a in q:
        p=g.array(a['attributes']['POSITION']); print('file hem',np.round(np.sort(p[p[:,1]<.8945,1])*1000,2).tolist(), np.abs(p[:,0]).max())
    orig(self)
T.Shirt.test_ends=ends
unittest.main(module=T,argv=['x'])
