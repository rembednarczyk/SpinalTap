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
import os
if os.environ.get('VRM'): T.FILE=os.environ['VRM']
if os.environ.get('FINE'):
    g0=T.game
    def g1():
        f=g0(); p,j,w,t=f.plain
        r=np.random.default_rng(int(os.environ['FINE'])); e,_=T.wholebody.edges_of(t)
        pick=e[r.random(len(e))<.03]
        net=T.wholebody.split(p,j,w,t,np.zeros((len(t),3,2)),np.zeros((len(p),1)),{tuple(v):float(r.uniform(.2,.8)) for v in pick.tolist()})
        f.plain=net[:4]; print('siatka',len(t),len(net[3])); return f
    T.game=g1
ow=T.Trousers.test_waist_keeps_its_distance
def waist(self):
    d=np.stack([np.sin(self.turns),np.cos(self.turns)],1)
    for y in (.945,.955):
        h=[(T.section(p,t,y)@d.T).max(0) for p,t in ((self.cloth.p,self.cloth.t),self.skin)]
        print('waist hull',y,np.round((h[0]-h[1])*1000,2).tolist(),np.median(h[0]-h[1]))
    ow(self)
T.Trousers.test_waist_keeps_its_distance=waist
unittest.main(module=T,argv=['x'])
