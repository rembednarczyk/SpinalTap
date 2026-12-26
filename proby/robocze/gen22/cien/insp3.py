from PIL import Image;import sys
ims=[Image.open(p) for p in sys.argv[2:]];w,h=ims[0].size;n=len(ims);c=min(n,3);S=Image.new('RGB',(w*c,h*((n+c-1)//c)))
for i,m in enumerate(ims):S.paste(m,(i%c*w,i//c*h))
S.save(sys.argv[1])
