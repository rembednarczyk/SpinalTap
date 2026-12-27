import sys,glob
from PIL import Image
import numpy as np
from scipy import ndimage as nd
S='/tmp/claude-0/s/999399459739/scratchpad/tulow2/'
# kamizelka Hiny: oliwkowa; ciemne plamy zamkniete w jej obrysie
for d in ['klatki/dzis/hina/chod-przod','k5/po/hina/chod-przod','k5/po/hina/bieg-przod','klatki/dzis/sachiko/chod-przod','k5/po/sachiko/chod-przod']:
    w=[]
    for f in sorted(glob.glob(S+d+'/*.jpg')):
        a=np.asarray(Image.open(f).convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
        v=((r>55)&(r-b>30)&(g-b>20)&(r<150)&(g<130)) if 'hina' in d else ((b>70)&(r>60)&(b-g>25)&(r-g>5))
        l,n=nd.label(v); 
        if n==0: w.append(0);continue
        k=np.argmax(np.bincount(l.ravel())[1:])+1; m=l==k
        ys=np.where(m.any(1))[0]; y0=ys[0]+int(.45*(ys[-1]-ys[0]))
        fill=nd.binary_closing(m,iterations=5)|nd.binary_fill_holes(m)
        dark=fill&~m&(a.max(2)<50)&nd.binary_erosion(nd.binary_closing(m,iterations=5),iterations=2); dark[:y0]=0
        w.append(int(dark.sum()))
    print(d,'max',max(w),'klatki>8:',sum(x>8 for x in w),'/',len(w),w)
