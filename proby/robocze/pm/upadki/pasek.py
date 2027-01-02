import sys
from PIL import Image, ImageDraw
K='/tmp/claude-0/s/999399459739/scratchpad/pm/upadki/klatki/'
out=sys.argv[1]; rows=[a.split(':') for a in sys.argv[2:]]  # 10-nowe:9,12,..
W=200; ims=[]
for d,fs in rows:
    for f in fs.split(','):
        im=Image.open(f'{K}{d}/{int(f):04d}.jpg'); im=im.resize((W,int(im.height*W/im.width))); ImageDraw.Draw(im).text((4,4),f'{d} {f}',fill='yellow'); ims.append(im)
n=max(len(r[1].split(',')) for r in rows); h=ims[0].height
s=Image.new('RGB',(W*n,h*len(rows))); i=0
for y,(d,fs) in enumerate(rows):
    for x,_ in enumerate(fs.split(',')): s.paste(ims[i],(x*W,y*h)); i+=1
s.save(out,quality=88)
