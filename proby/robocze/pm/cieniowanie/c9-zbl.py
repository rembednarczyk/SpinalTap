import glob,os
from PIL import Image,ImageChops
import numpy as np
po={os.path.basename(p):p for p in glob.glob('k8ci/**/r5-*.png',recursive=True)}
L=[('high-cien-m-l',(340,60,940,660)),('high-kat-seki-p15',(500,330,760,560)),('high-cien-seki-p15',(440,120,840,560))]
ims=[]
for n,c in L:
    for p in (f'k6/w/r5-{n}.png',po[f'r5-{n}.png']):
        ims.append(Image.open(p).convert('RGB').crop(c).resize((790,round(790*(c[3]-c[1])/(c[2]-c[0]))),1))
H=[max(ims[2*i].height,ims[2*i+1].height) for i in range(3)]
A=Image.new('RGB',(1590,sum(H)));y=0
for i in range(3):
    A.paste(ims[2*i],(0,y));A.paste(ims[2*i+1],(800,y));y+=H[i]
A.save('c9-zbl.jpg',quality=88)
for n in sorted(po):
    q='k6/w/'+n
    if not os.path.exists(q): print('brak',n);continue
    a,b=[np.asarray(Image.open(p).convert('RGB')).astype(int) for p in (q,po[n])]
    d=np.abs(a-b).max(2); print(n,'%>24:',round(100*(d>24).mean(),2), 'czern<14:',int((a.max(2)<14).sum()),int((b.max(2)<14).sum()))
a=[np.asarray(Image.open(p).convert('RGB')) for p in ('k6/w/r5-high-cien-seki-p15.png',po['r5-high-cien-seki-p15.png'])]
