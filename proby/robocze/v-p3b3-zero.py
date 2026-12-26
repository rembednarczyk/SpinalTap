from PIL import Image
import numpy as np, itertools, sys
sys.path
L=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(int)
for n in ['mega-22','prog-22']:
  ds=['zero0-a','zero0-a2','zero0-b','zero0-b2','zero0-c','zero0-c2','zero0-d']
  im={d:L(f'{d}/{n}.png') for d in ds}
  for p,q in itertools.combinations(ds,2):
    d=abs(im[p]-im[q]).max(2); ys,xs=np.nonzero(d); print(n,p,q,(d>0).sum(),d.max(),(xs.min(),xs.max(),ys.min(),ys.max()) if len(xs) else '')
