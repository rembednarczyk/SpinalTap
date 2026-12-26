import sys
from PIL import Image
# cmp.py wyj a.png b.png [x0 y0 x1 y1 skala]
o,*p=sys.argv[1:]; fs=[x for x in p if x.endswith('png')]; n=[int(x) for x in p if not x.endswith('png')]
ims=[Image.open(f).convert('RGB') for f in fs]
if n: x,y,X,Y,s=n; ims=[i.crop((x,y,X,Y)).resize(((X-x)*s,(Y-y)*s),0) for i in ims]
w=max(i.width for i in ims); h=sum(i.height+6 for i in ims); c=Image.new('RGB',(w,h),(255,0,0)); y=0
for i in ims: c.paste(i,(0,y)); y+=i.height+6
c.save(o)
