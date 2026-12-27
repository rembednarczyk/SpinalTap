# r4-plamki.py <katalog wersji> [kto/ujecie ...]: skora i spodnie, ktore w spoczynku zakrywa ubranie, a widac je na klatce
import sys,glob,os,json
from PIL import Image
import numpy as np
from scipy import ndimage as nd
E8=np.ones((3,3))
def kl(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    return (r>150)&(g<90)&(b<90),(g>150)&(r<90)&(b<90),(b>150)&(r<90)&(g<90),(a.max(2)<40)
def klatka(p):
    A=kl(p+'.a.png');B=kl(p+'.b.png');out=[]
    for n,i in (('skora',0),('spodnie',2)):
        l,c=nd.label(A[i]&~B[i],E8)
        for k,sl in enumerate(nd.find_objects(l),1):
            m=l==k;s=int(m.sum())
            if s<4: continue
            d=nd.binary_dilation(m,E8,iterations=2)
            jest=int((d&A[i]&B[i]).sum())
            y,x=[int(t.mean()) for t in np.where(m)]
            out.append((n if jest==0 else n+'-rabek',s,x,y))
    return out
if __name__=='__main__':
    R=sys.argv[1];U=sys.argv[2:] or sorted('/'.join(d.split('/')[-2:]) for d in glob.glob(R+'/*/*'))
    for u in U:
        f=sorted(glob.glob(f'{R}/{u}/*.jpg'));w={}
        for p in f:
            for n,s,x,y in klatka(p[:-4]): w.setdefault(n,{}).setdefault(int(p[-8:-4]),[]).append((s,x,y))
        print(u,len(f),' | '.join(f"{n}: {len(v)} kl, max {max(max(v[k])[0] for k in v)}, najg. {sorted(v,key=lambda k:-max(v[k])[0])[:6]}" for n,v in sorted(w.items())) or 'czysto',flush=True)
