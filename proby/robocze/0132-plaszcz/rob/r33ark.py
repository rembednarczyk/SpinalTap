# r33ark.py OUT TAG.. : crops, a row a tag and figure
import sys; from PIL import Image,ImageDraw
rows=[]
for t in sys.argv[2:]:
    for w,bx,bf in (('kuro',(100,230,260,370),(130,230,290,370)),('ume',(100,300,260,440),(130,300,290,440))):
        r=[]
        for k in range(4):
            im=Image.open(f'r33-{t}-{w}-{k}.jpg').crop(bx if k in (0,2) else bf).resize((480,420),3); ImageDraw.Draw(im).text((4,4),f'{t} {w} {k}',fill=(255,60,60),font_size=20); r.append(im)
        rows.append(r)
o=Image.new('RGB',(1920,420*len(rows)))
for y,r in enumerate(rows):
    for x,i in enumerate(r): o.paste(i,(480*x,420*y))
o.save(sys.argv[1])
