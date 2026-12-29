# ark.py <wyjście> <szer> plik|x0,y0,x1,y1 ... po dwa w wierszu
import sys
from PIL import Image
o,w=sys.argv[1],int(sys.argv[2]);R=[]
for a in sys.argv[3:]:
    p,_,c=a.partition('|'); im=Image.open(p).convert('RGB')
    if c: im=im.crop(tuple(map(int,c.split(','))))
    R.append(im.resize((w,round(w*im.height/im.width)),Image.LANCZOS))
H=[max(x.height for x in R[i:i+2]) for i in range(0,len(R),2)]
S=Image.new('RGB',(2*w,sum(H)));y=0
for i,h in enumerate(H):
    for j,x in enumerate(R[2*i:2*i+2]): S.paste(x,(j*w,y))
    y+=h
S.save(o)
