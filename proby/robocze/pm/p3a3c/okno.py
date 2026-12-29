# okno.py out x0 y0 x1 y1 skala plik...: wycinki obok siebie
import sys
from PIL import Image
o,*r=sys.argv[1:]; x0,y0,x1,y1=map(int,r[:4]); k=float(r[4]); f=r[5:]
c=[Image.open(p).convert('RGB').crop((x0,y0,x1,y1)).resize((int((x1-x0)*k),int((y1-y0)*k)),Image.LANCZOS) for p in f]
A=Image.new('RGB',(sum(i.width+6 for i in c),c[0].height))
x=0
for i in c: A.paste(i,(x,0)); x+=i.width+6
A.save(o)
