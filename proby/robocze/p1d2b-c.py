import sys
from PIL import Image
o,x,y,X,Y,sk,*f=sys.argv[1:];b=tuple(map(int,(x,y,X,Y)));sk=float(sk);w,h=int((b[2]-b[0])*sk),int((b[3]-b[1])*sk)
im=Image.new('RGB',(w*2,h*((len(f)+1)//2)))
for i,p in enumerate(f): im.paste(Image.open(p).convert('RGB').resize((1280,720),1).crop(b).resize((w,h),1),(i%2*w,i//2*h))
im.save(o)
