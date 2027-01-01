# par.py out a b names... : a po lewej, b po prawej
import sys
from PIL import Image
o,a,b,*n=sys.argv[1:]
c=Image.new('RGB',(1600,450*len(n)))
for i,k in enumerate(n):
    for j,p in enumerate((a,b)): c.paste(Image.open(f'{p}/{k}.png').convert('RGB').resize((800,450)),(j*800,i*450))
c.save(o,quality=92)
