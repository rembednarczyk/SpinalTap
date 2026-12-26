import os,sys
sys.argv=[sys.argv[0],*sys.argv[1:]]
G='/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np
from PIL import Image
import garmentcheck as gc
rows=[]
for f in sys.argv[2:]:
    b=gc.Ubrany(f); at=lambda n:-b.binds[b.names.index('J_Bip_'+n)][3,:3]
    c=at('C_UpperChest'); hp=at('C_Hips')
    rows.append(np.concatenate([gc.view(b,None,t,m,h,(420,420),tilt=ti) for t,m,h,ti in ((0,c+[0,.02,0],.22,0),(40,c+[0,.05,0],.2,10),(180,c+[0,.08,0],.2,15),(180,hp+[0,-.2,0],.3,0),(60,at('L_UpperArm')+[-.1,0,0],.25,10))],1))
Image.fromarray(np.concatenate(rows)).save(sys.argv[1])
