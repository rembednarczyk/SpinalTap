import sys
from PIL import Image
o=sys.argv[1];w=int(sys.argv[2]);n=int(sys.argv[3]);f=sys.argv[4:]
im=[Image.open(x).convert('RGB') for x in f];h=int(w*im[0].height/im[0].width)
s=Image.new('RGB',(w*n,h*((len(f)+n-1)//n)))
for i,x in enumerate(im): s.paste(x.resize((w,h),Image.LANCZOS),((i%n)*w,(i//n)*h))
s.save(o,quality=82)
