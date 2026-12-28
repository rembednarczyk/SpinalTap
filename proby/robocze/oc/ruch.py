import sys,numpy as np
from PIL import Image
from scipy.ndimage import shift
from scipy.optimize import minimize
def L(p): return np.asarray(Image.open(p).convert('RGB')).astype(float)@[.2126,.7152,.0722]
def al(a,b):
    # najlepsze przesuniecie podpikselowe b do a
    best=None
    for dy in range(-3,4):
        for dx in range(-8,9):
            e=np.abs(a-np.roll(b,(dy,dx),(0,1)))[10:-10,10:-10].mean()
            if best is None or e<best[0]: best=(e,dy,dx)
    f=lambda v:np.abs(a-shift(b,v,order=1,mode='nearest'))[10:-10,10:-10].mean()
    r=minimize(f,best[1:],method='Nelder-Mead',options=dict(xatol=.02,fatol=.005,initial_simplex=[best[1:],(best[1]+.4,best[2]),(best[1],best[2]+.4)]))
    d=np.abs(a-shift(b,r.x,order=1,mode='nearest'))[10:-10,10:-10]
    return r.x,d
P={'klinika':(640,330,690,420),'plaster':(930,330,1000,400),'plaster2':(1050,300,1100,380),'ramen':(540,330,575,440)}
if len(sys.argv)>2: P=eval(sys.argv[2])
import glob
pr=sys.argv[1]
f=[L(p) for p in sorted(glob.glob(pr))]
for n,(x0,y0,x1,y1) in P.items():
    s=[g[y0-10:y1+10,x0-10:x1+10] for g in f]
    for i in range(len(s)-1):
        v,d=al(s[i],s[i+1]); c=np.percentile(s[i],90)-np.percentile(s[i],10)
        print(n,i,'przes',v.round(2),'sr %.2f p99 %.0f >12: %.1f%% >24: %.1f%% rozpietosc %.0f'%(d.mean(),np.percentile(d,99),(d>12).mean()*100,(d>24).mean()*100,c))
