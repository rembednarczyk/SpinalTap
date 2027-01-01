# python3 -I ark.py <out> <szer> plik,plik;plik,plik [x0,y0,x1,y1]
import sys
from PIL import Image
o,w,r=sys.argv[1:4];w=int(w);b=tuple(map(int,sys.argv[4].split(','))) if len(sys.argv)>4 else None
R=[[Image.open(f).convert('RGB') for f in x.split(',')] for x in r.split(';')]
R=[[(i.crop(b) if b else i) for i in x] for x in R]
R=[[i.resize((w,i.height*w//i.width),Image.LANCZOS) for i in x] for x in R]
c=Image.new('RGB',(max(len(x) for x in R)*w,sum(x[0].height for x in R)));y=0
for x in R:
    for j,i in enumerate(x): c.paste(i,(j*w,y))
    y+=x[0].height
c.save(o)
