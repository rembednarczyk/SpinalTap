# ark6.py <wyjście> "<podpis>|<przed>|<po>|x0,y0,x1,y1" …: pary przed i po, trzy w rzędzie
import sys; from PIL import Image, ImageDraw, ImageFont
W=264; F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13); n=len(sys.argv[2:]); R=-(-n//3)
S=Image.new('RGB',(1600,R*(W+24)),(20,20,20)); D=ImageDraw.Draw(S)
for i,a in enumerate(sys.argv[2:]):
    t,*f,b=a.split('|'); b=tuple(map(int,b.split(','))); x,y=(i%3)*536,(i//3)*(W+24)
    D.text((x+4,y+4),t+': przed | po',font=F,fill=(255,255,255))
    for k,p in enumerate(f):
        im=Image.open(p).convert('RGB').crop(b); S.paste(im.resize((W,W),Image.LANCZOS if b[2]-b[0]>W else Image.NEAREST),(x+k*(W+2),y+24))
S.save(sys.argv[1])
