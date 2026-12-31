import sys
from PIL import Image,ImageDraw,ImageFont
d,out,*n=sys.argv[1:]
W,H=960,540; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
im=Image.new('RGB',(W*2+8,(H+8)*len(n)),(20,20,24)); g=ImageDraw.Draw(im)
for i,k in enumerate(n):
    for j,s in enumerate(('przed','po')):
        p=Image.open(f'{d}/{s}/{k}.png').convert('RGB').resize((W,H),Image.LANCZOS); x,y=j*(W+8),i*(H+8); im.paste(p,(x,y))
        g.rectangle((x,y,x+100,y+36),fill=(0,0,0)); g.text((x+8,y+4),s,font=f,fill=(255,255,255))
im.save(out,quality=88)
