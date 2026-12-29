import sys
from PIL import Image
import numpy as np
S=sys.argv[1]
L=lambda p:np.asarray(Image.open(p).convert("RGB")).astype(float)@[.2126,.7152,.0722]
for t in("dzien","dzien-full","noc","noc-full"):
    for d in("przed","po"):
        a=L(f"{S}/{d}/{t}-dol.png"); b=L(f"{S}/{d}/{t}-bok.png")
        bieg=a[240:285,440:540].mean(); plac=a[425:485,380:580].mean(); niski=a[328:352,300:600].mean()
        r=b[360:430,860:950]; hi,lo=np.percentile(r,85),np.percentile(r,15)
        print(f"{t:10} {d:5} bieg {bieg:5.1f} plac {plac:5.1f} bieg/plac {bieg/plac:.2f} dolny/plac {niski/plac:.2f} | stopnica {hi:5.1f} podstopien {lo:5.1f} kontrast {(hi-lo)/(hi+lo):.2f}")
