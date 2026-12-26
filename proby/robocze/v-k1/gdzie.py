import sys,numpy as np
from PIL import Image
a,b=[np.asarray(Image.open(f).convert('RGB')).astype(int) for f in sys.argv[1:3]]
e=np.abs(a-b).max(-1); ys,xs=np.nonzero(e)
for y,x in list(zip(ys,xs))[:60]: print((x,y),a[y,x],b[y,x])
