import sys,numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    orange=(r>90)&(r>1.35*g)&(g>1.1*b)&(r-b>45)
    dark=(a.max(2)<75)&(a.max(2)-a.min(2)<22)
    near=uniform_filter(dark.astype(float),17)
    s=orange&(near>.45)
    H=a.shape[0]//2; W=a.shape[1]//13 if a.shape[1]>9000 else a.shape[1]
    cells=[[int(s[y*H:(y+1)*H,x*W:(x+1)*W].sum()) for x in range(a.shape[1]//W)] for y in (0,1)]
    print(f,int(s.sum()),cells)
