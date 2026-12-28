import sys
from PIL import Image
o=sys.argv[1];ims=[Image.open(p).convert('RGB') for p in sys.argv[2:]]
w=max(i.width for i in ims)
ims=[i.resize((w,i.height*w//i.width)) if i.width!=w else i for i in ims]
c=Image.new('RGB',(w,sum(i.height for i in ims)+8*len(ims)))
y=0
for i in ims: c.paste(i,(0,y));y+=i.height+8
c.save(o)
