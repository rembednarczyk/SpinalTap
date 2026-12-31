import sys
from PIL import Image
out,*ps=sys.argv[1:]
o=Image.new('RGB',(1600,450*((len(ps)+1)//2)))
for i,p in enumerate(ps):
    q,_,c=p.partition('@'); im=Image.open(q).convert('RGB')
    if c: im=im.crop(tuple(map(int,c.split(','))))
    o.paste(im.resize((800,450),Image.LANCZOS),((i%2)*800,(i//2)*450))
o.save(out)
