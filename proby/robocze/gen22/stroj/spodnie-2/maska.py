"""Podgląd okien pomiaru plamy.py/plamy2.py: górny rząd obraz, dolny piksele liczone (magenta)."""
import sys,numpy as np
from PIL import Image
def kom(p,typ):
    b=np.asarray(Image.open(p).convert('RGB'));o=[]
    R=[(158,230,300*i+70,300*i+235) for i in range(12)] if typ=='biegy' else [(285,400,400*i+150,400*i+290) for i in range(1,7)]
    for a,c,d,e in R:
        x=b[a:c,d:e].astype(int);r,g,q=x[...,0],x[...,1],x[...,2];m=(q>=r)&(x.mean(-1)>95)&(r<225);y=x.copy();y[m]=(255,0,255);o.append((x,y))
    return o
T=sys.argv[1];W=[]
for k in sys.argv[2:]:
    o=kom(f'gra/wyniki/{k}/{T}.png',T);W+=[np.concatenate([x for x,_ in o],1),np.concatenate([y for _,y in o],1)]
im=Image.fromarray(np.concatenate(W).astype(np.uint8));s=2 if T=='ruch' else 1.3;im.resize((int(im.width*s),int(im.height*s)),0).save(f'_t/m_{T}.png')
