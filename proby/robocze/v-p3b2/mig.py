import sys
from PIL import Image
import numpy as np
def m(p,n,t=40,box=None):
    a=[np.asarray(Image.open(f'{p}/{n}{i}{suf}.png').convert('L')).astype(int) for i in range(3)]
    if box: x0,y0,x1,y1=box; a=[q[y0:y1,x0:x1] for q in a]
    b=a[1]; hi=(b-np.maximum(a[0],a[2])>t)|(np.minimum(a[0],a[2])-b>t)
    chg=(np.abs(a[0]-b)>t)|(np.abs(a[2]-b)>t)
    g=np.abs(np.diff(b,axis=1))>t
    return f'mrugnięcia {100*hi.mean():.3f}%  zmiany {100*chg.mean():.3f}%  krawędzie {100*g.mean():.3f}%  mrug/kraw {hi.mean()/g.mean():.3f}'
for arg in sys.argv[1:]:
    p,n,suf,*b=arg.split(':'); box=tuple(map(int,b[0].split(','))) if b else None
    print(p,n,box,m(p,n,box=box))
