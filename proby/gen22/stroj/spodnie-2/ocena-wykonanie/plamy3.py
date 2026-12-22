"""Plamy, a nie linie: te same okna i próg co plamy.py i plamy2.py, liczone tylko piksele w skupiskach grubszych niż 2 piksele (otwarcie 3x3), bez skóry dłoni i guzików."""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
for w in sys.argv[1:]:
    b=np.asarray(Image.open(w).convert('RGB')).astype(int);n=[]
    R=[(158,230,300*i+70,300*i+235) for i in range(12)] if 'biegy' in w else [(285,400,400*i+150,400*i+290) for i in range(1,5)]
    for a,c,d,e in R:
        x=b[a:c,d:e];r,g,q=x[...,0],x[...,1],x[...,2];m=(q>=r)&(x.mean(-1)>95)&(r<225);sk=nd.binary_dilation((r>g+22)&(r>150)|(x.min(-1)>225),iterations=3);m=nd.binary_opening(m&~sk,np.ones((3,3)));n.append(int(m.sum()))
    print(w,sum(n),n)
