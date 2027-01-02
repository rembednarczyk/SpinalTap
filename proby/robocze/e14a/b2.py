from b1 import *
from rend import *
def feet():
    bp,bt=weld(*zip(*b[1:2]));mp,mt=weld(*zip(*m[1:2]))
    return mp,mt
bp=weld(*zip(*b[:3]))
fld=shape.Field(model.Figure(R+'tools/blender/characters/chars/seki/baza.vrm'))
g,dz=load('dzis.vrm')
def sil(ps,ts,turn,half=.84,mid=(0,.8,0),size=(620,1000)):
    import numpy as np
    o=np.zeros((size[1],size[0]),bool)
    for p,t in zip(ps,ts): o|=raster.shot(p,t,turn,mid,half,size)[0]>=0
    return o
cl=[q for q in dz if ('Tops' in q['name'] or 'Bottoms' in q['name'])]
out=[]
def noarm(p,t): return t[(np.abs(p[t][:,:,0])<.19).all(1)|(p[t][:,:,1]<1.1).all(1)]
for turn in(0,90):
    C=sil([q['p'] for q in cl],[noarm(q['p'],q['t']) for q in cl],turn)
    for legs in(False,True):
        P=shape.figured(fld(bp[0],legs=False))
        if legs:
            Q=shape.figured(fld(bp[0],legs=True));P=np.where(bp[0][:,1:2]<.82,Q,P)
        B=sil([P],[noarm(P,bp[1])],turn)
        im=np.full((1000,620,3),235,np.uint8);im[C]=(170,190,220);im[B&C]=(120,120,120);im[B&~C]=(230,40,40);out.append(im)
        for y in(.15,.2,.3,.4,.5,.6,.7,.8,.85,.9,.95,1.0,1.05,1.1,1.15,1.2,1.25):
            r=int(500-(y-.8)*500/.84)
            w=lambda a:(np.ptp(np.nonzero(a[r])[0])+1)*1.68 if a[r].any() else 0
            print(turn,legs,y,'body',round(w(B)),'cloth',round(w(C)),'mm')
Image.fromarray(np.hstack(out)).save('/root/wzor-seki/e14a/_r4.png')
