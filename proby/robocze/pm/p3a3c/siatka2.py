import sys
from PIL import Image
out,w=sys.argv[1],int(sys.argv[2]); I=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; I=[i.resize((w,i.height*w//i.width)) for i in I]
h=max(i.height for i in I); A=Image.new('RGB',(2*w,h*((len(I)+1)//2)))
for k,i in enumerate(I): A.paste(i,((k%2)*w,(k//2)*h))
A.save(out)
