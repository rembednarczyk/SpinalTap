import glob,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
def f(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int); r,g,b=a[...,0],a[...,1],a[...,2]
    bl=(b>110)&(r<60)&(g<60); bg=(abs(a-np.array([50,55,74])).max(2)<=4)
    s=nd.binary_opening(~bg,np.ones((3,3))); ys=np.where(s.any(1))[0]; y0,h=ys.min(),ys.max()-ys.min()
    sk=(r>150)&(g<90)&(b<90); sk[:int(y0+.60*h)]=False; sk[int(y0+.85*h):]=False
    return int(bl.sum()),int(sk.sum()), None
from multiprocessing import Pool
P=Pool(3); T=[0,0,0,0,0]
for k in ['sachiko','ume','kiku','setsuko']:
    for u in sorted(os.listdir(f'm5/po/{k}')):
        if u.startswith('q-') and u!='q-kuca' and u!='q-kuca-tyl': continue
        d=f'm5/dzis/{k}/{u}' if os.path.isdir(f'm5/dzis/{k}/{u}') else f'm1/dzis/{k}/{u}'
        A=P.map(f,sorted(glob.glob(f'm5/po/{k}/{u}/*.a.png'))); D=P.map(f,sorted(glob.glob(d+'/*.a.png')))
        T[0]+=len(A);T[1]+=sum(x[0]>1 for x in A);T[2]+=sum(x[0]>1 for x in D);T[3]+=sum(x[1]>=4 for x in A);T[4]+=sum(x[1]>=4 for x in D)
        a,d=sum(x[1]>=4 for x in A),sum(x[1]>=4 for x in D)
        if a>d or any(x[0]>1 for x in A): print(k,u,'nieb',max(x[0] for x in A),'skora',a,d)
print('klatek, nieb po, dzis, skora po, dzis',T)
