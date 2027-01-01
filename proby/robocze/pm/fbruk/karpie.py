# jasność karpia wobec wody obok w kadrze w-bok: plamy najbardziej czerwone, woda = pierścień 25-45 px z turkusem
import sys
from PIL import Image
import numpy as np
from scipy import ndimage as nd
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB')).astype(float);a=nd.uniform_filter(a,(5,5,0))
    L=a@[.2126,.7152,.0722];r=a[...,0]-a[...,2];M=np.zeros(L.shape,bool);M[535:700,885:1135]=1
    T=(a[...,2]>1.5*a[...,0])&M
    w=np.where(M,r,-999).copy();print(p[-24:])
    for _ in range(5):
        y,x=np.unravel_index(w.argmax(),w.shape)
        if w[y,x]<-40: break
        yy,xx=np.ogrid[:L.shape[0],:L.shape[1]];R=np.hypot(yy-y,xx-x);o=T&(R<45)&(R>12)
        print((int(x),int(y)),'karp',a[y,x].astype(int),'woda',np.median(a[o],0).astype(int) if o.any() else None,'L karp/woda %.2f'%(L[y,x]/np.median(L[o])) if o.any() else '');w[R<22]=-999
