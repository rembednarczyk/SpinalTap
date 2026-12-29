import sys,glob
import numpy as np
from PIL import Image
K=sys.argv[1]
for i in range(11):
    for c in ('oryginal','dzis','nowe'):
        fs=sorted(glob.glob(f'{K}/{i:02d}-{c}/*.jpg'))
        a=[np.asarray(Image.open(f).convert('L').resize((212,360)),float) for f in fs]
        d=np.array([ (abs(a[k+1]-a[k])>25).sum() for k in range(len(a)-1)])
        r=[(k,int(d[k]),round(d[k]/(np.median(np.r_[d[max(0,k-3):k],d[k+1:k+4]])+50),1)) for k in range(len(d))]
        r.sort(key=lambda x:-x[2]); print(i,c,len(fs),'med',int(np.median(d)),r[:4])
