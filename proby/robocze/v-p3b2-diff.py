import sys
from PIL import Image
import numpy as np
def L(p): return np.asarray(Image.open(p).convert('RGB')).astype(int)
def d(a,b):
    x=np.abs(L(a)-L(b)).max(2); n=(x>0).sum(); ys,xs=np.nonzero(x)
    return f"{n} px ({100*n/x.size:.3f}%), >16: {(x>16).sum()}, max {x.max()}, bbox {(xs.min(),ys.min(),xs.max(),ys.max()) if n else None}"
for a,b in zip(sys.argv[1::2],sys.argv[2::2]): print(a,b,d(a,b))
