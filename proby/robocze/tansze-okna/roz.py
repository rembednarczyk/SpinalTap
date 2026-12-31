import sys,glob,os
from PIL import Image
import numpy as np
d=sys.argv[1]
for f in sorted(glob.glob(d+"/po/*.png")):
    n=os.path.basename(f)
    try: a,b=[np.asarray(Image.open(p).convert("RGB")).astype(int) for p in (f,d+"/przed/"+n)]
    except Exception as e: print(n,e); continue
    g=np.abs(a-b).max(2); m=g>0
    ys,xs=np.nonzero(m)
    print(f"{n[:-4]:20} {m.sum():7} ({100*m.mean():.2f}%) >8:{(g>8).sum():6} max {g.max()}  x {np.percentile(xs,[2,50,98]).astype(int) if len(xs) else ''} y {np.percentile(ys,[2,50,98]).astype(int) if len(ys) else ''}")
