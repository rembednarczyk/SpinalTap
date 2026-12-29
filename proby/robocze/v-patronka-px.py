import numpy as np,os
from PIL import Image
o=lambda d,k:np.asarray(Image.open(f'{d}/{k}-22.png').convert('RGB')).astype(int)
for w in('full','brak'):
  for k in('m10','wsch25','zdobienia'):
    if not os.path.exists(f'{w}-po/{k}-22.png'): continue
    a,b,c=o(w+'-a',k),o(w+'-b',k),o(w+'-po',k)
    n=np.abs(a-b).max(-1)>0; d=np.abs(a-c).max(-1)>0
    s=lambda m:(f'{m.mean()*100:.3f}%',[int(v) for v in(np.nonzero(m)[1].min(),np.nonzero(m)[1].max(),np.nonzero(m)[0].min(),np.nonzero(m)[0].max())] if m.any() else '')
    print(w,k,'szum',s(n),'zmiana',s(d))
