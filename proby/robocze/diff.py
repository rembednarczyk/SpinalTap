from PIL import Image,ImageChops
import numpy as np,glob
for s in ("obrot","cien","rozmowa","noc","tlum","strzal"):
  for w in ("dzis","nowe"):
    F=sorted(glob.glob(f"film3/{s}-{w}-*.jpg")); p=None; d=[]
    for f in F:
        a=np.asarray(Image.open(f).convert("RGB")).astype(float); H,W=a.shape[:2]; a=a[H//6:,W*3//10:W*7//10]
        if p is not None: d.append(np.abs(a-p).mean())
        p=a
    d=np.array(d); loc=[(i+1,round(x,1)) for i,x in enumerate(d) if x>1.6*np.median(d[max(0,i-5):i+6])]
    print(s,w,len(F),W,H,round(np.median(d),2),"max",round(d.max(),2),d.argmax()+1,loc[:12])
