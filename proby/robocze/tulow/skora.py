# skora.py <katalog ujecia...>: piksele skory w pasie barkow (bez twarzy i dloni), na klatke
import sys,glob,numpy as np
from PIL import Image
for d in sys.argv[1:]:
    c=[]
    for f in sorted(glob.glob(d+'/*.jpg')):
        a=np.asarray(Image.open(f).convert('RGB')).astype(int); near='bark' in d
        y0,y1=(130,260) if near else (120,185)
        b=a[y0:y1]; m=(b[...,0]>170)&(b[...,0]-b[...,2]>60)&(b[...,0]-b[...,1]>30); c.append(int(m.sum()))
    print(d.split('/')[-4:],'klatek ze skora',sum(x>2 for x in c),'z',len(c),'najwiecej',max(c), c if max(c)<400 else '')
