import sys
from PIL import Image
# pokaz.py wyj w kolumn pliki...
o,w,c=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); F=sys.argv[4:]
I=[Image.open(f).convert('RGB') for f in F]; h=[round(i.height*w/i.width) for i in I]; H=max(h); r=-(-len(I)//c)
im=Image.new('RGB',(w*c,H*r))
for k,i in enumerate(I): im.paste(i.resize((w,h[k]),1),(k%c*w,k//c*H))
im.save(o)
