import sys
from PIL import Image,ImageDraw
D='/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/'
K=[int(x) for x in sys.argv[2].split(',')]; R=sys.argv[3:]
w=1600//len(K); h=w*9//8
A=Image.new('RGB',(w*len(K),h*2*len(R))); d=ImageDraw.Draw(A)
for r,n in enumerate(R):
    for k,v in enumerate(('przed','po')):
        for c,i in enumerate(K):
            A.paste(Image.open(f'{D}kl-{v}/{n}/{i:04d}.jpg').resize((w,h)),(c*w,(2*r+k)*h)); d.text((c*w+4,(2*r+k)*h+4),f'{v} {n} {i}',fill=(255,235,120))
A.save(D+sys.argv[1],quality=88)
