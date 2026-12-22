import sys
from PIL import Image
a,x0,y0,x1,y1,s,o=sys.argv[1:];im=Image.open(a).convert('RGB').crop(tuple(map(int,(x0,y0,x1,y1))));s=float(s);im.resize((int(im.width*s),int(im.height*s)),Image.LANCZOS).save(o)
