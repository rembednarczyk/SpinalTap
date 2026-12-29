import numpy as np
from PIL import Image
for u in ('02','14','00'):
  for c in ('oryginal','dzis','nowe'):
    r=[];b=[]
    import os
    n=len([f for f in os.listdir(f'{u}-{c}') if f.endswith('.jpg')]) if os.path.isdir(f'{u}-{c}') else 0
    if not n: continue
    for i in range(min(n,60)):
      a=np.asarray(Image.open(f'{u}-{c}/{i:04d}.jpg').convert('RGB')).astype(int)
      bg=a[:,3:4,:]; d=np.abs(a-bg).sum(2)>70
      d[:, :20]=0
      rows=np.where(d.sum(1)>8)[0]
      r.append(int(rows[0]) if len(rows) else -1)
    print(u,c,r)
