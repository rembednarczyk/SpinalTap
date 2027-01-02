import sys
from PIL import Image, ImageChops
import numpy as np
ref=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int)
for f in sys.argv[2:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(int)
    if a.shape!=ref.shape: print(f,a.shape); continue
    d=abs(a-ref).max(2); print(f.split('/')[-1],'rozne',(d>0).sum(),'>10',(d>10).sum(),'>51',(d>51).sum(), 'max',d.max())
