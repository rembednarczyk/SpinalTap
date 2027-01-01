import sys
from PIL import Image
d,out=sys.argv[1],sys.argv[2]; names=sys.argv[3:]
ims=[Image.open(f'{d}/{n}.png').convert('RGB') for n in names]
W=1560; rows=[i.resize((W,round(i.height*W/i.width))) for i in ims]
w=Image.new('RGB',(W,sum(r.height for r in rows))); y=0
for r in rows: w.paste(r,(0,y)); y+=r.height
w.save(out)
