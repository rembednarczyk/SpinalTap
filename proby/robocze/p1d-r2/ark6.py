from PIL import Image,ImageDraw
import sys
R=[]
for n in ('zdobienia','prog','mega','dachy'):
    ims=[f'../wizja/shots/pelna-moc-{n}.png',None,f'out/f-{n}-A.png',f'out/f-{n}-B.png']
    R.append([Image.open(p).convert('RGB').resize((760,428)) if p else None for p in ims])
import numpy as np; from sim import load
for k,n in enumerate(('zdobienia','prog','mega','dachy')):
    i,o=load('out/r1-'+n); R[k][1]=Image.fromarray(i[...,:3]).resize((760,428))
A=Image.new('RGB',(760*4,428*4))
for y,r in enumerate(R):
    for x,m in enumerate(r): A.paste(m,(x*760,y*428))
A.save('out/ark6.png')
