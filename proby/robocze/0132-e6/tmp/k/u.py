import sys
R='/home/user/SpinalTap/.claude/worktrees/mori-atlas/tools/blender/characters'
sys.path[:0]=[R,R+'/test']
import numpy as np, test_head as T, head, face
B=T.Built
B.setUpClass()
f=B.face; p=B.skin.p if hasattr(B,'skin') else None
up,lo=f.lips
for ua in ((1.85,-.29,.52,0,.05,1),(1.85,-.28,.52,0,.05,1),(1.85,-.28,.50,0,.05,1),(1.85,-.29,.50,0,.05,1)):
    q=f._vowel(*ua)
    d=np.linalg.norm(q[up]-p[up],axis=1); m=len(up)//2
    print(ua,d.max().round(3),d.argmax(),'szer',(np.ptp(q[up][:,0])/np.ptp(p[up][:,0])).round(3),'otw',(q[up[m],1]-q[lo[m],1]).round(3))
