import sys
from PIL import Image
# wycinki: plik:x0,y0,x1,y1  skala  wynik
out=sys.argv[1]; s=int(sys.argv[2]); ims=[]
for a in sys.argv[3:]:
    f,b=a.rsplit(":",1); x=list(map(int,b.split(","))); i=Image.open(f).convert("RGB").crop(x); ims.append(i.resize((i.width*s,i.height*s),0))
W=max(1,min(1600,sum(i.width+4 for i in ims))); x=y=h=0; pos=[]
for i in ims:
    if x+i.width>1600: x=0;y+=h+4;h=0
    pos.append((x,y)); x+=i.width+4; h=max(h,i.height)
A=Image.new("RGB",(1600,y+h),"white")
for i,p in zip(ims,pos): A.paste(i,p)
A.save(out); print(A.size)
