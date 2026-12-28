import sys, numpy as np
from PIL import Image
def st(a):
    a=a.reshape(-1,3).astype(float); l=a@[.2126,.7152,.0722]; o=np.argsort(l); n=max(len(l)//5,1)
    f=lambda c:(1-c.min()/max(c.max(),1), c[2]/max(c[0],1), c[1]/max(c[0],1))
    d,h=a[o[:n]].mean(0),a[o[-n:]].mean(0)
    return f'med {np.median(l):5.1f} std/sr {l.std()/l.mean():.2f} | ciemne {d.round().astype(int)} S {f(d)[0]:.2f} B/R {f(d)[1]:.2f} G/R {f(d)[2]:.2f} | jasne {h.round().astype(int)} S {f(h)[0]:.2f} G/R {f(h)[2]:.2f}'
im=np.array(Image.open(sys.argv[1]).convert('RGB'))
for x in sys.argv[2:]:
    n,b=x.split('='); a,b1,c,d=map(int,b.split(',')); print(n,st(im[b1:d,a:c]))
