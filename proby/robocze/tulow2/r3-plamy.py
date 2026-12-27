import sys,glob
from PIL import Image
import numpy as np
from scipy import ndimage as nd
for d in sys.argv[1:]:
    w=[]
    for f in sorted(glob.glob(d+'/*.jpg')):
        a=np.asarray(Image.open(f).convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
        v=((r>55)&(r-b>30)&(g-b>20)&(r<150)&(g<130)) if 'hina' in d else ((r>60)&(r<125)&(abs(r-g)<14)&(abs(r-b)<16))
        l,n=nd.label(v)
        if n==0: w.append(0);continue
        k=np.argmax(np.bincount(l.ravel())[1:])+1; m=l==k
        ys=np.where(m.any(1))[0]; y0=ys[0]+int(.45*(ys[-1]-ys[0])); c=nd.binary_closing(m,iterations=5)
        dark=(c|nd.binary_fill_holes(m))&~m&(a.max(2)<50)&nd.binary_erosion(c,iterations=2); dark[:y0]=0
        w.append(int(dark.sum()))
    print(d,'max',max(w),'klatki>=5:',sum(x>=5 for x in w),'/',len(w))
