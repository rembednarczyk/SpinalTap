import sys
from PIL import Image
P=sys.argv[2:]
c=Image.new('RGB',(1600,(len(P)+1)//2*220))
for j,p in enumerate(P):
    c.paste(Image.open(p+'/prog.png').convert('RGB').crop((280,560,880,720)).resize((796,212)),(j%2*800,j//2*220))
c.save(sys.argv[1])
