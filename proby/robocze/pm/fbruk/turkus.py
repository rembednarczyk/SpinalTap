import sys
from PIL import Image
import numpy as np
def m(p,b=(330,600,830,718)):
    a=np.asarray(Image.open(p).convert('RGB').crop(b)).astype(float);R,G,B=a[...,0],a[...,1],a[...,2]
    L=a@[.2126,.7152,.0722]/255;s=1-a.min(2)/np.maximum(a.max(2),1)
    t=(B>1.5*R)&(G>1.4*R)&(s>.3)&(L>.35);q=L>=np.quantile(L,.95);F=np.asarray(Image.open(p).convert('RGB'))/255@np.array([.2126,.7152,.0722])
    return 'turkus %.1f%% p90 %.2f naj5 %s cien %.1f%%'%(t.mean()*100,np.quantile(L,.9),'/'.join('%d'%v for v in a[q].mean(0)),(F<.12).mean()*100)
if __name__=='__main__':
    b=(330,600,830,718)
    for p in sys.argv[1:]: print(p[-60:],m(p))
