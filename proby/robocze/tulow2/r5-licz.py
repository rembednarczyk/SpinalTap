# r5-licz.py <katalog> [kto/ujecie]: na klatke: krotka spodnica i skora nogi widoczne przez dluga; a = po, b = 43a4010d0 (albo .a z innego katalogu)
import sys,glob,os,json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
E8=np.ones((3,3))
def kl(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    return (r>150)&(g<90)&(b<90),(g>150)&(r<90)&(b<90),(b>150)&(r<90)&(g<90),(a.max(2)<40)
def sk(p):
    """[(co, px)], maska skory nogi otoczonej dluga spodnica"""
    s,t,l,c=kl(p); o=[]; noga=np.zeros_like(s)
    lb,q=nd.label(l,E8); lp=int(sum(n for n in np.bincount(lb.ravel())[1:] if n>=2))
    F=s|t|l|c; ys,xs=np.where(nd.binary_opening(F))
    y0,h=ys.min(),ys.max()-ys.min()
    rece=np.zeros_like(s)
    lb,q=nd.label(s,E8)
    for i,sl in enumerate(nd.find_objects(lb),1):
        z=lb==i;n=int(z.sum())
        if n<4 or sl[0].stop<y0+.42*h: continue
        # noga pod rabkiem stoi na tle i butach; przez spodnice wychodzi, gdy otacza ja czarne (spodnica) powyzej rabka
        d=nd.binary_dilation(z,E8,iterations=2)&~z
        yy=np.where(z)[0]
        if yy.min()<y0+.45*h and sl[0].start<y0+.40*h: continue # reka
        up=d.copy(); up[int(y0+.84*h):]=False
        if up.sum()<6 or (up&c).sum()<.6*up.sum(): continue
        noga|=z
    return lp,noga
def f(p):
    la,na=sk(p+'.a.png'); lb,nb=sk(p+'.b.png'); return int(p[-4:]),la,int(na.sum()),lb,int(nb.sum())
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(4); R=sys.argv[1]
    for u in sys.argv[2:] or sorted('/'.join(d.split('/')[-2:]) for d in glob.glob(R+'/*/*')):
        F=sorted(x[:-4] for x in glob.glob(f'{R}/{u}/*.jpg')); r=P.map(f,F)
        print(f"{u:24} {len(F)} | spodnica a {sum(x[1]>0 for x in r)} (max {max(x[1] for x in r)}) b {sum(x[3]>0 for x in r)} (max {max(x[3] for x in r)}) | noga a {sum(x[2]>0 for x in r)} (sr {sum(x[2] for x in r)//len(r)}) b {sum(x[4]>0 for x in r)} (sr {sum(x[4] for x in r)//len(r)}) | noga tylko a {[x[0] for x in r if x[2]>0 and x[4]==0]}",flush=True)
