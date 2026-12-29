import sys
from PIL import Image
# siatka.py wyjście kolumny szerokość pliki...
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); fs=sys.argv[4:]
ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in ims]
h=max(i.height for i in ims); r=(len(ims)+c-1)//c
s=Image.new('RGB',(c*w,r*h))
for k,i in enumerate(ims): s.paste(i,((k%c)*w,(k//c)*h))
s.save(o)
