import sys,numpy as np
from PIL import Image
a,b=[np.asarray(Image.open(p).convert('RGB')).astype(int) for p in sys.argv[1:3]]
for t in sys.argv[3:]:
    n,b_=t.split('@');x,y,X,Y=map(int,b_.split(','));d=np.abs(a-b)[y:Y,x:X].max(2)
    print(n,'zm',round(100*(d>0).mean(),1),'>6',round(100*(d>6).mean(),1),'>15',round(100*(d>15).mean(),1),'sr',round(d.mean(),2),'max',d.max(),a[y:Y,x:X].mean((0,1)).round(),b[y:Y,x:X].mean((0,1)).round())
