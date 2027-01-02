
import sys,os
sys.path.insert(0,"tools/blender/characters/test")
import test_wardrobe as t, numpy as np
if len(sys.argv)>1: t.FILE=sys.argv[1]
import test_closer as c
from wholebody import slice_at
f=c.game(); top,low,body=f.parts["gora"],f.parts["dol"],(f.plain[0],f.plain[3])
turned=lambda p,s: np.stack([p[:,1],s*p[:,0],p[:,2]],1)
for x in (.16,.24,.30,.40):
  print("ramie",x,[round(1000*(slice_at(turned(top.p,s),top.t,x)[:,0].max()-slice_at(turned(body[0],s),body[1],x)[:,0].max()),1) for s in (-1,1)])
for y in (.85,.90,1.0):
  q=low if y<.95 else top
  r=[]
  for s in (-1,1):
    far=[]
    for p,t_ in ((q.p,q.t),body):
      k=slice_at(p,t_,y); k=k[np.abs(k[:,0])<.19]; far.append((s*k[:,0]).max())
    r.append(round(1000*(far[0]-far[1]),1))
  print("bok",y,r)
