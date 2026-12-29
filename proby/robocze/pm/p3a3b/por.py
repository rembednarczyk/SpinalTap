# por.py wyj szer "tytuł:plikA:plikB" ...  (dwie kolumny)
import sys
from PIL import Image,ImageDraw
W=int(sys.argv[2]);H=W*9//16;r=sys.argv[3:]
o=Image.new('RGB',(2*W,len(r)*(H+16)));d=ImageDraw.Draw(o)
for i,x in enumerate(r):
    t,a,b=x.split(':');d.text((4,i*(H+16)+2),t,fill='white')
    for j,f in enumerate((a,b)):
        if f: o.paste(Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS),(j*W,i*(H+16)+16))
o.save(sys.argv[1])
