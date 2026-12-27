# p1d2b-z.py <out> <w> <h> plik...  dwie kolumny
import sys
from PIL import Image
o,w,h,*f=sys.argv[1:];w=int(w);h=int(h)
im=Image.new('RGB',(2*w,h*((len(f)+1)//2)))
for i,p in enumerate(f): im.paste(Image.open(p).convert('RGB').resize((w,h),1),(i%2*w,i//2*h))
im.save(o)
