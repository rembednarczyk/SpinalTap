import sys
from PIL import Image
K=['koi','ulica-wsch','ulica-zach','zdobienia','prog'];P=sys.argv[2:]
w=1600//len(P);h=w*300//1280
c=Image.new('RGB',(1600,len(K)*(h+4)))
for i,k in enumerate(K):
    for j,p in enumerate(P):
        c.paste(Image.open(f'{p}/{k}.png').convert('RGB').crop((0,420,1280,720)).resize((w-4,h)),(j*w,i*(h+4)))
c.save(sys.argv[1])
