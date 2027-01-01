import sys
from PIL import Image
import numpy as np
E='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/bruk-ocena-f2-wizja/out/po'
B={'wsch srodek':('ulica-wsch',(450,560,800,720)),'wsch przy koi':('ulica-wsch',(900,480,1100,540)),'prog prawa tyl':('prog',(740,600,1000,640)),'prog prawa przod':('prog',(960,680,1200,718)),'prog prawa miedzy':('prog',(1060,590,1200,610)),'prog lewa':('prog',(200,620,420,680)),'koi pas blisko':('koi',(200,580,700,610)),'koi pas dalej':('koi',(200,625,700,650)),'w-pas 1m':('w-pas',(1120,560,1240,640)),'w-pas dol':('w-pas',(850,660,1100,715)),'mega koniec':('mega',(590,490,760,590))}
for k in sys.argv[1:]:
    print('==',k)
    for n,(f,b) in B.items():
        try: im=Image.open(f'{k}/{f}.png')
        except FileNotFoundError: continue
        L=(np.asarray(im.convert('RGB'))/255)@[.2126,.7152,.0722]; x0,y0,x1,y1=b; C=L[y0:y1,x0:x1]
        g=C-(np.roll(C,3,1)+np.roll(C,-3,1)+np.roll(C,3,0)+np.roll(C,-3,0))/4
        print('%-18s med %.3f p25 %.3f p75 %.3f std %.3f kontur %.4f'%(n,np.median(C),*np.quantile(C,[.25,.75]),C.std(),np.abs(g[4:-4,4:-4]).mean()))
