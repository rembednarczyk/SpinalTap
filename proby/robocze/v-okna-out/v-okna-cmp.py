import sys,glob,os
import numpy as np
from PIL import Image
for d in sys.argv[1:]:
  for p in sorted(glob.glob(d+'/*-przed.png')):
    b=p[:-10]
    L=lambda s:np.asarray(Image.open(b+s).convert('RGB')).astype(int)
    a1,a2,o,a3=L('-po1.png'),L('-po2.png'),L('-przed.png'),L('-po3.png')
    f=lambda x,y:(int((np.abs(x-y).max(2)>0).sum()),int(np.abs(x-y).max()))
    print(os.path.basename(d),os.path.basename(b),'po1/po2',f(a1,a2),'po2/przed',f(a2,o),'przed/po3',f(o,a3),'po2/po3',f(a2,a3),'px',a1.shape[0]*a1.shape[1])
