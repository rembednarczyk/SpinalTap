import sys
from PIL import Image,ImageDraw
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'
n=sys.argv[2];K=[int(x) for x in sys.argv[3].split(',')];v=sys.argv[4] if len(sys.argv)>4 else 'po'
c=(len(K)+1)//2;w=1600//c;A=None
for j,i in enumerate(K):
    m=Image.open(f'{D}kl-{v}/{n}/{i:04d}.jpg').crop((0,90,640,490)); h=w*400//640; m=m.resize((w,h))
    A=A or Image.new('RGB',(1600,h*2)); A.paste(m,((j%c)*w,(j//c)*h)); ImageDraw.Draw(A).text(((j%c)*w+4,(j//c)*h+4),f'{v} {n} {i}',fill=(255,235,120))
A.save(D+sys.argv[1],quality=90)
