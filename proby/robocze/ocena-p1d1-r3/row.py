import sys
from PIL import Image
out,s,*a=sys.argv[1:];s=float(s);ims=[]
for t in a:
    p,b=t.split('@');i=Image.open(p).convert('RGB').crop(tuple(map(int,b.split(','))));ims.append(i.resize((int(i.width*s),int(i.height*s)),0))
r=Image.new('RGB',(sum(i.width+6 for i in ims),max(i.height for i in ims)),(255,0,0));x=0
for i in ims:r.paste(i,(x,0));x+=i.width+6
r.save(out)
