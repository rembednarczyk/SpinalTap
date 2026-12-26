"""Jak plamy.py, dla arkusza ruch: okno od pasa do kolan, komórki chód, chód tył, bieg, bieg tył, kucanie, kucanie tył."""
import sys,numpy as np
from PIL import Image
for w in sys.argv[1:]:
    b=np.asarray(Image.open(w).convert('RGB')).astype(int);n=[]
    for i in range(1,5):
        c=b[285:400,400*i+150:400*i+290];r,g,q=c[...,0],c[...,1],c[...,2];n.append(int(((q>=r)&(c.mean(-1)>95)&(r<225)).sum()))
    print(w,sum(n),n)
