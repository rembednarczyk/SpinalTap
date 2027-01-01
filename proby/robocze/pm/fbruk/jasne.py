# jasne, małonasycone plamy w kałuży (karpie): nasycenie i barwa
import sys
from PIL import Image
import numpy as np
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('RGB').crop((330,600,830,718))).astype(float);R,G,B=a[...,0],a[...,1],a[...,2];L=a@[.2126,.7152,.0722]/255
    t=(L>.35)&(R>.85*np.minimum(G,B)); s=(a.max(2)-a.min(2))/a.max(2)
    print(p,'n',t.sum(),'RGB',a[t].mean(0).round(),'nas %.3f'%s[t].mean(),'B>R %.2f'%(B>R)[t].mean())
