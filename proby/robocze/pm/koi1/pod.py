import sys
from PIL import Image
f=sys.argv[2:];W=960;H=540;n=(len(f)+1)//2;o=Image.new('RGB',(W*2,H*n))
for i,x in enumerate(f):o.paste(Image.open(x+'.png').convert('RGB').resize((W,H)),((i%2)*W,(i//2)*H))
o.save(sys.argv[1],quality=90)
