# r5-licz.py <po> <dzis> [kto/ujecie]
# spodnica: skupiska od 2 px krotkiej spodnicy z pliku (niebieskie). noga: skora miedzy 0,56 a 0,80 wysokosci postaci (rece koncza sie wyzej, rabek jest nizej), od 4 px.
# nowa: skora na a, ktorej nie bylo na b (43a4010d0), w skupisku nie dotykajacym skory z b.
import sys,glob,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
E8=np.ones((3,3))
def kl(p):
    a=np.asarray(Image.open(p).convert('RGB')).astype(int);r,g,b=a[...,0],a[...,1],a[...,2]
    return (r>150)&(g<90)&(b<90),(g>150)&(r<90)&(b<90),(b>150)&(r<90)&(g<90),(a.max(2)<40)
def ile(m,od):
    n=np.bincount(nd.label(m,E8)[0].ravel())[1:]; return int(n[n>=od].sum())
def jed(p):
    s,t,l,c=kl(p); F=nd.binary_opening(s|t|l|c); ys=np.where(F.any(1))[0]; y0=ys.min(); h=ys.max()-y0
    n=s.copy(); n[:int(y0+.56*h)]=False; n[int(y0+.80*h):]=False
    return ile(l,2),ile(n,4),s,(y0,h),l
def f(p):
    la,na,sa,(y0,h),_=jed(p+'.a.png'); lb,nb,sb,_,blue=jed(p+'.b.png')
    n=sa&~sb; n[:int(y0+.40*h)]=False; lab,q=nd.label(n,E8); bl=nd.binary_dilation(sb,E8,iterations=2); nowa=0
    for i,sl in enumerate(nd.find_objects(lab),1):
        z=lab==i
        if z.sum()>=4 and not (z&bl).any(): nowa+=int(z.sum())
    return int(p[-4:]),la,na,lb,nb,nowa,int(n.sum())
def g(p): r=jed(p+'.a.png'); return int(p[-4:]),r[0],r[1]
if __name__=='__main__':
    from multiprocessing import Pool
    P=Pool(3); R,D=sys.argv[1:3]
    for u in sys.argv[3:] or sorted('/'.join(d.split('/')[-2:]) for d in glob.glob(R+'/*/*')):
        r=P.map(f,sorted(x[:-4] for x in glob.glob(f'{R}/{u}/*.jpg'))); d=P.map(g,sorted(x[:-4] for x in glob.glob(f'{D}/{u}/*.jpg')))
        k=lambda x,i:f"{sum(q[i]>0 for q in x)}/{max((q[i] for q in x),default=0)}"
        print(f"{u:22} {len(r)} | spodnica po {k(r,1)} 43a {k(r,3)} dzis {k(d,1)} | noga po {k(r,2)} 43a {k(r,4)} dzis {k(d,2)} | nowa skora {k(r,5)} {[q[0] for q in r if q[5]]} przybylo px max {max(q[6] for q in r)}",flush=True)
