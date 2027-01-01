import sys
from PIL import Image
# sk.py out kat kadr... : siatka 2 kolumny 800
o,k,*n=sys.argv[1:]
c=Image.new('RGB',(1600,450*((len(n)+1)//2)))
for i,f in enumerate(n): c.paste(Image.open(f'{k}/{f}.png').convert('RGB').resize((800,450),Image.LANCZOS),((i%2)*800,i//2*450))
c.save(o)
