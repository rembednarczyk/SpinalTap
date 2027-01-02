import numpy as np
from PIL import Image
import colorsys
B='/tmp/claude-0/s/999399459739/scratchpad/pm/lampiony/'
from scipy import ndimage as nd
I=lambda p:np.asarray(Image.open(B+p).convert('RGB')).astype(float)
Y=lambda a:a@[.2126,.7152,.0722]
for c in('rano','poludnie'):
    n=I(f'r3-{c}/po/deptak.png'); 
    # maska z nowego: turkus nasycony, na tle nieba (y 180-300)
    r,g,b=n[...,0],n[...,1],n[...,2]; m=(g-r>45)&(b-r>45); m[:190]=0; m[270:]=0; m[:,:0]=0
    lab,k=nd.label(m); s=nd.sum(m,lab,range(1,k+1)); keep=[i+1 for i in range(k) if 60<s[i]<900]
    m=np.isin(lab,keep)
    for w in(f'przed-{c}',f'r2-{c}',f'r3-{c}'):
        a=I(w+'/po/deptak.png'); print(c,w,'lampiony',len(keep),'px',m.sum(),'Y sr %.0f mediana %.0f p90 %.0f'%(Y(a)[m].mean(),np.median(Y(a)[m]),np.percentile(Y(a)[m],90)),'niebo %.0f'%Y(a)[40:100,20:300].mean())
