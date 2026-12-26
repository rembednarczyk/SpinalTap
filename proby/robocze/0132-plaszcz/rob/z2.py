import sys
G='/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np
from PIL import Image
import garmentcheck as gc
r=[]
for f in sys.argv[2:]:
    b=gc.Ubrany(f); hp=-b.binds[b.names.index('J_Bip_C_Hips')][3,:3]
    r.append(np.concatenate([gc.view(b,None,t,hp+[0,y,0],h,(500,500)) for t,y,h in ((180,0,.12),(180,-.25,.08),(150,-.1,.2))],1))
Image.fromarray(np.concatenate(r)).save(sys.argv[1])
