import sys
from PIL import Image
out,w=sys.argv[1],int(sys.argv[2]); fs=sys.argv[3:]
I=[Image.open(f).convert('RGB') for f in fs]; I=[i.resize((w,i.height*w//i.width)) for i in I]
h=max(i.height for i in I); n=2
A=Image.new('RGB',(n*w,h*((len(I)+1)//2)))
for k,i in enumerate(I): A.paste(i,((k%n)*w,(k//n)*h))
A.save(out)
