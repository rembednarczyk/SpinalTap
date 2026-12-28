import sys,colorsys,glob,os
from PIL import Image
D='/tmp/claude-0/s/999399459739/scratchpad/pm/p1d2c/'
out=sys.argv[1]; im=Image.new('RGB',(600*len(sys.argv[2:]),900))
for i,p in enumerate(sys.argv[2:]):
    p,_,b=p.partition('@'); b=tuple(map(int,b.split(','))) if b else (480,30,780,480)
    im.paste(Image.open(D+p+'.png').convert('RGB').crop(b).resize((600,900),Image.LANCZOS),(i*600,0))
im.save(D+out,quality=92)
