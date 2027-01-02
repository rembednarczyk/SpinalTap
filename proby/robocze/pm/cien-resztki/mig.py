# migotanie: piksel, który na jedną klatkę odskakuje od obu sąsiednich (>=40/255 przy różnicy sąsiadów <=10), w polu głowy
import glob,sys
import numpy as np
from PIL import Image
for n in ["kaito","mei","hana"]:
    r=[]
    for w in ["przed","po"]:
        F=sorted(glob.glob(f"{w}/film-high-slonce-A-{n}/*.png")); 
        if len(F)<3: r.append("brak"); continue
        A=np.stack([np.asarray(Image.open(f).convert("L"),np.int16)[120:600,160:560] for f in F])
        a,b,c=A[:-2],A[1:-1],A[2:]
        k=(np.minimum(abs(b-a),abs(b-c))>=40)&(abs(a-c)<=10)
        r.append((len(F),round(float(k.sum((1,2)).mean()),1),int(k.sum((1,2)).max())))
    print(n,"klatek/średnio/najwięcej pikseli:",*r)
