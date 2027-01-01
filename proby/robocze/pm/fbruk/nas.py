import sys
from PIL import Image
import numpy as np
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB').crop((330,600,830,718))).astype(float);R,G,B=a[...,0],a[...,1],a[...,2]
    L=a@[.2126,.7152,.0722]/255
    for w,t in (('wąski',(B>1.5*R)&(G>1.4*R)&(L>.35)),('szer',(B>1.2*R)&(G>1.15*R)&(L>.3)),('szer2',(B>R)&(G>1.1*R)&(L>.35))):
        m=np.median(a[t],0);print(p[-20:],w,'%.1f%%'%(100*t.mean()),m.astype(int),'nas %.2f'%(1-m.min()/m.max()),end=' | ')
    print()
