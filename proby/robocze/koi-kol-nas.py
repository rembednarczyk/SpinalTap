# średnie nasycenie (HSV) jasnych pikseli liter szyldu na kadrze s10: wycinek liter, luminancja > 0,5
import sys,numpy as np
from PIL import Image
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB').crop((340,290,790,365))).astype(float)/255
    mx=a.max(2);m=(a@[.2126,.7152,.0722])>.5
    print(f, round(float(((mx-a.min(2))/np.maximum(mx,1e-9))[m].mean()),3), int(m.sum()))
