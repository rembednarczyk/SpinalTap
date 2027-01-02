import sys
from PIL import Image
o=Image.new('RGB',(1600,450*((len(sys.argv)-1)//2)))
for n,f in enumerate(sys.argv[2:]): o.paste(Image.open(f).convert('RGB').resize((800,450),3),(n%2*800,n//2*450))
o.save(sys.argv[1])
