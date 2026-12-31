from PIL import Image
import sys
o=sys.argv[1]; ps=sys.argv[2:]
w=800;h=450
im=Image.new('RGB',(1600,h*((len(ps)+1)//2)))
for i,p in enumerate(ps): im.paste(Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS),((i%2)*w,i//2*h))
im.save(o)
