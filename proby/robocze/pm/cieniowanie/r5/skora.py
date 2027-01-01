"""r5/skora.py <kadr.png>...: px skóry wewnątrz fryzury (siatka mówi włosy, kolor mówi skóra) i skupiska czerni wewnątrz włosów (suma RGB<60, 2 px od brzegu)."""
import sys,os; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/pm/cieniowanie')
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from miara4 import glowa,skup
def lab(a):
    a=a/255.; return np.stack([a.sum(-1)/3,(a[...,0]-a[...,1]),(a[...,0]-a[...,2])],-1)
def mierz(p,prog=60):
    K,_,m=glowa(p); R=np.array(Image.open(p).convert('RGB')).astype(int); w=K==3; s=np.isin(K,(1,7)); wi=nd.binary_erosion(w,np.ones((3,3)),iterations=2)
    si=nd.binary_erosion(s,np.ones((3,3)),iterations=2)
    L=lab(R.astype(float)); o={'wlosy':int(w.sum())}
    if wi.sum()>30 and si.sum()>30:
        # barwa skóry i włosów z ciepła (r-b)/suma
        c=(R[...,0]-R[...,2])/(R.sum(2)+30.); hs,hw=np.median(c[si]),np.median(c[wi]); o['cieplo']=(round(float(hs),3),round(float(hw),3)); t=(hs*.75+hw*.25); b=wi&((c>t) if hs>hw else (c<t))&(R.sum(2)>150); o['skora']=int(b.sum()); o['lat']=skup(b)[:4]
    cz=(R.sum(2)<prog)&wi; o['czern']=skup(cz)[:6]; o['czern>2']=sum(1 for x in skup(cz) if x>2); return o
if __name__=='__main__':
    for p in sys.argv[1:]: print('/'.join(p.split('/')[-2:]),mierz(p))
