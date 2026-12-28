# cu.py out plik:x0,y0,x1,y1 ...
import sys
from PIL import Image
ims=[]
for a in sys.argv[2:]:
  p,b=a.split(':'); i=Image.open(p).convert('RGB').crop(tuple(map(int,b.split(',')))); ims.append(i.resize((1200,int(1200*i.height/i.width)),3))
o=Image.new('RGB',(1200,sum(i.height for i in ims)));y=0
for i in ims:o.paste(i,(0,y));y+=i.height
o.save(sys.argv[1])
