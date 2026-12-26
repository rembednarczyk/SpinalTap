"""look.py OUT.png half turns(,) file[:poses.json:clip:frames] ..."""
import json, os, sys
G='/home/user/SpinalTap/.claude/worktrees/plaszcz/tools/blender/garments'
sys.path[:0]=[G,G+'/../characters']
import numpy as np
from PIL import Image, ImageDraw
import garmentcheck as gc
out,half,turns=sys.argv[1],float(sys.argv[2]),[int(x) for x in sys.argv[3].split(',')]
S=(300,int(300*1.35)) ; rows=[]
for spec in sys.argv[4:]:
    a=spec.split(':'); b=gc.Ubrany(a[0]); frames=[None]
    if len(a)>1:
        P=next(iter(json.load(open(a[1])).values()))[a[2]]; frames=[P[int(f)] for f in a[3].split(',')]
    row=[]
    for f in frames:
        h=np.array([0,.95,0]) if f is None else np.array(f['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,b.posed(f)[1]]
        for t in turns: row.append(gc.view(b,f,t,h+[0,(-.12 if half<.8 else 0),0],half,S))
    rows.append(np.concatenate(row,1))
w=max(r.shape[1] for r in rows)
Image.fromarray(np.concatenate([np.pad(r,((0,0),(0,w-r.shape[1]),(0,0))) for r in rows])).save(out)
