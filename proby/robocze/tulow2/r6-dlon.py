# dlon i przedramie zakryte przez spodnice: px skory widoczne w m5 (43a+), a nie w m6, i odwrotnie; tez noga
import glob,sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
def f(q):
    A,B=[(lambda a:(a[...,0]>150)&(a[...,1]<90)&(a[...,2]<90))(np.asarray(Image.open(x).convert('RGB')).astype(int)) for x in q]
    big=lambda m:max(np.bincount(nd.label(m,np.ones((3,3)))[0].ravel())[1:],default=0)
    return big(B&~A),big(A&~B)
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(2)
    for k in sys.argv[1].split(','):
        for u in sys.argv[2].split(','):
            r=P.map(f,[(x,x.replace('m6/','m5/')) for x in sorted(glob.glob(f'm6/po/{k}/{u}/*.a.png'))])
            print(k,u,len(r),'zakrylo (klatki od 6 px, max)',sum(x[0]>=6 for x in r),max((x[0],i) for i,x in enumerate(r)),'odkrylo',sum(x[1]>=6 for x in r),max((x[1],i) for i,x in enumerate(r)),flush=True)
