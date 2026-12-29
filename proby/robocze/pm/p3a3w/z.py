# z.py out scale file:x0,y0,x1,y1 ...
import sys
from PIL import Image
a=sys.argv; ims=[]
for s in a[3:]:
    f,c=s.split(':'); ims.append(Image.open(f).convert('RGB').crop(tuple(map(int,c.split(',')))))
k=float(a[2]); ims=[i.resize((int(i.width*k),int(i.height*k)),Image.NEAREST) for i in ims]
W=1500; x=y=h=0; pos=[]
for i in ims:
    if x+i.width>W and x: x=0;y+=h+4;h=0
    pos.append((x,y)); x+=i.width+4; h=max(h,i.height)
o=Image.new('RGB',(W,y+h))
for p,i in zip(pos,ims): o.paste(i,p)
o.save(a[1])
