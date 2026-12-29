import sys
R='/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/characters'
sys.path[:0]=[R,R+'/test']
import numpy as np, test_head as T, face, paint
from sculpt import Sculpt
f=face.Face(Sculpt(T.G),paint.Atlas(T.MORI)); p=f.p; up,lo=f.lips; m=len(up)//2
def r(name,ua):
    q=f._vowel(*ua); d=np.linalg.norm(q[up]-p[up],axis=1)
    sm=lambda q:q[up[[0,-1]],1].mean()-q[up[m],1]
    print(name,ua,d.max().round(3),d.argmax(),'szer',(np.ptp(q[up][:,0])/np.ptp(p[up][:,0])).round(3),'otw',(q[up[m],1]-q[lo[m],1]).round(3),'usm',(sm(q)-sm(p)).round(3))
for k,v in face.VOWELS.items(): r(k,v)
for w in (-.24,-.23,-.22,-.21):
  for c in (.22,.18,.15): r('o',(7.3,w,.22,0,c,1))
