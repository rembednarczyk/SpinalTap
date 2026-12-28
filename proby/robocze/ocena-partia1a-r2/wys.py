import numpy as np,glob
from PIL import Image
for x in ['ser-m-dzis','ser-m-latka','miara-m-dzis','odz-k-dzis']:
  for r in ['chod-nisko','bieg-nisko']:
    o=[]
    for f in sorted(glob.glob(f'kl/{x}/{r}/*.jpg')):
      a=np.asarray(Image.open(f).convert('L')).astype(int)[:238]
      sky=np.median(a,1)[:,None]; m=(sky-a>60)
      rows=np.where(m.sum(1)>=3)[0]; lo=rows.max()
      c=np.where(m[lo])[0]; o.append((round((239.5-lo-1)*3.19+20) if lo<236 else 20))
    print(x,r,'najnizszy punkt nad podloga mm (20 = 20 lub mniej):',o)
