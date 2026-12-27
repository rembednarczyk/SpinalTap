import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
def load(p): return np.asarray(Image.open(p).convert("L"),float)
def track(pat,n,box):
    x0,x1,y0,y1=box; a=[load(pat%i) for i in range(n)]; ref=a[1][y0:y1,x0:x1]; out=[]
    for im in a[1:]:
        e=[]
        R=range(-16,17)
        for d in R: e.append(np.mean(np.abs(im[y0:y1,x0+d:x1+d]-ref)))
        k=int(np.argmin(e)); d=list(R)[k]
        if 0<k<len(e)-1:
            l,c,r=e[k-1],e[k],e[k+1]; d+=0.5*(l-r)/(l-2*c+r+1e-9)
        out.append(round(d,1))
    return out
S="/tmp/claude-0/s/999399459739/scratchpad/"
for name,pat in [("chod przed",S+"v-arena3-out/slow-chod-%02d.png"),("chod po",S+"arena3/slow-r2/slow-chod170-%02d.png"),("auto przed",S+"v-arena3-out/slow-auto-%02d.png"),("auto po",S+"arena3/slow-r2/slow-auto280-%02d.png")]:
    im=Image.open(pat%1); W,H=im.size
    box=(int(W*.46),int(W*.54),int(H*.12),int(H*.45)) if "chod" in name else (int(W*.3),int(W*.7),int(H*.5),int(H*.8))
    t=track(pat,24,box); print(name,(W,H),t,"rozstęp",round(max(t)-min(t),1))
