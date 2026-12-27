import sys,glob,numpy as np
from PIL import Image
# skora w pasie barkow (y 118..165 przy 560) dla szerokich ujec: bez glowy; dlon odcieta wysokoscia
for d in sys.argv[1:]:
    c=[]
    for f in sorted(glob.glob(d+'/*.jpg')):
        a=np.asarray(Image.open(f).convert('RGB')).astype(int); b=a[118:158]; m=(b[...,0]>150)&(b[...,0]-b[...,2]>50); c.append(int(m.sum()))
    print('/'.join(d.split('/')[-4:]),'klatek',sum(x>1 for x in c),'/',len(c),'max',max(c))
