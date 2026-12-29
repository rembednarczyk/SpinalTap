# pomaranczowe piksele na spodniach Hebiego: ciemna tkanina wokol, z dala od bohaterki (lewa strona klatki) i od glowy/dloni (zielen, fiolet w poblizu nie wyklucza)
import sys,numpy as np
from PIL import Image
from scipy.ndimage import uniform_filter,label
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    orange=(r>90)&(r>1.35*g)&(g>1.1*b)&(r-b>45)
    dark=(a.max(2)<75)&(a.max(2)-a.min(2)<22)
    green=(g>1.25*r)&(g>60); purple=(b>1.3*g)&(r>1.2*g)&(b>120)
    near=uniform_filter(dark.astype(float),17); gn=uniform_filter(green.astype(float),17); pn=uniform_filter(purple.astype(float),41)
    H=a.shape[0]//2; W=a.shape[1]//13
    x=np.arange(a.shape[1])%W
    s=orange&(near>.4)&(pn<.01)
    out=[]
    for y in (0,1):
        row=[]
        for k in range(13):
            c=s[y*H:(y+1)*H,k*W:(k+1)*W].copy(); 
            d=dark[y*H:(y+1)*H,k*W:(k+1)*W]; gr=green[y*H:(y+1)*H,k*W:(k+1)*W]
            # Hebi stoi tam, gdzie kurtka; bohaterka na lewo od niej
            ys,xs=np.nonzero(gr); x0=np.percentile(xs,2)-70 if len(xs) else 0
            c[:,:int(max(0,x0))]=False
            row.append(int(c.sum()))
        out.append(row)
    print(f,sum(map(sum,out)),out)
