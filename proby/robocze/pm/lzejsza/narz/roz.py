import sys,numpy as np
from PIL import Image
o=sys.argv[1]
for n in sys.argv[2].split(','):
    a=np.asarray(Image.open(f'{o}/{n}-przed.png').convert('RGB')).astype(int);b=np.asarray(Image.open(f'{o}/{n}-po.png').convert('RGB')).astype(int)
    d=np.abs(a-b).max(2); ys,xs=np.nonzero(d); print(n,a.shape,'inne',int((d>0).sum()),'ponad1',int((d>1).sum()),'najw',int(d.max()),list(zip(xs[:6].tolist(),ys[:6].tolist())))
