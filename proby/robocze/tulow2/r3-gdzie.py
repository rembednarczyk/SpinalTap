import sys,glob
from PIL import Image
import numpy as np
from scipy import ndimage as nd
rows=[]
for d in sys.argv[2:]:
    res=[]
    for f in sorted(glob.glob(d+'/*.jpg')):
        im=Image.open(f).convert('RGB');a=np.asarray(im).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
        v=((r>55)&(r-b>30)&(g-b>20)&(r<150)&(g<130)) if 'hina' in d else ((r>60)&(r<125)&(abs(r-g)<14)&(abs(r-b)<16))
        l,n=nd.label(v);k=np.argmax(np.bincount(l.ravel())[1:])+1;m=l==k
        ys=np.where(m.any(1))[0];y0=ys[0]+int(.45*(ys[-1]-ys[0]));c=nd.binary_closing(m,iterations=5)
        dk=(c|nd.binary_fill_holes(m))&~m&(a.max(2)<50)&nd.binary_erosion(c,iterations=2);dk[:y0]=0
        o=a.copy();o[dk]=[255,0,255];cy=int(ys.mean());cx=int(np.where(m.any(0))[0].mean())
        box=(cx-70,cy-30,cx+70,cy+90)
        res.append((int(dk.sum()),np.hstack([np.asarray(Image.fromarray(q.astype('uint8')).crop(box).resize((420,360),0)) for q in (a,o)])))
    res.sort(key=lambda t:-t[0]);rows.append(np.hstack([x[1] for x in res[:3]]));print(d,[x[0] for x in res[:6]])
Image.fromarray(np.vstack(rows)).save(sys.argv[1])
