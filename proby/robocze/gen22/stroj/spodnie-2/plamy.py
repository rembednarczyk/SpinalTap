"""Piksele białoniebieskiego obrysu w obszarze krocza i ud na klatkach biegu (arkusz biegy)."""
import sys,numpy as np
from PIL import Image
for w in sys.argv[1:]:
    b=np.asarray(Image.open(w).convert('RGB')).astype(int);n=[]
    for i in range(b.shape[1]//300):
        c=b[158:230,300*i+70:300*i+235];r,g,q=c[...,0],c[...,1],c[...,2];n.append(int(((q>=r)&(c.mean(-1)>95)&(r<225)).sum()))
    print(w,sum(n),n)
