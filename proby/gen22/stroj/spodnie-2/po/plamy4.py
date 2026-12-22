"""Cienkie jasne linie: progi i okna z plamy3.py, liczone skupiska cieńsze niż 3 piksele (znikają w otwarciu 3x3) i dłuższe niż 20 pikseli; pomija linie na zewnętrznym brzegu postaci (tam jest właściwe światło obrysu)."""
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
for w in sys.argv[1:]:
    b=np.asarray(Image.open(w).convert('RGB')).astype(int);n=[]
    R=[(158,230,300*i+70,300*i+235) for i in range(12)] if 'biegy' in w else [(285,400,400*i+150,400*i+290) for i in range(1,5)]
    for a,c,d,e in R:
        x=b[a:c,d:e];r,g,q=x[...,0],x[...,1],x[...,2];m=(q>=r)&(x.mean(-1)>95)&(r<225);sk=nd.binary_dilation((r>g+22)&(r>150)|(x.min(-1)>225),iterations=3)
        tlo=(q>r+18)&(x.mean(-1)<75);tlo=nd.binary_opening(tlo,np.ones((5,5)));m&=~sk&~nd.binary_dilation(tlo,iterations=5)
        m&=~nd.binary_opening(m,np.ones((3,3)));l,k=nd.label(m,np.ones((3,3)));t=0
        for s in nd.find_objects(l): t+=max(s[0].stop-s[0].start,s[1].stop-s[1].start)>20
        n.append(t)
    print(w,'linii',sum(n),n)
