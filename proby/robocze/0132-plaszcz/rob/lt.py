"""lt.py OUT half tilt turns name:clip:frames ..."""
import json,sys
G='/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np
from PIL import Image
import garmentcheck as gc
O='/tmp/claude-0/s/999399459739/scratchpad/0132-plaszcz/rob/'; r=[]
for s in sys.argv[5:]:
    f,c,k=s.split(':'); b=gc.Ubrany(O+f+'.vrm'); P=next(iter(json.load(open(O+f+'.poz.json')).values()))[c]
    row=[]
    for i in map(int,k.split(',')):
        h=np.array(P[i]['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,b.posed(P[i])[1]]
        row+=[gc.view(b,P[i],int(t),h+[0,-.15,0],float(sys.argv[2]),(330,400),tilt=float(sys.argv[3])) for t in sys.argv[4].split(',')]
    r.append(np.concatenate(row,1))
w=max(x.shape[1] for x in r); Image.fromarray(np.concatenate([np.pad(x,((0,0),(0,w-x.shape[1]),(0,0))) for x in r])).save(sys.argv[1])
