import sys
from PIL import Image
# kon-ark.py <wyj> <plik[:x0,y0,x1,y1]>...  po 2 w rzędzie, 800x450
o=sys.argv[1];K=sys.argv[2:]
im=Image.new('RGB',(1600,450*((len(K)+1)//2)))
for i,k in enumerate(K):
  p,_,b=k.partition('@'); q=Image.open(p).convert('RGB')
  if b: q=q.crop(tuple(map(int,b.split(','))))
  im.paste(q.resize((800,450),Image.LANCZOS),((i%2)*800,(i//2)*450))
im.save(o)
