# styk.py <png>...: linia na styku włosy-skóra: mediana i 95 percentyl grubości (px), udział styku bez linii
import sys,numpy as np
sys.path.insert(0,'.')
from PIL import Image
from scipy import ndimage as nd
from miara4 import glowa
for p in sys.argv[1:]:
    K,us,m=glowa(p); R=np.array(Image.open(p).convert('RGB')).astype(float).sum(2); h=(K==3); s=(K==1)
    b=s&nd.binary_dilation(h); b&=~nd.binary_dilation((K!=3)&(K!=1),iterations=6); D=nd.gaussian_filter(h.astype(float),2); gy,gx=np.gradient(D); ys,xs=np.where(b); n=np.hypot(gx,gy)[ys,xs]+1e-9; ux,uy=gx[ys,xs]/n,gy[ys,xs]/n
    t=np.arange(-8,8.01,.25); pr=nd.map_coordinates(R,[ys[:,None]+uy[:,None]*t,xs[:,None]+ux[:,None]*t],order=1)
    sk=np.median(pr[:,:8],1); wl=np.median(pr[:,-8:],1); dk=pr<.55*np.minimum(sk,wl)[:,None]; w=dk.sum(1)*.25; ok=w>0
    print(p.split('/',1)[1],'styk px',len(w),'mediana',np.median(w[ok]) if ok.any() else 0,'p95',np.percentile(w[ok],95) if ok.any() else 0,'bez linii %',round(100*(~ok).mean()))
