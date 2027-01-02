import sys
from PIL import Image
o=Image.new('RGB',(1280,345*(len(sys.argv)-2)))
for n,f in enumerate(sys.argv[2:]): o.paste(Image.open(f).convert('RGB').crop((0,380,1280,720)),(0,345*n))
o.save(sys.argv[1])
