# gora (zielona) pod prosta linia rabka: r6-gora.py <katalog/kto/ujecie> ... ; liczy tez niebieskie (krotka spodnica) i tlo NAD linia nie jest liczone
import glob,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
def g(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int); G=(a[...,1]>150)&(a[...,0]<90)&(a[...,2]<90); lab,n=nd.label(G,np.ones((3,3)))
    B=(a[...,2]>150)&(a[...,0]<90)&(a[...,1]<90)
    if not n: return 0,int(B.sum())
    s=nd.sum(G,lab,range(1,n+1)); m=1+np.argmax(s); ys=np.where((lab==m).sum(1)>25)[0]
    hem=ys.max() if len(ys) else 0
    return int(G[hem+1:hem+16,176:246].sum()),int(B.sum())
for d in sys.argv[1:]:
    A=[g(x) for x in sorted(glob.glob(d+'/*.a.png'))]; T=[x[0] for x in A]; B=[x[1] for x in A]
    print(d,'gora',f'{sum(x>=4 for x in T)}/{len(T)} max {max(T,default=0)}','niebieskie',f'{sum(x>=2 for x in B)}/{len(B)} max {max(B,default=0)}', [i for i,x in enumerate(T) if x>=4][:12])
