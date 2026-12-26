import sys;from PIL import Image
L=[Image.open(p).convert('RGB') for p in sys.argv[2:]];w=max(i.width for i in L);S=Image.new('RGB',(w,sum(i.height for i in L)));y=0
for i in L: S.paste(i,(0,y));y+=i.height
S.save(sys.argv[1])
