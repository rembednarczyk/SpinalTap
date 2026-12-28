import sys,glob,os
from PIL import Image, ImageChops
import numpy as np
A,B=sys.argv[1:3]
for d in sorted(glob.glob(A+'/*/*/*')):
  r=os.path.relpath(d,A)
  ds=[]
  for f in sorted(os.listdir(d)):
    p=os.path.join(B,r,f)
    if not os.path.exists(p): continue
    x=np.asarray(Image.open(os.path.join(d,f)).convert('RGB')).astype(int);y=np.asarray(Image.open(p).convert('RGB')).astype(int)
    ds.append(int((abs(x-y).max(2)>24).sum()))
  print(r,len(ds),'px max',max(ds) if ds else None,'median',sorted(ds)[len(ds)//2] if ds else None)
