import sys,numpy as np
from PIL import Image
O='/tmp/claude-0/s/999399459739/scratchpad/0142-c0/'
for n in ('seki-22','seki-13','ulica-22','ulica-13'):
    for a,b in (('przed','przed2'),('przed','po'),('przed2','po')):
        try: x,y=[np.asarray(Image.open(f'{O}st-{d}/{n}.png').convert('RGB')).astype(int) for d in (a,b)]
        except Exception as e: print(n,a,b,'brak'); continue
        h=np.abs(x-y).max(2)>0; bl=h.reshape(9,80,16,80).sum((1,3)); print(n,a,b,int(h.sum()),'pola (x,y)px:',[(int(c)*80,int(r)*80,int(bl[r,c])) for r,c in zip(*np.nonzero(bl))])
