# kontrast rysunku bruku: odchylenie (L - rozmycie) / średnia, w oknach
import sys,os,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
W={'klin':[('przed RAMEN',(350,480,520,640)),('prawo od drzewa',(830,560,1010,700))],'koi':[('przed KOI',(300,560,620,700)),('przed drzwiami',(560,540,800,620))],'prog':[('bruk',(200,620,580,700))],'mega':[('bruk',(500,600,740,700))]}
for k,r in W.items():
    for n,b in r:
        o=[]
        for d in sys.argv[1:]:
            p=next((p for p in(f'{d}/{k}.png',f'{d}/{k}-22.png') if os.path.exists(p)),None)
            if not p: o.append('-');continue
            l=np.asarray(Image.open(p).convert('RGB').resize((1280,720),1)).astype(float)/255@[.2126,.7152,.0722]
            h=(G(l,1.2)-G(l,8))[b[1]:b[3],b[0]:b[2]];m=l[b[1]:b[3],b[0]:b[2]].mean();o.append(f'{h.std()/m:.3f}')
        print(f'{k:5}{n:18}',' | '.join(o))
