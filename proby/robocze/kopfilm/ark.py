import sys
from PIL import Image,ImageDraw,ImageFont
S='/tmp/claude-0/s/999399459739/scratchpad/kopfilm/'; D=sys.argv[1]
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',16)
fr=[15,18,20,22,24,26,28,31,35,40]
for name,rows in (('bok',(0,2,4)),('skos',(1,3,5))):
    w,h=280,320; o=Image.new('RGB',(w*len(fr),h*3))
    for y,r in enumerate(rows):
        for x,k in enumerate(fr):
            o.paste(Image.open(f'{S}{D}/{r:02d}-0/{k:04d}.jpg').resize((w,h)),(x*w,y*h))
            ImageDraw.Draw(o).text((x*w+6,y*h+4),f'{["dziś","skok 0","skok hop"][y]} {(k-15)/30:.2f}s',font=f,fill='white',stroke_width=2,stroke_fill='black')
    o.save(f'{S}{D}-{name}.png')
