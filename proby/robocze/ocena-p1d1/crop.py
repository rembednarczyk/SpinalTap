import sys
from PIL import Image
out,s,*a=sys.argv[1:];s=int(s);ims=[]
for t in a:
    p,b=t.split('@');b=tuple(map(int,b.split(',')));i=Image.open(p).convert('RGB').crop(b);ims.append(i.resize((i.width*s,i.height*s),0))
r=Image.new('RGB',(max(i.width for i in ims),sum(i.height+6 for i in ims)),(255,0,0));y=0
for i in ims:r.paste(i,(0,y));y+=i.height+6
r.save(out)
