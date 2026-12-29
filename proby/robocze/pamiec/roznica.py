import sys,glob,os
import numpy as np
from PIL import Image
d=sys.argv[1]
for f in sorted(glob.glob(d+'/po/*.png')):
    n=os.path.basename(f); g=d+'/przed/'+n
    a=np.asarray(Image.open(f).convert('RGB')).astype(int);b=np.asarray(Image.open(g).convert('RGB')).astype(int)
    k=np.abs(a-b).max(2); ys,xs=np.nonzero(k>0)
    print(f"{n:22} różne {(k>0).sum():7} ({(k>0).mean()*100:.2f}%) >16: {(k>16).sum():6} max {k.max()} pole x {xs.min() if len(xs) else '-'}..{xs.max() if len(xs) else '-'} y {ys.min() if len(ys) else '-'}..{ys.max() if len(ys) else '-'}")
