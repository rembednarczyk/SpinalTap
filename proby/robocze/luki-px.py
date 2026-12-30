import sys,glob,itertools
import numpy as np
from PIL import Image
def load(p): return np.array(Image.open(p).convert('RGB')).astype(float)
def bad(a,b):
    d=a-b; r,g,bl=d[...,0],d[...,1],d[...,2]
    y=.29889531*r+.58662247*g+.11448223*bl; i=.59597799*r-.27417610*g-.32180189*bl; q=.21147017*r-.52261711*g+.31114694*bl
    return .5053*y*y+.299*i*i+.1957*q*q > 35215*.2*.2
S=sys.argv[1]
for pre in sys.argv[2:]:
    im=[load(p) for p in sorted(glob.glob(f'{S}/{pre}-[0-9].png'))]
    al=[bad(a,b) for a,b in itertools.combinations(im,2)]
    print(pre,len(im),'para max %.4f średnio %.4f'%(max(m.mean() for m in al),np.mean([m.mean() for m in al])))
    u=np.any(al,axis=0); print('kiedykolwiek %.4f'%u.mean())
    for y in range(0,720,60): print(' '.join('%4d'%u[y:y+60,x:x+80].sum() for x in range(0,1280,80)))
