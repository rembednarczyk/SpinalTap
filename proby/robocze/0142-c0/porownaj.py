import sys,os,numpy as np
from PIL import Image
a,b=sys.argv[1:3]
for f in sorted(os.listdir(a)):
    if not f.endswith('.png') or not os.path.exists(f'{b}/{f}'): continue
    x,y=[np.asarray(Image.open(f'{d}/{f}').convert('RGB')).astype(int) for d in (a,b)]
    d=np.abs(x-y).max(2); print(f, x.shape[:2], 'rozne', int((d>0).sum()), 'najwieksza', int(d.max()), 'srednia jasnosc', round(x.mean(),1))
