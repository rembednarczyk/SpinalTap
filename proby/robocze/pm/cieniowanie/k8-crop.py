import sys
from PIL import Image
K=sys.argv[1]
L=[('cien-kaito-v13',(340,60,940,560)),('cien-kaito-u13',(340,60,940,560)),('cien-kaito-c13',(340,60,940,560)),('rzadA-ume-t100',(540,260,740,460)),('kat-seki-p15',(540,380,740,560)),('klinika-m15b',(10,540,270,720))]
A=Image.new('RGB',(1560,960))
for i,(n,c) in enumerate(L):
    m=Image.open(f'{K}/r5-high-{n}.png').convert('RGB').crop(c); k=min(520/m.width,480/m.height); A.paste(m.resize((int(m.width*k),int(m.height*k)),Image.NEAREST),((i%3)*520,(i//3)*480))
A.save(sys.argv[2],quality=88)
